/**
 * MANY MESHES, ONE CALL. Small meshes that share a material are copied into one buffer and drawn together (multi-draw, as in many.ts).
 * The meshes themselves stay where they are and stay in charge: hide one, hide its place, move it, switch its shadow, and the copy follows.
 * Change its shape, colours or material, or take it away, and the copy is let go: the mesh draws itself again. `userData.alone = true` keeps one out from the start.
 * A material must place things with FUSED_AT instead of modelMatrix in its own shader code, and be handed to `fusable`.
 */
import * as THREE from 'three'
import type { Pass } from './many.ts'

/** For a material's own vertex code, after #include <common>: where a thing stands, alone or fused. */
export const FUSED_AT = /* glsl */`
#ifdef USE_BATCHING
 #define FUSED_AT (modelMatrix * batchingMatrix)
#else
 #define FUSED_AT modelMatrix
#endif
`
export interface Shape { /** pieces, each at one or more levels, as lists of the mesh's own indices */ cells: { /** in the mesh's own space */ sph: THREE.Sphere; lv: ArrayLike<number>[] }[]; /** which level this pass wants for piece i, -1 for none */ level: (i: number, pass: Pass, cam: THREE.Camera) => number }
interface Member { m: THREE.Mesh; g: THREE.BufferGeometry; mat: unknown; ver: number; mask: number; from: number; count: number; level: Shape['level']; at: THREE.Matrix4; ball: THREE.Sphere; gone: boolean }
type Casts = (world: THREE.Sphere, o: THREE.Object3D) => boolean

const fr = new THREE.Frustum(), pm = new THREE.Matrix4()
const version = (g: THREE.BufferGeometry) => { let v = g.index?.version ?? 0; for (const k in g.attributes) v += (g.attributes[k] as THREE.BufferAttribute).version ?? 0; return v }

export class Fuse extends THREE.Mesh {
  readonly isBatchedMesh = true; readonly isMany = true; readonly isFuse = true; readonly pieces: never[] = []; readonly world: never[] = []
  _matricesTexture: THREE.DataTexture; _indirectTexture: THREE.DataTexture; _colorsTexture = null
  _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount = 0
  casts: Casts | null = null; members: Member[] = []; live = false
  private local: THREE.Sphere[] = []; private out: THREE.Sphere[] = []; private starts: number[][] = []; private counts: number[][] = []
  private main: () => THREE.Camera
  constructor(list: { m: THREE.Mesh; shape: Shape }[], main: () => THREE.Camera) {
    const g = new THREE.BufferGeometry(), first = list[0].m, V = list.reduce((s, q) => s + q.m.geometry.attributes.position.count, 0), I = list.reduce((s, q) => s + q.shape.cells.reduce((s, c) => s + c.lv.reduce((s, l) => s + l.length, 0), 0), 0), ix = new Uint32Array(I); super(g, first.material); this.main = main
    // the copy lives on the card only: once it is there, the arrays here are let go (the meshes keep theirs)
    const lean = <T extends THREE.BufferAttribute>(a: T): T => { a.onUpload(function (this: THREE.BufferAttribute) { this.array = new (this.array.constructor as Float32ArrayConstructor)(0) }); return a }
    const into: [string, Float32Array, number][] = Object.entries(first.geometry.attributes).map(([name, a]) => { const arr = new Float32Array(V * a.itemSize); g.setAttribute(name, lean(new THREE.BufferAttribute(arr, a.itemSize))); return [name, arr, a.itemSize] })
    g.setIndex(lean(new THREE.BufferAttribute(ix, 1))); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4) // each member is asked by itself
    let v = 0, o = 0; const work: (() => void)[] = []; for (const { m, shape } of list) {
      const v0 = v; for (const [name, arr, k] of into) work.push(() => { arr.set(m.geometry.attributes[name].array, v0 * k) })
      const from = this.local.length; for (const c of shape.cells) { this.local.push(c.sph); this.out.push(c.sph.clone()); const S: number[] = [], C: number[] = []; for (const l of c.lv) { S.push(o * 4); C.push(l.length); const o0 = o; o += l.length; work.push(() => { for (let i = 0; i < l.length; i++) ix[o0 + i] = l[i] + v0 }) } this.starts.push(S); this.counts.push(C) }
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); this.members.push({ m, g: m.geometry, mat: m.material, ver: version(m.geometry), mask: m.layers.mask, from, count: shape.cells.length, level: shape.level, at: new THREE.Matrix4().makeScale(0, 0, 0), ball: new THREE.Sphere(), gone: false }); m.userData.fused = true; v += m.geometry.attributes.position.count
    }
    this.work = work; const n = this.local.length, wide = 4 * Math.ceil(Math.sqrt(this.members.length * 4) / 4), side = Math.ceil(Math.sqrt(n)); this._multiDrawStarts = new Int32Array(n); this._multiDrawCounts = new Int32Array(n)
    this._matricesTexture = new THREE.DataTexture(new Float32Array(wide * wide * 4), wide, wide, THREE.RGBAFormat, THREE.FloatType); this._indirectTexture = new THREE.DataTexture(new Uint32Array(side * side), side, side, THREE.RedIntegerFormat, THREE.UnsignedIntType); this._indirectTexture.needsUpdate = true /* even if it stays all zeros: with only the first member in sight nothing changes in it, and a texture never sent makes the card refuse the draw */
    this.receiveShadow = first.receiveShadow; this.customDepthMaterial = first.customDepthMaterial; this.renderOrder = first.renderOrder; this.castShadow = true; this.matrixAutoUpdate = false; this.userData.lod = false; this.name = 'fused'; this.raycast = () => {}
  }
  /** Copies for a few milliseconds; true once all is copied. */
  fill(ms: number) { const t = performance.now(); while (this.work.length) { this.work.pop()!(); if (performance.now() - t > ms) return !this.work.length } return true }
  private work: (() => void)[] = []
  /** From here on the members leave the drawing to this mesh. */
  start(scene: THREE.Scene) { this.live = true; for (const q of this.members) if (this.same(q)) { q.m.layers.mask = 0; q.g.dispose() /* its copy on the card is no longer needed; it comes back by itself if ever it is */ } else this.free(q); scene.add(this) }
  stop() { for (const q of this.members) this.free(q); this.removeFromParent(); this.geometry.dispose(); this._matricesTexture.dispose(); this._indirectTexture.dispose(); this.live = false }
  private free(q: Member) { if (!q.gone) { q.gone = true; q.m.userData.fused = false; if (q.m.layers.mask === 0) q.m.layers.mask = q.mask } }
  private same(q: Member) { return q.m.geometry === q.g && q.m.material === q.mat && version(q.g) === q.ver && q.m.receiveShadow === this.receiveShadow }
  private list(pass: Pass, cam: THREE.Camera) {
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const S = this._multiDrawStarts, C = this._multiDrawCounts, id = this._indirectTexture.image.data as unknown as Uint32Array, T = this._matricesTexture.image.data as unknown as Float32Array, top = this.parent; let n = 0, moved = false, other = false
    for (let k = 0; k < this.members.length; k++) {
      const q = this.members[k], m = q.m; if (q.gone) continue; if (m.layers.mask !== 0 || !this.same(q)) { this.free(q); continue }
      let o: THREE.Object3D | null = m; while (o && o.visible && o !== top) o = o.parent; if (!o) { this.free(q); continue } /* taken out of the valley: whoever has it now draws it */ if (o !== top || pass === 'shadow' && !m.castShadow) continue
      if (!q.at.equals(m.matrixWorld)) { q.at.copy(m.matrixWorld); q.at.toArray(T, k * 16); moved = true; q.ball.copy(q.g.boundingSphere!).applyMatrix4(q.at); for (let i = q.from; i < q.from + q.count; i++) this.out[i].copy(this.local[i]).applyMatrix4(q.at) }
      if (m.frustumCulled && !fr.intersectsSphere(q.ball) || pass === 'shadow' && this.casts && !this.casts(q.ball, m)) continue
      for (let i = 0; i < q.count; i++) { const c = q.from + i; if (q.count > 1 && !fr.intersectsSphere(this.out[c])) continue; const l = q.level(i, pass, cam); if (l < 0) continue; const count = this.counts[c][l]; if (!count) continue; S[n] = this.starts[c][l]; C[n] = count; if (id[n] !== k) { id[n] = k; other = true } n++ }
    }
    this._multiDrawCount = n; if (moved) this._matricesTexture.needsUpdate = true; if (other) this._indirectTexture.needsUpdate = true
  }
  onBeforeRender = (_r: unknown, _s: unknown, cam: THREE.Camera) => { this.list(cam === this.main() ? 'main' : 'mirror', cam) }
  onBeforeShadow = (_r: unknown, _o: unknown, _c: unknown, light: THREE.Camera) => { this.list('shadow', light) }
}

