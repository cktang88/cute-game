import { CUT_INFO, FORM_INFO, GEM_INFO, METAL_INFO, QUALITY, SETTING_INFO, cutOf, hash, type Detail, type Form, type Gem, type Piece } from './spec.ts'
import { designOf } from './designs.ts'
// Every piece gets a title, the way a painting does, and a line for the card. Same choices, same name.
const GEM_TITLES: Record<Gem, string[]> = {
  quartz: ['A Blush, Regretted', 'What She Meant by It', 'The Second Glass', 'Cheeks, After Stairs', 'Almost an Apology', 'The Nice Aunt', 'Flattered, but No', 'Warm Hands, Eventually'],
  amber: ['Colin at Rest', 'Late, with Honey', 'An Afternoon, Kept', 'The Patient Gnat', 'Colin Considers the Sea', 'Toast', 'Four O\'Clock in October', 'The Slow Yes'],
  amethyst: ['The Interesting Cousin', 'Dusk, but Expensive', 'A Reasonable Grudge', 'One More Chapter', 'Plum and Consequences', 'The Widow\'s Good Mood', 'Opinions After Nine', 'Velvet Weather'],
  aquamarine: ['Cold Feet', 'The Lake, Briefly', 'Swimming Alone', 'A Clear Head', 'Everything but the Ducks', 'Shallow End, Deep Thoughts', 'Low Tide in a Good Coat', 'The Long Way by Water'],
  emerald: ['Envy, Forgiven', 'The Other Side\'s Grass', 'Moss with Money', 'Mind the Nettles', 'A Difficult Green', 'Somebody\'s Inheritance', 'The Hedge Remembers', 'Wild Garlic'],
  moonstone: ['Left the Light On', 'Can\'t Sleep Either', 'The Quiet Guest', 'Milk at Midnight', 'Home Before Two', 'What the Owl Saw', 'Fog, with Manners', 'A Lamp for Later'],
  sunopal: ['The Whole Sunset', 'Last Day of the Holiday', 'Everyone Went Quiet', 'Stay for the End', 'A Fire Seen from the Road', 'Too Much, and Then Some', 'The Good Year', 'Nobody Wanted to Go In'],
  jade: ['Grandmother Was Right', 'Rain on the Pond', 'Tea, Then Business', 'The Garden Behind the Wall', 'Cool Until You Hold It', 'Moss, Educated', 'It Knew You First', 'A Quiet Sort of Luck'],
  pearl: ['A Small Complaint', 'Well, If You Insist', 'The Oyster\'s Side of It', 'Good Morning, Reluctantly', 'One Grain of Sand', 'Somebody Was Patient', 'Best Behaviour', 'The Last Word'],
  seaglass: ['Once a Bottle', 'Forgiven by the Sea', 'Message Not Included', 'All Edges Gone', 'The Tide Brought It Back', 'Ginger Beer, 1 of 6', 'Washed Up, and Well', 'No Hard Feelings'],
  carnelian: ['Stayed Out Late', 'The Ember Kept', 'Signed and Sealed', 'A Warm Coin', 'Robin in January', 'Red Sky, No Hurry', 'The Last of the Fire', 'Brick by the Sea'],
  malachite: ['A Map of Itself', 'Rings, Like a Pond', 'The Long Green Afternoon', 'Counted Twice', 'Moss, Thinking', 'Under the Old Wood', 'Contour Lines', 'Somebody Folded the Hill'],
}
const PAIR: Partial<Record<string, string[]>> = {
  'amber.moonstone': ['Colin and the Moon', 'Stayed Up Too Late'], 'aquamarine.quartz': ['Cold Swim, Warm Towel', 'The First Warm Day'], 'amethyst.quartz': ['Two Sisters, One Coat', 'Gossip at Dusk'],
  'amethyst.emerald': ['The Neighbours\' Hedge', 'Thistle and Pride'], 'aquamarine.emerald': ['The River Decides', 'Reeds, Whispering'], 'amber.emerald': ['Colin in the Garden', 'September, Undecided'],
  'moonstone.sunopal': ['The Changing of the Guard', 'Dawn, Reluctantly'], 'aquamarine.moonstone': ['The Pier at Three', 'Tide Table'], 'amber.sunopal': ['Colin Sees It All', 'The Kitchen, Evening'],
  'amber.quartz': ['Jam, but Nice', 'Breakfast for Two'], 'amber.amethyst': ['Colin at the Opera', 'Honey on a Bruise'], 'amethyst.moonstone': ['The Lamplighter\'s Coat', 'Night, with Buttons'], 'amber.jade': ['Colin in the Bamboo', 'Osmanthus, Late'], 'jade.moonstone': ['The Moon in the Well', 'Two Cups, One Lamp'], 'jade.quartz': ['Peach Blossom, Allegedly', 'Spring, on Good Paper'], 'emerald.jade': ['Old Money, Older Moss', 'Green, and Greener About It'], 'aquamarine.jade': ['Koi, Thinking', 'The River in Its Good Robe'], 'amethyst.jade': ['Wisteria over the Gate', 'The Scholar\'s Bad Habit'], 'jade.sunopal': ['Lanterns, Lit Early', 'The Last Boat Home'],
}
const FORM_NOUN: Record<Form, string[]> = {
  ring: ['Ring for the Wrong Hand', 'Promise, Unspecified'], pendant: ['Something to Fiddle With', 'Heart-Adjacent'], earrings: ['The Pair That Stayed Together', 'Two Sides of It'],
  brooch: ['A Reason to Button Up', 'The Last Word'], circlet: ['Not a Crown', 'Queen of the Garden Gate'], bracelet: ['A Tap on the Wrist', 'Good at Cards'], hairpin: ['It Trembles When She Lies', 'Hold This a Moment'], lock: ['A Hundred Years, Please', 'No Key Was Ever Made'],
  cuff: ['Something in the Ear', 'Heard It First'], clasp: ['Mind the Draught', 'Two Halves of a Coat'], belt: ['Middle of the Matter', 'After a Good Lunch'], anklet: ['You Will Hear Me Coming', 'Dancing, Possibly'], tail: ['What the Tail Said', 'Wags Twice'],
}
const CARD: Record<Detail, string[]> = {
  plain: ['Nothing to hide behind, and nothing hidden.', 'It has said its piece.', 'Quiet, in the way of people who could say more.'],
  leaf: ['Two leaves, leaning in.', 'The leaves were not strictly necessary. Few leaves are.', 'Looks as if it grew there.'],
  wave: ['The line wanders. You let it.', 'Moves a little, if you have had a long day.', 'Somebody\'s river, not to scale.'],
  bamboo: ['Hollow, upright and hard to argue with.', 'It leans, but only to listen.', 'You can nearly hear it, on a windy day.'],
  cloud: ['The cloud is good news. It is taking its time.', 'Something is about to go right.', 'Weather, but on your side.'],
  ginkgo: ['Two leaves off the oldest tree anybody has met.', 'Gold for one week of the year. This is that week.', 'They fall all at once, you know. In an afternoon.'],
  knot: ['The cord goes round and comes home again.', 'Do not try to undo it. That is rather the point.', 'The tassel has opinions about how you walk.'],
  crystal: ['Hold it to your ear. No, it does not. But you did.', 'All points, and no argument.', 'It came out of a hill, and has kept the manners.'],
  moons: ['Thin, half, full, half, thin. It gets there.', 'The full one is slightly off centre. So is the moon.', 'For anybody who has ever lost track of a month.'],
  filigree: ['Best admired up close, by somebody with time.', 'More air than metal, and more patience than either.', 'You will find the small mistake. It is staying in.'],
}
/** What people call it: "large jhumka earrings", "half band", "stacking ring". */
const HOW = { s: 'small ', m: '', l: 'large ', xl: 'statement ' }, sizeOf = (p: Piece) => p.design ? HOW[p.size ?? 'm'] : ''
export function nounOf(p: Piece) {
  const d = designOf(p.form, p.design), f = p.form === 'pendant' ? 'pendant' : FORM_INFO[p.form].label.toLowerCase(); if (!d) return f; const own = NOUN[`${p.form}.${d.id}`]; if (own) return own; const l = d.label.toLowerCase()
  return / (ring|band|earrings)$/.test(l) || l.includes(f) ? l : `${l} ${f}`
}
const NOUN: Record<string, string> = { 'pendant.solo': 'pendant', 'pendant.beads': 'bead necklace', 'pendant.station': 'station necklace', 'pendant.pair': 'two-drop necklace', 'pendant.lavalier': 'lavalier', 'pendant.medal': 'medallion', 'pendant.locket': 'locket', 'pendant.pingan': 'ping an disc', 'pendant.moon': 'crescent necklace', 'pendant.riviere': 'riviere', 'pendant.festoon': 'festoon', 'pendant.collar': 'seed collar', 'pendant.bib': 'bib necklace', 'pendant.choker': 'pearl choker', 'pendant.torc': 'torc', 'pendant.sautoir': 'sautoir', 'ring.stack': 'stacking ring', 'ring.dome': 'dome ring', 'earrings.odd': 'mismatched earrings', 'earrings.leaf': 'leaf earrings', 'earrings.long': 'long drop earrings' }
export function nameOf(p: Piece) {
  const h = hash(`${p.form}${p.metal}${p.stones.join()}${p.detail}${p.cuts?.join() ?? ''}${p.setting ?? ''}${p.finish ?? ''}${p.design ? p.design + p.size : ''}`), uniq = [...new Set(p.stones)].sort()
  if (p.metal === 'grass' && h % 5 === 0) return ['Poor, but Interesting', 'Found, Mostly', 'The Summer We Had No Money', 'Barefoot, by Choice'][(h >>> 4) % 4]
  if (h % 9 === 1) return FORM_NOUN[p.form][(h >>> 4) % 2]
  if (uniq.length >= 3) return ['The Committee', 'Three Guests, One Chair', 'Everyone I Like', 'The Whole Village, on a Good Day'][(h >>> 4) % 4]
  const pair = PAIR[uniq.join('.')]; if (pair) return pair[(h >>> 4) % pair.length]
  const t = GEM_TITLES[uniq[(h >>> 7) % uniq.length]]; return t[(h >>> 4) % t.length]
}
const list = (a: string[]) => a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`
/** "Fine silver ring with pear-cut amethyst, on a lotus seat" */
export function plainName(p: Piece) {
  const n = new Map<string, number>(), word = (i: number) => p.cuts ? `${CUT_INFO[cutOf(p, i)].word} ${GEM_INFO[p.stones[i]].label}` : GEM_INFO[p.stones[i]].label; p.stones.forEach((_, i) => n.set(word(i), (n.get(word(i)) ?? 0) + 1))
  const many = (g: string, k: number) => k < 2 ? / of /.test(g) ? `a ${g}` : g : `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven'][k]} ${/ of /.test(g) ? g.replace(/^(.*?)( of )/, '$1s$2') : /quartz$/.test(g) ? g + 'es' : /jade$/.test(g) ? g.replace(/jade$/, 'jades') : g + 's'}`
  const metal = p.metal === 'grass' ? 'woven' : p.finish === 'old' ? p.metal === 'gold' ? 'old gold' : 'hammered silver' : METAL_INFO[p.metal].label.toLowerCase() + (p.finish === 'kingfisher' ? ' and blue enamel' : '')
  if (p.design === 'pingan') return `${QUALITY[p.quality]} ${sizeOf(p)}ping an disc of ${GEM_INFO[p.stones[0]].label}, on a knotted cord with ${p.metal === 'grass' ? 'woven' : METAL_INFO[p.metal].label.toLowerCase()} beads`
  return `${QUALITY[p.quality]} ${sizeOf(p)}${metal} ${nounOf(p)} with ${list([...n].map(([g, k]) => many(g, k)))}${!p.setting ? '' : p.setting === 'claw' && ['peace', 'gourd', 'bead'].includes(cutOf(p, 0)) ? ', bound in wire' : ', ' + SETTING_INFO[p.setting].phrase}${p.sprig ? ', and white lavender woven round it' : ''}`
}
export const descOf = (p: Piece) => `${plainName(p)}. ${CARD[p.detail][hash(p.stones.join() + p.form) % 3]}`
