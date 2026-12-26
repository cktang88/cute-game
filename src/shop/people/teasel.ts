/** Teasel, a dormouse, who lives between the Old Mother's roots and is awake one day in seven. The words only: the room and the visits are built in src/play, which keeps the count.
 *
 *  Voice: slow, warm, exact about Tuesdays and vague about everything else. Drops off in the middle ("...") and picks up somewhere further on. Never sorry for herself: she finds the rest of you rather hectic.
 *  What only she can say: seven years of Tuesdays is one year. For her the last Long Evening was a year ago, Ansel left two months ago, and nobody has been sad for very long. */
import { valley } from '../../core/valley.ts'
import { MOTHS } from '../../play/moths.ts'
import { S } from '../state.ts'
import type { CritterLook } from '../../core/types.ts'
import type { Ask, Say } from './types.ts'

export const TEASEL = { name: 'Teasel', role: 'Tuesdays', note: 'Awake on Tuesdays. Has opinions about the other days, all of them second hand.', look: { species: 'mouse', base: '#c98f5a', belly: '#f6e6cc', accent: '#a86f42', eyes: '#2a1c14', size: 0.82, fluff: 1, scarf: '#6f8f7a' } satisfies CritterLook }
/** What the door says when it is not Tuesday; `n` days to go. */
export const ASLEEP = (n: number) => n === 1 ? 'A card on the door: "Tuesdays." That is tomorrow. Somebody inside is snoring.' : `A card on the door: "Tuesdays." That is in ${n} days. Somebody inside is snoring.`
/** Tuesday, and this week's visit has been made. */
export const AGAIN = 'She has gone to look for the other slipper. It may take until next Tuesday.'
/** Goes in the post on the first Tuesday that the player is free to walk about. Lead id 'tuesday'. */
export const LETTER = { id: 'tuesday', title: 'At home on Tuesdays', who: 'Teasel', letter: 'Whoever you are, you walked past my door in the week, and I heard you in my sleep. You have a nice heavy step.\nI am the small green door between the roots of the Old Mother, the big tree. I am in on Tuesdays. The rest of the week I am in as well, but I am asleep.', step: 'Knock at the door in the big tree' }

export interface Visit { say: Say[]; ask: Ask[]; /** the last of it, whatever was answered */ end: Say[] }
const mended = (w: Parameters<typeof valley.has>[0]) => valley.has(w), evening = () => S.did.includes('evening'), home = () => S.did.includes('kettle') || S.tale.done.includes('kettle')
/** The week's news, offered as answers. Only what has really happened. */
const NEWS: [() => boolean, Ask][] = [
  [() => home(), ['There was a letter from Ansel.', ['Already? He was here two months ago. He oiled that hinge.', '...', 'My months. I do forget. I expect that it was longer for him.'], 4]],
  [evening, ['They held the Long Evening.', ['happy|I *thought* somebody was dancing. The cups were walking along the shelf.', 'I had a whole dream about a fiddle.'], 4]],
  [() => mended('fountain'), ['The fountain is running again.', ['Is that what it is? I dreamt that somebody had left a tap on, and I was so cross with them.'], 3]],
  [() => mended('wheel'), ['The waterwheel is turning.', ['Oh, good. I sleep better with a wheel going. I had been putting it down to age.'], 3]],
  [() => mended('footbridge'), ['The little bridge has its middle back.', ['Oh, that went last year. They told me it would take a week.'], 3]],
  [() => MOTHS.tuesday > 0, ['You have moths at the door now.', ['Two, dear. They take it in turns to sit nearest. I leave them the good end of the lintel.', 'happy|I went out in my slippers and looked at my own door. I had it down as green. It is *very* green.'], 5]],
  [() => MOTHS.grotto > 0, ['There is a light at the back of the Grotto.', ['Is there? I had a cousin who went in there on a Tuesday. She said that it was very like bed.'], 4]],
  [() => S.sold > 0, ['I opened a stall.', ['A stall. On a green, with people. On purpose.', 'I should like to see that, if it is ever on a Tuesday.'], 3]],
  [() => true, ['It rained, I think. Mostly nothing.', ['happy|Mostly nothing. That is what I always hope to hear.'], 3]],
]
const NOTHING: Ask = ['Nothing worth waking up for.', ['That is what the tree says, every time. And then a branch comes down.'], 3]
/** The two newest things that she has not been told, in the order that matters. `told` holds the first words of each. */
export const gossip = (told: string[]): Ask[] => { const l = NEWS.filter(([ok, a]) => ok() && !told.includes(a[0])).map(n => n[1]); return [...l, NOTHING].slice(0, 2) }

