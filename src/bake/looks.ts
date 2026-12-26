/** What tells one loaf from another: on the board, in the oven and as a thing in the bag. Numbers are against the country loaf. */
export interface Look {
  /** length, height, width */ size: [number, number, number]
  /** tints: the dough, and the crust */ dough: string; crust: string
  /** 0 floury and blistered .. 1 brushed with egg, smooth and shining */ shine: number
  /** what is sieved over it: flour that lies in rings, rolled oats, or nothing */ top: 'flour' | 'oats' | 'none'
  /** 0 smooth skin .. 1 broken like dry ground */ crack: number; /** 1 as many blisters as usual */ blister: number
  /** a small ball sitting on the big one; the folds of three pieces side by side */ knob: number; folds: number; /** 0 oval .. 1 straight sides and blunt ends */ square: number; /** rings from the proving basket */ rings: number; /** cuts somebody would make who has done it before */ slashes: number
  /** is it cut before the oven */ cut: boolean; /** the first word on the board, and what it is when it is done */ say: string; end: string
}
const L = (q: Partial<Look>): Look => ({ size: [1, 1, 1], dough: '#ffffff', crust: '#ffffff', shine: 0, top: 'flour', crack: 0, blister: 1, knob: 0, folds: 0, square: 0, rings: 1, slashes: 1, cut: true, say: 'It has doubled. Hold, and draw it round towards you, in circles.', end: 'Listen. It crackles.', ...q })
const plain = L({})
export const LOOKS: Record<string, Look> = {
  sourdough: L({ size: [1.18, 0.94, 0.96], dough: '#f3ead9', crust: '#e6cdbb', blister: 2, say: 'Loose, and full of air. Hold, and draw it round. Gently: it took all day.' , end: 'It sings as it cools.' }),
  baguette: L({ size: [1.74, 0.56, 0.36], top: 'none', square: 1, rings: 0, slashes: 4, crust: '#fff0d0', blister: 0.8, say: 'Hold, and roll it round and out. It will grow longer than you expect.', end: 'Thin as an elbow, loud as a twig.' }),
  soda: L({ size: [1.04, 0.86, 1.04], rings: 0.15, slashes: 2, dough: '#f0e2c8', crust: '#f2d3a8', crack: 1, blister: 0, say: 'Barely a dough at all. Bring it together, and do not fuss.', end: 'Eat it today. It knows.' }),
  oatloaf: L({ size: [1.36, 0.92, 0.8], square: 0.4, dough: '#e6d0a8', crust: '#e8c9a0', top: 'oats', blister: 0.3, say: 'Heavy, and a little sticky. Hold, and draw it round.', end: 'It smells like a stable with ambitions.' }),
  milk: L({ size: [1.34, 1.0, 0.8], square: 0.7, dough: '#fff8ea', crust: '#ffdca8', shine: 0.75, folds: 1, top: 'none', blister: 0, cut: false, say: 'Soft as an earlobe. Hold, and draw it round.', end: 'It is still breathing out.' }),
  brioche: L({ size: [0.98, 1.16, 0.98], dough: '#ffe9ae', crust: '#ffc98c', shine: 1, knob: 1, top: 'none', blister: 0, cut: false, say: 'As much butter as flour, and it feels like it. Hold, and draw it round.', end: 'It shines. It is allowed to.' }),
}
export const lookOf = (r: string) => LOOKS[r] ?? plain
