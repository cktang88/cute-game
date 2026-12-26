# Bugs

Found by playing the whole game on the normal page with real keys (`tools/player.mjs`) and by `tools/monkey.mjs`. How bad: **1** loses progress or blocks, **2** confuses, **3** ugly.

## Found across the seams

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| T1 | A frog with any glasses except the monocle breaks the mirror, and from then on every load drops the player's place | Mirror: frog, round glasses, That's me; reload | 1 | critters | fixed, `tools/looks.mjs` wears everything on everybody |
| T2 | While the footbridge has no middle, somebody swimming under it is offered a seat on it, and sits on air | Swim under the gap, E | T3 | explore | fixed, `tools/reachable.mjs` |
| T3 | A bench by the aqueduct can only be read, never sat on; the same nearly so at the gorge ("Sit on the left") and for the stool at the postal chess | Walk round the bench, look at what E offers | 2 | explore | fixed: read from behind, sit from the front; `tools/reachable.mjs` asks this of everything |
| T4 | On a phone the last half minute is lost: the page is dropped without the event the game saves on | Play, switch to another app, let the phone close the page | 1 | core | fixed: it also saves whenever the page is hidden (found by gather, `tools/seams.mjs` has it) |
| T5 | The character walks and runs backwards, and hangs upside down under the balloon, in the boat, on anything that carries it | New game, close the mirror (the house is north, which is all it takes), walk ahead; or change any look while facing north | 1 | critters | fixed in `rig.ts`: a new body kept its turn as a quaternion, which gave x and z half a turn. Every earlier test asked where the game thinks the body faces; `tools/facing.mjs` now asks where it is drawn |
| T6 | What a neighbour gives at the end of a part of their story never comes, though the part is over: twelve keepsakes, filigree, and the circlet without which the third order cannot be made; also the pay for an evening order and Ansel's 200 | Talk until the last line, close the page there, open it again | 1 | shop | fixed: a promise is saved with the game and kept on loading; old saves get back the forms and patterns, not the keepsakes, since those may have been given away. `tools/promisetest.mjs` |
| T7 | A reload while something carries you puts you wherever that was: on the lake, under the balloon, on the upper floor of the Old Mother instead of at Teasel's door. Anybody saved under a deck or a bridge comes back on top of it | Reload in the boat, or on a Tuesday visit | 2 | critters | fixed: the height is saved, and on a ride the place where one got on; `tools/seams.mjs way=reload` |
| T8 | "Continue" throws the camera from the title to wherever you left off, 155 m in two seconds from the springs, through the trees; the owner gets motion sick | Leave the game far from home, open it, Continue | 2 | ui | fixed: a fade, as in a new game; `tools/oldsaves.mjs` watches it |
| T9 | In the lower hot pools one sits with the head inside the wall of the next pool, seeing nothing | Hot terraces, stand on the side towards the hill, Soak | 2 | explore | fixed: the nearest clear side; `tools/seats.mjs` now comes from four sides |
| T10 | First step into the house with many lamps: an error, and the rest of that step (the right floor, the light, the greeting) is left out | Load `tools/saves/rich.json`, go in at once | 2 | house | fixed in `light.ts`; `tools/growth.mjs` goes in and out |
| T11 | Every walk to an outer land and back leaves shapes and picture sheets on the graphics card: 9 shapes and 8 textures a round, without end | Elderwood or the shore and home, many times | 2 | world | fixed: `lands.ts` gives back the sheets and the shapes they were taken from; `tools/growth.mjs`, 5 rounds level |
| T12 | The chosen metal, when there is none of it, is pale writing on pale ground and cannot be read | First visit to Ansel's bench: Silver | 3 | jewelry | fixed: dark writing and a thick edge |
| T13 | A place or thing first seen in the last three minutes before midnight breaks its page of the Notes for good: it is kept as hour 24.0, which had no name | Walk to a new place at 23:58, open Notes, Places | 1 | ui | the same as U19; `tools/reopened.mjs` opens every page |
| T14 | The task you chose to follow is swapped for the puzzle's own when the game is opened again beside a puzzle | Stand at the Listening Stones, follow another task, reload | 2 | explore | fixed in `site.ts`; `tools/reopened.mjs` |
| T15 | The paper boat in the bucket by the river can never be had: "Fish here" always wins the key | Stand at the river stool | 2 | landmarks | fixed: the bucket comes first until the boat is out, `tools/pintest.mjs` |
| T16 | The flame over what is followed lies on the task card's words, or on the corner map | Nine metres from Pell, turn round | 3 | ui | fixed, `tools/pintest.mjs` |
| T17 | The mirror in the tearoom cannot be used: the record player beside it always takes the key | Tearoom, by the mirror | 3 | house | fixed, `tools/reachable.mjs space=tearoom` |
| T18 | The page holds 2.2 GB after a walk through the valley, a house and the panels | `tools/memsplit.mjs save=tools/saves/rich.json walk=1 arrays=1` says of what | 2 | wide country | half done. Rich save, high, settled, no walk: page process 1979 to 1330 MB (arrays 1401 to 793), card 1510 to 973 MB (textures 398, shapes 573). In the first minute, while everything is built, the page holds up to 2.0 GB. Done: joined originals sleep with a coarse index, half size (`core/half.ts`, `core/lean.ts`), shadow maps without a colour picture (`core/shadow.ts`), arrays only on the card once sent and fetched back if anybody reads them (`core/onCard.ts`, `tools/oncard.mjs`). Far trees' sheets and leaf layers in a quarter of the room (`core/squeeze.ts`, BC3 made on the card). Open: the shapes' 573 MB on the card, plant pools, floor and wall pictures squeezed too (house) |
| T19 | Held for good: in pockets between the boulders of the rim and the world's edge, and in hollows of the new mountains, every way is shut | `tools/ringwalk.mjs n=48`, 233 and 30 degrees | 1 | critters | fixed: no ledge beyond the edge is climbed, and whoever is blocked nearly all round comes out where they last walked freely (`rescue.ts`, `tools/rescuetest.mjs`) |
| T20 | At the end of some climbs in the mountains the panda is up to a metre in the stone, or a step over the world's edge, for a moment | `tools/ringwalk.mjs n=48 seed=2`, notes at 218 and 90 degrees | 3 | rocks and cliffs | open |
| T21 | The Elbow cannot be ridden: the new mountains buried the first 25 m of the run, start and trays, under up to 19 m of stone | go to -130, 270 | 2 | rocks and cliffs | fixed: the mountains leave the run free (`tools/buried.mjs` asks this of everything usable and all three runs) |
| T22 | The picture stays blurred for a while after a talk, on test pages only: the blur faded by drawn pictures, not by the game's time | talk to Pell or Hobday, close, step on, take a picture | 3 | wide country | fixed: fades by the game's time |
| T23 | The camera is taken without a key: on first arrival at every place with work to do, and again after 90 s without progress | walk up to the waterwheel and stand still | 2 | landmarks | fixed: a card says what is to be done and V shows it; a step or a turn of the view ends the picture (`tools/lenstest.mjs`) |
| T23 | If the card loses its context (sleep, driver restart, too little memory) and gets it back, the ground, walls and light stay black: what was baked on the card is not baked again | `renderer.forceContextLoss()`, then `forceContextRestore()` | 2 | wide country | fixed: saved at that moment and the page starts anew, same place, no title; twice in three minutes one quality step lower (`core/lost.ts`, `tools/losttest.mjs`) |
| T24 | Closing the mirror starts the page anew, in every new game: the recovery for a lost picture took the mirror's own canvas for the game's | new game, choose a look, close | 1 | the café | fixed: only the game's own canvas counts (`tools/losttest.mjs mirror`) |
| T25 | A game closed inside the tearoom or the lighthouse opens again at home, up to 480 m away | go into the lighthouse, reload | 2 | critters | fixed: it opens in front of that door (`src/core/doorstep.ts`, `tools/doorsteptest.mjs`) |
| T26 | One can start fishing from the moving winch basket; ride and rod then hold the player together | own a rod, ride the basket down, press E above the beach | 2 | wide country, tree crowns | fixed: nothing is offered during the ride, and nobody who is carried casts a line |
| T27 | Dorrit runs up at any time of any game that has not begun the first task, and starts to talk without a key | old save without the footbridge task, wait 40 s | 2 | villagers | fixed: after the first hours of the first day she waves and waits for E (`play.mjs orders`) |
| T28 | Esc during a held view (spyglass, lookout, a mended thing) opens Pause and leaves the view | look through the spyglass, press Esc | 3 | landmarks | fixed: Esc ends the view first (`tools/lenstest.mjs part=card`) |
| T29 | "Stay for the dance" is never offered to somebody who stands beside a neighbour: "Talk to" always wins, and the green is full of neighbours | the Long Evening, stand next to Osric | 2 | villagers | fixed (`tools/scenes.mjs only=dance`) |
| T30 | A picked flower is forgotten when the save is opened at another picture quality, and stands there again | pick, change the quality, reload | 3 | flora | fixed: kept in the save until it would have grown back |
| T31 | The bucket beside the river rod cannot be looked into while the first rod is a task: "Fish here" is lifted over it | new game, stand at the bucket | 2 | interface | fixed (`tools/pintest.mjs`) |
| T32 | Indoors the lens leaps past door posts and walls, up to 68 m/s of itself in a single picture; 6 to 10 % of the time over 5 m/s | Turn or run in any room, `tools/glide.mjs` on 204e5956 | 2 | critters, fixed by the tester | fixed: it glides, at most 3 m/s and a little more while one runs or turns (under sloping roofs up to 11), and a wall that comes between meanwhile opens; `tools/glide.mjs`, `tools/indoor.mjs`, `tools/arch.mjs` |
| T33 | Climbing the mountain ring, one is held by nothing one can see: the rim line in `canGo`, in 30 of 48 climbs, often on a green slope that invites one up | `tools/climber.mjs`, table in `climbing.md` | 2 | explore | open |
| T34 | All open land: `canGo` stopped 459 of 8960 walks where nothing is to be seen, most at the ring, the border of the chalk coast (530,663), the west shore (-312,640) and 9,614 in the north | `tools/unseen.mjs part=1/2` | 2 | explore, wide country | open |
| T35 | Shelf, water butt, plinths, crates in the garden and the compost bay held one up to the sky | jump on them, open the umbrella over them | 3 | gather | fixed, `tools/unseen.mjs` |

