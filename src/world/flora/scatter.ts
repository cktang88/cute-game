import * as THREE from 'three'
import { floraMaterial, shared } from './material.ts'
import { heightAt } from '../layout.ts'
/** Floats per instance: x y z scale | yaw tint lean seed */
export const STRIDE = 8
/** A slot kept for a plant removed when cutting a pass or putting down a building. */
export const BURIED = -99
/** Packs a ground gradient into the lean slot: the plant is sheared to lie along the slope. */
export const onSlope = (gx: number, gz: number) => { const q = (v: number) => Math.max(0, Math.min(255, Math.round((v + 1) * 127.5))); return 1000 + q(gx) * 256 + q(gz) }
/** Whole turns added to a tree's yaw carry the slope it stands on, so its roots can lie along the ground (material.ts). */
export const yawOn = (yaw: number, x: number, z: number) => { const T = Math.PI * 2, e = 0.7, q = (v: number) => Math.max(0, Math.min(63, Math.round((v + 1) * 31.5))), y = Math.min(T - 0.02, Math.max(0.02, yaw - Math.floor(yaw / T) * T)); return y + T * (1 + q((heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e)) + 64 * q((heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e))) }
export class Bag {
  a: number[] = []
  get n() { return this.a.length / STRIDE }
  /** tint multiplies plant colour, 1 = unchanged, up to 2. */
  add(x: number, y: number, z: number, s: number, yaw: number, tint: readonly [number, number, number] = [1, 1, 1], lean = 0, seed = 0) {
    const q = (v: number) => Math.max(0, Math.min(255, Math.round(v * 127.5)))
    this.a.push(x, y, z, s, yaw, q(tint[0]) * 65536 + q(tint[1]) * 256 + q(tint[2]), lean, seed)
  }
}
export interface Lod { geo: THREE.BufferGeometry; near: number; far: number }
export interface ScatterOpt { radius: number; cell?: number; /** may be removed by clearGround */ soft?: boolean; bend?: number; shadow?: { geo: THREE.BufferGeometry; far: number }; /** where to reach for it, off the plant's foot, when it is one part of a patch */ mid?: readonly [number, number]; /** stems or caps in that part */ count?: number; /** room for plants that come later (lands.ts) */ room?: number; /** costly close by: of all scatters with this mark together, only so many of the nearest plants are drawn at their finest */ few?: number; /** own material for a given fade range */ mat?: (lod: number[]) => THREE.Material }
interface Cell { x: number; y: number; z: number; r: number; o: number; n: number }
const STEP = 8
interface Draw { mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; buf: THREE.InstancedInterleavedBuffer; near: number; far: number; n: number }
/** Only trees and tall bushes are worth a second drawing in the lake mirror. */
const reflects = (n: string) => n.endsWith('far') || n.startsWith('bush') || n.startsWith('rock') || /^(oak|birch|pine|beech|willow|cherry|maple|elder)\d/.test(n)
export const all: Scatter[] = []
/** Hide (or bring back) every small plant whose foot is on cleared ground. */
export function applyClearing(isClear: (x: number, z: number) => boolean) { for (const s of all) if (s.soft) s.clear(isClear); last.elements[12] = 1e9 }
/** Take the big shrubs out of a spot for good, foot within r (explore uses it so nothing hides its small finds). */
export function removeShrubs(x: number, z: number, r: number) { for (const s of all) if (/^(bush|bramble|sapling)/.test(s.name)) s.remove(x, z, r) }
/** A random plant whose name matches, within r of x,z: fills out with x, y, z, scale. For anything that wants to land on a flower. */
export function pickPlant(re: RegExp, x: number, z: number, r: number, out: number[]): boolean {
  for (let t = 0; t < 8; t++) { const s = all[Math.floor(Math.random() * all.length)]; if (s && re.test(s.name) && s.pick(x, z, r, out)) return true } return false
}
export const scatterStats = () => all.map(s => ({ name: s.name, n: s.total, draws: s.draws.map(d => [d.n, d.n * (d.geo.index!.count / 3)]), shadow: s.shadow && [s.shadow.n, s.shadow.n * s.shadow.geo.index!.count / 3] }))
/** One plant kind across the whole valley: CPU cell culling into one instanced draw per level of detail. */
export class Scatter {
  draws: Draw[] = []; shadow: Draw | null = null; total: number
  private radius: number
  /** trees taller than usual keep their detail longer, up to this factor (material.ts, impostor.ts) */ private stretch = 1
  /** height of one a unit in size */ private tall = 0.3; soft: boolean; private full: Float32Array | null = null; private bare: Uint8Array | null = null; private rest: Float32Array | null = null; private plain: Map<number, [number, number]> | null = null; private mid: readonly [number, number]; count: number
  private data: Float32Array; private cells: Cell[] = []
  /** A short list to test while looking around. The cells themselves and their order never change. */
  private nearby: { x: number; z: number; reach: number; cells: Cell[]; n: number } | null = null
  name: string; few = 0; private reachFine = 0
  constructor(name: string, scene: THREE.Scene, lods: Lod[], bag: Bag, opt: ScatterOpt, detail = 1) {
    this.name = name; this.few = opt.few ?? 0
    this.soft = opt.soft ?? false; this.mid = opt.mid ?? [0, 0]; this.count = opt.count ?? 0; this.radius = opt.radius; if (/^(oak|birch|pine|beech|willow|cherry|maple|elder)\d$|^treesfar$/.test(name)) this.stretch = 1.35; const N = bag.n; this.total = opt.room ?? N; const C = opt.cell ?? 16, map = new Map<number, number[]>()
    for (let i = 0; i < N; i++) { const k = Math.floor(bag.a[i * STRIDE] / C + 512) * 4096 + Math.floor(bag.a[i * STRIDE + 2] / C + 512); let l = map.get(k); if (!l) map.set(k, l = []); l.push(i) }
    this.data = new Float32Array(this.total * STRIDE); let o = 0
    for (const l of map.values()) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, s = 0; const start = o
      for (const i of l) { const b = i * STRIDE; for (let k = 0; k < STRIDE; k++) this.data[o * STRIDE + k] = bag.a[b + k]
        // Keep the seeded order and the original cell bounds. Picking and regrowth read the stored scale.
        if (bag.a[b + 1] === BURIED) this.data[o * STRIDE + 3] = 0
        o++
        const x = bag.a[b], y = bag.a[b + 1], z = bag.a[b + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); s = Math.max(s, bag.a[b + 3]) }
      const h = opt.radius * s; this.cells.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 + h, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + h * 1.15, o: start, n: l.length })
    }
    if (!this.total) return
    if (lods[0]) this.tall = this.body(lods[0].geo)[1]
    lods.forEach((l, i) => { const near = l.near * detail, far = l.far * detail, w = (f: number) => Math.max(1, f * 0.022), last = i === lods.length - 1
      this.draws.push(this.make(scene, l.geo, near, far, opt.mat ? [near * 0.74, near * 0.86, far * 0.82, far] : [near ? near - w(near) : -1, near ? near : 0, last ? far * 0.82 : far - w(far), far], opt.bend ?? 0, false, opt.mat)) })
    if (opt.shadow) this.shadow = this.make(scene, opt.shadow.geo, 0, opt.shadow.far, [-1, 0, 1e5, 2e5], opt.bend ?? 0, true)
    if (this.cells.length >= 48) {
      const reach = Math.max((this.draws.at(-1)?.far ?? 0) * this.stretch, this.shadow?.far ?? 0)
      this.nearby = { x: Infinity, z: 0, reach: reach + STEP, cells: new Array(this.cells.length), n: 0 }
    }
    all.push(this)
  }
  /** Half width and height of a plant one unit tall, leaf cards included, so it knows when it blocks the view of the player. */
  private body(geo: THREE.BufferGeometry): [number, number] { const p = geo.attributes.position, c = geo.attributes.aCorner; let w = 0, h = 0
    for (let i = 0; i < p.count; i++) { const e = c && c.getZ(i) > 0.5 ? Math.hypot(c.getX(i), c.getY(i)) * 0.7 : 0; w = Math.max(w, Math.hypot(p.getX(i), p.getZ(i)) + e); h = Math.max(h, p.getY(i) + e) }
    return [Math.round(Math.min(w, 1.6) * 8.5) / 10, Math.round(h * 10) / 10] }
  /** Puts these plants, a list for each tile, in place of all it held. Each tile becomes a cell. */
  protected fill(tiles: Float32Array[]) { let o = 0; this.nearby = null; this.cells = []; for (const a of tiles) { const n = Math.min(a.length / STRIDE, this.total - o); if (n <= 0) break; this.data.set(n * STRIDE < a.length ? a.subarray(0, n * STRIDE) : a, o * STRIDE)
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, s = 0; for (let b = 0; b < n * STRIDE; b += STRIDE) { x0 = Math.min(x0, a[b]); x1 = Math.max(x1, a[b]); y0 = Math.min(y0, a[b + 1]); y1 = Math.max(y1, a[b + 1]); z0 = Math.min(z0, a[b + 2]); z1 = Math.max(z1, a[b + 2]); s = Math.max(s, a[b + 3]) }
    const h = this.radius * s; this.cells.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 + h, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + h * 1.15, o, n }); o += n } }
  /** Takes it out of the world and gives its memory back. */
  dispose() { const i = all.indexOf(this); if (i >= 0) all.splice(i, 1); stale.delete(this); for (const d of [...this.draws, ...(this.shadow ? [this.shadow] : [])]) { d.mesh.removeFromParent(); d.geo.dispose(); (d.mesh.material as THREE.Material).dispose(); d.mesh.customDepthMaterial?.dispose() } }
  /** plants it holds now */ count2() { let n = 0; for (const c of this.cells) n += c.n; return n }
  private make(scene: THREE.Scene, src: THREE.BufferGeometry, near: number, far: number, lod: number[], bend: number, shadow: boolean, mat?: (lod: number[]) => THREE.Material): Draw {
    const body = this.body(src)
    const geo = new THREE.InstancedBufferGeometry(); for (const k in src.attributes) geo.setAttribute(k, src.attributes[k]); geo.setIndex(src.index)
    const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(this.total * STRIDE), STRIDE); buf.setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute('iPos', new THREE.InterleavedBufferAttribute(buf, 4, 0)); geo.setAttribute('iRot', new THREE.InterleavedBufferAttribute(buf, 4, 4)); geo.instanceCount = 0
    const mesh = new THREE.Mesh(geo, mat ? mat(lod) : floraMaterial(lod, bend, false, body)); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.userData.noReflect = !reflects(this.name); mesh.name = `flora:${this.name}${shadow ? ':shadow' : ''}`
    const d: Draw = { mesh, geo, buf, near: near * (mat ? 0.74 : 0.9) - 1.5, far, n: 0 }
    if (shadow) { // Drawn only into shadow maps, from its own unculled list, so trees behind the camera still cast.
      mesh.castShadow = true; mesh.customDepthMaterial = floraMaterial(lod, bend, true, body)
      mesh.onBeforeShadow = () => { geo.instanceCount = d.n }; mesh.onAfterShadow = () => { geo.instanceCount = 0 }
      // Its bounds follow what it holds (cull below), so sun.ts can leave it out: of the far shadow map on the frames that keep it, and always if it is no tree.
      mesh.frustumCulled = true; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); if (!/shade$/.test(this.name)) mesh.userData.shadow = { far: false }
    } else mesh.receiveShadow = true
    scene.add(mesh); return d
  }
  pick(x: number, z: number, r: number, out: number[]) {
    const n = this.cells.length, k0 = Math.floor(Math.random() * n); for (let k = 0; k < n; k++) { const c = this.cells[(k0 + k) % n]; if (Math.hypot(c.x - x, c.z - z) > r) continue; const o = (c.o + Math.floor(Math.random() * c.n)) * STRIDE; if (!this.data[o + 3]) continue; for (let i = 0; i < 4; i++) out[i] = this.data[o + i]; return true } return false
  }
  remove(x: number, z: number, r: number) {
    this.full ??= new Float32Array(this.total).map((_, i) => this.data[i * STRIDE + 3])
    for (const c of this.cells) if (Math.hypot(c.x - x, c.z - z) < r + c.r) for (let i = c.o; i < c.o + c.n; i++) { const o = i * STRIDE; if ((this.data[o] - x) ** 2 + (this.data[o + 2] - z) ** 2 < r * r) this.data[o + 3] = this.full[i] = 0 }
  }
  clear(isClear: (x: number, z: number) => boolean) {
    this.full ??= new Float32Array(this.total).map((_, i) => this.data[i * STRIDE + 3]); this.bare ??= new Uint8Array(this.total)
    for (let i = 0; i < this.total; i++) { const o = i * STRIDE; this.data[o + 3] = (this.bare[i] = isClear(this.data[o], this.data[o + 2]) ? 1 : 0) ? 0 : this.full[i] }
  }
  /** Takes out for good every plant the test names; it gets the foot and the plant's height. Pauses now and then, so the work can be spread over frames. */
  *weed(bad: (x: number, y: number, z: number, tall: number) => boolean): Generator<void, void, void> { const h = this.tall, d = this.data
    for (let i = 0; i < this.total; i++) { if (i % 64 === 63) yield; const o = i * STRIDE, s = d[o + 3]; if (s > 0 && bad(d[o], d[o + 1], d[o + 2], h * s)) { d[o + 3] = 0; if (this.full) this.full[i] = 0; stale.add(this) } } }
  /** Size of plant i now, 0 when it is cleared away. */
  size(i: number) { return this.data[i * STRIDE + 3] }
  /** Where a hand reaches for plant i. */
  foot(i: number, out: number[]) { const d = this.data, o = i * STRIDE, a = d[o + 4], s = this.full?.[i] ?? d[o + 3], g = (d[o + 7] % 2 * 5.31) % 1, k = (0.86 + 0.28 * g) * s, X = (Math.cos(a) * this.mid[0] + Math.sin(a) * this.mid[1]) * k, Z = (Math.cos(a) * this.mid[1] - Math.sin(a) * this.mid[0]) * k; out[0] = d[o] + X; out[2] = d[o + 2] + Z; out[1] = (X || Z) && d[o + 1] > 0.1 ? heightAt(out[0], out[2]) : d[o + 1] }
  /** Shows plant i at a part of its full size, leaning a little further than it does; two whole added to its seed takes its berries off (material.ts). */
  grow(i: number, g: number, sway: number, picked: boolean) {
    this.full ??= new Float32Array(this.total).map((_, k) => this.data[k * STRIDE + 3]); this.rest ??= new Float32Array(this.total).map((_, k) => this.data[k * STRIDE + 6]); const o = i * STRIDE
    this.data[o + 3] = this.bare?.[i] ? 0 : this.full[i] * g; if (this.rest[i] < 50) this.data[o + 6] = this.rest[i] + sway; const w = this.data[o + 7]; this.data[o + 7] = w - w % 4 + w % 2 + (picked ? 2 : 0)
  }
  /** Puts row i here in place of whatever it held: a copy of plant j of another scatter, or nothing. For scatters with a cell for each row. */
  seat(i: number, from: Scatter | null, j = 0) {
    if (this.nearby) this.nearby.x = Infinity
    const o = i * STRIDE, c = this.cells[i], d = this.data; if (!from) { d[o + 3] = 0; c.y = -900; return }
    for (let k = 0; k < STRIDE; k++) d[o + k] = from.data[j * STRIDE + k]; d[o + 7] %= 32; const h = this.radius * Math.max(0.1, d[o + 3]); c.x = d[o]; c.y = d[o + 1] + h; c.z = d[o + 2]; c.r = h * 1.15
  }
  /** Hides plant i while a double form stands in its place. */
  veil(i: number, on: boolean) { const o = i * STRIDE + 7; this.data[o] = this.data[o] % 32 + (on ? 32 : 0) }
  /** Plant i as a rare one: its size times k, its petals in a colour of their own, glowing or not. Null: as it was. */
  dress(i: number, look: { k: number; tint: number | null; glow: boolean } | null) {
    this.full ??= new Float32Array(this.total).map((_, n) => this.data[n * STRIDE + 3]); this.plain ??= new Map(); const o = i * STRIDE; let p = this.plain.get(i); if (!p) this.plain.set(i, p = [this.full[i], this.data[o + 5]])
    const w = this.data[o + 7] % 8; if (look) { this.full[i] = p[0] * look.k; this.data[o + 5] = look.tint ?? p[1]; this.data[o + 7] = w + (look.tint === null ? 0 : look.glow ? 24 : 8) } else { this.full[i] = p[0]; this.data[o + 5] = p[1]; this.data[o + 7] = w; this.plain.delete(i) }
  }
  /** Adds the distances of its plants nearer than the finest level reaches. */
  nearest(e: THREE.Vector3, out: number[]) { this.reachFine ||= this.draws[0].far; const R = this.reachFine; for (const c of this.cells) { if ((c.x - e.x) ** 2 + (c.z - e.z) ** 2 > (R + c.r) ** 2) continue; for (let a = c.o * STRIDE, z = a + c.n * STRIDE; a < z; a += STRIDE) { const d = Math.hypot(this.data[a] - e.x, this.data[a + 1] - e.y, this.data[a + 2] - e.z); if (d < R && this.data[a + 3] > 0) out.push(d) } } return R }
  /** Lets the finest level end at `far` metres and the next begin there. */
  finest(far: number) { const [a, b] = this.draws, w = Math.max(0.3, far * 0.022); if (!b || Math.abs(a.far - far) < 0.02) return; a.far = far; (a.mesh.material as THREE.Material).userData.lod.set(-1, 0, far - w, far); b.near = far * 0.9 - 1.5; const q = (b.mesh.material as THREE.Material).userData.lod; q.x = far - w; q.y = far }
  cull(planes: THREE.Plane[], e: THREE.Vector3) {
    const src = this.data, D = this.draws, sh = this.shadow, R = this.radius; for (const d of D) d.n = 0; if (sh) sh.n = 0
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9
    // Horizontal distance is a lower bound. Include a full step of travel in every direction,
    // even behind the camera, so a turn or an offscreen shadow caster never needs a new list.
    const local = this.nearby
    if (local && (e.x - local.x) ** 2 + (e.z - local.z) ** 2 > STEP * STEP) {
      local.x = e.x; local.z = e.z; local.n = 0
      for (const c of this.cells) {
        const r = c.r + local.reach
        if ((c.x - e.x) ** 2 + (c.z - e.z) ** 2 <= r * r) local.cells[local.n++] = c
      }
    }
    const cells = local ? local.cells : this.cells, count = local ? local.n : cells.length
    for (let i = 0; i < count; i++) {
      const c = cells[i]
      const dx = c.x - e.x, dy = c.y - e.y, dz = c.z - e.z, dist = Math.sqrt(dx * dx + dy * dy + dz * dz), near0 = dist - c.r, lo = near0 / this.stretch, hi = dist + c.r
      if (sh && near0 < sh.far) { copy(src, c.o, c.n, sh); x0 = Math.min(x0, c.x - c.r); x1 = Math.max(x1, c.x + c.r); y0 = Math.min(y0, c.y - c.r); y1 = Math.max(y1, c.y + c.r); z0 = Math.min(z0, c.z - c.r); z1 = Math.max(z1, c.z + c.r) }
      if (!D.length || lo > D[D.length - 1].far) continue
      let out = 0; const m = c.r + 0.8 + dist * 0.03
      for (let i = 0; i < 5; i++) { const p = planes[i], n = p.normal, q = n.x * c.x + n.y * c.y + n.z * c.z + p.constant; if (q < -m) { out = 2; break } if (q < c.r) out = 1 }
      if (out === 2) continue
      // A cell wholly inside one level and the view is copied in one go; otherwise each plant is tested, so nothing is drawn only to be hidden.
      let whole: Draw | null = null, hits = 0; for (const d of D) if (hi > d.near && lo < d.far) { hits++; if (lo > d.near && hi < d.far) whole = d }
      if (!hits) continue
      if (hits === 1 && whole && (!out || dist > 90)) { copy(src, c.o, c.n, whole); continue }
      for (let a = c.o * STRIDE, z = a + c.n * STRIDE; a < z; a += STRIDE) {
        const s = src[a + 3]; if (s <= 0) continue
        const x = src[a], y = src[a + 1], zz = src[a + 2], d2 = Math.sqrt((x - e.x) ** 2 + (y - e.y) ** 2 + (zz - e.z) ** 2)
        if (out && d2 > 3) { const r = R * s, w = r * 1.25 + 0.8 + d2 * 0.03; let off = false; for (let i = 0; i < 5; i++) { const p = planes[i], n = p.normal; if (n.x * x + n.y * (y + r) + n.z * zz + p.constant < -w) { off = true; break } } if (off) continue }
        const dl = this.stretch > 1 ? d2 / Math.min(this.stretch, Math.max(1, s)) : d2; for (const d of D) if (dl > d.near && dl < d.far + (this.few && d === D[0] ? 0 : 0.8)) one(src, a, d)
      }
    }
    for (const d of D) { d.geo.instanceCount = d.n; flush(d); d.mesh.visible = d.n > 0 }
    if (sh) { flush(sh); sh.mesh.visible = sh.n > 0; if (sh.n) { const b = sh.geo.boundingSphere!; b.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 } }
  }
}
function one(src: Float32Array, a: number, d: Draw) { const t = d.buf.array as Float32Array; let b = d.n++ * STRIDE; for (let k = 0; k < STRIDE; k++) t[b++] = src[a++] }
function copy(src: Float32Array, o: number, n: number, d: Draw) {
  // Whole cells and shadow lists can contain cleared, harvested or buried rows too.
  for (let a = o * STRIDE, end = a + n * STRIDE; a < end; a += STRIDE) if (src[a + 3] > 0) one(src, a, d)
}
function flush(d: Draw) { if (!d.n) return; d.buf.clearUpdateRanges(); d.buf.addUpdateRange(0, d.n * STRIDE); d.buf.needsUpdate = true }

