# Rocks and cliffs

## Where it stands, 26 December
- **The owner has chosen the worn wall** ("fix all the issues you mentioned with the rock, you're spot on"). Not yet passed by a fresh judge: four rounds were judged on the older plane-cut wall (best picture 7/7/6/8/7, most 5 to 6), none on this one.
- **How it is made:** `stack.ts` says where the masses stand; `weather.ts` gives each its worn skin, with one bedding through the whole cliff; the fine levels are carved in a worker (`detail.ts`); great masses step back 20 to 45 cm along their bedding, and lose a corner here and there (`ledge` in `weather.ts`); `grain.ts` bakes two tiles, fractures and grain with pits, painted after the start, and `sWorn` lays them on: a few long bedding lines, fractures gathered along them and at edges, calm stone between; `material.ts` colours it; `cliff.ts` raises, tiles and makes it solid. Loose stones: `settle()`, or `settleNow()` for whoever builds after the cliffs. Flora's `rock()` (`plants.ts`) and its rock paint use the same skin, tile and colours.
- **Three sculpted proposals** (`dev/sculpt.ts`, `rock/proposals.jpg`) were made before that word and are kept only as a study.

## Checks
`dev/solid.mjs "Veil cliff|falls boulders" 0` and `1` (drops the hero on the stone), `dev/walk.mjs` (walks the hero at the wall), `dev/time.mjs`. Both measure against the worn skin.
79 drops on low: nobody in stone, 2 above it (0.56 m at 101.5,-148.5; 0.36 m at 171.5,-109.4). 14 walks: nobody in stone; the player asks the stone after every move (`guard` in `cliff.ts`).
Triangles on medium: falls 1.22M, foot 1.38M (1.43M once every fine tile is in), far 2.55M; before all this 1.61, 1.87, 2.75.
Not verified: time on a laptop; low and high quality by eye; the other places that use flora's rocks have not been looked at one by one.

## Next
Mountains behind the falls, the chalk cliff under the lighthouse, the valley's loose rocks, then the gorge and the rim.

## The mountains round the valley

`massif.ts` (asks, raises, collision), `massif.work.ts` (carves, in a worker), `massif.worker.ts`. The steep of the rim is covered with leaning buttresses in the stone of the falls, five times as large: one bedding for the range, gullies between, meadow on ledges, snow only on flat tops above about 100 m. `blunt()` in `layout.ts` takes away the thin blades the weathering of the height grid had left on the rim; that was where the needles came from.

Checked on medium: no usable thing and no road under stone (every interactable, a 3 m grid over the ring); 48 walks outward with real keys, one 17 cm into stone, none through it; collision against the drawn stone at 60 places, nearly all within half a metre, one 1.7 m off at an edge; the five gathering parts and the balloon pass. Things that stand on steep ground on purpose need a line in `KEEP` in `massif.ts`.

The shape was chosen from several versions built in the game, not from three grey sketches. Not done: scree at the foot, a fresh judge, times on a real laptop, low and high quality by eye.

### Judge, round 5: not passed

Six of our frames among six references: shape 5.6 (references 7.6), light and shade 5.8 (7.3), charm 7.2 (7.8); ours ranked 7 to 12 of 12. "Soft, inflated forms with detail drawn on top." Wanted: fewer and bigger masses, hard breaks between planes, one direction of fracture, fallen blocks and soil at the foot. Faults named in the mountains: a stepped shadow edge, saw-tooth skyline, visible triangles. Not fully blind: one reference carries a copyright line.

After it: the mountains' shadows are cast by a finer mesh and their triangles no longer shade flat; the two pale columns are hewn unlike each other (`hew` in `cliffs.ts`), with fallen stones at their foot. `?stone=hard` in the address shows the whole stone with straighter breaks and flatter faces, for comparing; the usual game is unchanged by it. Still open: the pointed west peak with the triple fall, scree along the mountains' feet, a shadow edge that is still straight in one place.
