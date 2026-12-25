/** What the driver says. Placeholders by the world stream until the shop stream's own words are here. */
/** What a place is, in plain words, for the list. */
export const WHAT: Record<string, string> = { home: 'your own front gate', village: 'the village, with the market and the shops', pier: 'the lake and the long pier', log: 'the great fallen tree', greattree: 'the oldest tree of all', grove: 'the forest of giants', mushrooms: 'the hollow of glowing mushrooms', grotto: 'the crystal cave', stones: 'the ring of humming stones', arches: 'the ruined aqueduct', overlook: 'the foot of the ramp to the lookout', lavender: 'the lavender fields', falls: 'the great waterfall', springs: 'the hot springs', windmill: 'the windmill', blossom: 'the pink blossom trees' }
export const NAME = 'The driver'
export const LETTER = 'There is a bell on a post by your gate. It is ours.\nRing it and we come, with cushions. To the village, to the lavender, or anywhere you have been before. A few petals, or a flower. Home costs nothing.\nFrom six till eleven at night. After that we sleep.'
export const LINES = {
  hello: ['You rang. So here we are.'],
  first: 'I pull, you sit. Anywhere that is soft. Where to?',
  come: ['Here we are.', 'Not late. Not early either.'],
  where: ['Where to?', 'Which way today?'],
  off: ['Mind your tail. Off we go.', 'Hold on to something. Not tightly.'],
  poor: 'No petals? Then you can owe me a good story.', flower: 'A flower will do nicely.',
  /** getting off early: % petals are handed back */ back: 'Whoa, then. Here are % petals. You only rode a hedge’s worth.',
  /** a neighbour on the other cushion */ rider: ['Don’t mind me. I only ride along for the cushions.', 'Going my way? Everybody is, sooner or later.', 'I am just a passenger. The one in the hat does all the work.'],
  bye: ['This is my stop. Thank you for the company.', 'I get off here. Mind the step.'],
  mind: ['After you.', 'We can wait. We are good at it.'],
  stop: ['Whoa, then.', 'Right here? Right here.'],
  wake: ['We are there. You snore very politely.', 'Here we are. You missed a good hedge.'],
  arrive: ['Here we are.', 'This is it. Take your umbrella.'],
  short: { overlook: 'My legs stop here. The rest is up the ramp: follow the kites.' } as Record<string, string>,
  way: ['I like this bit.', 'That is a different heron from yesterday.', 'If you smell bread, that is the village thinking of us.', 'Nobody has ever hurried me. A few have tried.'],
  dusk: ['Best light of the day. No charge for that.', 'The lanterns will come on in a moment. Watch.'],
  night: ['The frogs start with the low ones.', 'I know this road with my eyes shut. I will keep them open.'],
}