## Gathering

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| 2 | Whatever is still in the air is lost if the page closes just then: a harvest, shaken fruit, a gem, a rare find held up, a seed going down, a loaf, and the barrow's petals | Take the purse, Esc, Save and leave at once; reload | 1 | gather | fixed: it is saved as owed and handed over on loading, `tools/losstest.mjs` saves at every second frame of all of them |
| 3 | A save holding a thing this game does not know (picked with `?wide`, opened without) breaks the bag, the barrow and the heap | Pick samphire with ?wide, reload without, open the bag | 1 | gather, core/inventory | fixed: it stays in the save and is not shown, `tools/losstest.mjs` |
| 4 | In the middle of watering the key turns into compost or clover | Water a bed near the gate, keep pressing | 2 | gather | fixed: nothing else asks for four seconds |
| 5 | The letter sends you to bed with plants still dry | Plant four, water one | 2 | gather | fixed: it counts them |
| 6 | The Saltings' finds (oysters, glass, salt, samphire, carnelian) are gone since the country grew | ?wide, walk the flats | 2 | gather | fixed: they are sought along the coast wherever it lies, and never under what others built, `tools/shoretest.mjs` |
| 7 | Standing by a crystal the key picks up driftwood or reeds | An aquamarine on the lake shore | 2 | gather | fixed: a crystal comes first |
| 8 | Rare finds are passed at 2 to 17 m without being seen | A walk with raised luck | 3 | gather | fixed: light, hummock, wings that fetch you; player ten took four of the six they came near, all by eye |
| 9 | E picks flowers when you walk up to somebody who stands among them | Isolde at half past ten, from 3 m | 2 | gather | fixed: with a person a few steps in front of you the meadow is silent |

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

## Fishing

`node src/fish/dev/break.mjs [fps=20] [save=file.json]`: the normal page, real keys and mouse, all five rods, nine keys pressed in each phase, midnight, a very full bag, reload, hammered keys.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| F1 | The first rod is on no map before Marlow's letter on day 2 | New game, look for somewhere to fish | 2 | fishing | fixed: on the maps from the first morning, and rods glow until the first fish |
| F2 | The rod reels on by itself | Hold the mouse button while reeling, leave the window, let go there | 2 | fishing | fixed, `break.mjs` |
| F3 | The view home from the river stool may pass through a willow | Get up and walk off (one blind player) | 3 | critters | open, not reproduced by us |
| F4 | A drifting leaf fills a large patch of the picture as a flat blob | Stand near the river rod | 3 | flora | fixed by flora (leaves shrink away near the lens) |
| F5 | Wild fish leap beside the float and are taken for one's own | Wait or fight at the river | 3 | explore | fixed by explore (no leap while somebody fishes), not yet watched in play |

