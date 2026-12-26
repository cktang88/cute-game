/**
 * WHAT NOBODY CAN SEE IS NOT DRAWN. For the main picture of the valley only: a solid thing smaller than most of a pixel, and a thing far away wholly
 * behind the land. Neither changes the picture; each saves its call. Before the small still things are fused (core/fuse.ts) that is a hundred calls and more.
 * What glows, is see-through or draws itself with a shader of its own stays (a lamp far off is a point of light however small): only opaque lit materials are asked.
 * `userData.always = true` keeps a mesh out.
 */
import * as THREE from 'three'
import { pastHills } from './wide/hills.ts'

const FAR = 230, WIDEST = 70, AGAIN = 40, MOVED = 4
const eye = new THREE.Vector3(), sph = new THREE.Sphere(); let on = false, px = 1, frame = 0
interface Seen { x: number; y: number; z: number; at: number; hid: boolean }
const seen = new WeakMap<THREE.Object3D, Seen>()
export const sieve = { off: false, /** what is narrower than this many pixels is left out */ pixel: 0.7, small: 0, hidden: 0 }
/** Around the main render: `cam` before it, null after. `h`: the height of the picture in pixels. */
export function sift(cam: THREE.PerspectiveCamera | null, h = 1) { on = !!cam && !sieve.off; if (!cam) return; frame++; sieve.small = sieve.hidden = 0; eye.setFromMatrixPosition(cam.matrixWorld); px = cam.projectionMatrix.elements[5] * h }
const plain = (m: THREE.Material | THREE.Material[]) => { const q = m as THREE.MeshStandardMaterial; return !Array.isArray(m) && !q.transparent && (q.isMeshStandardMaterial || (q as unknown as THREE.MeshLambertMaterial).isMeshLambertMaterial) && !(q.emissive && q.emissiveIntensity > 0 && q.emissive.r + q.emissive.g + q.emissive.b > 0) }
function out(o: THREE.Object3D) {
  const m = o as THREE.Mesh; if (!m.isMesh || m.userData.always || (m as unknown as THREE.InstancedMesh).isInstancedMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || (m as unknown as THREE.BatchedMesh).isBatchedMesh) return false
  const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sph.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld); const r = sph.radius, d = sph.center.distanceTo(eye); if (d < 25 || !(r < WIDEST) || !plain(m.material)) return false
  if (r * px < sieve.pixel * (d - r)) { sieve.small++; return true }
  if (d - r < FAR) return false
  let s = seen.get(m); if (!s) seen.set(m, s = { x: 1e9, y: 0, z: 0, at: 0, hid: false })
  if (Math.abs(s.x - eye.x) + Math.abs(s.y - eye.y) + Math.abs(s.z - eye.z) > MOVED || frame > s.at && s.x !== eye.x) { s.x = eye.x; s.y = eye.y; s.z = eye.z; s.at = frame + AGAIN + m.id % 16; s.hid = pastHills(eye, sph.center.x, sph.center.y + r, sph.center.z, r * 2) }
  if (s.hid) sieve.hidden++; return s.hid
}
const was = THREE.Frustum.prototype.intersectsObject
THREE.Frustum.prototype.intersectsObject = function (o) { return was.call(this, o) && !(on && out(o)) }
