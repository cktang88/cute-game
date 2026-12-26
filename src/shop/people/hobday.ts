/** Hobday, a sloth, who drew the map. The words only: what happens is in src/shop/hobday.ts. Plot and voice: docs/refs/almanac.md.
 *
 *  Voice: gives directions to everything, feelings included. Admits to nothing but edges ("That is not on this sheet"). Unhurried, exact, never vague (that is Barnaby), never sorry (that is Osric).
 *  Believes that eleven years have been a longish afternoon, and that everybody at home has had his map and is taking their time over it. Hides that he left his door open.
 *  Nettle counts; Sable rules; neither may explain him. */
import { KEEPER_LOOKS } from '../../critters/index.ts'
import type { Say } from './types.ts'
import type { Bit } from './pell.ts'

export const HOBDAY = { name: 'Hobday', role: 'Mapmaker', note: 'Knows exactly where he is. Has been waiting for somebody else to.', look: KEEPER_LOOKS.hobday }
/** From Nettle. */
export const LETTER = 'There\'s a signpost gone up out past the west woods. It points at another signpost. I\'ve counted three.\nI know the lettering. I\'ve a pair of his gloves on a hook. They\'re not for sale.\nI\'m not asking. I\'m saying there\'s a signpost.'
export const SLIP = 'Amber or a green stone, for something with roots. I drew it four times, and I am sorry about the three. A.F.'
export const PAGE = 'Thursday. Asked. No answer. Perhaps tomorrow.'
/** On the boards. The last row is the first post, once he has been found. */
export const SIGNS = ['THIS WAY', 'as far as the next sign', 'THE NEXT SIGN', 'you are doing well', 'HOBDAY, MAPS', 'in, since noon', 'MOSSWICK', 'one afternoon']

const HI = (h: number) => h < 5 || h >= 21 ? 'You came by the signs, and in the dark. Good. They are all correct in the dark.' : 'You came by the signs. Good. They are all correct.'
export const MEET = (h: number): Bit[] => [
  { say: [HI(h), 'I am Hobday. I drew a map once that was so good that nobody at home ever needed to ask me the way again. I had not looked at that from every side.', 'So I came in here, to see how long it would take them to find me. I left a map of where I would be. They will be along.'], ask: [
    ['When was that?', ['About noon.', 'It has been a longish afternoon. The calendar says eleven years, but it is an old calendar.'], 4],
    ['Are you lost?', ['Lost.', 'That is not on this sheet.', 'I know to the inch where I am. It is only that I am the one person who does.'], 4]] },
  { say: ['There are three white places left on this one. I can point to all three from my chair. But if I went, I should not be where my map says that I am, and that would be the moment that somebody came.'], ask: [
    ['I could go and look.', ['happy|You could. Go straight on at curious. If you come to sensible you have gone too far.', 'Come back by this chair, and tell me what is there, and I shall draw it as you say it.'], 5],
    ['You could leave a note.', ['I did leave a note. It had a map on it.', 'You go, and I will stay in. Tell me what is there, and I shall draw it as you say it.'], 5]] },
]
/** The Root Loom is awake already. */
export const MEET_AFTER = (h: number): Bit[] => [
  { say: [HI(h), 'I am Hobday. I draw maps, and I have been sitting here since noon while people look for me. It has been a longish afternoon.', 'surprised|A little while ago the ground hummed, and all the trees stood up straight. I have had to begin the west side again.', 'Which way did you come?'], ask: [
    ['By the big hoop, with the roots.', ['Then that was you. It is on every old sheet that I own, and on every one of them it is written down as singing.', 'I had pencilled in *quiet*. I shall rub that out. No, I shall let you do it.'], 6],
    ['Straight on, mostly.', ['happy|Straight on, mostly. I have waited a long time for somebody to say that to me.'], 6]] },
  { say: ['There was a box for the hoop. It came by post, addressed to *The Mapmaker*. It has four drawings in it, and a slip. You had better have the slip, since you have done what it asks.'] },
]
export type White = 'face' | 'hills' | 'loom'
/** The three white places: what he asks when you come back, and the two ways to put it. `put` is what he letters on the sheet. */
export const WHITES: Record<White, { step: string; at: string; ask: Say; two: [string, Say[], string][] }> = {
  face: { step: 'See the white place, north-east', at: 'A stone face, as big as a house, looking out over the trees. Hobday will want to know.', ask: 'You have been up in the north-east. There is moss on your knees. What is there?', two: [
    ['A face, asleep.', ['A face, asleep.', 'I hear it at night. I had that down as wind.', 'I shall write *Quietly* on the path, both ways.'], 'Asleep. Quietly.'],
    ['A very large stone.', ['A very large stone.', 'And you stopped, before *stone*. I shall leave a little room beside it, in case it turns out to be something else.'], 'A very large stone, and room']] },
  hills: { step: 'See the white place, south-west', at: 'No hill. Only the shape of one, pressed into the ferns, and still warm.', ask: 'The south-west. I have drawn a hill there four times. Is it a round one, or a long one?', two: [
    ['There isn\'t one.', ['surprised|There is not one.', 'It was there on Monday. I went to the door and drew it.', 'I left off this sheet because of that hill. I thought that it was my hand that had gone.'], 'No hill. See overleaf'],
    ['It has gone for a walk.', ['It has gone for a walk.', '...', 'Then it was a good drawing. All four of them were. I put my pencil down over that hill, and I thought that I had better not be asked again.'], 'Hill, when in']] },
  loom: { step: 'See the white place, west', at: 'Two living trees with a bronze hoop between them, and seven roots strung across it in a tangle. All the trees round it are leaning.', ask: 'And the west? The trees lean on one another, that way. I had always put it down to affection.', two: [
    ['A harp, strung with roots.', ['A harp. On the old sheets it is written down as *singing*.', 'It has not sung this afternoon. I thought that it was being considerate.', 'If it drinks for all of them, and it has stopped, then they are not leaning out of affection. They are thirsty.'], 'Singing, formerly'],
    ['Something that has stopped.', ['Something that has stopped.', 'I have it on nine old sheets, and it says *singing* on every one. I did notice that it was quiet. I thought that it was being considerate.', 'So that is why they lean.'], 'Stopped. Ask why']] },
}
/** All three are in. The box, and the way there. */
export const BOXED: Bit = { say: ['That is all of the white.', 'A box came for that hoop, years ago, addressed to *The Mapmaker*. There is no jewel in it. There are four drawings, and a slip.', 'You go in by the city. Take the road from this chair, bear left at the wall. There is a hill on that road. I did not put it there.'], ask: [
  ['How do I get past a hill?', ['You sing to it. That is on an old sheet as well, in the margin, in somebody else\'s hand.', 'It does not say what. I should begin low.'], 4],
  ['What did they want in the city?', ['To be let in by their shadows, I believe. It is a very quiet way to knock.', 'And if the hill is still asleep, sing to it. That is in the margin of an old sheet, and not in my hand.'], 4]] }

