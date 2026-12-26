/** Pell, a puffin, who keeps the light in the Saltings. The words only: where Pell stands and what is done together is in src/shop/pell.ts. Plot and voice: docs/refs/almanac.md.
 *
 *  Voice: acknowledges everything, once in a conversation with "Received", and that is a warm word. Repeats back the part that matters. Offers you two replies where one would do. Formal as a form and delighted by all of it.
 *  Never says sorry (that is Osric), never sounds like a sailor (that is Marlow), never sarcastic. Believes that the silence was Pell's own doing, and says why, quite reasonably. */
import { KEEPER_LOOKS } from '../../critters/index.ts'
import type { Ask, Say } from './types.ts'

export const PELL = { name: 'Pell', role: 'Keeper of the light', note: 'Asks one question a night. Washes two cups.', look: KEEPER_LOOKS.pell }
export const LETTER = 'To whoever has Bramble House. This is the lighthouse in the Saltings, south, where the river ends. I can see your chimney.\nI ask a question every night, and I have not been answered for seven years. I wonder if you would come and tell me whether the question is all right.\nPlease reply, or come. Either will be received.'
/** In the empty box, from years ago. */
export const SLIP = 'One stone for a ring in a rock, size enclosed. Something that has been in the sea, or looks as though it would like to be. I am sorry about the box, it had a hat in it. A.F.'
export const PAGE = 'Thursday. Asked. No answer. Perhaps tomorrow.'

export interface Bit { say: Say[]; ask?: Ask[]; end?: Say[] }
const HI = (h: number) => h < 5 || h >= 21 ? 'You came at night, when it can be seen. Received. Good evening.' : h < 12 ? 'You came. Received. Good morning.' : h < 17.5 ? 'You came. Received. Good afternoon.' : 'You came. Received. Good evening.'

/** The first time, with the mirror still on its face. */
export const MEET = (h: number): Bit[] => [
  { say: [HI(h), 'I am Pell. I keep the light. It asks a question every night, and it stops to listen for the answer, and there has not been one for seven years.', 'I have gone into whose fault that is, and it is mine.'], ask: [
    ['What is the question?', ['*All well?*', 'I kept it short, so that it would be no trouble to anybody.', 'And on the last night I put a joke after it. It was about a whelk. I have gone over it since, and I believe that it was the whelk.'], 4],
    ['How can it be your fault?', ['It is only *All well?*, and somebody used to say *All well*. Every night, from across the flats.', 'Then one night I put a joke after it. It was about a whelk. There has been nothing since.', 'I have told it again to myself, more slowly. I believe that it was the whelk.'], 4]] },
  { say: ['happy|I am going to ask you something, and you may say yes, or you may say not today. Would you like some tea?'], ask: [
    ['Yes, please.', ['happy|Yes, *please*.', 'There are two cups. The other one is for the other light. It has been a very clean cup for seven years, and I do not think that it would mind.'], 5],
    ['Not today.', ['Not today. So there is to be another day. I had not dared to count on that.', 'I will wash the other cup all the same. It is for the other light. I wash it every evening, in case.'], 5]] },
  { say: ['Would you come up and look at it with me? You may say that you would, or that you would, but slowly. There are fifty-two steps.'], ask: [
    ['I would.', ['happy|You would. I will go up first, then. I like to be there when somebody arrives.']],
    ['I would, but slowly.', ['happy|Slowly. That is how I do it. I will go up first, and that way we shall get there together.']]] },
]
/** The first time, but the mirror is standing already: the story backwards. */
export const MEET_AFTER = (h: number): Bit[] => [
  { say: [HI(h), 'I am Pell. I keep the light. It asks *All well?* every night, and for seven years nobody has said a word to it. I had put it down to a joke of mine, about a whelk.', 'surprised|Then the sea came in at ten past, with somebody\'s hat on it, and I looked across the flats, and the other light was standing *up*.', 'Was that you? You may say yes, or you may say that you would sooner not be thanked.'], ask: [
    ['Yes, that was me.', ['happy|That was *you*.', 'I have known for a long time that it was only a mirror. One knows one\'s own hand. I did not bring it up. It was very good company, and it never once interrupted.'], 6],
    ['I would sooner not be thanked.', ['happy|Then I shall only tell you that it is a fine evening for somebody, and leave it lying about where you might find it.', 'I did know that it was only a mirror. One knows one\'s own hand. But it was very good company.'], 6]] },
  { say: ['This belongs with it. It came by post for the ring in the rock, years ago, with a slip. He is sorry about a hat.'] },
]
/** On the gallery, before the light is turned. */
export const UP: Bit = { say: ['Here it is. It weighs four tons, and it will move for the tip of one wing. You put a paw next to mine, and we lean.', 'Each time round it comes to one place, and there it asks. Stop it for me where it wants to stop.'] }
/** It is stopped, and the two of you look along it. */
export const LOOK: Bit[] = [
  { say: ['There. That is where it asks.', 'I have never looked along it with anybody. What do you see?'], ask: [
    ['Something round, in the sand.', ['Something round, in the sand. You have seen it as well.', 'I had wondered whether you would, and I had wondered whether I should say so first.'], 4],
    ['A mirror. It has fallen on its face.', ['On its face. Yes. You have put it more plainly than I ever have.'], 4]] },
  { say: ['It stood there and shone back at me. It had my hand exactly, only a little late. I knew in the second year. One knows one\'s own hand.', 'I did not bring it up. It was very good company, and it never once interrupted.'], ask: [
    ['Were you lonely?', ['...', 'I had two questions ready for whatever you said, and neither of them goes with that one.', 'Yes. I think that is the answer. Yes, I was.'], 6],
    ['It could be stood up again.', ['surprised|Stood *up* again.', 'I had only ever thought about what I ought to have said to it. I had not thought about its feet.'], 5]] },
  { say: ['This came for it, years ago, by post, for the ring in its heart. The box is empty now. There is a slip in with it. He is sorry about a hat.', 'happy|I will be here. I know that I am always here, but today I will be here on purpose.'] },
]
export type Next = 'climb' | 'turn' | 'panes' | 'hand' | 'dig' | 'stone' | 'jewel' | 'set' | 'raise' | 'wait'
/** What there is to do, whenever you ask. `n`: how many. `where`: where the stone is found. */
export const NEXT: Record<Next, (n: string, where: string) => Say> = {
  climb: () => 'The light is at the top of the stair, and the stair is round the outside. Fifty-two steps. I will be up there when you are.',
  turn: () => 'Lean on the great light until it wants to stop, and then let it. I will lean as well.',
  panes: n => `It has lost some of its silver. ${n} still lying out on the flats. They shine, if you walk towards the sun.`,
  hand: () => 'You have a piece of it with you. If you hand it up, it will know where it goes. It has had the gap in mind for seven years.',
  dig: () => 'There is a golden wheel beside it that used to turn it, and the sand has come up over that. A few good digs would do it.',
  stone: (_, where) => `There is a ring in its heart, and the slip asks for something that has been in the sea. ${where}`,
  jewel: () => 'You have the stone. Now it wants to be a jewel, any sort that you like, at your own bench. I am looking forward to not knowing what it will be.',
  set: () => 'You have the jewel with you. It goes in the empty ring, in the heart of the mirror. You may say something when you put it in, or not.',
  raise: () => 'All that it wants now is turning. It goes round by the golden wheel, until it can see the sky.',
  wait: () => 'I ask when it gets dark, a little after eight. There is a seat for two up here. It has always been a seat for two.',
}
/** The mirror is up, and it is still day. */
export const ASKED: Bit = { say: ['surprised|The sea came in at ten past. I have written it down twice, once for the time and once because I liked it.', 'I am going to ask the question tonight, as usual. Would you sit with me? You may say yes, or you may say that you will see.'], ask: [
  ['Yes. I will be here.', ['happy|You will be here. I will wash both cups.'], 4], ['I will see.', ['You will see. So shall I, if it is not too bright. Eight, or a little after.'], 3]] }