const materials = new Set<THREE.Material>(), taken = new WeakSet<THREE.Mesh>()
/** This material knows FUSED_AT, so its small meshes may be drawn together. */
export function fusable<T extends THREE.Material>(m: T): T { materials.add(m); return m }
export const fuses: Fuse[] = []
const MOST = 150000, ROOM = 420000, QUICK = /[?&]test=1/.test(globalThis.location?.search ?? '') ? 400 : 3; let making: Fuse | null = null
/** Fuses what is loose now, one buffer a call and ready before it is used; true once there is nothing left worth it. `shape`: how to cut a mesh into pieces and levels, or null to leave it alone. */
export function fuseSome(r: THREE.WebGLRenderer, scene: THREE.Scene, main: () => THREE.Camera, shape: (m: THREE.Mesh) => Shape | null): boolean {
  if (making) { const f = making; if (!f.fill(QUICK)) return false; making = null; const hold = new THREE.Group(), go = () => { hold.remove(f); f.start(scene) }; hold.add(f); r.compileAsync(hold, main(), scene).then(go, go); return false }
  const by = new Map<string, THREE.Mesh[]>()
  scene.traverse(o => {
    const m = o as THREE.Mesh, g = m.geometry; if (!m.isMesh || !materials.has(m.material as THREE.Material) || taken.has(m) || m.userData.alone || (m as any).isInstancedMesh || (m as any).isSkinnedMesh || (m as any).isBatchedMesh || m.layers.mask !== 1 || !g.index || g.attributes.position.count > MOST || g.groups.length) return
    const k = [(m.material as THREE.Material).uuid, m.receiveShadow, m.customDepthMaterial?.uuid, m.renderOrder, Object.entries(g.attributes).map(([k, a]) => k + a.itemSize + a.normalized)].join(); const l = by.get(k); if (l) l.push(m); else by.set(k, [m])
  })
  for (const l of by.values()) {
    if (l.length < 3) continue; const list: { m: THREE.Mesh; shape: Shape }[] = []; let v = 0; for (const m of l) { const n = m.geometry.attributes.position.count; if (v + n > ROOM) continue; taken.add(m); const s = shape(m); if (!s) continue; v += n; list.push({ m, shape: s }) } if (list.length < 2) continue
    fuses.push(making = new Fuse(list, main)); return false
  }
  return true
}
globalThis.addEventListener?.('webglcontextrestored', () => { for (const f of fuses.splice(0)) f.stop() }, true)
