# Play: something to do at every place
Folder `src/play`. The table of what is where, and the threads: `docs/refs/activities.md`. Words for the threads: `docs/refs/almanac.md`.

## How it is made
- `index.ts` puts everything in and lists it for the map (`doings`). Developer panel, group Activities: one button for each.
- `bar.ts` the line of keys below; `still.ts` the held picture at an end (`still`: the hero stands; `glance`: only the lens leaves, for somebody who is sitting).
- An activity takes the hero with `player.carry({...})`. With the steady camera on (the default) it gives `eye`, a level point that moves slowly: the lens never swings, bobs or rolls with the thing.
- What others may ask: `SCENT` (steam.ts), `MOTHS` (moths.ts), `TUNE` (tune.ts), `PICTURES` (pictures.ts).

## Threads
| Thread | First step | End |
|---|---|---|
| Scent | lavender in bundles | a bath-house that smells of it, six evenings of talk |
| Birds | sitting still in Hushwood | feathers, and who they are for |
| Lamplight | light every cap in the Hollow | moths over the great crystal and at the Tuesday door |
| Songs | a tune at the Listening Stones | neighbours hum it |
| Pictures | a drawing at Blossom Walk | four drawings, near four doors |
| Water | shop's, on `bark.ts` | theirs |

## Checks
`node src/play/dev/<name>.mjs 20`: one for each activity, real keys, from first step to last. `break.mjs 20 <name>`: eleven interruptions. `comfort.mjs`: what the lens does by itself, everywhere. `saves.mjs`: old and broken saves.

## Not known
- Speed on a real graphics card, pad and touch in the hand, and how anything sounds: nothing here can measure or hear them.
- How long the Chalk Hare takes a person: a script needs 2.4 to 2.9 minutes.

## Not built
- Snow sledging. Somebody on the road looking up when a limb of the hare is bare (a skylark does go up). Osric's grey feather on the stump, and one for Fennimore's hat.
- The dance playing the other side of the record (shop's gramophone).
