/** Every bread and bake. Salt, butter, sugar and eggs are always in the larder; what is listed is what has to be fetched. */
export type Form =
  | 'boule' | 'batard' | 'baguette' | 'rye' | 'tin' | 'brioche' | 'focaccia' | 'plait' | 'flat' | 'steamed' | 'melon' | 'soda'
  | 'tart' | 'pie' | 'galette' | 'crumble' | 'turnover' | 'scone' | 'muffin' | 'knot' | 'handpie' | 'mooncake' | 'honeycake' | 'sponge' | 'danish' | 'financier' | 'biscuit' | 'pudding' | 'jar' | 'shengjian' | 'cong' | 'lotus'
/** The hand work, in order. `prove` leaves the board: you go and do something else. */
export type Work = 'mix' | 'knead' | 'prove' | 'shape' | 'score' | 'plait' | 'press' | 'fill' | 'lay' | 'lattice' | 'bake'
export interface Recipe {
  id: string; name: string; group: 'bread' | 'bake' | 'jar'; form: Form
  /** items it always takes */ needs: Record<string, number>
  /** any fruit or nut: how many kinds at most, how many of each, and whether it can be left out */ fill?: { kinds: 1 | 2; each: number; free?: boolean; only?: string[] }
  /** how many come out of one go */ makes: number
  /** petals for the work, on top of what went in, each */ work: number
  /** hours under the cloth; it waits for as long as you like after that */ prove?: number
  steps: Work[]
  /** told by a neighbour once so many bakes have been sold */ after?: number; who?: string
  desc: string
  /** known from the start, or how it is come by, in plain words */ start?: true; how: string
}
const r = (id: string, name: string, group: Recipe['group'], form: Form, needs: Recipe['needs'], makes: number, work: number, steps: Work[], desc: string, how: string, x: Partial<Recipe> = {}): Recipe => ({ id, name, group, form, needs, makes, work, steps, desc, how, ...x })
const LOAF: Work[] = ['mix', 'knead', 'prove', 'shape', 'score', 'bake']
const NUTS = ['hazelnut', 'walnut', 'chestnut']
export const RECIPES: Recipe[] = [
  r('country', 'country loaf', 'bread', 'boule', { flour: 2 }, 1, 14, LOAF, 'Three things and an afternoon.', 'You know this one.', { start: true, prove: 1.5 }),
  r('sourdough', 'sourdough', 'bread', 'boule', { flour: 2 }, 1, 24, LOAF, 'Raised by something that lives in a jar and has a name.', 'Begin a starter at the range, name it, and wait a day.', { prove: 5 }),
  r('soda', 'soda bread', 'bread', 'boule', { flour: 2 }, 1, 12, ['mix', 'shape', 'score', 'bake'], 'No yeast, no waiting, no nonsense.', 'Marlow will tell you, once you have sold two bakes.', { after: 2, who: 'Marlow' }),
  r('milk', 'milk bread', 'bread', 'boule', { flour: 2 }, 1, 17, LOAF, 'Pulls apart in sheets, like a good argument.', 'Tilly will tell you, once you have sold four bakes.', { prove: 1.5, after: 4, who: 'Tilly' }),
  r('baguette', 'baguette', 'bread', 'boule', { flour: 2 }, 2, 10, LOAF, 'Best within the hour. Nobody has ever got one home whole.', 'Fennimore will tell you, once you have sold seven bakes.', { prove: 2, after: 7, who: 'Fennimore' }),
  r('oatloaf', 'oat loaf', 'bread', 'boule', { flour: 1, oats: 2 }, 1, 17, LOAF, 'Keeps for a week, if it is let.', 'Osric will tell you, once you have sold ten bakes.', { prove: 2, after: 10, who: 'Osric' }),
  r('seeded', 'seeded loaf', 'bread', 'boule', { flour: 2, sunflower: 1, poppy: 1 }, 1, 15, LOAF, 'Half bread, half bird table.', 'Nettle will tell you, once you have sold five bakes.', { prove: 1.5, after: 5, who: 'Nettle' }),
  r('focaccia', 'focaccia', 'bread', 'focaccia', { flour: 2, tomato: 1 }, 1, 20, ['mix', 'knead', 'prove', 'shape', 'press', 'bake'], 'Oil, salt, a tomato, and somebody\'s paw prints.', 'Bettony will tell you, once you have sold nine bakes.', { prove: 2, after: 9, who: 'Bettony' }),
  r('rye', 'rye bread', 'bread', 'boule', { flour: 2 }, 1, 20, ['mix', 'knead', 'prove', 'shape', 'bake'], 'Dark, close and sour. It improves with a day, and so do most of us.', 'Sable will tell you, once you have sold twelve bakes.', { prove: 3, after: 12, who: 'Sable' }),
  r('plait', 'plaited loaf', 'bread', 'plait', { flour: 2 }, 1, 26, ['mix', 'knead', 'prove', 'plait', 'bake'], 'Three ropes that agreed on something.', 'Dorrit will tell you, once you have sold ten bakes.', { prove: 2, after: 10, who: 'Dorrit' }),
  r('brioche', 'brioche', 'bread', 'boule', { flour: 2 }, 1, 30, LOAF, 'Bread, on its birthday.', 'Isolde will tell you, once you have sold fourteen bakes.', { prove: 2.5, after: 14, who: 'Isolde' }),
  r('sweetbun', 'sweet bun', 'bread', 'melon', { flour: 3 }, 6, 6, ['mix', 'knead', 'prove', 'shape', 'score', 'bake'], 'A soft bun in a biscuit coat, scored like a melon. There is no melon in it.', 'Wick will tell you, once you have sold eight bakes.', { prove: 1.5, after: 8, who: 'Wick' }),
  r('steamed', 'steamed bun', 'bread', 'steamed', { flour: 3 }, 6, 5, ['mix', 'knead', 'prove', 'fill', 'bake'], 'White as a pillow, and fruit where the feathers would be.', 'Barnaby will tell you, once you have sold eleven bakes.', { prove: 1.5, after: 11, who: 'Barnaby', fill: { kinds: 2, each: 4 } }),
  r('flat', 'flatbread', 'bread', 'flat', { flour: 2 }, 3, 9, ['mix', 'knead', 'prove', 'shape', 'bake'], 'Out of the pan and into the paw. It does not own a tin.', 'Marlow will tell you, once you have sold six bakes.', { prove: 1, after: 6, who: 'Marlow' }),
  r('cong', 'scallion pancake', 'bread', 'cong', { flour: 2 }, 3, 11, ['mix', 'shape', 'bake'], 'Rolled up, coiled like a snail and pressed flat, so that it comes apart in rings.', 'Dorrit will tell you, once you have sold five bakes. It can be eaten on the round.', { after: 5, who: 'Dorrit' }),
  r('shengjian', 'shengjian bun', 'bread', 'shengjian', { flour: 2, cabbage: 1, browncap: 2 }, 6, 9, ['mix', 'fill', 'bake'], 'Greens and mushroom in a soft bun with a crisp foot. Seven to a pan: one of them never gets as far as the plate.', 'Barnaby will tell you, once you have sold nine bakes. His grandmother stood in a queue for these.', { after: 9, who: 'Barnaby' }),
  r('jam', 'jam', 'jar', 'jar', {}, 3, 12, ['fill'], 'Three jars of last week. Any fruit will do, and any two.', 'Bettony will tell you, once you have sold thirteen bakes. She will want it noted that hers came first.', { after: 13, who: 'Bettony', fill: { kinds: 2, each: 6 } }),
  r('tart', 'tart', 'bake', 'tart', { flour: 1 }, 1, 20, ['press', 'lay', 'bake'], 'The fruit does the talking.', 'You know this one.', { start: true, fill: { kinds: 2, each: 3 } }),
  r('scone', 'scone', 'bake', 'scone', { flour: 3 }, 6, 6, ['mix', 'shape', 'bake'], 'Six, with fruit in, to be broken and not cut. People have fallen out over what goes on first.', 'Bettony will tell you, once you have sold three bakes.', { after: 3, who: 'Bettony', fill: { kinds: 2, each: 4 } }),
  r('turnover', 'turnover', 'bake', 'turnover', { flour: 3 }, 6, 8, ['shape', 'fill', 'bake'], 'A tart that has shut its coat. Made for walking about with.', 'Wick will tell you, once you have sold twelve bakes.', { after: 12, who: 'Wick', fill: { kinds: 2, each: 5 } }),
  r('knot', 'cinnamon knot', 'bake', 'knot', { flour: 3 }, 6, 10, ['mix', 'shape', 'bake'], 'Twisted, tied, and sticky for the rest of the day.', 'Tilly will tell you, once you have sold fifteen bakes.', { after: 15, who: 'Tilly' }),
  r('mooncake', 'mooncake', 'bake', 'mooncake', { flour: 3 }, 6, 13, ['mix', 'fill', 'press', 'bake'], 'Fruit in the middle, and the moon on top, or a hare. For sitting outside with, late.', 'Isolde will tell you, once you have sold eighteen bakes.', { after: 18, who: 'Isolde', fill: { kinds: 2, each: 4 } }),
  r('lotus', 'osmanthus lotus root', 'bake', 'lotus', { honey: 1 }, 4, 16, ['fill', 'bake'], 'Sweet rice in all nine holes, simmered until it is red, with osmanthus syrup. The larder has the rice.', 'Barnaby will tell you, once you have sold thirteen bakes. He grows the root in his lowest pool, and leaves you one whenever you ask.', { after: 13, who: 'Barnaby' }),
  r('galette', 'galette', 'bake', 'galette', { flour: 1 }, 1, 24, ['lay', 'shape', 'bake'], 'A tart that never saw a tin. It leaks, and is loved for it.', 'Dorrit will tell you, once you have sold four bakes.', { after: 4, who: 'Dorrit', fill: { kinds: 2, each: 4 } }),
  r('honeycake', 'honey cake', 'bake', 'honeycake', { flour: 2, honey: 2 }, 1, 44, ['lay', 'fill'], 'Seven thin layers that have made their peace with each other.', 'Wick will tell you, once you have sold twenty bakes.', { after: 20, who: 'Wick' }),
  r('sponge', 'sponge', 'bake', 'sponge', { flour: 2 }, 1, 34, ['bake', 'fill', 'lay'], 'Two layers, a good deal of cream, and fruit where a hat would go.', 'Barnaby will tell you, once you have sold sixteen bakes.', { after: 16, who: 'Barnaby', fill: { kinds: 2, each: 4 } }),
  r('crown', 'giant strawberry cake', 'bake', 'sponge', { flour: 2, 'giant-strawberry': 1 }, 1, 60, ['bake', 'fill', 'lay'], 'One strawberry. The cake is there so that it has somewhere to sit.', 'Now and then a wild strawberry refuses to stop growing. Bring one home, and the cake will be obvious.'),
  r('walnutbread', 'bread', 'bread', 'boule', { flour: 2 }, 1, 18, LOAF, 'It stains the crumb violet, and nobody minds.', 'Try it: put any nut into a country loaf.', { prove: 1.5, fill: { kinds: 1, each: 3, only: NUTS } }),
  r('pie', 'pie', 'bake', 'pie', { flour: 2 }, 1, 26, ['press', 'fill', 'lattice', 'bake'], 'Woven by hand, and it shows, and that is the point.', 'Bettony will tell you how, once a tart of yours has been sold in the village.', { fill: { kinds: 2, each: 4 } }),
]
export const recipe = (id: string) => RECIPES.find(q => q.id === id) ?? null
