/** Neighbours who come by: one line about this very snowman, and now and then, in the night, somebody's scarf. */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { bubble } from '../shop/bubble.ts'
import { arrive, type Body as Folk, bodies, face, needed, release, send, willing } from '../shop/folk.ts'
import { person } from '../shop/state.ts'
import { canGo } from '../world/layout.ts'
import { runAt } from '../world/wide/plan.ts'
import { day, drop, isMan, live, rebuild, snow, softOf, work } from './men.ts'
import { hitBy, rolling, snowAt } from './roll.ts'
import { dressing } from './dress.ts'
import { Body, kin, type Kin, type Man } from './shape.ts'
import { THINGS } from './things.ts'

type F = Kin | 'mine' | 'tall' | 'crooked' | 'tiny' | 'hat' | 'own' | 'faceless' | 'plain'
const LIKE: Partial<Record<Kin, string>> = { fox: 'fennimore', rabbit: 'dorrit', cat: 'sable', mouse: 'wick' }, FACE = new Set(['coal', 'pebble', 'button', 'berry', 'cone', 'carrot', 'icicle', 'switch'])
/** What is most remarkable about it, first things first. */
export function marks(m: Man, who: string): F[] {
  const l: F[] = [], k = kin(m), t = m.balls[m.balls.length - 1], b = m.balls[0], h = t.y + t.r; if (LIKE[k] === who) l.push('mine'); if (k !== 'somebody') l.push(k); if (m.ops.some(o => o.own && o.id !== 'carrot')) l.push('own'); if (h > 1.85) l.push('tall'); if (h < 0.75) l.push('tiny'); if (Math.hypot(t.x - b.x, t.z - b.z) > b.r * 0.4) l.push('crooked')
  if (m.ops.some(o => o.t === 'thing' && THINGS[o.id!]?.on === 'top')) l.push('hat'); if (!m.ops.some(o => o.t === 'thing' && FACE.has(o.id!))) l.push('faceless'); l.push('plain'); return l
}
const SAYS: Record<string, Partial<Record<F, string>> & { plain: string; ball: string }> = {
  tilly: { tall: 'I would not like to have lifted that last one. Well done.', faceless: 'No face yet. No hurry, either.', bear: 'A bear. Quiet sort. Good.', plain: 'Mm. Stands well. The foot is the thing, and that is a good foot.', ball: 'Mm. Cold.' },
  osric: { hat: 'I said good evening to it. It was the hat.', faceless: 'I do beg its pardon. I could not tell which side was the front.', tall: 'From up there one could see my lantern.', plain: 'It must be out here at all hours. I know how that is.', ball: 'Oh! Was that a moth? A large, cold moth.' },
  bettony: { faceless: 'Give the poor love a face, pet, it can\'t see what\'s for supper.', tiny: 'Oh, it\'s only little! Has it eaten?', crooked: 'He\'s leaning, pet. My uncle leaned like that, and he saw ninety.', plain: 'I\'d ask them in, but there\'s the stove to think of.', ball: 'Ooh! Straight down the collar. You\'ll have soup for that.' },
  nettle: { own: 'That is good stuff, on a snowman. Does it know what that\'s worth?', hat: 'Nice hat. Is it staying in the hat?', plain: 'Never haggles, never blinks. I couldn\'t do business with it.', ball: 'That was a free sample, was it?' },
  fennimore: { mine: 'My dear. The brush. The *profile*. Who sat for this?', rabbit: 'A rabbit. A very good one. One feels slightly passed over.', hat: 'It wears that hat better than I ever did, my dear, and I wore it a great deal.', plain: 'Such reserve. It will be asked everywhere.', ball: 'A palpable hit, my dear. I shall dine out on it.' },
  dorrit: { mine: 'Ears like that, that\'s one of ours. Has it got its round done?', fox: 'I\'ve a parcel for a fox. Is it that one?', faceless: 'I can\'t deliver to that. Nobody there to sign.', plain: 'Out in all weathers and no complaints. It could have my job.', ball: 'Undeliverable. Return to sender. Next time I\'ve got my bag off, mind.' },
  marlow: { crooked: 'Hm. She\'s got a list to port.', tall: 'Hm. That\'d show over the ice from a good way off.', plain: 'Hm. Doesn\'t say much. I like it.', ball: 'Hm. Seen colder.' },
  barnaby: { faceless: 'It hasn\'t got a. No, I like that. It could be thinking anything.', tiny: 'It\'s very. It\'s about my size, isn\'t it. Hello.', plain: 'I made it a line. "Whoever rolled you, um. Rolled you kindly." It\'s not done.', ball: 'Oh. Oh, that\'s. It melts at once on a frog, you see. Thank you.' },
  isolde: { crooked: 'See how the weight goes over the one hip. That cannot be taught.', cat: 'It holds its head like somebody about to leave. Very good.', tall: 'It knows how to stand still. That is the hardest part.', plain: 'It has a good back. Go round, and look at the back.', ball: 'A little late on the wrist. Otherwise lovely.' },
  sable: { mine: 'I see. White does not suit me, but the expression is correct.', mouse: 'A mouse. I shall say nothing.', own: 'You have given it property. I hope there is a paper.', plain: 'It has not moved for some time. I respect that in anybody.', ball: 'I shall overlook that. Once.' },
  wick: { mine: 'Is it, are those *my* ears? I, no, it\'s lovely. I need to go round it once more.', crooked: 'Is it meant to, it\'s not going to, no. It\'s fine. It\'s been fine all this time.', tall: 'I measured it. I hope that\'s all right. I only did it twice.', plain: 'I haven\'t touched it. I breathed near it, a bit. Sorry.', ball: 'Sorry! No, you threw it. Sorry anyway.' },
}
/** Whose scarf it is, and how one knows. */
const LENT: Record<string, [string, string]> = { tilly: ['cream', 'It smells of beeswax and is folded over exactly twice. Tilly, then.'], bettony: ['rust', 'It smells of onions and good intentions. Bettony was up here.'], dorrit: ['ink', 'There is a post office stamp on the label. Dorrit, before the first round.'], marlow: ['ink', 'It is tied in a bowline. That will be Marlow.'], osric: ['plum', 'There is candle wax on one end. Osric has been by, as one does at three in the morning.'], wick: ['moss', 'Both ends hang to the same length, to the stitch. Wick.'], isolde: ['plum', 'It is thrown over the one shoulder, just so. Isolde.'] }

