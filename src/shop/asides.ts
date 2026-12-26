/** Small talk with a reason: what a neighbour says, once, about something that you have done elsewhere. The things themselves belong to others (explore/places/lowwater.ts, world/wide/beacon.ts, play/hush.ts, play/kite.ts); the words are in people/asides.ts. */
import type { Ctx } from '../core/types.ts'
import { found } from '../explore/state.ts'
import { plumes } from '../play/feathers.ts'
import { KITE } from '../play/kite.ts'
import { open, pellSays } from './pell.ts'
import { BIT } from './people/asides.ts'
import { did, person, S, warm } from './state.ts'
import { news, speak } from './talk.ts'

const has = (k: string) => S.did.includes(k), SALT = 'sea-salt'
/** Who says it, once what is true; in this order. */
const TELL: [id: string, who: string, when: (c: Ctx) => boolean][] = [
  ['boat', 'marlow', () => found.has('lw-wreck') || found.has('lw-steward')], ['wet', 'marlow', () => has('co-boat') && found.has('work-tide')],
  ['bread', 'tilly', c => found.has('lw-salt') && c.inventory.count(SALT) > 0], ['oven', 'bettony', c => has('co-bread') && c.clock.day >= (S.coast ?? 0) + 1],
  ['still', 'osric', () => plumes.have.length > 1], ['jay', 'fennimore', () => plumes.have.includes('jay')], ['brush', 'nettle', () => plumes.have.includes('goldcrest')],
  ['moves', 'osric', c => c.clock.hour < 20 && KITE.signs.length > 0], ['pending', 'osric', () => has('co-moves') && KITE.signs.length > 5],
]
export function setupAsides(ctx: Ctx) {
  news.push((c, b) => { const q = TELL.find(([id, who, when]) => who === b.v.id && !has('co-' + id) && when(c)); if (!q || !person(q[1]).met) return null
    return async () => { const { say, ask } = BIT[q[0]], a = ask[await speak(c, b, say, ask.map(a => a[0]))], n = a[1].length - 1; await speak(c, b, a[1].slice(0, n)); did('co-' + q[0]); warm(q[1], a[2] ?? 3); if (q[0] === 'bread') { c.inventory.remove(SALT, 1); S.coast = Math.floor(c.clock.day) } return { line: a[1][n], n } } })
  if (!open()) return
  for (const [id, when] of [['name', () => found.has('lw-wreck') || found.has('lw-steward')], ['fire', () => has('co-lit')]] as const) pellSays.push(() => has('co-' + id) || !when() ? null : async say => { const q = BIT[id], i = await say(q.say, q.ask.map(a => a[0])); await say(q.ask[i][1]); did('co-' + id) })
  ctx.events.on('beacon-lit' as never, () => did('co-lit'))
}
