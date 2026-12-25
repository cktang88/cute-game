/** Open doors, and the staircase, step out of the way when they come between the camera and what it looks at. */
import type * as THREE from 'three'
import { ROOMS, SIDES, STAIR, openingsOn, owned, sideOrigin, type Side, type ZoneId } from './plan.ts'
import { HU } from './mats.ts'
interface Leaf { ax: number; az: number; bx: number; bz: number; h: number; k: number; to: number }
let leaves: Leaf[] = [], key = ''; const stair = { k: 0, to: 0 }
/** Where each open door stands. It has to agree with doorLeaf's hinges in shell.ts. */
function find(zone: ZoneId, id: string) {
  leaves = []; for (const r of ROOMS) if (owned.has(r.id) && r.zone === zone) for (const s of Object.keys(SIDES) as Side[]) for (const o of openingsOn(r, s)) {
    if (o.primary || o.mode !== 'door' && o.mode !== 'french') continue; const g = o.mode === 'french', w = g ? o.w / 2 - 0.02 : o.w - 0.03, [ox, oz] = sideOrigin(r, s), A = SIDES[s].yaw, c = Math.cos(A), n = Math.sin(A)
    for (const q of g ? [-1, 1] : [-1]) { const a = q > 0 ? Math.PI + 1.72 : -1.72 + Math.PI / 6 * (g ? 0 : 0.4), u = o.u + q * o.w / 2, z = 0.13, U = u + Math.cos(a) * w, Z = 0.03 - Math.sin(a) * w; leaves.push({ ax: ox + c * u + n * z, az: oz - n * u + c * z, bx: ox + c * U + n * Z, bz: oz - n * U + c * Z, h: o.head, k: 0, to: 0 }) }
  } key = id
}
const near = (l: Leaf, x: number, z: number) => { const dx = l.bx - l.ax, dz = l.bz - l.az, t = Math.max(0, Math.min(1, ((x - l.ax) * dx + (z - l.az) * dz) / (dx * dx + dz * dz))); return Math.hypot(l.ax + dx * t - x, l.az + dz * t - z) }
/** Look along the line from the camera to a point, stopping just short of it. */
export function stepAside(c: THREE.Vector3, f: THREE.Vector3, zone: ZoneId, style: string, off: boolean) {
  const id = style + zone + [...owned].length; if (id !== key) find(zone, id); for (const l of leaves) l.to = 0; stair.to = 0; if (off) return
  const len = Math.hypot(c.x - f.x, c.z - f.z), n = 16, end = Math.max(0, 1 - 0.32 / Math.max(0.33, len)), st = zone === 'main' && owned.has('hall')
  for (let i = 0; i <= n; i++) { const t = i / n * end, x = c.x + (f.x - c.x) * t, z = c.z + (f.z - c.z) * t, y = c.y + (f.y + 0.6 - c.y) * t
    for (const l of leaves) if (!l.to && y < l.h + 0.1 && near(l, x, z) < 0.2) l.to = 1
    if (st && x > STAIR.x0 - 0.1 && x < STAIR.x1 + 0.12 && z > STAIR.z0 - 0.1 && z < STAIR.z1 && y < STAIR.steps * STAIR.rise * (STAIR.z1 - z) / (STAIR.z1 - STAIR.z0) + 0.25) stair.to = 1 }
}
const move = (v: { k: number; to: number }, dt: number) => { v.k += Math.sign(v.to - v.k) * Math.min(Math.abs(v.to - v.k), dt * 6) }
export function fadeAside(dt: number) {
  const U = HU.uAside.value, K = HU.uAsideK.value; let i = 0; for (const l of leaves) { move(l, dt); if (l.k > 0 && i < 2) { U[i].set(Math.min(l.ax, l.bx) - 0.11, Math.min(l.az, l.bz) - 0.11, Math.max(l.ax, l.bx) + 0.11, Math.max(l.az, l.bz) + 0.11); K.setComponent(i++, l.k * 1.01) } } for (; i < 2; i++) K.setComponent(i, 0)
  move(stair, dt); U[2].set(STAIR.x0 - 0.02, STAIR.z0 - 0.3, STAIR.x1 + 0.13, STAIR.z1 + 0.2); K.z = stair.k * 1.01
}

