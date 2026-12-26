/** Small talk with a reason: what a neighbour says, once, about something that you have done elsewhere. The things themselves belong to others (explore/places/lowwater.ts, world/wide/beacon.ts, play/hush.ts, play/kite.ts); the words are in people/asides.ts. */
import type { Ctx } from '../core/types.ts'
import { C as cafe } from '../cafe/state.ts'
import { found } from '../explore/state.ts'
import { plumes } from '../play/feathers.ts'
import { KITE } from '../play/kite.ts'
import { open, pellSays, pellTest } from './pell.ts'
import { MOTHS, mothsTest } from '../play/moths.ts'
import { DID as runs } from '../play/slopes.ts'
import { SCENT } from '../play/steam.ts'
import { TUNE } from '../play/tune.ts'
import { DOWN } from '../world/wide/kitedown.ts'
import { designOf } from './jewelry/designs.ts'
import { knows } from './jewelry/eye.ts'
import type { Form } from './jewelry/spec.ts'
import { BIT, GIFT } from './people/asides.ts'
import { doors } from './people/rooms.ts'
import { daysUntil } from '../core/week.ts'
import { snow } from '../snowman/men.ts'
import { valley } from '../core/valley.ts'
import { pace } from '../core/pace.ts'
import { leads } from '../core/leads.ts'
import { body, release, send, willing } from './folk.ts'
import { did, person, S, warm } from './state.ts'
import { news, speak } from './talk.ts'
import { asked as heardOf } from './threads.ts'