export type Next = 'white' | 'hill' | 'door' | 'roots' | 'stone' | 'jewel' | 'set' | 'turn' | 'left' | 'told' | 'wait'
export const NEXT: Record<Next, (n: string, where: string) => Say> = {
  white: n => `${n} still white. The paper has a mark on it where each one is. Come back by this chair.`,
  hill: () => 'The hill is still on the city road. Stand close to it and sing, low to begin with, and then walk the way that you would like it to go.',
  door: () => 'The city lets you in by your shadow. There is a lamp, and there is a shape on the door. Stand where the one fills the other.',
  roots: () => 'You have the city behind you. The hoop is west of it. Its roots have crossed, and I should take them two at a time, neighbours first.',
  stone: (_, where) => `The slip wants amber, or something green. ${where}`,
  jewel: () => 'You have the stone. Your own bench is straight back along the signs, and then you will know the way better than I do. Any shape that you like.',
  set: () => 'You have the jewel with you. It rides in the little boat, at the hoop. West, past the city.',
  turn: () => 'There is a golden wheel by the hoop. Three times round, on the oldest sheet. It does not say what happens if you stop at two.',
  left: () => 'If they have the map in Mosswick, the magistrate will know. Sable took charge of it. She used to take charge of most things that were flat.',
  told: () => 'You have found it, then. And you have been to see somebody about it. You go very red at the ears just past the truth.',
  wait: () => 'I am in. I have been in all afternoon.',
}
/** The loom goes, and he has heard it. */
export const DONE: Bit[] = [
  { say: ['surprised|I heard the water go up. I had to sit down, and I was sitting down already.', 'The trees have let go of each other. The sheet is finished. I put the last line in while they were still dripping.', 'So now there is nothing that I am in the middle of.'], ask: [
    ['You could go home.', ['It is straight on, and then you bear left at *sorry*. I know the road.', 'But one person ought to come to the other. That was the game. I went, and somebody was to come.'], 5],
    ['It is a beautiful map.', ['It is. That has been the difficulty with them.'], 5]] },
  { say: ['I drew them where I would be. I drew the chair. I drew the other chair.', 'It is a large sheet, and I left it on the table in the court, the right way up. I cannot find the place where it went wrong.', 'Would you see what became of it? The magistrate has charge of flat things.'] },
]
/** At home. `met`: whether that neighbour has been met before. */
export const SABLE_MAP: Bit[] = [
  { say: ['The map. It hangs in the court. I had it framed. It is the finest piece of work that this village has produced, and it is a map of some trees.', 'It has its glass to the wall, on account of the sun.'], ask: [
    ['May I turn it round?', ['You may.', '...', 'surprised|"Here. Come when you like. H."'], 5],
    ['Is there a chair on it?', ['There is a chair. There is another chair beside it, and a kettle, and an arrow.', 'surprised|There is an *arrow*.'], 5]] },
  { say: ['I have admired that sheet for eleven years. I showed it to a bishop. I had "Come when you like" down as the title.', 'It is a summons, and it was served, and nobody appeared. I shall have to write to him. I do not know what one puts.', 'sad|There is a person with a cart who should hear of this before I do any writing.'] },
]
export const NETTLE_TOLD: Bit[] = [
  { say: ['What do you mean, he left a map.', 'He left *gloves*. He went off without his gloves. I thought, well. You don\'t leave your gloves if you\'re coming back, and you don\'t leave them if you\'re not. I went round and round it.'], ask: [
    ['It says, "Come when you like."', ['...', 'I\'d have liked.', 'I\'d have liked that same afternoon.'], 6],
    ['He drew two chairs.', ['Two.', '...', 'I counted those. When it went up in the court. I said to Sable, two chairs, that\'s a lot of chairs for a wood.'], 6]] },
  { say: ['Four offers I\'ve had for them. Nine petals, one was. They\'ve got a ticket on that says *no*.', 'Right. I\'m shutting the cart. You go ahead and see that he\'s in.', 'If I\'m not there I\'ve got lost, and I won\'t have, because there\'s *signs*.'] },
]
/** Nettle comes by the signs. Who says what, in turn: n Nettle, h Hobday. */
export const FOUND: [who: 'n' | 'h', say: Say[], ask?: [string, Say[], who?: 'n' | 'h'][]][] = [
  ['n', ['"Bear left at sorry." There\'s no sorry. There\'s a stump.']],
  ['h', ['That is sorry.']],
  ['n', ['...', 'I went past it twice.', 'These are yours. I\'ve had them under my coat. It\'s a long way, they\'d have got cold.']],
  ['h', ['surprised|You kept them.']],
  ['n', ['I keep everything. Don\'t go making it into something.', 'Put them on, then.']],
  ['h', ['They are warm.', 'I had a sentence ready for whoever it was. I have been over it a good deal this afternoon. It has gone straight off the edge.', 'How long was I?'], [
    ['Eleven years.', ['Eleven years.', '...', 'I did think that it was getting late.']],
    ['A longish afternoon.', ['Eleven years, one month and six days. I\'ve got it in chalk, on the back of the cart.', 'I wasn\'t *counting*. That\'s just what it came to.'], 'n']]],
  ['h', ['I went in to see how long it would take to find me. That is what I said. I said it at the door.', 'I left the door open. I should like that on the sheet, and in ink.']],
  ['n', ['Is that kettle on or isn\'t it.']],
  ['h', ['happy|It has been on since noon.']],
]
export const GIVEN: Say[] = ['This was in with the old sheets. I kept it because it is so badly folded. I think that it is a night, and not a place. You had better have it.']

