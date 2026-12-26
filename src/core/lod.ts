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
import { CELLS, type Cut, cutLevels, type Raw } from './lodcut.ts'
export { cluster } from './lodcut.ts'

const MIN = 300 // triangles; smaller meshes stay as they are
interface Lods { full: number; start: number[]; count: number[]; box: THREE.Box3 }

const flat = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => { if (!(a as any).isInterleavedBufferAttribute && !a.normalized && a.itemSize === 3) return a.array as ArrayLike<number>; const o = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { o[i * 3] = a.getX(i); o[i * 3 + 1] = a.getY(i); o[i * 3 + 2] = a.getZ(i) } return o }
const made = new WeakMap<THREE.BufferGeometry, Lods | null>(), seen = new WeakSet<THREE.Object3D>()
const usual = THREE.Object3D.prototype
/** What the arithmetic needs of a mesh; null for one that is too small or too particular. */
function raw(g: THREE.BufferGeometry, scale: number): Raw | null {
  const p = g.attributes.position, full = g.index ? g.index.count : p.count; if (full < MIN * 3 || g.groups.length > 1 || g.drawRange.start || g.drawRange.count !== Infinity || Object.keys(g.morphAttributes).length) return null
  return { pos: flat(p), nor: g.attributes.normal ? flat(g.attributes.normal) : null, src: g.index ? g.index.array : Uint32Array.from({ length: full }, (_, i) => i), full, scale }
}
function put(g: THREE.BufferGeometry, full: number, c: Cut | null): Lods | null {
  if (!c) return null; if (!g.boundingBox) g.computeBoundingBox()
  g.setIndex(new THREE.BufferAttribute(c.ix, 1)); g.setDrawRange(0, full); g.userData.lodFull = full; return { full, start: c.start, count: c.count, box: g.boundingBox!.clone() }
}
/**
 * In play the rounding is done by workers from the first picture on (`away`), heaviest and nearest first; until then a mesh is drawn in full.
 * A mesh whose triangles have been changed meanwhile keeps them. Tests get everything at once.
 */
