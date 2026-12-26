/** Fruit trees, grown by the forest's own tree builder and lit by its material, so an apple tree belongs beside the oaks.
 *  wild.ts and garden.ts say where the trees stand; the forest's culling hook decides what is drawn. */
import * as THREE from 'three'
import type { Ctx, Quality } from '../core/types.ts'
import { floraMaterial } from '../world/flora/material.ts'
import { bearers } from '../world/flora/blossom.ts'
import { onCull, yawOn } from '../world/flora/scatter.ts'
import { L } from '../world/flora/texture.ts'
import { SPEC, buildTree, type Kind } from '../world/flora/trees.ts'
import { FRUIT_TREES, type FruitTree } from '../world/flora/fruit.ts'
import { hex } from '../world/flora/geo.ts'
import { Many, type Piece } from '../core/many.ts'
import type { P3 } from './geo.ts'
type Spec = (typeof SPEC)['oak']
type Tint = [number, number, number]
/** Fruit trees are drawn up at forest size, then planted at this scale, so bark, limbs and leaves keep the forest's proportions. */
const K = 0.62
type Fruiter = FruitTree
const spec = (h: number, w: number, trunk: number, bark: number, col: string, spray: number, o: Partial<Spec>, rings: Spec['sculpt']['rings'], len = 0.52, q = 0.82): Spec =>
  ({ h, w, clear: 0.27, trunk, bark, barkCol: hex(col), moss: 0.4, roots: 5, lean: 0.07, twist: 0.35, twigs: true, ...o, sculpt: { rings, q, spray, len, gap: 0.215, hang: 0.5, stand: 0.5 } })
