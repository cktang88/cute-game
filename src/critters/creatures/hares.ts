/**
 * Hares on the turf round the chalk hare. Three of them: Already, Nearly and Quite Soon.
 * Walk near and one sits up and looks. Come closer and it is off, much faster than you, to a place a little way ahead; there it sits, looks back over its shoulder and waits. It always waits.
 * Keep coming and after a few of these it goes once round you, leaps for joy and settles in the grass at your feet, to be stroked. Turn away at any time and it goes back to its supper: nobody has lost.
 *
 *   const h = createHares(ctx, { x, z, r: 50 })     { hares, update(dt), dispose() }
 *   event 'hare-met' { hare, name }, when one has settled beside the player
 */
import * as THREE from 'three'
import type { Ctx, Interactable } from '../../core/types.ts'
import { heightAt, rng, waterAt } from '../../world/layout.ts'
import type { Player } from '../player.ts'
import { hareMeshes, newPose, type Pose } from './harebody.ts'

declare module '../../core/events.ts' { interface GameEvents { /** critters: a hare has raced the player over the turf and settled beside them */ 'hare-met': { hare: number; name: string } } }
export const HARES = [{ name: 'Already', tint: '#ffffff', size: 1.2 }, { name: 'Nearly', tint: '#e9d9cc', size: 1.12 }, { name: 'Quite Soon', tint: '#fff0d8', size: 1.04 }] as const
type Mode = 'graze' | 'notice' | 'dash' | 'wait' | 'circle' | 'settle'
export interface Hare { name: string; mode: Mode; x: number; z: number; yaw: number; speed: number; gx: number; gz: number; t: number; legs: number; angle: number; seed: number; idle: number; pet: number; rest: number; pose: Pose; /** how it wants to stand */ sit: number; low: number; ears: number; wash: number; leap: number }
export interface HareOptions { x: number; z: number; /** how far from there they live and run */ r: number; count?: number; /** places nobody may run to */ keep?: (x: number, z: number) => boolean }
const cl = THREE.MathUtils.clamp, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), NOTICE = 15, OFF = 6.5, TOP = 12, LEGS = 5

