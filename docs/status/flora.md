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

Changed after round 5 and not judged: finer willow leaves, narrower seed heads, slightly less saturated grass.

## Cost, high quality, flora only (shadows included)
| Spot | Calls | Triangles |
|---|---|---|
| Home | 119 | 1.13M |
| Meadow | 113 | 1.35M |
| Hushwood | 95 | 1.60M (at the limit) |
| Blossom Walk | 132 | 1.40M |
| Pines | 127 | 1.56M |
| Lake | 109 | 1.30M |

These are six fixed views, not a worst case. Frame rate on a real GPU, LOD popping and shimmer in motion are untested. Tree setup takes about 1 s, over the 400 ms guideline.

## For other streams
- `flora/api.ts`: `treeList()`, `shakeables()`, `shakeTree()`, `clearGround(x, z, r)`, `restoreGround`.
- Plants are cleared from inside any world collider that exists at the first update.
- Seen in our frames, not ours: smooth green dome in Hushwood by `-122,36`; ribbed purple spikes in the lavender; near-black bark and very large flat leaves on fruit trees; spiky root plate in the poppy meadow; black stump near `18,56`.