const OWN: Record<string, Fruiter> = {
  apple: { name: 'apple tree', like: 'oak', tint: [1.05, 1.04, 0.86], bloom: [1.02, 1.08, 1.1], fruit: 0.135, n: 20, spec: spec(6, 2.7, 0.32, L.barkOak, '#94785f', L.sprayBeech, { twist: 0.5, lean: 0.12 }, [[5, 0.1, 0.72, 0.95], [4, 0.36, 0.6, 1.1], [2, 0.6, 0.25, 1.15], [1, 0.32, 0, 1.2]]) },
  hazelnut: { name: 'hazel', like: 'birch', tint: [0.92, 1, 0.86], bloom: [1, 1, 1], fruit: 0.195, n: 20, spec: spec(5, 2.5, 0.22, L.barkBeech, '#a58a68', L.sprayBeech, { clear: 0.2, moss: 0.25, lean: 0.03 }, [[5, 0.14, 0.7, 0.95], [4, 0.42, 0.55, 1], [2, 0.62, 0.25, 1], [1, 0.32, 0, 1.1]], 0.6) },
  chestnut: { name: 'chestnut', like: 'elder', tint: [1.08, 1.05, 0.88], bloom: [1, 1, 1], fruit: 0.233, n: 22, spec: spec(8.4, 3.3, 0.42, L.barkOak, '#87705a', L.sprayBeech, { moss: 0.5, roots: 6 }, [[5, 0.1, 0.74, 1.25], [5, 0.36, 0.64, 1.35], [3, 0.6, 0.34, 1.35], [1, 0.34, 0, 1.6]], 0.7) },
  acorn: { name: 'oak', like: 'oak', tint: [0.94, 0.98, 0.9], bloom: [1, 1, 1], fruit: 0.202, n: 24, spec: spec(8.4, 3.7, 0.46, L.barkOak, '#8a6d55', L.sprayOak, { moss: 0.6, roots: 6 }, [[6, 0.1, 0.74, 1.3], [5, 0.36, 0.62, 1.45], [3, 0.6, 0.3, 1.45], [1, 0.32, 0, 1.75]], 0.6) },
}
/** apple, hazel, chestnut and oak are ours; the rest, plum and pear among them, come from flora/fruit.ts. */
export const TREES: Record<string, Fruiter> = { ...OWN, ...FRUIT_TREES }
const IDS = Object.keys(TREES)
/** full: bearing size. bloom: the same tree in flower. young: a sapling, planted at its own scale. */
export type Age = 'full' | 'bloom' | 'young'
export interface TreeShape { anchors: P3[]; /** every bunch: bunch i is picked with anchor i % anchors.length */ bunches: P3[]; r: number; h: number }
interface Level { src: THREE.BufferGeometry; mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; buf: THREE.InstancedInterleavedBuffer; near: number; far: number; n: number }
interface Grown { shape: TreeShape; levels: Level[]; shade: Level }
export interface Standing { id: string; age: Age; v: number; x: number; y: number; z: number; s: number; yaw: number; lean: number; seed: number }
const grown = new Map<string, Grown>(), group = new THREE.Group(), groves = new Map<string, Standing[]>()
let quality: Quality = 'high', planes: THREE.Plane[] = []
let lens = new THREE.Vector3(0, 1e6, 0) // the camera itself; eye is where it was when trees were last chosen
const eye = new THREE.Vector3(0, 1e6, 0), STRIDE = 8, MAX = 96
/** The forest shader reads a plant's width from its seed; these five keep the width as built, so fruit hangs where the leaves are. */
export const seedOf = (k: number) => (Math.abs(Math.round(k)) % 5 + 0.5) / 5.31
/** Which way a tree with this seed rocks when shaken. */
export const rock = (seed: number, out: THREE.Vector2) => out.set(Math.cos(seed * 40), Math.sin(seed * 40))
function level(src: THREE.BufferGeometry, near: number, far: number, lod: number[], shade: boolean): Level {
  const geo = new THREE.InstancedBufferGeometry(); for (const k in src.attributes) geo.setAttribute(k, src.attributes[k]); geo.setIndex(src.index)
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * STRIDE), STRIDE); buf.setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute('iPos', new THREE.InterleavedBufferAttribute(buf, 4, 0)); geo.setAttribute('iRot', new THREE.InterleavedBufferAttribute(buf, 4, 4)); geo.instanceCount = 0
  const mesh = new THREE.Mesh(geo, floraMaterial(lod)); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.name = shade ? 'shadow' : 'tree'
  const l: Level = { src, mesh, geo, buf, near, far, n: 0 }
  if (shade) { mesh.castShadow = true; mesh.userData.noReflect = true; mesh.customDepthMaterial = floraMaterial(lod, 0, true); mesh.onBeforeShadow = () => { geo.instanceCount = l.n }; mesh.onAfterShadow = () => { geo.instanceCount = 0 } } else mesh.receiveShadow = true
  group.add(mesh); return l
}
/** The builder reads its kinds from SPEC: lend it ours for one call. */
function build(kind: Kind, s: Spec, variant: number, fine: boolean) { const own = SPEC[kind]; SPEC[kind] = s; try { return buildTree(kind, variant, fine) } finally { SPEC[kind] = own } }
/** Small crowns have thin leaf cover: draw the hull behind it inwards so it reads as shade, never as a green ball. */
function sink(g: THREE.BufferGeometry, by: number) { const P = g.attributes.position.array, N = g.attributes.normal.array, D = g.attributes.aData.array, C = g.attributes.aCol.array; for (let i = 0; i < P.length / 3; i++) if (D[i * 4 + 3] > 5.99) { for (let k = 0; k < 3; k++) P[i * 3 + k] -= N[i * 3 + k] * by; C[i * 4 + 3] *= 0.6 } }
/** Places for fruit: leaf sprays round the skirt of the crown, well apart, a little proud of the leaves. */
function hang(g: THREE.BufferGeometry, n: number, h: number): P3[] {
  const P = g.attributes.position.array, N = g.attributes.normal.array, D = g.attributes.aData.array, all: P3[] = [], out: P3[] = []
  for (let i = 0; i < P.length / 3; i += 1) { const m = D[i * 4 + 3]; if (m < 4.9 || m > 5.99 || Math.abs(m - 5.5) < 0.01 /* moss on the trunk */ || N[i * 3 + 1] > 0.45 || N[i * 3 + 1] < -0.75 || P[i * 3 + 1] > h * 0.86) continue; all.push([P[i * 3] + N[i * 3] * 0.24, P[i * 3 + 1] + N[i * 3 + 1] * 0.14, P[i * 3 + 2] + N[i * 3 + 2] * 0.24]) }
  for (let gap = 1.5; out.length < n && gap > 0.3; gap *= 0.8) for (let i = 0; i < all.length && out.length < n; i++) { const p = all[(i * 7919) % all.length]; if (out.every(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > gap)) out.push(p) }
  return out.map(p => [p[0] * K, p[1] * K, p[2] * K])
}
function grow(id: string, age: Age, v: number): Grown {
  if (age === 'bloom' && TREES[id].bloom.every(c => c === 1)) age = 'full' // no showy flowers
  if (TREES[id].single) v = 0
  const key = id + age + v; let g = grown.get(key); if (g) return g
  const T = TREES[id], fine = quality !== 'low', S = T.spec, bloom = age === 'bloom', base = IDS.indexOf(id) * 2 + v
  const s: Spec = age === 'young' ? { ...S, h: 3.6, w: 1.15, clear: 0.36, trunk: 0.1, roots: 0, moss: 0.05, sculpt: { ...S.sculpt, rings: [[3, 0.14, 0.6, 0.52], [2, 0.45, 0.4, 0.55], [1, 0.72, 0, 0.5]], len: S.sculpt.len * 0.85, gap: 0.26 } }
    : bloom ? { ...S, sculpt: { ...S.sculpt, spray: L.sprayCherry, wall: L.wallCherry, len: 0.44, gap: 0.24, hang: 0.3, stand: 0.35 } } : S
  const t = build(bloom ? 'cherry' : T.like, s, base, fine), far = quality === 'high' ? 1 : quality === 'medium' ? 0.8 : 0.55, a = 26 * far, b = 48 * far, end = 230 * far, w = (f: number) => Math.max(1, f * 0.022)
  if (!bloom) { if (fine) sink(t.lods[0], 0.2); sink(t.lods[1], 0.12) }
  const cut = (geo: THREE.BufferGeometry, n: number, f: number, last = false) => level(geo, n, f, [n ? n - w(n) : -1, n, last ? f * 0.82 : f - w(f), f], false)
  const levels = fine ? [cut(t.lods[0], 0, a), cut(t.lods[1], a, b), cut(t.lods[2], b, end, true)] : [cut(t.lods[1], 0, b), cut(t.lods[2], b, end, true)]
  const spots = hang(fine ? t.lods[0] : t.lods[1], T.n * 2, s.h)
  if (T.hold) for (const p of spots) (p as Hung).droop = T.hold.droop ?? 0
  g = { shape: { anchors: spots.slice(0, T.single ? T.bush ? 4 : 5 : 20) /* what one ripening gives; every bunch belongs to one of these */, bunches: spots, r: s.trunk * K * 1.2, h: s.h * K }, levels, shade: level(t.shadow, 0, fine ? 60 * far : 32, [-1, 0, 1e5, 2e5], true) }
  grown.set(key, g); return g
}
export const treeShape = (id: string, v = 0): TreeShape => grow(id, 'full', v).shape
/** How far the camera is from a spot; the camera can be nearer to a branch than the player is. */
export const eyeDist = (x: number, y: number, z: number) => Math.hypot(x - lens.x, y - lens.y, z - lens.z)
/** True once the camera has moved enough since the last call for close-up detail to need choosing again. */
const seen = new THREE.Vector3(1e9, 0, 0)
export const eyeMoved = () => { if (seen.distanceToSquared(lens) < 1) return false; seen.copy(lens); return true }
/** The list of trees one system keeps; fill it, then call replant(). */
export function grove(name: string): Standing[] { let g = groves.get(name); if (!g) groves.set(name, g = []); return g }
const pack = (t: Tint, k: number) => { const q = (c: number, j: number) => Math.max(0, Math.min(255, Math.round(c * (1 + 0.07 * Math.sin(k * 9.1 + j)) * 127.5))); return q(t[0], 0) * 65536 + q(t[1], 1) * 256 + q(t[2], 2) }
const footing = new WeakMap<Standing, number>(), turned = (t: Standing) => { let y = footing.get(t); if (y === undefined) footing.set(t, y = yawOn(t.yaw, t.x, t.z)); return y } // roots lie along the slope
function put(l: Level, t: Standing, tint: number) { if (l.n >= MAX) return; const a = l.buf.array as Float32Array, o = l.n++ * STRIDE; a[o] = t.x; a[o + 1] = t.y; a[o + 2] = t.z; a[o + 3] = t.s * K; a[o + 4] = turned(t); a[o + 5] = tint; a[o + 6] = t.lean; a[o + 7] = t.seed }
function flush(l: Level) { l.mesh.visible = l.n > 0; l.geo.instanceCount = l.n; if (!l.n) return; l.buf.clearUpdateRanges(); l.buf.addUpdateRange(0, l.n * STRIDE); l.buf.needsUpdate = true }
/** All far trees are one call a pass, and so are all tree shadows, whatever their kinds: each tree has its own copy of the few triangles, with what the shader wants to know of it at every point. */
class Stand {
  mesh: Many | null = null; private list: Standing[] = []; private shapes = ''; private was: number[][] = []; private at: number[] = []
  constructor(private of: (g: Grown) => Level, private shade: boolean) {}
  set(all: Standing[], tint: (t: Standing) => number) {
    const vals = all.map(t => [t.x, t.y, t.z, t.s * K, turned(t), tint(t), t.lean, t.seed]), shapes = all.map(t => t.id + t.age + t.v).join(); this.list = all
    if (shapes !== this.shapes || !this.mesh) { this.shapes = shapes; this.was = vals; this.build(vals); return }
    const g = this.mesh.geometry, P = g.attributes.iPos as THREE.BufferAttribute, Q = g.attributes.iRot as THREE.BufferAttribute
    vals.forEach((v, i) => { const w = this.was[i]; if (v.every((q, k) => q === w[k])) return; const a = this.at[i], n = this.at[i + 1] - a; for (let k = a; k < a + n; k++) { P.setXYZW(k, v[0], v[1], v[2], v[3]); Q.setXYZW(k, v[4], v[5], v[6], v[7]) } for (const q of [P, Q]) { q.addUpdateRange(a * 4, n * 4); q.needsUpdate = true } this.ball(i, v, this.mesh!.pieces[i].sph); this.mesh!.world[i].copy(this.mesh!.pieces[i].sph) }); this.was = vals
  }
  private ball(i: number, v: number[], out: THREE.Sphere) { const r = TREES[this.list[i].id].spec.h * v[3] * 0.75; out.center.set(v[0], v[1] + r, v[2]); out.radius = r * 1.3 + 0.8 }
  private build(vals: number[][]) {
    if (this.mesh) { group.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null } if (!vals.length) return
    const src = this.list.map(t => this.of(grow(t.id, t.age, t.v)).src), V = src.reduce((s, g) => s + g.attributes.position.count, 0), I = new Uint32Array(src.reduce((s, g) => s + g.index!.count, 0)), g = new THREE.BufferGeometry(), P = new Float32Array(V * 4), Q = new Float32Array(V * 4), pieces: Piece[] = []
    for (const [k, a] of Object.entries(src[0].attributes)) { const arr = new (a.array.constructor as Float32ArrayConstructor)(V * a.itemSize); let o = 0; for (const s of src) { arr.set(s.attributes[k].array as Float32Array, o); o += s.attributes[k].array.length } g.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize, a.normalized)) }
    let v = 0, o = 0; this.at = [0]; src.forEach((s, i) => { const q = vals[i], n = s.attributes.position.count, ix = s.index!.array; for (let k = v; k < v + n; k++) { P.set([q[0], q[1], q[2], q[3]], k * 4); Q.set([q[4], q[5], q[6], q[7]], k * 4) } for (let k = 0; k < ix.length; k++) I[o + k] = ix[k] + v; const sph = new THREE.Sphere(); this.ball(i, q, sph); pieces.push({ sph, lv: [[o, ix.length]] }); o += ix.length; v += n; this.at.push(v) })
    g.setAttribute('iPos', new THREE.BufferAttribute(P, 4)); g.setAttribute('iRot', new THREE.BufferAttribute(Q, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4)
    const one = this.of(grow(this.list[0].id, this.list[0].age, this.list[0].v)), m = this.mesh = new Many(g, one.mesh.material as THREE.Material, pieces, i => { const t = this.list[i], d = Math.hypot(t.x - eye.x, t.y - eye.y, t.z - eye.z); return this.shade ? d < one.far ? 0 : -1 : d > one.near * 0.9 - 1.5 && d < one.far + 0.8 ? 0 : -1 }, () => camera!)
    m.water = false; m.matrixAutoUpdate = false; m.frustumCulled = false; m.name = this.shade ? 'shadow' : 'far'; if (this.shade) { m.castShadow = true; m.userData.noReflect = true; m.customDepthMaterial = one.mesh.customDepthMaterial; m.level = ((was) => (i, pass, cam) => pass === 'shadow' ? was(i, pass, cam) : -1)(m.level) } else m.receiveShadow = true; group.add(m)
  }
}
let camera: THREE.Camera | null = null
const last = (g: Grown) => g.levels[g.levels.length - 1], stands = [new Stand(last, false), new Stand(g => g.shade, true)]
/** Works out afresh which trees are drawn, and at which level. */
export function replant(changed = true) {
  for (const g of grown.values()) { for (const l of g.levels) l.n = 0 }
  for (const list of groves.values()) for (const t of list) {
    const T = TREES[t.id], g = grow(t.id, t.age, t.v), d = Math.hypot(t.x - eye.x, t.y - eye.y, t.z - eye.z), r = T.spec.h * K * t.s * 0.75, tint = pack(t.age === 'bloom' && T.bloom.some(c => c !== 1) ? T.bloom : T.tint, t.x + t.z)
    let out = false; for (let i = 0; i < Math.min(5, planes.length); i++) { const p = planes[i], n = p.normal; if (n.x * t.x + n.y * (t.y + r) + n.z * t.z + p.constant < -r * 1.3 - 0.8 - d * 0.03) { out = true; break } }
    if (!out) for (const l of g.levels) if (l !== last(g) && d > l.near * 0.9 - 1.5 && d < l.far + 0.8) put(l, t, tint)
  }
  for (const g of grown.values()) { for (const l of g.levels) flush(l) }
  if (!changed) return; const all = [...groves.values()].flat(), tint = (t: Standing) => { const T = TREES[t.id]; return pack(t.age === 'bloom' && T.bloom.some(c => c !== 1) ? T.bloom : T.tint, t.x + t.z) }; for (const s of stands) s.set(all, tint)
}
/** Grows every wild shape while the loading screen is up. */
export async function setupOrchard(ctx: Ctx) {
  quality = ctx.quality; lens = ctx.cam.camera.position; camera = ctx.cam.camera; group.name = 'gather:orchard'; ctx.spaces.world.scene.add(group)
  for (const id of IDS) for (let v = 0; v < (TREES[id].single ? 1 : 2); v++) { grow(id, 'full', v); await new Promise(r => setTimeout(r)) }
  // The ones the garden grows, ready in every age, so nothing stalls on the morning they flower.
  for (const id of ['apple', 'plum', 'pear', 'hazelnut', 'acorn']) for (let v = 0; v < 2; v++) for (const age of ['young', 'bloom'] as const) { grow(id, age, v); await new Promise(r => setTimeout(r)) }
  bearers.push((e, r, found) => { for (const list of groves.values()) for (const t of list) if (t.age === 'bloom' && TREES[t.id].bloom.some(c => c !== 1) && Math.hypot(t.x - e.x, t.z - e.z) < r) found({ geo: grow(t.id, 'bloom', t.v).levels[0].src, x: t.x, y: t.y, z: t.z, s: t.s * K, yaw: t.yaw, tall: 1, tip: t.lean, seed: t.seed, tint: TREES[t.id].bloom }) }) // real flowers up close
  onCull((p, e) => { planes = p; eye.copy(e); replant(false) })
}
const dir = new THREE.Vector2()
/** Where the shader puts a tree, for hanging fruit on it. */
export function treeMatrix(t: Standing, out: THREE.Matrix4): THREE.Matrix4 {
  out.makeRotationY(t.yaw); const e = out.elements; rock(t.seed, dir); for (let i = 0; i < 11; i++) e[i] *= t.s
  e[4] = t.lean * t.s * dir.x; e[6] = t.lean * t.s * dir.y; e[12] = t.x; e[13] = t.y; e[14] = t.z; return out
}
/** Fruit hangs in twos and threes: where each sits round its stem, in fruit widths, and its size. One bunch falls as one pickup. */
const BUNCH: [number, number, number, number][] = [[0, 0, 0, 1], [0.62, 0.3, 0.12, 0.9], [-0.28, 0.55, 0.55, 0.82]]
export const bunch = (id: string, i: number) => { const h = TREES[id]?.hold; return h ? h.few + (i * 7 + 3) % 5 % (h.many - h.few + 1) : i % 5 < 2 ? 2 : 3 }
/** Matrix of fruit q of bunch i on a tree, before the tree's own. */
export function hangAt(a: P3, i: number, q: number, size: number, out: THREE.Matrix4): THREE.Matrix4 {
  const droop = (a as Hung).droop, t = i * 2.4, c = Math.cos(t), n = Math.sin(t), turn = i * 1.9 + q * 2.1
  if (droop === undefined) { const o = BUNCH[q], k = size * o[3]; return out.makeRotationY(turn).scale(scl.setScalar(k)).setPosition(a[0] + (o[0] * c + o[2] * n) * size, a[1] - k * 0.92 - o[1] * size * 0.7, a[2] + (o[2] * c - o[0] * n) * size) }
  // Hung by the top of its stalk, each leaning its own way, no two of a size, never in a row.
  const k = size * (0.84 + 0.3 * ((i * 0.618 + q * 0.37) % 1)), lean = (0.08 + droop) * (q % 2 ? -1 : 1) * (0.6 + 0.8 * ((i * 0.41) % 1)), s = q ? size * 0.55 : 0, x = a[0] + c * s, y = a[1] - (q ? size * (0.35 + 0.4 * ((i * 0.27) % 1)) : 0), z = a[2] - n * s
  scl.set(0, -0.92 * k, 0); out.makeRotationFromEuler(tilt.set(lean, turn, 0, 'YXZ')); scl.applyMatrix4(out); const e = out.elements; for (let j = 0; j < 11; j++) e[j] *= k
  return out.setPosition(x + scl.x, y + scl.y, z + scl.z)
}
type Hung = P3 & { droop?: number }
const tilt = new THREE.Euler()
const scl = new THREE.Vector3()
