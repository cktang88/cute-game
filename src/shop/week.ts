/** What the days of the week are for. Anybody who names a day in passing keeps to it: the ferry on Sundays, Osric's night off, Isolde's Friday, and Fennimore, who leaves on Thursday. */
import { weekday, type Weekday } from '../core/week.ts'
import type { Ctx } from '../core/types.ts'
import { days, type Body } from './folk.ts'
import { PEOPLE } from './people/index.ts'
import type { Ask, Say, Stop } from './people/types.ts'
import { person, S, warm } from './state.ts'
import { news, speak, type Last } from './talk.ts'

interface Turn { say: Say[]; ask: Ask[] }
interface Habit { who: string; on: Weekday; from: number; to: number; /** has it been spoken of yet */ if(): boolean; turns: Turn[]; /** after the last: the last again, or no more */ again?: true }
const story = (id: string) => S.people[id]?.story ?? 0, flag = (id: string, f: string) => !!S.people[id]?.flags.includes(f)
export const HABITS: Habit[] = [
  { who: 'marlow', on: 'Sunday', from: 14, to: 16, again: true, if: () => story('marlow') >= 5, turns: [
    { say: ['Ferry\'s open. Sit there, behind me.', 'Go on, then. I\'m looking at the water.'], ask: [['I still miss the city, some days.', ['...', 'Hm. Said that on the way over, didn\'t you. It can stay out in the middle.', 'You\'ll be a bit lighter getting off. People are.'], 4], ['Nothing. I came to sit.', ['Best sort of passenger.', 'Sable does that. Three crossings and never a word. She tips.'], 3]] },
    { say: ['Mind the edge. In you get.', 'Bit choppy. Say it loud or don\'t say it.'], ask: [['I think I\'m happy here.', ['...', 'Don\'t tell me. Tell that.', 'Hm. Good, though.'], 5], ['I don\'t always know what to say to people.', ['Thirty years, they all said that. Then they talked till the far bank.'], 4]] },
    { say: ['You again. Hop in.', 'Same place? There\'s only the one place.'], ask: [['You say something. I\'ll look at the water.', ['...', 'I was glad when you moved in. There was a light on in that house.', 'Don\'t turn round yet.'], 6], ['Just over and back.', ['Over and back. Right you are.'], 2]] },
    { say: ['Ferry\'s open.', 'Say it or don\'t. I\'ve got till four.'], ask: [['I\'ll just watch the river.', ['Room for two at that.'], 2], ['Has it been busy?', ['Four, today. Can\'t say who. One of them sang.'], 2]] }] },
  { who: 'osric', on: 'Sunday', from: 17, to: 24, if: () => story('osric') >= 4, turns: [
    { say: ['You find me being lit. One is required to sit still for it.', 'I have noticed two things already, and I have not said either of them.'], ask: [['Is one of them the fourth lantern?', ['I am not at liberty to say.', 'happy|It is the fourth lantern.'], 5], ['They look lovely from here.', ['Do they? I have never once seen it from here. I was always holding the match.', 'They do, rather.'], 5]] },
    { say: ['Good evening. I have brought a cushion this week, which I am told is what one does.'], ask: [['Is it easier than last time?', ['I sat on my paws for the first ten. For the rest I forgot to.'], 4], ['May I sit too?', ['Please. It is a bench for being lit on. I should think it takes two.'], 4]] },
    ] },
  { who: 'isolde', on: 'Friday', from: 6, to: 21, if: () => flag('isolde', 'friday'), turns: [
    { say: ['You came. It is Friday, and you came. Stand there.', 'No. The way you were standing before I looked at you.', 'The left foot. You put it down as if it belonged to a friend.'], ask: [['It feels odd.', ['It will feel odd until next Friday. After that the other way will.', 'There. Walk to the wall. Yes. I have nothing to say, and you may take that home with you.'], 8], ['Like this?', ['Less. Less. You are not *acting* a foot.', 'happy|There. That is a person going somewhere.'], 8]] }] },
  { who: 'fennimore', on: 'Thursday', from: 7, to: 21, if: () => flag('fennimore', 'thursday') || person('fennimore').seen.includes('f1'), turns: [
    { say: ['Do not say it, my dear. I can see you being about to say it.'], ask: [['It is Thursday.', ['So it is. The bag is by the door, the hat is on the bag, and there is a pie in the oven.', 'One cannot leave a *pie*.'], 4], ['I wasn\'t going to say anything.', ['happy|Then you are the soul of tact, and I shall go next week.'], 4]] },
    { say: ['I got as far as the gate this morning. It squeaked.', 'So I went back for the oil, and by then it was lunch.'], ask: [['Did you oil it?', ['I did. It is a beautiful gate now. I should hate to go through it and spoil it.'], 4], ['There\'s always next Thursday.', ['There is, my dear. They have been very good about that.'], 4]] },
    { say: ['Nettle asked me today what time I was leaving. She has never asked me the time before.', 'I said that I did not know. She said, "Well, supper is at six."'], ask: [['And are you leaving?', ['It is at *six*, my dear. I should have to eat it standing up.'], 6], ['What was for supper?', ['I shall tell you on Friday.'], 5]] },
    { say: ['I have found out what is wrong with Thursdays, my dear. They come directly before Friday, and on Friday I have customers.'], ask: [['You could unpack.', ['Steady.'], 3], ['Happy Thursday, Fennimore.', ['happy|And to you. It is rather, isn\'t it?'], 4]] }] },
]
/** The routine with one stretch of it changed. The same array each time, since the routine goes by which stop it is. */
const kept = new Map<string, Stop[]>()
function during(key: string, base: Stop[], from: number, to: number, s: Omit<Stop, 'h'>) {
  const had = kept.get(key); if (had) return had; const at = [...base].reverse().find(d => d.h <= to) ?? base[base.length - 1]
  const l: Stop[] = [...base.filter(d => d.h < from), { ...s, h: from }, ...(to < 24 ? [{ ...at, h: to }] : []), ...base.filter(d => d.h > to)]; kept.set(key, l); return l
}
export function setupWeek(ctx: Ctx) {
  const today = () => weekday(ctx.clock.day), over = (id: string, f: (base: Stop[]) => Stop[] | null) => { const was = days[id]; days[id] = () => { const own = was?.() ?? null; return f(own ?? PEOPLE.find(v => v.id === id)!.day) ?? own } }, lit = () => today() === 'Sunday' && story('osric') >= 4
  let n = 0; const ids = new Map<Stop[], number>(), idOf = (b: Stop[]) => { if (!ids.has(b)) ids.set(b, n++); return ids.get(b) }
  over('marlow', b => today() === 'Sunday' && story('marlow') >= 5 ? during('marlow' + idOf(b), b, 14, 16, { at: 'riverbank', do: 'sit' }) : null)
  over('osric', b => lit() ? during('osric' + idOf(b), b, 17, 24, { at: 'pierend', do: 'sit' }) : null)
  over('dorrit', b => today() === 'Friday' && S.did.includes('mi-done') ? during('dorrit' + idOf(b), b, 16, 17.3, { at: 'cottage', do: 'sit' }) : null)
  for (const id of ['wick', 'fennimore']) over(id, b => lit() ? during(id + idOf(b), b, 17, 20.5, { at: 'pier', do: 'look' }) : null) // the rota
  news.push((_, b) => { const q = due(ctx, b); return q ? () => tell(ctx, b, q[0], q[1]) : null })
}
/** One turn on the day, in the order they are written. */
function due(ctx: Ctx, b: Body): [Habit, number] | null {
  const D = Math.floor(ctx.clock.day), h = ctx.clock.hour, q = HABITS.find(q => q.who === b.v.id && weekday(D) === q.on && h >= q.from && h < q.to && q.if()); if (!q || !person(q.who).met) return null
  const was = S.week[q.who]; if (was?.day === D || !q.again && (was?.n ?? 0) >= q.turns.length) return null; return [q, Math.min(was?.n ?? 0, q.turns.length - 1)]
}
async function tell(ctx: Ctx, b: Body, q: Habit, i: number): Promise<Last> {
  const t = q.turns[i], a = t.ask[await speak(ctx, b, t.say, t.ask.map(a => a[0]))], n = a[1].length - 1; await speak(ctx, b, a[1].slice(0, n)); warm(q.who, a[2] ?? 2); S.week[q.who] = { day: Math.floor(ctx.clock.day), n: (S.week[q.who]?.n ?? 0) + 1 }; return { line: a[1][n], n }
}
