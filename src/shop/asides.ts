/** Small talk with a reason: what a neighbour says, once, about something that you have done elsewhere. The things themselves belong to others (explore/places/lowwater.ts, world/wide/beacon.ts, play/hush.ts, play/kite.ts); the words are in people/asides.ts. */
import type { Ctx } from '../core/types.ts'
import { found } from '../explore/state.ts'
import { plumes } from '../play/feathers.ts'
import { KITE } from '../play/kite.ts'
import { open, pellSays } from './pell.ts'
import { MOTHS } from '../play/moths.ts'
import { SCENT } from '../play/steam.ts'
import { DOWN } from '../world/wide/kitedown.ts'
import { designOf } from './jewelry/designs.ts'
import { knows } from './jewelry/eye.ts'
import type { Form } from './jewelry/spec.ts'
import { BIT, GIFT } from './people/asides.ts'
import { daysUntil } from '../core/week.ts'
import { leads } from '../core/leads.ts'
import { body } from './folk.ts'
import { did, person, S, warm } from './state.ts'
import { news, speak } from './talk.ts'

const mill = () => { const b = body('tilly'), p = b.inside ? b.v.home : b.pos; return { x: Math.round(p.x / 2) * 2, z: Math.round(p.z / 2) * 2 } }
const has = (k: string) => S.did.includes(k), SALT = 'sea-salt'
/** The day on which something was, kept as one word among the others; -1 if nobody noted it. */
const day = (c: Ctx) => Math.floor(c.clock.day), marked = (k: string) => { const w = S.did.find(d => d.startsWith(k + '@')); return w ? +w.slice(k.length + 1) : -1 }, mark = (k: string, c: Ctx) => did(`${k}@${day(c)}`)
/** Marlow said Sunday, and one has gone by since. */
const sunday = (c: Ctx) => { const t = marked('co-told'); return t < 0 || day(c) > t + (daysUntil('Sunday', t) || 7) }
/** Who says it, once what is true; in this order. */
const TELL: [id: string, who: string, when: (c: Ctx) => boolean][] = [
  ['boat', 'marlow', () => found.has('lw-steward')], ['wet', 'marlow', c => has('co-boat') && found.has('work-tide') && sunday(c)],
  ['flat', 'tilly', () => !found.has('lw-salt') && ['lw-wreck', 'lw-asked', 'lw-pump', 'lw-wheel'].some(k => found.has(k))], ['bread', 'tilly', c => found.has('lw-salt') && c.inventory.count(SALT) > 0], ['oven', 'bettony', c => has('co-bread') && c.clock.day >= (S.coast ?? 0) + 1],
  ['still', 'osric', () => plumes.have.length > 1], ['jay', 'fennimore', () => plumes.have.includes('jay')], ['brush', 'nettle', () => plumes.have.includes('goldcrest')],
  ['moves', 'osric', c => c.clock.hour < 20 && KITE.signs.length > 0], ['pending', 'osric', () => has('co-moves') && KITE.signs.length > 5],
  ['right', 'bettony', () => has('bo-w2') && has('bo-read')], ['morning', 'sable', () => has('bo-w0') && has('bo-read')], ['anybody', 'wick', () => has('bo-w1') && has('bo-read')], ['lamps', 'osric', () => has('bo-pier')],
  ['room', 'barnaby', () => !SCENT.open && (SCENT.tried || S.poi.includes('springs'))], ['grate', 'nettle', () => SCENT.heard.includes('cart')], ['nineteen', 'dorrit', () => SCENT.heard.includes('minutes')], ['nail', 'isolde', () => SCENT.done], ['towels', 'barnaby', () => SCENT.done],
  ['order', 'marlow', c => found.has('cf-home') && day(c) > marked('co-hung')], ['five', 'marlow', () => found.has('cf-floats') && !found.has('cf-home')], ['lent', 'marlow', () => found.has('cf-seen') && !found.has('cf-floats')], ['wall', 'osric', () => MOTHS.grotto > 0],
  ['cheese', 'tilly', c => c.inventory.count('down-cheese') > 0],
]
/** The design that goes with it, if it is new to you. It is owed from now on, whatever happens to the talk. */
export function gift(id: string) { const g = GIFT[id], [f, k] = (g?.design ?? '').split('.') as [Form, string], d = g && designOf(f, k); if (!d || knows(f, d)) return null; S.due = { design: g.design }; return g }
/** The salt has somewhere to go: from raking it, straight to who has done without. */
export function asidesTick(c: Ctx) { if (found.has('cf-home') && marked('co-hung') < 0) mark('co-hung', c); if (found.has('lw-salt') && !has('co-salt') && open()) { did('co-salt'); leads.refresh(); if (!has('co-bread') && (!leads.now || leads.now.id === 'lowwater')) leads.follow('mill-salt') } }
export function setupAsides(ctx: Ctx) {
  news.push((c, b) => { const q = TELL.find(([id, who, when]) => who === b.v.id && !has('co-' + id) && when(c)); if (!q || !person(q[1]).met) return null
    return async () => { const { say, ask } = BIT[q[0]], a = ask[await speak(c, b, say, ask.map(a => a[0]))], g = gift(q[0]), l = [...a[1], ...(g?.say ?? [])], n = l.length - 1; await speak(c, b, l.slice(0, n)); did('co-' + q[0]); if (q[0] === 'boat') mark('co-told', c); warm(q[1], a[2] ?? 3); if (q[0] === 'bread') { c.inventory.remove(SALT, 1); S.coast = Math.floor(c.clock.day) } return { line: l[n], n, gives: g ? { design: g.design } : undefined } } })
  if (!open()) return
  leads.add({ id: 'mill-salt', title: 'Bread that tastes of nothing', who: 'Tilly', status: () => has('co-bread') ? 'done' : found.has('lw-salt') ? 'open' : 'hidden', at: mill, steps: () => [{ text: 'Take sea salt to Tilly', done: has('co-bread'), at: mill() }] })
  for (const [id, when] of [['flag', () => has('pl-met') && !['lw-hint', 'lw-wreck', 'lw-steward', 'lw-asked', 'work-tide'].some(k => found.has(k))], ['name', () => found.has('lw-steward')], ['fire', () => has('co-lit')], ['ledger', () => DOWN.key > 2], ['row', () => found.has('cf-seen')]] as const) pellSays.push(() => has('co-' + id) || !when() ? null : async say => { const q = BIT[id], i = await say(q.say, q.ask.map(a => a[0])); await say(q.ask[i][1]); did('co-' + id); if (id === 'flag') { found.add('lw-hint'); leads.refresh() } })
  ctx.events.on('beacon-lit' as never, () => did('co-lit'))
}
