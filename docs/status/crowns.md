# Crowns (trees)

## State
New technique, live on `main` for all eight kinds. **It has not passed the judge.**

- `crown.ts`: crowns are smooth-joined leaf masses. An opaque inner wall is wrapped on them and leaf sprays are shingled over it. `ringsInto` (pines) and `wrapInto` (round crowns, middle and far) keep the wall closed at any triangle count.
- `crownlight.ts`, `palette.ts`: crown shading from four baked numbers per vertex, so the lit side follows the sun. Colours per kind are in `palette.ts`.
- `trunk.ts`: roots, ridges, knots, hollows and moss cushions. Bark and moss detail is in the tree branch of `material.ts`.
- `trees.ts`: `SPEC` is the place to change a tree's shape. Two shapes per kind, each with its own near, middle and far level.
- Leaves between the camera and the player open like a curtain.

## Judge (fresh hostile judge each round)
| Round | Subject | Beauty | Appeal | Craft | Taste | Style | Crown | Trunk |
|---|---|---|---|---|---|---|---|---|
| 1 | oak | 5.5 | 6 | 4.5 | 5.5 | 6 | 6 | 3.5 |
| 2 | oak | 6 | 6.5 | 5 | 5.5 | 6 | 6.5 | 3.5 |
| 3 | oak | 6 | 6.5 | 5 | 5.5 | 6 | 6 | 4 |
| 4 | oak | 6.5 | 7 | 5.5 | 6.5 | 6.5 | 6.5 | 5.5 |
| 5 | oak | 6 | 6.5 | 5.5 | 6 | 6 | 6 | 6 |
| 1 | forest in place | 5 | 5 | 4 | 5 | 5 | distance 4 | - |
| 2 | forest in place | 6 | 6.5 | 5 | 5.5 | 6 | distance 5, middle 4.5 | - |

Forest round 2 by frame: Hushwood 6.5, cherry 6, evening 5.5, garden 5, pines 5, night 4.5. No frame was kept in any round. The oak stopped at the five-round limit. The elder, cherry and pine never had rounds of their own.

Fixed after round 2 and **not judged since**: combed streaks on the leaf wall, limb ends poking out of crowns, the hard yellow and grey split at dusk, the cherry glowing at night.

## Cost
Trees only, all passes, shadows included (summed from `tools/cost.mjs`, before the last limb trim, which only removes triangles):

| | home | village | hushwood | falls | meadow | lake | blossom | pines |
|---|---|---|---|---|---|---|---|---|
| low (share 175k) | 167k | 116k | 160k | 44k | 107k | 116k | - | - |
| high (share 700k) | 452k | - | 489k | - | 292k | 273k | 543k | 252k |

Trees are inside their half everywhere measured. Flora and trees together were still 1.425M in Hushwood on high, 25k over the shared 1.4M.
Setup: about 0.9 s for all 16 trees in Node. The target of 0.5 s is **not met**; nothing is baked.

## Missing, most important first
1. Middle-distance crowns have leafy edges now, but still want more varied outlines and sky gaps. The judge's main complaint.
2. Bark in Hushwood has one scale and high contrast on every trunk; it needs broad moss, quiet areas and slimmer trunks.
3. Cherry blossoms are all one size and face; the underside is closed, so no branches are seen entering it.
4. Bake the trees, or build them in the worker, to get setup under 0.5 s.
5. Level changes were only checked in stills, not in motion.

## Changes in files owned by others
`flora/index.ts` (levels per shape, one shadow set per kind), `flora/scatter.ts` (accepts a set with shadows only), `house/garden.ts` (trees come from `plainTree`, and its shader draws crowns).
