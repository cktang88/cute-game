/** Fixed things, each built at three levels of detail and swapped by distance, with one crude merged shape casting all their shadows. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { detail } from './geo.ts'
import { plantMat } from './materials.ts'
type Make = () => THREE.BufferGeometry | THREE.Object3D
interface Fixed { hold: THREE.Object3D; lv: THREE.Object3D[]; cur: number; box: THREE.Box3; /** posts (x, z): the whole thing hides while the camera is inside it or a post stands between camera and hero */ clear: [number, number][] | null; /** share of the usual distance at which it is drawn fine */ near?: number; /** how much further than usual it is drawn at all */ far?: number }
const all: Fixed[] = [], casters: { hold: THREE.Object3D; o: THREE.Object3D }[] = []
export const lowQ = (c: Ctx) => c.quality === 'low'
const K = { low: [0.14, 0.07, 0.045], medium: [0.45, 0.2, 0.06], high: [0.52, 0.22, 0.08] }, D = { low: [3, 8, 36], medium: [5, 16, 55], high: [5.5, 20, 75] }
/** Never drawn to the screen, only into shadow maps. */
export function shadowOnly(m: THREE.Mesh) { const g = m.geometry; g.setDrawRange(0, 0); m.castShadow = true; m.receiveShadow = false; m.userData.noReflect = true; m.onBeforeShadow = () => g.setDrawRange(0, Infinity); m.onAfterShadow = () => g.setDrawRange(0, 0); return m }
const wrap = (r: THREE.BufferGeometry | THREE.Object3D) => { const o = r instanceof THREE.Object3D ? r : new THREE.Mesh(r, plantMat); o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; m.castShadow = false; m.receiveShadow = true }); return o }
/** Adds a thing under `hold`. make() is run once per level, with the sculpting detail turned down. */
export function fixed(ctx: Ctx, hold: THREE.Object3D, make: Make, o: { shadow?: boolean; k?: number; clear?: [number, number][]; near?: number; far?: number } = {}) {
  const lv = K[ctx.quality].map(k => { detail.k = k * (o.k ?? 1); const r = wrap(make()); detail.k = 1; r.visible = false; hold.add(r); return r }); hold.updateWorldMatrix(true, true)
  all.push({ hold, lv, cur: -1, box: new THREE.Box3().setFromObject(lv[2]), clear: o.clear ?? null, near: o.near, far: o.far }); if (o.shadow !== false) casters.push({ hold, o: lv[2] }); return hold
}
/** The same, one level to a job, so that no single frame has to build a big thing whole. */
export function fixedJobs(ctx: Ctx, hold: THREE.Object3D, make: Make, o: Parameters<typeof fixed>[3] = {}): (() => void)[] {
  const lv: THREE.Object3D[] = []; return K[ctx.quality].map((k, i) => () => { detail.k = k * (o.k ?? 1); const r = wrap(make()); detail.k = 1; r.visible = false; hold.add(r); lv.push(r); if (i < 2) return; hold.updateWorldMatrix(true, true); all.push({ hold, lv, cur: -1, box: new THREE.Box3().setFromObject(lv[2]), clear: o.clear ?? null, near: o.near, far: o.far }); if (o.shadow !== false) casters.push({ hold, o: lv[2] }) })
}
/** Something that covers a wide patch of ground: cut into squares, so that only the square you stand in is drawn fine. */
export function spreadOut(ctx: Ctx, hold: THREE.Object3D, make: () => THREE.BufferGeometry, size: number) {
  const cells = new Map<string, (THREE.Object3D | null)[]>()
  K[ctx.quality].forEach((k, lv) => {
    detail.k = k; const g = make(); detail.k = 1; const P = g.attributes.position, ix = g.index!, by = new Map<string, number[]>()
    for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), key = `${Math.floor(P.getX(a) / size)},${Math.floor(P.getZ(a) / size)}`; (by.get(key) ?? by.set(key, []).get(key)!).push(a, ix.getX(i + 1), ix.getX(i + 2)) }
    for (const [key, idx] of by) { // each square keeps only its own corners
      const map = new Map<number, number>(), order: number[] = [], out = idx.map(v => { let n = map.get(v); if (n === undefined) { map.set(v, n = order.length); order.push(v) } return n }), q = new THREE.BufferGeometry()
      for (const [name, a] of Object.entries(g.attributes)) { const w = a.itemSize, d = new Float32Array(order.length * w); order.forEach((v, i) => { for (let c = 0; c < w; c++) d[i * w + c] = (a as THREE.BufferAttribute).array[v * w + c] }); q.setAttribute(name, new THREE.BufferAttribute(d, w)) }
      q.setIndex(out); const o = wrap(q); o.visible = false; hold.add(o); let c = cells.get(key); if (!c) cells.set(key, c = [null, null, null]); c[lv] = o
    } g.dispose()
  }); hold.updateMatrixWorld(true)
  for (const c of cells.values()) { const lv = c.map(o => o ?? hold.add(new THREE.Object3D()).children.at(-1)!), box = new THREE.Box3(); c.forEach(o => { if (o) box.expandByObject(o) }); all.push({ hold, lv, cur: -1, box, clear: null, near: 0.5 }) }
}
/** After everything is in place: one mesh for the shadows of all of it. */
export function bakeShadows(scene: THREE.Object3D, name: string) {
  const pos: number[] = [], idx: number[] = [], v = new THREE.Vector3()
  for (const { hold, o } of casters.splice(0)) { hold.updateMatrixWorld(true); o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh || !m.geometry.attributes.aSurf) return; const P = m.geometry.attributes.position, b = pos.length / 3; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z) } for (const i of m.geometry.index!.array) idx.push(b + i) }) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere(); const m = shadowOnly(new THREE.Mesh(g, new THREE.MeshBasicMaterial())); m.name = name; scene.add(m)
}
const p2 = new THREE.Vector3(), eye = new THREE.Vector3()
/** True if a post at x, z is on the line from the camera to the hero. */
function covers(q: [number, number]) { const dx = p2.x - eye.x, dz = p2.z - eye.z, L = dx * dx + dz * dz || 1, t = ((q[0] - eye.x) * dx + (q[1] - eye.z) * dz) / L; return t > 0 && t < 0.95 && Math.hypot(eye.x + dx * t - q[0], eye.z + dz * t - q[1]) < 0.34 }
export function updateFixed(ctx: Ctx) {
  const d = D[ctx.quality]; p2.copy(ctx.player.position); eye.copy(ctx.cam.camera.position)
  for (const f of all) { const q = f.box.distanceToPoint(p2), h = f.cur < 0 ? 0 : 0.8, at = (i: number) => d[i] * (i ? i > 1 ? f.far ?? 1 : 1 : f.near ?? 1) + (f.cur <= i && f.cur >= 0 ? h : 0), n = f.clear && (f.box.distanceToPoint(eye) < 0.25 || f.clear.some(covers)) ? 3 : q < at(0) ? 0 : q < at(1) ? 1 : q < at(2) ? 2 : 3; if (n === f.cur) continue; f.lv.forEach((o, i) => { o.visible = i === n }); f.cur = n }
}
