# Crowns (trees)

## State
New technique, live on `main` for all eight kinds. **It has not passed the judge.**

- `crown.ts`: crowns are smooth-joined leaf masses. An opaque inner wall is wrapped on them and leaf sprays are shingled over it. `ringsInto` (pines) and `wrapInto` (round crowns, middle level) keep the wall closed at any triangle count.
- `crownlight.ts`, `palette.ts`: crown shading from four baked numbers per vertex, so the lit side follows the sun. Colours per kind are in `palette.ts`.
- `poise` in `trees.ts`: every tree has its own height and lean, from where it stands. The second shape of oak, beech and maple is open, with limbs and sky showing.
- `trunk.ts`: roots, ridges, knots, hollows and moss cushions. Bark and moss detail is in the tree branch of `material.ts`.
- `trees.ts`: `SPEC` is the place to change a tree's shape. Two shapes per kind, each with a near and a middle level. The third level in `buildTree().lods` is only for gather's orchard.
- `impostor.ts`: beyond about 45 m every tree is one card. At start each shape is photographed from eight sides and from above into an atlas that stores leaf tone, normal and openness, not colour, so cards are lit by the same shader as real trees. All far trees are one draw call (`flora:treesfar`).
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
| 3 | forest in place | 6.5 | 7 | 5.5 | 6 | 6.5 | distance and middle 6 | - |
| 4 | forest in place | 6.5 | 6.5 | 5 | 6 | 6.5 | distance and middle 6 | - |

By frame, rounds 2, 3, 4: Hushwood 6.5, 6.5, 6; garden 5, 6.5, 6.5; cherry 6, 4.5, 5.5; pines 5, 6, 6; evening 5.5, 7.5, 7; night 4.5, 5.5, 5.5; plum (new in round 4) 4. The Hushwood view moved between rounds 3 and 4, so those two are not the same picture. No frame was kept in any round. The oak stopped at the five-round limit. The elder, cherry and pine never had rounds of their own.

Changed after round 4 and **not judged since**: slabs of leaf wall hanging in the cherries (removed), bare spikes on boughs (now carry leaves), the dot pattern where a card takes over (now leaf patches), grain on smooth bark, one moonlit shoulder at night.

## Cost
Trees only, all passes, shadows included, summed from `tools/cost.mjs`. The cards add two triangles a tree and are not in the sums. "Before" is before the cards.

| | home | village | hushwood | falls | meadow | lake | blossom | pines |
|---|---|---|---|---|---|---|---|---|
| low, before | 167k | 116k | 160k | 44k | 107k | 116k | - | - |
| low, now | 5k | 9k | 54k | 1k | 37k | 14k | - | - |
| high, before | 452k | - | 489k | - | 292k | 273k | 543k | 252k |
| high, now | 95k | - | 214k | - | - | - | 254k | 182k |

Home and Hushwood on low, and home, Hushwood and Blossom on high, are from the final state; the rest are from just before the last fixes. Flora and trees together in Hushwood on high: 1.12M of the shared 1.4M.
Atlas memory, calculated: about 100 MB on high, 56 MB on medium, 39 MB on low, mipmaps included.
Setup: trees are grown in a worker (`grove.ts`, `trees.worker.ts`), so that work is off the main thread. The setup step still took 0.87 s here, waiting for the worker and the painted textures included, against 1.18 s before; the 0.5 s target is **not met** by the clock. The photographs take 0.1 to 0.15 s of it on software rendering.

## Checked
- Near and card side by side at 07:00, 12:00, 18:30 and 23:00 (oak): light and colour agree. Done before trees got their own height and lean.
- A 10-frame walk through the switch (oak, morning light, high), after the last change: no jump and no dots. Not checked for other kinds, for turning on the spot, or on medium and low.
- Not checked: the path without a worker, and how leaves shrink before a moving camera.

## Missing, most important first
1. The near plum trunk (gather's orchard uses this trunk code): roots end in a straight edge on the ground, and the wood still looks smooth.
2. Blossom close up reads as overlapping discs; it wants petals with edges and direction.
3. Far crowns at night and dusk are still too alike in outline.
4. Shaded crowns want two or three clear steps of value.
5. The hard yellow and teal split at dusk.

## Changes in files owned by others
`flora/index.ts` (levels per shape, one shadow set per kind), `flora/scatter.ts` (accepts a set with shadows only, or with its own material), `house/garden.ts` (trees come from `plainTree`, and its shader draws crowns).
