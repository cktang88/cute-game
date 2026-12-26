/** Open doors, and the staircase, step out of the way when they come between the camera and what it looks at. */
import type * as THREE from 'three'
import { ROOMS, SIDES, STAIR, openingsOn, owned, room, sideOrigin, type Side, type ZoneId } from './plan.ts'
import { HU } from './mats.ts'
import { TRUNK } from './shell.ts'
import { STEPS, TR, TURN, TX, stepAt } from './round.ts'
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
/** Is a piece of furniture standing in front of the player's face? One of three points across it is enough. */
function hidden(c: THREE.Vector3, f: THREE.Vector3, zone: ZoneId, style: string) {
  const dx = f.x - c.x, dz = f.z - c.z, L = Math.hypot(dx, dz) || 1, sx = -dz / L * 0.2, sz = dx / L * 0.2, end = 1 - 0.3 / Math.max(L, 0.5); let n = 0
  for (let i = -1; i < 2; i++) { const tx = f.x + sx * i, tz = f.z + sz * i, ty = f.y + 0.52; let hit = false
    for (const p of home.items) { const k = furn(p); if (k.kind === 'rug' || k.kind === 'wall' || k.kind === 'window' || home.lifted.has(p.u) || Math.abs(p.x - f.x) > 6 || Math.abs(p.z - f.z) > 6) continue
      if (hit = crosses(c, tx, ty, tz, end, p.x, k.kind === 'ceiling' ? p.y - k.size[1] : p.y, p.z, p.r, k.size[0], k.size[1], k.size[2])) break }
    if (!hit && zone === 'cellar') { const r = room('cellar'); for (let j = 0; j < 6 && !hit; j++) hit = crosses(c, tx, ty, tz, end, r.x0 + (r.x1 - r.x0) * (j % 3 + 1) / 4, 0, j < 3 ? r.z0 : r.z1, 0, 0.4, 1.6, 0.5) }
    if (!hit && style === 'hollow' && zone === 'main') hit = crosses(c, tx, ty, tz, end, TRUNK.x, 0, TRUNK.z, 0, TRUNK.r * 2, 5, TRUNK.r * 2) || crosses(c, tx, ty, tz, end, TRUNK.x, 2.2, TRUNK.z, 0, 1.8, 3, 1.8)
    if (!hit && zone === 'lighthouse') for (let i = 0; i < STEPS && !hit; i++) { const { a, y } = stepAt(i); hit = crosses(c, tx, ty, tz, end, TX + Math.sin(a) * (TR - 0.36), y - 0.21, Math.cos(a) * (TR - 0.36), a, TURN * (TR - 0.4) + 0.05, 0.21, 0.8) }
    if (hit) n++ }
  if (!n && zone === 'main' && owned.has('hall')) { const X = STAIR.x1 - 0.03, t = (X - c.x) / (f.x - c.x || 1e-6), z = c.z + (f.z - c.z) * t, y = c.y + (f.y + 0.52 - c.y) * t, line = STAIR.steps * STAIR.rise * (STAIR.z1 - z) / (STAIR.z1 - STAIR.z0); if (t > 0 && t < end && z > STAIR.z0 && z < STAIR.z1 + 0.15 && y > line && y < line + 1.15) return 1 // the banister
    const h = STAIR.steps * STAIR.rise, d = STAIR.z1 - STAIR.z0; for (let i = 0; i < 5; i++) if (crosses(c, f.x, f.y + 0.52, f.z, end, (STAIR.x0 + STAIR.x1) / 2, 0, STAIR.z1 - d * (i + 0.5) / 5, 0, STAIR.x1 - STAIR.x0, h * (i + 0.7) / 5, d / 5)) return 1 } // the steps open round the hero, they do not vanish
  return n > 0 ? 1 : 0
}
/** Does the line from c to t meet the upright box, before `end` of the way? */
function crosses(c: THREE.Vector3, tx: number, ty: number, tz: number, end: number, x: number, y: number, z: number, r: number, w: number, h: number, d: number) {
  const q = Math.cos(r), s = Math.sin(r), cx = c.x - x, cz = c.z - z, ex = tx - c.x, ez = tz - c.z; let a = 0, b = end
  for (let j = 0; j < 3 && a < b; j++) { const o = j === 0 ? cx * q - cz * s : j === 1 ? c.y - y - h / 2 : cx * s + cz * q, e = j === 0 ? ex * q - ez * s : j === 1 ? ty - c.y : ex * s + ez * q, m = (j === 0 ? w : j === 1 ? h : d) / 2; if (Math.abs(e) < 1e-5) { if (Math.abs(o) > m) return false; continue } const t0 = (-m - o) / e, t1 = (m - o) / e; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)) }
  return a < b
}
/** A piece the camera itself has got into (the crown of a maple, a bed's canopy) goes altogether: branches a hand from the lens hide the room as well as a wall does. */
const full = { k: 0, to: 0, u: -1, x0: 0, z0: 0, x1: 0, z1: 0, h: 0 }, ROUND = 0.3
function inside(c: THREE.Vector3, zone: ZoneId, style: string) {
  if (style === 'hollow' && zone === 'main' && Math.hypot(c.x - TRUNK.x, c.z - TRUNK.z) < TRUNK.r + (full.u === -2 ? 0.55 : 0.42)) { if (full.k > 0 && full.u !== -2) { full.to = 0; return } full.to = 1; full.u = -2; full.h = 1e3; const R = 0.95; full.x0 = TRUNK.x - R; full.x1 = TRUNK.x + R; full.z0 = TRUNK.z - R; full.z1 = TRUNK.z + R; return }
  full.to = 0; for (const p of home.items) {
    const k = furn(p); if (k.kind === 'rug' || k.kind === 'wall' || k.kind === 'window' || k.kind === 'ceiling' || k.size[1] < 1 || home.lifted.has(p.u) || c.y > p.y + k.size[1] + ROUND || Math.abs(p.x - c.x) > 2.5 || Math.abs(p.z - c.z) > 2.5) continue
    const q = Math.cos(p.r), s = Math.sin(p.r), w = k.size[0] / 2, d = k.size[2] / 2, x = c.x - p.x, z = c.z - p.z, more = full.u === p.u ? ROUND + 0.12 : ROUND; if (Math.abs(x * q - z * s) > w + more || Math.abs(x * s + z * q) > d + more) continue
    if (full.k > 0 && full.u !== p.u) return // first the other one comes back
    const X = Math.abs(q) * w + Math.abs(s) * d + 0.14, Z = Math.abs(s) * w + Math.abs(q) * d + 0.14, r = ROOMS.find(r => r.zone === zone && p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1)
    full.to = 1; full.u = p.u; full.h = p.y + k.size[1] + 0.25; full.x0 = Math.max(p.x - X, r ? r.x0 + 0.02 : -1e3); full.x1 = Math.min(p.x + X, r ? r.x1 - 0.02 : 1e3); full.z0 = Math.max(p.z - Z, r ? r.z0 + 0.02 : -1e3); full.z1 = Math.min(p.z + Z, r ? r.z1 - 0.02 : 1e3); return
  }
}
/** Look along the line from the camera to a point, stopping just short of it. */
export function stepAside(c: THREE.Vector3, f: THREE.Vector3, zone: ZoneId, style: string, off: boolean) {
  const id = style + zone + [...owned].length; if (id !== key) find(zone, id); veil.to = off || decor.on ? 0 : hidden(c, f, zone, style); veil.x = f.x; veil.y = f.y + 0.5; veil.z = f.z; for (const l of leaves) l.to = 0; stair.to = 0; full.to = 0; if (off) return; if (!decor.on) inside(c, zone, style)
  const len = Math.hypot(c.x - f.x, c.z - f.z), n = 16, end = Math.max(0, 1 - 0.32 / Math.max(0.33, len)), st = zone === 'main' && owned.has('hall')
  for (let i = 0; i <= n; i++) { const t = i / n * end, lens = t * len < 0.45 /* only when the lens itself is in them do the stairs go altogether */, x = c.x + (f.x - c.x) * t, z = c.z + (f.z - c.z) * t, y = c.y + (f.y + 0.6 - c.y) * t
    for (const l of leaves) if (!l.to && y < l.h + 0.1 && near(l, x, z) < 0.2) l.to = 1
    if (st && lens && x > STAIR.x0 - 0.1 && x < STAIR.x1 + 0.12 && z > STAIR.z0 - 0.1 && z < STAIR.z1 && y < STAIR.steps * STAIR.rise * (STAIR.z1 - z) / (STAIR.z1 - STAIR.z0) + 0.25) stair.to = 1 }
}
const move = (v: { k: number; to: number }, dt: number) => { v.k += Math.sign(v.to - v.k) * Math.min(Math.abs(v.to - v.k), dt * 6) }
export function fadeAside(dt: number) {
  const U = HU.uAside.value, K = HU.uAsideK.value; let i = 0; for (const l of leaves) { move(l, dt); if (l.k > 0 && i < 2) { const e = 0.02, w = 0.11, x = Math.abs(l.bx - l.ax) > Math.abs(l.bz - l.az) /* only the leaf: neither the frame it hangs in nor the wall and ceiling beyond it */; U[i].set(Math.min(l.ax, l.bx) - (x ? e : w), Math.min(l.az, l.bz) - (x ? w : e), Math.max(l.ax, l.bx) + (x ? e : w), Math.max(l.az, l.bz) + (x ? w : e)); HU.uAsideY.value.setComponent(i, l.h + 0.02); K.setComponent(i++, l.k * 1.01) } } for (; i < 2; i++) K.setComponent(i, 0)
  move(veil, dt); HU.uVeil.value.set(veil.x, veil.y, veil.z, veil.k * 1.01)
  move(stair, dt); U[2].set(STAIR.x0 + 0.006, STAIR.z0 - 0.29 /* never the faces of the walls behind it */, STAIR.x1 + 0.13, STAIR.z1 + 0.2); K.z = stair.k * 1.01
  move(full, dt); K.w = full.k * 1.01; U[3].set(full.x0, full.z0, full.x1, full.z1); HU.uAsideY.value.w = full.h
}

