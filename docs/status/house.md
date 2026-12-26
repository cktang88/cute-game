# House

**Done**: four houses on one floor plan (Bramble House, The Fernery, Stillwater, Hollow Oak), picked on first entry and changeable from Rooms; 4 starting rooms, 7 to build, a walkable garden terrace in the three new houses; double-height living rooms with big windows on a planted garden; baked room light plus real sun; about 187 furnishings in six collections; decorating mode (B) with catalogue, storage, recolouring, finishes per room and undo; usable things; photo mode (P) with frames. Checked in the real game: in by the front door, choose, build, sleep, move house, save, reload, back out; place a piece by mouse in decorating mode; the jeweller's bench opens.

**Your homes** (`homes.ts`, `openHomes(ctx)`): the four houses as pictures of their living rooms as they are now, one button each. Works indoors and out, by day and night, in the middle of decorating or building.
- Ways in: a board with four keys beside the front door, inside and by the path outside ("Change house"); "Your homes" in decorating and on the Rooms plan; the first evening it opens by itself. Bar button, H and the pause menu are for ui.
- Every house keeps its furniture, colours and what is in the vases. First time in a house you are asked once: bring your things, or take it furnished. Things brought along belong to both houses and stand in each as you left them there. What does not fit stays behind; Put away lists everything standing in the other houses, to be fetched. A room built once is there in all four. The tearoom is the same whichever house you live in.
- Tested: 200 moves at random points (carrying, building, tea, a guest, bread in the oven, decorating, outdoors, attic): nothing lost, nothing doubled, colours and places as left, never stuck. A move is about 1.2 s of door plus 0.4 to 1.8 s of building on this slow machine without a graphics card. An older save loads. Not tried on a real graphics card.

The four houses came from the owner, typed directly into the house session: "can we get several houses that the user can select by default, mostly same layout but doube height windows and ceilines would be nice occasionally in living room generally really exploring blending w nature and focusing on nature andhighligint gnature".

**Judge** (fresh reviewer each round)
- Fernery, Stillwater, Hollow Oak: 5.5, 5.5, 6, 6, 6.5, and 6.3 in the last round (each round had a different judge and different frames, so small moves mean little). Six rounds, not passed, no frame kept. Last round: light 6.5, materials 5.5, modelling 6, density 6, colour 7, nature 6.5, style 6.5. Best: Hollow Oak living room by day 7.5, Stillwater living room at night 7, Fernery kitchen in play 7. Weakest: Fernery bedroom 5, close-up of plaster and lampshade 4.5. Hollow Oak kitchen 6.5 (was about 5.5). Automatic fails were named in the bedroom, the close-up and the plates.
- Bramble House: first round 5.5 to 6.5 by room; second round, after the regrouping, **5.8** overall. Not passed, no frame kept. Light 6, materials 5, modelling 6, density 6, colour 6, nature 5.5, style 6. Frames: living room at golden hour 7 (closest to a keeper), living by day 6.5, kitchen 6.5, bedroom by day 6 and at night 5, hall 5 and 6, kitchen in play 5.5, close-up of the bed 4.5. Automatic fails named: angular cushions and coat, flat pans, stairs and mirror, wallpaper repeats, grey hall and ceilings. The two rounds had different judges and frames, so they do not show better or worse.

- Bramble House, third round: **6.0** overall. Not passed, no frame kept. Light 6, materials 6 (was 5), modelling 6, density 5.5, colour 6.5, nature 5.5, style 6.5. Frames: living room at golden hour 7 (closest to a keeper), living by day 6.5, kitchen at golden hour 6.5, bedroom by day 6.5 and at night 5.5, bed close-up 6 (was 4.5), random hall view 6, kitchen in play 5.5, hall 5. Automatic fails named: slab headboard, simple pans, the pouffe, blank wardrobe, mirrors reading as flat green, knit and papers still seen to repeat, hall and kitchen by day at one brightness.

