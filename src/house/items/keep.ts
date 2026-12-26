/** Living and rare things to keep: a fish tank, a bowl for small fish, and a glass dome for one rare find. The tanks themselves come from `src/fish`. */
import { kindOf } from '../../fish/kinds.ts'
import { S, def, type V3 } from './kit.ts'
const none = (n: number) => Array.from({ length: n }, () => [0, 0, 0] as V3)
/** As long as the usual one grows, in centimetres; nothing over this goes into the bowl. */
const SMALL = 24
def({ id: 'fish-tank', name: 'Fish tank', group: 'Curios', col: 'Harbour', kind: 'floor', size: [1.26, 1.37, 0.5], price: 160, desc: 'Five fish, one root, no news. Watch until better.', tank: 'tank',
  tops: [], lamp: { p: [0, 1.0, 0.32], c: '#a9dccb', e: 0.34, r: 2.6 }, build() {},
  hold: { accept: ['fish'], scale: 1, verb: 'Look after the fish', what: 'fish', spots: none(5) } })
def({ id: 'fish-bowl', name: 'Small fish tank', group: 'Curios', col: 'Harbour', kind: 'small', size: [0.54, 0.4, 0.34], price: 55, desc: 'A pond for a windowsill. Two small fish and a view of the garden.', tank: 'bowl',
  lamp: { p: [0, 0.3, 0.2], c: '#a9dccb', e: 0.16, r: 1.6 }, build() {},
  hold: { accept: ['fish'], fits: id => id === 'shrimps' || (kindOf(id)?.cm[1] ?? 99) <= SMALL, scale: 1, verb: 'Look after the fish', what: 'fish small enough', spots: none(2) } })
def({ id: 'glass-dome', name: 'Glass dome', group: 'Curios', col: 'Midnight', kind: 'small', size: [0.4, 0.6, 0.4], price: 85, desc: 'For the one thing nobody believes you found.', wood: 'walnut', cloth: 'bottle',
  build(b, o) {
    b.mat(o.wood).lathe([[0, 0], [0.165, 0], [0.18, 0.006], [0.184, 0.018], [0.176, 0.028], [0.17, 0.032], [0.17, 0.044], [0.18, 0.05], [0.182, 0.058], [0.174, 0.066], [0, 0.066]], 0, 0.012, 0, { seg: 48 })
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.ball(0.016, Math.sin(a) * 0.135, 0.012, Math.cos(a) * 0.135, { seg: 14, sy: 0.75 }) }
    b.mat(S.brass).lathe([[0.158, 0.076], [0.167, 0.076], [0.169, 0.082], [0.167, 0.088], [0.158, 0.088]], 0, 0, 0, { seg: 48 })
    b.mat(o.cloth).lathe([[0.15, 0.076], [0.147, 0.086], [0.13, 0.094], [0.08, 0.099], [0, 0.1]], 0, 0, 0, { seg: 40 })
    const R = 0.157, H = 0.36, p: [number, number][] = [[R, 0.08], [R, H]]; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI / 2; p.push([Math.cos(a) * R, H + Math.sin(a) * R * 1.02]) }
    b.matGlass().lathe(p, 0, 0, 0, { seg: 48 }).lathe([[0, 0.518], [0.009, 0.52], [0.008, 0.528], [0.017, 0.538], [0.019, 0.55], [0.012, 0.562], [0, 0.565]], 0, 0, 0, { seg: 20 })
  },
  hold: { accept: ['rare'], scale: 0.27, tall: 0.37, verb: 'Choose what the dome keeps', what: 'rare finds', spots: [[0, 0.098, 0]] } })
