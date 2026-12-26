/**
 * AUTOMATIC LEVELS OF DETAIL for every opaque static mesh. Nothing to call: main.ts sweeps both spaces.
 * Coarser versions reuse the mesh's own vertices (vertex clustering), part by part so that nothing thin breaks, and sit after the full triangles in the same index buffer; just before
 * each draw we point drawRange at the right one, by distance for views and by texel size for shadows. No extra objects, materials or vertices.
 * Opt out with `mesh.userData.lod = false`. Skipped on purpose: see-through and alpha-cut materials, terrain, skinned bodies in view.
 * If you merge or edit geometry that has already been drawn, use the first `geometry.userData.lodFull` indices only.
 */
import * as THREE from 'three'
import type { Ctx } from './types.ts'
import { join, Many, type Piece } from './many.ts'
import type { Shape } from './fuse.ts'

/** Cluster sizes in metres. Each is used once it is about five pixels wide, so the error stays near two. */
const CELLS = [0.04, 0.12, 0.35, 0.9], MIN = 300
interface Lods { full: number; start: number[]; count: number[]; box: THREE.Box3 }

/** Triangles left after snapping vertices to a grid. With `byNormal`, hard edges stay hard. */
export function cluster(pos: ArrayLike<number>, nor: ArrayLike<number> | null, idx: ArrayLike<number>, count: number, cell: number, from?: number[], /** the part each vertex belongs to: two parts never share a corner */ part?: ArrayLike<number>): number[] {
  const n = pos.length / 3, bits = Math.ceil(Math.log2(n * 2 + 2)), mask = (1 << bits) - 1, table = new Int32Array(mask + 1).fill(-1), id = new Int32Array(n), key: number[] = [], sum: number[] = [], inv = 1 / cell; let m = 0
  for (let i = 0; i < n; i++) {
    const x = Math.floor(pos[i * 3] * inv), y = Math.floor(pos[i * 3 + 1] * inv), z = Math.floor(pos[i * 3 + 2] * inv); let f = 0
    if (nor) { const a = nor[i * 3], b = nor[i * 3 + 1], c = nor[i * 3 + 2], A = Math.abs(a), B = Math.abs(b), C = Math.abs(c); f = A > B && A > C ? (a > 0 ? 1 : 2) : B > C ? (b > 0 ? 3 : 4) : c > 0 ? 5 : 6 } if (part) f += part[i] * 8
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(f, 2654435761)); h = (h ^ (h >>> 15)) & mask
    for (;;) { const t = table[h]; if (t < 0) { table[h] = m; key.push(x, y, z, f); sum.push(0, 0, 0, 0); id[i] = m++; break } const k = t * 4; if (key[k] === x && key[k + 1] === y && key[k + 2] === z && key[k + 3] === f) { id[i] = t; break } h = (h + 1) & mask }
    const s = id[i] * 4; sum[s] += pos[i * 3]; sum[s + 1] += pos[i * 3 + 1]; sum[s + 2] += pos[i * 3 + 2]; sum[s + 3]++
  }
  const rep = new Int32Array(m), best = new Float32Array(m).fill(Infinity)
  for (let i = 0; i < n; i++) { const c = id[i], s = c * 4, w = sum[s + 3], d = (pos[i * 3] - sum[s] / w) ** 2 + (pos[i * 3 + 1] - sum[s + 1] / w) ** 2 + (pos[i * 3 + 2] - sum[s + 2] / w) ** 2; if (d < best[c]) { best[c] = d; rep[c] = i } }
  const out: number[] = []
  for (let i = 0; i < count; i += 3) { const a = id[idx[i]], b = id[idx[i + 1]], c = id[idx[i + 2]]; if (a !== b && b !== c && a !== c) { out.push(rep[a], rep[b], rep[c]); from?.push(i) } }
  return out
}
/** Which triangles hang together (by place, not by vertex), with the size and surface of every such part. */
export interface Parts { of: Int32Array; /** the same for every vertex */ at: Int32Array; n: number; area: Float64Array; size: Float32Array }
export function partsOf(pos: ArrayLike<number>, idx: ArrayLike<number>, count: number, eps: number): Parts {
  const n = pos.length / 3, mask = (1 << Math.ceil(Math.log2(n * 2 + 2))) - 1, table = new Int32Array(mask + 1).fill(-1), up = new Int32Array(n), inv = 1 / eps
  const top = (a: number) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }
  for (let i = 0; i < n; i++) { const x = Math.round(pos[i * 3] * inv), y = Math.round(pos[i * 3 + 1] * inv), z = Math.round(pos[i * 3 + 2] * inv); let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ (h >>> 15)) & mask
    for (;;) { const t = table[h]; if (t < 0) { table[h] = up[i] = i; break } if (Math.round(pos[t * 3] * inv) === x && Math.round(pos[t * 3 + 1] * inv) === y && Math.round(pos[t * 3 + 2] * inv) === z) { up[i] = t; break } h = (h + 1) & mask } }
  for (let i = 0; i < count; i += 3) { const a = top(idx[i]); up[top(idx[i + 1])] = a; up[top(idx[i + 2])] = a }
  const name = new Int32Array(n).fill(-1), of = new Int32Array(count / 3); let m = 0; for (let i = 0; i < count; i += 3) { const r = top(idx[i]); if (name[r] < 0) name[r] = m++; of[i / 3] = name[r] }
  const area = new Float64Array(m), size = new Float32Array(m), box = new Float32Array(m * 6); for (let i = 0; i < m; i++) box.fill(Infinity, i * 6, i * 6 + 3).fill(-Infinity, i * 6 + 3, i * 6 + 6)
  for (let i = 0; i < count; i += 3) { const k = of[i / 3]; const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, x = pos[b] - pos[a], y = pos[b + 1] - pos[a + 1], z = pos[b + 2] - pos[a + 2], u = pos[c] - pos[a], v = pos[c + 1] - pos[a + 1], w = pos[c + 2] - pos[a + 2]; area[k] += Math.sqrt((y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2); for (let j = 0; j < 3; j++) for (let d = 0; d < 3; d++) { const v = pos[idx[i + j] * 3 + d]; if (v < box[k * 6 + d]) box[k * 6 + d] = v; if (v > box[k * 6 + 3 + d]) box[k * 6 + 3 + d] = v } }
  for (let k = 0; k < m; k++) size[k] = Math.hypot(box[k * 6 + 3] - box[k * 6], box[k * 6 + 4] - box[k * 6 + 1], box[k * 6 + 5] - box[k * 6 + 2])
  const at = new Int32Array(n); for (let i = 0; i < n; i++) at[i] = name[top(i)]
  return { of, at, n: m, area, size }
}
/** Triangles, and the part each belongs to. */
export interface Shell { idx: ArrayLike<number>; of: ArrayLike<number> }
/**
 * A coarser version nobody would call broken. Rounding is harmless to an oak, but whatever is thinner than the rounding (a book, a spoke, the rim
 * of a wheel) falls in on itself and comes out as shards. So every part is looked at afterwards: has it kept its surface and its size, and does it
 * still face the way it did? If not it is rounded half as much, and if that does not help it stays as it was a level `before`. Only specks may go.
 */