- Bramble House, fourth round: **6.0** again (different judge). Not passed, no frame kept. Light 6, materials 5.5, modelling 6, density 6, colour 6.5, nature 5, style 6.5. Frames: living room at golden hour 7 (closest again), living by day and golden kitchen 6.5, hall 6 (was 5), bed close-up 6, kitchen in play 6, random hall view 6, bedroom by day and by night 5.5. Automatic fails named: fog in two sunlit corners, sooty corners, blanket through the throw, crumbs of carving, papers and knit repeating, plain cushions and cupboards.

**The view and the seats**
- Walls, floors and ceilings no longer dissolve; only furniture, open doors and the staircase step aside. Decorating is seen from inside the room (the plan "From above" lifts the ceilings and shows nothing but the rooms), and a new room is seen going up from its own corner. Check: `node src/house/dev/sight.mjs --walls`. Bramble House 0 of 51,000 views outside; the other three 67 of 130,600, all through the glass above the terrace door, fix sent to critters.
- Steady camera (on by default): entering the decorator, "From above" and the next room are cuts, one frame each; the building of a room is seen from a still lens. With it off they ease over about 20 frames.
- From above only the chosen room is drawn, on a dark ground.
- The oven is heard while something is in it and rings when done (not heard on real speakers yet); the gramophone opens the Songbook, and offers "Next song" while a chosen piece plays; vases take flowers and whatever carries the tag `vase`.
- Homes page: a newcomer with four screenshots went for the four-houses button first in the valley, in the living room and at the front door (60 to 65 % sure: the buttons carry no words).
- Sitting: every seat with a back was already the right way round in all four turns. Wrong before: benches and stools without a back faced whichever way they had been put down, also into a wall or away from the table; now a stool turns to the table and a bench sits on the side that is open. Check: `node src/house/dev/seats.mjs` (106 seats in the four homes and the tearoom, 184 in the catalogue, 0 wrong). Still odd: the tail goes through some chair backs, and the piano is played standing.
- Sitting height: the seat was 3 to 8 cm under the cushion on nine chairs and up to 14 cm off on beds; now measured for each piece. The tail lies in the lap on every seat with a back. The seat check also measures the height (106 seats in the homes, 196 in the catalogue, 0 wrong). `tools/seats.mjs … house` calls six bad: five are chairs drawn up to a table, one is a scatter cushion beside the sitter; all looked at or explained.

**Jewelry cabinet** (`items/vitrine.ts`, 190 petals): shows up to twelve pieces from the trays, favourites first, and changes by itself when one is made or given a heart. Nothing leaves the bag. E opens the trays; empty, it says how to fill it. Pieces are drawn whole within 1.9 m of the lens (583,000 triangles for a full cabinet) and light from further off (192,000). Gold is turned down indoors (0.42 of the shop's market light), in every room. Seen by day, by night, close up; not judged, not on a real graphics card.

**Fish tanks and the glass dome** (`items/keep.ts`): a tank for five fish (160), a small one for two that grow no longer than 24 cm (55), a dome for one rare find (85). E puts things in and takes them out, back into the bag. Rare finds with a light of their own light the wall after dark in the dome or in any vase or cabinet. Tested: filling, carrying, putting away, undo and redo, leaving the house. Undoing "put away" used to give back a filled vase and leave its flowers in the bag as well; fixed.

**Not yet** (`shut.ts`): a piece or a room that cannot be had yet opens the bench's card: what it is, how many petals are missing, the ways to come by them, and the place on the map. The Saltings set is not in the catalogue at all while the outer lands are switched off (developer mode shows it); with them on it stands there as "Not yet" until somebody has been to the shore. What is owned stays owned. Looked at on a wide and a narrow screen. "Bare wood in some picture frames" (a fresh player's report): not found, all 34 pictures and frames were looked at and are painted.

