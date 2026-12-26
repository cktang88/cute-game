/** Open doors, and the staircase, step out of the way when they come between the camera and what it looks at. */
import type * as THREE from 'three'
import { ROOMS, SIDES, STAIR, openingsOn, owned, room, sideOrigin, type Side, type ZoneId } from './plan.ts'
import { HU } from './mats.ts'
import { TRUNK } from './shell.ts'
import { decor } from './decorate.ts'
import { furn, home } from './home.ts'
interface Leaf { ax: number; az: number; bx: number; bz: number; h: number; k: number; to: number }
let leaves: Leaf[] = [], key = ''; const stair = { k: 0, to: 0 }
/** Where each open door stands. It has to agree with doorLeaf's hinges in shell.ts. */
function find(zone: ZoneId, id: string) {
  leaves = []; for (const r of ROOMS) if (owned.has(r.id) && r.zone === zone) for (const s of Object.keys(SIDES) as Side[]) for (const o of openingsOn(r, s)) {
    // the glass doors to the terrace, folded back outside: see glazing in shell.ts
    if (o.primary && o.mode === 'garden' && o.gap) { const [ox, oz] = sideOrigin(r, s), A = SIDES[s].yaw, c = Math.cos(A), n = Math.sin(A), w = o.gap / 2 - 0.03; for (const q of [-1, 1]) { const a = q < 0 ? 1.75 : Math.PI - 1.75, u = o.u + q * o.gap / 2, U = u + Math.cos(a) * w, z = -0.29, Z = z - Math.sin(a) * w; leaves.push({ ax: ox + c * u + n * z, az: oz - n * u + c * z, bx: ox + c * U + n * Z, bz: oz - n * U + c * Z, h: 2.35, k: 0, to: 0 }) } }
    if (o.primary || o.mode !== 'door' && o.mode !== 'french') continue; const g = o.mode === 'french', w = g ? o.w / 2 - 0.02 : o.w - 0.03, [ox, oz] = sideOrigin(r, s), A = SIDES[s].yaw, c = Math.cos(A), n = Math.sin(A)
    for (const q of g ? [-1, 1] : [-1]) { const a = q > 0 ? Math.PI + 1.72 : -1.72 + Math.PI / 6 * (g ? 0 : 0.4), u = o.u + q * o.w / 2, z = 0.13, U = u + Math.cos(a) * w, Z = 0.03 - Math.sin(a) * w; leaves.push({ ax: ox + c * u + n * z, az: oz - n * u + c * z, bx: ox + c * U + n * Z, bz: oz - n * U + c * Z, h: o.head, k: 0, to: 0 }) }
  } key = id
}
const near = (l: Leaf, x: number, z: number) => { const dx = l.bx - l.ax, dz = l.bz - l.az, t = Math.max(0, Math.min(1, ((x - l.ax) * dx + (z - l.az) * dz) / (dx * dx + dz * dz))); return Math.hypot(l.ax + dx * t - x, l.az + dz * t - z) }
const veil = { k: 0, to: 0, x: 0, y: 0, z: 0 }
/** Is a piece of furniture standing in front of the player's face? Two of three points across it have to be covered. */
function hidden(c: THREE.Vector3, f: THREE.Vector3, zone: ZoneId, style: string) {
  const dx = f.x - c.x, dz = f.z - c.z, L = Math.hypot(dx, dz) || 1, sx = -dz / L * 0.2, sz = dx / L * 0.2, end = 1 - 0.3 / Math.max(L, 0.5); let n = 0
  for (let i = -1; i < 2; i++) { const tx = f.x + sx * i, tz = f.z + sz * i, ty = f.y + 0.52; let hit = false
    for (const p of home.items) { const k = furn(p); if (k.kind === 'rug' || k.kind === 'wall' || k.kind === 'window' || home.lifted.has(p.u) || Math.abs(p.x - f.x) > 6 || Math.abs(p.z - f.z) > 6) continue
      if (hit = crosses(c, tx, ty, tz, end, p.x, k.kind === 'ceiling' ? p.y - k.size[1] : p.y, p.z, p.r, k.size[0], k.size[1], k.size[2])) break }
    if (!hit && zone === 'cellar') { const r = room('cellar'); for (let j = 0; j < 6 && !hit; j++) hit = crosses(c, tx, ty, tz, end, r.x0 + (r.x1 - r.x0) * (j % 3 + 1) / 4, 0, j < 3 ? r.z0 : r.z1, 0, 0.4, 1.6, 0.5) }
    if (!hit && style === 'hollow' && zone === 'main') hit = crosses(c, tx, ty, tz, end, TRUNK.x, 0, TRUNK.z, 0, TRUNK.r * 2, 5, TRUNK.r * 2) || crosses(c, tx, ty, tz, end, TRUNK.x, 2.2, TRUNK.z, 0, 1.8, 3, 1.8)
    if (hit) n++ }
  return n > 1 ? 1 : 0
}
/** Does the line from c to t meet the upright box, before `end` of the way? */
function crosses(c: THREE.Vector3, tx: number, ty: number, tz: number, end: number, x: number, y: number, z: number, r: number, w: number, h: number, d: number) {
  const q = Math.cos(r), s = Math.sin(r), cx = c.x - x, cz = c.z - z, ex = tx - c.x, ez = tz - c.z; let a = 0, b = end
  for (let j = 0; j < 3 && a < b; j++) { const o = j === 0 ? cx * q - cz * s : j === 1 ? c.y - y - h / 2 : cx * s + cz * q, e = j === 0 ? ex * q - ez * s : j === 1 ? ty - c.y : ex * s + ez * q, m = (j === 0 ? w : j === 1 ? h : d) / 2; if (Math.abs(e) < 1e-5) { if (Math.abs(o) > m) return false; continue } const t0 = (-m - o) / e, t1 = (m - o) / e; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)) }
  return a < b
}
/** Look along the line from the camera to a point, stopping just short of it. */
export function stepAside(c: THREE.Vector3, f: THREE.Vector3, zone: ZoneId, style: string, off: boolean) {
  const id = style + zone + [...owned].length; if (id !== key) find(zone, id); veil.to = off || decor.on ? 0 : hidden(c, f, zone, style); veil.x = f.x; veil.y = f.y + 0.5; veil.z = f.z; for (const l of leaves) l.to = 0; stair.to = 0; if (off) return
  const len = Math.hypot(c.x - f.x, c.z - f.z), n = 16, end = Math.max(0, 1 - 0.32 / Math.max(0.33, len)), st = zone === 'main' && owned.has('hall')
  for (let i = 0; i <= n; i++) { const t = i / n * end, x = c.x + (f.x - c.x) * t, z = c.z + (f.z - c.z) * t, y = c.y + (f.y + 0.6 - c.y) * t
    for (const l of leaves) if (!l.to && y < l.h + 0.1 && near(l, x, z) < 0.2) l.to = 1
    if (st && x > STAIR.x0 - 0.1 && x < STAIR.x1 + 0.12 && z > STAIR.z0 - 0.1 && z < STAIR.z1 && y < STAIR.steps * STAIR.rise * (STAIR.z1 - z) / (STAIR.z1 - STAIR.z0) + 0.25) stair.to = 1 }
}
const move = (v: { k: number; to: number }, dt: number) => { v.k += Math.sign(v.to - v.k) * Math.min(Math.abs(v.to - v.k), dt * 6) }
export function fadeAside(dt: number) {
  const U = HU.uAside.value, K = HU.uAsideK.value; let i = 0; for (const l of leaves) { move(l, dt); if (l.k > 0 && i < 2) { const e = 0.02, w = 0.11, x = Math.abs(l.bx - l.ax) > Math.abs(l.bz - l.az) /* only the leaf: neither the frame it hangs in nor the wall and ceiling beyond it */; U[i].set(Math.min(l.ax, l.bx) - (x ? e : w), Math.min(l.az, l.bz) - (x ? w : e), Math.max(l.ax, l.bx) + (x ? e : w), Math.max(l.az, l.bz) + (x ? w : e)); HU.uAsideY.value.setComponent(i, l.h + 0.02); K.setComponent(i++, l.k * 1.01) } } for (; i < 2; i++) K.setComponent(i, 0)
  move(veil, dt); HU.uVeil.value.set(veil.x, veil.y, veil.z, veil.k * 1.01)
  move(stair, dt); U[2].set(STAIR.x0 - 0.02, STAIR.z0 - 0.3, STAIR.x1 + 0.13, STAIR.z1 + 0.2); K.z = stair.k * 1.01
}