Not tested: rain (the game has none), somebody starting to talk to a player who is fishing (nobody does so by themselves, by reading; talking takes the key, which the rod holds).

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
| M9 | `tools/everyrail.mjs` reported three lengths at the Old Mother | `node tools/everyrail.mjs 0` | - | explore | no hole: the tester walked down the stair beside the rail. No failure in parts 0 and 2 since the last merge |
| M10 | Walking away from a tree, its trunk fills the picture and hides the hero | Stand in front of a willow or maple, walk away from it | 1 | critters, in `src/world/flora/material.ts` | fixed: trunks and boughs dissolve near the lens and between it and the hero; pictures by `tools/treelens.mjs` |
| M11 | At night the hero's fur is as bright as at noon | Any close view after dark, away from lamps | 2 | critters | fixed |
| M12 | A butterfly against the lens fills the picture | Stand among flowers by day | 3 | explore | open, fix suggested to them |
| M13 | Paws are bald flat plates without toes; raised arms show pale strips with ragged edges on the flank | Hold a fish up, any close view of the paws | 2 | critters | fixed: round furry paws with three short toes, no hair stretched between arm and flank. Open: dark gaps under the belly when seated, seen from the front (3) |
| M14 | Behind an armchair, a stand or a cupboard the hero can be shut in a pocket a hand wide | House, x 9.8 z 1.9 | 1 | critters | fixed: about a second of trying, then a hop out. `tools/pockets.mjs` tries every spot |
| M15 | Between a small table and a wall the hero is squeezed into the wall, or carried backwards | House, x -9.6 z 2.4 | 2 | critters | fixed, `tools/pockets.mjs`, `tools/wander.mjs` |
| M16 | Landing on furniture, the hero is eased off it for half a second and may face the other way | Jump on to a chair in the house | 3 | critters | open, small |
| M17 | In the first 20 seconds the picture stands still whenever a neighbour of a new kind appears, up to 1.4 s at a time | Load on a slow computer, look at the village | 1 | critters | fixed: bodies are built by a worker from the start, `tools/bodies.mjs` |
| M18 | At Glimmer Grotto the hero walks into the great outer stones and is gone from the picture | Walk round the outside, about x -132 z -143 | 1 | explore, `src/explore/places/stone.ts` | fixed: the outer stones are solid; in `tools/seen.mjs grotto` 2 of 30 views stay hidden, both in a pocket between the stones that nobody got into from 36 sides, and one gets out of |
| M19 | A yellowish hard-edged slab, faintly see-through, hangs among the trunks in the wood at night | Hushwood, 22:30, a drifting leaf 0.25 m from the camera, for example camera (-134.2, 7.8, 30.7) | 2 | explore, `src/explore/fx.ts:53` (the drifting petals) | open: the leaves are bare four-cornered cards and nothing keeps them off the lens. Tried in the running game: shrinking them between 2.8 and 1.4 m, as flora's `particles.ts` does, takes the slab away |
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
| U10 | The hint lies over the bar at the largest letters, and over the paw button on a phone | Letters 150 %, 1280x720; or a phone, new game | 3 | ui | fixed, looked at |
| U11 | On a phone the letter size does nothing above 100 % | Phone, Settings, letters 150 % | 2 | ui | fixed: up to a fifth larger there, `storm text --size 390x844` |
| U12 | On an upright phone the names of the lands are cut off at the edge of the wide map | `?wide`, map, zoom out | 3 | ui | fixed, looked at |
| U13 | The wheel does not scroll the barrow nor the baking list: with a full bag most of it cannot be reached | Pick plenty, sell from the barrow | 1 | ui | fixed, `layout.mjs --only barrow,bake` |
| U14 | A prompt hides under the task card, the corner map, a phone's buttons or a card of a place | Stand so that the thing is at the left edge | 2 | ui, found by gather's player | fixed, `storm prompt` |
| U15 | In the tearoom and the lighthouse B says "Home already", and leads at the house say "Here, indoors" | `?wide`, the keeper's room, hold B | 2 | ui, found by the tester | fixed, by reading; not walked |
| U16 | Notes opens on the letters, so two buttons of the bar look like one | A letter unread, press J | 3 | ui, found by the second fresh player | fixed: Notes opens the page last read; on a gamepad, which has one button for both, still the letters |
| U17 | The portraits of Marlow and Sable wear other clothes than they do | Talk to either | 3 | ui, found by the second fresh player | fixed, laid side by side |
| U18 | A task at home says only "At home" or a distance, not the room | At home, a task in another room | 2 | ui, found by the second fresh player | better: "In the kitchen" for tasks that give a spot inside the house; "Above you" where a spot gives its height (`Spot.y`, new) |
| U19 | A page of the notes never opens again after something is found just before midnight | A first find at hour 24 | 1 | ui, found by shop's monkey | fixed, and saves that have one heal |
| U20 | A long line in a very low window could not be read to its end nor passed | A talk in a window about 300 high at large letters | 2 | ui | fixed: a line takes twelve presses at most |
| U21 | "Somewhere here" says neither what to look for nor where | Look for the moonstone | 1 | ui with shop and explore, found by the second fresh player | fixed: picture, looks and side at once; after 30 s in the ring it draws in, after 90 s the exact place (`Look` in core/leads.ts) |
| U22 | A key is shown that does nothing ("The ropes want somebody who knows a knot"), or a hold is not said (Teasel's tea) | The bridge before Marlow comes | 2 | ui, found by the second fresh player | fixed: `tells` in core/types.ts shows words without a key; the bar of acts says Hold. `node tools/honest.mjs` tries every prompt |
| U23 | E picks flowers when one looks at a neighbour among them | Isolde in the lavender, from 2.5 m | 2 | ui in shop's folk.ts | fixed: who is looked straight at answers from 3.3 m |
| U24 | "Houses" is not understood | The bar | 2 | ui with house | now "Move house"; four pictures, one wide button each, "You live here"; told once after the first choice |
| U25 | Notices leave by the wall clock: on a slow machine they are gone after a few pictures | A machine that draws 5 pictures a second | 2 | ui, found by play's fresh player | fixed: they stay by the game's own time |
| U26 | "19 in all" in the bag, while the tiles add up to more (also P12) | Pick seed heads and wild flowers, open the bag | 3 | ui, found by two fresh players | fixed: the wild tile counts too |
| U27 | The Fish page opens on a giant shape nobody has met, one's own fish far below; lengths rounded; the picture at the side empty for long | Catch three fish, open Notes, Fish | 2 | ui, found by fishing's fresh player | fixed: one's own first and to their own scale, halves of a centimetre, the side picture drawn first |
| U28 | A letter's banner stays too long and comes back after fishing | Fish while a letter arrives | 2 | ui, found by three fresh players | fixed: 8 s, once; the number on the button stays. The distance under the corner map is hidden while fishing |
| U29 | The card of a place covers the words of a prompt | Arrive at Lamplight Hollow or Hushwood beside something to use | 2 | ui, found by gather's fresh player | fixed: the prompt wins; a card, notice or hint that touches it is gone until it no longer does |
| U30 | The card says "Here" and nothing points at the thing; the box is a bench on the card and a workbox in the prompt | Walk up to the workbox with a stone to cut | 2 | ui, third fresh player | fixed: within 12 m a small flame stands over the thing, or at the screen's edge it lies behind; one name, workbox |
| U31 | What one follows changes by itself on walking into another place | Follow the waterwheel, pass the chess table | 2 | ui, third fresh player | fixed: a place only proposes its job, never over a choice, something begun, or the story (`leads.propose`, tested) |
| U32 | "Hold Hold to build a bed" | Stand at an unbuilt bed with the petals | 3 | ui, third fresh player | fixed |
| U33 | A notice half hidden behind an open panel | Hand in at the notice board | 3 | ui, third fresh player | fixed: it waits until the panel closes |
| U34 | The task one follows changes by itself: short of supplies, meeting Pell or Hobday, the evening search, a neighbour's hint, the workbox stepping aside, a job gone for an hour, reeling in one's own kite, walking into a place | Choose a task, then a day of play | 1 | ui, found by baking's and the third fresh player | fixed in `leads.ts`: the chosen one stays until done or another is picked; scenes and places only `propose`; `tools/followtest.mjs`, five days of play (the build before fails four of the five) |
| U35 | The home one lives in is missing from Move house | Press H, count the houses: three | 1 | ui, own fault of 26 December (a class name used twice) | fixed; `tools/uitest.mjs` counts four |
| U36 | "Show me on the map" shows nothing one can recognise | A silver ring at the bench, the card's button | 2 | ui, found by jewelry's fresh player | fixed: a ring with its name on the map, the same words and the distance beside it, and a kite to follow; `tools/showmap.mjs`, 223 cards |
| U37 | White dots and second flames on the corner map | Look at the corner map on the downs | 2 | ui, found by the downs' fresh player | fixed: one flame, for what is followed; other jobs only where they are, as a letter or a star, the nearest named below |
| U38 | In the lighthouse the card says "Outside"; a goal high above looks level; L does not close what it opened; "1 of 16 found" beside a list of seven | The Saltings | 3 | ui, found by explore's fresh player | fixed: "Up the stairs", "145 m, up above", L closes, the count names both |
| U39 | On the wagon: signs and cards over the driver's words, tasks proposed by every place passed | Ride across the valley | 2 | ui, found by the wagon's fresh player | fixed: signs wait until one gets out, words in the air keep below the cards, nothing is proposed on the way |
| U40 | A prompt glides across the task card, or appears on it after a panel shuts | At the notice board, facing it from the right | 3 | ui, found by the fourth fresh player | fixed; `tools/cardclear.mjs`, 31 frames before, at most 4 now |
| U41 | The key that talks on gives something away | Press E through a talk into the bag | 1 | blind-two-days | fixed: nothing is picked beforehand, a pause before the key counts; `tools/indoors.mjs` |
| U42 | Indoors the task says "In the library" and no more | Follow a job in another room | 2 | blind-two-days | fixed: distance, arrow, and the flame over the next door or stair; from outside it points home. All 121 ways tried |
| U43 | What one has begun by hand is not the followed task | The kite's story, with the letter by the door still shut | 2 | wide country's player | fixed in `core/leads.ts` for every thread, never over a choice; `tools/leads.test.mjs` |
| U44 | A second click on "Follow this" stops following without a word | Letters, click twice | 3 | ui, fourth fresh player | fixed: "Stop" is a button of its own |
| U45 | Twelve letters at once; "Go to bed" at noon; E lets the fish go straight after the last pull | Day one | 3 | blind-two-days | fixed: five and the rest under a button; "Leave it to grow until evening"; a second's pause |
| U46 | "Here, indoors" and no more, from the front door to the range | A baking job, at home | 2 | two blind players | fixed: "In the kitchen, 8 m", an arrow, the flame over each door and on the range |
| U47 | The mark leads to a plank 50 m off, past one a few steps away | The footbridge job | 2 | blind player | fixed: the nearest that is left |
| U48 | Worth and rarity cut off below a longer text in the bag | 1024 x 576 | 2 | gather's blind player | fixed: they stand above the text |
| U49 | Plants win over the thing one was sent to; the bench does not say what is on order; letters in heaps | A morning in the village | 3 | fourth fresh player | fixed: jobs first; a strip at the bench; one new letter a day besides the story's (`urgent` for what cannot wait) |
| U50 | Osric's half-moons sit on the beak in the portrait and hang on the chest on the figure (Sable's monocle too) | Any talk | 3 | fourth fresh player | fixed: portraits follow critters/wear.ts, the player's own as well |
| U51 | The flower beside a job's spot was lifted along with the job, so it still won | A job among flowers | 2 | own test (tools/indoors.mjs) | fixed: only the thing nearest the spot |
| U52 | The marker flame takes the mouse: what it stands over cannot be pointed at or clicked (`#ui > *` gives every child the mouse). The garden's tag and its strip of keys too | Mouse, any job in reach | 1 | gardentest, by the director | fixed; tools/indoors.mjs looks for anything but buttons that takes the mouse |
| U53 | A job lifted its crop above the sign that sells the next bed | Garden, first day | 2 | gathertest, by the director | fixed: only what grows wild (`wild` on an Interactable) gives way to a job |
| U54 | The prompt says "Pick pumpkin", E picks something else: the target was chosen anew in the frame of the press | Pressing while the hero still drifts; 5 of 36 in the test | 1 | baking's blind player | fixed by construction in core/interact.ts: a press does what was on the screen, or nothing; `shown()` for a click. tools/prompttest.mjs, by key and by mouse |
| U55 | A letter that comes with a step already done takes the card from the story | The wagon's letter, at a stop | 2 | shop | fixed: new is not begun |
| U57 | Signposts of the way in to Hobday: the lower board stands edge-on to whoever reads the upper one, and there is nothing to press | The three posts in the Elderwood | 3 | gather's blind player | fixed: "Read both boards" shows both |
| U58 | "Opens your bag" and the other first hints still come on day three and four, and more than twice | HUD | 2 | shop's and the director's players | fixed: twice each at most, never after the key was used, none from day three. tools/mapknown.mjs |
| U59 | The map of somebody who lives here is blank around their own house and village, and counts the share walked in per cent | Map | 2 | director | fixed: home, village and the road between are on it from the first day; no share and no count. The village offers a kite, not a jump, until one has been there. tools/mapknown.mjs |
| U60 | "Show on the map" from a letter opens on blank paper, without oneself on it | Letters, map | 2 | shop's player | fixed: both on one sheet, up to 380 m apart. tools/mapknown.mjs |
| U61 | A flower takes the key from a thing one stands at: wood stack, croquet, bench under the tree, stone seat | Prompt | 2 | director | fixed: what grows wild gives way to anything made whose place is within 1.2 m. Things set back below -2 on purpose still give way. tools/prompttest.mjs |
| U62 | The card "Look at it" of a story stays while one is somewhere else, for days | HUD, sites | 2 | shop's player | fixed: its time runs whatever is open or going on, and it goes when one leaves the place. tools/cardtest.mjs |
| U63 | Loading tips: dry, some wrong about where a thing is, keyboard keys for a gamepad | Loading screen | 2 | director | fixed: rewritten; all 60 walked by script, four had the wrong neighbour. tools/tiptest.mjs |
| U64 | A new player sees a nameless animal with round ears on the loading screen instead of the red panda they will be | Loading screen | 2 | UI | fixed. tools/loadtest.mjs |
| U65 | Nobody finds the way out of the valley: the map is blank where the passes are | Map | 1 | owner, through the director | fixed: ring of mountains with a gap at each open pass, the road there in pencil, "to the sea" and, once open, "to the snow" by hand; the map opens on the whole ring. Shut passes are not drawn. src/explore/waysout.ts, tools/mapknown.mjs |
| U66 | The painting of the valley on the big map is half again too large since the country grew to 1536 m: roads, woods and river stand up to 80 m from where they are, and the valley's edge shows far outside the ring | Map | 1 | UI | fixed: its size comes from the numbers of the world, not from the style sheet. tools/mapknown.mjs |
| U56 | Notices lie over a talk, and the oldest is lost when more than four come | Any talk | 2 | shop's day-four player | fixed: none over a talk, one over a scene, three elsewhere; the others wait and lose no time. tools/talktest.mjs |

