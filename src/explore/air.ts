/** Warm air: over the hot pools, over sun-warmed slabs, in front of the falls. Under an open umbrella it carries you up, and costs no gust. */
import type { Ctx } from '../core/types.ts'
import { rgb } from './kit.ts'
import { glows } from './fx.ts'
import { found } from './state.ts'

export interface Updraft { x: number; z: number; r: number; /** where it starts and where it lets go, world metres */ y0: number; y1: number; /** climb in m/s at its heart */ lift: number; on?: () => boolean; seen?: readonly number[] }
export const updrafts: Updraft[] = []
/** `taken`: the player's own movement asks liftAt() (then nothing is done here). */
export const air = { taken: false }
const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
/** How fast the air at a point rises, m/s; 0 almost everywhere. Add it to what an open umbrella would do. */
export function liftAt(x: number, y: number, z: number) {
  let v = 0; for (const u of updrafts) { const d = Math.hypot(x - u.x, z - u.z); if (d > u.r || y < u.y0 - 1 || y > u.y1 || u.on && !u.on()) continue; v = Math.max(v, (u.lift + 1.5) * ease((1 - d / u.r) * 3) * ease((u.y1 - y) / 5)) } return v
}
const N = 90, FLUFF = rgb('#fff3d0'); let g: ReturnType<typeof glows> | null = null, inside = false, k = 0, at: Updraft | null = null, told = -1, stood = 0
export function updateAir(ctx: Ctx, dt: number) {
  if (!updrafts.length) return; if (!g) { g = glows(N); ctx.spaces.world.scene.add(g.mesh) }
  const P = ctx.player.position, out = ctx.space.id === 'world', v = out && ctx.player.state === 'glide' ? liftAt(P.x, P.y, P.z) : 0
  if (v > .3 && !inside) { inside = true; found.add('air-up') /* somebody who has gone up once needs no telling */; ctx.audio.play('gust', { at: P, pitch: .8, volume: .6 }) } else if (v === 0) inside = false
  if (v && !air.taken) P.y += v * dt
  // who only stands in it is told, once a day at most, that it wants an open umbrella
  if (out && !v && !found.has('air-up') && !ctx.player.carried && told !== ctx.clock.day && ['idle', 'walk'].includes(ctx.player.state) && liftAt(P.x, P.y + 1.5, P.z) > 1) { if ((stood += dt) > 1.2) { told = ctx.clock.day; stood = 0; ctx.ui.toast('Warm air goes up here. Jump, press jump again in the air, and the umbrella carries you up.', { kind: 'info' }) } } else stood = 0
  // seeds and fluff going up in the nearest one: that is how you see it
  let near: Updraft | null = null, bd = 95; if (out) for (const u of updrafts) { if (u.on && !u.on()) continue; const d = Math.hypot(u.x - P.x, u.z - P.z); if (d < bd) { bd = d; near = u } }
  if (near !== at) { k -= dt * 2; if (k <= 0) { k = 0; at = near } } else k = Math.min(1, k + dt)
  g.mesh.visible = !!at && k > 0; if (!at || !g.mesh.visible) return
  const H = at.y1 - at.y0, c = at.seen ?? FLUFF, day = 1.3 - ctx.clock.night * .85
  for (let i = 0; i < N; i++) { const a = i * 2.39996, s = .8 + (i * .618 % 1) * .7, t = (ctx.time * s * 2.2 / H + i * .382) % 1, r = at.r * (.18 + .62 * Math.sqrt(i / N)) * (.75 + .4 * t), w = a + ctx.time * .35 * s; g.set(i, at.x + Math.cos(w) * r, at.y0 + t * H, at.z + Math.sin(w) * r, .2 + (i % 4) * .06, c, k * day * Math.min(1, t * 8, (1 - t) * 5)) }
  g.flush()
}
