# Crowns (trees)

## Growth forms (latest job)
- `flora/forms.ts` holds the outlines: tall, lean, split, open, umbrella, low, plus three firs. Every crown is one joined mass with a dominant lobe; `SPEC[kind].forms` says which a kind grows. Oak, birch, beech, maple, elder and pine have three shapes each, willow and cherry two (22 of 24 atlas slots). Fruit trees have no forms and are built as before.
- Each shape casts its own shadow. High uses 224 px pictures (it was 256) because there are more of them.
- `relief()` in `place.ts` makes groups of tall trees and openings with young ones by size alone. No tree changes place, but `treeList()` reports other heights and trunk sizes, so some things placed around trees (fruit trees, fences) have moved.
- Trees taller than usual keep their detail longer, up to 1.35 times the distance (`stretch` in `scatter.ts`, and both shaders).
- Bark and inner walls change level in patches, not screen dots. Leaves shrink away from 3 m to 1.5 m from the lens.
- Mountain spruces in `backdrop.ts`: eight pictures instead of two, in denser groups of mixed height.
- No dead tops and no broken tops: the outline judge called the dead limbs the worst shape on the sheet, and flat tops read as faults.

Judging. Outlines as black shapes, sorted blind: 3 of 20 passed, then 3 of 17. The outlines were changed again after that and NOT sorted again. In the game, two rounds with fresh judges:

| Round | middle | far | mountain conifers | clumps, skyline | night and evening | overall |
|---|---|---|---|---|---|---|
| 1 | 6 | 5.5 | 5.5 | 6 | 5.5 | 5.5 |
| 2 | 6 | 5.5 | 5 | 5.5 | 6 | 5.5 |

Not a pass. After round 2 a faulty spruce picture (it drew as a flat-topped block, most likely the "chewed tops" the judge named) was replaced; not judged again.
What the judges still want: distinct leaf masses with dark gaps at 20 to 60 m, pale mist between rows instead of a teal wash, light through leaves in the evening, less cyan at night, and the great tree (not ours) in the same colours as the wood.

Cost, before and after on the same day: Hushwood high 2.55M and 447 calls, now 2.52M and 476. Home high 2.40M and 560, now 2.36M and 580. Trees in Hushwood 222k (limit 250k), flora with trees 1.39M. Low 0.60M in Hushwood.

## State
New technique, live on `main` for all eight kinds. **It has not passed the judge.**

- `crown.ts`: crowns are smooth-joined leaf masses. An opaque inner wall is wrapped on them and leaf sprays are shingled over it. `ringsInto` (pines) and `wrapInto` (round crowns, middle level) keep the wall closed at any triangle count.
- `crownlight.ts`, `palette.ts`: crown shading from four baked numbers per vertex, so the lit side follows the sun. Colours per kind are in `palette.ts`.
- `poise` in `trees.ts`: every tree has its own height and lean, from where it stands. 
- `trunk.ts`: roots, ridges, knots, hollows and moss cushions. Bark and moss detail is in the tree branch of `material.ts`.
- `rootsInto` in `trunk.ts`: tapering roots that fork and run into the ground, with grass (`lap` in `trees.ts`) growing over their edges. `yawOn` in `scatter.ts` packs the slope under a tree into its yaw as whole turns, and the shader lays the foot of the tree along it.
- `blossom.ts`: real flowers (five cupped notched petals, dark throat, stamens) within about 3 m of the camera, on cherries and on fruit trees in bloom. One pool follows the camera; the cards shrink where the flowers swell. A new kind of flowering tree adds itself to `bearers`.
- `trees.ts`: `SPEC` is the place to change a tree's shape. Two or three shapes per kind, each with a near and a middle level. The third level in `buildTree().lods` is only for gather's orchard.
- `impostor.ts`: beyond about 45 m every tree is one card. At start each shape is photographed from eight sides and from above into an atlas that stores leaf tone, normal and openness, not colour, so cards are lit by the same shader as real trees. All far trees are one draw call (`flora:treesfar`).
- Leaves between the camera and the player open like a curtain (`crownGap` in `material.ts`). About a third of the sprays stay at reduced size, so a crown thins but is never bare. Fruit in trees follows the same rule (`hanging` in `gather/materials.ts`); picking does not depend on it.
- Cherries and fruit trees (`twigs` in `SPEC`) end their limbs in forking twigs with leaves on the tips (`sprig` in `trees.ts`).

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

