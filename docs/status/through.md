# The way through

South through the ring of mountains: in behind Blossom Walk (x -61, z 199), out over the Saltings (x -98, z 298). Half a minute without stopping, two to four with a look round.

![the cleft, the hall, the hands, the mouth over the sea](through.jpg)

- **In:** a cleft between two leaning slabs, beside the foot of the goat's stair. Petals from the walk drift into it, and some lie on the ground as far as the first bend.
- **The hall:** a pool under five dripping stones, sun through a crack with ferns below it, a bench, a lantern (it stays lit in the save), and a piece of the Makers' wall with five hands. One is the size of your own: put a paw in it and the drops play the tune they have been trying to play all along.
- **Out:** the sea grows louder past the second bend, then stands in the mouth.

**How it is made.** Nothing was dug: ground and mountain keep their height field and one walks over the top as before. `src/through/way.ts` holds one distance field, without three.js, from which come the drawn stone (`rock.ts`), what one bumps into and stands on and what the lens stays out of (`index.ts`), the light in there (`world/gi.ts`), and the two openings in ground, rock and rock shadow (`cutGlsl`). What stands in the hall is in `hall.ts`.

**Tests** (`src/through/dev`): `walk.mjs` both ways with both cameras, a save made inside, the walk over the top; `hall.mjs` everything one can do in there, and what it costs; `holes.mjs` no sky through the openings; `look.mjs` pictures.

**Costs.** About 66,000 triangles, 37,000 on low, near it only; whole pictures on low 290,000 to 610,000. It adds 0.6 s to loading (0.3 s on low), in slices.

**Not verified:** a real graphics card, a real phone, how the sounds sit together by ear.
