/** What tells one loaf from another: on the board, in the oven and as a thing in the bag. Numbers are against the country loaf. */
type At = (k: number) => [number, number]
const line = (x0: number, z0: number, x1: number, z1: number, bow = 0): At => k => [x0 + (x1 - x0) * k + bow * Math.sin(k * Math.PI), z0 + (z1 - z0) * k]
/** How somebody would cut it who has done it before, on a loaf one wide and one deep. The board follows these, and so does the loaf on the stall. */
export const MARKS: Record<string, At[]> = {
  ear: [line(0.10, -0.72, 0.10, 0.72, 0.24)], along: [line(-0.78, 0.22, 0.78, -0.18)], cross: [line(-0.86, 0.02, 0.86, 0.02), line(0.02, -0.86, 0.02, 0.86)], furrows: [0, 1, 2, 3].map(i => line(-0.69 + i * 0.36, 0.74, -0.39 + i * 0.36, -0.18)),
  leaf: [line(-0.80, 0.04, 0.80, 0.04), ...[-0.42, 0.02, 0.44].flatMap(x => [line(x, -0.10, x - 0.26, -0.56), line(x, 0.18, x - 0.26, 0.62)])], two: [line(-0.52, 0.50, 0.10, -0.62), line(-0.02, 0.62, 0.58, -0.44)], three: [-0.5, 0, 0.5].map(x => line(x - 0.14, 0.52, x + 0.14, -0.52)), none: [],
}
export interface Look {
  /** the pattern of cuts, one of MARKS */ mark: string; /** 1 as wide as a cut opens */ gape: number; /** the skin of it, when it goes on the stall: how much smaller than its shape says */ small: number
  /** length, height, width */ size: [number, number, number]
  /** tints: the dough, and the crust */ dough: string; crust: string
  /** 0 floury and blistered .. 1 brushed with egg, smooth and shining */ shine: number
  /** what is sieved over it: flour that lies in rings, rolled oats, seeds, or nothing */ top: 'flour' | 'oats' | 'seeds' | 'none'
  /** 0 smooth skin .. 1 broken like dry ground */ crack: number; /** 1 as many blisters as usual */ blister: number
  /** a small ball sitting on the big one; the folds of three pieces side by side */ knob: number; folds: number; /** 0 oval .. 1 straight sides and blunt ends */ square: number; /** drawn out thin at both ends, as a spindle is */ point: number; /** upright sides, as out of a tin */ tin: number; /** knobbly, where things push from inside */ lump: number; /** rings from the proving basket */ rings: number; /** how many cuts that is */ slashes: number
  /** is it cut before the oven */ cut: boolean; /** the first word on the board, and what it is when it is done */ say: string; end: string
  /** a flat one, with dents to be pressed into it */ dents: boolean
}
const L = (q: Partial<Look>): Look => ({ mark: 'ear', gape: 1, small: 1, size: [1, 1, 1], dough: '#ffffff', crust: '#ffffff', shine: 0, top: 'flour', crack: 0, blister: 1, knob: 0, folds: 0, square: 0, point: 0, tin: 0, lump: 0, rings: 1, cut: true, dents: false, say: 'It has doubled. Hold, and draw it round towards you, in circles.', end: 'Listen. It crackles.', ...q, slashes: MARKS[q.mark ?? 'ear'].length })
const plain = L({})
export const LOOKS: Record<string, Look> = {
  sourdough: L({ mark: 'leaf', size: [1.34, 0.78, 0.98], point: 0.25, rings: 0.1, dough: '#f3ead9', crust: '#c79a80', blister: 3.4, say: 'Loose, and full of air. Hold, and draw it round. Gently: it took all day.' , end: 'It sings as it cools.' }),
  baguette: L({ size: [1.96, 0.52, 0.30], top: 'none', mark: 'furrows', square: 0.7, point: 0.45, rings: 0, crust: '#fff0d0', blister: 0.8, say: 'Hold, and roll it round and out. It will grow longer than you expect.', end: 'Thin as an elbow, loud as a twig.' }),
  soda: L({ mark: 'cross', gape: 1.3, size: [1.20, 0.68, 1.16], rings: 0.15, dough: '#f0e2c8', crust: '#f2d3a8', crack: 1, blister: 0, say: 'Barely a dough at all. Hold, and go round it in circles until it comes together.', end: 'Eat it today. It knows.' }),
  oatloaf: L({ mark: 'three', gape: 0.7, size: [1.32, 1.0, 0.76], square: 0.9, tin: 1, dough: '#e6d0a8', crust: '#e8c9a0', top: 'oats', blister: 0.3, say: 'Heavy, and a little sticky. Hold, and draw it round.', end: 'It smells like a stable with ambitions.' }),
  seeded: L({ mark: 'two', size: [1.6, 0.86, 0.76], point: 0.85, dough: '#eadbbd', crust: '#ecd0a8', top: 'seeds', rings: 0, blister: 0.3, say: 'There are seeds in it already, and it rattles. Hold, and draw it round.', end: 'Mind your teeth. And the table. And the floor.' }),
  rye: L({ size: [1.26, 0.84, 0.88], square: 0.3, dough: '#b39777', crust: '#785a4a', rings: 0.1, crack: 0.9, blister: 0, cut: false, say: 'It sticks to everything, and to you. Hold, and draw it round. Wet paws.', end: 'It opened by itself. Rye does as it likes.' }),
  walnutbread: L({ mark: 'two', gape: 1.2, size: [0.96, 1.02, 0.92], lump: 1, rings: 0, dough: '#e6d2b4', crust: '#98694c', blister: 1.6, say: 'There are nuts in it, and it is lumpy about them. Hold, and draw it round.', end: 'It has broken out in walnuts.' }),
  focaccia: L({ size: [1.62, 0.44, 1.12], square: 1, dough: '#f7ecd0', crust: '#fff0be', shine: 0.7, top: 'none', rings: 0, blister: 1.4, cut: false, dents: true, say: 'All bubbles and oil. Hold, and coax it outwards. It will not be hurried.', end: 'The oil is still talking.' }),
  milk: L({ size: [1.34, 1.0, 0.8], square: 0.7, dough: '#fff8ea', crust: '#ffdca8', shine: 0.75, folds: 1, top: 'none', blister: 0, cut: false, say: 'Soft as an earlobe. Hold, and draw it round.', end: 'It is still breathing out.' }),
  brioche: L({ small: 0.8, size: [0.98, 1.16, 0.98], dough: '#ffe9ae', crust: '#f6cfa0', shine: 0.72, knob: 1, top: 'none', blister: 0, cut: false, say: 'As much butter as flour, and it feels like it. Hold, and draw it round.', end: 'It shines. It is allowed to.' }),
}
export const lookOf = (r: string) => LOOKS[r] ?? plain