/** The evening. Before the light comes to its place. */
export const ALLWELL: Say[] = ['It is coming round. I do not look, as a rule. I find that I listen better.', 'All well. That is what I ask. I ask it as a question.']
/** After one small light has gone up and come down, far inland, twice. */
export const NOTMINE: Say[] = ['surprised|That is not my hand.', 'surprised|That is not my hand at *all*.']
export const WHOSE = (osric: boolean): Ask[] => [
  osric ? ['That is Osric, on our pier.', ['Osric. On your pier.', 'Twenty-two lights, and the ninth one damp. I have written that down every night for seven years. I did not know that it was *Osric*.']] : ['That is the pier, at home.', ['Your pier. Twenty-two lights, and the ninth one damp. I have written that down every night for seven years.', 'So there was somebody under it.']],
  ['What did it say?', ['It said, *All well.*', 'happy|And then it said it again, more politely.']]]
export const RECEIVED: Say[] = ['Received.', '...', 'happy|Would you like some tea? I am asking you. I was not asking the other cup.']
export const GIVEN: Say[] = ['There is a page I should like you to have. I have kept it for a long time, and tonight I looked at it, and it was only a page.']

/** Instead of the letter for somebody who was going to live there, once she comes on Fridays. */
export const SHE_CAME: Bit = { say: ['There is somebody on the bench by the cottage on Fridays, from a little after four. I wave with the whole arm, so that it arrives.', 'I had her down as *not yet*. I have crossed out the *not*, and that left *yet*, so I had to begin a new line.'] }
export const NOT_YET: Bit = { say: ['There was a letter once, for somebody who was *going* to live in the cottage. I sent it back, so that she should have the address.'], ask: [['Did she ever come?', ['Not yet. I air the room on Fridays.', 'I say *not yet*. You will have noticed that I say it about most things. I have turned out to be right about one of them.'], 5], ['Who was it for?', ['I do not read what is not for me. It had a very neat hand, and it had been carried a long way by somebody who runs.'], 4]] }
/** Afterwards, one a visit, in this order, and then round again. */
export const DAYS: Bit[] = [
  { say: ['The pier was late last night. Four minutes. Then it answered three times over, and I believe that the third one was an apology.', 'I have never been apologised to by a lantern. I sat down.'] },
  { say: ['I have told it the whelk again.'], ask: [['What did the pier say?', ['There was a very long pause. Then the lantern went up, and it stayed up, and it shook.', 'happy|I looked that up, and it is laughing.'], 5], ['Can I hear it?', ['You can hear it. You may laugh, or you may say that you will think about it.', 'A whelk goes to a dance. It is asked whether it came alone. It says, no, I came in a hurry.', '...', 'It is better with a lamp.'], 5]] },
  { say: ['I washed two cups this morning, and both of them had been used. I stood there with the cloth for some time.'] },
  NOT_YET,
  { say: ['The boats float twice a day now. I say good morning to them when they go up, and again when they come down, and it does not seem to be too much.'] },
  { say: ['There is a stair out there that is only there if you are patient with it. I am patient, but I am not a good shape for stairs.'] },
  { say: ['You asked me how I am. You did not say it, but you have the face for it.', 'happy|I am well. All of it. I went through it this morning from the top.'] },
]
export const BYE: [string, string][] = [['I should be going.', 'You should be going. You will be coming back, too. I have put both of them down.'], ['Good night, Pell.', 'Good night. I have had two of those today, and I am going to use the other one tomorrow.']]
