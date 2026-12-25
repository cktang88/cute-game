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

## Close-up rework (director's rounds of 06:14 to 06:52)
- `hero.ts`: real curved geometry within 5 to 8 m for ferns, bluebells, poppies, daisies, cornflowers, buttercups, foxgloves, lupins, clover, and a new broad glossy leaf (`broad0`, `broad1`). Veins are drawn in the material from uv. Left out on low.
- Culling is per plant, not per 14 m cell. Before, whole cells were drawn at every level and hidden in the shader (bluebells 651k triangles in Hushwood, now about 26k before the new close-ups).
- Small plants and leaf cards between the camera and the player shrink away. Grass and trunks do not.
- Short turf patches with clover, mixed flower paths, flowers on slopes, lighter blue-green shade in grass, craggier rocks with moss on top only.

Blind pairs against main: new preferred in 7 of 9. Several of those were partly framing luck. Close-up craft scores, old to new: 3 to 7, 4 to 5, 5 to 7, 5 to 7. The two losses were the open meadow at `16,-57` (too few flowers) and trunk moss I had stretched. Both were changed afterwards and **not judged again**. The merge with the new crowns was also not judged.

**Not done:** the two hero square metres judged beside references; zone-by-zone value composition; night mismatch between pale and dark bush leaves; leaves lit per vertex on medium and low; litter from the contact map.

## Cost, flora with crowns (shadows included), measured after merging the crowns work
| Spot | high triangles | high calls | low triangles | whole game, high | whole game, low |
|---|---|---|---|---|---|
| home | 446k | 66 | 160k | 2.54M | 0.96M |
| meadow | 774k | 57 | 181k | 2.75M | 1.21M |
| hush | 751k | 62 | 182k | 2.46M | 1.17M |
| blossom | 1062k | 127 | 149k | 2.05M | 0.62M |
| pine | 1089k | 102 | 175k | 2.13M | 0.53M |
| lake | 715k | 49 | 175k | 2.54M | 0.85M |

Limits: 1.4M high, 350k low. Six fixed views, not a worst case; crown parts with new names may be missing from the flora columns. Frame rate on a real GPU, LOD popping and shimmer in motion are untested.

## For other streams
- `flora/api.ts`: `treeList()`, `shakeables()`, `shakeTree()`, `clearGround(x, z, r)`, `restoreGround`.
- Plants are cleared from inside any world collider that exists at the first update.
- Seen in our frames, not ours: smooth green dome in Hushwood by `-122,36`; ribbed purple spikes in the lavender; near-black bark and very large flat leaves on fruit trees; spiky root plate in the poppy meadow; black stump near `18,56`.
- Not ours, seen in our frames: smooth mossy boulders by `-123,32` and in the falls pool; comb-like striped fronds near `-126,34`.
