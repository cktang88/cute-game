# Critters
**In:** 12 species with shell fur, feathers, quills or skin; faces and moods; clothing; all act() clips; controller, camera, mouse, keyboard, gamepad and touch input; mirror panel; footprints, dust and splashes.
**Judge** (fresh reviewer each round, average of eight areas): 5.0, 5.8, 5.9, 5.6, 5.9. Five rounds, not passed. No frame kept; the mirror portrait came closest.
Round 5: faces 7, eyes 7, fur 6, clothing 6, from behind 6, body shape 5, motion 5, style 5.
Beside the references: CRITTERZ has long uneven strands, eyes seated in shaded sockets and one continuous head and body; ours still reads as a very good soft toy, with one shared body plan under twelve heads. First reactions are adoring for red panda, rabbit, hedgehog, mouse, otter; lukewarm for squirrel, badger, frog, owl. Nobody was called mad after round 2.
Changed after round 5 and not judged: tapered squirrel tail, hedgehog chin, coats dimmed to suit the house.

**Next:** separate body builds (shoulders, elbows, long otter, slim deer); brow and cheek planes in the skull; stronger happy face; frog skin; owl chest.

**Checked:** same speed and distance at 30, 60 and 144 fps; jump, glide, swim; mirror changes and saves species and clothes; house camera from 96 spots (1 inside a wall, 15 tight in corners). 14 critters add about 1.0M triangles, 125 draw calls and 0.4 to 0.6 ms of CPU a frame.
**Not checked:** real frame rate (no GPU here), touch, gamepad and pointer lock on a device.

**Needs from others**
- flora: plants between camera and player should clear away completely. Tall flowers and berry bushes hid the player in every judge's random-spot frame.
- world: a swimmer's underwater body turns white, because the shore foam (`touch * 1.3` in `src/world/water.ts`) treats it as shoreline.
- director: the world alone draws 5.7M to 7.5M triangles and about 520 to 600 calls in front of the house.

## For other streams
- `ctx.makeCritter(look)`: call `update` every frame, even when idle. `act()` resolves at its contact moment.
- Clothes: ids are in `WARDROBE` (src/critters/wear.ts): hats felt beret newsboy beanie straw flowers acorn; scarves rust moss cream ink plum mustard; glasses round half square monocle; bags satchel pack basket. `necklace` takes any item id and uses its colour for the stone.
- Natural coats per species: `speciesDef(id).coats` from src/critters/index.ts.
- House: `openMirror(ctx)` from src/critters/index.ts opens the mirror.
- `player.act(kind, at)` turns and steps to `at`. `player.sit(at, yaw)`: `at` is the seat surface; moving or jumping stands up.