export function coarsen(pos: ArrayLike<number>, nor: ArrayLike<number> | null, cell: number, P: Parts, full: Shell, before: Shell): Shell {
  const idx: number[] = [], of: number[] = []
  const round = (p: ArrayLike<number>, m: ArrayLike<number> | null, s: Shell, c: number, at: ArrayLike<number>, back?: number[]) => {
    const from: number[] = [], t = cluster(p, m, s.idx, s.idx.length, c, from, at), kept = new Float64Array(P.n), right = new Float64Array(P.n), box = new Float32Array(P.n * 6), bad = new Uint8Array(P.n); let any = false; for (let i = 0; i < P.n; i++) box.fill(Infinity, i * 6, i * 6 + 3).fill(-Infinity, i * 6 + 3, i * 6 + 6)
    for (let i = 0; i < t.length; i += 3) { const j = from[i / 3], k = s.of[j / 3]; let a = s.idx[j] * 3, b = s.idx[j + 1] * 3, d = s.idx[j + 2] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[d] - p[a], v = p[d + 1] - p[a + 1], w = p[d + 2] - p[a + 2]; const X = y * w - z * v, Y = z * u - x * w, Z = x * v - y * u
      a = t[i] * 3; b = t[i + 1] * 3; d = t[i + 2] * 3; x = p[b] - p[a]; y = p[b + 1] - p[a + 1]; z = p[b + 2] - p[a + 2]; u = p[d] - p[a]; v = p[d + 1] - p[a + 1]; w = p[d + 2] - p[a + 2]; const A = y * w - z * v, B = z * u - x * w, C = x * v - y * u, dot = X * A + Y * B + Z * C; kept[k] += Math.sqrt(A * A + B * B + C * C); if (dot > 0) right[k] += dot / (Math.sqrt(X * X + Y * Y + Z * Z) || 1)
      for (let e = 0; e < 3; e++) for (let g = 0; g < 3; g++) { const v = p[t[i + e] * 3 + g]; if (v < box[k * 6 + g]) box[k * 6 + g] = v; if (v > box[k * 6 + 3 + g]) box[k * 6 + 3 + g] = v } }
    for (let i = 0; i < s.of.length; i++) { const k = s.of[i]; if (!bad[k] && P.size[k] > cell * 0.75 && (kept[k] < P.area[k] * 0.6 || kept[k] > P.area[k] * 1.5 || right[k] < kept[k] * 0.75 || Math.hypot(box[k * 6 + 3] - box[k * 6], box[k * 6 + 4] - box[k * 6 + 1], box[k * 6 + 5] - box[k * 6 + 2]) < P.size[k] * 0.8)) { bad[k] = 1; any = true } }
    for (let i = 0; i < t.length; i += 3) { const k = s.of[from[i / 3] / 3]; if (!bad[k]) { idx.push(back ? back[t[i]] : t[i], back ? back[t[i + 1]] : t[i + 1], back ? back[t[i + 2]] : t[i + 2]); of.push(k) } }
    return any ? bad : null
  }
  let bad = round(pos, nor, full, cell, P.at); if (!bad) return { idx, of }
  // the broken ones again, by themselves: only their own corners, so that a few books do not cost a whole library
  const to = new Map<number, number>(), back: number[] = [], mine: number[] = [], q: number[] = [], m: number[] = [], sub: number[] = [], who: number[] = []
  for (let i = 0; i < full.of.length; i++) if (bad[full.of[i]]) { who.push(full.of[i]); for (let j = 0; j < 3; j++) { const v = full.idx[i * 3 + j]; let n = to.get(v); if (n === undefined) { to.set(v, n = back.length); back.push(v); mine.push(P.at[v]); for (let d = 0; d < 3; d++) { q.push(pos[v * 3 + d]); if (nor) m.push(nor[v * 3 + d]) } } sub.push(n) } }
  bad = round(q, nor ? m : null, { idx: sub, of: who }, cell / 2, mine, back); if (bad) for (let i = 0; i < before.of.length; i++) if (bad[before.of[i]]) { idx.push(before.idx[i * 3], before.idx[i * 3 + 1], before.idx[i * 3 + 2]); of.push(before.of[i]) }
  return { idx, of }
}
const flat = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => { if (!(a as any).isInterleavedBufferAttribute && !a.normalized && a.itemSize === 3) return a.array as ArrayLike<number>; const o = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { o[i * 3] = a.getX(i); o[i * 3 + 1] = a.getY(i); o[i * 3 + 2] = a.getZ(i) } return o }
const made = new WeakMap<THREE.BufferGeometry, Lods | null>(), seen = new WeakSet<THREE.Object3D>()
function build(g: THREE.BufferGeometry, scale: number): Lods | null {
  const p = g.attributes.position, full = g.index ? g.index.count : p.count; if (full < MIN * 3 || g.groups.length > 1 || g.drawRange.start || g.drawRange.count !== Infinity || Object.keys(g.morphAttributes).length) return null
  return levels(g, scale, full)
}
function levels(g: THREE.BufferGeometry, scale: number, full: number): Lods | null {
  const p = g.attributes.position, pos = flat(p), nor = g.attributes.normal ? flat(g.attributes.normal) : null, src: ArrayLike<number> = g.index ? g.index.array : Uint32Array.from({ length: full }, (_, i) => i), parts: number[][] = [], P = partsOf(pos, src, full, 0.0005 / scale), L: Lods = { full, start: [], count: [], box: new THREE.Box3() }
  const whole: Shell = { idx: src, of: P.of }; let at = full, prev = full, ps = 0, last = whole
  for (const c of CELLS) { last = coarsen(pos, nor, c / scale, P, whole, last); const t = last.idx as number[]; if (t.length < prev * 0.75) { parts.push(t); ps = at; at += t.length; prev = t.length } L.start.push(ps); L.count.push(prev) }
  if (!parts.length) return null
  const ix = p.count > 65535 ? new Uint32Array(at) : new Uint16Array(at); ix.set(src as any, 0); let o = full; for (const t of parts) { ix.set(t, o); o += t.length }
  if (!g.boundingBox) g.computeBoundingBox(); L.box.copy(g.boundingBox!)
  g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, full); g.userData.lodFull = full; return L
}
/** Regions merged into one mesh are always partly near, so they never get coarser. Cut them into tiles that share the same vertices. */
const TILE = 20
function split(m: THREE.Mesh, scale: number, main: THREE.Camera): THREE.Mesh | null {
  const g = m.geometry, p = g.attributes.position, full = g.index ? g.index.count : p.count; if (full < 12000 || g.groups.length > 1 || g.drawRange.count !== Infinity || m.children.length) return null
  if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!, w = (b.max.x - b.min.x) * scale, d = (b.max.z - b.min.z) * scale; if (Math.max(w, d) < TILE * 1.4) return null
  const nx = Math.max(1, Math.round(w / TILE)), nz = Math.max(1, Math.round(d / TILE)), pos = flat(p), src: ArrayLike<number> = g.index ? g.index.array : Uint32Array.from({ length: full }, (_, i) => i), bins = new Map<number, number[]>()
  // A connected quad must not straddle two rules, so tiles are chosen by triangle centre.
  for (let i = 0; i < full; i += 3) { const x = (pos[src[i] * 3] + pos[src[i + 1] * 3] + pos[src[i + 2] * 3]) / 3, z = (pos[src[i] * 3 + 2] + pos[src[i + 1] * 3 + 2] + pos[src[i + 2] * 3 + 2]) / 3
    const k = Math.min(nx - 1, Math.floor((x - b.min.x) / (b.max.x - b.min.x) * nx)) + nx * Math.min(nz - 1, Math.floor((z - b.min.z) / (b.max.z - b.min.z) * nz)); let l = bins.get(k); if (!l) bins.set(k, l = []); l.push(src[i], src[i + 1], src[i + 2]) }
  if (bins.size < 2) return null
  const v = new THREE.Vector3(), out: THREE.BufferGeometry[] = []
  for (const l of bins.values()) {
    // Own compact vertices per tile, so clustering and upload cost what the tile holds and no more.
    const map = new Map<number, number>(), order: number[] = [], ix = l.map(i => { let t = map.get(i); if (t === undefined) { map.set(i, t = order.length); order.push(i) } return t }), t = new THREE.BufferGeometry()
    for (const [name, a] of Object.entries(g.attributes)) { const n = a.itemSize, A = (a as any).isInterleavedBufferAttribute ? null : a.array as any, arr = A ? new A.constructor(order.length * n) : new Float32Array(order.length * n); order.forEach((o, i) => { for (let k = 0; k < n; k++) arr[i * n + k] = A ? A[o * n + k] : a.getComponent(o, k) }); t.setAttribute(name, new THREE.BufferAttribute(arr, n, A ? a.normalized : false)) }
    t.setIndex(order.length > 65535 ? new THREE.BufferAttribute(new Uint32Array(ix), 1) : new THREE.BufferAttribute(new Uint16Array(ix), 1)); t.boundingBox = new THREE.Box3(); const q = t.attributes.position; for (let i = 0; i < q.count; i++) t.boundingBox.expandByPoint(v.fromBufferAttribute(q, i)); t.computeBoundingSphere()
    out.push(t)
  }
  // each tile gets its levels, then all of them go into one buffer: one call a pass, every tile still culled and coarsened by itself
  const L = out.map(t => build(t, scale)), { g: all, from } = join(out), inv = new THREE.Matrix4(), e = new THREE.Vector3(), q = new THREE.Vector3(), size = new THREE.Vector3(), reach = out.map(t => t.boundingBox!.getSize(size).length() * scale / 2)
  const pieces: Piece[] = out.map((t, i) => ({ sph: t.boundingSphere!, box: t.boundingBox!, lv: [[from[i], L[i]?.full ?? t.index!.count], ...(L[i]?.start.map((s, k): [number, number] => [from[i] + s, L[i]!.count[k]]) ?? [])] }))
  const c = new Many(all, m.material as THREE.Material, pieces, (i, pass, cam) => {
    if (!on || !L[i]) return 0
    if (pass === 'shadow') { const o = cam as THREE.OrthographicCamera, texel = (o.right - o.left) / shadowPx; if (!(texel > 0)) return 0; if (reach[i] < texel * 4) return -1; let k = 0; while (k < 3 && CELLS[k + 1] < texel * 3.6) k++; return k + 1 }
    e.setFromMatrixPosition(main.matrixWorld).applyMatrix4(inv.copy(c.matrixWorld).invert()); const d = pieces[i].box!.clampPoint(e, q).distanceTo(e) * scale * bias * (pass === 'main' ? 1 : 2.5); let k = -1; while (k < 3 && d > CELLS[k + 1] * 250) k++; return k + 1
  }, () => main)
  lodStats.meshes += pieces.length; c.name = 'tile'; c.layers.mask = m.layers.mask; c.userData = { ...m.userData, tiled: true, lod: false }; c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.renderOrder = m.renderOrder; c.customDepthMaterial = m.customDepthMaterial; c.matrixAutoUpdate = false; c.matrixWorld.copy(m.matrixWorld)
  return c
}
const eye = new THREE.Vector3(), inv = new THREE.Matrix4(), near = new THREE.Vector3(), size = new THREE.Vector3()
export let lodStats = { meshes: 0, ms: 0 }
let bias = 1, on = true
export const setLod = (v: boolean) => { on = v }
function attach(m: THREE.Mesh, main: THREE.Camera) {
  seen.add(m); const mat = m.material as THREE.Material; if (m.userData.lod === false || Array.isArray(mat) || !mat || mat.transparent || mat.alphaTest > 0 || mat.alphaHash) return
  for (let o: THREE.Object3D | null = m; o; o = o.parent) if (/^sky$|terrain|backdrop|water|^flora/.test(o.name) || o.userData.lod === false) return
  const g = m.geometry, skinned = (m as THREE.SkinnedMesh).isSkinnedMesh; if (!g?.attributes?.position || (g as any).isInstancedBufferGeometry || m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || m.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow) return
  m.updateWorldMatrix(true, false) // something just added has never been placed: read as it is, a ring is a metre wide and thirty metres off
  const e = m.matrixWorld.elements; let scale = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])) || 1
  const many = (m as THREE.InstancedMesh).isInstancedMesh; if (many) { const a = (m as THREE.InstancedMesh).instanceMatrix.array; scale *= Math.hypot(a[0], a[1], a[2]) || 1 }
  if (!skinned && !many && !m.userData.tiled) { const t = split(m, scale, main); if (t) { m.userData.tiled = true; m.layers.disableAll(); m.add(t); seen.add(t); return } }
  if (!made.has(g)) made.set(g, build(g, scale)); const L = made.get(g); if (!L) return; lodStats.meshes++
  const reach = L.box.getSize(size).length() * scale / 2, pick = (i: number) => i < 0 ? g.setDrawRange(0, L.full) : g.setDrawRange(L.start[i], L.count[i]), full = () => { g.setDrawRange(0, L.full) }
  if (!skinned && !many) {
    m.onBeforeRender = (_r, _s, cam) => { if (!on) return; eye.setFromMatrixPosition(main.matrixWorld).applyMatrix4(inv.copy(m.matrixWorld).invert()); const d = L.box.clampPoint(eye, near).distanceTo(eye) * scale * bias * ((cam as unknown) === main ? 1 : 2.5); let i = -1; while (i < 3 && d > CELLS[i + 1] * 250) i++; pick(i) }
    m.onAfterRender = full
  }
  m.onBeforeShadow = (_r, _o, _c, sc) => { if (!on) return; const c = sc as unknown as THREE.OrthographicCamera, texel = (c.right - c.left) / shadowPx; if (!(texel > 0)) return; if (reach < texel * 4 && !many) { g.setDrawRange(0, 0); return } let i = 0; while (i < 3 && CELLS[i + 1] < texel * 3.6) i++; pick(i) }
  m.onAfterShadow = full
}
let shadowPx = 1024
/** Gives every new mesh its levels. `budget` in ms keeps later sweeps from being felt; boot passes Infinity. */
export function sweepLod(ctx: Ctx, budget: number) {
  const t = performance.now(); bias = ctx.quality === 'low' ? 2.6 : ctx.quality === 'medium' ? 1.7 : 1.2; shadowPx = ctx.quality === 'high' ? 2048 : ctx.quality === 'medium' ? 1536 : 1024
  const list: THREE.Mesh[] = []; for (const s of Object.values(ctx.spaces)) { if (budget === Infinity) s.scene.updateMatrixWorld(); s.scene.traverse(o => { if ((o as THREE.Mesh).isMesh && !seen.has(o)) list.push(o as THREE.Mesh) }) }
  for (const m of list) { attach(m, ctx.cam.camera); if (performance.now() - t > budget) break }
  lodStats.ms += performance.now() - t
}

