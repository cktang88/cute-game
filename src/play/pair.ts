/** Skating hand in hand. By day one neighbour is out on the small tarn, going round and round without needing to arrive.
 *  With skates on one takes their paw; they lean when you lean and say a thing now and then, between long silences.
 *  Letting go after a while is the end of it: the two lines on the ice, seen from above. They also know a figure when they see one. */
import * as THREE from 'three'
import type { Ctx, Sport } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { bubble } from '../shop/bubble.ts'
import { type Body, body, release } from '../shop/folk.ts'
import { onIce, skate } from '../world/ice.ts'
import { TARN } from '../world/wide/plan.ts'
import { canGo } from '../world/layout.ts'
import { wideReady } from '../world/wide/ground.ts'
import { begin, riders, S } from './snow.ts'
import { glance } from './still.ts'

interface Who { id: string; paint: [string, string]; name: string; ask: string; say: [string, string, string]; end: string; knows: Record<string, string> }
const WHO: Who[] = [
  { id: 'barnaby', name: 'Barnaby', paint: ['#5f7fae', '#efe6d2'], ask: 'You lead. I\'ll, um. I\'ll come along.', say: ['I count. One, two. Three is where I fall, so I stop at two.', 'I don\'t look at my feet any more. I look at yours.', 'It\'s quiet. Not the bad kind.'], end: 'That was, um. Again some time? Not because you have to.',
    knows: { circle: 'It meets itself. Mine always, um, miss.', eight: 'An eight! Or two noughts, being brave together.', heart: 'Is that a heart? I\'m, um. I\'m not asking who for.', flower: 'That\'s a daisy. I\'d know it anywhere.', snail: 'It\'s a snail. He looks as if he\'s nearly home.' } },
  { id: 'wick', name: 'Wick', paint: ['#d9a13c', '#3f4347'], ask: 'Oh. Yes. Sorry, it\'s a cold paw, it was on the ladder.', say: ['You see people doing this from up a lamp. I always thought, no, sorry, watch the crack.', 'Nothing\'s broken. I keep checking, and nothing\'s broken.', 'If it were dark I\'d, I could light something. For this. No, it\'s good like it is.'], end: 'I\'m going to think about that on the ladder. With both paws on. Thank you. Sorry. Thank you.',
    knows: { circle: 'That\'s, it\'s round. It\'s properly round. You could hang a lamp in that.', eight: 'Is that the time? No, sorry, it\'s an eight. It\'s a good eight.', heart: 'Oh, it\'s a, I didn\'t see it. No. I did see it.', flower: 'It\'s a flower! And nobody has to remember to water it.', snail: 'That\'s a snail. I know how he feels, with the stairs.' } },
  { id: 'dorrit', name: 'Dorrit', paint: ['#c8402f', '#f2ead8'], ask: 'I\'ve got two minutes.', say: ['Faster is allowed, you know. I carry letters.', 'Look at that. Nothing to deliver, and this quick about it.', 'Don\'t tell anybody that I know how to go slowly.'], end: 'That was more than two minutes. I\'ve decided it was two.',
    knows: { circle: 'Round trip. I do those for a living.', eight: 'An eight! That\'s the house nobody can ever find.', heart: 'That\'s a heart. No address on it, though.', flower: 'Flowers, in this weather. Somebody is being thanked.', snail: 'A snail. I *know* what people say about the post.' } },
  { id: 'tilly', name: 'Tilly', paint: ['#8b6fd0', '#f6efe0'], ask: 'You have a warm paw. Good.', say: ['I have knees. I had forgotten.', 'If I fall, I will sit there for a while. You need not do anything.', 'It is very quiet. I like it.'], end: 'That was good. I will bake something round.',
    knows: { circle: 'It is round, and it is shut. A pie is like that.', eight: 'That is a pretzel.', heart: 'That is a heart. I have a tin like that. I never used it.', flower: 'It is a flower. It will last longer than mine.', snail: 'That is a cinnamon bun.' } },
]
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), cl = THREE.MathUtils.clamp, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export const PAIR = { times: 0, with: [] as string[] }
type Held = { hold: { speed: number; sport?: Sport } | null }
const Q = { b: null as Body | null, w: null as Who | null, held: false, side: -1, k: 0, m: 0, said: 0, a: 0, day: -1, wait: 0, x: 0, z: 0, yaw: 0, v: 0, lx: 0, lz: 0, rest: 0 }
const at = V3(0, 0, 0), sport: Sport = { kind: 'skate', lean: 0, pace: 0, stride: 0, glide: 0 }
const head = (b: Body) => () => b.pos.clone().setY(b.pos.y + (b.rig?.height ?? 1) * 0.9 + 0.1), say = (ctx: Ctx, t: string) => { if (Q.b) bubble(ctx, Q.b.v.id, head(Q.b), t, 3.6) }