**The tearoom, inside** (`cafe.ts`, `items/tearoom.ts`, `sheets.ts`, `green.ts`; developer mode, Cafe, "The tearoom, inside")
- **No way in yet in normal play**: the door on the green belongs to `src/cafe`, whose prompt opens the counter panel. It needs `enterCafe(ctx)` from `src/house`; the way out is there and lands at the same door.
- Shut: a sheet over every chair, table and the counter, one shaft of sun (it reaches the left-out cup about nine), dust with paw prints, leaves, cobwebs, folded shutters. Six jobs clear it, then lamps, flowers and a menu arrive. After that it is decorated like any other room.
- Counter with lever machine, grinder, pastry case, till and matcha tray; oven; 17 places to sit; the real green through the windows; rain every third afternoon, steamed glass in the evening. For `src/cafe`: `cafeRoom`, `station`, `seats`, `pathTo`, `serve`, `hangCup`.
- Not there: the pastry case always shows the same bakes, not what was baked. A tearoom already saved keeps its older furniture until it is reset.
- **Judge**, five rounds, fresh each time, bar 8: **not passed**, no frame kept.

| | light | materials | density | modelling | colour | play view | shut | style |
|---|---|---|---|---|---|---|---|---|
| 1 | 6 | 5.5 | 6 | 5.5 | 7 | 6 | 4.5 | 6 |
| 2 | 6 | 5.5 | 6 | 6.5 | 7 | 6 | 6 | 6 |
| 3 | 6 | 6 | 7 | 6.5 | 7.5 | 5.5 | 6 | 6 |
| 4 | 6 | 5.5 | 7 | 6.5 | 7 | 6 | 6.5 | 6 |
| 5 | 6 | 6 | 7 | 6.5 | 7 | 6 | 6.5 | 6 |

 Still named in the last round: daylight without one clear key, blurred views outside, pastries alike, blank wall beside the dresser and in the shut room, weak contact under feet and trays, the hero's round head and glossy eyes (not ours). Corrected after it, not judged: facets on the cup, a pale edge on velvet.
- Checked: clearing from start to finish, every station and seat can be reached, half-cleared and finished rooms survive a reload, out by the door, decorating by keyboard. About 65 to 125 draw calls and up to 1.3M triangles in the views measured. Not checked: a real graphics card, touch, a blind player.

**Shared materials**: `src/house/finish.ts` is plain GLSL any stream can paste in: worn edges, brushed paint, tarnished metal, cloth creases, soft cloth edges. The note at the top says how. Tried on copper pans and kettle, wardrobe and bed before spreading.

**Bramble House, last two rounds**: a 4.4 m garden window over the living room seat with roses round it; an arched window with a seat at the end of the hall (a doorway if the gallery is built); taller windows by the front door and a lower sun, so light runs down the hall. Metal and mirrors show the real room (medium and high quality, without the hero). Papers hang in widths with seams and fade near windows. Bed with turned posts, carved spray and a knitted throw. Fernery bedroom has the large bed. After the last judging, looked at but not judged: fog, sooty corners, throw and carving corrected, blank shelf in the living room replaced by a print. The dashed lines on panelling were grooves and beads thinner than a pixel, not occlusion; mouldings are now broader and paint wear fades out with distance.

**After the full playthrough**
- Catalogue pictures always face front; paintings print in five inks, botanical plates and glass-fronted cabinets print without their glass. A model asks for this with `userData.front`, `inks`, `clear`, `sheet` (see `src/core/linocut.ts`).
- With the house cut open, a room past the cut is put away whole: furniture, rugs, vase flowers, contact and sun shadows, lamp glow. A room the cut would slice stays whole. High shelves go with their wall. The cellar is dug out of earth, not under the lawn.
- Buying a room (`raise.ts`): the purse drops at once, the camera glides out, boards and walls go up with hammering and dust, the builders' furniture lands, lamps come up, a title card, then back to you or on to decorating the new room. About 9 seconds; a click or Esc moves on; reduced motion gets a cut instead of a glide. Undo no longer reaches back past buying a room (it used to refund the petals and keep the room).
- Things in the house answer only from their own room or its doorway.
- All house CSS classes start with `house-`.