const stale = new Set<Scatter>()
/** This one changed: gather it again at the next frame, even if the camera stands still. */
export const touch = (s: Scatter) => { stale.add(s) }
// An aspect change exposes new trees even when vertical zoom is unchanged.
const lens = new THREE.Matrix4()
const F = new THREE.Frustum(), M = new THREE.Matrix4(), last = new THREE.Matrix4(), hooks: ((planes: THREE.Plane[], e: THREE.Vector3) => void)[] = []
export const onCull = (f: (planes: THREE.Plane[], e: THREE.Vector3) => void) => { hooks.push(f) }
/** Runs just before the scene is drawn with the main camera, and only when the view has really changed. */
export function cullAll(cam: THREE.Camera) {
  const e = cam.matrixWorld.elements, l = last.elements; shared.uEye.value.setFromMatrixPosition(cam.matrixWorld)
  const moved = Math.abs(e[12] - l[12]) + Math.abs(e[13] - l[13]) + Math.abs(e[14] - l[14]), turned = e[8] * l[8] + e[9] * l[9] + e[10] * l[10]
  if (moved < 0.7 && turned > 0.9997 && lens.equals(cam.projectionMatrix)) {
    if (stale.size) { for (const s of stale) s.cull(F.planes, shared.uEye.value); stale.clear() }
    return
  }
  stale.clear(); lens.copy(cam.projectionMatrix)
  last.copy(cam.matrixWorld); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), (cam as any).coordinateSystem, (cam as any).reversedDepth)
  { const S = all.filter(s => s.few && s.draws.length > 1); if (S.length) { const d: number[] = []; let R = 0; for (const s of S) R = Math.max(R, s.nearest(shared.uEye.value, d)); d.sort((a, b) => a - b); const n = S[0].few, far = d.length > n ? Math.max(1.5, d[n] * 0.985) : R; for (const s of S) s.finest(far) } }
  // Side planes and near; distance is handled per level of detail.
  for (const s of all) s.cull(F.planes, shared.uEye.value); for (const h of hooks) h(F.planes, shared.uEye.value)
}