interface Ask { g: THREE.BufferGeometry; ver: string; weigh: number; scale: number; then: ((L: Lods | null) => void)[] }
interface Hand { w: Worker; busy: Ask[] }
const asks = new Map<THREE.BufferGeometry, Ask>(), hands: Hand[] = [], back: [Ask, Cut | null][] = []; let away = false, broken = false, idle = 0
const HANDS = Math.max(1, Math.min(2, ((globalThis.navigator?.hardwareConcurrency) || 4) - 2)), LOAD = 45000
const stamp = (g: THREE.BufferGeometry) => { const p = g.attributes.position as THREE.BufferAttribute; return [g.index?.id ?? -1, g.index?.version, g.index?.count, p.id, p.version ?? 0, p.count, g.drawRange.count].join() }
function want(g: THREE.BufferGeometry, scale: number, weigh: number, then: (L: Lods | null) => void) {
  if (made.has(g)) return then(made.get(g)!)
  if (away) { const a = asks.get(g); if (a) { a.then.push(then); a.weigh = Math.max(a.weigh, weigh) } else asks.set(g, { g, ver: '', weigh, scale, then: [then] }); return }
  const r = raw(g, scale); made.set(g, r && put(g, r.full, cutLevels(r))); then(made.get(g)!)
}
/** True while some mesh is still waiting for its levels: until then it must not be copied (core/fuse.ts). */
export const lodBusy = () => asks.size > 0 || back.length > 0 || hands.some(h => h.busy.length)
/** Every frame in play: takes up what the workers have done and gives them more. */
export function tickLod() {
  const t = performance.now(); while (back.length && performance.now() - t < 2) { const [a, c] = back.shift()!; if (made.has(a.g)) continue; const L = a.ver === stamp(a.g) ? put(a.g, a.g.index ? a.g.index.count : a.g.attributes.position.count, c) : null; made.set(a.g, L); for (const f of a.then) f(L) }
  if (!asks.size) { if (hands.length && !lodBusy() && ++idle > 120) { for (const h of hands.splice(0)) h.w.terminate(); idle = 0 } return } /* a worker holds on to all it ever used */ idle = 0; let h = hands.find(h => !h.busy.length)
  if (!h && hands.length < HANDS && !broken) {
    const n: Hand = h = { w: new Worker(new URL('./lodcut.worker.ts', import.meta.url), { type: 'module' }), busy: [] }; hands.push(n)
    n.w.onmessage = e => { const b = n.busy; n.busy = []; b.forEach((a, i) => back.push([a, e.data[i]])) }
    n.w.onerror = e => { console.warn('[lod] no worker:', e.message); broken = true; for (const a of n.busy) asks.set(a.g, a); hands.splice(hands.indexOf(n), 1) }
  }
  if (!h && !(broken && !hands.length)) return
  const list: Raw[] = [], who: Ask[] = []; let n = 0; const order = [...asks.values()].sort((a, b) => b.weigh - a.weigh)
  for (const a of order) { asks.delete(a.g); const r = made.has(a.g) ? null : raw(a.g, a.scale); a.ver = stamp(a.g); if (!r) { if (!made.has(a.g)) made.set(a.g, null); for (const f of a.then) f(made.get(a.g)!); continue }
    if (!h) { back.push([a, cutLevels(r)]); return } // no workers here: one a frame
    list.push({ ...r, pos: Float32Array.from(r.pos), nor: r.nor && Float32Array.from(r.nor), src: Uint32Array.from(r.src) }); who.push(a); if ((n += r.full) > LOAD) break }
  if (h && list.length) { h.busy = who; h.w.postMessage(list, list.flatMap(r => [(r.pos as Float32Array).buffer, (r.src as Uint32Array).buffer, ...(r.nor ? [(r.nor as Float32Array).buffer] : [])] as ArrayBuffer[])) }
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
  // all of them in one buffer: one call a pass, every tile still culled and coarsened by itself
  const L: (Lods | null)[] = [], got: (Lods | null)[] = [], { g: all, from } = join(out), inv = new THREE.Matrix4(), e = new THREE.Vector3(), q = new THREE.Vector3(), size = new THREE.Vector3(), reach = out.map(t => t.boundingBox!.getSize(size).length() * scale / 2)
  const pieces: Piece[] = out.map((t, i) => ({ sph: t.boundingSphere!, box: t.boundingBox!, lv: [[from[i], t.index!.count]] }))
  let left = out.length; const far = (i: number) => { e.setFromMatrixPosition(main.matrixWorld); return c.world[i].center.distanceTo(e) - c.world[i].radius }
  const c = new Many(all, m.material as THREE.Material, pieces, (i, pass, cam) => {
    if (away && !broken && left > 0 && on) return pass === 'main' ? far(i) < 45 ? 0 : -1 : pass === 'shadow' && far(i) < 20 ? 0 : -1 // still waiting for its levels: whole near by, and further off not yet there
    if (!on || !L[i]) return 0
    if (pass === 'shadow') { const o = cam as THREE.OrthographicCamera, texel = (o.right - o.left) / shadowPx; if (!(texel > 0)) return 0; if (reach[i] < texel * 4) return -1; let k = 0; while (k < 3 && CELLS[k + 1] < texel * 3.6) k++; return k + 1 }
    e.setFromMatrixPosition(main.matrixWorld).applyMatrix4(inv.copy(c.matrixWorld).invert()); const d = pieces[i].box!.clampPoint(e, q).distanceTo(e) * scale * bias * (pass === 'main' ? 1 : 2.5); let k = -1; while (k < 3 && d > CELLS[k + 1] * 250) k++; return k + 1
  }, () => main)
  lodStats.meshes += pieces.length; c.name = 'tile'; c.layers.mask = m.layers.mask; c.userData = { ...m.userData, tiled: true, lod: false }; c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.renderOrder = m.renderOrder; c.customDepthMaterial = m.customDepthMaterial; c.matrixAutoUpdate = false; c.matrixWorld.copy(m.matrixWorld)
  // each tile gets its levels, and when the last has them the index is laid out anew with them
  const ready = () => {
    if (!L.some(l => l)) return; const wide = all.attributes.position.count > 65535, ix = new (wide ? Uint32Array : Uint16Array)(out.reduce((s, t) => s + t.index!.count, 0)); let o = 0, v = 0
    out.forEach((t, i) => { const I = t.index!.array, l = L[i]; for (let k = 0; k < I.length; k++) ix[o + k] = I[k] + v; pieces[i].lv = [[o, l?.full ?? I.length], ...(l?.start.map((s, k): [number, number] => [o + s, l.count[k]]) ?? [])]; o += I.length; v += t.attributes.position.count })
    all.setIndex(new THREE.BufferAttribute(ix, 1))
  }
  out.forEach((t, i) => want(t, scale, weigh(t, m), l => { got[i] = l; if (!--left) { L.push(...got); ready(); out.length = 0 /* or `level` keeps every tile's arrays alive */ } })); return c
}
const at = new THREE.Vector3()
/** Triangles saved, by how near they are; what is in the space one is not in comes last. */
const weigh = (g: THREE.BufferGeometry, m: THREE.Object3D) => { if (!away) return 0; if (!g.boundingSphere) g.computeBoundingSphere(); let top: THREE.Object3D = m; while (top.parent) top = top.parent; return (g.index ? g.index.count : g.attributes.position.count) / (25 + at.copy(g.boundingSphere!.center).applyMatrix4(m.matrixWorld).distanceTo(eyeAt)) * (top === here ? 1 : .001) }
const eyeAt = new THREE.Vector3(); let here: THREE.Object3D | null = null
const eye = new THREE.Vector3(), inv = new THREE.Matrix4(), near = new THREE.Vector3(), size = new THREE.Vector3()
export let lodStats = { meshes: 0, ms: 0 }
let bias = 1, on = true
export const setLod = (v: boolean) => { on = v }
function attach(m: THREE.Mesh, main: THREE.Camera) {
  seen.add(m); const mat = m.material as THREE.Material; if (m.userData.lod === false || Array.isArray(mat) || !mat || mat.transparent || mat.alphaTest > 0 || mat.alphaHash) return
  for (let o: THREE.Object3D | null = m; o; o = o.parent) if (/^sky$|terrain|backdrop|water|^flora/.test(o.name) || o.userData.lod === false) return
  const g = m.geometry, skinned = (m as THREE.SkinnedMesh).isSkinnedMesh; if (!g?.attributes?.position || (g as any).isInstancedBufferGeometry || m.onBeforeRender !== usual.onBeforeRender || m.onBeforeShadow !== usual.onBeforeShadow) return
  m.updateWorldMatrix(true, false) // something just added has never been placed: read as it is, a ring is a metre wide and thirty metres off
  const e = m.matrixWorld.elements; let scale = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])) || 1
  const many = (m as THREE.InstancedMesh).isInstancedMesh; if (many) { const a = (m as THREE.InstancedMesh).instanceMatrix.array; scale *= Math.hypot(a[0], a[1], a[2]) || 1 }
  if (!skinned && !many && !m.userData.tiled) { const t = split(m, scale, main); if (t) { m.userData.tiled = true; m.layers.disableAll(); m.add(t); seen.add(t); return } }
  want(g, scale, weigh(g, m), L => { if (L && m.geometry === g && m.onBeforeRender === usual.onBeforeRender && m.onBeforeShadow === usual.onBeforeShadow) hook(m, g, L, scale, skinned, many, main) })
}
function hook(m: THREE.Mesh, g: THREE.BufferGeometry, L: Lods, scale: number, skinned: boolean, many: boolean, main: THREE.Camera) {
  lodStats.meshes++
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
export function sweepLod(ctx: Ctx, budget: number, byWorkers = false) {
  const t = performance.now(); away = byWorkers; here = ctx.space.scene; eyeAt.copy(ctx.player.position); bias = ctx.quality === 'low' ? 2.6 : ctx.quality === 'medium' ? 1.7 : 1.2; shadowPx = ctx.quality === 'high' ? 2048 : ctx.quality === 'medium' ? 1536 : 1024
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