**After the second playthrough**
- Trees and shrubs between the lens and an opened room dissolve (`away` in `garden.ts`), when a room is built and when decorating. No branch grows into a room.
- Builders bring four lanterns at night, at dawn and dusk (not to the conservatory) and in the cellar, and take them away. Decorating by night is lit well enough to work.
- Sunbeams: windows on one wall share their glow and beams fade near the lens, so a low sun no longer fills a room with haze.
- Attic and cellar: you arrive well inside the room; the view stops at the rafters unless you look down on purpose; no daylight at the vault's edge. Skylight glass goes with its ceiling.
- Viewed: all seven rooms being built in all four houses at 07:00, 13:00 and 01:00; attic, bathroom, studio, gallery and cellar furnished in all four at 10:00.

**Decorating by keyboard** (`steps.ts`, and the keyboard part of `decorate.ts`)
- Tab goes round the room's pieces, then the buttons. Enter picks up; arrows or WASD move a step (25 cm, 5 cm with Shift; 10 and 2 cm up or down a wall); Q and E turn; PgUp and PgDn change shelf; N takes it to the next room; Enter places; Esc puts it back. C jumps to the catalogue.
- One line says the piece, whether it fits and why not, and where it is; it is a live region for screen readers. The keys are listed under it. Touching the room with the mouse hands over to the mouse.
- Two pictures can no longer share one spot on a chimney breast (the mouse allowed it too).

**Cost** at high, all passes. Bramble, nine judged views: 0.75M to 1.59M, seven under 1.2M; over 1.4M: the view from the hall into three rooms. Fernery living room 1.66M and Hollow Oak living room 1.52M looking at the garden. Vase flowers are thinned here because the new garden models are about 16k triangles each.

**Next**, from the last judge
1. One bright pool per room with coloured half-shadows: golden kitchen and night bedroom first.
2. Unevenness on arches, ceilings, table tops and cupboards.
3. Clusters of clutter: living room floor at the left, hall foreground, the long kitchen counter.
4. Cushions with weight and sag; the plain sofa back.
5. Cost of garden views in the Fernery and Hollow Oak.

**Needs from others**
- world: thin bright and dark edges still crawl a little because the main target has no multisampling. Worth a try on high if it fits the budget.
- explore: the outside of the house in the valley is still Bramble House whichever one is chosen. `home.style` in the `house` save slice says which.
- critters: the hero turns salmon pink under warm light and the longer fur reads as spikes, says the last judge. Part of the pink is house light.

