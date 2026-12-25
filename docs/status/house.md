# House

**Done**: four houses on one floor plan (Bramble House, The Fernery, Stillwater, Hollow Oak), picked on first entry and changeable from Rooms; 4 starting rooms, 7 to build, a walkable garden terrace in the three new houses; double-height living rooms with big windows on a planted garden; baked room light plus real sun; about 180 furnishings in six collections; decorating mode (B) with catalogue, storage, recolouring, finishes per room and undo; usable things; photo mode (P) with frames. Checked in the real game: in by the front door, choose, build, sleep, move house, save, reload, back out.

**Judge** (fresh reviewer each round): 5.5, 5.5, 6, 6, 6.5. Five rounds, not passed. No frame kept; the terrace came closest (about 7.5), the Hollow Oak kitchen is weakest (about 5.5).
Round 5: light 6.5, materials 6, modelling 6.5, density 6, colour 6.5, nature 6.5, style 7.
Beside the references: Tiny Glade varies every stone and lights one subject, our facade is an even orange with brick patches; House Flipper fills every shelf and gives each lamp its own pool, our big rooms have bare wall and floor; h1 has a dark foreground and misty depth, our garden is as bright as the room.
Changed after round 5 and not judged: garden plants no longer poke through walls, warmer daylight shadows, stronger contact shadows, finer moss panel, calmer mirror.

**Next**: one bright focus per room; plaster and facade wear; curved leaves with veins, lavender made of florets, book covers; a snugger kitchen.

**Needs from others**
- world: ambient occlusion draws dashed lines along straight edges (worktops, rails, ceiling boards), which every judge marked down. In `src/world/pipeline.ts` aoFrag, first line of main: `vec2 vUv = (floor(vUv / uPx) + .5) * uPx;`. Tried in memory only. All judge frames had it applied.
- explore: the outside of the house in the valley is still Bramble House whichever one is chosen. `home.style` in the `house` save slice says which.
- critters: judges find the head too large and saturated next to the rooms.
