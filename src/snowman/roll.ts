/**
 * Rolling. A pawful of snow, pushed along by walking, takes up what it goes over: it grows where it touches, so it comes out as uneven as it was rolled, and leaves a lane behind it.
 * The heavier, the slower and the more of a business to turn. Beside another ball it can go on top; there it may be shoved about until it is pressed down.
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { bar } from '../play/bar.ts'
import { quiet } from '../core/interact.ts'
import { onIce } from '../world/ice.ts'
import { landAt } from '../world/lands.ts'
import { canGo } from '../world/layout.ts'
import { press } from '../world/prints.ts'
import { spray, track } from '../world/snowplay.ts'
import { drawnHeight } from '../world/wide/ground.ts'
import { runAt } from '../world/wide/plan.ts'
import { soil, soilAt } from '../world/wide/soil.ts'
import { Rolling } from './ball.ts'
import { type Ball, gain, type Man } from './shape.ts'
import { drop, isMan, lively, MOST, newMan, rebuild, snow, unlive } from './men.ts'

export const LIFT = 0.44, SMALL = 0.13
const W8 = landAt(0, 0), S = soil(), V = () => new THREE.Vector3(), cl = THREE.MathUtils.clamp, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), UP = new THREE.Vector3(0, 1, 0)
/** What is snow to the eye: steep places too, and the roads up here, which are only trodden. */
export const snowAt = (x: number, z: number) => { soilAt(x, z, S); return S.snow + (landAt(x, z, W8).whitecap > 0.62 ? S.rock * (S.slope < 0.55 ? 1 : 0) + S.earth * 0.4 : 0) }
/** Why a ball cannot go there, or nothing. */
function bars(ctx: Ctx, x: number, z: number, r: number, y: number): string | null {
  if (!canGo(x, z)) return 'edge'; if (onIce(x, z)) return 'ice'; if (runAt(x, z) > -0.4) return 'run'; if (snowAt(x, z) < 0.3) return 'bare'
  for (const c of ctx.spaces.world.colliders) { if ((c.y1 ?? 99) < y - r * 0.4 || (c.y0 ?? -99) > y + r) continue; const dx = x - c.x, dz = z - c.z; if (c.kind === 'circle') { if (dx * dx + dz * dz < (r * 0.93 + c.r) ** 2) return 'solid' } else { const s = Math.sin(c.yaw ?? 0), q = Math.cos(c.yaw ?? 0), u = Math.max(0, Math.abs(dx * q - dz * s) - c.hx), v = Math.max(0, Math.abs(dx * s + dz * q) - c.hz); if (u * u + v * v < (r * 0.93) ** 2) return 'solid' } }
  return null
}
const SAY: Record<string, string> = { ice: 'Not onto the ice. It would never stop, and somebody would have to go after it.', run: 'That is a run. Whoever stands there gets skied through, snow person or not.', bare: 'Here the snow gives out, and the ball picks up nothing but opinions.' }
export const once = (ctx: Ctx, id: string, text: string, title?: string) => { if (snow.told.includes(id)) return; snow.told.push(id); ctx.ui.toast(text, title ? { title } : undefined) }

interface R { b: Rolling; dir: number; v: number; stage: 'roll' | 'lift' | 'loose'; t: number; far: number; lane: THREE.Vector3; hero: THREE.Vector3; from: THREE.Vector3; on: Man | null; ox: number; oz: number; idle: number; gap: number; hop: number; stuck: string }
let ctx: Ctx, r: R | null = null, near: Man | null = null; const hands: [THREE.Vector3, THREE.Vector3] = [V(), V()], tmp = V(), tq = new THREE.Quaternion()
export const rolling = { get on() { return r }, get near() { return near } }
export const bindRoll = (c: Ctx) => { ctx = c }
const fine = () => ctx.quality === 'low' ? 14 : ctx.quality === 'medium' ? 20 : 26
const size = () => ctx.player.look.size
/** What dressing asks for when one wants to give the ball a face straight away. */
export let dressIt: (m: Man) => void = () => {}; export const onDress = (f: typeof dressIt) => { dressIt = f }

