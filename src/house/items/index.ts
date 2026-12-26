import './seating.ts'
import './tables.ts'
import './lights.ts'
import './things.ts'
import './rugs.ts'
import './wildwood.ts'
import './saltings.ts'
import './vitrine.ts'
import './keep.ts'
import './lighthouse.ts'
import './clockroom.ts'
import './chambers.ts'
import '../art.ts'
import './tearoom.ts'
import './jiangnan.ts'
import './baskets.ts'
import { FURN, type V3 } from './kit.ts'
/** Pieces drawn too small for these rooms, and by how much. Everything measured on them grows too. */
const GROW: Record<string, number> = { 'espresso-machine': 1.32, 'coffee-grinder': 1.28, till: 1.22, 'pastry-case': 1.27, 'matcha-tray': 1.18, 'cake-stand': 1.35, 'croissant-board': 1.25, 'cup-shelves': 1.22, 'menu-board': 1.3,  'bentwood-chair': 1.1, 'bistro-table': 1.1, 'cup-on-table': 1.3, '_left-cup': 1.3, 'hedgerow-table': 1.25, 'orchard-table': 1.2, 'orchard-chair': 1.15, 'orchard-armchair': 1.25, 'wing-chair': 1.18, 'rocking-chair': 1.14, 'hedgerow-sofa': 1.12, 'harbour-coffee': 1.15, 'orchard-bedside': 1.15, wardrobe: 1.12, 'chest-of-drawers': 1.14, 'blanket-chest': 1.2, 'welsh-dresser': 1.1, larder: 1.1, range: 1.14, console: 1.14, 'grandfather-clock': 1.12, 'hall-bench': 1.15, 'coat-hooks': 1.35, 'coat-stand': 1.08, 'rug-persian-red': 1.12, 'rug-garden': 1.5, 'rug-braided': 1.25, 'orchard-pendant': 1.4, 'wildflower-jug': 1.3, 'hedgerow-floor-lamp': 1.12, pouffe: 1.15, 'umbrella-stand': 1.1 }
for (const [id, k] of Object.entries(GROW)) { const f = FURN.get(id)!, v = (q: V3): V3 => [q[0] * k, q[1] * k, q[2] * k]
  f.k = k; f.size = v(f.size); if (f.foot) f.foot = [f.foot[0] * k, f.foot[1] * k]; f.tops = f.tops?.map(t => ({ y: t.y * k, x: (t.x ?? 0) * k, z: (t.z ?? 0) * k, hx: t.hx * k, hz: t.hz * k, h: t.h && t.h * k })); f.seats = f.seats?.map(s => ({ ...s, x: s.x * k, y: s.y * k, z: s.z * k })); if (f.lamp) f.lamp = { ...f.lamp, p: v(f.lamp.p) }; if (f.fire) f.fire = v(f.fire) }
/** Where the cushion really is, measured from above on the finished piece less a centimetre of give. dev/seats.mjs reports any seat further than 2.5 cm from it. */
const SIT: Record<string, number> = { 'rope-chair': 0.385, 'hedgerow-sofa': 0.582, 'hedgerow-armchair': 0.525, 'wing-chair': 0.635, 'rocking-chair': 0.568, 'hedgerow-chair': 0.469, 'harbour-chair': 0.469, 'midnight-chair': 0.485, 'orchard-chair': 0.585, 'atelier-chair': 0.463, 'orchard-armchair': 0.63, pouffe: 0.4, 'hall-bench': 0.583, 'orchard-bed': 0.59, 'feather-bed': 0.88, 'hedgerow-bed': 0.665, 'atelier-bed': 0.49, daybed: 0.468 }
for (const [id, y] of Object.entries(SIT)) { const f = FURN.get(id)!; f.seats = f.seats!.map(s => ({ ...s, y })) }
export * from './kit.ts'
