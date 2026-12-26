/**
 * Levels of detail for merged places. A place is one mesh per material; this cuts it into 14 m cells, makes three coarser versions of
 * each cell by pulling vertices together, and writes one index buffer with a section for each pass: main view, lake mirror, near shadow, far shadow.
 * Still one draw call. Coarse versions are made in a worker in the first seconds, those that save most first. Until then a mesh near by draws in full,
 * one further off waits: not in the lake mirror, no shadow, and beyond HOLD metres not at all, or the first seconds of a game would cost three times what comes after.
 */
import * as THREE from 'three'
import type { Ctx, Quality } from '../core/types.ts'
import { fuseSome, type Shape } from '../core/fuse.ts'
import { lodBusy, shapeOf } from '../core/lod.ts'
import { type Attrs, type Built, type Cell, simplify } from './lodbuild.ts'

/** Where each coarser level starts, metres from the eye to the edge of the cell. */
export const FROM: Record<Quality, [number, number, number]> = { high: [15, 42, 120], medium: [10, 32, 90], low: [0, 3, 24] }
const SHADOW: Record<Quality, [number, number, number]> = { high: [1, 24, 70], medium: [2, 20, 55], low: [2, 0, 28] } // level near, reach of the near section, reach of the far one

const jobs: Lod[] = [], live: Lod[] = []
let main: THREE.Camera | null = null, broken = false
const HOLD = 45, ball = new THREE.Vector3()
/** Metres from the eye to the nearest point of a mesh's ball. */
const off = (m: THREE.Mesh, e: THREE.Vector3) => { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere!; return Math.max(0, ball.copy(b.center).applyMatrix4(m.matrixWorld).distanceTo(e) - b.radius) }
class Lod {
  cells: Cell[] = []; ready = false; dead = false; sig = ''; sec = [0, 0, 0, 0, 0]; idx!: Uint32Array | Uint16Array; full: number
  constructor(public mesh: THREE.Mesh, public ox: number, public oz: number, public leaf: boolean, public small: boolean, /** how much further off the coarse levels begin: over 1 for open stonework that would come apart */ public fine = 1) {
    this.full = mesh.geometry.index!.count; const g = mesh.geometry, set = (i: number) => mesh.geometry.setDrawRange(this.sec[i], this.sec[i + 1] - this.sec[i])
    const wait = (far: number) => { if (main && !broken && !this.ready && !mesh.userData.fused && off(mesh, main.position) > far) g.setDrawRange(0, 0) }, whole = () => { if (!this.ready && g.drawRange.count === 0) g.setDrawRange(0, Infinity) }
    mesh.onBeforeRender = (_r, _s, cam) => { if (this.ready) set(cam === main ? 0 : 1); else wait(cam === main ? HOLD : -1) }; mesh.onAfterRender = whole
    // the first cascade is the narrow one
    mesh.onBeforeShadow = (_r, _o, _c, sc) => { if (this.ready) set(2 / sc.projectionMatrix.elements[0] < 60 && !low ? 2 : 3); else wait(mesh.geometry.boundingSphere && mesh.geometry.boundingSphere.radius > 25 ? -1 : 20) /* what is strewn over the whole country is mostly far */ }; mesh.onAfterShadow = () => { if (this.ready) set(0); else whole() }
  }
  attrs() { const g = this.mesh.geometry, at: Attrs = {}; for (const k in g.attributes) at[k] = { a: g.attributes[k].array as Float32Array, n: g.attributes[k].itemSize }; return at }
  take(b: Built) {
    const g = this.mesh.geometry; g.dispose(); this.cells = b.cells; for (const k in b.at) g.setAttribute(k, new THREE.BufferAttribute(b.at[k].a, b.at[k].n))
    this.wake(); live.push(this)
  }
  private index(n: number) { const g = this.mesh.geometry; this.idx = g.attributes.position.count > 65535 ? new Uint32Array(n) : new Uint16Array(n); const ib = new THREE.BufferAttribute(this.idx, 1); g.setIndex(ib); return ib }
  /** Its own index buffer, for when it draws itself. */
  wake() { this.index(this.cells.reduce((s, c) => s + c.lv[0].length + c.lv[2].length * 2 + c.lv[1].length, 0)).setUsage(THREE.DynamicDrawUsage); this.sig = '' }
  /** While another mesh draws it: only a coarse index stays, for whoever looks along a ray. Call after its buffers on the card were let go. */
  sleep() { this.index(this.cells.reduce((s, c) => s + c.lv[1].length, 0)); let o = 0; for (const c of this.cells) { this.idx.set(c.lv[1], o); o += c.lv[1].length } this.ready = false; this.mesh.geometry.setDrawRange(0, o) }
  /** Choose a level for each cell; rewrite the index only when one has changed. True if it did. */
  pick(e: THREE.Vector3, q: Quality) {
    const F = FROM[q].map(v => v * this.fine), S = SHADOW[q]; let sig = ''
    for (const c of this.cells) { const d = Math.max(0, Math.hypot(c.x - e.x, c.y - e.y, c.z - e.z) - c.r); let k = 0; while (k < 3 && d > F[k] * (k < c.at ? .9 : 1.05)) k++; c.at = k; sig += k + (d < S[1] ? 3 : d < S[2] ? 1 : 0) * 4 + ',' }
    if (sig === this.sig) return false; this.sig = sig; const I = this.idx, on = sig.split(',').map(Number); let o = 0; const put = (a: Uint32Array | Uint16Array) => { I.set(a, o); o += a.length }
    this.sec[0] = 0; this.cells.forEach(c => put(c.lv[c.at])); this.sec[1] = o; this.cells.forEach(c => put(c.lv[Math.max(2, c.at)])); this.sec[2] = o
    this.cells.forEach((c, i) => { if (on[i] >> 2 & 2) put(c.lv[S[0]]) }); this.sec[3] = o; this.cells.forEach((c, i) => { if (on[i] >> 2 && !this.small) put(c.lv[q === 'low' && (this.leaf || c.at > 1) ? 3 : 2]) }); this.sec[4] = o
    const ib = this.mesh.geometry.index!; ib.clearUpdateRanges(); ib.addUpdateRange(0, o); ib.needsUpdate = true; this.mesh.geometry.setDrawRange(0, this.sec[1]); this.ready = true; return true
  }
}
let low = false, quality: Quality = 'high'
/** The same cells and levels, for a mesh that is drawn together with others (core/fuse.ts). */
function shape(m: THREE.Mesh): Shape | null {
  if (m.userData.shape) return m.userData.shape()
  const l = live.find(l => l.mesh === m); if (!l) { const s = shapeOf(m, main!); return s ?? (m.onBeforeRender === THREE.Object3D.prototype.onBeforeRender ? whole(m) : null) } const inv = new THREE.Matrix4().copy(m.matrixWorld).invert()
  const near = (i: number) => { const c = l.cells[i], e = main!.position; return Math.max(0, Math.hypot(c.x - e.x, c.y - e.y, c.z - e.z) - c.r) }
  return { cells: l.cells.map(c => ({ sph: new THREE.Sphere(new THREE.Vector3(c.x, c.y, c.z), c.r + (l.leaf ? .6 : .1)).applyMatrix4(inv), lv: c.lv })), sleep: () => l.sleep(), wake: () => { l.wake(); l.pick(main!.position, quality) }, level(i, pass, cam) {
    const c = l.cells[i], d = near(i), F = FROM[quality]; let k = 0; while (k < 3 && d > F[k] * l.fine * (k < c.at ? .9 : 1.05)) k++; c.at = k
    if (pass !== 'shadow') return pass === 'main' ? k : Math.max(2, k); const S = SHADOW[quality]
    return 2 / cam.projectionMatrix.elements[0] < 60 && !low ? d < S[1] ? S[0] : -1 : d < S[2] && !l.small ? low && (l.leaf || k > 1) ? 3 : 2 : -1 } }
}
const whole = (m: THREE.Mesh): Shape => { const g = m.geometry, I = g.index!.array, d = g.drawRange; if (!g.boundingSphere) g.computeBoundingSphere(); return { cells: [{ sph: g.boundingSphere!, lv: [d.count === Infinity ? I : I.slice(d.start, d.start + d.count)] }], level: () => 0 } }
let rest = 0
export function addLod(mesh: THREE.Mesh, ox: number, oz: number, leaf = false, small = false, fine = 1) { if (mesh.geometry.index && mesh.geometry.index.count > 3600) jobs.push(new Lod(mesh, ox, oz, leaf, small, fine)) }
export function dropLod(g: THREE.Object3D) { for (const a of [jobs, live]) for (let i = a.length; i--;) if (a[i].mesh.parent === g) a.splice(i, 1); for (const l of [...hands.map(h => h.l), ...done.map(d => d[0])]) if (l?.mesh.parent === g) l.dead = true }
/** Three hands at most, so that the coarse levels are there within seconds of the start. */
interface Hand { w: Worker; l: Lod | null }
const hands: Hand[] = [], done: [Lod, Built][] = [], HANDS = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2))
function hand(): Hand | null {
  const free = hands.find(h => !h.l); if (free || hands.length >= HANDS) return free ?? null
  const h: Hand = { w: new Worker(new URL('./lod.worker.ts', import.meta.url), { type: 'module' }), l: null }; hands.push(h)
  h.w.onmessage = e => { if (h.l) done.push([h.l, e.data]); h.l = null }; h.w.onerror = e => { console.warn('[explore] no levels of detail:', e.message); jobs.length = 0; h.l = null; broken = true }; return h
}
function send(h: Hand, l: Lod) { h.l = l; h.w.postMessage({ at: l.attrs(), idx: new Uint32Array(l.mesh.geometry.index!.array), leaf: l.leaf, ox: l.ox, oz: l.oz }) }
/** For tools/cost.mjs: true until every coarse level is in place and the small meshes are fused. */
;(globalThis as any).__lodBusy = () => jobs.length > 0 || done.length > 0 || hands.some(h => h.l) || lodBusy() || !fusedAll
let turn = 0, fusedAll = false; const last = new THREE.Vector3(1e6, 0, 0)
/** Call every frame. Makes one mesh's levels at a time, then keeps them matched to the eye. */
export function updateLod(ctx: Ctx) {
  main = ctx.cam.camera; quality = ctx.quality; low = quality === 'low'; const e = main.position
  const jump = Math.hypot(last.x - e.x, last.z - e.z) > 12; last.copy(e)
  // those first whose coarse version saves most from where one stands: near by it saves nothing. Answers are taken up at the top of a frame, one a frame
  const got = done.shift(); if (got) { const [l, b] = got; if (!l.dead) { l.take(b); l.pick(e, ctx.quality) } }
  else if (jobs.length) { const h = hand(); if (h) { let b = 0, bw = -1; jobs.forEach((j, i) => { const d = off(j.mesh, e) + j.mesh.geometry.boundingSphere!.radius * .5, w = j.full * (d > HOLD ? 3 : d > 42 ? .8 : d > 15 ? .5 : .2); if (w > bw) { bw = w; b = i } }); send(h, jobs.splice(b, 1)[0]) } }
  else if (!hands.some(h => h.l) && !lodBusy() && ctx.time > rest) { fusedAll = fuseSome(ctx.renderer, ctx.spaces.world.scene, () => main!, shape); rest = fusedAll ? ctx.time + 20 : 0; for (const h of hands.splice(0)) h.w.terminate() /* each holds on to some hundred megabytes; the next one is quickly made */ }
  // at walking pace one buffer rewrite a frame is plenty; after a teleport, catch up at once
  for (let i = jump ? live.length : Math.min(16, live.length); i-- > 0;) { const l = live[turn++ % live.length]; if (!l.mesh.userData.fused && l.mesh.visible && l.mesh.parent?.visible && l.pick(e, ctx.quality) && !jump) break }
}
/** A coarser copy of a whole geometry (animals). Vertices whose uv holds the 100 marker keep to themselves, so wings still hinge. */
export function coarse(g: THREE.BufferGeometry, k = .1): THREE.BufferGeometry {
  const at: Attrs = {}; for (const n in g.attributes) if (!(g.attributes[n] as any).isInstancedBufferAttribute) at[n] = { a: g.attributes[n].array as Float32Array, n: g.attributes[n].itemSize }
  const u = at.aUv.a, r = simplify(at, g.attributes.position.count, g.index!.array, g.boundingSphere!.radius * k, i => (u[i * 2] === 100 ? 1 : 0) + (u[i * 2 + 1] === 100 ? 2 : 0)), o = new THREE.BufferGeometry()
  for (const n in r.at) o.setAttribute(n, new THREE.BufferAttribute(r.at[n].a, r.at[n].n)); o.setIndex(r.idx); o.boundingSphere = g.boundingSphere; return o
}