/** A pawful from in front of the feet, or a ball that lies there. */
export function take(m?: Man) {
  if (r || ctx.player.carried) return; const P = ctx.player.position, yaw = m ? Math.atan2(m.x - P.x, m.z - P.z) : ctx.player.yaw; let b: Rolling
  if (m) { const o = m.balls[0]; b = new Rolling(o, fine()); b.pos.set(m.x + o.x, m.y + o.y, m.z + o.z); drop(m) } else { b = new Rolling({ r: 0.085, s: +(Math.random() * 40).toFixed(2) }, fine()); const x = P.x + Math.sin(yaw) * 0.42, z = P.z + Math.cos(yaw) * 0.42; b.pos.set(x, drawnHeight(x, z) + 0.08, z); press('body', x, z, yaw, 0.3, 0.7); ctx.audio.play('sand-scoop', { at: P, pitch: 1.3 }) }
  ctx.spaces.world.scene.add(b.g); r = { b, dir: yaw, v: 0, stage: 'roll', t: 0, far: 0, lane: b.pos.clone(), hero: P.clone(), from: V(), on: null, ox: 0, oz: 0, idle: 0, gap: Math.hypot(b.pos.x - P.x, b.pos.z - P.z), hop: 0, stuck: '' }
  // the lens stays where the player has it: nothing here asks for it
  ctx.player.carry({ get speed() { return r ? pace : 0 }, get tilt() { return r ? lean : 0 }, get hands() { return r && r.stage === 'roll' || r && r.stage === 'lift' && r.t < 0.75 ? hands : null }, at, off() { if (r) set() } })
}
let pace = 0, lean = 0, loft = 0
/** Puts it down where it is. */
function set(): Man { const q = r!, p = q.b.pos, y = drawnHeight(p.x, p.z), o = q.b.ball(0, p.y - y, 0); q.b.free(); r = null; const m = newMan(p.x, p.z, [o]); lively(m); return m }
function let_go() { const m = set(); ctx.player.carry(null); ctx.audio.play('snow-land', { at: ctx.player.position, volume: 0.5, pitch: 1.2 }); ctx.save.write(); return m }

const topOf = (m: Man) => m.balls[m.balls.length - 1]
/** Where a ball lies on the topmost one, shoved off its middle by ox, oz. */
function seat(q: R, out: THREE.Vector3) { const m = q.on!, a = topOf(m), D = (a.r + q.b.r) * 0.87, h = Math.sqrt(Math.max(0.01, D * D - q.ox * q.ox - q.oz * q.oz)); return out.set(m.x + a.x + q.ox, m.y + a.y + h, m.z + a.z + q.oz) }
function lift() {
  let q = r!, m = near!; const base = topOf(m)
  if (q.b.r > LIFT) { // the one that is pushed is the foot; what lies there goes on top of it, if anything does
    if (m.balls.length > 1 || m.ops.length || base.r > LIFT) { ctx.ui.toast('Too heavy to lift, both of them. That happens to foundations. A smaller one goes up.'); return }
    const foot = set(), o = m.balls[0], b = new Rolling(o, fine()); b.pos.set(m.x + o.x, m.y + o.y, m.z + o.z); drop(m); ctx.spaces.world.scene.add(b.g); r = q = { ...q, b }; m = foot
  }
  q.on = m; q.stage = 'lift'; q.t = 0; q.from.copy(q.b.pos); const p = ctx.player.position, dx = p.x - m.x, dz = p.z - m.z, l = Math.hypot(dx, dz) || 1; q.hero.set(m.x + dx / l * (m.balls[0].r + 0.34 * size()), 0, m.z + dz / l * (m.balls[0].r + 0.34 * size())); q.ox = dx / l * base.r * 0.05; q.oz = dz / l * base.r * 0.05; q.idle = 0
  ctx.audio.play('snow-land', { at: p, pitch: 1.4, volume: 0.4 })
}
/** Pressed down: from now on they are one. */
function fix() {
  const q = r!, m = q.on!, y = q.b.pos.y - m.y, o: Ball = q.b.ball(q.b.pos.x - m.x, y, q.b.pos.z - m.z); q.b.free(); r = null; m.balls.push(o); m.day = ctx.clock.day + ctx.clock.hour / 24; rebuild(lively(m)); const P = ctx.player.position; ctx.player.carry(null); ctx.audio.play('sand-pat', { at: P, pitch: 0.7 }); ctx.audio.play('snow-land', { at: P, pitch: 1.1, volume: 0.6 }); for (let i = 0; i < 6; i++) spray(m.x + o.x, m.y + y - o.r * 0.8, m.z + o.z, Math.sin(i * 1.05) * 0.7, Math.cos(i * 1.05) * 0.7, 0.3); snow.made++; ctx.save.write()
}

