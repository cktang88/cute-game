/** The hammock under the trees: lie down in it and it rocks. Nothing else. */
import * as THREE from 'three'
import type { Carry, Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { quiet } from '../core/interact.ts'
import { hammock as H } from '../explore/places/small.ts'
import { bar } from './bar.ts'
const S = { a: 0, v: 0, on: false, t: 9 }, W2 = 7.2
const at = new THREE.Vector3(), seat = (o: THREE.Vector3) => { const r = 0.8, k = Math.sin(S.a) * r; return o.set(H.x - Math.sin(H.yaw) * k - Math.cos(H.yaw) * 0.12, H.y - Math.cos(S.a) * r, H.z - Math.cos(H.yaw) * k + Math.sin(H.yaw) * 0.12) }
function lie(ctx: Ctx) {
  S.on = true; S.t = 0; S.v += 0.5; quiet.hides = () => true; ctx.audio.play('rope', { at, volume: 0.6 })
  const c: Carry = { sit: true, air: true, tilt: 1.0, kick: 0.9, eye: { at: new THREE.Vector3(H.x, H.y - 0.55, H.z), dist: 4.8, pitch: 0.2 }, off() { S.on = false; S.t = 0; bar(ctx, null); quiet.hides = null }, at(dt, p) {
    move(ctx, dt); const I = ctx.input, free = !I.locked && !ctx.ui.openPanel; if (free && I.down('jump')) S.v += (Math.sign(S.v) || 1) * dt * 0.9 * Math.max(0, 1 - Math.abs(S.a) / 0.27)
    if (free && S.t > 0.4 && I.pressed('interact')) { const x = H.x + Math.sin(H.yaw) * 1.05, z = H.z + Math.cos(H.yaw) * 1.05; p.set(x, ctx.spaces.world.groundAt(x, z, H.y), z); ctx.player.carry(null); if (S.t > 12) ctx.ui.toast('It goes on rocking for a while, as if you were still in it.', { kind: 'info' }); return H.yaw }
    seat(p); bar(ctx, [{ a: 'jump', label: 'Rock', hold: true }, { a: 'interact', label: 'Climb out' }]); return H.yaw + Math.PI / 2
  } }
  ctx.player.carry(c)
}
function move(ctx: Ctx, dt: number) { S.t += dt; for (let l = Math.min(dt, 0.1); l > 0; l -= 1 / 120) { const h = Math.min(l, 1 / 120), was = S.v; S.v += (-W2 * Math.sin(S.a) - S.v * 0.16 + 0.06 * Math.sin(ctx.time * 0.9)) * h; S.a += S.v * h; if (S.on && was * S.v < 0 && Math.abs(S.a) > 0.12) ctx.audio.play('rope', { at, volume: 0.15 + Math.abs(S.a) * 0.6, pitch: 0.8 }) } H.is!.rotation.x = S.a }
export function hammock(ctx: Ctx) {
  if (!H.is) return; at.set(H.x, H.y - 0.9, H.z); ctx.interactables.add({ space: 'world', position: at, radius: 1.8, priority: 1, prompt: () => S.on || S.t < 0.6 ? null : 'Get in, carefully', interact: () => lie(ctx) })
  dev({ group: 'Activities', label: 'The hammock', find: 'hammock rock lie rest', actions: { Go: c => c.player.teleport(H.x + Math.sin(H.yaw) * 1.4, H.z + Math.cos(H.yaw) * 1.4, H.yaw + Math.PI) } })
}
export function hammockTick(ctx: Ctx, dt: number) { if (H.is && !S.on && Math.hypot(ctx.player.position.x - H.x, ctx.player.position.z - H.z) < 60) move(ctx, dt) }
export const hammockTest = { S, at, H }
