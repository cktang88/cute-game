# Something to do at every place

One activity for each place, one to five minutes, repeatable, that fits the place and leaves something behind. The `play` session owns this file and `src/play`.

**Rules.** Calm, for adults, no timers that punish, no points on screen. A clear prompt and a clear first step (guidance.md). Mouse, pad and touch. The hero faces and touches what it uses. Whatever by its look promises a movement must make it. With the steady camera on (the default) the lens never swings, bobs or rolls with the thing (`node src/play/dev/comfort.mjs`). Each has a button in the developer group "Activities" and a test with real keys in `src/play/dev/`.

| Place | What there is to do | It leaves behind | State |
|---|---|---|---|
| Bramble House | garden, kitchen, bench, furnishing, tea | all of it | done (gather, baking, house, shop) |
| Mosswick | stall, tearoom, notices, fountain | friends, orders | done (shop, café) |
| Lantern Pier | rowing in Second Best; paper lanterns at dusk; fishing | seven bottle notes; lights on the lake | done (play, explore, fishing) |
| Veil Falls | skipping stones below the pool, and at the lake; the spray | a cork float where the furthest stone went down | done (play) |
| The Old Mother | the swing; Teasel's Tuesday door; jump-off edges with the umbrella | her chair outside; what she knows of Wednesdays | done (play, explore) |
| Hushwood | sitting still on the stump by the stone fox: the longer you do not move, the more birds come out | who came is remembered (each is introduced once) | done (play) |
| Glimmer Grotto | the singing crystals; after the puzzle, play them as you like and they sing it back | the chamber stays lit | done (explore, play) |
| The Listening Stones | striking the stones; after the riddle, play three notes or more and the others take it up with a second voice | they hum the last tune that you gave them | done (explore, play) |
| Broken Aqueduct | the three gates; bark boats down the old channel (once the gates are right): choose a sail, walk beside it, nudge it past the stones | the last five go round in the basin, older ones turn up in the village fountain | done (explore, play) |
| Lavender Steps | cut stems in the rows, wind and tie a bundle at the table under the wisteria | it hangs from the beam; dry after two days, and then a scent bag | done (play) |
| Steaming Terraces | soaking; after a while somebody comes up and gets in nearby, and can be talked to | talk that is heard nowhere else (ten people) | done (explore, play) |
| Lamplight Hollow | from cap to cap: every big cap gives your weight back, more with jump held | the caps you have been on stay lit until morning | done (play) |
| Blossom Walk | a blanket by the pond with a sketchbook: look round, and draw what you see | the drawing, which fits a photograph frame at home | done (play) |
| Kite Overlook | five kites, seven hoops, your own kite; telescope | patterns, a kite of your own | done (play) |
| Tilly's Mill | milling your wheat; the bell | flour | done (gather, explore) |
| Fallen Giant | walking its whole length, a pebble on your head, leaning against the tipping | a pebble on the pile at the far end | done (play) |
| *Balloon mooring* | flying, jumping out with the umbrella | nothing but the view | done (play) |
| *Belfry* | the bell | hours you can hear | done (explore) |
| *Treetop boat (Best)* | climbing up, the stern seat | her name, and who lost her | done; ropes to do |
| *Silver Thread* | the walk down | - | to look at |

## Looks like more than it does
Things that promise a movement and only give a line of text, best first: the seesaw of the snail races, the well (a bucket on a rope), the bath, the cart with one wheel.

## Text that sounded like a clue or a date and led nowhere
- Notice board in Mosswick, "Jam tasting on Sixthday": there is no Sixthday; the week has seven named days (`src/core/week.ts`). Now it says that the tasting is over, which is true on every day.
- Notice board, everything else: jokes that name nothing to be done. Plain.

## After these: one for each land (wide-country.md)
Saltings: rowing to the sea caves, shells at low tide. Elderwood: climbing the tower trees, gliding between crowns. A balloon mooring in every land.

## On the map

Every activity is a line in `src/core/doings.ts` (the list itself is in `src/play/index.ts`). The big map shows a small paw at the spot once the place is known, and the place's page has "To do here". What is not on just now (the bark boats while the water is off) is not shown.

