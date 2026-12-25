/** What Marlow and Barnaby have to say about fishing. The rod, the water and the log are in src/fish. */
import { fishLog, FISH } from '../fish/log.ts'
import type { Ctx } from '../core/types.ts'
import type { Body } from './folk.ts'
import type { Ask, Say } from './people/types.ts'
import { did, person, S, warm } from './state.ts'
import { news, speak, type Last } from './talk.ts'

interface Bit { id: string; who: string; if(): boolean; say(): Say[]; ask: Ask[]; then?(): void }
const largest = () => FISH.find(f => (fishLog.of(f.id)?.best ?? 0) >= f.cm.max * 0.8), freed = () => FISH.reduce((n, f) => n + (fishLog.of(f.id)?.freed ?? 0), 0), was = (id: string) => S.did.includes('fish-' + id)
export const BITS: Bit[] = [
  { id: 'rod', who: 'marlow', if: () => fishLog.total >= 1 && !fishLog.rod, then: () => { fishLog.rod = true },
    say: () => ['You\'ve got wet sleeves. Caught something, then.', 'Here. That\'s mine. The old one. Goes in any water that\'s deep enough, river, lake, I\'m not fussy and nor is it.'],
    ask: [['Don\'t you use it?', ['I stand there and hold it. Bit unfair on it, really.', 'Have it as long as you like. Come and say what you got.'], 5], ['I\'ll look after it.', ['It\'s a stick with a string on. Look after yourself.', 'Three different ones, mind, before you call it fishing. One\'s just luck.'], 5]] },
  { id: 'three', who: 'marlow', if: () => fishLog.kinds >= 3,
    say: () => ['Three sorts, I hear. Heron told me.', 'That\'s fishing, that is. You can say you\'ve been.'], ask: [['What do I get?', ['Get? You get up early.', 'happy|No. Go on. Well done.'], 6], ['There must be more down there.', ['There\'s one I\'ve been looking at for nine years. I\'m not telling you where. He\'d never forgive me.'], 6]] },
  { id: 'big', who: 'marlow', if: () => !!largest(), say: () => { const f = largest()!; return ['surprised|How long?', `${Math.round(fishLog.of(f.id)!.best)}. A ${f.name.toLowerCase()}, that size.`, 'Hm. I\'d have said it was a boot.'] }, ask: [['I can show you with my paws.', ['Everybody\'s paws are longer than their fish.', 'I believe you, though.'], 5], ['It looked at me.', ['They do, the old ones. You\'re meant to look back.'], 5]] },
  { id: 'let', who: 'barnaby', if: () => freed() >= 1, say: () => ['Somebody told me that you put one back. In the water. On purpose.', 'I keep a, um, a list of who\'s been seen. Which fish, and how they looked. Could I put yours in?'], ask: [['It looked relieved.', ['*Relieved.* Yes. I\'ll put that first.', 'I had the page just here. It was, it\'s all right. It\'ll be somewhere damp.'], 5], ['It was about this big.', ['Oh, that\'s a good size to be.', 'I\'ve written it on my paw, so that I can\'t leave it anywhere.'], 5]] },
  { id: 'let6', who: 'barnaby', if: () => was('let') && freed() >= 6, say: () => ['I found the page. The one with your fish on it. It was in the hot spring, so it\'s mostly blue now.', 'But there are more of them coming up to look at me than there were. I think that they\'ve been talking.'], ask: [['What do they say?', ['It\'s mostly "oh". They\'ve got the mouth for it.'], 6], ['I\'ll keep putting them back.', ['happy|Would you? I\'ll keep losing the page.'], 6]] },
]
export function setupFish(ctx: Ctx) { news.push((_, b) => { const q = BITS.find(q => q.who === b.v.id && !was(q.id) && q.if()); return q && person(q.who).met ? () => tell(ctx, b, q) : null }) }
async function tell(ctx: Ctx, b: Body, q: Bit): Promise<Last> { const say = q.say(), a = q.ask[await speak(ctx, b, say, q.ask.map(a => a[0]))], n = a[1].length - 1; await speak(ctx, b, a[1].slice(0, n)); did('fish-' + q.id); warm(q.who, a[2] ?? 2); q.then?.(); return { line: a[1][n], n } }
