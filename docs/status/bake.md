# Fruit and baking (src/bake)

## Done
- Bakes are items whose id says how they were made: `bk_<recipe>.<fruit>.<fruit>.<p|g|d>` (pale, golden, dark). Name, colour, look, words and price follow from it. Category `baked`.
- The range in the kitchen says "Bake something" when there is flour. Two recipes to begin with: country loaf, fruit tart. A nut in the loaf invents nut bread.
- Loaf by hand (`board/`): knead on the cafe's board, cover it (an hour and a half of the valley's time, then it waits for ever), shape, flour, cut, oven, out. Your own cuts open as it bakes. "Do it for me" at every step.
- Tart by hand: the cafe's own tart step, so there is one system.
- Both stand on the stall and sell (no change to the shop needed).
- Bettony's letter (`lead.ts`): one of the first mornings, three sacks of flour by the range, steps from picking fruit to the first sale.
- Sixteen new fruits as items with models (`fruit.ts`). Their trees and bushes are flora's.
- A pie (`board/pie.ts`): one fruit or two, a lattice laid strip by strip that weaves itself, a pinched rim, juice in the oven. Learnt when the first tart is sold. `board/bench.ts` is the shared table, oven and paw for further bakes.
- The shared tart takes every fruit (`moreFruit` in cafe/tart/fruit.ts).
- Speed, one frame against a valley frame at medium, software drawing (`dev/cost.mjs`): loaf 0.20 to 0.26, pie 0.29, kneading 0.19. Not tried on a real graphics card.
- Breads (`looks.ts`, one board and one shader): country, nut, sourdough (from a starter you name; it sleeps, it cannot die), soda (no waiting), milk, baguette (two at a time), oat, brioche. Neighbours tell you the recipes as bakes are sold; locked ones say how, with a count.
- Selling: up to six of a bake lie together in one place on the stall, loaves in a basket, tarts and pies on a stand (`display.ts`); every neighbour has a taste (`taste.ts`); each buys at most one bake a day, and not every day (`hungry` in shop/market.ts); more of one recipe on a day fetches less.
- Tests: `dev/breads.mjs`, `dev/stall.mjs`, `dev/pie.mjs`, `dev/tarts.mjs`.
- Tests: `dev/keep.mjs` (saving, letter, steps).
- Dev: House, Baking. Scripts: `src/bake/dev/loaf.mjs`, `sell.mjs`.

## Next
Pie with a lattice; breads, bakes, jam; recipe page; orders; lead letter; judges.

## Needs
- flora: the trees and bushes. shop: tastes and prices for bakes. cafe: `Step.on` taking a scene of ours.

## Judge
Not judged yet.

## Judged
- Round 1 (pictures only): fail. Crust 5, pastry 6, fruit 4, light 5, shape 4.5, dressing 4, stall 4, panel 5, style 5.5. Since then: the torn cut, flat seated bases, baguette, brioche and milk bread shapes, crust gradient, cherries, darker filling, thinner strips, a kitchen and things on the table (`board/set.ts`), pictures on the recipe cards. Not yet: light and the bare wall at the stall (shop's), one main button in the panel.