export const VISITS: ((told: string[]) => Visit)[] = [
  told => ({
    say: ['surprised|Oh. You are awake as well.', 'Come in, come in. Mind the slipper, there is only the one. I am Teasel. I do Tuesdays.', 'The rest of them I sleep through. I tried a Wednesday once, when I was young. It was very bright, and everybody wanted something.', 'So. What have I missed?'],
    ask: gossip(told),
    end: ['It is so kind of you to say it slowly.', 'There is a cup here somewhere that would do for you. I will have found it by next Tuesday. I look in my sleep.'] }),
  told => ({
    say: ['There you are. It is only a moment since you left, and you have had a whole *week*. You look it, dear.', 'I found your cup. It was in the bed.', 'I was reckoning up while the kettle boiled. They tell me it is seven years since the fiddle on the green. Seven years of Tuesdays, do you know what that comes to?'],
    ask: [['One year.', ['One year. So I was never very worried. One does not hold a party every year, I thought. People get tired.', 'Then I heard how quiet you had all gone, and I thought, oh. They have been doing the other days as *well*.'], 6], ['I\'d need a pencil.', ['It comes to one. I had one year of it, and the rest of you had seven.', 'I should have come out and said something. But it was always nearly Wednesday.'], 6]],
    end: ['You will tell me what happens, won\'t you? I do like to be told things in order.', 'Next Tuesday, I am going to ask you about Wednesdays. Bring what you know.'] }),
  told => ({
    say: ['I have the kettle on, and I have both slippers. It is a good week.', 'Now. Wednesdays. Start at the beginning. What do they do with the light?'],
    ask: [['It comes in low, over the water.', ['Over the water. ... Oh, that is much better than what I had. I had it coming up through the floor.'], 6], ['It\'s much like Tuesday.', ['happy|Is it? Then I have been missing nothing, or I have been missing the lot.'], 6]],
    end: [...(told.length ? ['I have been telling the tree what you tell me. It is a slow listener too.'] : []), 'I have had a thought, and I am a little frightened of it. I think that I might stay up.', 'Not tonight. I shall need a run at it. Come next Tuesday, late in the day, and see that I do not nod off.'] }),
  () => ({
    say: ['I am up. I have had four cups of something, and I can hear my own ears.', 'I have put a chair outside the door, and the blanket on the chair. You need not wait with me. I wanted somebody to *know*.', 'If I am asleep in it tomorrow, do not wake me. If I am not, then come and stand there a minute, so that I am sure.'],
    ask: [['I\'ll come by in the morning.', ['In the *morning*. Listen to you. As if there were one every day.'], 8], ['You\'ll be all right.', ['I expect so. It is only a Wednesday. People have them all the time.'], 8]],
    end: ['Go on, dear. I have to concentrate.'] }),
]
/** The morning after the fourth visit: she is on the chair outside her door from six until noon, once. Her last scene; after it she is at home on Tuesdays as before, and says one of LATER. */
export const WEDNESDAY: Visit = {
  say: ['surprised|It came in low. Over the water. You *said*.', 'And then all the birds went off at once, and not one person came out to complain.', '...', 'A small one with a post bag ran past and shouted "Morning, Teasel." How does she know my name?'],
  ask: [['Everybody knows your name.', ['Do they? I have been so quiet.', 'happy|Well. That is a nice thing to find on a Wednesday.'], 10], ['What do you think of it?', ['It is a lot. I should not want one every week.', 'happy|But I am very glad to have met it.'], 10]],
  end: ['I am going to close my eyes now, and it will be Tuesday, and you will tell me the rest.'] }
export const LATER: Say[][] = [['There you are. I had a dream with a Wednesday in it, and I knew my way about.'], ['Sit, sit. I have warmed your cup. What did I miss?'], ['I heard you go by on, what is it, the one after. Friday. You were humming.'], ['I am thinking of trying a Saturday. Not yet. I am only thinking.']]
