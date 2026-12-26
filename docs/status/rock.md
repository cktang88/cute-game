# Rocks and cliffs

## Where it stands, 26 December
- **The owner has chosen the worn wall** ("fix all the issues you mentioned with the rock, you're spot on"). Not yet passed by a fresh judge: four rounds were judged on the older plane-cut wall (best picture 7/7/6/8/7, most 5 to 6), none on this one.
- **How it is made:** `stack.ts` says where the masses stand; `weather.ts` gives each its worn skin, with one bedding through the whole cliff; the fine levels are carved in a worker (`detail.ts`); `grain.ts` bakes one tile of stone (flakes, bedding lines, pits, grain) that every rock wears, painted after the start; `material.ts` colours it; `cliff.ts` raises, tiles and makes it solid. Loose stones: `settle()`, or `settleNow()` for whoever builds after the cliffs. Flora's `rock()` (`plants.ts`) and its rock paint use the same skin, tile and colours.
- **Three sculpted proposals** (`dev/sculpt.ts`, `rock/proposals.jpg`) were made before that word and are kept only as a study.

## Checks
`dev/solid.mjs "Veil cliff|falls boulders" 0` and `1` (drops the hero on the stone), `dev/walk.mjs` (walks the hero at the wall), `dev/time.mjs`. Both measure against the worn skin.
80 drops on low: nobody in stone, 2 above it (2.1 m at 101.5,-130.5; 0.7 m at 103.5,-145.5). One of 14 walks: in a nook 18 m up (106,-132.6) the hero overlaps a stone by up to 0.37 m for a moment before being put out. Triangles on medium: falls 1.34M, foot 1.62M, far 2.54M (before all this 1.61, 1.87, 2.75).
Not verified: time on a laptop; low and high quality by eye; the other places that use flora's rocks have not been looked at one by one.

## Next
Mountains behind the falls, the chalk cliff under the lighthouse, the valley's loose rocks, then the gorge and the rim.
