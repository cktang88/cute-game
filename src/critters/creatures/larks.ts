/**
 * Skylarks in the long grass above the cliffs. They walk about pecking, and are hard to see.
 * Come too near, or run, and one bursts out of the grass, goes round and round and up, singing all the way, and hangs there as a dot; then it opens its wings and comes down like an umbrella seed, somewhere else.
 * By day one of them is nearly always up. Whoever stands or sits still for a while finds them feeding round their feet. At night they are balls in the grass and stay where they are.
 *
 *   const l = createLarks(ctx, { x, z, r: 34 })     { larks, send(), update(dt), dispose() }
 */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { heightAt, rng } from '../../world/layout.ts'
import { obstacles } from './hares.ts'
import { larkMeshes, newLark, type LarkPose } from './larkbody.ts'

type Mode = 'feed' | 'hark' | 'rise' | 'sing' | 'sink' | 'sleep'
export interface Lark { mode: Mode; x: number; y: number; z: number; yaw: number; t: number; /** where it walks to, or where it will land */ gx: number; gz: number; idle: number; peck: number; /** the middle of its rounds in the air, how high it means to go, how long it sings */ cx: number; cz: number; top: number; long: number; a: number; dir: number; vy: number; speed: number; next: number; pitch: number; seed: number; rest: number; pose: LarkPose }
export interface LarkOptions { x: number; z: number; r: number; count?: number; keep?: (x: number, z: number) => boolean }
const cl = THREE.MathUtils.clamp, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), TINTS = ['#ffffff', '#f3e2cf', '#fff1da', '#ead8c6', '#fbead2'], WALKING = 3.4, RUNNING = 6.5, ROUND = 3.2

