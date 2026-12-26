/** Is a thing far away hidden behind the land? A handful of straight lines from the eye to the top of its box, walked over the height map; nobody misses what they could not have seen. */
import * as THREE from 'three'
import { heightAt } from '../layout.ts'
import { wideReady } from './ground.ts'

const NEAR = 130, STEP = 7, OVER = 1.5
/** Does the land rise above the line from the eye to this point? The last stretch before the point does not count: a house stands in its own slope. */
function blocked(e: THREE.Vector3, x: number, y: number, z: number, spare: number) {
  const dx = x - e.x, dy = y - e.y, dz = z - e.z, d = Math.hypot(dx, dz); for (let s = 10; s < d - spare; s += STEP) { const t = s / d; if (heightAt(e.x + dx * t, e.z + dz * t) > e.y + dy * t + OVER) return true } return false
}
const boxes = new WeakMap<THREE.Object3D, THREE.Box3>(), c = new THREE.Vector3()
export function behindHill(eye: THREE.Vector3, o: THREE.Object3D) {
  if (!wideReady()) return false; let b = boxes.get(o); if (!b) { b = new THREE.Box3().setFromObject(o); boxes.set(o, b) } if (b.isEmpty()) return false
  const w = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2; b.getCenter(c); const d = Math.hypot(c.x - eye.x, c.z - eye.z); if (w > 90 || d < NEAR + w) return false
  // five lines: the middle and both edges of its top, and halfway between
  const rx = -(c.z - eye.z) / d * w, rz = (c.x - eye.x) / d * w, y = b.max.y + 1; for (const k of [0, -1, 1, -0.5, 0.5]) if (!blocked(eye, c.x + rx * k, y, c.z + rz * k, w)) return false; return true
}
/** The same for something of `wide` metres across and with its top at a known point, for things whose box says too little: a waterfall and its rainbow. */
export function pastHills(eye: THREE.Vector3, x: number, y: number, z: number, wide: number) {
  if (!wideReady()) return false; const d = Math.hypot(x - eye.x, z - eye.z) || 1, rx = -(z - eye.z) / d * wide / 2, rz = (x - eye.x) / d * wide / 2
  for (const k of [0, -1, 1]) if (!blocked(eye, x + rx * k, y, z + rz * k, wide)) return false; return true
}
