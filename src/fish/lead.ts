/** "The rod by the river": Marlow's letter and three plain steps. His and Barnaby's words are in shop/fish.ts. */
import type { Ctx } from '../core/types.ts'
import { leads } from '../core/leads.ts'
import { queue, sent } from '../shop/leads.ts'
import { bodies } from '../shop/folk.ts'
import { S, rolling } from '../shop/state.ts'
import { fishLog } from './log.ts'
import { rodSpots } from './spots.ts'
export function setupLead(ctx: Ctx) {
  const river = rodSpots.find(r => r.id === 'river'); if (!river?.seat) return // a test page without the river
  const rod = { x: river.seat.x, z: river.seat.z }, marlow = () => { const b = bodies.find(b => b.v.id === 'marlow'); return b ? { x: b.pos.x, z: b.pos.z } : { x: 43, z: 97 } }, told = () => fishLog.rod || S.did.includes('fish-rod'), done = () => S.did.includes('fish-three')
  queue('fishing', () => rolling() && ctx.clock.day >= 2 && !fishLog.total)
  const LETTER = "There's a rod by the river, below the big bridge. Nobody on the end of it.\nSit down with it. Get one out, come and tell me, and you can have the lend of mine. I only look at it."
  const MAP = 'On the map of the valley there is a small rod drawn, by the river, below the big bridge.\nNobody has said whose it is.'
  // The rod is on the maps from the first morning; the letter comes on the second, to those who have not sat down with it by then.
  // a fish caught in the middle of the jetty's story does not call one away to the other end of the valley: that waits until the story is told
  const total = () => leads.now?.id === 'strand' ? 0 : fishLog.total
  leads.add({ id: 'fishing', title: 'The rod by the river', who: 'Marlow',
    status: () => { const l = leads.get('fishing'); if (l) l.letter = sent('fishing') ? LETTER : MAP; return done() ? 'done' : !fishLog.total && sent('fishing') ? 'new' : 'open' }, at: () => told() ? null : total() ? marlow() : rod,
    steps: () => { const l = [{ text: 'Catch a fish with the river rod', done: total() > 0, at: rod }, { text: 'Tell Marlow about it', done: told(), at: told() ? null : marlow() }]; return told() ? [...l, fishLog.kinds < 3 ? { text: 'Catch three different fish', done: false, count: `${fishLog.kinds} of 3`, at: null } : { text: 'Tell Marlow about the three', done: done(), at: marlow() }] : l } })
}
