/** What the driver says. Placeholders by the world stream until the shop stream's own words are here. */
export const NAME = 'The driver'
export const LETTER = 'There is a bell on a post by your gate. It is ours.\nRing it and we come, with cushions. To the village, to the lavender, or anywhere you have been before. A few petals, or a flower. Home costs nothing.\nFrom six till eleven at night. After that we sleep.'
export const LINES = {
  hello: ['You rang. So here we are.'],
  first: 'Sit anywhere that is soft. Say where, and we will be there by and by.',
  come: ['Here we are.', 'Not late. Not early either.'],
  where: ['Where to?', 'Which way today?'],
  off: ['Mind your tail. Off we go.', 'Hold on to something. Not tightly.'],
  poor: 'No petals? Then you can owe me a good story.', flower: 'A flower will do nicely.',
  mind: ['After you.', 'We can wait. We are good at it.'],
  stop: ['Whoa, then.', 'Right here? Right here.'],
  wake: ['We are there. You snore very politely.', 'Here we are. You missed a good hedge.'],
  arrive: ['Here we are.', 'This is it. Take your umbrella.'],
  short: { overlook: 'My legs stop here. The rest is up the ramp: follow the kites.' } as Record<string, string>,
  way: ['I like this bit.', 'That is a different heron from yesterday.', 'If you smell bread, that is the village thinking of us.', 'Nobody has ever hurried me. A few have tried.'],
  dusk: ['Best light of the day. No charge for that.', 'The lanterns will come on in a moment. Watch.'],
  night: ['The frogs start with the low ones.', 'I know this road with my eyes shut. I will keep them open.'],
}