/** Whether something stands at x, z, or water lies there, for anything that lives within r of o. */
export function obstacles(ctx: Ctx, o: { x: number; z: number; r: number; keep?: (x: number, z: number) => boolean }) {
  const near = [...ctx.spaces.world.colliders].filter(c => Math.hypot(c.x - o.x, c.z - o.z) < o.r + 30)
  return (x: number, z: number) => { if (waterAt(x, z) > heightAt(x, z) - 0.05 || o.keep?.(x, z)) return true; for (const c of near) { if (c.y1 !== undefined && c.y1 < heightAt(x, z) + 0.2) continue; if (c.kind === 'circle') { if (Math.hypot(x - c.x, z - c.z) < c.r + 0.35) return true } else { const a = c.yaw ?? 0, q = Math.cos(a), w = Math.sin(a), X = x - c.x, Z = z - c.z; if (Math.abs(X * q - Z * w) < c.hx + 0.35 && Math.abs(X * w + Z * q) < c.hz + 0.35) return true } } return false }
}
export function createHares(ctx: Ctx, o: HareOptions) {
  const n = Math.min(3, o.count ?? 3), W = ctx.spaces.world, P = ctx.player as Player, R = rng(Math.round(o.x * 3 + o.z) + 5), body = hareMeshes(n, ctx.quality === 'low'), at = new THREE.Vector3(); body.group.name = 'hares'
  const solid = obstacles(ctx, o)
  const clear = (x0: number, z0: number, x1: number, z1: number) => { const m = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.4); for (let i = 1; i <= m; i++) if (solid(x0 + (x1 - x0) * i / m, z0 + (z1 - z0) * i / m)) return false; return true }
  const home = (): [number, number] => { for (let i = 0; i < 60; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * o.r * 0.6, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; if (!solid(x, z)) return [x, z] } return [o.x, o.z] }
  const hares: Hare[] = Array.from({ length: n }, (_, i) => { const [x, z] = home(), q = HARES[i], pose = newPose(q.tint); pose.size = q.size; return { name: q.name, mode: 'graze', x, z, yaw: R() * 6.283, speed: 0, gx: x, gz: z, t: R() * 4, legs: 0, angle: 0, seed: R() * 40, idle: 0, pet: 0, rest: 0, pose, sit: 0, low: 0.5, ears: 0.3, wash: 0, leap: 0 } })
  let racing: Hare | null = null, moving = 0, last = new THREE.Vector3().copy(P.position)
  const set = (h: Hare, mode: Mode, t = 0) => { h.mode = mode; h.t = t; h.wash = 0 }
  /** The next place to wait: ahead of the player, where the hare can go in a straight line. */
  function ahead(h: Hare) {
    const away = Math.atan2(h.x - P.position.x, h.z - P.position.z); let best: [number, number] | null = null, score = -1e9
    for (let i = 0; i < 44; i++) { const a = away + (R() - 0.5) * (i < 24 ? 1.7 : 5), d = 18 + R() * 11, x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d, out = Math.hypot(x - o.x, z - o.z); if (out > o.r || !clear(h.x, h.z, x, z)) continue; const s = -Math.abs(wrap(a - away)) * 3 - Math.max(0, out - o.r * 0.7) * 0.2 - Math.abs(heightAt(x, z) - heightAt(h.x, h.z)) * 0.3 + Math.min(4, Math.hypot(x - P.position.x, z - P.position.z) * 0.15); if (s > score) { score = s; best = [x, z] } }
    return best
  }
  const off = (h: Hare) => { const to = ahead(h); if (!to) { set(h, 'circle'); h.angle = 0; return } [h.gx, h.gz] = to; h.legs++; h.pose.thump = 1; set(h, 'dash'); ctx.audio.play('rustle', { at: at.set(h.x, heightAt(h.x, h.z), h.z), pitch: 1.35, volume: 0.45 }) }
  const settled = () => hares.find(h => h.mode === 'settle' && h.speed < 0.3 && Math.hypot(h.x - P.position.x, h.z - P.position.z) < 2.2) ?? null
  const stroke: Interactable = { space: 'world', position: new THREE.Vector3(0, -99, 0), radius: 1.6, priority: 1, prompt: () => { const h = settled(); return h && h.pet <= 0 ? `Stroke ${h.name}` : null }, interact() { const h = settled(); if (!h) return; h.pet = 3.2; h.t = Math.min(h.t, 0); void P.act('pick', at.set(h.x, heightAt(h.x, h.z) + 0.3, h.z)); ctx.audio.play('rustle', { at, pitch: 0.8, volume: 0.3 }) } }
  ctx.interactables.add(stroke)

  function think(h: Hare, i: number, dt: number, out: boolean) {
    const px = P.position.x - h.x, pz = P.position.z - h.z, pd = out ? Math.hypot(px, pz) : 99, to = Math.atan2(px, pz); h.t += dt; h.rest = Math.max(0, h.rest - dt); h.pet = Math.max(0, h.pet - dt); let want = 0, face = NaN
    switch (h.mode) {
      case 'graze': { // two or three slow hops, a long nibble; now and then upright for a wash
        const d = Math.hypot(h.gx - h.x, h.gz - h.z); if (d > 0.5) { want = Math.min(1.5, d) * (Math.sin(h.t * 2.6 + h.seed) > -0.3 ? 1 : 0.15); face = Math.atan2(h.gx - h.x, h.gz - h.z); h.sit = 0; h.low = 0.15; h.ears = 0.15; h.wash = 0 } else if (h.idle > 0) h.idle -= dt; else { const w = R(); h.wash = 0; if (w < 0.45) { const a = h.yaw + (R() - 0.5) * 2.4, l = 2 + R() * 3, x = h.x + Math.sin(a) * l, z = h.z + Math.cos(a) * l; if (Math.hypot(x - o.x, z - o.z) > o.r * 0.7) [h.gx, h.gz] = home(); else { h.gx = x; h.gz = z } if (!clear(h.x, h.z, h.gx, h.gz)) { h.gx = h.x; h.gz = h.z } } else if (w < 0.8) { h.sit = 0; h.low = 0.8; h.ears = 0.45; h.idle = 4 + R() * 5 } else { h.sit = 1; h.low = 0; h.ears = 0; h.wash = R() < 0.6 ? 1 : 0; h.idle = 3 + R() * 3 } }
        if (pd < NOTICE && h.rest <= 0 && (!racing || racing === h)) { racing = h; h.legs = 0; set(h, 'notice') } break }
      case 'notice': case 'wait': { // upright, ears up, looking at you. It has all day
        h.sit = 1; h.low = 0; h.ears = 0; face = h.mode === 'notice' ? to : NaN; h.pose.thump *= Math.exp(-dt * 6); if (h.mode === 'wait' && h.t > 5 && Math.sin(h.t * 0.9 + h.seed) > 0.6) h.wash = 1; else h.wash = 0
        if (pd < OFF && h.t > 0.7) { if (h.legs >= LEGS) { set(h, 'circle'); h.angle = 0 } else off(h) }
        else if (h.mode === 'notice' ? pd > NOTICE + 6 : h.t > 50 || pd > 55) rest(h, 6); break }
      case 'dash': { const d = Math.hypot(h.gx - h.x, h.gz - h.z); face = Math.atan2(h.gx - h.x, h.gz - h.z); want = Math.min(TOP, 1.5 + d * 2.4); h.sit = 0; h.low = 0; h.ears = 0.62; if (d < 0.6 || h.t > 6) { h.gx = h.x; h.gz = h.z; set(h, 'wait') } break }
      case 'circle': { // once round, wide of you, then a leap and down
        const rr = 3.4, a = Math.atan2(-px, -pz) + 0.55, x = P.position.x + Math.sin(a) * rr, z = P.position.z + Math.cos(a) * rr; h.sit = h.low = 0; h.ears = 0.5; face = Math.atan2(x - h.x, z - h.z); want = Math.min(TOP, pd > 7 ? 10 : 6.6); if (pd < 5) h.angle += h.speed / Math.max(2, pd) * dt
        if (solid(h.x + Math.sin(face) * 0.8, h.z + Math.cos(face) * 0.8)) h.angle = 9; if (h.angle > 5.2 || h.t > 9) { h.leap = 0.0001; set(h, 'settle', -30) } else if (pd > 30) rest(h, 8); break }
      case 'settle': { // beside you, and it stays as long as you do
        const spot = pd > 1.5 && h.t < -26 ? Math.min(3, (pd - 1.3) * 2) : 0; if (h.leap <= 0 && spot) { want = spot; face = to } else face = pd < 3 && h.pet <= 0 ? to + 0.7 : NaN; h.sit = 0; h.low = h.leap > 0 ? 0 : 1; h.ears = h.pet > 0 ? 0.95 : 0.4; if (h.t - dt < -27.5 && h.t >= -27.5) ctx.events.emit('hare-met', { hare: i, name: h.name })
        if (h.t > 0 && h.pet <= 0 || pd > 9) rest(h, 25); break }
    }
    // ---- moving: it leans on nothing, turns quickly, and does not run through walls
    if (!Number.isNaN(face)) h.yaw += cl(wrap(face - h.yaw), -dt * (h.speed > 3 ? 7 : 4), dt * (h.speed > 3 ? 7 : 4)); const turn = Math.abs(wrap((Number.isNaN(face) ? h.yaw : face) - h.yaw)); if (turn > 0.9) want *= 0.25
    h.speed += (want - h.speed) * (1 - Math.exp(-dt * (want > h.speed ? 5.5 : 8))); const nx = h.x + Math.sin(h.yaw) * h.speed * dt, nz = h.z + Math.cos(h.yaw) * h.speed * dt; if (h.speed > 0.03) { if (!solid(nx, nz) || solid(h.x, h.z)) { h.x = nx; h.z = nz } else { h.speed *= 0.2; if (h.mode === 'dash') { h.gx = h.x; h.gz = h.z } else if (h.mode === 'graze') { h.gx = h.x; h.gz = h.z } } }
  }
  function rest(h: Hare, t: number) { set(h, 'graze'); h.rest = t; h.legs = 0; h.idle = 1; [h.gx, h.gz] = [h.x, h.z]; if (Math.hypot(h.x - o.x, h.z - o.z) > o.r * 0.6) { const q = home(); if (clear(h.x, h.z, q[0], q[1])) [h.gx, h.gz] = q } if (racing === h) racing = null }

  function pose(h: Hare, dt: number, out: boolean) {
    const p = h.pose, e = (k: number) => 1 - Math.exp(-dt * k), t = ctx.time + h.seed, px = P.position.x - h.x, pz = P.position.z - h.z, pd = out ? Math.hypot(px, pz) : 99, v = h.speed
    p.breath = Math.sin(t * 2.2); p.run += ((v > 0.25 ? cl(0.4 + v / 6, 0, 1) : 0) - p.run) * e(9); p.phase = (p.phase + dt * 6.2832 * v / (0.55 + 0.17 * v)) % 6.2832; p.sit += (h.sit - p.sit) * e(7); p.low += (h.low - p.low) * e(5); p.ears += (h.ears - p.ears) * e(9); p.wash += (h.wash - p.wash) * e(6); p.tail += ((v > 3 ? 1 : 0) - p.tail) * e(8); p.thump *= Math.exp(-dt * 7)
    if (h.leap > 0) { h.leap += dt; const u = h.leap / 0.62; if (u >= 1) { h.leap = 0; p.lift = p.twist = 0; ctx.audio.play('rustle', { at: at.set(h.x, p.y, h.z), pitch: 1.1, volume: 0.35 }) } else { p.lift = 2.5 * u * (1 - u); p.twist = 0.75 * Math.sin(u * Math.PI * 2) } }
    const watch = h.mode === 'notice' || h.mode === 'wait' || h.mode === 'settle' && h.pet <= 0, a = watch && pd < 40 ? cl(wrap(Math.atan2(px, pz) - h.yaw), -1.35, 1.35) : v > 2 ? 0 : 0.35 * Math.sin(t * 0.5) * (h.sit > 0.5 ? 1 : 0.3); p.look += (a - p.look) * e(watch ? 7 : 3)
    p.nod += ((h.mode === 'graze' && h.sit < 0.5 && v < 0.2 ? 0.42 + 0.05 * Math.sin(t * 11) : h.pet > 0 ? 0.16 : watch && pd < 3 ? -0.3 : 0) - p.nod) * e(5); p.tilt += ((h.mode === 'wait' && Math.sin(h.t * 0.8) > 0.75 ? 0.24 : h.pet > 0 ? 0.14 * Math.sin(t * 2) : 0) - p.tilt) * e(4)
    // one ear listens elsewhere
    const flick = Math.max(0, Math.sin(t * 0.9)) ** 12; p.earL += ((v > 3 ? 0 : 0.7 * Math.max(0, Math.sin(t * 0.37)) ** 3) - p.earL) * e(6); p.earR += ((v > 3 ? 0 : -0.9 * Math.max(0, Math.sin(t * 0.29 + 2)) ** 3 + 0.35 * flick) - p.earR) * e(9)
    const bl = (t * 0.27) % 1, blink = bl < 0.045 ? 0.78 * Math.sin(bl / 0.045 * Math.PI) : 0; p.shut += (Math.max(h.pet > 0.3 ? 1 : 0, h.wash > 0.5 ? 1 : 0) - p.shut) * e(8); const keep = p.shut; p.shut = Math.max(keep, blink)
    p.x = h.x; p.z = h.z; const g = W.groundAt(h.x, h.z); p.y += (g - p.y) * (Math.abs(g - p.y) > 2 ? 1 : e(18)); p.yaw = h.yaw; const c = ctx.cam.camera.position; body.put(p, Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) * Math.tan(ctx.cam.camera.fov * Math.PI / 360) / 0.45); p.shut = keep
  }
  function update(dt: number) {
    if (dt <= 0) return; const out = ctx.space.id === 'world'; body.group.visible = out && Math.hypot(P.position.x - o.x, P.position.z - o.z) < o.r + 90; moving = P.position.distanceTo(last) / dt; last.copy(P.position); if (!body.group.visible) { stroke.position.y = -99; return }
    body.begin(); hares.forEach((h, i) => { if (moving < 40 || !out) think(h, i, Math.min(dt, 0.1), out) /* not in the frame of a jump over the map */; pose(h, Math.min(dt, 0.1), out) }); body.end(); const s = settled(); if (s) stroke.position.set(s.x, heightAt(s.x, s.z) + 0.3, s.z); else stroke.position.y = -99
  }
  W.scene.add(body.group)
  return { hares, group: body.group, update, solid, dispose() { ctx.interactables.delete(stroke); body.dispose() } }
}
export type Hares = ReturnType<typeof createHares>
