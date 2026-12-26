/**
 * Skipping stones: at the pool under Veil Falls, and on the shingle beside the lake. Take a flat one, turn to aim, hold to lean back, let go.
 * Flat and quick goes furthest; right back is not best. The furthest one is marked by a cork float, which stays.
 */
import * as THREE from 'three'
import type { Carry, Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { quiet } from '../core/interact.ts'
import type { Player } from '../critters/player.ts'
import { Batch } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { clearGround } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { heightAt, waterAt } from '../world/layout.ts'
import { ripple } from '../world/water.ts'
import { bar } from './bar.ts'

interface Spot { id: string; name: string; x: number; z: number; pos: THREE.Vector3; /** out over the water */ yaw: number; float: THREE.Mesh | null }
const SPOTS: Spot[] = [
  { id: 'falls', name: 'Veil Falls', x: 133, z: -90, yaw: 5 }, { id: 'lake', name: 'the lake shore', x: 41, z: -32, yaw: 1.8 },
].map(s => ({ ...s, pos: new THREE.Vector3(), float: null }) as Spot)
/** By spot: hops of the best stone and where it went down. */
const best: Record<string, { n: number; x: number; z: number }> = {}
const S = { on: false, t: 9, k: 0, held: false, thrown: 0, aim: 0, lean: 0, hops: 0, last: 0, total: 0 }, V = () => new THREE.Vector3(), hr = V()
interface Stone { m: THREE.Mesh; v: THREE.Vector3; y: number; hops: number; quality: number; spot: Spot; done: boolean; t: number }
const stones: Stone[] = []; let inHand: THREE.Mesh | null = null, cur: Spot | null = null, geo: THREE.BufferGeometry | null = null
const NUM = ['It went straight in.', 'One, and in.', 'Two.', 'Three.', 'Four.', 'Five.', 'Six.', 'Seven. A heron turned its head.', 'Eight. Somebody ought to have seen that.', 'Nine. That one will be told about.', 'Ten. It was hardly touching.', 'Eleven. You put your paw down very slowly.', 'Twelve. The lake has given up.']
const stone = (ctx: Ctx) => { const m = new THREE.Mesh(geo!, uber); m.castShadow = true; m.name = 'play:stone'; ctx.spaces.world.scene.add(m); return m }

function begin(ctx: Ctx, s: Spot) {
  cur = s; S.on = true; S.t = 0; S.k = 0; S.held = false; S.thrown = 0; S.lean = 0; quiet.hides = () => true; inHand ??= stone(ctx); inHand.visible = true; ctx.audio.play('step-stone', { at: s.pos, pitch: 1.5 })
  let yaw = ctx.player.yaw; const base = s.yaw, feet = ctx.player.position.clone()
  const c: Carry = { speed: 0, hands: [null, hr], eye: { at: feet.clone().setY(feet.y + 0.95), dist: 4.4, pitch: 0.13, yaw: s.yaw - Math.PI + 0.12 }, off() { S.on = false; S.t = 0; bar(ctx, null); quiet.hides = null; if (inHand) inHand.visible = false }, at(dt, p) {
    S.t += dt; const I = ctx.input, free = !I.locked && !ctx.ui.openPanel; p.copy(feet); if (free && S.t > 0.4 && I.pressed('interact')) { ctx.player.carry(null); return yaw }
    S.aim = THREE.MathUtils.clamp(S.aim - (free ? I.move.x : 0) * dt * 0.7, -0.9, 0.9); const want = base + S.aim; yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * (1 - Math.exp(-dt * 7))
    const ready = S.thrown <= 0, down = free && ready && I.down('jump') && S.t > 0.35; S.thrown = Math.max(0, S.thrown - dt)
    if (down) { S.held = true; S.k += dt / 1.25; S.lean += (Math.min(1, S.k) - S.lean) * (1 - Math.exp(-dt * 9)) } else if (S.held) { S.held = false; const back = S.k > 1 ? 0.86 + 0.14 * Math.cos((S.k - 1) * 2.4) : S.k; if (S.k > 0.12) { cast(ctx, s, yaw, back, hr.clone()); S.thrown = 0.9 } S.k = 0 } else S.lean += ((S.thrown > 0.45 ? -0.7 : 0) - S.lean) * (1 - Math.exp(-dt * 14))
    const f = -S.lean * 0.5 + 0.28, side = 0.42 + 0.12 * Math.abs(S.lean), fx = Math.sin(yaw), fz = Math.cos(yaw); hr.set(p.x + fx * f - fz * side, p.y + 0.48 + Math.max(0, S.lean) * 0.12, p.z + fz * f + fx * side); c.tilt = S.lean * 0.22; if (inHand) { inHand.visible = S.thrown < 0.3; inHand.position.copy(hr); inHand.rotation.set(0, yaw, -0.25) }
    bar(ctx, [{ a: 'jump', label: S.held ? 'Let go' : 'Lean back', hold: true }, { a: 'interact', label: 'Enough' }], 'aim'); return yaw
  } }
  ctx.player.carry(c); const cam = ctx.cam; cam.yaw += Math.atan2(Math.sin(s.yaw - Math.PI - cam.yaw), Math.cos(s.yaw - Math.PI - cam.yaw))
}
function cast(ctx: Ctx, spot: Spot, yaw: number, k: number, from: THREE.Vector3) {
  const flat = 1 - Math.min(1, Math.abs(k - 0.86) * 2.2), sp = 6.5 + 7.5 * Math.min(1, k), m = stone(ctx); m.position.copy(from); S.total++
  stones.push({ m, v: new THREE.Vector3(Math.sin(yaw) * sp, 0.5, Math.cos(yaw) * sp), y: waterAt(spot.pos.x, spot.pos.z), hops: 0, quality: flat, spot, done: false, t: 0 }); ctx.audio.play('cast', { at: from, volume: 0.5, pitch: 1.3 })
}
function mark(ctx: Ctx, s: Spot) { const b = best[s.id]; if (!b) return; if (!s.float) { const q = new Batch(812); q.use('wood', '#c98d55', { v: 0.05 }); q.ball(0.13, 0, 0.02, 0, 0.8, 2); q.use('plain', '#c0344f'); q.lathe([[0.132, -0.01], [0.135, 0.03], [0.128, 0.06]], 0, 0, 0, 18); q.use('wood', '#e6d2a8'); q.cyl(0.012, 0.01, 0.5, 0, 0.1, 0, 6); q.use('cloth', '#f2e6c8'); q.prism([[0, 0.6], [0, 0.42], [0.22, 0.51]], 0.006); s.float = q.mesh(uber); s.float.name = 'play:float'; ctx.spaces.world.scene.add(s.float) } s.float.position.set(b.x, waterAt(b.x, b.z), b.z) }
function fly(ctx: Ctx, q: Stone, dt: number) {
  q.t += dt; if (q.done) { q.m.position.y -= dt * 0.5; q.m.rotation.x += dt; return q.t < 1.5 } const p = q.m.position; q.v.y -= 9.8 * dt; p.addScaledVector(q.v, dt); q.m.rotation.y += dt * 22; const w = waterAt(p.x, p.z), g = heightAt(p.x, p.z)
  if (w < g + 0.02 || w < -1e8) { if (p.y <= g + 0.05) { p.y = g + 0.04; q.done = true; q.t = 1.2; ctx.audio.play('step-stone', { at: p, pitch: 1.7, volume: 0.8 }); end(ctx, q, false) } return true }
  if (p.y > w + 0.015 || q.v.y > 0) return true
  const sp = Math.hypot(q.v.x, q.v.z); p.y = w + 0.015; ripple(p.x, p.z, 0.35 + sp * 0.035); (ctx.player as Player).fx.drops(p, sp > 7 ? 5 : 3, 0.5)
  if (sp < 3.1) { q.done = true; q.t = 0; q.v.set(0, 0, 0); ctx.audio.play('plop', { at: p, pitch: 0.8 }); end(ctx, q, true); return true }
  q.hops++; const keep = 0.72 + 0.155 * q.quality; q.v.x *= keep; q.v.z *= keep; q.v.y = 0.75 + sp * 0.105; ctx.audio.play('plop', { at: p, pitch: 1.3 + q.hops * 0.09, volume: 0.75 }); return true
}
function end(ctx: Ctx, q: Stone, wet: boolean) {
  S.last = q.hops; if (!wet) { if (q.hops) ctx.ui.toast('It ran out of water before it ran out of hops.', { kind: 'info' }); return } const b = best[q.spot.id]
  if (q.hops > (b?.n ?? 2)) { best[q.spot.id] = { n: q.hops, x: q.m.position.x, z: q.m.position.z }; mark(ctx, q.spot); ctx.ui.toast(NUM[Math.min(12, q.hops)], { kind: 'info' }); ctx.audio.play('done', { volume: 0.6 }); ctx.save.write() } else if (S.total < 4) ctx.ui.toast(NUM[Math.min(12, q.hops)], { kind: 'info' })
}
export function skip(ctx: Ctx) {
  { const b = new Batch(811); b.use('stone', '#8d9396', { v: 0.1 }); b.blob(0.075, 0.022, 0.06, 0, 0, 0, { d: 2, amp: 0.08 }); geo = b.geometry() }
  for (const s of SPOTS) {
    const { x, z } = s, ux = Math.sin(s.yaw), uz = Math.cos(s.yaw); s.pos.set(x, heightAt(x, z), z)
    const b = new Batch(813), r = b.r; for (let i = 0; i < 26; i++) { const a = r() * 6.28, e = Math.sqrt(r()) * 0.42, X = Math.cos(a) * e, Z = Math.sin(a) * e; b.use('stone', ['#8d9396', '#a39a8c', '#6f7a80', '#b3ab9d'][i % 4], { v: 0.12 }); b.blob(0.07 + r() * 0.05, 0.025, 0.06 + r() * 0.03, X, 0.02 + (0.42 - e) * 0.32 * r() + heightAt(x - uz * 0.9 + X, z + ux * 0.9 + Z) - s.pos.y, Z, { d: 1, amp: 0.1, ry: a }) }
    const m = b.mesh(uber); m.name = 'play:flat stones'; m.position.set(x - uz * 0.9, s.pos.y, z + ux * 0.9); ctx.spaces.world.scene.add(m)
    ctx.interactables.add({ space: 'world', position: m.position, radius: 2.1, priority: 1, prompt: () => S.on || S.t < 0.6 ? null : 'Take a flat stone', interact: () => begin(ctx, s) })
    clearGround(x, z, 1.5); removeShrubs(x, z, 2); removeShrubs(x + ux * 2, z + uz * 2, 1.6)
  }
  ctx.save.slice('skip', { save: () => ({ best: { ...best } }), load: (d: { best?: typeof best }) => { Object.assign(best, d.best); for (const s of SPOTS) mark(ctx, s) } })
  dev({ group: 'Activities', label: 'Skipping stones', find: 'skip skim stone falls lake', state: () => SPOTS.map(s => best[s.id]?.n ?? 0).join(', '), actions: Object.fromEntries(SPOTS.map(s => [s.name === 'Veil Falls' ? 'Veil Falls' : 'Lake', (c: Ctx) => c.player.teleport(s.pos.x, s.pos.z, s.yaw)])) })
}
export function skipTick(ctx: Ctx, dt: number) {
  if (!S.on) S.t += dt; for (const q of [...stones]) { let on = true; for (let l = Math.min(dt, 0.1); l > 0 && on; l -= 1 / 120) on = fly(ctx, q, Math.min(l, 1 / 120)); if (!on) { q.m.removeFromParent(); stones.splice(stones.indexOf(q), 1) } }
  for (const s of SPOTS) if (s.float) { s.float.position.y = waterAt(s.float.position.x, s.float.position.z) + Math.sin(ctx.time * 1.3) * 0.015; s.float.rotation.z = Math.sin(ctx.time * 0.9) * 0.12 }
}
export const skipTest = { S, SPOTS, best, stones }
