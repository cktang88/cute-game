/** The first two minutes: somebody comes to you. And afterwards, whenever you are following nothing: who to go and see. Machinery in ../hail.ts. */
import type { Ask, Say } from './types.ts'
/** Dorrit, out of breath. */
/** Beside you, waiting to be asked. */
export const WAIT = 'There you are. Have you got a minute?'
export const CALL = ['Wait. Wait, wait. Bramble House?', 'It is, isn\'t it? Hold on, I\'m nearly there.']
export const HAIL = (met: boolean): { open: Say[]; ask: Ask[]; middle: Say[]; ask2: Ask[] } => ({
  open: met ? ['There you are. I\'ve been to your door, and round the back of it, and then all the way here, and that\'s two minutes I haven\'t got, so I\'ll be quick.'] : ['It\'s you. It *is* you, isn\'t it? You\'re who\'s got Bramble House. I\'ve been to your door twice, and you\'d gone.', 'I\'m Dorrit. I\'m the post. I ought to have said that first.'],
  ask: [['Is there a letter for me?', ['Not on paper. It\'s only me. I\'m the letter.'], 2], ['Is something wrong?', ['Yes. Well. A bit of everything is.'], 2]],
  middle: ['Seven years ago we had a wet spring, and in one week we lost the little bridge, and the waterwheel, and the mill, and the fountain, and the lamps up the lanes. One *week*. And nobody\'s mended any of it, and nobody\'s said why.', 'They\'ll all tell you it\'s fine. You ask them. It isn\'t *fine*, I run round it twice a day.'],
  ask2: [['Where would I start?', ['The little bridge, by the lake. It\'s got two ends and no middle. The planks went down the river and got stuck, I can show you on your map, I go past them every single day.', 'If you pulled them out they\'d fit. I\'m nearly sure they\'d fit.'], 3],
    ['Why me?', ['Because I shouted, and you stopped. Nobody *stops*.', 'It\'s the little bridge, by the lake, I\'d start there. It\'s got two ends and no middle, and the planks are all stuck down the river. I\'ll put them on your map.'], 4]],
})
/** What is the matter, as a clause that anybody can use, and who to see about it. */
export const MATTER: Record<string, { who: string; id: string; what: string }> = {
  footbridge: { who: 'Dorrit', id: 'dorrit', what: 'the little bridge by the lake has lost its middle' },
  'order-osric': { who: 'Bettony', id: 'bettony', what: 'there is a paper of Ansel\'s pinned up on the green, under the notices' },
  wheel: { who: 'Nettle', id: 'nettle', what: 'the waterwheel by the big bridge has stopped' },
  fountain: { who: 'Wick', id: 'wick', what: 'the fountain on the green has run dry' },
  mill: { who: 'Tilly', id: 'tilly', what: 'the mill has not turned for seven years' },
  bell: { who: 'Wick', id: 'wick', what: 'the big bell is sitting on the floor of its tower' },
  lamps: { who: 'Osric', id: 'osric', what: 'there is not one lamp lit along the lanes' },
  'order-nettle': { who: 'Nettle', id: 'nettle', what: 'there is a page in Ansel\'s book with somebody\'s name on it, and it wants jade' },
  'order-isolde': { who: 'Bettony', id: 'bettony', what: 'there is one page left in Ansel\'s book, and it wants white lavender' },
  evening: { who: 'Tilly', id: 'tilly', what: 'the lanterns go up on the green tonight' },
  kettle: { who: 'Dorrit', id: 'dorrit', what: 'there is a letter come for you' },
}
const Up = (s: string) => s[0].toUpperCase() + s.slice(1)
export const POINT: Record<string, (who: string, what: string) => Say> = {
  tilly: (who, what) => `Go and see ${who}. ${Up(what)}.`,
  osric: (who, what) => `I was asked to mention, if I should happen to see you, that ${what}, and that ${who} would be so very glad of a word. And now I have seen you, and I have mentioned it.`,
  bettony: (who, what) => `Have you been to see ${who} yet, pet? Only, ${what}, and I said to them, I know just the one to ask, and I meant you. I hope that\'s all right?`,
  nettle: (who, what) => `${who} wants a word. ${Up(what)}. That\'s two people who\'ve told me, and I\'ve told you.`,
  fennimore: (who, what) => `A piece of news, my dear, and I shall not charge. ${Up(what)}. If I were you I should go and see ${who} before anybody else thinks of it.`,
  dorrit: (who, what) => `Have you seen ${who}? You should go and see ${who}, because ${what}, and I\'ve been past twice today, and nobody\'s *doing* anything.`,
  marlow: (who, what) => `${Up(what)}. ${who} could use a hand.`,
  barnaby: (who, what) => `Somebody wanted you. It was, um. ${who}. Because ${what}. I said it to myself all the way here, so that I wouldn\'t lose it.`,
  isolde: (who, what) => `You have two good legs. Take them to ${who}. ${Up(what)}.`,
  sable: (who, what) => `It has been brought to my attention that ${what}. ${who} brought it. I do not mend things, but you may.`,
  wick: (who, what) => `Could you, sorry, are you busy? It\'s ${who}. It\'s only that ${what}, and I\'ve been trying not to look at it, and it isn\'t working.`,
}
/** When it is their own trouble, and they have told you about it before. */
export const OWN: Record<string, Say> = {
  footbridge: 'It\'s still got no middle, the bridge. The planks are where they were, down the river, I looked this morning.',
  'order-osric': 'You did have a look at that bit of paper, pet? On the board on the green, right at the bottom, under the others.',
  wheel: 'That wheel\'s still stuck. Above the big bridge. There\'s two logs in it, I counted.',
  fountain: 'It\'s the sluices. At the Aqueduct. There\'s three, and they\'re only, they\'re not heavy. I just can\'t.',
  mill: 'No wind today either.',
  bell: 'It\'s still on its quilt. I went up and looked. I didn\'t touch it, I just, I looked.',
  lamps: 'I walked back along the lane last night, and I am sorry to say that it was exactly as dark as I left it.',
  'order-nettle': 'If you\'re going up to the Grotto for that jade, it wants the notes. Not a hammer.',
  'order-isolde': 'It\'s white lavender for that last page, pet. Put some in next to daisies, and then you\'ve just to wait and see, haven\'t you?',
  evening: 'The green. Tonight. When the lanterns are lit.',
  kettle: 'It\'s from *him*. It\'s in my bag. I\'ve had my hand on it all day so it wouldn\'t fall out.',
}
