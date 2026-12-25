# Explore

## Done
- All 16 places, 32 small finds, night trail, wayside pieces, wildlife, map on M, puzzles.
- Finding your way without the map: belfry (-54,-93), treetop boat (-121,44), tethered balloon you can ride (6,-174), Silver Thread waterfall on the west rim, a 15 m mushroom at the Hollow, 71 waymarks along the paths. Look-outs at the top of the first three fill in the map.
- `node tools/legible.mjs` measures it (`--before` leaves the new landmarks out). Reasons and rules: `docs/refs/explore.md`.

| | before | now |
|---|---|---|
| land that sees a skyline landmark | 84.5% | 92.7% |
| land that sees two or more | 68.2% | 84.8% |
| longest path stretch with none | 10 s | 7 s |
| dry land you can walk to by slope (ignores colliders) | 100% | 100% |


## Judge scores (did not pass; all five rounds used)
| round | silhouette | material | density | light | grounding | style | overall |
|---|---|---|---|---|---|---|---|
| 1 | 6 | 4.5 | 4.5 | 5 | 4 | 5.5 | 5 |
| 2 | 6.5 | 5 | 5 | 5.5 | 5.5 | 6 | 5.5 |
| 3 | 6.5 | 5 | 6 | 6 | 5.5 | 6.5 | 6 |
| 4 | 7 | 5 | 5.5 | 5.5 | 5 | 6.5 | 6 |
| 5 | 7 | 5 | 6 | 6 | 5 | 6 | 6 |

The landmarks came after round 5 and have not been judged.

## Next
- Southern edge and the wood round (-40,-40) still have blind patches; path 9 has 7 s without a landmark near (-84,169).
- Smooth boulders, tube-like stump roots, competing glows, top log of the wayside pile.
- Triangles: explore adds 1.4 to 3 M in high quality (village is worst). Draw calls are 65 to 111 of the 120 allowed, from four views.

## Needs from others
- Flora: I added `SIGHT` to `place.ts`. It drops trees on ten sightlines after the forest has grown; no other tree moves. Tall grass still hides low things beside paths; a falling leaf near the lens reads as a yellow disc.
- World: sun shadow edges are dotted or sawtooth (`sun.ts`); path chips are evenly spaced.
- Everybody: high quality views run 200 to 670 draw calls and 2 to 9.3 M triangles in total.
