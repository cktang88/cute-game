/** Every bread and bake. Salt, butter, sugar and eggs are always in the larder; what is listed is what has to be fetched. */
export type Form =
  | 'boule' | 'batard' | 'baguette' | 'rye' | 'tin' | 'brioche' | 'focaccia' | 'plait' | 'flat' | 'steamed' | 'melon' | 'soda'
  | 'tart' | 'pie' | 'galette' | 'crumble' | 'turnover' | 'scone' | 'muffin' | 'knot' | 'handpie' | 'mooncake' | 'honeycake' | 'sponge' | 'danish' | 'financier' | 'biscuit' | 'pudding' | 'jar'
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
  desc: string
  /** known from the start, or how it is come by, in plain words */ start?: true; how: string
}
const r = (id: string, name: string, group: Recipe['group'], form: Form, needs: Recipe['needs'], makes: number, work: number, steps: Work[], desc: string, how: string, x: Partial<Recipe> = {}): Recipe => ({ id, name, group, form, needs, makes, work, steps, desc, how, ...x })
const LOAF: Work[] = ['mix', 'knead', 'prove', 'shape', 'score', 'bake']
const NUTS = ['hazelnut', 'walnut', 'chestnut']
export const RECIPES: Recipe[] = [
  r('country', 'country loaf', 'bread', 'boule', { flour: 2 }, 1, 14, LOAF, 'Three things and an afternoon.', 'You know this one.', { start: true, prove: 1.5 }),
  r('tart', 'tart', 'bake', 'tart', { flour: 1 }, 1, 20, ['press', 'lay', 'bake'], 'The fruit does the talking.', 'You know this one.', { start: true, fill: { kinds: 2, each: 3 } }),
  r('walnutbread', 'bread', 'bread', 'boule', { flour: 2 }, 1, 18, LOAF, 'It stains the crumb violet, and nobody minds.', 'Try it: put any nut into a country loaf.', { prove: 1.5, fill: { kinds: 1, each: 3, only: NUTS } }),
  r('pie', 'pie', 'bake', 'pie', { flour: 2 }, 1, 26, ['press', 'fill', 'lattice', 'bake'], 'Woven by hand, and it shows, and that is the point.', 'Bettony will tell you how, once a tart of yours has been sold in the village.', { fill: { kinds: 2, each: 4 } }),
]
export const recipe = (id: string) => RECIPES.find(q => q.id === id) ?? null
