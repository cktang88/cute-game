/** Growth forms: what a tree's life did to its outline. Leaf plates are composed first, with sky between them, and the limbs then grow to reach them. */
import type { V } from './geo.ts'
import type { Mass } from './crown.ts'
export type Form = 'tall' | 'lean' | 'split' | 'open' | 'umbrella' | 'low' | FruitForm
/** Pruned and hedge-grown shapes, used by fruit.ts. */
export type FruitForm = 'vase' | 'spire' | 'tiers' | 'thicket' | 'briar' | 'skirt' | 'canes' | 'flag' | 'plume'
export interface Shape { /** where the trunk forks, share of the height */ clear: number; big: Mass[]; /** main limbs */ forks: number; /** how far the trunk goes with its crown, 0..1 */ bend: number }
/** x and z in crown half widths, y in tree heights, radius in crown half widths. */
type Plate = [x: number, y: number, z: number, r: number, q: number]
const FORMS: Record<Form, { clear: number; forks: number; bend: number; plates: Plate[] }> = {
  // Every crown is one joined mass: a dominant lobe, two or three lesser ones that overlap it, and leaves over the fork.
  // a forest tree that raced its neighbours: a dense uneven spire
  tall: { clear: 0.34, forks: 3, bend: 0.3, plates: [[0, 0.7, 0, 0.46, 1.1], [0.1, 0.9, 0.06, 0.34, 1.2], [-0.08, 1.08, 0, 0.2, 1.3], [0.44, 0.56, 0.1, 0.3, 0.8], [-0.4, 0.66, 0.2, 0.27, 0.9], [0, 0.54, -0.4, 0.29, 0.8]] },
  // pushed over by wind or reaching for light: the crown streams to one side
  lean: { clear: 0.4, forks: 3, bend: 0.7, plates: [[0.56, 0.82, 0, 0.5, 0.72], [0.98, 0.7, 0.1, 0.35, 0.6], [0.24, 0.86, -0.16, 0.35, 0.75], [0.62, 0.98, 0.12, 0.27, 0.8], [0.1, 0.7, 0.24, 0.31, 0.65], [-0.26, 0.66, 0, 0.23, 0.6], [1.26, 0.62, -0.05, 0.2, 0.5]] },
  // two leaders of unequal strength, grown together over the fork, with a notch in the skyline
  split: { clear: 0.27, forks: 2, bend: 0.12, plates: [[0.36, 0.82, 0, 0.47, 0.92], [0.64, 0.62, 0.14, 0.34, 0.75], [0.3, 1.04, 0, 0.28, 0.9], [-0.46, 0.66, 0, 0.36, 0.78], [-0.68, 0.54, -0.14, 0.26, 0.65], [-0.08, 0.66, 0.12, 0.3, 0.7], [0.16, 0.58, -0.36, 0.28, 0.65]] },
  // old pasture tree: a wide lopsided roof in layers
  open: { clear: 0.3, forks: 4, bend: 0.3, plates: [[-0.12, 0.82, 0, 0.52, 0.62], [0.48, 0.73, -0.1, 0.43, 0.56], [0.94, 0.59, 0.1, 0.3, 0.5], [-0.64, 0.66, 0.2, 0.37, 0.54], [-0.95, 0.53, 0.08, 0.22, 0.5], [0.1, 0.63, 0.62, 0.36, 0.55], [0, 0.61, -0.64, 0.37, 0.55], [0.12, 0.98, 0.08, 0.29, 0.65]] },
  // bare trunk under one spreading roof
  umbrella: { clear: 0.5, forks: 4, bend: 0.3, plates: [[0, 0.87, 0, 0.57, 0.46], [0.6, 0.81, 0.1, 0.42, 0.42], [-0.58, 0.79, 0.2, 0.43, 0.42], [0.05, 0.79, 0.62, 0.39, 0.42], [0, 0.77, -0.6, 0.39, 0.42], [-0.18, 0.98, 0, 0.34, 0.52], [1, 0.73, 0, 0.23, 0.4]] },
  // a low lopsided dome, heavy on one side
  low: { clear: 0.27, forks: 3, bend: 0.35, plates: [[0.3, 0.68, 0, 0.5, 0.8], [0.82, 0.52, 0.15, 0.33, 0.62], [-0.36, 0.58, 0.18, 0.37, 0.7], [-0.76, 0.46, 0, 0.23, 0.55], [0, 0.52, -0.54, 0.33, 0.62], [0.1, 0.86, 0.1, 0.27, 0.8]] },
  // plum: limbs rise from a short trunk and open like a vase, each with its own head and sky in the middle
  vase: { clear: 0.2, forks: 4, bend: 0.12, plates: [[0.56, 0.7, 0.12, 0.36, 0.8], [-0.46, 0.8, 0.24, 0.35, 0.9], [0.04, 0.68, -0.58, 0.34, 0.8], [0.1, 0.58, 0.64, 0.3, 0.66], [0.3, 0.95, -0.1, 0.25, 0.95], [0.86, 0.5, -0.16, 0.23, 0.6], [-0.86, 0.56, -0.08, 0.26, 0.6]] },
  // pear: a straight leader with short boughs that turn up, narrow and ragged to the tip
  spire: { clear: 0.2, forks: 4, bend: 0.1, plates: [[0.42, 0.4, 0.2, 0.42, 0.42], [-0.46, 0.45, -0.1, 0.42, 0.42], [0.02, 0.5, 0.4, 0.38, 0.45], [0.06, 0.52, -0.42, 0.38, 0.45], [0.2, 0.68, 0.1, 0.42, 0.5], [-0.24, 0.72, -0.06, 0.36, 0.5], [0, 0.86, 0.02, 0.32, 0.6], [0.06, 1, 0, 0.17, 0.95]] },
  // cherry: storeys of level boughs round a leader, with sky between them
  tiers: { clear: 0.24, forks: 4, bend: 0.1, plates: [[0.66, 0.42, 0.1, 0.36, 0.42], [-0.44, 0.45, 0.52, 0.36, 0.42], [-0.3, 0.4, -0.62, 0.35, 0.42], [-0.44, 0.66, -0.2, 0.33, 0.42], [0.2, 0.69, 0.44, 0.33, 0.42], [0.36, 0.64, -0.38, 0.3, 0.42], [0.12, 0.86, 0, 0.32, 0.5], [0, 1, 0.04, 0.17, 0.8]] },
  // blackthorn: many stems, a dense uneven bank
  thicket: { clear: 0.05, forks: 7, bend: 0, plates: [[0.1, 0.6, 0, 0.5, 0.8], [0.62, 0.48, 0.12, 0.4, 0.8], [-0.6, 0.52, -0.1, 0.42, 0.8], [0.2, 0.36, 0.56, 0.36, 0.7], [-0.1, 0.36, -0.58, 0.36, 0.7], [-0.3, 0.84, 0.1, 0.27, 0.9], [0.44, 0.78, -0.12, 0.24, 0.9]] },
  // wild rose: canes arch up and over and hang their tips
  briar: { clear: 0.05, forks: 8, bend: 0, plates: [[0.04, 0.78, 0, 0.26, 0.6], [0.42, 0.84, 0.1, 0.22, 0.5], [0.74, 0.66, 0.16, 0.2, 0.6], [0.94, 0.42, 0.2, 0.17, 0.8], [-0.4, 0.8, 0.2, 0.22, 0.5], [-0.72, 0.6, 0.16, 0.2, 0.6], [-0.92, 0.36, 0.1, 0.16, 0.8], [0.12, 0.7, 0.5, 0.22, 0.55], [0.16, 0.46, 0.76, 0.18, 0.7], [-0.06, 0.7, -0.52, 0.22, 0.55], [-0.1, 0.44, -0.78, 0.18, 0.7]] },
  // medlar, quince, mulberry: wider than high, boughs bent down until the leaves brush the grass
  skirt: { clear: 0.24, forks: 5, bend: 0.4, plates: [[0, 0.8, 0, 0.48, 0.7], [0.5, 0.66, 0.1, 0.38, 0.7], [0.86, 0.4, 0.16, 0.27, 0.8], [-0.46, 0.68, 0.24, 0.38, 0.7], [-0.84, 0.44, 0.2, 0.26, 0.8], [0.12, 0.6, 0.62, 0.35, 0.7], [-0.1, 0.62, -0.62, 0.35, 0.7], [0.3, 0.38, -0.82, 0.24, 0.8]] },
  // raspberry: a stand of separate upright canes, each nodding at the tip
  canes: { clear: 0.03, forks: 8, bend: 0, plates: [[0.1, 0.88, 0, 0.2, 1.3], [0.12, 0.5, 0.06, 0.2, 1.4], [0.56, 0.74, 0.1, 0.18, 1.3], [0.5, 0.4, 0.14, 0.18, 1.3], [0.94, 0.6, -0.1, 0.17, 1.2], [-0.42, 0.84, 0.14, 0.19, 1.3], [-0.4, 0.44, 0.1, 0.18, 1.3], [-0.88, 0.64, 0, 0.17, 1.2], [0.24, 0.62, 0.52, 0.18, 1.2], [-0.1, 0.6, -0.54, 0.18, 1.2], [0.6, 0.42, -0.5, 0.16, 1.1]] },
  // shore pine: trunk and boughs run before the wind, the crown lies in flat shelves on the lee side, higher the further it goes
  flag: { clear: 0.42, forks: 4, bend: 0.75, plates: [[0.2, 0.74, 0, 0.38, 0.42], [0.62, 0.84, 0.18, 0.4, 0.38], [1.04, 0.92, -0.06, 0.34, 0.36], [1.42, 0.95, 0.1, 0.22, 0.36], [0.66, 0.68, -0.34, 0.32, 0.36], [0.98, 0.72, 0.4, 0.27, 0.36], [-0.14, 0.58, 0.14, 0.2, 0.4]] },
  // tamarisk: many wands from the ground, rising apart and falling over at the ends
  plume: { clear: 0.06, forks: 7, bend: 0.1, plates: [[0.1, 0.86, 0, 0.26, 0.9], [0.5, 0.78, 0.14, 0.26, 0.8], [0.84, 0.54, 0.2, 0.23, 1], [-0.42, 0.8, 0.12, 0.26, 0.8], [-0.8, 0.52, 0, 0.23, 1], [0.08, 0.68, 0.6, 0.25, 0.8], [0.14, 0.42, 0.88, 0.2, 1], [0, 0.66, -0.58, 0.25, 0.8], [-0.1, 0.4, -0.86, 0.2, 1], [0.1, 0.4, 0, 0.3, 0.8]] },
}
export function shapeForm(form: Form, h: number, w: number, r: () => number): Shape {
  const f = FORMS[form], j = (a: number) => (r() - 0.5) * a, turn = r() * 6.283, c = Math.cos(turn), s = Math.sin(turn), at = (x: number, y: number, z: number): V => [(x * c - z * s) * w, y * h, (x * s + z * c) * w]
  return { clear: f.clear, forks: f.forks, bend: f.bend, big: f.plates.map(([x, y, z, R, q]) => ({ p: at(x + j(0.1), y + j(0.04), z + j(0.1)), r: R * w * (0.8 + 0.16 * r()), q: q * (0.95 + 0.15 * r()) * Math.max(1, h / w / 2.35) })) }
}
/** Conifers: where the boughs start, how wide, which side is thin, and whether the top has gone. */
export interface Fir { from: number; wide: number; tall: number; /** boughs lost on one side, 0..1 */ thin: number; /** the leader broke at this share of the height */ snap: number; lean: number; boughs: number; droop: number }
export const FIRS: Fir[] = [
  { from: 0.13, wide: 1.2, tall: 1, thin: 0, snap: 1, lean: 0.4, boughs: 40, droop: 1.1 },
  { from: 0.3, wide: 0.92, tall: 1.14, thin: 0.2, snap: 1, lean: 1.5, boughs: 36, droop: 1.3 },
  { from: 0.24, wide: 1.42, tall: 0.86, thin: 0.5, snap: 1, lean: 1.8, boughs: 34, droop: 0.9 },
]
