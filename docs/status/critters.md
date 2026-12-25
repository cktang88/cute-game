# Critters
**In:** 12 species with shell fur, feathers, quills or skin; faces and moods; clothing; all act() clips; controller, camera, mouse, keyboard, gamepad and touch input; mirror panel; footprints, dust and splashes.
**Next:** tuning in the real light, judge rounds.

## For other streams
- `ctx.makeCritter(look)`: call `update` every frame, even when idle. `act()` resolves at its contact moment.
- Clothes: ids are in `WARDROBE` (src/critters/wear.ts): hats felt beret newsboy beanie straw flowers acorn; scarves rust moss cream ink plum mustard; glasses round half square monocle; bags satchel pack basket. `necklace` takes any item id and uses its colour for the stone.
- Natural coats per species: `speciesDef(id).coats` from src/critters/index.ts.
- House: `openMirror(ctx)` from src/critters/index.ts opens the mirror.
- `player.act(kind, at)` turns and steps to `at`. `player.sit(at, yaw)`: `at` is the seat surface; moving or jumping stands up.
