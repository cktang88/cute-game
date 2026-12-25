# Flora
**In:** eight grown tree kinds x 3 variants (space colonisation, pipe-model limbs), placed by a small forest-succession simulation with kept view corridors; four-ring instanced grass; ferns, bushes, brambles, saplings, logs, stumps, mushrooms, litter; twelve or so flowers in drifts; lavender rows, bluebell carpets, reeds, lilies, shingle; rocks; petals, pollen, leaves, fireflies.

**Judge: did not pass.** Five rounds, a fresh hostile judge each time, 960x540 or 1280x720 stills.

| Round | Beauty | Appeal | Craft | Adult taste | Style fit |
|---|---|---|---|---|---|
| 1 | 5.5 | 6 | 4.5 | 5.5 | 6 |
| 2 | 6 | 6.5 | 5 | 5.5 | 6 |
| 3 | 6 | 6.5 | 5 | 5.5 | 6 |
| 4 | 6 | 6.5 | 5 | 5.5 | 6 |
| 5 | 6 | 6.5 | 5 | 5 | 6 |

No frame was kept for the reference set. Nearest every round: Hushwood bluebells (`-122,36`). References won every pair. Scores barely moved after round 2, so more tuning of the same technique is unlikely to pass; the first item below needs a different approach.

## What the last judge still wants
1. Crowns: smaller leaf sprays in 3 or 4 silhouettes, cooler shade, more visible limbs. Cards still read as clumps.
2. Values: large shade shapes over meadows, less yellow-green, one bright focal clearing per view.
3. Close-ups: ferns with separate pinnae, veined poppies, smaller seed heads.
4. Ground: thin woodland grass shows soil (`70,-150`); trunk moss reads as speckle; bark needs real relief.
5. Conifers still look tiered at distance.

## Since round 5: director's review and RENDERING-PLAN items
Blind left/right pairs, same camera, two fresh judges who were not told which was new. "New" won every row below.

| Change | Result |
|---|---|
| Grass hue drifts (blue-green, lime, gold) and height drifts | preferred at noon (low-medium) and night (low) |
| Flowers hold to 235 m as two-triangle dabs; more of them in open ground | preferred, high |
| Village square and path edges trimmed | preferred, medium |
| Hushwood at night: near leaves shrink away from 3 m, more fireflies, glowing fungi | preferred, medium-high; some of it is framing |
| View to the Old Mother kept open | preferred, high |
| Trample map in grass and plants (`arcBend`), pale trail | could not tell at first; reworked, preferred, 85% |
| Forest floor by species: needles and cones, acorns, twigs, gone by 25 m, no shadows | acorns preferred; pine litter rejected, reworked, preferred at 60% |

After the last judging, cones got smaller, acorns and twigs slightly larger, and the trail less pale. Those tweaks are unjudged. The trail pair also had different planting, so it is not a pure comparison.

**Not done:** leaves lit per vertex on medium and low (P2); litter from the contact map. The judge also saw a semi-transparent foxglove at the overlook, probably the level-of-detail dither band.

## Cost, flora only (shadows included), triangles before > after
| Spot | low | high | high calls |
|---|---|---|---|
| Home | 308k > 199k | 1.13M > 1.17M | 119 > 126 |
| Meadow | 373k > 221k | 1.35M > 1.39M | 113 > 125 |
| Hushwood | 668k > 313k | 1.60M > 1.56M | 95 > 107 |
| Blossom Walk | 421k > 204k | 1.40M > 1.43M | 132 > 138 |
| Pines | 528k > 258k | 1.56M > 1.58M | 127 > 135 |
| Lake | 350k > 229k | 1.30M > 1.29M | 109 > 111 |

Whole game on low at those spots is still 1.1M to 2.6M, so the under-1M gate is not met; flora is now 8 to 19% of it. Tree setup is about 0.55 s in the headless browser (was 1.1 s): texture painting moved to a worker (`paint.worker.ts`).

These are six fixed views, not a worst case. Frame rate on a real GPU, LOD popping and shimmer in motion are untested.

## For other streams
- `flora/api.ts`: `treeList()`, `shakeables()`, `shakeTree()`, `clearGround(x, z, r)`, `restoreGround`.
- Plants are cleared from inside any world collider that exists at the first update.
- Seen in our frames, not ours: smooth green dome in Hushwood by `-122,36`; ribbed purple spikes in the lavender; near-black bark and very large flat leaves on fruit trees; spiky root plate in the poppy meadow; black stump near `18,56`.