Tried without a fault: a save of 25 December (day 6, 41 kinds of things) opens with everything in it, and 49 panels open from it. By finger on an upright phone: every button of the bar, the cross, the corner map, the stick, an answer (`storm touch`).

## House

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| H1 | A piece from the shop is yours for nothing | Decorate, take a sofa from the catalogue, reload while it is in your hand | 1 | house | fixed, `src/house/dev/cases.mjs` |
| H2 | Furniture blocks the doorway of a new room, and pictures hang in the opening, in all four homes | Buy the library or the conservatory | 2 | house | fixed, the builders move it or put it in the bag and say so; old saves too. Checked room by room, `bugs.mjs` lists misfits with WHY=1 |
| H3 | A lamp stands through the shelf of the kitchen dresser in three homes | Move into Fernery, Stillwater or Hollow | 3 | house | fixed |
| H4 | A lamp on the ceiling can never be switched off | Look for its switch | 2 | house | fixed: a switch by the way into every room with lamps, first the ceiling, then all; `cases.mjs switch` |
| H5 | A small thing bought with the keys goes on top of the tallest cupboard, where nobody sees it | Decorate in the kitchen, Enter on the stockpot, Enter | 2 | house | fixed: tables and counters first, and whatever was just put down stays outlined and named; `cases.mjs "small thing"` |
| H6 | On a gamepad nothing in the catalogue, the bar or Your homes can be reached while decorating, there is no undo, and the help names keys | Decorate with a pad | 1 | house | fixed, `src/house/dev/pad.mjs`: walk, switch, buy, undo, put away, move house |
| H7 | The game hitches in the first minute, up to 0.6 s at a time, while the house is furnished unseen | Begin, walk about the green | 2 | house (found by world) | better: piece by piece, paintings stroke by stroke, quiet frames in between and more of them while walking; the longest single one is a third of what it was. Measured without a graphics card |
| H8 | Cushions and bedding look like crumpled paper from across the room, worst on low | Buy a sofa, stand 5 m off | 1 | house | fixed: furniture is left out of the automatic coarser shapes (4 to 14 % more triangles indoors) |
| H9 | A hole in ceiling and wall, floor to ceiling, whenever an open door steps out of the way | Stand behind the bedroom door | 1 | house | fixed: only the leaf goes |
| H10 | The rooms plan says a room is yours and not how to get there | Rooms, choose the bedroom | 2 | house | fixed: Go there, and Look at it while decorating |
| H11 | From above, the room lies askew and a third of it is under the catalogue | B, T | 2 | house | fixed: square, whole, clear of the catalogue |
| H12 | The outline of a chosen bed lies across it, so the bed seems to float; the animal's shadow stays while decorating; Sit down is offered to somebody sitting; no way to wait for evening | B, click a bed | 3 | house | fixed; an afternoon nap now lasts until the lamps are lit |
| H13 | tools/player.mjs: every catalogue picture is a broken image | any fresh player | 2 | house | fixed: the tool made the pictures while drawing was off. Never seen by real players |
| H14 | Flames of a stove hang in the air while the stove fades out of the camera's way | Stand behind the range | 2 | house (found by baking) | fixed |
| H15 | Every loose cushion is two halves 5 cm apart: one sees through between them, and the piping floats | Look along the window seat, or at a made bed | 2 | house | fixed: the halves meet at the seam |
| H16 | A bookcase melts into shards after anything is lifted and put down: the coarse levels core/lod.ts keeps behind the triangles were merged in with them | Lift a bookcase, wait a second, put it down | 1 | house | fixed: `whole()` in geo.ts, and nothing in hand is thinned |
| H17 | "Something already hangs there" on a bare wall: the pointer reached through the wall to the fireplace next door | Library, south wall, with a picture over the living room fire | 2 | house | fixed: `reach()` in decorate.ts |
| H18 | Panelling runs across a picture | Hang one low in the library | 2 | house | fixed: it rests on the mouldings |
| H19 | The bed does not answer at its foot: a stool or a chair beside one is nearer than its middle | Hollow Oak, foot of the bed | 2 | house | fixed: it answers from its nearest edge |
| H20 | Stuck between the floor cushion and the chair, bedroom; the fireside of Bramble House shut off by a cushion | Walk there | 2 | house | fixed: floor cushions are walked over; test `src/house/dev/pockets.mjs` |
| H21 | From a few metres off thin things collapse: wheels lose their spokes, books and cushions run into each other (core/lod.ts) | Shop cart, wagon wheel, trug from 5 to 15 m, worst on low | 1 | house | fixed in the rule: parts never share corners, and each part is checked and kept finer if it breaks |
| H22 | Our house and its garden from outside (windows, fence, letterbox) and the village barrel fall apart a few metres off (explore's own lodbuild.ts) | Low setting, from about 10 m, also in photographs | 1 | explore | open: likely cause sent to explore |
| H23 | Space presses "Soft focus" again instead of taking the photograph | Camera, click Soft focus or a slider, Space | 1 | house | fixed |
| H24 | The arch to a new library stays blocked by bookcase and fig (doors kept only 28 cm clear) | Fernery, Stillwater or Hollow Oak, build the library | 1 | house | fixed for new rooms: 80 cm clear, and what stood against a wall goes to a wall. A save already blocked is not touched |
| H25 | Drum table and cider barrel without a top; black slab over the tiled fireplace | Place them | 2 | house | fixed |
| H26 | An indoor tree between camera and player fills the picture with leaves | Stillwater, living room by the maple | 2 | house | fixed 629ec13 |
| H22 | Barrels, stools and the flower cart turn to noise and lose hoops and wheels a few metres off (explore's own lodbuild.ts) | Village barrel from 10 m | 1 | explore | mended in lodbuild.ts (pieces(), coarser()); house, fence, barrel, stall looked at from 10 m on low |

Tried and found whole, at 20 and 60 frames: moving among the four homes in the middle of anything, every lamp that has a switch, every seat and getting up again, an old save, no money, a full room. Not tried: a real graphics card, a gamepad made of plastic (a pretended one, yes).

## Café

Every drink made for a guest, from the order to the handing over: by mouse, by keys alone, by turns, with "Do this for me" taken back and skipped, and put away in every step. `src/cafe/dev/break.mjs` does it all again (parts `keys,mouse,mixed,help,esc,done,odd`), `src/cafe/dev/reload.mjs` reloads the page in the middle.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| C1 | Without a mouse the paw cannot be moved: no latte art, and the grounds always fall on one spot | Any drink, Space only | 2 | café | fixed: the arrows move the paw, Enter is the big button; `break.mjs keys` |
| C2 | Pressing the coffee as far as it goes never ends while Space is held | Press, keep holding | 2 | café | fixed: a full press moves on; `break.mjs keys` |
| C3 | Esc in the pattern book puts the whole drink away | Pour, The book, Esc | 1 | café | fixed: it closes the book; `break.mjs odd` |
| C4 | Closing the pattern book without choosing starts the pour again and throws away what is in the cup | Pour half, The book, close | 1 | café | fixed: only choosing a page begins again; `break.mjs odd` |
| C5 | If the guest had to go while the drink was made, it vanishes without a word, and nothing is used up | Guest called away by a story | 2 | café | fixed: you drink it yourself, and are told; `break.mjs odd` |
| C6 | A drink put away just between two steps can still begin the next one unseen | Esc as a step ends | 2 | café | fixed, by reading; the Esc test covers every step, not that instant |
| C7 | The prompt at a table goes by the first order, not by the present one | Order changed, tin empty | 3 | café | fixed; `break.mjs odd` |
| C8 | A good tulip is called a fern; words say "Let go" after you have let go | Tulip with a little shaking | 2 | café | fixed, found by a player who had not seen the game |
| C9 | The steadying help pulls the milk far from where the paw presses | Heart, press at the edge | 2 | café | better: it pulls about half as hard, and a new pour far from its ring says so. Not played again by a stranger yet |
| C10 | "That is it" halfway through the swan's neck draws the rest of the neck | Swan, let go early, That is it | 2 | café | fixed: the milk stops where you let go, and the words say how to go on; `break.mjs odd` |
| C11 | The dots of the swan's wing are a cloud with no beginning, and the jug hides them | Swan, with the guide | 2 | café | changed: one track with a ring at its end; not played again by a stranger yet |
| C12 | Two regulars asked to one table: once in three runs one of them did not come | A neighbour asked for by name while at the market stall was refused without a word, and for good | 3 | café | fixed: the asking says why not (`whyNot`), and they come as soon as they are free; `page.mjs`, and `pairs.mjs` asks all nine pairs over and over (72 times, all came). That the stall was the reason in the run that failed is read, not seen: it never happened again |
| C13 | Esc, or the cross, on a finished drink or bake throws it away | Make it, Esc instead of Serve it | 1 | café, found by baking | fixed: it is handed over; `break.mjs done` |
| C14 | For an americano or anything iced, the button after the coffee says "Serve it", but the glass is still to come | Pull the shot for an americano | 2 | café | fixed: "On to the glass"; `break.mjs done` |

Tried and sound: closing time and midnight in the middle, the sign turned, two orders at once, no beans, no milk, a reload in the middle. Not tried: touch, a real graphics card, sounds by ear.

## Travel

Wagon from all sixteen bells, balloon, hold B and the map, with real keys on an empty and an old save: `tools/wagontest.mjs [save.json] [bells|ride|late|air|busy]`; `busy`: in a talk, and held by another activity, when it comes.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| W1 | The fare is gone, and the ride with it, when the page closes on the way | Ride, reload | 1 | world | fixed: owed until the road is driven |
| W2 | The same with hold B or "Go there now" on the way | Ride, hold B | 2 | world | fixed: the rest of the fare comes back |
| W3 | "Where to?" opens over the pause page | Climb in, Esc within half a second | 3 | world | fixed, by reading |
| W4 | Dorrit's search begins her talk with somebody riding away in the wagon, and hold B is refused because of it | Empty save, ride within the first two minutes | 2 | shop (`hail.ts`: state `sit` is also what a ride reports) | fixed: she waits until you have got out, `play.mjs opening` |
| W5 | The openings of the works do not ask either whether you are riding (`quiet()` in `works.ts`) | Read, not seen | 2 | shop | fixed for the works, the search for Barnaby and the Evening; by reading |

## Works, puzzles and the map (explore)

Every work and puzzle was played with the real E key and disturbed at each step: Esc, M, B held, walking off, midnight, save and load (`tools/halfway.mjs`); then the restless player (`tools/breaks.mjs`).

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| E1 | A lookout's railing can be jumped over with a plain jump | Run and jump at the rail | 1 | explore, critters | fixed, `tools/everyrail.mjs` tries every length |
| E2 | A framed shot goes on indoors, or waits outside and takes the camera when one comes back | Go home during a shot | 2 | explore | fixed, `tools/breaks.mjs` |
| E3 | The bell says that it wants the tuning fork, but nothing guides to it if nobody had asked for the bell yet | Hang the bell before talking to anyone | 2 | explore | fixed, `tools/halfway.mjs bell,bell-note` |
| E4 | With `?wide`, whatever one walks beyond 512 m is marked at the edge of the map | Walk to the sea after the country grew | 2 | explore | fixed; what an older save had seen, and its pins, move with the land, `tools/breaks.mjs` |
| E5 | Wild trout leap beside the float and look like one's own fish; a dragonfly fills the picture | Wait for a bite | 3 | explore | changed, by reading; not tried while fishing |
| E6 | The great light once did not take the key while three tests ran at once | Not repeated in later runs | ? | explore | open |
| E7 | Mosswick's notice board sometimes answers with only a line of toast | Two prompts with the same words stood on it, the shop's and an older one of explore's | 2 | explore | fixed: only the shop's is left, `tools/answers.mjs` |
| E8 | The rock in the lake, the dead tree with the nest and the two other landings answer nothing from below; the nest by the path is dumb once the key is out | E at their foot | 3 | explore | fixed: "Look up" shows the top and says how to come there |
| E9 | "Look out over the valley" leaves the view behind a post, and shows nothing of what it names | E on the bell tower | 2 | explore | fixed: the view goes out past the rail to the place it names |
| E10 | The ninth stone's words are easily missed | E on it by day | 3 | explore | fixed: a larger line with a heading. It did answer in every test |
| E11 | Warm air does not say that it wants an open umbrella | Stand in it | 3 | explore | fixed: a line, once a day at most |
| E12 | Butterflies fill the picture | Stand among flowers | 3 | explore | changed as critters proposed, by reading |
| E13 | An invisible wall in the forest, and one by the black rock at the lake | Not found: twelve suspects looked at, all had something to see | ? | ? | open, wants coordinates |
| E14 | A green bottle floating on the lake answers only from the boat | Swim to it, E | 3 | play (`boat.ts`) | fixed: a swimmer can take it too |
| E15 | "The ropes want somebody who knows a knot" does nothing when held, and so does the bell while Wick is on the stair | All planks laid, hold E before Marlow has come | 2 | explore | fixed: both answer |
| E16 | Carried planks go through the face | Carry one | 3 | explore | fixed: on the shoulder, beside the head |
| E17 | A dotted, see-through dome close to the lens | Fishing close-up at the river | 3 | explore | changed: cloth near the lens goes over 20 cm and not over 120; not seen again in the close-up itself |
| E18 | The walls and the tower of the Drowned Stair vanish from close by | Stand on its rim for some seconds | 1 | explore, `src/core/fuse.ts` | fixed: the index texture is sent also when it stays all zeros |
| E19 | At the Drowned Stair one falls off the rim; pins give no answer; prompts work through the wall; chains end in mid-air; the rising water is not seen | Two blind players of the fishing session, 3 and 6 of 10 | 2 | explore, `saltings.ts` | fixed: a kerb that holds on both edges, each pin says right, too low or too high, prompts only from the rim, chains run down the wall to the pillar, a look at the pool the first two times. Not played again by anybody fresh |
| E20 | At the Tide Mirror one walks in under the stone steps, coming from the Drowned Stair; the fallen panes are not found | Same players, 4 of 10 | 2 | explore, `tidemirror.ts` | fixed: steps up from the path, walls down to the ground and solid, panes glint, their hints name the right place. Not played again by anybody fresh |

By design: the frogs, the Listening Stones and the crystals begin their tune again after a reload. All three can still be finished.

## Jewelry

Found by `node src/shop/dev/fit.mjs`, every design on every animal, measured on the posed skin. The bench itself was played by real keys with `node src/shop/dev/keys.mjs` and nothing broke.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| J1 | Rings and bracelets stand round the wrist like a hoop | Wear one, look from the side | 2 | jewelry | fixed, `fit.mjs`: the bent wrist is half as thick as it was modelled |
| J2 | Earrings hang beside the ear and not from it on the deer, mouse, owl and frog | Wear a cluster | 2 | jewelry | fixed, `fit.mjs` |
| J3 | Anklets lie round the foot like a hoop | Wear one with charms | 2 | jewelry | fixed, `fit.mjs` |
| J4 | Watch and buckle hang clear of their belt, brooches slip under the chin, ear cuffs miss small ears | Wear them on otter or badger | 2 | jewelry | fixed, `fit.mjs` |
| J5 | The bells of the longevity lock are lost in the mouse | Mouse, cloud lock | 3 | jewelry | fixed, looked at |
| J6 | Some stones lie partly in the skin: circlets and pins on the frog, three rings on otter, badger, hedgehog, bunny or squirrel | `fit.mjs` | 3 | jewelry | open, 15 of 1,296 |

## Activities

Every activity of `src/play` was started with real keys and interrupted in eleven ways (nothing, Esc, map, bag, home, another place by the map, midnight, somebody speaking, a second activity, mashed keys, reload): `node src/play/dev/break.mjs 20`. The balloon was held against the edge of the map on twelve headings: `edges.mjs`. Empty and broken saves: `saves.mjs`. Then somebody who knew nothing played nine places from pictures alone.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| P1 | The press that ends an activity also uses whatever stands beside it: leave the lavender table and you sit on the bench | Wind two turns, E | 2 | play | fixed in `core/interact.ts`, `break.mjs` |
| P2 | Go home or elsewhere while pouring Teasel's tea, and the visit goes on without you: no prompts, lens left in the tree | Knock on Tuesday, talk, hold B while pouring | 1 | play | fixed, `break.mjs` |
| P3 | A bark boat left stuck stays stuck, and no other can be set | Set one, walk away | 2 | play | fixed, `break.mjs` |
| P4 | A bark boat on its way is gone after a reload | Reload while it runs | 3 | play | fixed |
| P5 | "Fly it" at the kite crate flies nothing: too many branches | Make a kite, Fly it | 2 | play | fixed |
| P6 | The swing's prompt comes and goes while the empty swing still moves | Get off high, press E again | 3 | play | fixed |
| P7 | Holding on after a drawing is finished starts another | Keep Space down | 3 | play | fixed |
| P8 | Nothing says that a key wants holding | Swing, drawing, twine | 2 | play | fixed: the bar says "Hold" |
| P9 | The solved sluice does not say where its water went | Aqueduct before the wheel | 2 | play | fixed: it names the wheel and the bridge |
| P10 | While mining, the next E may go to a flower beside the rock | Strike the amber once, press E | 2 | gather | fixed: once struck, the rock keeps the key |
| P11 | The hero is out of the picture while a fish is reeled in; the stool by the falls is hard to find | Falls pool | 3 | fishing | partly fixed: a painted wooden fish on a tall pole stands behind every rod and shows over the boulders. The missing hero could not be repeated: they are in the picture, waiting and reeling (falls, tideway, sea) |
| P12 | The bag's total does not count everything in it | Pick seed heads, open the bag | 3 | ui | told, not repeated |
| P13 | When the wide country grew, the shell arch and its shells stayed behind on the old spot, in the water | Long Flats after the enlargement | 1 | play | fixed: they look for the flats on the map; `break.mjs 20 shells` |



## Baking

Found by `src/bake/dev/hunt.mjs` (all eighteen bakes with real mouse, keys, both mixed and the quick way, at 20 or 60 frames, Esc at every step, and the bag counted each time), `upset.mjs` (reload with a loaf in the oven, a week under the cloth, trays, one thing short, 5973 names, old saves) and `counted.mjs` (the stall).

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| B1 | Esc on the last picture throws the finished bake away: a loaf is dough again, a pie or jam was never made | Bake a pie, look at it, Esc instead of the button | 1 | baking | fixed: it is baked and yours, `hunt.mjs all esc`. |
| B2 | Enter does nothing while baking; the button wants Tab first | Knead with Space, press Enter | 2 | baking | fixed in the kitchen, `hunt.mjs all keys`; the cafe's own counter told |
| B3 | The baking page jumps to the top when one chooses how many | Scroll down, press 2 | 2 | baking | fixed, `upset.mjs`; the keyboard keeps its button too |
| B4 | Somebody buys while the stall's page is open; "Take it back" then gives the goods back as well as the petals, and "Put out another" loses one | Open the page while a customer is thinking, wait for the sale, press it | 1 | shop | fixed in dbba78b, the same fault as S2; `counted.mjs` passes |
| B5 | An error in the lamps of the house when a big save goes in | `upset.mjs`, `rich.json`, straight into the house | 3 | house | fixed by the tester (T10); `upset.mjs` goes through with every save |
| B6 | The baking page jumps to the top again after a press, since its list scrolls itself | Scroll down, choose how many | 2 | baking | fixed, `upset.mjs` looks at whichever of the two scrolls |
| B7 | The first letter about baking can come on the third day | Meet somebody on day 1, sleep, read the post | 3 | baking | fixed: on the second morning, with the late post |
| B8 | A bake whose cuts cross has no picture in the bag | Soda bread | 2 | baking | fixed: one normal of length nothing |

## Shop, neighbours and the story

Two saves of older builds (yesterday noon, four days old; midnight, four days old) and empty ones, at 20 and 60 frames. `src/shop/dev/chaos.mjs` misbehaves at random with the real dialogue and panels (`story=1`: works, orders and finds in any order at all); `src/shop/dev/break.mjs` breaks off every scene in seven ways.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| S1 | The purse goes below nothing | Nettle's cart, a button pressed again before the cart is drawn anew | 1 | shop | fixed: money leaves the purse in one place only, `chaos.mjs 12` |
| S2 | A piece is sold and also taken back: one more than there was, and paid for | Have the stall's panel open when a customer buys that very piece, "Take it back" | 1 | shop | fixed: the panel looks again; it is drawn anew when something is sold |
| S3 | A wish on the board can be paid twice | Two presses on the thing given | 1 | shop | fixed, `play.mjs sound` |
| S4 | The circlet for Isolde sold or given away: the list says to weave white lavender one has no longer, and not where it comes from | Third order, sell the circlet | 2 | shop | fixed: it goes back to growing one, `play.mjs leads` |
| S5 | A save from an older build has no place for what came since, or has it as another kind | Load one | 1 | shop | fixed: every part is made whole on loading; `play.mjs sound` |
| S7 | The page closed while Pell looks at the turned light: never a slip for it | `?wide`, reload in that talk | 2 | shop | fixed, `play.mjs sound` |
| S6 | After Osric's visit is broken off as he sits down, the camera stays on his chair | Only by a move out of the house in the first second | 3 | shop | fixed, `break.mjs guest` |
| S8 | The moonstone is not found: a wide circle, and no word of what it looks like | Third day, fresh player | 2 | shop | changed: "milky blue", and once one is there the mark sits on the nearest rock that holds one; not played again by a stranger yet |
| S9 | "Talk to Marlow on the bridge", "Here", and he is above; "Put the kettle on at home" does not say in which room | Fresh player | 2 | shop | fixed: the height and the room are given |
| S10 | "The box by your door" is ticked and nobody says why | First sale | 3 | shop | fixed: a line says so |
| S11 | Pell's evening scene throws when one is taken far away in the middle of it | `break.mjs pell` | 3 | shop | fixed |
| S12 | Since the wide country is on for everybody, a letter and two neighbours send one to Elderwood, where the road is barred | Day 4, Pell met | 1 | shop | fixed: Hobday, his letter and all talk of him wait for the road |
| S13 | An old save with a broken entry for a neighbour stops the talk with them | `play.mjs sound` | 2 | shop | fixed |
| S14 | Turf cleared from the chalk hare is forgotten on reload: two things are saved under the name 'giant' | Clear some, reload | 1 | wide country | fixed: the hare saves under 'chalk', `play.mjs hare` |

Tried and sound: every scene (the Evening, the dance, Osric at the door, two people meeting; Pell and Hobday with `?wide`) with every key, Esc ten times, midnight, five in the morning, going home, going far away and loading in the middle; the page really closed in the Evening, the dance, the search for Barnaby, a purchase and a customer. The Evening, left before the dance has lasted eight seconds or closed with the page, is held again: as meant.
