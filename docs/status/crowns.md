# Crowns (trees)

## State
New technique, live on `main` for all eight kinds. **It has not passed the judge.**

- `crown.ts`: crowns are smooth-joined leaf masses. An opaque inner wall is wrapped on them and leaf sprays are shingled over it. `ringsInto` (pines) and `wrapInto` (round crowns, middle level) keep the wall closed at any triangle count.
- `crownlight.ts`, `palette.ts`: crown shading from four baked numbers per vertex, so the lit side follows the sun. Colours per kind are in `palette.ts`.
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

By frame, round 2 then round 3: Hushwood 6.5, 6.5; garden 5, 6.5; cherry 6, 4.5; pines 5, 6; evening 5.5, 7.5; night 4.5, 5.5. No frame was kept in any round; the evening was called the only candidate. The oak stopped at the five-round limit. The elder, cherry and pine never had rounds of their own.

Changed after round 3 and **not judged since**: the cherry. Its low score came from round blossom stamps and from limbs cut off between clumps. It now has ragged sprigs, more and smaller clumps, and whole boughs.

## Cost
Trees only, all passes, shadows included, summed from `tools/cost.mjs`; the first row is before the cards. The cards add two triangles a tree and are not in the sums.

| | home | village | hushwood | falls | meadow | lake | blossom | pines |
|---|---|---|---|---|---|---|---|---|
| low, before | 167k | 116k | 160k | 44k | 107k | 116k | - | - |
| low, now | 5k | 9k | 54k | 1k | 37k | 14k | - | - |
| high, before | 452k | - | 489k | - | 292k | 273k | 543k | 252k |
| high, now | 165k | - | 215k | - | - | - | 253k | 182k |

Flora and trees together in Hushwood on high: 1.15M of the shared 1.4M. Hushwood and Blossom on high were measured after the last cherry change, the rest just before it.
Atlas memory, calculated: about 100 MB on high, 56 MB on medium, 39 MB on low, mipmaps included.
Setup: about 0.8 s to build all 16 trees in Node, target 0.5 s **not met**. Taking the photographs adds about 0.1 s of main-thread time here, on software rendering; not measured on a real graphics card.

## Checked
- Near and card side by side at 07:00, 12:00, 18:30 and 23:00 (oak): light and colour agree.
- A 16-frame walk through the switch (oak, noon): no jump, some dither for about 5 m. Not checked for other kinds, for turning on the spot, or on medium and low.

## Missing, most important first
1. The middle-distance belt is one value: it wants dark gaps, visible trunks and more difference in height.
2. Night has no moon side on far crowns.
3. Bark: one cell pattern on every trunk, plank-like stripes on oaks, hard moss edges.
4. Dark canopies seen from below want light inside them.
5. Setup under 0.5 s.

## Changes in files owned by others
`flora/index.ts` (levels per shape, one shadow set per kind), `flora/scatter.ts` (accepts a set with shadows only, or with its own material), `house/garden.ts` (trees come from `plainTree`, and its shader draws crowns).