const mill = () => { const b = body('tilly'), p = b.inside ? b.v.home : b.pos; return { x: Math.round(p.x / 2) * 2, z: Math.round(p.z / 2) * 2 } }
const has = (k: string) => S.did.includes(k), SALT = 'sea-salt'
/** The day on which something was, kept as one word among the others; -1 if nobody noted it. */
const day = (c: Ctx) => Math.floor(c.clock.day), marked = (k: string) => { const w = S.did.find(d => d.startsWith(k + '@')); return w ? +w.slice(k.length + 1) : -1 }, mark = (k: string, c: Ctx) => did(`${k}@${day(c)}`)
/** Marlow said Sunday, and one has gone by since. */
const sunday = (c: Ctx) => { const t = marked('co-told'); return t < 0 || day(c) > t + (daysUntil('Sunday', t) || 7) }
/** Who says it, once what is true; in this order. */
const TELL: [id: string, who: string, when: (c: Ctx) => boolean][] = [
  ['standing', 'barnaby', () => snow.made > 0], ['race', 'nettle', () => runs.best > 0], ['downhill', 'osric', () => runs.evenings > 0],
  ['parasols', 'bettony', () => cafe.leased], ['menu', 'sable', () => cafe.leased], ['spoons', 'nettle', () => cafe.leased], ['table', 'osric', () => cafe.leased && cafe.served > 0],
  ['boat', 'marlow', () => found.has('lw-steward')], ['wet', 'marlow', c => has('co-boat') && found.has('work-tide') && sunday(c)],
  ['flat', 'tilly', () => !found.has('lw-salt') && ['lw-wreck', 'lw-asked', 'lw-pump', 'lw-wheel'].some(k => found.has(k))], ['bread', 'tilly', c => found.has('lw-salt') && c.inventory.count(SALT) > 0], ['oven', 'bettony', c => has('co-bread') && c.clock.day >= (S.coast ?? 0) + 1],
  ['still', 'osric', () => plumes.have.length > 1], ['jay', 'fennimore', () => plumes.have.includes('jay')], ['brush', 'nettle', () => plumes.have.includes('goldcrest')],
  ['moves', 'osric', c => c.clock.hour < 20 && KITE.signs.length > 0], ['pending', 'osric', () => has('co-moves') && KITE.signs.length > 5],
  ['aloud', 'wick', () => valley.has('fountain') && !has('bo-read') && person('barnaby').met], ['sent', 'wick', () => has('co-aloud') && has('bo-pier')], ['got', 'barnaby', () => has('co-sent')],
  ['right', 'bettony', () => has('bo-w2') && has('bo-read')], ['morning', 'sable', () => has('bo-w0') && has('bo-read')], ['anybody', 'wick', () => has('bo-w1') && has('bo-read')], ['lamps', 'osric', () => has('bo-pier')],
  ['room', 'barnaby', c => !SCENT.open && (SCENT.tried || SCENT.key || c.inventory.count('scent-bag') > 0 || S.poi.includes('springs'))], ['grate', 'nettle', () => SCENT.heard.includes('cart')], ['nineteen', 'dorrit', () => SCENT.heard.includes('minutes')], ['nail', 'isolde', () => SCENT.done], ['towels', 'barnaby', () => SCENT.done],
  ['order', 'marlow', c => found.has('cf-home') && day(c) > marked('co-hung')], ['lent', 'marlow', () => open() && (has('pl-met') || found.has('cf-seen') || heardOf('floats')) && !found.has('cf-floats')], ['counted', 'bettony', () => has('co-order')], ['dim', 'osric', () => S.poi.includes('grotto') && !MOTHS.looked && !MOTHS.has && !MOTHS.grotto], ['wall', 'osric', () => MOTHS.grotto > 0],
  ['waltz', 'isolde', () => S.poi.includes('stones') && !TUNE.grotto], ...([['pan', 'bettony'], ['echo', 'osric'], ['note', 'marlow'], ['sixth', 'wick'], ['jars', 'nettle']] as const).map(([id, who]) => [id, who, () => TUNE.heard.includes(who)] as (typeof TELL)[number]), ['slow', 'barnaby', () => TUNE.heard.includes('bettony')], ['heard', 'sable', () => TUNE.heard.length > 3],
  ['up', 'wick', () => doors.has('wick') && person('wick').story >= 2], ['truth', 'wick', () => has('rw-right') && person('wick').story < 5], ['slow7', 'wick', () => has('rw-slow') && person('wick').story < 5], ['file', 'sable', () => doors.has('sable') && person('sable').story >= 2], ['window', 'sable', () => has('rs-window')],
  ['cheese', 'tilly', c => c.inventory.count('down-cheese') > 0],
]
/** These begin something: not while something else has only just begun. */
const OPENS = new Set(['lent', 'room', 'dim', 'waltz', 'aloud'])
/** The design that goes with it, if it is new to you. It is owed from now on, whatever happens to the talk. */
export function gift(id: string) { const g = GIFT[id], [f, k] = (g?.design ?? '').split('.') as [Form, string], d = g && designOf(f, k); if (!d || knows(f, d)) return null; S.due = { design: g.design }; return g }
/** The salt has somewhere to go: from raking it, straight to who has done without. */
/** Marlow's floats can be asked after before anybody has seen the row (explore/places/crabcave.ts): two steps in front of its own. */
let before = false
/** Marlow's line with the six hooks; and until when they stand by it after you have hung them. */
const LINE = { x: 53.4, z: 107.4 }; let stays = 0
function counting(c: Ctx) {
  const marlowAt = () => { const b = body('marlow'); return { x: b.pos.x, z: b.pos.z } }
  const L = leads.get('floats'); if (!L || before) return; before = true; const seen = () => ['cf-seen', 'cf-put', 'cf-cave', 'cf-ledge', 'cf-floats', 'cf-home'].some(k => found.has(k))
  leads.add({ ...L, who: 'Marlow', status: () => { const s = L.status(); return s === 'hidden' && has('co-lent') || s === 'done' && marked('co-hung') >= 0 && !has('co-order') ? 'open' : s }, at: () => found.has('cf-home') ? marlowAt() : L.at?.() ?? null, steps: () => [...(has('co-lent') ? [{ text: 'Ask Pell about green glass floats', done: has('co-row') || seen(), at: { x: pellTest.home.x, z: pellTest.home.z } }, { text: 'Look by the white cliff after dark', done: seen(), at: L.at() }] : []), ...(L.steps?.() ?? []), ...(marked('co-hung') >= 0 ? [{ text: day(c) > marked('co-hung') ? 'Look in on Marlow' : 'Let Marlow sleep on it', done: has('co-order'), at: marlowAt() }] : [])] })
}
let folded = false
/** Whose room it is comes before what it wants: two towels, every evening. (The rest of the lead is play's, src/play/steam.ts.) */
function towels() {
  const L = leads.get('scent'); if (!L || folded) return; folded = true
  leads.add({ ...L, status: () => { const s = L.status(); return s === 'hidden' && has('co-room') ? 'open' : s }, steps: () => { const b = body('barnaby'), l = L.steps?.() ?? []; return SCENT.key && !has('co-room') ? l : [{ text: 'Ask Barnaby about the locked room', done: has('co-room'), at: { x: b.pos.x, z: b.pos.z } }, ...l] } })
}
let looked = false
/** Osric has wondered about it for years: the same thread, opened by asking. (The rest is play's, src/play/moths.ts.) */
function passage() {
  const L = leads.get('moths'); if (!L || looked) return; looked = true
  const P = { x: mothsTest.PASS.x, z: mothsTest.PASS.z }, first = () => has('co-dim') && !MOTHS.looked && !MOTHS.has && !MOTHS.seen && !MOTHS.grotto
  leads.add({ ...L, at: () => first() ? P : L.at?.() ?? null, status: () => { const s = L.status(); return s === 'hidden' && has('co-dim') ? 'open' : s }, steps: () => first() ? [{ text: 'Look into the passage in the Grotto', done: false, at: P }] : L.steps?.() ?? [] })
}
let sung = false
/** Isolde has asked for it: her thread opens before the Stones have been understood (the rest is play's, src/play/tune.ts). */
function record() { const L = leads.get('tune'); if (!L || sung) return; sung = true; leads.add({ ...L, status: () => { const s = L.status(); return s === 'hidden' && has('co-waltz') ? 'open' : s } }) }
export function asidesTick(c: Ctx) { counting(c); towels(); passage(); record(); if (found.has('cf-home') && marked('co-hung') < 0) { mark('co-hung', c); const b = body('marlow'), P = c.player.position; if (b && !b.busy && !b.inside && Math.hypot(P.x - LINE.x, P.z - LINE.z) < 12 && Math.hypot(b.pos.x - LINE.x, b.pos.z - LINE.z) < 45) { b.busy = 'shop'; willing.add(b); send(b, { x: LINE.x + 1.05, z: LINE.z - 0.2, yaw: -1.57 }); stays = c.time + 100 } }
  if (stays) { const b = body('marlow'); if (b.busy === 'talk') stays = Math.min(stays, c.time + 12); else if (b.busy !== 'shop') stays = 0; else if (c.time > stays) { stays = 0; release(c, b) } } if (found.has('lw-salt') && !has('co-salt') && open()) { did('co-salt'); leads.refresh(); if (!has('co-bread') && (!leads.now || leads.now.id === 'lowwater')) leads.follow('mill-salt') } }
