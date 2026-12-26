import type { Collider, InputApi, Space } from '../core/types.ts'
import { canGo, heightAt, normalAt } from '../world/layout.ts'
import { look } from './input.ts'

/** How getting about feels. Live: developer mode moves these. Metres, seconds. */
export const MOVE = {
  /** still able to jump this long after the ground ends */ coyote: 0.18, /** a press this early still counts */ buffer: 0.18,
  /** feet this far short of a top are simply lifted onto it */ nudge: 0.45, /** the highest edge paws can catch, above the feet */ reach: 1.4, /** and above where the feet last stood */ tall: 1.95,
  /** the steepest ground paws hold on to, metres up for one along: beyond it nothing grows and it looks like a wall. Below it they scramble, slower the steeper */ grip: 1.75,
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
/** How high something stands at this spot. Boulders are domes: treated as flat discs, their rims would be a floor of air. */
const topAt = (c: Collider, x: number, z: number, sp: Space) => {
  if (c.top) return c.top(x, z)
  if (c.kind !== 'circle' || c.r < 0.5) return c.y1!
  const g = Math.min(c.y1!, sp.groundAt(c.x, c.z)), u = Math.min(1, Math.hypot(x - c.x, z - c.z) / (c.r * 1.06)) ** 2.6; return g + (c.y1! - g) * Math.max(0.3, (1 - u) ** (1 / 2.6))
}
/** How deep a body of radius r is inside whatever it is deepest in. */
export const sunk = (near: Collider[], x: number, z: number, y: number, r: number) => {
  let m = 0; for (const c of near) { if (y > (c.y1 ?? Infinity) || y + 0.8 < (c.y0 ?? -Infinity)) continue; const dx = x - c.x, dz = z - c.z; if (c.kind === 'circle') { m = Math.max(m, r + c.r - Math.hypot(dx, dz)); continue }
    const a = c.yaw ?? 0, q = Math.cos(a), w = Math.sin(a), ex = Math.abs(dx * q - dz * w) - c.hx, ez = Math.abs(dx * w + dz * q) - c.hz; m = Math.max(m, r - (ex > 0 && ez > 0 ? Math.hypot(ex, ez) : Math.max(ex, ez))) }
  return m
}
/**
 * Keeps a body of radius r out of everything solid. `y` is the highest the feet have been this step, so that a landing is a landing and not a
 * shove off the side; `step` is what they may simply walk up. Never faster than `most` metres, or whoever ends up inside something is flung.
 */
export function push(p: { x: number; y: number; z: number }, r: number, near: Collider[], sp: Space, y: number, step: number, most: number, was: { x: number; z: number }, umbrella = false) {
  const X0 = p.x, Z0 = p.z, out = sp.id === 'world', held = (c: Collider) => out && c.top !== undefined && topAt(c, was.x, was.z, sp) <= y + step /* a shaped thing: stay where you stood, instead of out to the rim of its circle */
  for (const c of near) {
    if (umbrella && c.hop !== undefined && p.y > c.hop - 0.15) continue // over a lookout's railing, on purpose
    if (p.y > (c.y1 ?? Infinity) || p.y + (c.rail ? 0 : 0.8) < (c.y0 ?? -Infinity)) continue // a railing over one's head is nothing to bump into
    const dx = p.x - c.x, dz = p.z - c.z
    if (c.kind === 'circle') {
      const R = r + c.r, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue
      if (out && c.y1 === undefined && c.r < 1.2 && p.y > sp.groundAt(c.x, c.z) + 9) continue // over the top of a tree
      if (out && c.y1 !== undefined && flat(c, sp) && topAt(c, p.x, p.z, sp) <= y + step && (!c.top || topAt(c, p.x - dx / (Math.sqrt(d2) || 1) * r * 0.7, p.z - dz / (Math.sqrt(d2) || 1) * r * 0.7, sp) <= y + step + 0.32) /* and no steep side pressed into */) continue
      const d = Math.sqrt(d2) || 1e-4, Q = held(c) ? Math.max(d, Math.min(R, Math.hypot(was.x - c.x, was.z - c.z))) : R; p.x = c.x + dx / d * Q; p.z = c.z + dz / d * Q
    } else {
      const a = c.yaw ?? 0, cs = Math.cos(a), sn = Math.sin(a); let lx = dx * cs - dz * sn, lz = dx * sn + dz * cs
      const qx = Math.max(-c.hx, Math.min(c.hx, lx)), qz = Math.max(-c.hz, Math.min(c.hz, lz)), ex = lx - qx, ez = lz - qz, d2 = ex * ex + ez * ez
      if (d2 >= r * r || out && c.y1 !== undefined && flat(c, sp) && topAt(c, p.x, p.z, sp) <= y + step) continue
      if (held(c)) { p.x = was.x; p.z = was.z; continue }
      if (d2 > 1e-8) { const d = Math.sqrt(d2); lx = qx + ex / d * r; lz = qz + ez / d * r }
      else if (c.hx - Math.abs(lx) < c.hz - Math.abs(lz)) lx = Math.sign(lx || 1) * (c.hx + r); else lz = Math.sign(lz || 1) * (c.hz + r)
      p.x = c.x + lx * cs + lz * sn; p.z = c.z - lx * sn + lz * cs
    }
  }
  const mx = p.x - X0, mz = p.z - Z0, l = Math.hypot(mx, mz); if (l > most) { p.x = X0 + mx / l * most; p.z = Z0 + mz / l * most }
  // between a wall and a table the last to push must not win: whoever stands clear stays clear, and is stopped rather than carried backwards (whoever does not stand clear is let out as before)
  if (!out && (l > 1e-6) && sunk(near, was.x, was.z, p.y, r) <= 0.1 && ((p.x - was.x) * (X0 - was.x) + (p.z - was.z) * (Z0 - was.z) < 0 || sunk(near, p.x, p.z, p.y, r) > 0.1)) { p.x = was.x; p.z = was.z }
  // whatever pushed, nobody is ever pushed through a railing
  if (out) for (const c of near) if (c.rail && c.kind === 'box' && p.y <= c.y1! && p.y >= c.y0! && !(umbrella && c.hop !== undefined && p.y > c.hop - 0.15)) {
    const dx = p.x - c.x, dz = p.z - c.z; if (dx * dx + dz * dz > (c.hx + 1) ** 2) continue
    const a = c.yaw ?? 0, cs = Math.cos(a), sn = Math.sin(a), ux = was.x - c.x, uz = was.z - c.z, z1 = dx * sn + dz * cs, z0 = ux * sn + uz * cs; if (z0 * z1 > 0) continue
    const t = z0 / (z0 - z1 || 1), x0 = ux * cs - uz * sn, x = x0 + (dx * cs - dz * sn - x0) * t; if (Math.abs(x) <= c.hx + 0.04) { p.x = was.x; p.z = was.z; return }
  }
}
/** The ground, and the tops of rocks, stumps, walls and crates that the feet are already level with. */
export function footing(sp: Space, near: Collider[], x: number, z: number, y: number, step = 0.03) {
  let g = sp.groundAt(x, z, y); if (sp.id !== 'world') return g
  for (const c of near) if (c.y1 !== undefined && c.y1 + 0.01 > g && within(c, x, z, c.kind === 'circle' && c.r >= 0.5 ? 0 : 0.12) && flat(c, sp)) { const t = topAt(c, x, z, sp) + 0.01; if (t > g && t <= y + step + 0.01) g = t }
  return g
}
/** The small thing one is walking straight into: a post, a trunk, a bush. Somebody on foot goes round it without a thought. */
export function inTheWay(near: Collider[], p: { x: number; y: number; z: number }, r: number, dx: number, dz: number) {
  for (const c of near) { if (c.rail || c.part || c.hop !== undefined || (c.kind === 'circle' ? c.r > 1.15 : Math.max(c.hx, c.hz) > 0.55) || p.y + 0.25 > (c.y1 ?? Infinity) || p.y + 0.8 < (c.y0 ?? -Infinity)) continue
    const x = c.x - p.x, z = c.z - p.z, d = Math.hypot(x, z); if (d > 2 || (x * dx + z * dz) < d * 0.2 || !within(c, p.x, p.z, r + 0.05)) continue; return c }
  return null
}
/** A lookout's railing right in front of whoever pushes that way. */
export function railAhead(near: Collider[], p: { x: number; y: number; z: number }, dx: number, dz: number) {
  for (const c of near) if (c.hop !== undefined && p.y < c.y1! && p.y > c.y0! && Math.abs(p.y - c.hop) < 1.2) for (const d of [0.5, 1]) if (within(c, p.x + dx * d, p.z + dz * d, 0.2)) return true
  return false
}
export const ledge = { x: 0, z: 0, y: 0 }
const blockedAt = (near: Collider[], x: number, y: number, z: number, r: number) => { for (const c of near) if (y <= (c.y1 ?? Infinity) && y + 0.8 >= (c.y0 ?? -Infinity) && within(c, x, z, r)) return true; return false }
/** Is there an edge just ahead that paws could catch, with room to stand on top (or beyond, if it is only a rail)? Writes `ledge`. */
export function findLedge(sp: Space, near: Collider[], p: { x: number; y: number; z: number }, dx: number, dz: number, most: number) {
  if (sp.id !== 'world') return false
  for (let s = 0.34; s < 0.6; s += 0.08) {
    const x = p.x + dx * s, z = p.z + dz * s; let top = -Infinity, own: Collider | null = null
    for (const c of near) { if (!within(c, x, z, 0) || p.y + 0.8 < (c.y0 ?? -Infinity)) continue; if (!flat(c, sp)) { if (p.y <= (c.y1 ?? Infinity)) return false; continue } const t = topAt(c, x, z, sp); if (t > top) { top = t + 0.01; own = c } }
    const g = sp.groundAt(x, z, p.y + most - 0.6), h = heightAt(x, z)
    if (g > top) { if (g - h < 0.05 && (normalAt(x, z)[1] < 0.8 || g - sp.groundAt(p.x, p.z, p.y) < 0.3)) continue; top = g; own = null } // a deck or a pier, or a bank with a level top; never a hillside
    const rise = top - p.y; if (rise < 0.03 || rise > most) continue
    // where to end up: a little way in, or right over something thin
    let e = s + 0.24; if (own && !within(own, p.x + dx * e, p.z + dz * e, 0)) { e = s; while (e < s + 0.24 && within(own, p.x + dx * (e + 0.04), p.z + dz * (e + 0.04), 0)) e += 0.04; const f = e + 0.42, X = p.x + dx * f, Z = p.z + dz * f; if (blockedAt(near, X, top, Z, 0.26)) return false }
    const X = p.x + dx * e, Z = p.z + dz * e; if (blockedAt(near, X, top + 0.02, Z, 0.24) || !canGo(X, Z) || sp.shut?.(X, top, Z)) return false // up there the world is over: it would put you back into the wall, again and again
    ledge.x = X; ledge.z = Z; ledge.y = top; return true
  }
  return false
}
