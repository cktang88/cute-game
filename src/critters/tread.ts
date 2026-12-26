/** What feet leave in soft ground: the one way everybody of ours presses snow, sand and mud (world/prints.ts does the pressing and ignores everything hard). */
import type { CritterRigX } from './rig.ts'
import { press, softAt, type PrintKind } from '../world/prints.ts'

/** One paw, where a foot has just landed. */
export const paw = (x: number, z: number, yaw: number, size: number, depth = 0.9) => press('paw', x, z, yaw, 0.2 * size, depth)
/** In deep snow a foot does not clear the top: it scuffs the last hand's breadth before its print. (A whole line from print to print looked like skis.) */
export function dragger() { const last: [number, number][] = [[1e9, 0], [1e9, 0]]
  return (side: 0 | 1, x: number, z: number, yaw: number, size: number, deep: number) => { const l = last[side], d = Math.hypot(x - l[0], z - l[1]); paw(x, z, yaw, size); if (deep > 0.6 && d > 0.3 && d < 2.5) { const k = 0.24 * size / d; press('furrow', x, z, yaw, 0.08 * size, 0.3 * deep, x + (l[0] - x) * k, z + (l[1] - z) * k) } l[0] = x; l[1] = z } }
/** Neighbours: a paw for every step, whoever they are. */
export function leavesPrints(rig: CritterRigX, size: number) { rig.onEvent ??= (e, p) => { if (e === 'step') paw(p.x, p.z, rig.root.rotation.y, size) } }
/** Four feet at a trot, by the way they have come: the hind foot steps where the fore foot of the other side was. */
export function fourFeet(kind: PrintKind, o: { size: number; stride: number; gauge: number; long: number }) {
  let x0 = 1e9, z0 = 0, gone = 0, side = 1
  return (x: number, z: number, yaw: number, down = true) => { const d = Math.hypot(x - x0, z - z0); x0 = x; z0 = z; if (d > 1.5 || !down) { gone = 0; return } if ((gone += d) < o.stride) return; gone = 0; side = -side; if (softAt(x, z) < 0.3) return
    const s = Math.sin(yaw), c = Math.cos(yaw); for (const e of [1, -1]) press(kind, x + s * o.long * e + c * o.gauge * side * e, z + c * o.long * e - s * o.gauge * side * e, yaw, o.size, 0.8) }
}
export { press, softAt }
