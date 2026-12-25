# Fruit and baking (src/bake)

## Done
- Bakes are items whose id says how they were made: `bk_<recipe>.<fruit>.<fruit>.<p|g|d>` (pale, golden, dark). Name, colour, look, words and price follow from it. Category `baked`.
- The range in the kitchen says "Bake something" when there is flour. Two recipes to begin with: country loaf, fruit tart. A nut in the loaf invents nut bread.
- Loaf by hand (`board/`): knead on the cafe's board, cover it (an hour and a half of the valley's time, then it waits for ever), shape, flour, cut, oven, out. Your own cuts open as it bakes. "Do it for me" at every step.
- Tart by hand: the cafe's own tart step, so there is one system.
- Both stand on the stall and sell (no change to the shop needed).
- Bettony's letter (`lead.ts`): one of the first mornings, three sacks of flour by the range, steps from picking fruit to the first sale.
- Sixteen new fruits as items with models (`fruit.ts`). Their trees and bushes are flora's.
- Speed: one frame of the loaf costs 0.23 to 0.37 of a valley frame at medium, in software drawing (`dev/cost.mjs`); the cafe's dough, used for kneading, 0.44.
- Tests: `dev/keep.mjs` (saving, letter, steps).
- Dev: House, Baking. Scripts: `src/bake/dev/loaf.mjs`, `sell.mjs`.

## Next
Pie with a lattice; breads, bakes, jam; recipe page; orders; lead letter; judges.

## Needs
- flora: the trees and bushes. shop: tastes and prices for bakes. cafe: `Step.on` taking a scene of ours.

## Judge
Not judged yet.
