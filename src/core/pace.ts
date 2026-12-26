/**
 * One thing at a time. Whatever wants to make itself known without having been asked for (a letter, a neighbour's mutter, something left in the road) asks here first:
 *   if (pace.may('post')) ...        true for whoever has the turn. Ask again as long as it is on offer; who has not asked for three seconds has given the turn back
 * At most one new beginning in about eight minutes of play, none while something is under way, none in the three minutes after an ending. What waits, waits without a word.
 * What the player finds, picks up or asks for by themselves never asks here; it only starts the clock (leads.ts tells). Real seconds of play, not hours of the valley; nothing is saved: a new sitting starts with room for one.
 */
export const GAP = 480, AFTER = 180, BUSY = 150, HOLD = 3, /** the post comes last: at the start and after a night, what lies at the door or stands at the gate has this long to speak first */ LAST = 12
const NEVER = -1e9
let t = 0, began = NEVER, ended = NEVER, moved = NEVER, holder = '', asked = NEVER, dawn = 0
export const pace = {
  /** Tests count what comes and when; they play days in seconds. */
  on: typeof location !== 'undefined' && !/[?&]test\b/.test(location.search),
  /** taken along, in a talk, a rod in hand, or a few steps from what one is after. Set by main's leads. */ busy: null as null | (() => boolean),
  /** Room for something new, whoever brings it. */
  get free() { return !pace.on || t - began > GAP && t - ended > AFTER && t - moved > BUSY && !pace.busy?.() && !pace.holds.some(f => f()) },
  /** Somebody is waiting for something the player is about to make: added by whoever has guests. */ holds: [] as (() => boolean)[],
  /** `asked`: the player has walked up and is talking, so only the two clocks count. */
  may(who: string, asked_ = false): boolean {
    if (!pace.on) return true; if (asked_) return t - began > GAP && t - ended > AFTER
    if (who === 'post' && t - dawn < LAST) return false
    if (holder && holder !== who && t - asked < HOLD) return false
    if (holder === who && t - asked < HOLD ? t - began <= GAP : !pace.free) { if (holder === who) holder = ''; return false } // what is already on offer may stay while one is busy, until something else has begun
    holder = who; asked = t; return true
  },
  /** There would be room, and nobody else has the turn: for what lies far away and does not mind waiting. Takes no turn. */
  room: (who: string) => !pace.on || (!holder || holder === who || t - asked >= HOLD) && (t - began > GAP && t - ended > AFTER),
  began() { began = t; holder = '' }, ended() { ended = t }, moved() { moved = t },
  /** After a night there is room again. */
  slept() { began = ended = moved = NEVER; dawn = t }, tick(dt: number) { t += dt },
  /** For the test and the dev panel. */
  reset() { t = 0; dawn = -LAST; began = ended = moved = asked = NEVER; holder = '' }, state: () => ({ t, began: t - began, ended: t - ended, moved: t - moved, holder }),
}
