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

No frame was kept for the reference set. The oak stopped at the five-round limit. After the forest round a real bug was fixed (streaks on every rotated tree: the wall texture was projected in the wrong frame); the forest has not been judged since. The elder, cherry and pine never had rounds of their own.

## Cost
Trees only, main view, triangles, at 11:00, taken before the last small changes (pine rows, cherry distance) except home and pines on high:

| | home | meadow | hush | blossom | pines | lake |
|---|---|---|---|---|---|---|
| high, old trees | 88k | 269k | 346k | 210k | - | - |
| high, now | 70k | 232k | 199k | 217k | 262k | 176k |
| low, old trees | 74k | 197k | 224k | 94k | 275k | 125k |
| low, now | 63k | 103k | 86k | 36k | 135k | 97k |

Tree draw calls on high: home 14 to 16, meadow 18 to 21, hush 22 to 21, blossom 21 to 19. Home and meadow are over the "no more calls" target, and blossom was slightly over on triangles.
Setup: about 0.95 s for all 16 trees in Node. The target of 0.5 s is **not met**; nothing is baked yet.

## Missing, most important first
1. Middle and far round crowns read as plain domes, worst on hillsides at night and at dusk. They need lobed outlines and leafier edges.
2. Cherries at middle distance merge into a hedge; they want separate clumps with sky between.
3. Dusk leaves are still too yellow when backlit close up.
4. Bark in Hushwood repeats; it needs broader moss and bare patches.
5. Bake the trees, or build them in the worker, to get setup under 0.5 s.
6. Level changes were only checked in stills, not in motion.

## Changes in files owned by others
`flora/index.ts` (levels per shape, one shadow set per kind), `flora/scatter.ts` (accepts a set with shadows only), `house/garden.ts` (trees come from `plainTree`, and its shader draws crowns).