## The last scene: kettle, guest, evening (`src/house/tea.ts`)
All exported from `src/house/use.ts`.
- `onKettle(f)`: called with the spout's position as a kettle starts to whistle, 5.2 s after it is put on. Return true and the house says nothing and the kettle steams for about two minutes. The whistle is always flat.
- `guestSeat()`: the best free kitchen chair, or null. It reserves nothing.
- `seatGuest()` / `guestLeft()`: the same chair, kept for the guest (it can't be sat on, moved or stored), plus `yours`, a chair facing it. With no chair in the kitchen, the guest brings a stool. Leaving the house ends it.
- `eveningFalls(seconds = 7)`: runs the day on to 17:24, when the low sun crosses the kitchen floor. Does nothing later than that or before 05:00.
- Seen in all four houses with a badger as guest. The whistle is ui's `play('kettle')`; the steam jet lasts as long as it does.

**The card by keyboard.** With a piece chosen, F steps onto its card. Arrows or Tab go round the buttons and colours, Enter tries one and stays there, F or Esc goes back to the piece. `tools/layout.mjs` holds it.

**Doors and stairs step aside (`aside.ts`).** An open door between the camera and the player fades out, and so does the staircase when the camera is inside it. Both filled the screen in play. `aside.ts` has to agree with the door hinges in `shell.ts`.

**Kitchens.** The range has a lit firebox, a tea towel and its own light, and stays in overnight. New pieces: `dried-herbs`, `crockery-shelf`. Every kitchen now has low lamps on both sides, candles on the table, and Bramble House has a carpet and gingham curtains. Homes already begun get the new range at once; the rest is in the catalogue.

**After the third playthrough**
- The player stays in view. Sweep: `node src/house/dev/sight.mjs --styles bramble --grid 0.9` stands the hero on every free spot in eight directions and measures how much of them can be seen. In Bramble House 39 views had lost the hero behind furniture and about one in ten did not draw them at all, because with your back to a wall the camera came too close. Now furniture, cellar piers, the tree and the terrace doors dissolve round the hero (`aside.ts`), and with your back to a wall the camera goes out through it and the wall is cut away (one line in `src/critters/camera.ts`).
- Choosing a house after buying a room: added rooms keep everything in them, anything brought into the first four rooms goes to Put away, and the choice waits until the builders are done.
- The floating flower bed was the garden outside the cellar window, which lies higher than the cellar. It is put away whenever the camera is outside the cellar.
- **Developer mode**, group House (`dev.ts`): each room (go, furnish by chance, empty, watch it built), build or furnish all, the four houses, one of each furnishing, all finishes, kettle, oven, reset. Checked with `tools/devtest.mjs house` and 60 random presses from any state.
- **Baking** (`oven.ts`): with two flour in the bag the range offers to bake. Twelve seconds, a smell on the way, then you take the loaf out. It waits in the oven for as long as you like, also in the save. The café can build on `knead` and `takeLoaf` in `src/gather/bread.ts`.
- Tending the garden is with gather.
- **Dreams** (`dreams.ts`): 28 about nothing and 37 coloured by the day before (what was mended, who you spoke to, bread, tea, gems, sales, a new room or chair). None comes back within three weeks: 120 nights simulated, no repeats.

## The Saltings set and the piano
- **Sixteen pieces** (`items/saltings.ts`, collection Saltings): driftwood sofa, rope chair, keeper's bunk, root table with glass top, hatch cover table, sea chest, half-boat bookshelf, swing shelf, ship's lantern, mooring post lamp, glass float cluster, driftwood mirror, net with floats, shell bowl, candle in sand, coiled rope rug. All on sale from the start. Reference notes: `docs/refs/house.md`.
- **Judges, five rounds, not passed** (8 asked). Round 1: form 6.5, material 5, construction 5, one set 6, desire 6. Round 5: 6.5, 5.5, 5.5, 7.5, 6. Rounds 2 to 5 hardly moved. Best: half-boat bookshelf, ship's lantern, mirror. Weakest: swing shelf, hatch table, net. The standing complaint is the driftwood: too smooth and even, too few forks, knots and broken ends. The next step would be sculpted limbs with forks, not more colour.
- **The piano**: whoever plays sits, on a stool already standing there or on the piano's own, which comes out from under the keys. With something in the way they stand. Music starts once they sit and stops when they get up.
- The oven is louder beside it (0.9), as audio measured.

- **The driftwood limb** (`items/drift.ts`): `limb(b, r, from, to, thickness, { snag, bow, end, ends, lim })` and `plank(...)`. Branches grow out of the limb with its colour and grain running into them; scoops, flats, knots, splits; ends torn, worn or flat. Every wooden part of the set is made of it, the swing shelf, hatch table and net included. New piece: `drift-piece`.
- **The limb judged alone, five rounds against photographs: 4, 5, 5, 6.5, 6. Not passed** (7.5 asked). From round 4 the judge was also told what 5, 7 and 9 mean, so those two scores are not strictly comparable with the first three. After round 5: no bend tighter than the wood is thick, branch roots take the trunk's exact colour; not judged since. Still said: even grain on long limbs, torn ends like card. The furniture made from it has not been judged.
- Triangles: 27,000 (swing shelf) to 74,000 (rope chair); the wood in thin limbs is coarser on purpose.

## The lighthouse, inside
- **A round room** (`round.ts` shell, `tower.ts` room, `items/lighthouse.ts` pieces): a stable door with its top half open, a stair up the wall on an iron string, three deep windows, stove, bunk, desk with the log, a table set for two, eleven keepers in black paper and a nail for the twelfth.
- **To do there**: read the log, wind the clockwork (the weight climbs in its case), look at the keepers and the chess game, sit, up to the lamp, out.
- **For explore**: `enterLighthouse(ctx, { door, gallery?, eye })` from `src/house/index.ts`. `door` and `gallery` are where you come out (x, z, yaw); `eye` is the middle of the tower, a height and a distance out, for what the windows show. `lighthouseRoom.spots` has places for the keeper, `lighthouseRoom.wound` how far the clockwork is wound.
- Nothing in it is the player's: furniture goes in on entering, out on leaving, and is never saved. No decorating.
- `plan.ts`: `away(id)` for rooms that are not in the house, `round` on a room, `within(room, x, z, margin)` for the nearest point inside.
- Not in the normal game until explore opens the door. Developer mode has it: House, "The lighthouse, inside".
- First judge: layout 6, day 5, evening 7, materials 5.5, construction 5, story 5, an evening there 6.5. Since then: sun through the door, stair string, keepers, chess, coats, bed away from the stove.
- Second judge: layout 6, day 5.5, evening 6, materials 5.5, construction 5, story 6.5, an evening there 6.5. Since then: a darker evening with fewer lamps, plastered window reveals, signal flags on the wall that spell SOUP, a fuller chart and shelf. Not judged since. Not passed.

## The first room, and what is not for sale yet
- **The first extra room costs 120 petals and no materials**, whichever it is. After that the prices are as before. `bill(id)`, `firstRoom()` and `missing(ctx, id)` in `rooms.ts`. The plan says what is missing and where it comes from, and the button answers instead of being dead.
- **The Saltings set is not in the catalogue** until the Saltings have been found. Developer mode shows it always. What somebody owns stays theirs.

**Sitting**: a seat with a back passes `back = true` to `player.sit`, so the tail comes round the hip instead of through the wood.

## Bug pass
- `node src/house/dev/cases.mjs [part of a name]`: the awkward moments one by one (reload with something in hand, no money, full room, moving house in the middle of anything, every lamp, every seat and up again, an old save). `node src/house/dev/bugs.mjs [seed] [actions] [frames]`: random real keys and mouse, with the books counted after each action.
- **What is in hand is not saved.** `placed()` in `decorate.ts` is the room as it is written down. Before, a reload while holding something new gave it for free.
- **A new room clears its doorway** (`makeWay()` in `place.ts`): what stood or hung there goes to the nearest place that fits, or into the bag, and the player is told. Old saves are cleared on loading.
- **Light switches** (`switch.ts`): one by the way into every room that has lamps, placed by itself where no picture, cupboard or door prompt is in the way. E: ceiling lamp off, then everything off, then everything on. Fires are left alone.
- **Gamepad**: arrows (and the stick) go about the catalogue and the bar once a button there has the focus; U and LT undo; C (Back) with something small in hand goes round the shelves; the help line names the pad's buttons while one is in use.

## A fresh player, an empty house, no explanation (half an hour, 1500 petals given)
Built a living room, a bedroom and a corner of the kitchen; hall left empty, no room added. Placing 8, furnishing as a whole 6 (no pictures in the catalogue: the tool's fault), looks of the house 8. Would come back.
Stuck on: finding the bedroom, panels over the piece in hand, the outline. All fixed, see bugs.md H8 to H13.
Wanted and not found: selling furniture, hiding the panels, finer sliding, a total for the room, larger paintings, a word on how petals are earned.

## After the fresh player
In: H hides all panels (a click, H or Esc brings them back). Shift with arrows slides the chosen piece 5 cm, Shift R turns it 5 degrees, no need to pick it up; one undo takes back the row. Give back: full price on the day, two thirds later, from the card or from Put away. Gifts and things made by hand are never offered. Houses saved before purchases were written down: once, whatever can only have been bought is entered as bought long ago (two thirds). Left out are kinds that came free (starting houses, builders, tearoom), pieces under 160 petals where a board request paid with a random one, and a bag filled by developer mode. Test: `src/house/dev/oldbooks.mjs`, on the saves in tools/saves.
Test: `node src/house/dev/back.mjs [folder]`.
Also in: the catalogue says what the room is worth and what is left; "Your picture" in three sizes (up to 1.6 m) holds photographs (P) and picnic drawings and comes with the newest one not hung yet; the album keeps 23 and never drops one that hangs; where petals run out a card says how they are come by, with a way to the map.
## The second fresh player (3000 petals, own photograph)
Rooms 8, choice 9, placing 6, own photograph 4 (their pictures were black: the tool draws nothing between pictures), money 8, come back 8. Started in a furnished house, so not the same task as the first.
Fixed since: H16 to H18. A drag looks round unless it starts on the chosen piece. The room's name holds until one is well past its wall. Decorate reopens where it was closed. From above is always the same way up. R turns big pieces a quarter. Walls and floor lifts the eye to the wall. Photo mode shows exactly the 4:3 that is kept, turns the way decorating turns, says so when one is kept, and hides the quest. The reeds stand in mist, without a cut edge.
Not ours: wheels of the flower cart by the hammock (looked for on 26 December at the valley's one hammock: no cart there now), Dorrit says Bramble House to everybody.
All four starting houses, and Bramble House fully built, were walked by `src/house/dev/pockets.mjs [house|all] [full]`: every pocket, seat and bed can be left, each floor is one walkable area. tools/player.mjs keeps real photographs now.
Next: a small step on the gamepad, with ui.

**Third fresh player** (real keys and mouse, low setting, before these fixes): hanging a picture 9, moving furniture 8, walking 7, looking round 6, photographs 5.
- Fixed: H23 to H25; E gets up from a seat; arrows move the chosen piece (WASD still looks round); the card goes to the left when the piece is on the right; a turn that skips a direction says so; the key help follows the room.

**Memory**: pictures of walls, floors, rugs and paintings are let go once they are on the card (`lean` in `tex.ts`) and painted again if the card is reset; papers and floors no longer in any room come off the card a few seconds later (`tidyFinishes`). Rich save, high, ten visits and two house moves: canvases 325 to 43 MB, none of them the house's walls or floors; textures on the card 982 to 856 MB. `node tools/memsplit.mjs save=tools/saves/rich.json house=10`

**Maple and panels**: a tall piece the camera has got into (maple crown, canopy bed) goes altogether, as an open door does (`inside` in `aside.ts`). The decorating tray is 154 instead of 226 px of 720: tabs and groups in one row, price on the picture, names on two lines and never cut, the hint only until a piece has been chosen, the room's worth beside its name. "Put away" says how many are in other houses.

## Photographs, two more fresh players
6 of 10 on low, then 6.5 on medium (finding 9, composing 4, the pictures 8.5, hanging 8.5). The composing score was my own fault: `#ui > *` takes the pointer back, so a full-size layer swallowed the drag. Any layer over the whole picture needs its own rule with `#ui >` in it, and a test with a real mouse.
Mended since: dragging, "Face me" (0 of 964 places through a wall), the album (large view, back to the same shot), settings kept, zoom and tilt marked. Not played again since. Open: soft focus on low (world's pipeline.ts), its strength, dotted things close to the lens, more than two poses.

## Before the door, and in new rooms
Wall and floor textures go to the card when the player walks towards the door from within 15 m, one a frame (`coming`, `bring` in index.ts). New rooms come with two lanterns. `signs.ts` hangs a painted board over every way through (one mesh, one picture for all; where a picture hangs already it wins). `wayTo(room, x, z)` in plan.ts is the next door or stair for a mark.

## Behind the clock (Wick's room)
`clockroom.ts`, things in `items/clockroom.ts`. Door: the Post Office's, once `S.did` has 'room-wick'. To do: wind the clock on Ivo's bench, right or seven minutes slow ('rw-right' / 'rw-slow'); the big clock's handle can be turned too, with Wick on the other grip while he is at his bench. From his story step 5: sheet off, angel, Ivo asleep (no animal shown), all clocks right. Step 4: a gap in the list of numbers. `core/bigclock.ts` `slow` = minutes the village clock is behind, for the hands outside. Wick is at the bench or in bed by the hour, else out. Dev menu: House, Behind the clock.
`tools/sievemove.mjs`: with and without the sieve (world/sieve.ts) along moving paths.

**Sandcastles** (`src/house/sand/`). A castle is a list of things done to one lump of sand: `field.ts` plays the list into a grid of distances and draws one skin over it, `look.ts` is the material (exchangeable: snow could be made the same way), `tools.ts` the moulds and small things, `build.ts` the building (stand still on damp sand, E), `castles.ts` keeps them, presses saved ones in a worker, fills moats, and lets the sea take what stands below high water (what was stuck on it comes back to the bag). `src/world/hole.ts` leaves the ground out where a trench was dug, for the nearest castle. Bucket and spade lie on the beach by the boathouse. Not yet: neighbours' words, crabs that move in, the contest day, the photo spot.
Move, take back, undo and redo go through lists: `past` and `ahead` in `build.ts` hold the castle before each step, ops are never changed in place once they are in there. Water carried to a moat lasts a day and a half (`wet`). `contest.ts`: board from Friday, contest on the first Sunday the player comes to a castle of theirs, once. `crab.ts`: a tenant after three hours. Holes in the beach: `world/hole.ts`, four nearest.

**Sold by one neighbour only** (`wares.ts`, `Furn.from`): Sable sells four things out of a garden (`items/jiangnan.ts`: moon gate one can walk through, wall with a pierced window, lake stone, bamboo), the weaver's plank on the Saltings three baskets that hold fruit or yarn (`items/baskets.ts`). The catalogue shows them and says whom to ask.
  Judged five times as somebody from Hangzhou (6, 6.5, 7, 6.5, 6.5): below the bar of 8. Wall and gate 7.5, window 6 to 7, bamboo 5 to 7, the lake stone never above 6 (it wants crisper wrinkles than a field of 1.6 cm can carry).

**Chambers** (`chambers.ts`): Sable's room is open (`doors.add('sable')`). Whoever works at the bench after nine sees once that night, from eleven on, a paw laid against the lit dormer of the inn; no sound, no message, and never again once the window is wedged open.
**Sandcastles, third blind player:** 7.5 (second one 6), which is the bar. Mended after it, not judged again: turning brings the castle back to the middle and the view backs away less; no plots on grass; a moat is level on a slope, so water goes all the way round, and the sheet of it ends at the rim; what stands on a tower is packed narrower than it; a flag's colour can be chosen; "Firm" when it is pressed enough; on the Sunday everybody comes over for the player's ribbon, Isolde waits until one stands there, and they stroll about until five. Left: finer carving tools, paler and wetter patches by day, crumbs at the foot.

**No unseen walls indoors.** What stops the hero is taken from what is drawn: `node tools/solids.mjs` writes `solids.ts` from the furniture meshes (run it after changing or adding a piece of furniture; `check` measures). 42 of 153 pieces stood out by more than 6 cm, up to 68; now the tide sofa by 10, two others by 7, the rest by 6 or less. Open doors are solid (`leaves.ts`), the terrace has a wicket or a rope where it ends. `tools/unseenhouse.mjs <home>` looks for spots in every room that stop one with nothing drawn near; `tools/homereach.mjs` that every room and thing can still be got at, in all four homes. Known: one walks through floor cushions, as before. Not measured yet: the stall and the sandcastles.

**The gate at Blossom Walk** (`blossom.ts`): a white wall with a round gate over the goat's stones, a window of coins and one of cracked ice, at x -57, z 187.6. The stair stands in the circle; the way to the cleft passes through it as well. Same pieces as Sable's wall (`items/jiangnan.ts`), 1.35 times as large, with fewer corners (`leaner`): 71,000 triangles. Walked both ways, slanting, and round both ends. Picture: docs/media/moon-gate.jpg.