function at(dt: number, p: THREE.Vector3): number {
  const q = r!, I = ctx.input, C = ctx.cam.yaw, mx = I.locked || ctx.ui.openPanel ? 0 : I.move.x, my = I.locked || ctx.ui.openPanel ? 0 : I.move.y, c = Math.cos(C), s = Math.sin(C), X = mx * c - my * s, Z = -mx * s - my * c, push = Math.min(1, Math.hypot(X, Z)), b = q.b, B = b.pos, k = size(); q.t += dt
  if (q.stage !== 'roll') { // up it goes: from the snow to the chest, a hop, and there it lies
    const m = q.on!, up = q.stage === 'lift' ? cl(q.t / 0.95, 0, 1) : 1, e = up * up * (3 - 2 * up), goal = seat(q, tmp), high = Math.max(0, goal.y - m.y - 0.95 * k); if (q.stage === 'loose') { q.idle += dt; if (push > 0.1) { q.idle = 0; const lim = topOf(m).r * 0.5; q.ox += X * dt * 0.28; q.oz += Z * dt * 0.28; const l = Math.hypot(q.ox, q.oz); if (l > lim) { q.ox *= lim / l; q.oz *= lim / l } } B.lerp(seat(q, tmp), 1 - Math.exp(-dt * 14)) }
    else { B.lerpVectors(q.from, goal, e); B.y = q.from.y + (goal.y - q.from.y) * Math.min(1, e * 1.12) + Math.sin(Math.PI * up) * 0.10; const w = 1 - e; B.x += (p.x - m.x) * 0.25 * Math.sin(Math.PI * up) * w; B.z += (p.z - m.z) * 0.25 * Math.sin(Math.PI * up) * w; if (up >= 1) { q.stage = 'loose'; q.t = 0; ctx.audio.play('sand-pat', { at: p, pitch: 0.95, volume: 0.6 }) } }
    p.x += (q.hero.x - p.x) * (1 - Math.exp(-dt * 7)); p.z += (q.hero.z - p.z) * (1 - Math.exp(-dt * 7)); const hop = q.stage === 'lift' ? Math.sin(Math.PI * cl((up - 0.35) / 0.65, 0, 1)) : 0; q.hop = hop * Math.min(0.55, high * 0.8 + 0.05); p.y = drawnHeight(p.x, p.z) + 0.03 + q.hop; const yaw = Math.atan2(m.x - p.x, m.z - p.z); pace = 0; lean = -0.08; grip(yaw); if (q.idle > 4) queueMicrotask(() => { if (r === q) fix() }); return yaw
  }
  // walking: the ball goes where one leans, but it takes its time about turning
  const want = push > 0.08 ? Math.atan2(X, Z) : q.dir, d = wrap(want - q.dir), heavy = cl((b.r - 0.1) / 0.45, 0, 1), rate = 3.4 - 2.0 * heavy; q.dir = wrap(q.dir + cl(d, -rate * dt, rate * dt) * (push > 0.08 ? 1 : 0)); const go = push * Math.max(0, Math.cos(d)), dx = Math.sin(q.dir), dz = Math.cos(q.dir), grade = (drawnHeight(B.x + dx * 0.6, B.z + dz * 0.6) - drawnHeight(B.x, B.z)) / 0.6
  const top = (2.5 - 1.35 * heavy) * go * cl(1 - grade * (1.1 + heavy), 0.25, 1.25); q.v += (top - q.v) * (1 - Math.exp(-dt * (4.5 - 2 * heavy))); let step = q.v * dt; const nx = B.x + dx * step, nz = B.z + dz * step
  if (step > 1e-5) { const why = bars(ctx, nx + dx * b.r * 0.12, nz + dz * b.r * 0.12, b.r, drawnHeight(nx, nz) + b.r); if (why && !(why === 'solid' && bars(ctx, B.x, B.z, b.r * 0.96, B.y) === 'solid' && !worse(dx, dz))) { step = 0; q.v = 0; if (SAY[why] && q.stuck !== why) { q.stuck = why; ctx.ui.toast(SAY[why]) } } else if (!why) q.stuck = '' }
  if (step > 1e-5) {
    B.x += dx * step; B.z += dz * step; tq.setFromAxisAngle(tmp.set(dz, 0, -dx), step / (b.r * 0.98)); b.q.premultiply(tq).normalize(); q.far += step; const deep = cl(S.snow, 0, 1); b.r = gain(b.w, b.r, step, b.down(), deep); b.shape()
    if (Math.hypot(B.x - q.lane.x, B.z - q.lane.z) > 0.28) { if (q.far > 0.5) { track('ball', B.x, B.z, q.lane.x, q.lane.z, Math.min(0.62, 2 * Math.sqrt(2 * b.r * 0.045))); const a = Math.floor(q.far / 0.28) % 2 ? 1 : -1; spray(B.x + dz * a * b.r * 0.4, B.y - b.r * 0.9, B.z - dx * a * b.r * 0.4, dx * 0.5 + dz * a * 0.6, dz * 0.5 - dx * a * 0.6, 0.12); ctx.audio.play('step-snow', { at: B, pitch: 0.95 - 0.35 * heavy, volume: 0.5 + 0.3 * heavy }) } q.lane.copy(B) }
  }
  const y = drawnHeight(B.x, B.z) + b.out(tmp.set(0, -1, 0)) - 0.03 - 0.11 * Math.max(0, b.r - 0.1); B.y += (y - B.y) * (1 - Math.exp(-dt * 14))
  const gap = b.r * (b.r < 0.2 ? 1 : 0.97) + 0.27 * k; q.gap += (gap - q.gap) * (1 - Math.exp(-dt * 6)); const gx = B.x - dx * q.gap, gz = B.z - dz * q.gap, n = 1 - Math.exp(-dt * 16), ox = p.x, oz = p.z; p.x += (gx - p.x) * n; p.z += (gz - p.z) * n; p.y = drawnHeight(p.x, p.z) + 0.02
  pace = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-3); lean += (-(0.10 + 0.24 * heavy * Math.min(1, q.v + 0.3) + 0.55 * Math.max(0, 1 - b.r / 0.24)) - lean) * (1 - Math.exp(-dt * 6)); grip(q.dir); return q.dir
}
/** True when going that way leads further into what is touched already. */
function worse(dx: number, dz: number) { const B = r!.b.pos; for (const c of ctx.spaces.world.colliders) { const a = Math.hypot(B.x - c.x, B.z - c.z); if (a < 3 && Math.hypot(B.x + dx * 0.05 - c.x, B.z + dz * 0.05 - c.z) < a - 0.01) return true } return false }
/** Both paws flat on it, a little apart, at the height of the chest. */
function grip(yaw: number) { const { b } = r!, k = size(), y = cl(ctx.player.position.y + 0.42 * k - b.pos.y, -b.r * 0.2, b.r * 0.75) / b.r; for (const i of [0, 1]) { const a = yaw + Math.PI + (i ? 1 : -1) * Math.min(0.75, 0.13 * k / b.r), h = Math.sqrt(1 - y * y); tmp.set(Math.sin(a) * h, y, Math.cos(a) * h); const R = b.out(tmp) + 0.012; hands[i].copy(b.pos).addScaledVector(tmp, R) } }