export function setupAsides(ctx: Ctx) {
  const carried = () => found.has('cf-floats') && !found.has('cf-home')
  // what is on your back, or has just been hung up, comes before any news of bridges
  news.unshift((_, b) => b.v.id === 'marlow' && carried() && has('co-five') ? async () => ({ line: 'On the line. There, by the water.', n: 0 }) : null)
  const FIRST: typeof TELL = [['five', 'marlow', carried], ['six', 'marlow', () => found.has('cf-home') && !has('co-order')]]
  for (const [list, add] of [[FIRST, 'unshift'], [TELL, 'push']] as const) news[add]((c, b) => { const q = list.find(([id, who, when]) => who === b.v.id && !has('co-' + id) && when(c) && (!OPENS.has(id) || pace.may('talk', true))); if (!q || !person(q[1]).met) return null
    return async () => { const { say, ask } = BIT[q[0]], a = ask[await speak(c, b, say, ask.map(a => a[0]))], g = gift(q[0]), l = [...a[1], ...(g?.say ?? [])], n = l.length - 1; await speak(c, b, l.slice(0, n)); did('co-' + q[0]); if (q[0] === 'up') did('room-wick'); if (q[0] === 'file') did('room-sable'); if (q[0] === 'boat') mark('co-told', c); const L = q[0] === 'aloud' ? 'boats' : q[0] === 'lent' ? 'floats' : q[0] === 'room' ? 'scent' : q[0] === 'dim' ? 'moths' : q[0] === 'waltz' ? 'tune' : ''; if (L) { leads.refresh(); leads.propose(L, true) } warm(q[1], a[2] ?? 3); if (q[0] === 'bread') { c.inventory.remove(SALT, 1); S.coast = Math.floor(c.clock.day) } return { line: l[n], n, gives: g ? { design: g.design } : undefined } } })
  if (!open()) return
  leads.add({ id: 'mill-salt', title: 'Bread that tastes of nothing', who: 'Tilly', status: () => has('co-bread') ? 'done' : found.has('lw-salt') ? 'open' : 'hidden', at: mill, steps: () => [{ text: 'Take sea salt to Tilly', done: has('co-bread'), at: mill() }] })
  for (const [id, when] of [['flag', () => has('pl-met') && !['lw-hint', 'lw-wreck', 'lw-steward', 'lw-asked', 'work-tide'].some(k => found.has(k))], ['name', () => found.has('lw-steward')], ['fire', () => has('co-lit')], ['ledger', () => DOWN.key > 2], ['row', () => found.has('cf-seen') || has('co-lent')]] as const) pellSays.push(() => has('co-' + id) || !when() ? null : async say => { if (id === 'row') did('co-row') /* the way there is in the first line: leaving early loses nothing */; const q = BIT[id], i = await say(q.say, q.ask.map(a => a[0])); await say(q.ask[i][1]); did('co-' + id); if (id === 'flag') { found.add('lw-hint'); leads.refresh() } })
  ctx.events.on('beacon-lit' as never, () => did('co-lit'))
}
