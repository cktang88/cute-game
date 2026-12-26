/** Giving furniture back to the catalogue: what was bought, when and for how much. Gifts and things made by hand are not in here, so they stay. */
import type { Ctx } from '../core/types.ts'
import { S } from '../shop/state.ts'
import { away } from './plan.ts'
import { home } from './home.ts'
import { FURN } from './items/index.ts'
import { offered } from './shut.ts'
/** On the day itself all of it comes back, afterwards two thirds. */
const LATER = 2 / 3
export const buy = (id: string, day: number, paid: number) => { (home.bought[id] ??= []).push([day, paid]) }
/** What the last one bought would bring today; null when none was. */
export function worth(id: string, day: number): { petals: number; full: boolean } | null { const b = home.bought[id]?.at(-1); return b ? { petals: b[0] === day ? b[1] : Math.floor(b[1] * LATER), full: b[0] === day } : null }
export function strike(id: string) { const l = home.bought[id]; l?.pop(); if (l && !l.length) delete home.bought[id] }
// ---------------------------------------------------------------- houses from before there were books
/** Kinds that came free until then: with a starting house, from the builders, or with the tearoom. Of these nobody can say which was bought. It is about old saves, so it need not follow starts.ts. */
const FREE = new Set(('art-blossom art-falls art-hollow art-home art-hushwood art-kettle art-lavender art-mill art-orchard-grid art-pears art-poppies art-stones atelier-bed atelier-bedside atelier-chair atelier-lamp atelier-pendant banquette barrel basket bentwood-chair bistro-table blanket-chest blue-bowl book-stack boots branch-chandelier bread-board bud-vases cafe-curtains cake-stand candle-trio chest-of-drawers citrus coat-hooks coat-stand coffee-grinder console copper-pans counter crockery-shelf croissant-board cup-frame cup-on-table cup-shelves deck-oven dried-herbs driftwood-lamp easel espresso-machine feather-bed fern-pot fern-stand fern-trough fiddle-fig fieldstone-fireplace fire-tools floor-cushion folded-throws fruit-bowl garden-lantern gramophone grandfather-clock hall-bench hanging-chair hanging-plant harbour-bed harbour-chair harbour-coffee harbour-lamp harbour-side hedgerow-bed hedgerow-bookcase hedgerow-chair hedgerow-curtains hedgerow-floor-lamp hedgerow-lamp hedgerow-side hedgerow-sofa hedgerow-table herb-pots ikebana indoor-birch indoor-maple ivy-trail jam-jars jewellers-bench keepsake-shelf kettle kitchen-island larder lavender-trough log-basket log-bench low-chair low-sofa mantel-clock matcha-tray menu-board milking-stool moss-wall music-box olive-tree opal-pendant orchard-armchair orchard-bed orchard-bedside orchard-chair orchard-curtains orchard-lamp orchard-pendant orchard-table oval-mirror pastry-case plate-chanterelle plate-fern plate-foxglove plate-moonbell plate-rack portrait-badger portrait-hedgehog portrait-otter portrait-owl pot-rack potting-bench pouffe quilt-ladder range rattan-chair rocking-chair rug-berber rug-braided rug-garden rug-jute rug-persian-red rug-runner rug-stripe sconce-brass shoji-screen sink-unit slab-coffee slab-table stockpot stone-basin stone-cairn stone-fireplace storm-lantern stump-stool tea-set tearoom-counter terrarium till umbrella-stand vase-glass vase-stoneware wall-clock wall-shelf wardrobe washstand welsh-dresser wildflower-jug wine-rack wing-chair zen-tray').split(' '))
/** Requests on the board that paid with any small thing worth less than this. */
const LUCKY = ['smell', 'thin', 'ghost', 'summer'], SMALL = 160
/** Once for a house saved before purchases were written down: what can only have been bought is entered as bought long ago. */
export function openBooks(ctx: Ctx) {
  if (!home.unbooked) return; home.unbooked = false; const n = new Map<string, number>(), add = (id: string, k = 1) => n.set(id, (n.get(id) ?? 0) + k), luck = S.done.some(k => LUCKY.includes(k))
  for (const l of [home.items, ...Object.values(home.sets).map(k => k.items)]) for (const p of l) if (!away(p.room)) add(p.id); const bag = ctx.inventory.all().filter(i => FURN.has(i.id)); if (bag.length < FURN.size / 2) for (const i of bag) add(i.id, i.n) // half the catalogue in the bag was handed out by developer mode, not bought
  for (const [id, k] of n) { const f = FURN.get(id); if (!f || !(f.price > 0) || id.startsWith('_') || FREE.has(id) || offered(id) === 'no' || luck && f.price < SMALL) continue; for (let i = home.bought[id]?.length ?? 0; i < k; i++) (home.bought[id] ??= []).unshift([-1, f.price]) }
}
