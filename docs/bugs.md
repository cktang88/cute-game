# Bugs

Found by playing the whole game on the normal page with real keys (`tools/player.mjs`) and by `tools/monkey.mjs`. How bad: **1** loses progress or blocks, **2** confuses, **3** ugly.

## Found across the seams

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| T1 | A frog with any glasses except the monocle breaks the mirror, and from then on every load drops the player's place | Mirror: frog, round glasses, That's me; reload | 1 | critters | fixed, `tools/looks.mjs` wears everything on everybody |
| T2 | While the footbridge has no middle, somebody swimming under it is offered a seat on it, and sits on air | Swim under the gap, E | T3 | explore | fixed, `tools/reachable.mjs` |
| 3 | A bench by the aqueduct can only be read, never sat on; the same nearly so at the gorge ("Sit on the left") and for the stool at the postal chess | Walk round the bench, look at what E offers | 2 | explore | fixed: read from behind, sit from the front; `tools/reachable.mjs` asks this of everything |
| T4 | On a phone the last half minute is lost: the page is dropped without the event the game saves on | Play, switch to another app, let the phone close the page | 1 | core | fixed: it also saves whenever the page is hidden (found by gather, `tools/seams.mjs` has it) |

## Gathering

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| 2 | Whatever is still in the air is lost if the page closes just then: a harvest, shaken fruit, a gem, a rare find held up, a seed going down, a loaf, and the barrow's petals | Take the purse, Esc, Save and leave at once; reload | 1 | gather | fixed: it is saved as owed and handed over on loading, `tools/losstest.mjs` saves at every second frame of all of them |
| 3 | A save holding a thing this game does not know (picked with `?wide`, opened without) breaks the bag, the barrow and the heap | Pick samphire with ?wide, reload without, open the bag | 1 | gather, core/inventory | fixed: it stays in the save and is not shown, `tools/losstest.mjs` |
| 4 | In the middle of watering the key turns into compost or clover | Water a bed near the gate, keep pressing | 2 | gather | fixed: nothing else asks for four seconds |
| 5 | The letter sends you to bed with plants still dry | Plant four, water one | 2 | gather | fixed: it counts them |

## Sound

Heard by nobody, found by reading and measuring; every one failed in `tools/audio-life.mjs` or in the running game before it was fixed, unless it says so.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| A1 | The balloon's burner roars on for ever after landing; any held sound does whose owner forgets it | Fly, step out | 2 | audio | fixed, by reading; the test covers the forgotten sound in general |
| A2 | The oven falls silent when a panel closes, though the loaf is still in it | Loaf in the range from a panel, close it | 3 | audio | fixed, `tools/audio-life.mjs` |
| A3 | A held sound that began before the first click is never heard | Reload with a loaf in the oven | 3 | audio | fixed, `tools/audio-life.mjs` |
| A4 | After a counter was open, the search for the lost one has lost its music | Open and close a counter during the search | 3 | audio | fixed, `tools/audio-life.mjs` |
| A5 | A song chosen in the Songbook just after something was mended does not play for up to 40 s | Mend, then choose a song | 2 | audio | fixed, `tools/audio-life.mjs` |
| A6 | A tune begins in the middle, at the place of the one before it | Two changes of place before the first file has arrived | 3 | audio | fixed, `tools/audio-life.mjs` |
| A7 | Media keys, a phone call or pulled headphones stop the music until the next piece never comes | Press the pause key | 2 | audio | fixed, `tools/audio-life.mjs` |
| A8 | Singing stones, crystals and the kite ignore parts of the volume settings and ring on in a hidden tab | Lower effects, touch a stone | 2 | audio | fixed, read, not reproduced first; tested now |
| A9 | The café's music goes on for minutes after leaving, and the start is silent, where the picture is slow | A slow machine, in and out of the tearoom | 2 | audio | fixed, `tools/audio-life.mjs` |
| A10 | The tearoom has the music of the house between two drinks | Stand in the tearoom | 3 | audio | fixed, read, not reproduced first; checked in the running game |
| A11 | The light's question can be asked twice at once | At the lighthouse at 20:00 | 3 | audio | fixed, read, not reproduced first; tested now |

## Movement and camera

Found by `tools/wander.mjs`, which plays at random with real keys and a real mouse from every place, at 20, 30 and 60 frames, and by reading.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| M1 | On a Mac the hero runs on for ever after a key is let go while Cmd is down | Hold W, press Cmd, let go of W, let go of Cmd | 1 | critters | fixed, `tools/hands.mjs` |
| M2 | A gamepad pulled out with the run button down leaves the hero running | Hold the shoulder button, pull the plug | 2 | critters | fixed, `tools/hands.mjs` |
| M3 | Set down where there is no floor, the hero's height is no number and the picture is lost | Any scene that puts somebody down beside a wall | 1 | critters | fixed: the nearest floor. Only seen in the test, never in play |
| M4 | Set down between furniture, no key moves the hero | Put down inside the kitchen table | 1 | critters | fixed: after a moment of trying, a hop to free floor. Only seen in the test |
| M5 | Indoors a wall stays between the lens and the hero when one turns in an arch | Kitchen arch, walk and turn | 2 | critters | fixed, `tools/arch.mjs` |
| M6 | After something is shown, the hero walks out of the picture while the lens stands still, then the view jumps after them | Walk off during a framed view that leaves the keys free | 2 | critters | fixed: the view comes back the moment they walk |
| M7 | Among the beds "right" is not the next square, and the distance jumps by up to 3 m near the shed | Walk the garden | 2 | critters | fixed, `tools/rows.mjs` |
| M8 | Whipping the view round in a doorway moves the lens by up to 2.7 m in one frame | House, run through a door, sweep the mouse | 3 | critters | open: the other way is a wall in the picture |
| M9 | `tools/everyrail.mjs` reports three lengths at the Old Mother | `node tools/everyrail.mjs 0` | - | explore | no hole: the tester walks down the stair beside the rail |
## Interface

Found by `node tools/storm.mjs`: every panel from every other (`pairs`), every key in each (`keys`), pages of the pause (`ways`), what the Controls page promises (`shown`), a random run (`wild`), text at three sizes and two letter sizes (`text`).

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| U1 | On a gamepad the camera, decorating and the choosing ring cannot be left, nor used | Press Right out of doors | 1 | ui | fixed, `storm shown` |
| U2 | At the largest letters the bag shows only a picture: name, words and buttons are pushed out | Settings, letters 150 %, 1280x720, open the bag | 1 | ui | fixed, `storm text` |
| U3 | A question loses the keyboard when a panel was open over it: Enter and E do nothing | Talk, open the bag from the bar, close it | 2 | ui | fixed, `storm ways` |
| U4 | An answer clicked twice at once is an error | Double click | 2 | ui | fixed, `storm ways` |
| U5 | Time runs on in the settings after Back to defaults, and in the credits, though the game is paused | Pause, Settings, Credits | 3 | ui | fixed, `storm ways` |
| U6 | The settings come up over the bag | Pause, Settings, Credits, then I | 2 | ui | fixed, `storm ways` |
| U7 | A figure answers a talk that is hidden under a panel | Talk, open the bag from the bar, press 2 | 3 | ui | fixed, `storm ways` |
| U8 | Decorating cannot be begun on a gamepad | At home, tap LB | 2 | ui | fixed, `storm shown` |
| U9 | Words of the field-note tabs run into each other at the largest letters | Letters 150 %, 1280x720 | 3 | ui | fixed, `storm text` |
