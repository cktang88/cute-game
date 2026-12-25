/** Finding Barnaby (docs/refs/valley-mends.md, `lost`). He followed a heron. The machinery is in ../lost.ts. */
import type { Ask, Say } from './types.ts'
/** The poem, page by page, going to pieces as the mist comes down. Each says where he went next. */
export const PAGES: { prompt: string; title: string; lines: string[]; sig: string }[] = [
  { prompt: 'Look at the kettle', title: 'Under the cup, by the kettle', lines: ['*The heron, being mostly patience,*', 'He went over. Just now. It was him, I know his legs. He\'s gone down towards the little bridge.', 'Back for tea.'], sig: 'The kettle is still warm. There is one cup out.' },
  { prompt: 'Take the page', title: 'Caught in the rope of the bridge', lines: ['*The heron, being mostly patience, does not use bridges.*', 'I did. It was very good. I said thank you to it.', 'He\'s going along the lake. He keeps just in front, which I think is him being polite.'], sig: '' },
  { prompt: 'Take the page', title: 'Stuck to a reed', lines: ['*The heron, being*', 'It\'s all going a bit white. I can\'t see his legs now, only where they were.', 'I think he wants the big trees. I\'ll just catch him up, and tell him it\'s all right about the spring.'], sig: '' },
  { prompt: 'Take the page', title: 'Face down in the grass', lines: ['*The*', 'Found him. He\'s standing very still, in the roots of the, it\'s fallen over. The big one.', 'I\'m going to go up quite close and not sneeze.'], sig: '' },
]
/** From far off, now and then. */
export const VOICE = ['Hello?', 'It\'s only me.', 'Don\'t come if you\'re busy.', 'I\'m, um. I\'m by a tree.', 'It\'s all right. I\'ve got my hat.']
/** Told on the spot. `name` is what he takes to be your name. */
export const FOUND = (name: string) => ({
  hello: [`surprised|Oh. Hello${name ? `, ${name}` : ''}.`, 'Is that you, with the light? I thought it was the moon, and then I thought, it\'s *walking*.'] as Say[],
  first: [['Are you hurt?', ['It\'s only the foot. It went one way and I went the other.'], 4], ['Everybody has been looking for you.', ['For me? Why, what\'s happened?', '...', 'Oh. *I\'m* what\'s happened.'], 4]] as Ask[],
  middle: ['It was a branch.', 'I followed it the whole way here, and I went up to it, and I told it everything that I\'d been going to say to him, since that spring. And then I went a bit closer, and it was a branch.', '...', 'sad|I didn\'t shout. I thought, if I shout, and nobody comes, then I\'ll know.'] as Say[],
  then: [['I came.', ['...', 'Yes. You did. You\'ve got burrs all up you.'], 8], ['Can you walk, if we go slowly?', ['I\'m very good at slowly.'], 6]] as Ask[],
  go: 'You go in front, with the light. I\'ll, um. I\'ll do the feet.' })
/** On the way home: how far along, what he says, what you may answer, what he says to that. */
export const WALK: { at: number; say: string; reply: string; back: string[] }[] = [
  { at: 7, say: 'Is it this way? I\'d have gone the other way.', reply: 'It is this way.', back: ['Right. Good. You see, that\'s how it happened.'] },
  { at: 27, say: 'I told the branch about the second line. It was very good about it.', reply: 'What did it say?', back: ['Nothing. That\'s how I thought that it was him.'] },
  { at: 47, say: 'Somebody\'s banging on something. Can you hear? Somebody\'s having a nice evening.', reply: 'That\'s Wick, with a saucepan. It\'s for you.', back: ['...', 'It\'s very loud, for Wick.'] },
  { at: 68, say: 'Was anybody cross?', reply: 'No. They were all out looking.', back: ['*All* of them?', 'Isolde doesn\'t like the damp.'] },
  { at: 88, say: 'There\'s a light. There\'s a whole row of them.', reply: 'Those are Osric\'s.', back: ['I\'ve never seen them from this side.', 'I\'ll have to tell him. They *work*.'] },
  { at: 108, say: 'I can hear the lake. I know where I am now. I\'m by the lake.', reply: 'How is the foot?', back: ['It\'s stopped being a foot. It\'s just warm.'] },
  { at: 124, say: 'I said thank you to this bridge, on the way out.', reply: 'I know. I read it.', back: ['You *read* them? All of them?', 'Were they all right?'] },
]
export const WAITING = ['I can\'t see you. I can see the light, though.', 'I\'ve stopped. I thought that I\'d say.', 'Is that you? Or is it another branch?']
/** At the bridge. `name` is your real one: it is the first time that he gets it right. */
export const HOME = (name: string) => [
  'bettony|surprised|There he is. There he is, look, he\'s *walking*, and who\'s got the blanket? I\'ve got the blanket.', 'barnaby|Sorry. Sorry, everybody. It was a branch.', 'dorrit|I went past that tree *twice*. Why ever didn\'t you shout?', 'barnaby|I didn\'t like to.',
  'wick|There\'s meant to be a bell for this. You ring it, and people walk towards it. I had, it was only a saucepan.', 'barnaby|happy|I heard it. I walked towards it.', 'bettony|And there were lamps up all the lanes, once, pet, d\'you remember? I can\'t think when we stopped.',
  'sable|It is your move.', 'barnaby|sad|I know. I\'m sorry. Did I lose?', 'sable|No. I have sat across from an empty chair since four o\'clock. I found that I objected to it.', 'sable|Give me your arm. The other one. I shall walk you up the hill, and you need not think of anything to say.',
  `barnaby|happy|Thank you for coming out${name ? `, ${name}` : ' with the light'}.`]
export const LETTER = 'Barnaby\'s not come home, pet. His door\'s open, and nobody has seen him since the green, and look at it out there, you can\'t see your own feet.\nWould you go up to the Terraces and see if he\'s left word? Dorrit\'s doing the lanes. I\'ve put a lamp in the window, so there\'s something to walk to.'