const G = { who: null as Folk | null, m: null as Man | null, t: 0, stage: 0, wait: 6, last: '', force: false, close: 0, night: -1, say: 0 }, up = new THREE.Vector3(), seen = new Map<number, number>()
const head = (b: Folk) => () => up.copy(b.pos).setY(b.pos.y + 1.15 * (b.v.look.size ?? 1))
function leave(ctx: Ctx) { const b = G.who; G.who = null; G.m = null; G.stage = 0; if (b) { b.look = null; release(ctx, b) } }
const ground = (x: number, z: number) => canGo(x, z) && runAt(x, z) < -0.6 && snowAt(x, z) > 0.3
function invite(ctx: Ctx, m: Man) {
  const P = ctx.player.position, W = ctx.spaces.world, free = bodies.filter(b => SAYS[b.v.id] && !b.busy && !b.inside && !needed.has(b.v.id) && b.v.id !== G.last && person(b.v.id).met); if (!free.length) return false
  const rank = (b: Folk) => marks(m, b.v.id).findIndex(k => SAYS[b.v.id][k]), b = free.sort((p, q) => rank(p) - rank(q) || (p.v.id < q.v.id ? -1 : 1))[(m.id + ctx.clock.day) % Math.min(2, free.length)]; let e: { x: number; z: number } | null = null, best = 1e9
  if (Math.hypot(b.pos.x - P.x, b.pos.z - P.z) > 40) { for (let k = 0; k < 32; k++) { const a = k / 32 * 6.2832, r = 17 + k % 4 * 2.5, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (!ground(x, z)) continue; const y = W.groundAt(x, z), v = up.set(x, y + 0.8, z).project(ctx.cam.camera); let s = Math.abs(y - m.y) * 4 + (v.z < 1 && Math.abs(v.x) < 1.25 ? 60 : 0); for (let i = 1; i < 6; i++) if (!ground(x + (m.x - x) * i / 6, z + (m.z - z) * i / 6)) s += 12; if (s < best) { best = s; e = { x, z } } } if (!e || best > 58) return false }
  if (e) arrive(ctx, b, { ...e, yaw: 0 }); b.busy = 'shop'; willing.add(b); b.inside = false; G.who = b; G.m = m; G.t = 0; G.stage = 0; G.last = b.v.id; seen.set(m.id, ctx.clock.day); m.seen = (m.seen ?? 0) + 1
  const pa = Math.atan2(P.x - m.x, P.z - m.z), r = m.balls[0].r + 1.15; let a = m.yaw + 0.6; if (Math.hypot(P.x - m.x, P.z - m.z) < 4 && Math.cos(a - pa) > 0.6) a = pa + 1.2; if (!ground(m.x + Math.sin(a) * r, m.z + Math.cos(a) * r)) a += Math.PI
  send(b, { x: m.x + Math.sin(a) * r, z: m.z + Math.cos(a) * r, yaw: a + Math.PI }); return true
}
/** In the night somebody goes round with a scarf for whoever has none. */
export function lend(ctx: Ctx, force = false) {
  const m = snow.list.find(m => m.id !== snow.first && m.balls.length > 1 && isMan(m) && m.ops.some(o => o.t === 'thing') && !m.ops.some(o => o.t === 'thing' && THINGS[o.id!]?.on === 'neck') && (force || (m.id * 7 + ctx.clock.day * 3) % 5 < 2)); if (!m || work.id === m.id) return; const who = Object.keys(LENT).filter(k => person(k).met); if (!who.length) return
  const w = who[(m.id + ctx.clock.day) % who.length], i = m.balls.length - 1, b = m.balls[i], a = m.yaw + 0.35; m.ops.push({ t: 'thing', id: 'scarf-' + LENT[w][0], x: b.x + Math.sin(a) * b.r * 0.5, y: b.y, z: b.z + Math.cos(a) * b.r * 0.5, n: [Math.sin(a), 0, Math.cos(a)], a, k: 1, by: w }); const l = live.get(m.id); if (l) rebuild(l, true)
}
export { drop, Body, softOf }
export const snowGuests: System = {
  name: 'snow guests',
  setup(ctx) {
    dev({ group: 'Activities', label: 'Somebody at the snowman', find: 'snowman visitor neighbour scarf', state: () => G.who?.v.name ?? 'nobody', actions: { Now: () => { G.force = true; G.wait = 0 }, 'A scarf': c => lend(c, true) } }); ctx.events.on('space', () => { if (G.who) leave(ctx) })
    hitBy(at => { const b = bodies.find(b => !b.inside && Math.hypot(b.pos.x - at.x, b.pos.z - at.z) < 0.48 && at.y > b.pos.y && at.y < b.pos.y + 1.45 * (b.v.look.size ?? 1)); if (!b) return false; if (SAYS[b.v.id]) bubble(ctx, b.v.id, head(b), SAYS[b.v.id].ball, 4); return true }, (from, dir) => { // meant for somebody, it finds them; it is that sort of snowball
      let t: Folk | null = null, d = 7; for (const b of bodies) { if (b.inside) continue; const x = b.pos.x - from.x, z = b.pos.z - from.z, l = Math.hypot(x, z); if (l < d && Math.cos(Math.atan2(x, z) - dir) > (l < 1.2 ? 0.6 : 0.93)) { d = l; t = b } } return t && new THREE.Vector3(t.pos.x, t.pos.y + 0.6 * (t.v.look.size ?? 1), t.pos.z) })
  },
  update(ctx, dt) {
    if (ctx.space.id !== 'world' || !snow.list.length) return; const P = ctx.player.position, d = ctx.clock.hour < 5 ? ctx.clock.day - 1 : ctx.clock.day; if (G.night < 0) G.night = d; else if (d !== G.night) { G.night = d; lend(ctx) }
    if ((G.say -= dt) < 0) { G.say = 0.6; if (!dressing.on && !ctx.input.locked) for (const m of snow.list) { const o = m.ops.find(o => o.by && !snow.told.includes(m.id + o.by)); if (o && Math.hypot(m.x - P.x, m.z - P.z) < 3.2) { snow.told.push(m.id + o.by!); ctx.ui.toast(LENT[o.by!][1], { title: 'That scarf was not there yesterday' }) } } }
    if (!G.who) { if (dressing.on || rolling.on) { G.wait = Math.max(G.wait, 5); return } if ((G.wait -= dt) > 0) return; G.wait = 5; const h = ctx.clock.hour; if (h < 7 || h > 21 || ctx.input.locked) return; const m = snow.list.find(m => Math.hypot(m.x - P.x, m.z - P.z) < 10 && (G.force || seen.get(m.id) !== ctx.clock.day) && m.ops.length > 1); if (m && invite(ctx, m)) G.force = false; return }
    const b = G.who, m = G.m!; G.t += dt; if (!snow.list.includes(m) || b.busy !== 'shop' && b.busy !== 'talk' || Math.hypot(m.x - P.x, m.z - P.z) > 45 || G.t > 120) { leave(ctx); return } if (b.busy === 'talk') return
    if (G.stage === 0) { if (b.there || Math.hypot(b.pos.x - m.x, b.pos.z - m.z) < m.balls[0].r + 1.3) { G.stage = 1; G.close = 0 } return }
    face(b, m.x, m.z, dt); G.close += dt; if (G.stage === 1 && G.close > 1.4 && !dressing.on) { G.stage = 2; G.close = 0; const S = SAYS[b.v.id]; bubble(ctx, b.v.id, head(b), S[marks(m, b.v.id).find(k => S[k]) ?? 'plain']!, 5.5) } else if (G.stage === 2 && G.close > 18) leave(ctx)
  },
}
export const guestTest = { G, marks, SAYS, day }