/** Somebody comes: only while nobody can see them do it. */
function come(ctx: Ctx) {
  const n = WHO.length; for (let i = 0; i < n; i++) { const w = WHO[(ctx.clock.day + i) % n], b = body(w.id); if (!b || b.busy || Math.hypot(b.pos.x - ctx.player.position.x, b.pos.z - ctx.player.position.z) < 60) continue
    Object.assign(Q, { b, w, held: false, k: 0, m: 0, said: 0, a: 1.2, day: ctx.clock.day, x: TARN.x + Math.cos(1.2) * 11, z: TARN.z + Math.sin(1.2) * 11, v: 2, rest: 0 }); Q.lx = Q.x; Q.lz = Q.z; Q.yaw = Math.atan2(-Math.sin(1.2), Math.cos(1.2)); sport.paint = w.paint; b.busy = 'cafe'; b.inside = false; b.path = []; b.there = true; b.look = null; put(ctx); return }
}
function go(ctx: Ctx) { const b = Q.b; Q.b = Q.w = null; Q.held = false; if (!b) return; const r = b.rig as unknown as Held | null; if (r?.hold?.sport === sport) r.hold = null; if (b.busy === 'cafe') release(ctx, b) }
function put(ctx: Ctx) { const b = Q.b!, y = ctx.spaces.world.groundAt(Q.x, Q.z, TARN.y + 1.5); b.path.length = 0; b.there = true; b.dest = { x: Q.x, z: Q.z, yaw: Q.yaw }; b.pos.set(Q.x, y, Q.z); b.yaw = Q.yaw; at.set(Q.x, y + 0.7, Q.z); const r = b.rig as unknown as Held | null; if (r) { if (r.hold?.sport !== sport) r.hold = { speed: 0, sport } } }
function take(ctx: Ctx) { const c = Math.cos(S.yaw), s = Math.sin(S.yaw), right = (Q.x - S.x) * -c + (Q.z - S.z) * s; Object.assign(Q, { held: true, side: right > 0 ? -1 : 1, k: 0, m: 0, said: 0, wait: 0.6 }); ctx.audio.play('place', { at, volume: 0.5 }); setTimeout(() => say(ctx, Q.w?.ask ?? ''), 500) }
function letGo(ctx: Ctx, quietly = false) {
  if (!Q.held) return; Q.held = false; Q.rest = 7; const far = Q.m > 120, w = Q.w!; if (quietly || !far) return
  PAIR.times++; if (!PAIR.with.includes(w.id)) PAIR.with.push(w.id); ctx.save.write(); void Q.b?.rig?.act('wave')
  // both of them, near enough to be somebody, and the lines they came by; then the last word
  setTimeout(() => { if (!S.on || Q.held || !Q.b) return; const x = (S.x + Q.x) / 2 * 0.8 + TARN.x * 0.2, z = (S.z + Q.z) / 2 * 0.8 + TARN.z * 0.2, a = Math.atan2(TARN.x - S.x, TARN.z - S.z), s = Math.sin(a), k = Math.cos(a); glance(ctx, { from: V3(x - s * 6.5, TARN.y + 8.2, z - k * 6.5), to: V3(x + s * 1.2, TARN.y, z + k * 1.2), fov: 52, secs: 7, kind: 'good', say: `Two lines on the ice, yours and ${w.name}'s. Wherever one of them turns, the other knew it.`, then: () => { if (Q.w === w) { Q.rest = 5; say(ctx, w.end) } } }) }, 900)
}
export function pair(ctx: Ctx) {
  if (!wideReady() || !canGo(TARN.x, TARN.z)) return
  ctx.interactables.add({ space: 'world', position: at, radius: 2.8, priority: 2, prompt: () => !Q.b || S.on || S.t < 0.6 || ctx.player.carried ? null : ctx.inventory.count('skates') ? onIce(ctx.player.position.x, ctx.player.position.z) ? `Skates on, to go with ${Q.w!.name}` : null : `Ask ${Q.w!.name} about skates`, interact: () => { if (ctx.inventory.count('skates')) begin(ctx, 'skates'); else say(ctx, 'By the hut there is a rack, and on the rack there are skates. Bring them, and we go together.') } })
  riders.add({ end(c) { letGo(c, true) }, hint: () => Q.held ? Q.m > 120 ? 'go on, or let go: both are right' : 'push off, lean. They lean with you' : null,
    near: () => Q.held ? { label: 'Let go', go: () => letGo(ctx) } : Q.b && S.kind === 'skates' && onIce(S.x, S.z) && Math.hypot(Q.x - S.x, Q.z - S.z) < 3.2 && S.speed < 6 ? { label: `Take ${Q.w!.name}'s paw`, go: () => take(ctx) } : null })
  ctx.save.slice('pair', { save: () => ({ ...PAIR }), load: (d: Partial<typeof PAIR>) => { Object.assign(PAIR, { times: 0, with: [] }, d) } })
  dev({ group: 'Activities', label: 'Hand in hand on the ice', find: 'skate neighbour paw together tarn', state: () => `${Q.w?.name ?? 'nobody'} on the ice, ${PAIR.times} times`, actions: { Go: c => { c.clock.hour = 13; if (!c.inventory.count('skates')) c.inventory.add('skates', 1); c.player.teleport(TARN.x + 4, TARN.z + 4, 0) } } })
}
/** They have seen it from where they are. */
export function seen(ctx: Ctx, is: string) { const w = Q.w; if (!w || !Q.b || Math.hypot(Q.x - S.x, Q.z - S.z) > 34) return; setTimeout(() => { if (Q.w === w) { Q.rest = Math.max(Q.rest, 4); say(ctx, w.knows[is]) } }, 1500) }
export function pairTick(ctx: Ctx, dt: number) {
  if (!wideReady()) return; const P = ctx.player.position, d = Math.hypot(P.x - TARN.x, P.z - TARN.z), h = ctx.clock.hour, open = ctx.space.id === 'world' && h > 9.5 && h < 18
  if (!Q.b) { if (open && d < 190 && (Q.wait -= dt) < 0) { Q.wait = 2; if (d > 45 || Q.day !== ctx.clock.day) come(ctx) } return }
  if (Q.b.busy !== 'cafe') { go(ctx); return } if (!Q.held && (d > 230 || !open && d > 60 || ctx.space.id !== 'world')) { go(ctx); return }
  if (Q.held) {
    Q.k = Math.min(1, Q.k + dt / 1.1); const o = Q.side * (0.42 + 0.26 * cl(Q.b.rig?.height ?? 0.9, 0.5, 1.1)) /* paw to paw, small or tall */, turn = S.turned, tx = S.x + Math.cos(S.yaw + turn) * o, tz = S.z - Math.sin(S.yaw + turn) * o, f = 1 - Math.exp(-dt * (3 + 22 * Q.k * Q.k))
    const px = Q.x, pz = Q.z; Q.x += (tx - Q.x) * f + S.vx * dt * (1 - f); Q.z += (tz - Q.z) * f + S.vz * dt * (1 - f); Q.yaw += wrap(S.yaw + turn - Q.yaw) * (1 - Math.exp(-dt * 9)); Q.v = Math.hypot(Q.x - px, Q.z - pz) / Math.max(dt, 1e-4); Q.m += S.speed * dt
    sport.lean = S.edge * cl(0.3 + S.speed * 0.09, 0, 1); sport.pace = cl(S.speed / 14, 0, 1); sport.stride = S.stroke >= 0 ? 1 : Math.max(0, (sport.stride ?? 0) - dt * 4); sport.glide = 0; sport.spin = cl(S.spin / 5, 0, 1) * 0.4
    const w = Q.w!; if (Q.said < 3 && Q.m > [26, 66, 108][Q.said]) say(ctx, w.say[Q.said++]); if (!onIce(S.x, S.z) || !onIce(Q.x, Q.z) && S.speed < 0.5) letGo(ctx, true)
  } else { // round and round, wide of whoever is there, and slower for somebody who has just let go
    Q.rest -= dt; const near = Math.hypot(P.x - Q.x, P.z - Q.z), wait = near < 4.5 && Q.rest < 0 || Q.rest > 3, want = wait ? 0 : 2.6; Q.v += (want - Q.v) * (1 - Math.exp(-dt * 1.4)); const a = Math.atan2(Q.z - TARN.z, Q.x - TARN.x), A = a + 0.35, R = 11 + 3.5 * Math.sin(a * 2 + ctx.clock.day), aim = Math.atan2(TARN.x + Math.cos(A) * R - Q.x, TARN.z + Math.sin(A) * R - Q.z), e = Q.v < 0.35 && near < 6 ? wrap(Math.atan2(P.x - Q.x, P.z - Q.z) - Q.yaw) : wrap(aim - Q.yaw)
    const w = cl(e * 1.6, -1, 1) * dt * (Q.v < 0.35 ? 1.6 : 1); Q.yaw += w; Q.x += Math.sin(Q.yaw) * Q.v * dt; Q.z += Math.cos(Q.yaw) * Q.v * dt; Q.a += dt; sport.lean = cl((w / Math.max(dt, 1e-4)) * Q.v * 0.22, -1, 1); sport.pace = Q.v / 14; const push = Q.a % 5 < 3 && Q.v > 1; sport.stride = cl((sport.stride ?? 0) + (push ? dt : -dt) * 3, 0, 1); sport.glide = 0; sport.spin = 0
  }
  if (Math.hypot(Q.x - Q.lx, Q.z - Q.lz) > 0.2) { const c = Math.cos(Q.yaw), s = Math.sin(Q.yaw); for (const o of [-1, 1]) skate(Q.x + c * o * 0.09, Q.z - s * o * 0.09, Q.lx + c * o * 0.09, Q.lz - s * o * 0.09, 0.45); Q.lx = Q.x; Q.lz = Q.z }
  put(ctx)
}
export const pairTest = { Q, PAIR, WHO, sport }