/** Afterwards, one a visit, round and round. */
export const DAYS: Bit[] = [
  { say: ['She came again on Tuesday. She brought a spoon and took back a different spoon.', 'I have drawn the road a little wider.'] },
  { say: ['I have put Mosswick in the corner. It had been a blank with *home* written on it, and I found that I could not say where the bakery stood.'], ask: [['By the green, on the left.', ['happy|By the green, on the left. I had it on the right. I have been walking home on the wrong side of the green all this time.'], 5], ['You could go and look.', ['I could. It is a day\'s walk, for me, with a night in it.', 'She has offered the wheelbarrow. It has a name, I understand.'], 5]] },
  { say: ['The hill came by. It lay down where I had drawn it, and I sharpened a pencil, and it looked at me, and it got up again.'] },
  { say: ['I had a customer. They wished to know the way to the city.', 'I told them, and they said thank you and went. It took no time at all. I had forgotten that that is how it goes.'], ask: [['Did you mind?', ['You go straight on at *mind*. It comes out quite near *pleased*.'], 5], ['Did they find it?', ['They came back to say so. Nobody has to come back and say so.'], 5]] },
  { say: ['There is fruit on the old one by the stream. It has not had any since I came. I have marked it, and beside it I have written *Ask Bettony*.'] },
  { say: ['The magistrate has written to me. It is four pages, and it begins with "Whereas".', 'It bears left at *sorry* on the third page, and it goes on for some way after that. It must have been a long walk for her.'] },
]
export const BYE: [string, string][] = [['I should be going.', 'Straight on, then, and left at the stump. I shall be in.'], ['Good night, Hobday.', 'Good night. The signs are all correct in the dark.']]
