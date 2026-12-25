# Gather stream

## Done
- **Models** (`models.ts`): every nature item, used by `ctx.items.model/icon`. Perfect and cross-bred kinds are registered as items tagged `perfect` and `cross`.
- **Wild finds** (`wild.ts`): placed by habitat, night-only glowcaps, respawn by day, glints, bushes, shakeable fruit and nut trees with windfalls.
- **Gem seams** (`seams.ts`): three or four blows, optional timing bonus, cracks from each blow, burst, return after a few days. Sites are spread so that no gem is scarce (3 to 19 of each).
- **Garden** (`garden.ts`, `plants.ts`, `props.ts`): beds, seed wheel, brush tilling, planting, watering and harvest, growth that never wilts, neighbours, perfect crops, cross-breeding, orchard, beds to buy.
- **Outdoor display:** plinths, shelf, pots. Everything saves.
- Checks: `node tools/gathertest.mjs` plays the loop (23 checks, including blank icons); `node tools/icons.mjs` draws the icon sheet.

## Judge scores: the bar (8 in every category, one frame kept) was NOT met
Five rounds, a fresh judge each time. No judge kept a frame. The frames are staged views, and the seam views were re-sited between rounds, so gem scores are not strictly like for like.

| | R1 | R2 | R3 | R4 | R5 |
|---|---|---|---|---|---|
| Composition | 5.5 | 5.5 | 5.5 | 6 | 5.5 |
| Lighting | 6 | 6.5 | 6.5 | 6.5 | 6.5 |
| Density | 6 | 6.5 | 6.5 | 7 | 6.5 |
| Material | 5.5 | 5 | 6 | 5.5 | 6 |
| Silhouette | 5.5 | 6 | 6 | 6 | 6.5 |
| Colour | 6.5 | 6.5 | 6.5 | 6.5 | 6.5 |
| Style fit | 6 | 6 | 6.5 | 6.5 | 6.5 |
| Readability | 7.5 | 7.5 | 5.5 (icons blank, a bug since fixed) | 7.5 | 7.5 |

Closest frame every time from round 2: the garden in late afternoon. Fixed after round 5 and not judged again: broken, dotted crack lines.

## Next, mine (from round 5)
1. Gems: darker roots, a bright core, inner fractures, light spilling on the rock.
2. Crops: painted veins, holes and yellowing on big leaves; cabbages that differ.
3. Garden: fuller beds, mulch instead of repeated sprigs, less bare path.
4. Foxglove throats and buds; bent, tapering sunflower stalks. Hazel leaves are too big and flat beside the camera.
5. Apple tree: visible branches, clustered fruit. Icons: acorn, hazelnut, cloudberry, silver.

## Notes for others
- **World:** the sun's soft shadow edges show a fine dither grid on smooth leaves and pumpkins. Also: even turf, the brown hill, near-black shade in the forest and at night, large crystal pillars that outshine the seams.
- **Camera and character:** bushes, big mushrooms and the garden arch hide the player; the player is almost black at night.
- **Budget at high quality:** whole game / without my meshes, measured before the last model edits: garden 452 calls, 5.85M triangles / 360, 4.24M; meadow 332, 4.09M / 291, 3.23M; grove 272, 4.82M / 232, 3.79M; village 590, 8.37M / 509, 6.57M. The target is 350 and 2.5M, so triangles are over even without mine.
- `wear()` and `clearGround()` thin grass around my finds and garden through the shared ground map.
