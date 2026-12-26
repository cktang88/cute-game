/** Lamplight for every lit material. The nearest lamps and strings of bulbs to the player are written into `uAtmos` each frame; atmos.ts adds their warm light. No real lights, so `low` has it too. */
import type { Ctx } from '../core/types.ts'
import { lamps, type Lamp } from '../explore/kit.ts'
import { atmos } from './atmos.ts'
import { clamp, smooth } from './layout.ts'

/** Slots in `uAtmos`: from vec4 10 on, xyz and brightness. Must match LAMPS in atmos.ts. */
const FIRST = 10, MAX = 14
type Source = { x: number; y: number; z: number; p: number; of: Lamp; d: number; slot: number }
const all: Source[] = [], slots: { s: Source | null; k: number }[] = Array.from({ length: MAX }, () => ({ s: null, k: 0 }))
let n = 0, wait = 0, ox = 1e4, oz = 1e4
export function setupLamps(ctx: Ctx) {
  n = ctx.quality === 'low' ? 9 : MAX
  const warm = (l: Lamp) => l.c[0] > l.c[2] * 1.8 && l.c[0] > l.c[1]
  for (const l of lamps) if (l.power > 0 && warm(l)) all.push({ x: l.x, y: l.y, z: l.z, p: l.power, of: l, d: 0, slot: -1 })
  // bulbs on a string are too many to count one by one: every run of them within 2.6 m glows as one soft source
  const left = lamps.filter(l => l.power <= 0 && !l.always && warm(l) && l.on > 0)
  const reach = ctx.quality === 'low' ? 4.5 : 2.6
  while (left.length) { const a = left.shift()!; let x = a.x, y = a.y, z = a.z, c = 1; for (let i = left.length - 1; i >= 0; i--) { const b = left[i]; if (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) < reach) { x += b.x; y += b.y; z += b.z; c++; left.splice(i, 1) } } if (c > 2) all.push({ x: x / c, y: y / c, z: z / c, p: Math.min(0.9, c * 0.14), of: a, d: 0, slot: -1 }) }
}
const near = (a: Source, b: Source) => a.d - b.d
/** Somebody is in a room without daylight, 0..1: the lamps are on whatever the hour. */
export const indoorLamps = { on: 0 }
export function updateLamps(ctx: Ctx, dt: number) {
  const A = atmos, h = ctx.clock.hour, on = ctx.space.id === 'world' ? Math.max(smooth(18.5, 19.5, h), 1 - smooth(5.2, 6.2, h), indoorLamps.on) : 0
  A[38] = on > 0.01 ? n : 0; if (A[38] === 0) return
  const P = ctx.player.position, e = ctx.cam.camera.matrixWorld.elements, fx = P.x - e[8] * 5, fz = P.z - e[10] * 5
  for (const s of all) if (s.of.moves) { s.x = s.of.x; s.y = s.of.y; s.z = s.of.z }
  if ((wait -= dt) <= 0) {
    wait = 0.3; const far = Math.hypot(fx - ox, fz - oz) > 20; ox = fx; oz = fz; for (const s of all) s.d = Math.hypot(s.x - fx, s.z - fz) + (s.of.on > 0.05 ? 0 : 1e3) - s.p * 5; all.sort(near)
    for (let i = 0; i < n; i++) { const c = slots[i]; if (c.s && all.indexOf(c.s) >= n) { c.s.slot = -2; if (c.s.d > 60) c.k = 0 } }
    for (let k = 0; k < n && k < all.length; k++) { const s = all[k]; if (s.slot === -2) s.slot = slots.findIndex(c => c.s === s); if (s.slot >= 0 || s.d > 45) continue; const i = slots.findIndex((c, j) => j < n && (!c.s || (c.s.slot === -2 && c.k <= 0.02))); if (i < 0) continue; if (slots[i].s) slots[i].s!.slot = -1; slots[i].s = s; slots[i].k = far ? 1 : 0; s.slot = i }
  }
  for (let i = 0; i < n; i++) { // a lamp that drops out of the nearest few dims first, so nothing pops
    const c = slots[i], s = c.s, o = (FIRST + i) * 4; if (!s) { A[o + 3] = 0; continue }
    c.k = clamp(c.k + (s.slot === -2 ? -dt : dt) * 1.6, 0, 1); A[o] = s.x; A[o + 1] = s.y - (s.of.power > 0 ? 0 : 1.4); A[o + 2] = s.z; A[o + 3] = s.p * (s.of.power > 0 ? 1 : 1.2) * s.of.on * on * c.k * (0.96 + 0.04 * Math.sin(ctx.time * 5 + s.x * 3))
  }
}
