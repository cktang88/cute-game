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
| 5 | forest in place | 6.5 | 7 | 5.5 | 6 | 6.5 | distance 5, middle 5 | - |

By frame, rounds 2, 3, 4, 5: Hushwood 6.5, 6.5, 6, 6.5; garden 5, 6.5, 6.5, 5.5; cherry 6, 4.5, 5.5, 6; pines 5, 6, 6, 6; evening 5.5, 7.5, 7, 7.5; night 4.5, 5.5, 5.5, 4.5; plum (from round 4) 4, 6.5. No frame was kept in any round. **The forest has had its five rounds and did not pass; so did the oak before it.** The elder, cherry and pine never had rounds of their own.

Some frames are not the same picture from round to round: the Hushwood camera moved after round 3, and before round 5 the near plum tree was gone from the plum frame and the near fruit tree from the pines frame. The plum's rise from 4 to 6.5 is therefore mostly a different picture.

Changed in the last round: neighbours differ in depth of colour, darker shade in far crowns, a fuller middle level so the crown keeps its size through the switch, trunks that go into the ground, edges between blossoms, 128 px pictures on medium and low. The judge rated distance and middle distance lower than in round 4 (5 against 6), so the first two did not have the effect intended.

## Cost
Trees only, all passes, shadows included, summed from `tools/cost.mjs`. The cards add two triangles a tree and are not in the sums. "Before" is before the cards.

| | home | village | hushwood | falls | meadow | lake | blossom | pines |
|---|---|---|---|---|---|---|---|---|
| low, before | 167k | 116k | 160k | 44k | 107k | 116k | - | - |
| low, now | 5k | 9k | 58k | 1k | 41k | 14k | - | - |
| high, before | 452k | - | 489k | - | 292k | 273k | 543k | 252k |
| high, now | 178k | - | 234k | - | - | - | 168k | 184k |

Flora and trees together in Hushwood: 1.14M of the shared 1.4M on high, 171k of 350k on low.
Atlas memory, calculated: about 100 MB on high, 25 MB on medium and low, mipmaps included. All kinds use the 128 px size there, not only the round ones.
Setup: trees are grown in a worker (`grove.ts`, `trees.worker.ts`), so that work is off the main thread. The setup step still took 0.87 s here, waiting for the worker and the painted textures included, against 1.18 s before; the 0.5 s target is **not met** by the clock. The photographs take 0.1 to 0.15 s of it on software rendering.

## Checked
- Near and card side by side at 07:00, 12:00, 18:30 and 23:00 (oak): light and colour agree. Done before trees got their own height and lean.
- An 8-frame walk through the switch (oak, morning light) on medium and on low, final state: the crown keeps its shape and size, leaves get a little sharper, no dots. On high only before the last change to the middle level. Not checked for other kinds or for turning on the spot.
- Not checked: the roots of the near plum trunk after the change, because that tree is no longer in the test view.
- Not checked: the path without a worker, and how leaves shrink before a moving camera.

## Missing, most important first
1. Far and middle broadleaf crowns, worst at night (equal round domes) and in the row behind the garden: they need uneven outlines with lobes and sky gaps. The pictures come from the same few shapes, so this wants new shapes, not tuning.
2. Three clear steps of value from one light direction in every crown; a moon side at night is still not visible to the judge.
3. Blossom still reads as round discs: notched petals, mixed sizes, twigs showing.
4. Larger, crisper leaves on lit edges and quiet shade inside.
5. Thickness in the moss, cherry trunks bedded into the grass, and less burnt-out light on the left cherry at 17:00.

## Changes in files owned by others
`flora/index.ts` (levels per shape, one shadow set per kind), `flora/scatter.ts` (accepts a set with shadows only, or with its own material), `house/garden.ts` (trees come from `plainTree`, and its shader draws crowns).