**After round 5, not judged** (the director will show the forest to a judge in the whole-game review): the roots and the real flowers.

## Cost
Trees only, all passes, shadows included, summed from `tools/cost.mjs`. The cards add two triangles a tree and are not in the sums. "Before" is before the cards.

| | home | village | hushwood | falls | meadow | lake | blossom | pines |
|---|---|---|---|---|---|---|---|---|
| low, before | 167k | 116k | 160k | 44k | 107k | 116k | - | - |
| low, now | 5k | 9k | 61k | 1k | 43k | 14k | - | - |
| high, before | 452k | - | 489k | - | 292k | 273k | 543k | 252k |
| high, now | 117k | - | 253k | - | - | - | 294k | 195k |

The camera is not in quite the same place on every run, so home and Blossom vary between measurements.
Flora and trees together in Hushwood: **1.42M on high, over the shared 1.4M**, at tp [-126,34,2.6]; 184k of 350k on low. Trees are 253k of the 1.42M and did not grow since the last measurement; grass and flowers did.
Real flowers, standing right at a cherry: 47k to 171k triangles on high, 21k to 50k on low, nothing further away.
Atlas memory, calculated: about 100 MB on high, 25 MB on medium and low, mipmaps included. All kinds use the 128 px size there, not only the round ones.
Setup: trees are grown in a worker (`grove.ts`, `trees.worker.ts`), so that work is off the main thread. The setup step still took 0.87 s here, waiting for the worker and the painted textures included, against 1.18 s before; the 0.5 s target is **not met** by the clock. The photographs take 0.1 to 0.15 s of it on software rendering.

## Checked
- Near and card side by side at 07:00, 12:00, 18:30 and 23:00 (oak): light and colour agree. Done before trees got their own height and lean.
- An 8-frame walk through the switch (oak, morning light) on medium and on low, final state: the crown keeps its shape and size, leaves get a little sharper, no dots. On high only before the last change to the middle level. Not checked for other kinds or for turning on the spot.
- Roots of two apples, two plums and a cherry from 2.5 to 4 m, on flat ground and on a steep slope, on high; an apple and a cherry on low. The rest of the forest gets the same roots but was not looked at one by one.
- Seven steps towards a cherry on high: the flowers swell in with no jump. Blooming apple and plum seen once each. Not checked at night or on medium.
- Tree between camera and player, from four sides at 10:00 on high: an apple, a plum, a pear and a cherry; apple and cherry on low. `tools/gathertest.mjs`: all 28 checks pass. Not checked: medium, night, and trees in the player's own garden.
- Not checked: the path without a worker, and how leaves shrink before a moving camera.

## Missing, most important first
1. Far and middle broadleaf crowns, worst at night (equal round domes) and in the row behind the garden: they need uneven outlines with lobes and sky gaps. The pictures come from the same few shapes, so this wants new shapes, not tuning.
2. Three clear steps of value from one light direction in every crown; a moon side at night is still not visible to the judge.
3. Blossom beyond 3 m is still cards and reads as round shapes at 4 to 8 m.
4. Larger, crisper leaves on lit edges and quiet shade inside.
5. Thickness in the moss, visible bare soil at the roots (there is grass, no soil), and less burnt-out light on the left cherry at 17:00.

## Changes in files owned by others
`flora/index.ts` (levels per shape, one shadow set per kind), `flora/scatter.ts` (accepts a set with shadows only, or with its own material), `house/garden.ts` (trees come from `plainTree`, and its shader draws crowns). For the last job: `gather/orchard.ts` (slope in the yaw, reports trees in bloom), `gather/wild.ts` (fruit trees sunk 4 cm instead of 13, ground contact stamped wider), and the tree and flower branches of `flora/material.ts`.
