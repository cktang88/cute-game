import type { Collider, InputApi, Space } from '../core/types.ts'
import { heightAt, normalAt } from '../world/layout.ts'
import { look } from './input.ts'

/** How getting about feels. Live: developer mode moves these. Metres, seconds. */
export const MOVE = {
  /** still able to jump this long after the ground ends */ coyote: 0.18, /** a press this early still counts */ buffer: 0.18,
  /** feet this far short of a top are simply lifted onto it */ nudge: 0.45, /** the highest edge paws can catch, above the feet */ reach: 1.4, /** and above where the feet last stood */ tall: 1.95,
  /** one gust: metres up, over seconds, and how much quicker forward */ gustUp: 2.5, gustFor: 1, gustPush: 3.4, gusts: 3, endless: false,
  /** camera: seconds after the last look before it comes round, and how briskly */ wait: 0.4, brisk: 1,
}
export const MOVE0 = { ...MOVE }

/**
 * Which way the held keys point, in the world. The camera comes round behind a moving hero, so a key cannot simply mean "that way on the screen":
 * walking toward the lens would turn into walking away, and back, and round in circles. Walking forward follows the view. Any other key keeps
 * the direction it had when it went down, until the keys change. Turning the view by hand turns them all.
 */
const DIRS = [['forward', 0, 1], ['back', 0, -1], ['right', 1, 0], ['left', -1, 0]] as const
const at = [NaN, NaN, NaN, NaN], wrap = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2
let sAt = NaN, sDir = 0
export const heading = { x: 0, z: 0, mag: 0 }
export function steer(I: InputApi, yaw: number) {
  const base = yaw - look.turned; let x = 0, z = 0, any = false, fresh = false
  for (let i = 0; i < 4; i++) { const on = I.down(DIRS[i][0]); if (on) { any = true; if (Number.isNaN(at[i])) { fresh = true; at[i] = base } } else at[i] = NaN }
  if (any) {
    if (I.down('forward') && !I.down('back')) at.fill(base) // with the view
    else if (fresh) for (let i = 0; i < 4; i++) if (!(i === 1 && Math.abs(wrap(base - at[1])) > 2)) at[i] = base // whoever is walking away from a view that has come round goes on doing so
    for (let i = 0; i < 4; i++) if (I.down(DIRS[i][0])) { const a = at[i] + look.turned, c = Math.cos(a), s = Math.sin(a), [, mx, my] = DIRS[i]; x += mx * c - my * s; z += -mx * s - my * c }
    sAt = NaN
  } else {
    const m = I.move, l = Math.hypot(m.x, m.y); if (l < 0.05) sAt = NaN
    else { const dir = Math.atan2(m.x, m.y); if (Math.abs(dir) < 1.05 || Number.isNaN(sAt) || Math.abs(wrap(dir - sDir)) > 0.6) { sAt = base; sDir = dir } const a = sAt + look.turned, c = Math.cos(a), s = Math.sin(a); x = m.x * c - m.y * s; z = -m.x * s - m.y * c }
  }
  const l = Math.hypot(x, z); heading.mag = Math.min(1, l); if (l > 0.01) { heading.x = x / l; heading.z = z / l } else heading.mag = 0
  return heading
}

const within = (c: Collider, x: number, z: number, m: number) => { const X = x - c.x, Z = z - c.z; if (c.kind === 'circle') return X * X + Z * Z < (c.r + m) ** 2; const a = c.yaw ?? 0, q = Math.cos(a), w = Math.sin(a); return Math.abs(X * q - Z * w) < c.hx + m && Math.abs(X * w + Z * q) < c.hz + m }
/** Can somebody stand on this? Not on a roof, a lamp, or anything told not to be climbed. */
const flat = (c: Collider, sp: Space) => c.y1 !== undefined && !c.noClimb && c.y1 - sp.groundAt(c.x, c.z) < 2.6
/** The ground, and the tops of rocks, stumps, walls and crates that the feet are already level with. */
export function footing(sp: Space, near: Collider[], x: number, z: number, y: number) {
  let g = sp.groundAt(x, z, y); if (sp.id !== 'world') return g
  for (const c of near) if (c.y1 !== undefined && c.y1 + 0.01 > g && c.y1 <= y + 0.03 && within(c, x, z, 0.12) && flat(c, sp)) g = c.y1 + 0.01
  return g
}
export const ledge = { x: 0, z: 0, y: 0 }
const blockedAt = (near: Collider[], x: number, y: number, z: number, r: number) => { for (const c of near) if (y <= (c.y1 ?? Infinity) && y + 0.8 >= (c.y0 ?? -Infinity) && within(c, x, z, r)) return true; return false }
/** Is there an edge just ahead that paws could catch, with room to stand on top (or beyond, if it is only a rail)? Writes `ledge`. */
export function findLedge(sp: Space, near: Collider[], p: { x: number; y: number; z: number }, dx: number, dz: number, most: number) {
  if (sp.id !== 'world') return false
  for (let s = 0.34; s < 0.6; s += 0.08) {
    const x = p.x + dx * s, z = p.z + dz * s; let top = -Infinity, own: Collider | null = null
    for (const c of near) { if (!within(c, x, z, 0) || p.y + 0.8 < (c.y0 ?? -Infinity)) continue; if (!flat(c, sp)) { if (p.y <= (c.y1 ?? Infinity)) return false; continue } if (c.y1! > top) { top = c.y1! + 0.01; own = c } }
    const g = sp.groundAt(x, z, p.y + most - 0.6), h = heightAt(x, z)
    if (g > top) { if (g - h < 0.05 && (normalAt(x, z)[1] < 0.8 || g - sp.groundAt(p.x, p.z, p.y) < 0.3)) continue; top = g; own = null } // a deck or a pier, or a bank with a level top; never a hillside
    const rise = top - p.y; if (rise < 0.03 || rise > most) continue
    // where to end up: a little way in, or right over something thin
    let e = s + 0.24; if (own && !within(own, p.x + dx * e, p.z + dz * e, 0)) { e = s; while (e < s + 0.24 && within(own, p.x + dx * (e + 0.04), p.z + dz * (e + 0.04), 0)) e += 0.04; const f = e + 0.42, X = p.x + dx * f, Z = p.z + dz * f; if (blockedAt(near, X, top, Z, 0.26)) return false }
    const X = p.x + dx * e, Z = p.z + dz * e; if (blockedAt(near, X, top + 0.02, Z, 0.24)) return false
    ledge.x = X; ledge.z = Z; ledge.y = top; return true
  }
  return false
}
