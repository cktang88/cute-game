/** The jewelry cabinet: a copy of the best things you have made, on velvet, behind glass. What stands in it comes from the trays (`src/shop/collection.ts`) and is never taken from the bag. */
import { Build, S, def, drawer, glow, knob, type Opts, type V3 } from './kit.ts'
const W = 1.12, D = 0.42, LOW = 0.6, TOP = 1.78, LEAN = 0.5, SLOPE = 0.235
/** Where the three slopes of velvet begin, and how many lie on each. */
const ROWS: [y: number, n: number][] = [[0.655, 5], [1.035, 4], [1.405, 3]], FOOT = 0.115
export const VITRINE = { n: ROWS.reduce((s, r) => s + r[1], 0), lean: LEAN, spots: ROWS.slice().reverse().flatMap(([y, n]) => Array.from({ length: n }, (_, i) => ({ at: [(i - (n - 1) / 2) * (0.98 / n), y + 0.03, FOOT - 0.012] as V3, size: n === 3 ? 0.215 : n === 4 ? 0.2 : 0.165 }))) }
def({
  id: 'jewel-vitrine', name: 'Jewelry cabinet', group: 'Storage', col: 'Atelier', kind: 'floor', size: [W + 0.04, 1.9, 0.46], price: 190, desc: 'Keeps a copy of your best work. You may sell the rest with a clear conscience.', wood: 'walnut', cloth: 'plum', use: 'trays', lamp: { p: [0, 1.66, 0.16], c: '#ffdcae', e: 0.5, r: 1.9 },
  build(b: Build, o: Opts) {
    // the drawers it stands on
    b.mat(o.wood).box(W, 0.075, D, 0, 0, 0, { b: 0.012 }).box(W - 0.05, LOW - 0.1, D - 0.04, 0, 0.07, 0, { b: 0.006 }).box(W + 0.03, 0.03, D + 0.03, 0, LOW - 0.035, 0, { b: 0.012 }).box(W, 0.014, D, 0, LOW - 0.05, 0, { b: 0.006 })
    for (let k = 0; k < 2; k++) for (const s of [-1, 1]) { const y = 0.1 + k * 0.225; drawer(b, W / 2 - 0.05, 0.205, s * (W / 4 - 0.008), y, D / 2 - 0.018, S.brass, false); b.box(W / 2 - 0.1, 0.006, 0.004, s * (W / 4 - 0.008), y + 0.018, D / 2 - 0.004, { b: 0.001 }).box(W / 2 - 0.1, 0.006, 0.004, s * (W / 4 - 0.008), y + 0.181, D / 2 - 0.004, { b: 0.001 }) }
    // posts, rails and a cornice in three steps
    const h = TOP - LOW; for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.032, h, 0.032, x * (W / 2 - 0.018), LOW - 0.006, z * (D / 2 - 0.018), { b: 0.007 })
    b.box(W, 0.045, D, 0, TOP - 0.04, 0, { b: 0.006 }).box(W + 0.03, 0.022, D + 0.02, 0, TOP + 0.004, 0, { b: 0.008 }).box(W + 0.04, 0.03, D + 0.035, 0, TOP + 0.024, 0, { b: 0.013 }).box(W - 0.06, 0.05, D - 0.08, 0, TOP + 0.052, 0, { b: 0.01 })
    for (const s of [-1, 1]) b.box(0.024, h - 0.05, 0.022, s * (W / 2 - 0.046), LOW, D / 2 - 0.012, { b: 0.005 }); for (const y of [LOW, TOP - 0.062]) b.box(W - 0.09, 0.024, 0.022, 0, y, D / 2 - 0.012, { b: 0.005 }); knob(b, W / 2 - 0.046, 1.16, D / 2 - 0.002, S.brass, 0.0105)
    b.mat(S.brass).box(0.012, 0.03, 0.004, W / 2 - 0.046, 1.095, D / 2 + 0.0005, { b: 0.0015 }); for (const y of [0.75, 1.6]) b.cyl(0.006, 0.006, 0.06, -W / 2 + 0.034, y, D / 2 + 0.002, { seg: 8 })
    // velvet: the back, the floor, and three slopes with a lip of brass
    b.mat(o.cloth).box(W - 0.05, h - 0.03, 0.012, 0, LOW, -D / 2 + 0.022, { b: 0.002 }).box(W - 0.05, 0.014, D - 0.04, 0, LOW - 0.004, 0, { b: 0.003 })
    ROWS.forEach(([y, n], k) => {
      if (k) { b.mat(S.brass).box(W - 0.05, 0.007, 0.007, 0, y - 0.012, FOOT + 0.024, { b: 0.002 }); for (const x of [-1, 1]) b.box(0.007, 0.007, D - 0.1, x * (W / 2 - 0.03), y - 0.012, 0, { b: 0.002 }); b.mat(o.wood).box(W - 0.06, 0.009, D - 0.09, 0, y - 0.013, -0.02, { b: 0.003 }) }
      b.mat(o.cloth).push(0, y, FOOT, { rx: -LEAN }).soft(W - 0.08, SLOPE, 0.022, 0, 0, -0.018, { r: 0.008, puff: 0.004 }).pop(); b.mat(S.brass).tube([[-W / 2 + 0.045, y + 0.012, FOOT + 0.012], [W / 2 - 0.045, y + 0.012, FOOT + 0.012]], 0.0045, { seg: 1, rad: 8 })
      void n
    })
    // a slim light under the cornice
    b.mat(S.brass).box(0.62, 0.016, 0.03, 0, TOP - 0.062, 0.14, { b: 0.006 }); b.mat(glow('#ffdcae', o.lit ? 2.6 : 0.05, 'plain')).box(0.58, 0.006, 0.018, 0, TOP - 0.067, 0.14, { b: 0.002 })
    const g = 0.0035; b.matGlass().box(W - 0.11, h - 0.07, g, 0, LOW + 0.02, D / 2 - 0.012).box(g, h - 0.05, D - 0.06, W / 2 - 0.016, LOW, 0).box(g, h - 0.05, D - 0.06, -W / 2 + 0.016, LOW, 0)
  },
})
