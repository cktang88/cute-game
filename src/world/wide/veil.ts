/**
 * What the hills hide is not drawn. The lands lie apart, with a rim between them, and from one of them most of the others cannot be seen; without this every signpost of the valley is drawn in Elderwood.
 * One place for everything that stands in the world, whoever made it: it works by the layer a mesh is drawn on and leaves `visible` to its owner. Sown plants, ground, sky and lights look after themselves.
 */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import type { Many } from '../../core/many.ts'
import { heightAt } from '../layout.ts'
import { waterMeshes } from '../water.ts'
import { wideReady } from './ground.ts'

interface Thing { o: THREE.Object3D; /** one piece of a mesh that is drawn as a list of pieces (core/many.ts): asked by itself */ piece?: number; /** its box in its own frame */ box: THREE.Box3; hid: boolean; /** for what is strewn far and wide: the highest point of every patch of ground it stands on, x y z, in its own frame */ tops?: Float32Array }
const NEAR = 130, STEP = 8, OVER = 1.5, GRID = 38
let things: Thing[] = [], turn = 0, scan = -9, off = false
const known = new WeakMap<THREE.Object3D, Thing | null>(), eye = new THREE.Vector3(1e9, 0, 0), was = new THREE.Vector3(1e9, 0, 0), b = new THREE.Box3(), part = new THREE.Box3(), inv = new THREE.Matrix4(), m4 = new THREE.Matrix4()
const OWN = /^(terrain|backdrop|flora|sky|far trees|water wide|gather:|rock:far)/
const many = (o: THREE.Object3D) => (o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.BatchedMesh).isBatchedMesh
/** Its box in its own frame, or null when it cannot be known: things that are drawn elsewhere than they stand. */
function measure(o: THREE.Object3D): THREE.Box3 | null {
  o.updateWorldMatrix(true, true); inv.copy(o.matrixWorld).invert(); const all = new THREE.Box3(); let sure = true
  o.traverse(q => {
    if ((q as THREE.Points).isPoints || (q as THREE.Sprite).isSprite) { if (q === o) sure = false; return } // sparks and smoke go with what they belong to
    if ((q as THREE.BatchedMesh).isBatchedMesh || (q as THREE.SkinnedMesh).isSkinnedMesh) { sure = false; return }
    const m = q as THREE.Mesh; if (!m.isMesh || !m.geometry?.getAttribute('position')) return; if (!m.frustumCulled) { sure = false; return } // a shader puts it somewhere else
    const i = q as THREE.InstancedMesh
    // instances only where they are set once and for all
    if (i.isInstancedMesh) { if (!/^place:/.test(o.name) || i.instanceMatrix.usage !== THREE.StaticDrawUsage || !i.instanceMatrix.array) { sure = false; return } i.computeBoundingBox(); part.copy(i.boundingBox!) }
    else { if (!m.geometry.boundingBox) { if (!m.geometry.getAttribute('position').array) { sure = false; return } m.geometry.computeBoundingBox() } part.copy(m.geometry.boundingBox!) }
    if (part.isEmpty() || !Number.isFinite(part.min.x + part.max.x)) { sure = false; return } all.union(part.applyMatrix4(m4.multiplyMatrices(inv, m.matrixWorld)))
  })
  return sure && !all.isEmpty() ? all : null
}
function tops(o: THREE.Object3D, box: THREE.Box3): Float32Array | undefined {
  if (Math.max(box.max.x - box.min.x, box.max.z - box.min.z) < 70) return; inv.copy(o.matrixWorld).invert(); const cell = new Map<number, number[]>(), v = new THREE.Vector3(); let sure = true
  o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; const p = m.geometry?.getAttribute('position') as THREE.BufferAttribute | undefined; if (!p?.array || many(q)) { sure = false; return } m4.multiplyMatrices(inv, m.matrixWorld)
    for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(m4); const k = Math.round(v.x / 12) * 4096 + Math.round(v.z / 12), c = cell.get(k); if (!c) cell.set(k, [v.x, v.y, v.z]); else if (v.y > c[1]) { c[0] = v.x; c[1] = v.y; c[2] = v.z } } })
  return sure && cell.size < 500 ? new Float32Array([...cell.values()].flat()) : undefined
}
/** Big meshes cut into tiles, and the land itself: tile by tile. */
const cutUp = new WeakMap<THREE.Object3D, Thing[]>()
function tiles(o: Many) {
  let l = cutUp.get(o); if (!l) { l = []; if (o.pieces.every(p => p.box)) { o.veiled = new Uint8Array(o.pieces.length); o.pieces.forEach((p, i) => l!.push({ o, piece: i, box: p.box!, hid: false })) } cutUp.set(o, l) }
  for (const t of l) things.push(t)
}
function add(o: THREE.Object3D, deep: number) {
  if ((o as Many).isMany && (o.name === 'tile' || o.name === 'terrain') && (o as Many).pieces.length) return tiles(o as Many)
  if (o.userData.tiled && o.name !== 'tile') { for (const c of o.children) if (c.name === 'tile') add(c, deep + 1); return } // core/lod.ts has cut it up and hung the tiles below it
  if ((o as THREE.Light).isLight || OWN.test(o.name) || many(o)) return
  let t = known.get(o); if (t === undefined) { const box = measure(o); t = box ? { o, box, hid: false, tops: tops(o, box) } : null; known.set(o, t) }
  // a group that reaches far and wide is taken piece by piece
  if (deep < 2 && !(o as THREE.Mesh).isMesh && o.children.length > 1 && (!t || !t.tops && Math.max(t.box.max.x - t.box.min.x, t.box.max.z - t.box.min.z) > 70)) { if (o.children.length < 80) for (const c of o.children) add(c, deep + 1); return }
  if (t) things.push(t)
}
const at = new THREE.Vector3()
/** Does the land come between the eye and a point so far from it? */
function cut(x: number, y: number, z: number) { const d = Math.hypot(x, z); for (let s = 12; s < d - 8; s += STEP) { const k = s / d; if (heightAt(eye.x + x * k, eye.z + z * k) > eye.y + y * k + OVER) return true } return false }
/** Lines from the eye to the top of its box, one every 38 metres of its ground: all of them must meet the land on the way. */
function hidden(t: Thing) {
  b.copy(t.box).applyMatrix4(t.o.matrixWorld); const dx = Math.max(b.min.x - eye.x, 0, eye.x - b.max.x), dz = Math.max(b.min.z - eye.z, 0, eye.z - b.max.z); if (dx * dx + dz * dz < NEAR * NEAR) return false
  if (t.tops) { for (let i = 0; i < t.tops.length; i += 3) { at.fromArray(t.tops, i).applyMatrix4(t.o.matrixWorld); if (!cut(at.x - eye.x, at.y + 1.2 - eye.y, at.z - eye.z)) return false } return true }
  const w = b.max.x - b.min.x, l = b.max.z - b.min.z, nx = Math.min(12, Math.max(1, Math.ceil(w / GRID))), nz = Math.min(12, Math.max(1, Math.ceil(l / GRID))), y = b.max.y + 1
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    if (!cut(b.min.x + w * i / nx - eye.x, y - eye.y, b.min.z + l * j / nz - eye.z)) return false
  }
  return true
}
/** Only what was on the common layer goes back to it: shadow copies live on one of their own. */
const taken = new WeakSet<THREE.Object3D>()
function show(t: Thing, hid: boolean) { if (t.hid === hid) return; t.hid = hid; if (t.piece !== undefined) { (t.o as Many).veiled![t.piece] = hid ? 1 : 0; return } t.o.traverse(q => { q.userData.veiled = hid; if (hid) { if (!(q as THREE.Light).isLight && q.layers.isEnabled(0)) { q.layers.disable(0); taken.add(q) } } else if (taken.delete(q)) q.layers.enable(0) }) }
/** Can the valley's lake be seen from here? No mirror needs to be painted for one that cannot. */
export const lakeInSight = () => !waterMeshes[0] || waterMeshes[0].layers.isEnabled(0)
export function updateVeil(ctx: Ctx) {
  if (!wideReady() || ctx.space.id !== 'world') return; ctx.cam.camera.getWorldPosition(eye)
  if (Math.abs(ctx.time - scan) > 2) { scan = ctx.time; const old = things; things = []; for (const o of ctx.spaces.world.scene.children) add(o, 0); if (old.length) { const now = new Set(things); for (const t of old) if (!now.has(t)) show(t, false) } }
  if (off) { for (const t of things) show(t, false); return }
  // after a leap everything is asked at once, otherwise a few a frame: round in half a second
  const leap = eye.distanceToSquared(was) > 900, n = leap ? things.length : Math.min(things.length, 28); was.copy(eye)
  for (let i = 0; i < n; i++) { const t = things[turn++ % things.length]; show(t, hidden(t)) }
}
dev({ group: 'Valley', label: 'What the hills hide', find: 'veil cull hidden draw cost', state: () => off ? 'drawn all the same' : `${things.filter(t => t.hid).length} of ${things.length} not drawn`, actions: { Toggle: () => { off = !off } } })
export const veilTest = { get things() { return things }, set off(v: boolean) { off = v }, hidden, /** everything asked anew, now */ all(ctx: Ctx) { was.set(1e9, 0, 0); scan = -99; updateVeil(ctx) } }
