/** Six small stories, and how one comes upon them without looking: what a neighbour says of it, what they are heard muttering, and what lies in the road. The machinery is in ../threads.ts. */
import type { Ask, Say } from './types.ts'
export interface Told { say: Say[]; ask: Ask[] }
/** `mutter`: over their head as you come by, while it is this story's day. `bit`: told in the words of people/asides.ts instead, under that name. */
export interface Teller { who: string; mutter: Say; bit?: string; told?: Told }
export interface Thread { id: string; tellers: Teller[]; /** the thing in the road: what E says, and what one finds */ prompt: string; found: string }

/** In this order, one new one a day. No neighbour stands in two that follow one another. */
export const THREADS: Thread[] = [
  { id: 'kite', prompt: 'Pick up the kite\'s tail', found: 'A kite\'s tail with five bows, and no kite. The wind comes from Kite Overlook, in the north.', tellers: [
    { who: 'dorrit', mutter: 'It\'s *windy* up there today. It\'s only windy up there.', told: { say: ['You know the hill, north, right up, Kite Overlook, there\'s *always* wind, and there\'s a crate with cloth in it, and string, and sticks, and anybody can, it\'s for anybody.', 'I go past it with the post. I\'ve never stopped. I look at the crate, and then I\'ve gone past it.'], ask: [
      ['I could make one.', ['Would you? Make it *red*, then I\'d see it from the round, I\'d see it from nearly everywhere.', 'And I\'d know that somebody was standing still up there. I\'d like that. I\'d run past ever so quietly.'], 6],
      ['Why don\'t you stop?', ['I did, once, I held the string, and it pulled, and I ran after it. That\'s the wrong way round, isn\'t it.', 'You try. You\'re good at standing.'], 6]] } },
    { who: 'nettle', mutter: 'There it goes again. Red. No string on it.', told: { say: ['There\'s a crate up at Kite Overlook. Cloth, sticks, string. Nobody minding it.', 'I went to see who was taking things out. Nobody was. That\'s worse.'], ask: [
      ['May one take some?', ['It says so on the lid. I didn\'t believe it either.', 'Take the string. The string\'s good.'], 5],
      ['Did you make one?', ['I counted the sticks.', '...', 'It went up. Don\'t tell the cart.'], 7]] } }] },
  { id: 'scent', prompt: 'Look at the little bag', found: 'A small linen bag, tied for lavender and quite empty. "Steam room", says the label. Barnaby will know, up at the Steaming Terraces.', tellers: [
    { who: 'barnaby', mutter: 'Two towels. Um. Yes. Two.', bit: 'room' },
    { who: 'bettony', mutter: 'And there he sits, outside his own door.', told: { say: ['Have you been up to the Terraces, pet? There\'s a steam room there with a lock on it, and Barnaby hangs towels out by the door every evening, as if there was going to be somebody.', 'Would you ask him about it? He\'ll not bring it up himself. He\'ll say um, and then he\'ll talk about the water.'], ask: [
      ['Who locked it?', ['Isolde, pet, and I\'m sure she had a reason. She\'s always got a reason. Has she got a nose, though? It\'s never smelled of anything in there.', 'You ask him first. It\'s his door.'], 5],
      ['I\'ll ask him.', ['Will you? And you\'ll let him get to the end of the sentence? There\'s usually something in it, if you wait.'], 6]] } }] },
  { id: 'tune', prompt: 'Pick up the record sleeve', found: 'An empty sleeve. "One waltz", it says, and on the back: "The same waltz". Somebody has added, in pencil: "Three notes would do. Try the Listening Stones."', tellers: [
    { who: 'isolde', mutter: 'And one, two, three. The same three.', bit: 'waltz' },
    { who: 'wick', mutter: 'It goes round, and then there\'s a, there. That\'s the worn bit.', told: { say: ['Isolde\'s record, have you heard it, there\'s a place in it where it\'s worn, and it goes, it sort of trips. I wait for it now. I\'d miss it.', 'She turned it over, to give that side a rest. It\'s the same waltz on the back. Sorry. It isn\'t funny. It\'s a bit funny.'], ask: [
      ['Somebody could put a tune there.', ['Yes. That\'s, yes. Only it would have to be made up, and I\'d only make it tick.', 'The Listening Stones are good for that. You knock on them and they, sorry, they answer. Three notes, or so. You could start with three.'], 7],
      ['Does it bother you?', ['No. It\'s the one thing in the village that\'s late in the same place every time.', 'But I\'d like to hear another one. You can make one up at the Listening Stones. I went. I only made it tick.'], 7]] } }] },
  { id: 'pictures', prompt: 'Look at the page', found: 'A page out of a sketchbook. "Would somebody draw me my field? I have only ever seen it from inside. I." The book is at Blossom Walk, on a blanket.', tellers: [
    { who: 'fennimore', mutter: 'Eleven arches. I am *nearly* sure that it was eleven.', told: { say: ['I have sold the Aqueduct twice, my dear, and described it so beautifully that both of them wept.', 'I have never been. Suppose that I went, and it was *small*? But there is a sketchbook lying on a blanket at Blossom Walk, for anybody at all, and if you were to draw me the thing, then I could look at it sitting down.'], ask: [
      ['I\'ll draw it for you.', ['Would you? Begin with something easy, at the Walk. I believe that the blossom holds quite still.', 'And draw what is there, my dear, not what I said. I shall be brave.'], 7],
      ['You sold it?', ['To two very happy people. They have not been either.', 'That is why I should like to see it first. The book is at Blossom Walk. It has a pencil in it.'], 6]] } },
    { who: 'tilly', mutter: 'She has never seen it from up there.', told: { say: ['Isolde has never seen her field.', 'Not from above. She is always in it.', 'There is a sketchbook at Blossom Walk. It is for anybody.'], ask: [
      ['I could draw it for her.', ['Start with the blossom. Then her field.', 'happy|Do not hurry it. She will look for a long time.'], 7],
      ['Why not take her up there?', ['Her knee.', 'So the hill must come to her.'], 7]] } }] },
  { id: 'moths', prompt: 'Look at the jar', found: 'A jar with its lid off, and inside it a little gold dust that still shines. The label says "Lamplight Hollow. Bounce first. Then wait for dark."', tellers: [
    { who: 'osric', mutter: 'One does hope that there was something to sit on.', bit: 'dim', told: { say: ['May one trouble you with an old worry? At the very *back* of Glimmer Grotto there is a passage. It is the only part of the place that does not glitter.', 'Somebody used to go in, of an evening, with a small box of tools. I stood at the mouth of it once and asked whether they were quite all right in there, and a voice said that it was not so bad.', 'sad|I did not go in after them. I had not brought a lantern, you see. I have thought about it a good deal since.'], ask: [] } },
    { who: 'sable', mutter: 'It lit. Nobody can prove who was standing on it.', told: { say: ['There are caps in Lamplight Hollow as wide as a table. If one is jumped upon, it lights, and it stays lit.', 'I mention it as a matter of general knowledge.'], ask: [
      ['Did you jump on one?', ['I was standing on it. It was lower than it looked. There was a second time, for comparison.', 'Go back after dark, when it has been lit for a while. It is not the only thing there that shines. I would take the jar.'], 8],
      ['What is it for?', ['I had assumed that it was for nothing. Then I stayed until dark, and it had visitors.', 'There is a jar in the Hollow. It stands open. I draw no conclusion, but you might.'], 7]] } }] },
  { id: 'floats', prompt: 'Look at the bit of net', found: 'A corner of net with a brass hook on it, and nothing on the hook. That is Marlow\'s knot. Marlow will know what hung there.', tellers: [
    { who: 'marlow', mutter: 'Six hooks. Hm.', bit: 'lent' },
    { who: 'bettony', mutter: 'I always had the kettle on by the fourth.', told: { say: ['Have you seen that line of Marlow\'s, pet, down on the bank? Six hooks, and nothing on any of them?', 'I used to look out of that window of an evening and count, and by the fourth I\'d have the kettle on. I still look. Isn\'t that silly?'], ask: [
      ['What hung on them?', ['You ask Marlow, pet. It\'s not mine to tell. You\'ll get about nine words, but they\'ll be the right ones.'], 6],
      ['It isn\'t silly.', ['happy|Isn\'t it? Well. Then I\'ll go on doing it.', 'But do go and ask, will you? Marlow would never say that anything was missing.'], 7]] } }] },
]