// ------------------------------------------------------------------ thrown, gently
let struck: (at: THREE.Vector3) => boolean = () => false; let aimed: (from: THREE.Vector3, dir: number) => THREE.Vector3 | null = () => null; export const hitBy = (f: typeof struck, a: typeof aimed) => { struck = f; aimed = a }
interface Shot { b: Rolling; v: THREE.Vector3; t: number }
const shots: Shot[] = []; export const landed: { at: THREE.Vector3; t: number }[] = []
function toss() { const q = r!, b = q.b, P = ctx.player.position, y = ctx.cam.yaw + Math.PI, dir = Math.abs(wrap(y - q.dir)) < 1.6 ? y : q.dir; r = null; ctx.player.carry(null); ctx.player.yaw = dir; void ctx.player.act('place'); b.pos.set(P.x + Math.sin(dir) * 0.3, P.y + 0.75 * size(), P.z + Math.cos(dir) * 0.3); const to = aimed(b.pos, dir), v = V().set(Math.sin(dir) * 6.5, 2.4, Math.cos(dir) * 6.5); if (to) { const l = Math.hypot(to.x - b.pos.x, to.z - b.pos.z), t = Math.max(0.12, l / 6.5); v.set((to.x - b.pos.x) / t, (to.y - b.pos.y) / t + 4.5 * t, (to.z - b.pos.z) / t) } shots.push({ b, v, t: 0 }); ctx.audio.play('snow-spray', { at: P, pitch: 1.6, volume: 0.35 }) }
function fly(dt: number) { for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i], b = s.b.pos; s.t += dt; s.v.y -= 9 * dt; b.addScaledVector(s.v, dt); s.b.q.premultiply(tq.setFromAxisAngle(tmp.set(s.v.z, 0, -s.v.x).normalize(), dt * 7)); let hit = b.y < drawnHeight(b.x, b.z) + 0.05 || struck(b); if (!hit && s.t > 0.06) for (const c of ctx.spaces.world.colliders) if (c.kind === 'circle' && Math.hypot(b.x - c.x, b.z - c.z) < c.r + 0.07 && b.y > (c.y0 ?? -99) && b.y < (c.y1 ?? 99)) { hit = true; break }
  if (hit || s.t > 4) { for (let j = 0; j < 9; j++) spray(b.x, b.y, b.z, Math.sin(j * 0.7) * 1.1 - s.v.x * 0.06, Math.cos(j * 0.7) * 1.1 - s.v.z * 0.06, 0.4); press('body', b.x, b.z, j0++, 0.22, 0.6); ctx.audio.play('snow-land', { at: b, pitch: 1.7, volume: 0.5 }); landed.push({ at: b.clone(), t: ctx.time }); if (landed.length > 4) landed.shift(); s.b.free(); shots.splice(i, 1) } } }
