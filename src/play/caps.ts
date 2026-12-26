/** Lamplight Hollow: every big cap gives your weight back. Hold jump as you land and it gives back more. The ones you have been on stay lit until the morning. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { perch } from '../critters/camera.ts'
import { dev } from '../core/dev.ts'
import type { Player } from '../critters/player.ts'
import { glows } from '../explore/fx.ts'
import { rgb } from '../explore/kit.ts'
import { caps as CAPS } from '../explore/places/farm.ts'
import { tone } from '../explore/sound.ts'
import { still } from './still.ts'
/** all lit: a picture of it, as soon as one stands */ let show = false
const S = { lit: [] as number[], day: 0, n: 0, last: -1, t: 9, told: false }, NOTE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29, 31], LIGHTS = 12
let gl: ReturnType<typeof glows> | null = null, was = 0; const v = CAPS.map(() => 0), on: number[] = []
/** steady camera: the lens stays about half way up and only drifts after you, while you go up and down in the picture */
const eye = { at: new THREE.Vector3(), dist: 7.2, pitch: 0.16 }, ev = new THREE.Vector3(); let calm = 9
function hold(ctx: Ctx, dt: number) {
  if (perch.eye !== eye) return; const P = ctx.player, p = P.position, air = P.state === 'jump' || P.state === 'glide'; calm = air ? 0 : calm + dt; if (calm > 0.7 || P.carried || ctx.space !== ctx.spaces.world) { perch.eye = null; return }
  const g = ctx.space.groundAt(p.x, p.z, p.y + 0.2), to = [p.x, Math.max(g + 2, p.y - 2.6), p.z], h = Math.min(dt, 0.05); (['x', 'y', 'z'] as const).forEach((k, i) => { const w = i === 1 ? 1.3 : 3; ev[k] += (w * w * (to[i] - eye.at[k]) - 2 * w * ev[k]) * h; eye.at[k] += ev[k] * h })
}
const top = (i: number, x: number, z: number) => { const c = CAPS[i], q = Math.hypot(x - c.x, z - c.z) / c.R; return q > 0.94 ? -Infinity : c.y + c.D * (1 - Math.pow(q, 2.5) * 0.82) }
export function caps(ctx: Ctx) {
  if (!CAPS.length) return; for (let i = 0; i < CAPS.length; i++) { v[i] = 0; on[i] = 0 } gl = glows(CAPS.length * LIGHTS); ctx.spaces.world.scene.add(gl.mesh)
  ctx.save.slice('caps', { save: () => ({ lit: S.lit, day: S.day, told: S.told }), load: (d: { lit?: number[]; day?: number; told?: boolean }) => { S.lit = d.lit ?? []; S.day = d.day ?? 0; S.told = !!d.told } })
  dev({ group: 'Activities', label: 'Lamplight Hollow, cap to cap', find: 'mushroom bounce caps', state: () => `${S.lit.length} of ${CAPS.length} lit`, actions: { 'On a low cap': c => { const k = CAPS.reduce((a, b) => b.y + b.D < a.y + a.D ? b : a); c.player.teleport(k.x, k.z, 0); c.player.position.y = k.y + k.D + 1.5 }, 'All lit': () => { S.lit = CAPS.map((_, i) => i); S.day = ctx.clock.day } } })
}
export function capsTick(ctx: Ctx, dt: number) {
  const light = (i: number) => {if (!S.lit.includes(i)) { S.lit.push(i); S.day = ctx.clock.day; if (S.lit.length === 1) ctx.ui.toast(`It gives. Hold jump as you land, and it gives more. This one stays lit until morning, and so would the other ${CAPS.length - 1}.`, { kind: 'info' }); else if (S.lit.length >= CAPS.length - 2 && !S.told) { S.told = true; ctx.audio.play('done'); show = true } ctx.save.write() } }
  hold(ctx, dt); if (!gl) return; const p = ctx.player.position, c0 = CAPS[0], near = Math.hypot(p.x - c0.x, p.z - c0.z) < 90 && ctx.space === ctx.spaces.world; gl.mesh.visible = near; if (!near) return
  if (show && S.t > 0.5 && ctx.player.state === 'idle' && !ctx.player.carried && !ctx.ui.openPanel && !ctx.input.locked) { show = false; const m = new THREE.Vector3(); let hi = -99; for (const c of CAPS) { m.x += c.x / CAPS.length; m.z += c.z / CAPS.length; hi = Math.max(hi, c.y + c.D) } const a = Math.atan2(p.x - m.x, p.z - m.z), r = Math.max(9, ...CAPS.map(c => Math.hypot(c.x - m.x, c.z - m.z))) + 5; m.y = ctx.space.groundAt(m.x, m.z) + 1.2
    still(ctx, { from: new THREE.Vector3(m.x + Math.sin(a) * r, hi + 3.5, m.z + Math.cos(a) * r), to: m, fov: 50, secs: 6, kind: 'good', say: 'The hollow is bright enough to read in. Somebody at the round window has put their own lamp out.' }) }
  if (S.lit.length && ctx.clock.day !== S.day && ctx.clock.hour > 6) { S.lit = []; S.told = false } S.t += dt; const vel = ctx.player.velocity
  CAPS.forEach((c, i) => { if (c.hit) { c.hit = false; v[i] = 1; light(i) } })
  if (ctx.player.state !== 'sit' && !ctx.input.locked) for (let i = 0; i < CAPS.length; i++) { const y = top(i, p.x, p.z); if (y === -Infinity || Math.abs(p.y - y) > 0.14 || vel.y > 1 || S.t < 0.25) continue; const fell = Math.max(0, -was), hold = ctx.input.down('jump'); if (fell < 2 && !hold) continue
    const up = hold ? 12.6 : Math.min(7.5, fell * 0.55); ctx.player.spring(up); S.t = 0; S.n++; v[i] = 1; if ((settings.calmCamera || settings.reducedMotion) && !ctx.player.carried) { calm = 0; if (perch.eye !== eye) { eye.at.set(p.x, p.y + 0.9, p.z); ev.set(0, 0, 0); eye.pitch = ctx.cam.pitch; perch.eye = eye } } ctx.audio.play('jump', { at: p, pitch: 0.65 + i * 0.03 }); tone(ctx, 110 * Math.pow(2, NOTE[i % NOTE.length] / 12), 1.4, 0.55, 'stone'); (ctx.player as Player).fx.leaves?.(p, vel.x, vel.z)
    light(i)
    break
  }
  was = vel.y; const n = 0.35 + 0.65 * ctx.clock.night
  CAPS.forEach((c, i) => { v[i] = Math.max(0, v[i] - dt * 1.3); on[i] += ((S.lit.includes(i) ? 1 : 0) - on[i]) * Math.min(1, dt * 2); const k = rgb(c.c), a = on[i] * n + v[i] * 0.9; for (let j = 0; j < LIGHTS; j++) { const q = j / LIGHTS * 6.283 + i, r = c.R * 1.04; gl!.set(i * LIGHTS + j, c.x + Math.cos(q) * r, c.y - c.D * 0.36 + 0.03 * Math.sin(ctx.time * 1.3 + j + i), c.z + Math.sin(q) * r, 0.1 + c.R * 0.03, k, a * 0.9) } }); gl.flush()
}
export const capsTest = { S, CAPS, top }
