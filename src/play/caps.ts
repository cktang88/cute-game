/** Lamplight Hollow: every big cap gives your weight back. Hold jump as you land and it gives back more. The ones you have been on stay lit until the morning. */
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import type { Player } from '../critters/player.ts'
import { glows } from '../explore/fx.ts'
import { rgb } from '../explore/kit.ts'
import { caps as CAPS } from '../explore/places/farm.ts'
import { tone } from '../explore/sound.ts'
const S = { lit: [] as number[], day: 0, n: 0, last: -1, t: 9, told: false }, NOTE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29, 31], LIGHTS = 12
let gl: ReturnType<typeof glows> | null = null, was = 0; const v = CAPS.map(() => 0), on: number[] = []
const top = (i: number, x: number, z: number) => { const c = CAPS[i], q = Math.hypot(x - c.x, z - c.z) / c.R; return q > 0.94 ? -Infinity : c.y + c.D * (1 - Math.pow(q, 2.5) * 0.82) }
export function caps(ctx: Ctx) {
  if (!CAPS.length) return; for (let i = 0; i < CAPS.length; i++) { v[i] = 0; on[i] = 0 } gl = glows(CAPS.length * LIGHTS); ctx.spaces.world.scene.add(gl.mesh)
  ctx.save.slice('caps', { save: () => ({ lit: S.lit, day: S.day, told: S.told }), load: (d: { lit?: number[]; day?: number; told?: boolean }) => { S.lit = d.lit ?? []; S.day = d.day ?? 0; S.told = !!d.told } })
  dev({ group: 'Activities', label: 'Lamplight Hollow, cap to cap', find: 'mushroom bounce caps', state: () => `${S.lit.length} of ${CAPS.length} lit`, actions: { 'On a low cap': c => { const k = CAPS.reduce((a, b) => b.y + b.D < a.y + a.D ? b : a); c.player.teleport(k.x, k.z, 0); c.player.position.y = k.y + k.D + 1.5 }, 'All lit': () => { S.lit = CAPS.map((_, i) => i); S.day = ctx.clock.day } } })
}
export function capsTick(ctx: Ctx, dt: number) {
  if (!gl) return; const p = ctx.player.position, c0 = CAPS[0], near = Math.hypot(p.x - c0.x, p.z - c0.z) < 90 && ctx.space === ctx.spaces.world; gl.mesh.visible = near; if (!near) return
  if (S.lit.length && ctx.clock.day !== S.day && ctx.clock.hour > 6) { S.lit = []; S.told = false } S.t += dt; const vel = ctx.player.velocity
  if (ctx.player.state !== 'sit' && !ctx.input.locked) for (let i = 0; i < CAPS.length; i++) { const y = top(i, p.x, p.z); if (y === -Infinity || Math.abs(p.y - y) > 0.14 || vel.y > 1 || S.t < 0.25) continue; const fell = Math.max(0, -was), hold = ctx.input.down('jump'); if (fell < 2 && !hold) continue
    const up = hold ? 12.6 : Math.min(7.5, fell * 0.55); ctx.player.spring(up); S.t = 0; S.n++; v[i] = 1; ctx.audio.play('jump', { at: p, pitch: 0.65 + i * 0.03 }); tone(ctx, 110 * Math.pow(2, NOTE[i % NOTE.length] / 12), 1.4, 0.55, 'stone'); (ctx.player as Player).fx.leaves?.(p, vel.x, vel.z)
    if (!S.lit.includes(i)) { S.lit.push(i); S.day = ctx.clock.day; if (S.lit.length === 1) ctx.ui.toast('It gives. Hold jump as you land, and it gives more. This one stays lit until morning.', { kind: 'info' }); else if (S.lit.length >= CAPS.length - 2 && !S.told) { S.told = true; ctx.audio.play('done'); ctx.ui.toast('The hollow is bright enough to read in. Somebody at the round window has put their own lamp out.', { kind: 'good' }) } ctx.save.write() }
    break
  }
  was = vel.y; const n = 0.35 + 0.65 * ctx.clock.night
  CAPS.forEach((c, i) => { v[i] = Math.max(0, v[i] - dt * 1.3); on[i] += ((S.lit.includes(i) ? 1 : 0) - on[i]) * Math.min(1, dt * 2); const k = rgb(c.c), a = on[i] * n + v[i] * 0.9; for (let j = 0; j < LIGHTS; j++) { const q = j / LIGHTS * 6.283 + i, r = c.R * 1.04; gl!.set(i * LIGHTS + j, c.x + Math.cos(q) * r, c.y - c.D * 0.36 + 0.03 * Math.sin(ctx.time * 1.3 + j + i), c.z + Math.sin(q) * r, 0.1 + c.R * 0.03, k, a * 0.9) } }); gl.flush()
}
export const capsTest = { S, CAPS, top }