export function createLarks(ctx: Ctx, o: LarkOptions) {
  const n = Math.min(8, o.count ?? 5), W = ctx.spaces.world, P = ctx.player, R = rng(Math.round(o.x * 5 + o.z) + 11), body = larkMeshes(n, ctx.quality === 'low'), solid = obstacles(ctx, o), at = new THREE.Vector3(), last = new THREE.Vector3().copy(P.position); body.group.name = 'larks'
  const far = (x: number, z: number) => Math.hypot(x - P.position.x, z - P.position.z)
  /** Somewhere to come down: clear, well away from the player and from one another. */
  const spot = (away: number): [number, number] => { let best: [number, number] = [o.x, o.z], s = -1e9; for (let i = 0; i < 50; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * o.r, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; if (solid(x, z)) continue; const q = Math.min(0, far(x, z) - away) * 3 + Math.min(6, ...larks.map(l => Math.hypot(l.gx - x, l.gz - z))) + R(); if (q > s) { s = q; best = [x, z] } } return best }
  const larks: Lark[] = []; for (let i = 0; i < n; i++) { const [x, z] = spot(8), pose = newLark(TINTS[i % TINTS.length]); pose.size = 1.3 + 0.13 * R(); larks.push({ mode: 'feed', x, y: heightAt(x, z), z, yaw: R() * 6.283, t: 0, gx: x, gz: z, idle: R() * 3, peck: 0, cx: 0, cz: 0, top: 0, long: 0, a: 0, dir: 1, vy: 0, speed: 0, next: 0, pitch: 0.94 + 0.12 * i / Math.max(1, n - 1), seed: R() * 40, rest: 0, pose }) }
  let still = 0, pace = 0, quiet = 4
  const set = (l: Lark, m: Mode) => { l.mode = m; l.t = 0 }
  /** Up it goes, away from whoever came. */
  function up(l: Lark, startled: boolean) {
    const a = startled ? Math.atan2(l.x - P.position.x, l.z - P.position.z) + (R() - 0.5) * 0.8 : l.yaw; l.yaw = a; l.dir = R() < 0.5 ? -1 : 1; l.speed = startled ? 3.4 : 2; l.vy = startled ? 3 : 1.6; l.top = 17 + R() * 9; l.long = 16 + R() * 16; l.next = startled ? 0.9 : 0.4; set(l, 'rise')
    // the rounds have their middle to one side of where it sets off, so it curves into them
    l.cx = l.x + Math.sin(a + l.dir * 1.2) * 4.5; l.cz = l.z + Math.cos(a + l.dir * 1.2) * 4.5; ctx.audio.play('rustle', { at: at.set(l.x, l.y, l.z), pitch: 1.9, volume: startled ? 0.4 : 0.2 })
  }
  const send = () => { const l = larks.filter(q => q.mode === 'feed' && far(q.x, q.z) > 5).sort((a, b) => Math.abs(far(a.x, a.z) - 13) - Math.abs(far(b.x, b.z) - 13))[0]; if (l) up(l, false) }

  function think(l: Lark, dt: number, out: boolean, night: boolean) {
    l.t += dt; l.rest = Math.max(0, l.rest - dt); const d = out ? Math.hypot(l.x - P.position.x, l.z - P.position.z, (l.y - P.position.y) * 0.7) : 99, scare = pace > 5.5 ? RUNNING : pace > 0.6 ? WALKING : 0.7, g = W.groundAt(l.x, l.z, l.y + 0.6)
    switch (l.mode) {
      case 'sleep': l.speed = 0; l.y = g; if (!night) set(l, 'feed'); break
      case 'hark': l.speed = 0; l.y = g; if (d < scare) up(l, true); else if (d > scare + 4 && l.t > 1 || l.t > 5 && pace < 0.3) { set(l, 'feed'); l.idle = 0.5 } break
      case 'feed': {
        if (night && l.idle < 0.1) { l.gx = l.x; l.gz = l.z; l.peck = 0; set(l, 'sleep'); break } if (d < scare) { up(l, true); break } if (d < scare + 2.6 && pace > 0.6) { set(l, 'hark'); break }
        const q = Math.hypot(l.gx - l.x, l.gz - l.z); if (q > 0.12) { const face = Math.atan2(l.gx - l.x, l.gz - l.z), off = wrap(face - l.yaw); l.yaw += cl(off, -dt * 6, dt * 6); l.speed = Math.abs(off) > 0.8 ? 0 : 0.55 * (Math.sin(l.t * 2.2 + l.seed) > -0.45 ? 1 : 0); const x = l.x + Math.sin(l.yaw) * l.speed * dt, z = l.z + Math.cos(l.yaw) * l.speed * dt; if (solid(x, z) && !solid(l.x, l.z)) { l.gx = l.x; l.gz = l.z } else { l.x = x; l.z = z } if (l.t > 12) { l.gx = l.x; l.gz = l.z; l.t = 0 } }
        else { l.speed = 0; if ((l.idle -= dt) < 0) { l.t = 0; if (l.peck > 0) { l.peck = 0; l.idle = 0.5 + R() * 1.6 } else if (R() < 0.6) { l.peck = 1; l.idle = 0.5 + R() * 0.9 } else { // on to the next seed; to somebody who has been still for a while, a little nearer
          const near = out && still > 5 && d < 22, a = near ? Math.atan2(P.position.x - l.x, P.position.z - l.z) + (R() - 0.5) * (d < 2.2 ? 5 : 0.9) : l.yaw + (R() - 0.5) * 2.6, s = near ? Math.min(2.2, Math.max(0.5, d - 1.3)) : 0.5 + R() * 1.6, x = l.x + Math.sin(a) * s, z = l.z + Math.cos(a) * s
          if (!solid(x, z) && Math.hypot(x - o.x, z - o.z) < o.r + 4 && larks.every(k => k === l || Math.hypot(k.gx - x, k.gz - z) > 0.5) && (!out || far(x, z) > 0.75)) { l.gx = x; l.gz = z } } } }
        l.y = g; break }
      case 'rise': case 'sing': { // round and round; the higher, the slower
        const h = l.y - g, sing = l.mode === 'sing', want = Math.atan2(l.cx - l.x, l.cz - l.z), r = Math.hypot(l.cx - l.x, l.cz - l.z), hold = sing ? ROUND + 1 : ROUND, tang = want - l.dir * (Math.PI / 2) + l.dir * cl((r - hold) * 0.5, -0.9, 0.9); l.yaw += cl(wrap(tang - l.yaw), -dt * 2.2, dt * 2.2)
        const v = sing ? 1.1 : 2.3; l.speed += (v - l.speed) * (1 - Math.exp(-dt * 1.2)); const vy = sing ? (l.top - h) * 0.3 + 0.25 * Math.sin(l.t * 0.7) : cl((l.top + 1 - h) * 0.6, 0.6, 2.9); l.vy += (vy - l.vy) * (1 - Math.exp(-dt * 1.5)); l.x += Math.sin(l.yaw) * l.speed * dt; l.z += Math.cos(l.yaw) * l.speed * dt; l.y = Math.max(g + 0.05, l.y + l.vy * dt)
        // the middle wanders a little downwind, never far
        if (sing) { l.cx += (o.x - l.cx) * 0.01 * dt; l.cz += (o.z - l.cz) * 0.01 * dt }
        if (out && (l.next -= dt) < 0) { ctx.audio.play('lark', { at: at.set(l.x, l.y, l.z), pitch: l.pitch, volume: 0.9 }); l.next = 1.9 + R() * 0.5 + (R() < 0.12 ? 1.2 : 0) }
        if (!sing && h > l.top) { set(l, 'sing'); l.next = Math.max(l.next, 0) } else if (sing && (l.t > l.long || night)) { set(l, 'sink'); [l.gx, l.gz] = spot(11); l.vy = Math.min(l.vy, 0) } break }
      case 'sink': { // wings up, tail wide, in wide turns down; folds them for the last bit and flutters at the end
        const h = l.y - g, q = Math.hypot(l.gx - l.x, l.gz - l.z), to = Math.atan2(l.gx - l.x, l.gz - l.z), sway = h > 5 ? l.dir * 0.75 * Math.sin(l.t * 0.55 + 0.6) : 0; if (h > 3 && h < 8 && (far(l.gx, l.gz) < 7 || solid(l.gx, l.gz))) [l.gx, l.gz] = spot(11); l.yaw += cl(wrap(to + sway - l.yaw), -dt * 1.9, dt * 1.9)
        const v = Math.min(5.5, Math.max(0.5, q * 2.2 / Math.max(0.8, h * 0.62))); l.speed += (v - l.speed) * (1 - Math.exp(-dt * 2)); const m = Math.min(q, l.speed * dt), k = h < 4 ? to : l.yaw; l.x += Math.sin(k) * m; l.z += Math.cos(k) * m
        const vy = h > 3.2 ? -2 : h > 0.9 ? -2.6 : -0.9 - 0.4 * h; l.vy += (vy - l.vy) * (1 - Math.exp(-dt * 3)); l.y += l.vy * dt; if (q > 1.5 && h < 2.5) l.y = Math.max(l.y, g + 1.6) /* not there yet */; const g2 = W.groundAt(l.x, l.z, l.y + 0.6)
        if (l.y <= g2) { l.y = g2; l.gx = l.x; l.gz = l.z; l.speed = 0; l.vy = 0; l.peck = 0; l.idle = 1.5; set(l, 'feed'); if (far(l.x, l.z) < 20) ctx.audio.play('rustle', { at: at.set(l.x, l.y, l.z), pitch: 2.1, volume: 0.15 }) } break }
    }
  }
  function pose(l: Lark, dt: number, out: boolean) {
    const p = l.pose, e = (k: number) => 1 - Math.exp(-dt * k), t = ctx.time + l.seed, h = l.y - W.groundAt(l.x, l.z, l.y + 0.6), fly = l.mode === 'rise' || l.mode === 'sing' || l.mode === 'sink', down = l.mode === 'sink', turn = wrap(l.yaw - p.yaw); p.x = l.x; p.z = l.z; p.y = fly || Math.abs(l.y - p.y) > 1 ? l.y : p.y + (l.y - p.y) * e(20); p.yaw += cl(turn, -dt * 9, dt * 9)
    p.fly = cl(p.fly + (fly ? dt * 9 : -dt * 5), 0, 1); const drop = down && h < 3 && h > 1, beat = down ? drop ? 0.25 : h <= 1 ? 1 : 0.08 : 1, w = t * (l.mode === 'sing' ? 47 : 56), mid = down ? drop ? 0.35 : 0.62 : 0.16, amp = 0.78 * beat; p.flap += ((mid + amp * Math.sin(w)) - p.flap) * e(60); p.tip += ((-0.42 * amp * Math.cos(w) + (down ? 0.12 : 0)) - p.tip) * e(50)
    p.roll += ((fly ? cl(-turn / Math.max(dt, 1e-3) * 0.22, -0.4, 0.4) /* it leans into its rounds */ : 0) - p.roll) * e(4); p.pitch += ((l.mode === 'rise' ? 0.6 : l.mode === 'sing' ? 0.42 : down ? drop ? -0.35 : 0.12 : 0) - p.pitch) * e(5); p.tail += ((down ? 1 : fly ? 0.7 : 0.1) - p.tail) * e(6); p.sing += ((l.mode === 'rise' || l.mode === 'sing' ? 1 : 0) - p.sing) * e(6)
    const hark = l.mode === 'hark', sleep = l.mode === 'sleep', d = out ? far(l.x, l.z) : 99; p.peck += ((l.mode === 'feed' && l.peck > 0 && l.speed === 0 ? 0.82 + 0.18 * Math.sin(t * 19) : hark ? 0.12 : 0) - p.peck) * e(11); p.crest += ((hark ? 1 : fly ? 0.75 : d < 5 ? 0.8 : 0.2) - p.crest) * e(7); p.puff += ((sleep ? 1 : hark ? 0 : 0.3) - p.puff) * e(3)
    p.walk += ((l.speed > 0.05 && !fly ? 1 : 0) - p.walk) * e(12); p.step += dt * l.speed * 34; const see = Math.atan2(P.position.x - l.x, P.position.z - l.z), a = fly ? 0 : (hark || d < 6) && l.peck <= 0 ? cl(wrap(see - l.yaw), -1.3, 1.3) : 0.6 * Math.sign(Math.sin(t * 0.8)) * (Math.sin(t * 2.3) > 0.2 ? 1 : 0); p.look += (a - p.look) * e(fly ? 5 : 13) // heads go in small quick turns
    p.nod += ((sleep ? 0.3 : !fly && d < 3 ? -0.25 : 0) - p.nod) * e(6); p.tilt += ((!fly && d < 4 && Math.sin(t * 0.9) > 0.3 ? 0.32 : 0) - p.tilt) * e(9); const bl = (t * 0.31) % 1, keep = p.shut + ((sleep ? 1 : 0) - p.shut) * e(5); p.shut = Math.max(keep, bl < 0.05 ? 0.8 * Math.sin(bl / 0.05 * Math.PI) : 0)
    const c = ctx.cam.camera.position; body.put(p, Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) * Math.tan(ctx.cam.camera.fov * Math.PI / 360) / 0.45); p.shut = keep
  }
  function update(dt: number) {
    if (dt <= 0) return; const out = ctx.space.id === 'world'; body.group.visible = out && far(o.x, o.z) < o.r + 90; const v = P.position.distanceTo(last) / dt; last.copy(P.position); if (!body.group.visible) return; const jump = v > 40; dt = Math.min(dt, 0.1); if (!jump) pace += (v - pace) * (1 - Math.exp(-dt * 8)); still = pace < 0.15 ? still + dt : 0
    const hour = ctx.clock.hour, night = hour < 5 || hour > 20.5; if (!night && !larks.some(l => l.mode === 'rise' || l.mode === 'sing')) { if ((quiet -= dt) < 0) { quiet = 7 + R() * 8; send() } }
    body.begin(); for (const l of larks) { if (!jump) think(l, dt, out, night); pose(l, dt, out) } body.end()
  }
  W.scene.add(body.group); return { larks, group: body.group, solid, send, update, dispose() { body.dispose() } }
}
export type Larks = ReturnType<typeof createLarks>
