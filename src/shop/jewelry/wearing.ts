/** Several pieces at once, one for each place there is: what the neighbours say about it, and the row in the mirror. */
import { adorn } from '../../critters/index.ts'
import type { CritterLook, Ctx } from '../../core/types.ts'
import type { Body } from '../folk.ts'
import type { Ask, Say } from '../people/types.ts'
import { did, dressIn, h, person, S, warm, wornAll } from '../state.ts'
import { news, speak, type Last } from '../talk.ts'
import { calm } from './worn.ts'
import { decode, PLACES, PLACE_OF, type Place } from './spec.ts'

interface Word { who: string; /** from how many pieces on */ from: number; say: Say[]; ask: Ask[] }
/** Each of them mentions it once and then lets you be. */
export const WORDS: Word[] = [
  { who: 'isolde', from: 3, say: ['Stand there. No, there. I am counting.', 'My grandmother said: put on everything you own, look in the glass, and take one thing off.', 'She never said which. She died wearing nine rings.'], ask: [['Which would you take off?', ['None of them. I wanted to see whether you would ask.'], 4], ['I like all of it.', ['happy|Then stop holding your elbows in. Let it be looked at.'], 4]] },
  { who: 'dorrit', from: 4, say: ['I heard you before I saw you. You *jingle*.', 'It\'s good, I\'m not complaining, I could sort letters to it.'], ask: [['Is it too much?', ['For what? It\'s a valley. We\'ve got one road and you\'re the best thing on it.'], 3], ['Listen.', ['happy|Oh, do the left one again.'], 3]] },
  { who: 'marlow', from: 5, say: ['Hm.', 'Heron does that. Picks up one shiny thing, then another. Then he can\'t take off.'], ask: [['I can still take off.', ['I\'ll watch from here.'], 3], ['Is that a compliment?', ['It\'s a heron.'], 3]] },
]
const TITLE: Record<Place, string> = { ears: 'On the ears', head: 'On the head', neck: 'Round the neck', chest: 'On the chest', waist: 'Round the waist', wrist: 'On the wrist', paw: 'On the paw', ankle: 'On the ankle', tail: 'On the tail' }
async function tell(ctx: Ctx, b: Body, q: Word): Promise<Last> { const a = q.ask[await speak(ctx, b, q.say, q.ask.map(a => a[0]))], n = a[1].length - 1; await speak(ctx, b, a[1].slice(0, n)); did('many-' + q.who); warm(q.who, a[2] ?? 2); return { line: a[1][n], n } }
export function setupWearing(_ctx: Ctx) {
  calm.on = !new URLSearchParams(location.search).has('test')
  news.push((ctx, b) => { const q = WORDS.find(q => q.who === b.v.id && !S.did.includes('many-' + q.who) && wornAll().length >= q.from); return q && person(q.who).met ? () => tell(ctx, b, q) : null })
  adorn.row = (ctx: Ctx, L: CritterLook, changed: () => void) => {
    const mine = [...new Set([...ctx.inventory.all().map(i => i.id), ...wornAll()])].flatMap(id => { const p = decode(id); return p ? [{ id, at: PLACE_OF[p.form] }] : [] }), out: [string, HTMLElement][] = []
    for (const at of PLACES) { const l = mine.filter(m => m.at === at); if (!l.length) continue
      const w = h('div', 'chips'), chip = (id: string, text: string) => { const b = h('button', '', text); b.type = 'button'; b.setAttribute('aria-pressed', String((S.jewels?.[at] ?? '') === id)); b.onclick = () => { Object.assign(L, dressIn(at, id)); changed() }; w.append(b) }
      chip('', 'None'); for (const m of l) chip(m.id, ctx.items.get(m.id).name); out.push([TITLE[at], w]) }
    return out
  }
}
