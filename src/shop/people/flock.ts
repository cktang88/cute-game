/** The seven sheep that were lent for one night. The words only; where and when is in src/shop/flock.ts. Plan: docs/refs/almanac.md, "The downs". */
import type { Say } from './types.ts'

/** Pell named them after the replies. `at` is the place on the hare that each keeps short, in the drawing's metres; `up`: when you lift it over your head; `in`: when it is in the fold. */
export const SHEEP: { name: string; at: [number, number]; up: string; in: string }[] = [
  { name: 'Not Today', at: [-14.3, 8], up: 'It has turned round so that it is not looking at you. That takes some doing, from up there.', in: 'It stands in the fold with its back to the gate. It is in, all the same.' },
  { name: 'Perhaps', at: [13, -5], up: 'It is not against it. It would like that to be noted.', in: 'It goes in ten steps, and then has to think. Ten steps were enough.' },
  { name: 'After You', at: [21, -8.5], up: 'It looks back over its shoulder the whole way, in case somebody else would care to be first.', in: 'Nobody else was there to go first. It has gone in with its eyes shut.' },
  { name: 'In a Minute', at: [2, 6], up: 'It has not got up. You have taken it lying down.', in: 'It lies down in the warm corner as though it had been there all along.' },
  { name: 'Pardon', at: [16, 14.5], up: 'It has put its nose in your ear, and is waiting for you to say it again.', in: 'You have to tell it twice that this is the fold. It comes back to hear the second one.' },
  { name: 'Thank You', at: [-17, -8], up: 'It has eaten something out of your bag. You will never find out what.', in: 'It takes a mouthful of the gate, and goes in.' },
  { name: 'Yes', at: [19.6, 7], up: 'The smallest of them. It weighs about as much as being asked.', in: 'It goes in at a run. It does everything at a run, and then sleeps.' },
]
/** Pell, once you have been among them. */
export const LENT: { say: Say[]; ask: [string, Say[]][] } = { say: ['You have met the seven. They are lent. They came for one night, to take the long grass off the hill before the scrubbing, and they were to go home in the morning.', 'I go out at seven every evening, and I ask them, "Would you like to come in, or would you rather not?" They have always chosen the second. If somebody were to carry in two or three, I believe that the rest would want to know what they were missing.'], ask: [
  ['What are their names?', ['Not Today, Perhaps, After You, In a Minute, Pardon, Thank You, and Yes.', 'They are the replies. One likes to hear them, now and then.']],
  ['Have you tried not asking?', ['surprised|Not *asking*?', 'I have not got the arms for that. You have. I saw you come over the hill, and I thought, *arms*.']]] }
/** At the fold, at seven. */
export const SEVEN: Say[] = ['You are here. Received. It is seven o\'clock, and I am going to ask them.', 'Would you like to come']
/** The same, to somebody who has not been up to the light yet. */
export const NEW: Say = 'Good evening. I am Pell. I keep the light, and at seven o\'clock I come and ask the sheep something. You are in time for it.'
export const YES: { say: Say[]; ask: [string, Say[]][] } = { say: ['surprised|They said *yes*.', 'I had not got to the question.'], ask: [
  ['All seven of them.', ['All seven. {last}', 'happy|I am going to hold the gate a little longer. I know that they are in. I have wanted to hold it for a long time.']],
  ['You could still ask it.', ['happy|I could. I will ask it tomorrow at seven, and they may say what they like, because now I know that they are not cross.', '{last}']]] }
/** Who came last: the first of these that was not in the fold already. [index in SHEEP, what Pell says] */
export const LAST: [number, string][] = [[2, 'After You was last. It looked at me, and I said, after *you*, and it went.'], [4, 'Pardon was last. It had gone in, and it came out again, so that I would say it twice.'], [3, 'In a Minute was last. I counted. It was a minute.'], [0, 'Not Today was last. It went in backwards, so as not to have agreed to anything.']]
/** The first time that you walk among them. */
export const FIRST = 'Seven sheep, as white as the chalk, and nobody with them. Below the hill a fold stands open, with clean straw in it. Somebody still expects them of an evening.'
/** At home, before and after. */
export const AT_HOME: Record<string, { before: Say[]; after: Say[] }> = {
  bettony: { before: ['Have you seen our sheep out there, pet? The seven? They were only lent. It was for one *night*.', 'I left the yard gate open for them. I still do it, I go down last thing and I leave it open. You get into the way of it.'], after: ['They went in, then. Of their own accord? Oh, that\'s nice. That\'s all you want.', 'happy|I shut the yard gate last night, pet. I stood there with my hand on it, and I thought, well, that\'s them settled.'] },
  sable: { before: ['Seven sheep were lent to the Saltings, for one night. The form is still open.', 'I do not like an open form. I look at it on Sundays.'], after: ['The form for the sheep is closed. *Returned: no. In: yes.* There was no box for it, so I drew one.', 'smug|It is a very good box.'] },
}