## The lens and the stomach

`node src/play/dev/comfort.mjs` measures the steady camera in every activity that moves: turn, tilt, roll, push. Limits are in the script. Letting go of an activity, the lens goes back behind the hero on a spring that keeps the pace it had, over about three seconds. On the caps it holds still at half height (`perch` in critters/camera.ts) and the hero goes up and down in the picture.
The swing: at rest the hero is a fifth of the picture's height; the higher the swinging, the further off the lens stands, slowly, so that both ends of a 17 m arc stay in the picture. At full height the hero is a tenth. Nearer than that they leave the picture.

## The wide country (only with ?wide)

| Land | Place | What one does | What stays | Why come back |
|---|---|---|---|---|
| Saltings | The Long Flats | Look for shells at low tide. Some lie about, some live under the sand and spit when you walk softly past; dig there | One of each kind hangs on a driftwood arch and sounds in the wind: twelve kinds, twelve notes | Every tide lays new ones. One kind shows only at night, two only at the water's edge, one only after the Tide Mirror is mended. The arch says how to find the next |

Check: `node src/play/dev/shells.mjs`.

## On the plains
| Place | What one does | State | Test |
|---|---|---|---|
| The downs behind the Chalk Gap | **The Chalk Hare**: walk with a turf plough; the turf comes up in one long roll ahead of you, white chalk stays behind, full rolls tumble down the hill. Limb by limb it turns out to be a hare 56 m long (462 m2, 2.4 minutes for a walker that never dawdles, measured by `harewhole.mjs`). Left where you like, kept. The last tenth lets go by itself; then the flint is rolled up to the eye, and one still picture from the road | done (figure and ground: wide country; tool and end: play) | `node src/play/dev/hare.mjs` |
| Three slopes of the downs (a fourth waits in the Amberlands until they open) | **Down the grass on a tea tray**: take a tray from the rack, seven, four or six gates, a turf step to hop off, a bell at the bottom; steer, brake with the feet, hop. No clock. Left alone it finds its way to the bell. After the first ride the tray is in the bag and goes down any steep grass; every gate of a run raises its flags for good, all runs paint a hare on the tray. The lens keeps to a slow point of its own: no dip, roll or bounce | done (play) | `node src/play/dev/sledge.mjs`, `comfort.mjs`, `break.mjs 20 sledge` |
| The open down between Saltings Cross and Kite Down | **Washing day**: a washing line on the hill by the rim with one bed sheet left on it. Hold on, run, and every step is 15 to 40 m long. Hold jump: the sheet comes in, you run (or drop) and gather speed; let it out and the speed goes up into the air. Seven pieces of washing hang in the tops of seven small landmarks that the empty down did not have (mast, dead thorn, hayrick, scarecrow, shepherd's hut, tall stone, cairn with a crook): plucked in flight, they fly behind you on a string, and go back on the line, where they stay. The sheet is yours at the end and goes from any open ground. A clothes peg marks the longest step. Lens: a slow point of its own, never rolls. `windroad` (explore) is to make a lane where it pulls harder: `roads` in `src/play/leap.ts` | done, played by keys in the test only | `node src/play/dev/leap.mjs [fps] [-]` |
| Snow Cross in Whitecap (`?wide=all`) | **Skis, snowboard, skates**: chosen at a rack by the lower station (or from the bag, anywhere on snow or ice), put on before one's eyes, and taken off again. Lean left and right; the line sets the speed; hold jump to go down in the knees and up, in the air it grabs; F halves the speed. A fall is a seat in the powder. Tracks stay until it snows and can be read from the chairlift. **Red run:** ten gates; the time is told once, at the bottom, beside those on the post (Barnaby 34, Dorrit 25, Nettle 17). **Blue run after dusk:** fourteen lanterns light as one passes. **Ice:** circle, eight, heart, flower and snail are recognised. A neighbour is out there by day (Barnaby, Wick, Dorrit or Tilly): take a paw, go round together, let go; they also know a figure when they see one. **Chair:** up or down with skis or board on | done, played by keys in the test only | `node src/play/dev/snow.mjs [fps] [-] [skis1,board0,skis2,skates,rack,lights,gates,pair,chair]` |

## Every activity has an end (the blind player's first wish)
A held picture is `src/play/still.ts`: a cut there, five seconds or any key, a cut back.
| Activity | Its end |
|---|---|
| Lavender | the bundle on the beam from below, its ribbon, when it is dry, how many still fit |
| Lamplight caps | the hollow from above when nearly all are lit |
| Fallen Giant | the pile of pebbles, one more on it |
| Shells | the arch, after the first and after the last |
| Chalk Hare | the whole hare from the road |
| Hushwood | who came, and that something lies where they stood |
| Snow Cross | the run seen from its foot with all lanterns lit; a figure on the ice seen from above; the slalom told in one line |
| Washing day | the whole line full, and a new note on the post |
| Balloon, boat, swing, hammock | one line: how high, how far, a new height of your own, it rocks on by itself |
| Kite, skipping, picnic, tray | as before: height, hops and a float on the water, the drawing kept, the bell |
The first bark boat of a day is shown coming into the basin, and the first talk of a day in the pools ends on two heads in the steam (`glance` in `src/play/still.ts`: only the lens leaves, you stay where you are). Test: `node src/play/dev/ends.mjs`. Honey is gather's and has no picture.

## The valley's threads (from `regions.md`)
| Thread | State | Test |
|---|---|---|
| **Birds** | plays from first step to last: sit still in Hushwood > each bird leaves one feather where it stood, once > the crate on Kite Overlook puts it on your kite > with the owl's, by night and from 22 m up, R shows what an owl sees > six lights round the horizon, one for each land, named as you look at them. Lead "Seven feathers" from the first bird on. A cut up and a cut back; up there the lens only turns, slowly, by the player's own hand | `node src/play/dev/birds.mjs` |
| **Scent** | plays from first step to last: a locked bath-house at the Terraces with two dry towels > a scent bag for Isolde, who gives the key > Barnaby at the door says why > a second bag over the grate > from the next evening two of them on the bench, eyes half shut, overheard from your end of it > after five pairs Barnaby is let in and they move up; for good: open door, damp towels, somebody there of an evening. They walk in if you are there first; who is still at tea in the café comes later. Lead `scent`; flags `SCENT` in `src/play/steam.ts` (tried, key, open, hung, heard, done). One held lens | `node src/play/dev/steam.mjs` |
| **Lamplight** | plays from first step to last: a black passage beside the great crystal in Glimmer Grotto > a cap left lit in Lamplight Hollow > lantern moths after dark > an open jar on a crate by the path; one goes in and flies along beside you > it goes ahead into the far room: a bench for one, tools by size, a stone with seven hands on it > moths at the passage every night. Or the jar hangs at the Tuesday door. Lead `moths`; flags `MOTHS` in `src/play/moths.ts` (looked, seen, has, grotto, tuesday). Lens stands still, cuts between places | `node src/play/dev/moths.mjs` |
| **Water** | built by shop on `bark.ts` (`src/shop/boats.ts`) | theirs |
| **Songs** | plays from first step to last: a tune of three notes or more struck at the Listening Stones (its rhythm is kept too) > hummed to the great crystal in Glimmer Grotto, which sings it an octave down with a bar of its own > the empty side of the record, on Isolde's gramophone by her lavender or on any indoors > neighbours hum it as you walk past, each in their own way; four heard and it is out. Every note is seen as well as heard. No snail race exists yet, and the dance does not play the second side (shop's). Lead `tune`; flags `TUNE` in `src/play/tune.ts` (grotto, record, heard, notes) | `node src/play/dev/tune.mjs` |
| **Pictures** | plays from first step to last: draw something at Blossom Walk, and the sketchbook comes along > three half-log seats (Kite Overlook, the Listening Stones, below the Aqueduct); turned towards what somebody cannot go to, the drawing is composed on it > "Give Isolde the drawing" (Wick, Osric, Fennimore): they look, and say what is not in it > it hangs under a small roof near their door for good, and on their page in the field notes. Isolde's shows the gap in her third row. Lead `pictures`; flags `PICTURES` in `src/play/pictures.ts` (made, given) | `node src/play/dev/pictures.mjs` |
