/** What tells one loaf from another: on the board, in the oven and as a thing in the bag. Numbers are against the country loaf. */
export interface Look {
  /** length, height, width */ size: [number, number, number]
  /** tints: the dough, and the crust */ dough: string; crust: string
  /** 0 floury and blistered .. 1 brushed with egg, smooth and shining */ shine: number
  /** what is sieved over it: flour that lies in rings, rolled oats, seeds, or nothing */ top: 'flour' | 'oats' | 'seeds' | 'none'
  /** 0 smooth skin .. 1 broken like dry ground */ crack: number; /** 1 as many blisters as usual */ blister: number
  /** a small ball sitting on the big one; the folds of three pieces side by side */ knob: number; folds: number; /** 0 oval .. 1 straight sides and blunt ends */ square: number; /** rings from the proving basket */ rings: number; /** cuts somebody would make who has done it before */ slashes: number
  /** is it cut before the oven */ cut: boolean; /** the first word on the board, and what it is when it is done */ say: string; end: string
  /** a flat one, with dents to be pressed into it */ dents: boolean
}
const L = (q: Partial<Look>): Look => ({ size: [1, 1, 1], dough: '#ffffff', crust: '#ffffff', shine: 0, top: 'flour', crack: 0, blister: 1, knob: 0, folds: 0, square: 0, rings: 1, slashes: 1, cut: true, dents: false, say: 'It has doubled. Hold, and draw it round towards you, in circles.', end: 'Listen. It crackles.', ...q })
const plain = L({})
export const LOOKS: Record<string, Look> = {
  sourdough: L({ size: [1.2, 0.80, 1.02], dough: '#f3ead9', crust: '#e6cdbb', blister: 3, say: 'Loose, and full of air. Hold, and draw it round. Gently: it took all day.' , end: 'It sings as it cools.' }),
  baguette: L({ size: [1.86, 0.58, 0.34], top: 'none', square: 1, rings: 0, slashes: 4, crust: '#fff0d0', blister: 0.8, say: 'Hold, and roll it round and out. It will grow longer than you expect.', end: 'Thin as an elbow, loud as a twig.' }),
  soda: L({ size: [1.04, 0.86, 1.04], rings: 0.15, slashes: 2, dough: '#f0e2c8', crust: '#f2d3a8', crack: 1, blister: 0, say: 'Barely a dough at all. Hold, and go round it in circles until it comes together.', end: 'Eat it today. It knows.' }),
  oatloaf: L({ size: [1.36, 0.92, 0.8], square: 0.4, dough: '#e6d0a8', crust: '#e8c9a0', top: 'oats', blister: 0.3, say: 'Heavy, and a little sticky. Hold, and draw it round.', end: 'It smells like a stable with ambitions.' }),
  seeded: L({ size: [1.22, 0.94, 0.86], square: 0.2, dough: '#eadbbd', crust: '#ecd0a8', top: 'seeds', rings: 0, blister: 0.3, say: 'There are seeds in it already, and it rattles. Hold, and draw it round.', end: 'Mind your teeth. And the table. And the floor.' }),
  rye: L({ size: [1.26, 0.84, 0.88], square: 0.3, dough: '#b39777', crust: '#8f7260', rings: 0.1, crack: 0.9, blister: 0, cut: false, say: 'It sticks to everything, and to you. Hold, and draw it round. Wet paws.', end: 'It opened by itself. Rye does as it likes.' }),
  focaccia: L({ size: [1.62, 0.44, 1.12], square: 1, dough: '#f7ecd0', crust: '#fff0be', shine: 0.7, top: 'none', rings: 0, blister: 1.4, cut: false, dents: true, say: 'All bubbles and oil. Hold, and coax it outwards. It will not be hurried.', end: 'The oil is still talking.' }),
  milk: L({ size: [1.34, 1.0, 0.8], square: 0.7, dough: '#fff8ea', crust: '#ffdca8', shine: 0.75, folds: 1, top: 'none', blister: 0, cut: false, say: 'Soft as an earlobe. Hold, and draw it round.', end: 'It is still breathing out.' }),
  brioche: L({ size: [0.98, 1.16, 0.98], dough: '#ffe9ae', crust: '#ffd9a0', shine: 1, knob: 1, top: 'none', blister: 0, cut: false, say: 'As much butter as flour, and it feels like it. Hold, and draw it round.', end: 'It shines. It is allowed to.' }),
}
export const lookOf = (r: string) => LOOKS[r] ?? plain
