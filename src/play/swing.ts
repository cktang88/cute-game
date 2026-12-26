/**
 * The swing on the Old Mother: twelve metres of rope, so it is slow and wide. Legs out going forward, tucked going back.
 * Holding the key swings; pressing it afresh as the swing comes through its lowest point does more. Letting go at the front means flying.
 */
import * as THREE from 'three'
import type { Carry, Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { settings } from '../core/settings.ts'
import { quiet } from '../core/interact.ts'
import type { Player } from '../critters/player.ts'
import { swing as part, SWING } from '../explore/places/tree.ts'
import { bodies, release, send, type Body } from '../shop/folk.ts'
import { bar } from './bar.ts'

const L = SWING.len, W2 = 10.4 / L, MAX = 0.8, sm = THREE.MathUtils.smoothstep, cl = THREE.MathUtils.clamp, s0 = Math.sin(SWING.yaw), c0 = Math.cos(SWING.yaw)
const S = { a: 0, v: 0, amp: 0, on: false, high: 0, best: 0, passes: 0, t: 9 }, pivot = new THREE.Vector3(), board = new THREE.Vector3(), foot = new THREE.Vector3(), hl = new THREE.Vector3(), hr = new THREE.Vector3(), v = new THREE.Vector3()
let guest: { b: Body; t: number; on: boolean } | null = null, next = 60, zeal = 0, cam0 = [4.6, 0.26], lastV = 0, said = false
export const swingTest = { S, board, pivot, get guest() { return guest }, call: () => { next = 0 } }
/** A point `up` metres above the board along the ropes, `side` metres to the left of the middle. */
const on = (o: THREE.Vector3, up: number, side = 0, fwd = 0) => { const r = L - up, h = Math.sin(S.a) * r + Math.cos(S.a) * fwd; return o.set(pivot.x + s0 * h + c0 * side, pivot.y - Math.cos(S.a) * r + Math.sin(S.a) * fwd, pivot.z + c0 * h - s0 * side) }
function pose(c: Pick<Carry, 'lie' | 'asleep' | 'hands' | 'kick' | 'tilt'>, p: THREE.Vector3) { on(p, 0.06, 0, 0.02); c.hands = [on(hl, 0.72, 0.35), on(hr, 0.72, -0.35)]; const go = cl(S.v / 2.2 / Math.max(0.15, S.amp), -1, 1) * sm(S.amp, 0.04, 0.2); c.kick = go; c.tilt = S.a + go * 0.22 }
function off(ctx: Ctx) {
  const P = ctx.player, sp = S.v * L, fast = S.amp > 0.35, x = Math.cos(S.a) * sp, y = Math.sin(S.a) * sp
  if (fast) { on(P.position, 0.35, 0, 0.35); P.carry(null, v.set(s0 * (x + 1.4), Math.max(0, y) + 3.2, c0 * (x + 1.4))); ctx.audio.play('jump', { at: P.position }) }
  else { const k = 0.75, X = board.x + s0 * k, Z = board.z + c0 * k; P.position.set(X, ctx.spaces.world.groundAt(X, Z, board.y), Z); P.carry(null) }
}
function sit(ctx: Ctx) {
  if (guest) { const g = guest; guest = null; release(ctx, g.b); ctx.ui.toast(`"It is your turn," says ${g.b.v.name}, and holds the ropes for you.`, { kind: 'info' }) }
  cam0 = [ctx.cam.distance, ctx.cam.pitch]; if (!settings.calmCamera && !settings.reducedMotion) { ctx.cam.distance = 6.4; ctx.cam.pitch = 0.12; ctx.cam.yaw = SWING.yaw - Math.PI + 0.42 } quiet.hides = () => true; S.on = true; S.t = 0; S.passes = 0; S.high = 0; if (S.amp < 0.06) S.v += 0.1
  // steady camera: the lens stands still behind and to the left, and you swing through the picture
  let wide = 0; const eye0 = pivot.y - L
  const c: Carry = { sit: true, air: true, eye: { at: new THREE.Vector3(pivot.x - s0 * 0.3, pivot.y - L + 0.9, pivot.z - c0 * 0.3), dist: 5.4, pitch: 0.05, yaw: SWING.yaw + Math.PI - 1.3 }, off() { S.on = false; S.t = 0; if (S.high > 0.45 && S.high > S.best + 0.04) { S.best = S.high; ctx.ui.toast(`${(L * (1 - Math.cos(S.high))).toFixed(0)} metres above where you sat down. The tree has not had you higher.`, { kind: 'good' }) } bar(ctx, null); quiet.hides = null; ctx.cam.distance = cam0[0]; ctx.cam.pitch = cam0[1] }, at(dt, p) {
    move(ctx, dt); { const w = sm(S.amp + 0.05, 0.1, MAX); wide += cl((w - wide) * 0.6, -0.12, 0.12) * dt; c.eye!.dist = 5.4 + (5.6 * Math.max(1, Math.min(1.7, 1.5 * innerHeight / innerWidth))) * wide; c.eye!.at.set(pivot.x + s0 * (-1.7 * wide - 0.3), eye0 + 0.9 + 0.9 * wide, pivot.z + c0 * (-1.7 * wide - 0.3)) }
    const I = ctx.input, free = !I.locked && !ctx.ui.openPanel; pose(c, p); if (free && S.t > 0.3 && I.pressed('interact')) { off(ctx); return SWING.yaw }
    bar(ctx, [{ a: 'jump', label: 'Swing', hold: true }, { a: 'interact', label: S.amp > 0.35 ? 'Let go, and fly' : 'Get down' }]); return SWING.yaw
  } }
  ctx.player.carry(c)
}
export function swing(ctx: Ctx) {
  const m = part.is; if (!m) return; m.updateWorldMatrix(true, false); pivot.setFromMatrixPosition(m.matrixWorld); on(board, 0)
  ctx.interactables.add({ space: 'world', position: new THREE.Vector3(pivot.x, pivot.y - L, pivot.z), /* where it hangs at rest: the words do not come and go with the board */ radius: 2.6, priority: 2, prompt: () => S.on || S.t < 0.6 ? null : guest?.on ? 'Ask for a turn' : 'Sit on the swing', interact: () => sit(ctx) })
  const go = (c: Ctx, d: number) => c.player.teleport(pivot.x - s0 * d + c0 * 0.6, pivot.z - c0 * d - s0 * 0.6, SWING.yaw)
  dev({ group: 'Activities', label: 'The swing', find: 'swing old mother tree rope', state: () => `${Math.round(S.amp * 57.3)}°`, actions: { Go: c => go(c, 1.5), 'Up high': c => { go(c, 1); if (!S.on) sit(c); S.v = Math.sqrt(W2) * 0.7 }, 'A neighbour': () => { next = 0 } } })
}
/** Now and then somebody else is on it. */
function visit(ctx: Ctx, dt: number, d: number) {
  if (!guest) {
    if ((next -= dt) > 0 || S.on || d > 120 || d < 6 || ctx.clock.hour < 9 || ctx.clock.hour > 19.5 || ctx.space.id !== 'world') return; next = 200
    const b = bodies.filter(b => !b.busy && !b.inside && b.stop?.do !== 'work').sort((p, q) => Math.hypot(p.pos.x - board.x, p.pos.z - board.z) - Math.hypot(q.pos.x - board.x, q.pos.z - board.z))[0]; if (!b) return
    b.busy = 'cafe'; b.look = null; send(b, { x: pivot.x - s0 * 0.3, z: pivot.z - c0 * 0.3, yaw: SWING.yaw, seat: 0.84 })
    // they set out long ago: start them where the path is out of your sight
    { const P = ctx.player.position; let i = b.path.length - 1, len = 0; const X = (k: number) => b.path[k][0], Z = (k: number) => b.path[k][1]; for (; i > 0 && len < 45; i--) len += Math.hypot(X(i) - X(i - 1), Z(i) - Z(i - 1)); if (i > 0 && Math.hypot(b.pos.x - P.x, b.pos.z - P.z) > 45 && Math.hypot(X(i) - P.x, Z(i) - P.z) > 28) { b.pos.x = X(i); b.pos.z = Z(i); b.path.splice(0, i) } }
    guest = { b, t: 0, on: false }; return
  }
  const g = guest, b = g.b; g.t += dt; if (b.busy !== 'cafe') { guest = null; return } if (!g.on) { if (b.there) { g.on = true; g.t = 0 } else if (g.t > 150) { guest = null; release(ctx, b) } return }
  if (b.rig) { const r = b.rig as unknown as Player['rig'], h = (r.hold ??= {}) as Carry; pose(h, foot); r.root.position.copy(foot); r.root.rotation.order = 'YXZ'; r.root.rotation.set(-(h.tilt ?? 0), SWING.yaw, 0) }
  if (g.t > 75) { if (S.amp < 0.12) { if (b.rig) { (b.rig as unknown as Player['rig']).hold = null; b.rig.root.rotation.x = 0 } guest = null; next = 300; release(ctx, b) } }
}
/** The pendulum itself. With somebody on it, it moves together with them, in the player's turn. */
function move(ctx: Ctx, dt: number) {
  const m = part.is!, w = ctx.uniforms.uWind.value, T = ctx.time, I = ctx.input, dir = Math.sign(S.v) || 1; let push = 0; S.t += dt
  if (S.on) { const free = !I.locked && !ctx.ui.openPanel; if (free && I.pressed('jump') && Math.abs(S.a) < Math.max(0.1, S.amp * 0.55)) zeal = 1; zeal = Math.max(0, zeal - dt * 0.8); if (free && I.down('jump')) push = 0.05 + zeal * 0.045; if (free && I.move.y < -0.3) push = -0.05 } else if (guest?.on) push = guest.t < 62 && S.amp < 0.3 ? 0.035 : guest.t > 62 ? -0.04 : 0
  // the last degrees come slower and slower
  const room = push > 0 ? 1 - sm(S.amp, MAX - 0.2, MAX) : 1; for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) { const h = Math.min(left, 1 / 120); S.v += (-W2 * Math.sin(S.a) + dir * push * W2 * room * (0.35 + 0.65 * sm(Math.abs(S.v), 0, 0.12)) - S.v * (S.on ? 0.012 : 0.05) + W2 * 0.02 * Math.sin(T * 0.83) * Math.min(1.5, w.length() * 0.4 + 0.3)) * h; S.a += S.v * h }
  S.amp = Math.acos(cl(Math.cos(S.a) - S.v * S.v / (2 * W2), -1, 1)); m.rotation.x = -S.a; on(board, 0)
}
export function swingTick(ctx: Ctx, dt: number) {
  const m = part.is; if (!m) return; const P = ctx.player.position, d = Math.hypot(P.x - pivot.x, P.z - pivot.z); if (d > 260 && !S.on) return; visit(ctx, dt, d)
  if (!S.on) move(ctx, dt)
  if (S.v * lastV < 0 && S.amp > 0.1) { if (S.on || d < 25) { ctx.audio.play('glide', { at: board, volume: 0.15 + S.amp * 0.4, pitch: 0.7 }); ctx.audio.play('rope', { at: board, volume: 0.3 + S.amp * 0.6, pitch: S.a > 0 ? 1 : 0.92 }) } if (S.on) { S.passes++; if (S.a > S.high) S.high = S.a; if (S.high > 0.7 && !said) { said = true; ctx.ui.toast('From up here you can see the whole lake, and somebody\'s washing.', { kind: 'info' }) } } } lastV = S.v
}
