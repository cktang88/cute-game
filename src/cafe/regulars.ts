import { valley } from '../core/valley.ts'
import { person } from '../shop/state.ts'
import { ORDERS, type Order } from './orders.ts'
import { C } from './state.ts'
/**
 * Regulars. What somebody orders moves on when their own story does, and two people who have something to settle take the same table.
 * It only ever follows what the player has already been told (person(id).story counts the steps heard), so nothing is given away.
 * First drafts in the shop stream's voices; theirs to correct.
 */
interface Turn { /** steps of their story heard */ at: number; kind?: Order['kind']; milk?: boolean; /** the day it changes */ ask: string; ok: string; /** and from then on, if the order itself is different */ then?: string[] }
const TURNS: Record<string, Turn[]> = {
  tilly: [
    { at: 4, ask: 'Coffee, with milk. And a pencil, if there is one. I am writing a long letter.', ok: 'Good. That is page one.' },
    { at: 5, ask: 'Coffee and milk. Make it weak. That is how Maud takes it, and I am getting used to the idea.', ok: 'Very weak. She will have opinions about it. Good.', then: ['The usual. Mine, not Maud\'s.', 'Coffee and milk. The mill is noisy today. I came out so that I can hear it from here.'] }],
  osric: [
    { at: 4, milk: true, ask: 'Might I have milk in it? I am not on duty on Sundays now, and I thought that I might begin to look like somebody who is not.', ok: 'Oh. It is softer. I could have been having it like this for fourteen years.', then: ['With milk, please. I no longer need it to keep me up. I find that I simply like it.', 'A coffee with milk, if I may. I am told I sit very well.'] }],
  bettony: [
    { at: 4, milk: false, ask: 'D\'you know, pet, I don\'t think I like milk in it, either. I\'ve never once asked myself. Give it me black.', ok: 'There. *That\'s* mine. That\'s nobody\'s idea but mine.', then: ['Black, pet. Turns out that\'s what I like. Fancy finding out now.', 'Black, and I\'ll take my time over it. The chutney can mind itself.'] }],
  nettle: [
    { at: 4, ask: 'Coffee, black. I\'ll have it sitting down. I\'m told you can sit on a chair without owning it.', ok: 'Right. It\'s a coffee, and it\'s a chair. I\'m only looking.' },
    { at: 5, milk: true, ask: 'Coffee. With milk. Don\'t look at me. I\'ve had a word with myself about the price.', ok: 'That\'s better by more than it cost. I\'m not saying it twice.', then: ['With milk. Put it down as a business expense.', 'Coffee and milk. I\'ve stopped counting the beans. I counted them from over there.'] }],
  fennimore: [
    { at: 3, kind: 'coffee', milk: false, ask: 'The plain one today, if you would be so good. Coffee. No theatre. One does get tired of theatre.', ok: 'It tastes of coffee. How very restful.', then: ['Coffee, plain. There is no need to describe it to me.', 'The plain one, my dear. I find I can be seen with it.'] },
    { at: 5, kind: 'matcha', milk: true, ask: 'The green, my dear, and put it on my account. I have an account. One does, when one lives somewhere.', ok: 'Exquisite. And it is a very short walk home.', then: ['The green, with all the theatre. On the account.', 'My usual, my dear. I leave Thursday, so do let us have it today.'] }],
  dorrit: [
    { at: 4, milk: true, ask: 'Can I have milk in it? I\'m going to sit down for this one. Somebody asked me if I ever slow down.', ok: 'I sat for eleven minutes. Eleven. And nothing happened to anybody.', then: ['With milk, the slow one. I\'ve put you last on the round, so I can stop.', 'Milky coffee. I\'ve got, no. I\'m not going to look what I\'ve got.'] }],
  marlow: [
    { at: 4, ask: 'Coffee. Milk. And nobody\'s to make a speech.', ok: 'Hm. Quiet, here. I like it quiet.' },
    { at: 5, ask: 'Coffee, milk, good and strong. I\'ve got passengers.', ok: 'That\'s good for the steering, that.' }],
  barnaby: [
    { at: 5, milk: true, ask: 'Could I have it with the milk in? I\'ve finished the poem. I don\'t know what people drink when they\'ve finished.', ok: 'Oh. It\'s like a cloud got in. I\'m not going to write that down.', then: ['With the milk again, please. I\'m, um. I\'m between poems.', 'The green one with the milk. I thought about it on the way. I didn\'t think about anything else.'] }],
  isolde: [
    { at: 4, ask: 'Green, and promptly. Somebody is practising her arms, and I do not want to miss it going wrong.', ok: 'Good. It has a better line than she has. Do not tell her.' },
    { at: 5, milk: true, ask: 'With milk. I am told that one may sit down and still be in the room.', ok: 'It is soft. I did not use to allow soft.', then: ['With milk. I am no longer strict about tea. Only about everything else.', 'The green, with milk. I shall sit where I can see the green.'] }],
  sable: [
    { at: 4, ask: 'The green, with milk. The court slept until nine, and is not used to it.', ok: 'Upheld. Unanimously. There is only me.' },
    { at: 5, kind: 'coffee', milk: true, ask: 'I shall try the coffee. With milk. I have been wrong about something before, and it did me good.', ok: 'Reversed, on appeal.', then: ['The coffee again. A precedent has been set.', 'Coffee, with milk. I shall hear no arguments for the other side.'] }],
  wick: [
    { at: 3, ask: 'The same, please. Not too hot. I\'m fine. I\'m, sorry. Nobody asked.', ok: 'Thank you. It helps, having something to hold.' },
    { at: 5, ask: 'Can I have it hot? Properly hot? I\'m waiting for somebody, and he\'s always late, so it\'ll have cooled by then.', ok: 'It\'s still too hot. That\'s all right. I\'ve got time.', then: ['Hot, please, with milk, he said he\'d come and meet me. He\'s late. It\'s *lovely*.', 'A coffee with milk, please. The clock\'s right, did you see? I keep looking.'] }],
}
const key = (id: string, t: Turn) => `${id}:${t.at}`
/** What they will ask for today. */
export function orderOf(id: string): Order {
  const base = ORDERS[id], past = (TURNS[id] ?? []).filter(t => t.at <= person(id).story); if (!past.length) return base
  const now = past[past.length - 1], fresh = !C.told.includes(key(id, now)), from = [...past].reverse().find(t => t.then), o: Order = { ...base }; for (const t of past) { if (t.kind) o.kind = t.kind; if (t.milk !== undefined) o.milk = t.milk }
  if (from) { o.ask = from.then!; o.usual = undefined } if (fresh) { o.ask = [now.ask]; o.usual = undefined; o.ok = [now.ok]; o.art = now.ok; o.odd = base.odd; o.news = key(id, now) } return o
}