let j0 = 0
const none = () => true
export function rollTick(dt: number) {
  if (r && !quiet.hides) quiet.hides = none; else if (!r && quiet.hides === none) quiet.hides = null // both paws are on the snow
  if (shots.length) fly(dt); if (!r) { if (loft) { loft = 0; bar(ctx, null) } near = null; return } loft = 1; const q = r, B = q.b.pos
  if (q.stage === 'loose') { bar(ctx, [{ a: 'interact', label: 'Press it down' }], 'shove it about'); if (q.t > 0.15 && ctx.input.pressed('interact')) fix(); return } if (q.stage === 'lift') { bar(ctx, null); return }
  near = snow.list.filter(m => m.balls.length && m.balls.length < 6 && Math.hypot(m.x - B.x, m.z - B.z) < m.balls[0].r + q.b.r + 0.34).sort((a, b) => Math.hypot(a.x - B.x, a.z - B.z) - Math.hypot(b.x - B.x, b.z - B.z))[0] ?? null; if (near && topOf(near).y + topOf(near).r > 2.3) near = null
  const face = q.b.r > 0.2 && !near, toss_ = q.b.r < SMALL
  const close = !near && snow.list.some(m => m.balls.length < 6 && Math.hypot(m.x - B.x, m.z - B.z) < m.balls[0].r + q.b.r + 4)
  bar(ctx, [{ a: 'interact', label: near ? 'Lift it on' : 'Leave it here' }, ...(toss_ ? [{ a: 'secondary' as const, label: 'Throw it' }] : face ? [{ a: 'secondary' as const, label: 'Give it a face' }] : [])], close ? 'roll it right up against them' : 'roll it')
  if (q.t < 0.2) return; if (ctx.input.pressed('interact')) { if (near) lift(); else { if (full()) { ctx.ui.toast('Twelve of them stand up here already. It is getting to be a town. Take one down first, or push this one up to another.'); return } if (q.b.r < 0.11) { q.b.free(); r = null; ctx.player.carry(null) } else let_go() } }
  else if (ctx.input.pressed('secondary')) { if (toss_) toss(); else if (face && !full()) dressIt(let_go()) }
}
const full = () => snow.list.filter(isMan).length >= MOST
/** For tests, and for when the world goes away under it. */
export function stop() { if (r) { const c = r; r = null; c.b.free(); ctx.player.carry(null) } }
export { unlive }
