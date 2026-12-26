/**
 * What everybody believes the chalk hare to be, before and after, and what Pell has in writing. The drawing is wide country's (world/wide/giant.ts); taking the turf off it and rolling the eye up is activities' (play/hare.ts, lead `hare`). Here is what follows: the lead `opinions`.
 * The words are in people/hare.ts, the plan in docs/refs/almanac.md ("The downs").
 */
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { leads } from '../core/leads.ts'
import { found } from '../explore/state.ts'
import { eyeIn, giantDone, giantPlace } from '../world/wide/giant.ts'
import { GIANT } from '../world/wide/plan.ts'
import { bit, open, pellTest, pellSays, type Tell } from './pell.ts'
import { CUSTOM, NOSE, VIEWS, WHOLE } from './people/hare.ts'
import { PEOPLE } from './people/index.ts'
import { did, person, S, warm } from './state.ts'
import { news, speak } from './talk.ts'

const has = (k: string) => S.did.includes(k)
let c: Ctx

/** Everybody has known for years what it is. */
const kinds = () => S.did.filter(k => k.startsWith('ha-a-')).map(k => k.slice(5)).filter(k => VIEWS[k]?.is), nameOf = (id: string) => PEOPLE.find(p => p.id === id)!.name
const UP = (s: string) => { const k = s.replace(/^(says it is|has it down as) /, ''); return k[0].toUpperCase() + k.slice(1) }
/** Four of them bring it up by themselves; of the others only whoever you happen to meet first. All eleven wanting to say it was the same joke eleven times. */
const KEEN = ['dorrit', 'wick', 'barnaby', 'nettle'], heard = (k: string) => S.did.filter(q => q.startsWith(k) && !KEEN.includes(q.slice(k.length))).length
function opinions() {
  news.push((x, b) => {
    const id = b.v.id, v = VIEWS[id]; if (!v || !open() || !has('ha-seen') || !person(id).met) return null
    if (heard(eyeIn() ? 'ha-b-' : 'ha-a-') >= (KEEN.includes(id) ? 11 : 1)) return null
    if (eyeIn()) return has('ha-b-' + id) ? null : async () => { await speak(x, b, v.after.slice(0, -1)); did('ha-b-' + id); did('ha-a-' + id); warm(id, 3); return { line: v.after[v.after.length - 1], n: v.after.length - 1 } }
    return has('ha-a-' + id) ? null : async () => {
      const o = kinds().filter(k => k !== id).pop(), asks = [...(o ? [`${nameOf(o)} ${VIEWS[o].is}.`] : []), 'I will have a closer look.'], i = await speak(x, b, v.say, asks), l = o && i === 0 ? v.other(UP(VIEWS[o].is!)) : v.look
      did('ha-a-' + id); warm(id, 2); await speak(x, b, l.slice(0, -1)); return { line: l[l.length - 1], n: l.length - 1 }
    }
  })
  pellSays.push(() => {
    if (eyeIn() && !has('ha-told')) return async (say: Tell) => { await bit(say, WHOLE); await say(NOSE); did('ha-told'); did('ha-custom'); if (!found.has('lw-hint')) found.add('lw-hint') /* its nose points at the boat: explore's lead opens */; leads.refresh() }
    return has('ha-seen') && !eyeIn() && !has('ha-custom') ? async (say: Tell) => { await bit(say, CUSTOM); did('ha-custom') } : null
  })
}

export function setupHare(ctx: Ctx) {
  c = ctx; if (!open()) return; opinions()
  leads.add({ id: 'opinions', title: 'Eleven opinions', who: 'Pell', status: () => has('ha-told') ? 'done' : eyeIn() ? 'open' : 'hidden', at: () => ({ x: pellTest.home.x, z: pellTest.home.z }), steps: () => [{ text: has('pl-met') ? 'Tell Pell that it can see' : 'Tell the lighthouse that it can see', done: has('ha-told'), at: { x: pellTest.home.x, z: pellTest.home.z } }] })
}
let slow = 0
export function hareTick(dt: number) {
  if (!c || !open() || has('ha-seen')) return; if ((slow += dt) < 0.4) return; slow = 0
  const P = c.player.position; if (giantDone() > 0.01 || c.space.id === 'world' && Math.hypot(P.x - GIANT.x, P.z - GIANT.z) < 42) did('ha-seen')
}
dev({ group: 'People', label: 'What they say about the chalk hare', find: 'giant chalk downs eye opinions pell', state: () => !open() ? 'Only with the wide country' : `${kinds().length} opinions heard${has('ha-told') ? ', Pell told' : ''}`, actions: { Go: x => { const [u, v] = giantPlace(-6, -16); x.player.teleport(u, v, Math.PI) }, Forget: () => { S.did = S.did.filter(k => !k.startsWith('ha-')) } } })