// ---------------------------------------------------------------- two at one table
export interface Pair { id: string; two: [string, string]; when: () => boolean; /** who (0 or 1), and what */ lines: [0 | 1, string][] }
const st = (id: string) => person(id).story
export const PAIRS: Pair[] = [
  { id: 'chess', two: ['barnaby', 'sable'], when: () => st('barnaby') >= 5, lines: [[0, 'Is it, um. Is it my move?'], [1, 'It has been your move for some time.'], [0, 'I brought a bishop. In my pocket. I didn\'t like to start without you.'], [1, 'Hm.'], [1, 'That was approval. I am told that it is hard to tell.']] },
  { id: 'chair', two: ['nettle', 'marlow'], when: () => st('nettle') >= 4, lines: [[0, 'Is it being kept dry?'], [1, 'It\'s in a boathouse.'], [0, 'That\'s not what I asked.'], [1, '...It\'s got a blanket on.'], [0, 'Good. Right. Good.']] },
  { id: 'colander', two: ['fennimore', 'nettle'], when: () => st('fennimore') >= 4, lines: [[0, 'And how is my colander?'], [1, 'My colander. In your suitcase.'], [0, 'I could be packed in four minutes, you know.'], [1, 'Not with my corks in there you couldn\'t.']] },
  { id: 'sandpaper', two: ['wick', 'marlow'], when: () => st('marlow') >= 4, lines: [[0, 'I brought you a, it\'s only sandpaper. The fine sort. It\'s not *for* anything.'], [1, 'What would I want with that.'], [0, 'Nothing. No. Nothing at all.'], [1, 'Leave it on the table, then.']] },
  { id: 'light', two: ['osric', 'sable'], when: () => st('osric') >= 5 && st('sable') >= 2, lines: [[0, 'I believe that we have both been up rather late, on the same nights, for some years.'], [1, 'The court declines to say where it was at two in the morning.'], [0, 'Quite so. Might one ask whether it saw a light?'], [1, 'It did. It was obliged to you.']] },
  { id: 'back', two: ['isolde', 'tilly'], when: () => st('isolde') >= 4, lines: [[0, 'Your back.'], [1, 'I am sitting down.'], [0, 'One sits with it, too.'], [1, 'Better?'], [0, 'No. Keep it.']] },
  { id: 'nothing', two: ['dorrit', 'wick'], when: () => st('wick') >= 5, lines: [[0, 'Nothing for you again. You haven\'t had one from the city all week.'], [1, 'No. He\'s, he\'s at home. He\'s putting a hinge on backwards.'], [0, 'That\'s the best nothing I\'ve ever delivered.']] },
  { id: 'batch', two: ['bettony', 'osric'], when: () => st('bettony') >= 5, lines: [[0, 'I\'ve put one by for you, love. The small batch. It\'s dreadful.'], [1, 'Might one ask how dreadful?'], [0, 'You could hang a door on it.'], [1, 'You are very kind. I had been worried.']] },
  { id: 'frog', two: ['sable', 'wick'], when: () => valley.has('fountain'), lines: [[0, 'I have been re-reading your report. "Cause unknown, possibly a frog."'], [1, 'You signed it.'], [0, 'I did. I should do so again.'], [1, 'Oh. That\'s, thank you. I\'ve kept a copy. I\'ve kept three.']] },
]
/** Who would sit down with this one, if anybody: first those with something to say, then those who have said it. */
export const partners = (id: string) => { const l = PAIRS.filter(p => p.two.includes(id) && p.when()), new_ = l.filter(p => !C.told.includes('pair:' + p.id)); return [...new_, ...l.filter(p => !new_.includes(p))].map(p => ({ pair: p, who: p.two[0] === id ? p.two[1] : p.two[0], news: new_.includes(p) })) }