/** The levels of a mesh that has been given some, for whoever draws it in its stead (core/fuse.ts); null if it has none. */
export function shapeOf(m: THREE.Mesh, main: THREE.Camera): Shape | null {
  const g = m.geometry, L = made.get(g), I = g.index?.array; if (!L || !I) return null; if (!g.boundingSphere) g.computeBoundingSphere()
  const e = m.matrixWorld.elements, scale = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])) || 1, reach = L.box.getSize(size).length() * scale / 2
  return { cells: [{ sph: g.boundingSphere!, lv: [I.subarray(0, L.full), ...L.start.map((s, k) => I.subarray(s, s + L.count[k]))] }], level(_i, pass, cam) {
    if (!on) return 0
    if (pass === 'shadow') { const o = cam as THREE.OrthographicCamera, texel = (o.right - o.left) / shadowPx; if (!(texel > 0)) return 0; if (reach < texel * 4) return -1; let k = 0; while (k < 3 && CELLS[k + 1] < texel * 3.6) k++; return k + 1 }
    eye.setFromMatrixPosition(main.matrixWorld).applyMatrix4(inv.copy(m.matrixWorld).invert()); const d = L.box.clampPoint(eye, near).distanceTo(eye) * scale * bias * (pass === 'main' ? 1 : 2.5); let k = -1; while (k < 3 && d > CELLS[k + 1] * 250) k++; return k + 1 } }
}
