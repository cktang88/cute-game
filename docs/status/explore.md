# Explore

## Done
- All 16 places, 32 small finds, night trail, wayside pieces, wildlife, map on M, puzzles.
- Finding your way without the map: belfry (-54,-93), treetop boat (-121,44), tethered balloon you can ride (6,-174), Silver Thread waterfall on the west rim, a 15 m mushroom at the Hollow, 71 waymarks along the paths. Look-outs at the top of the first three fill in the map.
- Old Faithful (-20,195), a 23 m sunflower whose face follows the sun, covers the southern wood.
- The house outside follows the house inside (`style` in `src/house/styles.ts`): Bramble House, The Fernery, Stillwater, Hollow Oak, one footprint and porch, with the place name to match. `Place.drop()` takes a place out again, colliders and all.
- Shop: `HOMES` in `src/shop/places.ts` already works out the village doors from my layout and agrees with it, so there is no `DOORS` export.
- Corner map: closer in, and painted in about half the time after loading.
- Levels of detail for every place and animal (`src/explore/lod.ts`, made in a worker): one draw call per mesh still, separate cheap versions for the far view, the lake mirror and both shadow cascades. New places get it from `finish()`. `tools/cost.mjs` now waits for the worker.
- Kite strings are warm twine that sags and fades out by 85 m. The near-black stump by the house is rebuilt.
- `node tools/legible.mjs` measures it (`--before` leaves the new landmarks out). Reasons and rules: `docs/refs/explore.md`.

| | before | now |
|---|---|---|
| land that sees a skyline landmark | 84.5% | 94.6% |
| land that sees two or more | 68.2% | 88.4% |
| longest path stretch with none | 10 s | 3 s |
| dry land you can walk to by slope (ignores colliders) | 100% | 100% |


## Judge scores (did not pass; all five rounds used)
| round | silhouette | material | density | light | grounding | style | overall |
|---|---|---|---|---|---|---|---|
| 1 | 6 | 4.5 | 4.5 | 5 | 4 | 5.5 | 5 |
| 2 | 6.5 | 5 | 5 | 5.5 | 5.5 | 6 | 5.5 |
| 3 | 6.5 | 5 | 6 | 6 | 5.5 | 6.5 | 6 |
| 4 | 7 | 5 | 5.5 | 5.5 | 5 | 6.5 | 6 |
| 5 | 7 | 5 | 6 | 6 | 5 | 6 | 6 |

The landmarks came after round 5 and were judged once, by a new reviewer: **5.5 overall, not a pass**.

| | silhouette | material | density | light | grounding | style | all |
|---|---|---|---|---|---|---|---|
| belfry, far | 6 | 5 | 6 | 5 | 5 | 6 | 5.5 |
| belfry, top | 5 | 5 | 7 | 6 | 3 | 5 | 5 |
| treetop boat | 7 | 5 | 7 | 6 | 5 | 6 | 6 |
| balloon | 6 | 4 | 6 | 5 | 6 | 5 | 5 |
| Silver Thread | 3 | 2 | 3 | 4 | 2 | 3 | 3 |
| giant mushroom | 8 | 6 | 8 | 8 | 7 | 8 | 7.5 |
| waymark in the bluebells | 5 | 5 | 8 | 7 | 6 | 6 | 6 |
| belfry, base | 6 | 6 | 7 | 5 | 6 | 6 | 6 |

Changed since, not judged again: Silver Thread rebuilt in steps with wet rock and planting; bell hung from a full beam, broken pillar stones, roof poles seated; seams and tapes on the balloon, moire gone; hull planks run through; waymarks are weathered stones with small lit toadstools. The sunflower and the three new house exteriors have not been judged at all.

## Next
- Ground near (-80,160), (-200,40) and the wood round (-40,-40) still has small patches with no landmark in sight.
- Tube-like stump roots, competing glows, bare slopes beside Silver Thread.
- Triangles, explore only: low is inside 200k at the six spots measured (worst village 175k, Hushwood 166k); high inside 700k (worst village 393k).

## Needs from others
- Flora: I added `SIGHT` to `place.ts`. It drops trees on ten sightlines after the forest has grown; no other tree moves. Tall grass still hides low things beside paths; a falling leaf near the lens reads as a yellow disc.
- Flora: of the props you listed, only the stump at (16,60) was mine. At (-122,36) I found only an elder trunk and its mossy base; the ribbed pale lavender spikes and the root plate in the poppies match nothing I place.
- World: sun shadow edges are dotted or sawtooth (`sun.ts`); path chips are evenly spaced.
- Everybody: high quality views run 200 to 670 draw calls and 2 to 9.3 M triangles in total.
- Flora: the reviewer saw smooth inner shells and smeared streaks in tree canopies (right of the belfry base, the conifers behind the balloon).
