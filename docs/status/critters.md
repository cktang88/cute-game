# Critters

## The wide country: ask here for whoever lives in your land
All of it is on its own feet: no land's ground is needed, everything can be met now in developer mode, group **Creatures**. Exports from `src/critters/index.ts`; how each works is at the head of its file.
- **Lantern crabs** (Saltings), `createCrabs(ctx, { x, z, r, count, row?, awake?, wade? })`. `c.light(x, z, 1..6, 'candle' | 'jar' | 'glass')` puts a light down; the nearest crab with empty claws comes, takes it and stands in the row, dimmest first. `c.order()`, and the event `crabs-lined`. The player can ask for a light, carry it and put it down; crabs without one follow it. **Call `crabLamps()` in a setup** (it is, today): their lamps must be known before the first frame. Check: `node tools/crabs.mjs`.
- **Moss-backs** (Elderwood), `createMossback(ctx, { x, z, yaw, r })`. A hill until hummed to (`m.hum()`, or the player's own "Hum to it"); comes along 0.62 m/s while the tune lasts, lies down where it is (event `moss-back-settled`), can be ridden and then goes where one looks. **For the doors: `m.covers(point)`** says 0 to 1 how much of a spot lies in its shadow, by sun or moon, the same light the picture uses. `x, z, yaw` can be saved and given back. Check: `node tools/mossback.mjs`.
- **The keepers**, seven animals of six new kinds, dressed after `docs/refs/almanac.md`: `ctx.makeCritter({ ...KEEPER_LOOKS.pell })`, also `hobday hatch weir tamsin umber edda` (from `src/critters/index.ts`). Faces of their own at rest are in `personas.ts`. New in a look: `coat` (oilskin, compass, shawl, apron, blanket; `garb.ts`) and the hat `nightcap`. The kinds are not offered to the player.
- **Pell's own actions:** `rig.act('cup')` washes a cup and holds it to the light, 4.4 s; `rig.act('lens')` turns something great with one wing tip, contact from 0.7 to 2.4 s; `rig.act('notlook')` is not looking at something, 5.2 s. The other six have none of their own yet, and Tamsin's crook is not made.
- **Tamsin:** `rig.act('blow')` blows the fringe out of her eyes, 2.3 s; the fringe is hair cards now and really lifts.
- **After the director's look:** the puffin's bill is tall, flat-sided and banded in slate, yellow and red, with the dark line behind the eye; pale coats (koala, bear, sloth) lose most of the bright edge in the sun, for everybody with pale hair.
- Two blind looks before the clothes: appeal 6 to 8, then 7 to 8, nobody mad or spooky. Changed after the second: beaver's teeth and paddle, ears of koala and bear, brows, cow's nose, two stray tails. Not judged since. Open: arms pinched at the shoulder when one is raised, bodies much alike.
- **ui:** `faces.ts` has no portraits for these seven and shows the red panda's; take the rendered face, or tell me what you need.
- **audio, please:** a hummed tune of five notes for the player and a very low, slow answer from the moss-back (today `talk` at other pitches: 0.92 up, and 0.36); its footfall (now `step-dirt` at 0.55); crab claws clicking, and small feet on sand.
- **Paused:** snow owlets. The creatures save nothing by themselves. No real player has met any of them.

## Arms keep their length
The owner: "fix the new arms stretch texture". Measured on twelve animals (`node tools/arms.mjs`): the longest arm was 35 to 43 % too long in work gestures and up to 17 % in the wave; now 2 % at most. The skin pulled up from the flank in a wave: worst half per cent of the edges 2.9 to 6.7 times their length, now 1.8 to 2.9; the 95th hundredth hardly changed (1.4 to 2.4, now 1.5 to 1.9). The limit of the test is 3. Shapes are as they were; the bodies are now made with the arms held level, so that arm and flank share no skin. Paws stay out of the head in every gesture but eating, the cup and the lens. Pictures: `docs/media/arms-wave.jpg` (left before, right after). Climbing looked at on a bench and a fence: paws on the edge, belly over. The wave goes out to the side under the cheek, and the head tips away to make room: `docs/media/wave.jpg`.

**Since then:** the bed's own blanket lies over the sleeper, flat along its edges, hem under the paws (`blanket()` in `perch.ts`; looked at on the feather bed only, with red panda, bunny, frog, otter: `docs/media/bed.jpg`). On skis and board the knees bend from a pace of 0.1 to 0.35 up, the lean shows from behind, and the tail swings out against the turn (`node tools/snow.look.mjs <folder> behind behindboard`).

## Seats and beds
All eight beds looked at (`node tools/bed.mjs <folder> <animal> <bed>`): in narrow ones the hero lies nearer the middle, a daybed is lain on along its length, the blanket hangs over the side. All 32 seats in the open: `node tools/seats.mjs <folder>`; three of explore's want a nudge (they know). Osric to tea sits on his two cushions again, no longer in them (`node tools/guest.mjs`; shop: one number in `ansel.ts`).

## Steep ground
The hero holds on up to 1.75 m up for one along (60 degrees, `MOVE.grip`), slower the steeper; it was 1.25, which let them slide off banks drawn as grass. `node tools/scramble.mjs`: of 40 spots between 1.25 and 1.5 they walk up 36 (before: 1), between 1.5 and 1.75 13 (before: 0); by jumping they get up all of them. `tools/ledges.mjs`: every ledge up to 1.9 m that can be stood on was already caught. `tools/climbers.mjs`: at the ring one jump in ten gains nothing, all but one of those at the foot of a bare wall.
- **For world:** between the stones of the ring, bare ground steeper than 60 degrees is painted smooth and soft and reads as a mossy bank (`terrain.ts`, the paint of the hill behind the stacked stone). Beds or cracks there would say "too steep".

## What the paws hold
An arm reaches 0.29 from the shoulder (at 0.10 to the side, 0.50 up, in body measure, feet at 0) and no further. For what is further off the body now leans, up to 0.16 forward, 0.06 up, 0.11 down, 0.05 sideways. `node tools/reach.mjs part=1/2` presses E on everything outdoors and says how far the paws stay from what they should hold: about 1 cm for most. **Too far off, please bring nearer:** the fern in the Elderwood (50 cm: `feet.y` is `hand.y - 1.35`, 0.85 is what an arm reaches), the rake (16 to 18 cm, and its handle runs through the cheek: about 0.16 to the side, 0.46 up, 0.28 in front fits), the basket at the cliff (11 cm: 0.26 to the side, 0.56 up), the boat out at sea (up to 14 cm while rowing: 0.33 in front instead of 0.39).
`Carry.push` 0 to 1 is leaning into something heavy, with `hands` two points on it; looked at with balls of 0.14, 0.3 and 0.5 m on level ground, small ones leave the paws 5 cm short.

## The view (settings.calmCamera, on by default: never undo)
Checked in water, leaving it, gliding, climbing, slopes, hops, the village and turning indoors, at 60, 30 and 20 frames: `node tools/comfort.mjs`, `comfort-all.mjs`, `indoor.mjs`. Turning of its own at most 24 degrees a second, no zoom anywhere; over crates 0.9 m/s where it was 22; indoors turning fast 17 m/s at 60 frames where it was 41; 0 of 68,000 views outside a wall. Left over: running downhill still nods most (12.8 m/s2); at 20 frames indoors 29 frames above 22 m/s. Not measured: stairs, wagon, a real person.

**Narrow places** (a blind player at the lighthouse saw "only stone or an ear"): measured with rays against the drawn triangles, `node tools/narrow.mjs x,z,r[,lowest,highest]`, walking, turning the view and standing, at every height one can stand at.

| Hero more than half hidden | before | now |
|---|---|---|
| Lighthouse foot, stair and cottages, walking / turning the view | 12% / 20% | 0% / 0% |
| Gallery and lamp, walking / turning (before: not counted this way) | - | 0% / 0% |
| The stall in the village, walking / turning | 2% / 9% (half way through this work) | 1% / 0% |
| Tearoom door and the yards behind | - | 2% / 3% |
| Drowned Stair | - | 0% / 0% |

- **What stands between opens softly** round the hero (`src/critters/veil.ts`): everything in explore's `uber` and the shop's kit, never the floor, not while carried in a boat or basket, not in framed shots, reflections or shadows. For a material of your own: `seeThrough(material)`. Not in it: rock, plants, the house indoors (it has its own).
- Close to a wall the lens rises, looks down over the shoulder and keeps the hero well in the picture, also in a long fall. It comes in at 2.6 m/s at most (was 6), stays out of eaves and haystacks. `comfort.mjs`: 24 degrees a second at most of its own, as before.
- Indoors the lens has a goal that is always an allowed place (`place`, `tether`, `hold`), and glides to it at 3 m/s and a little more while one runs or turns; it never leaps. When a post or a wall comes between on the way, `through` says so and that wall opens (`archway` in src/house/index.ts). `node tools/glide.mjs` measures it in every room, `arch.mjs` in every doorway, `indoor.mjs` the places.
- Left: near walls something still fills more than 40% of the picture in front in 7 to 14% of the views, at the Drowned Stair in about 30% (high ring walls), with the hero to be seen. No blind player since. **explore:** on the inner bank of the Drowned Stair (for example 40, 586) one walks inside the moss: the collider is lower than the picture.
- **Posts, trunks, gorse** no longer hold one up: walking straight at one, the hero goes round. `node tools/posts.mjs`: held for good in 23 of 54 walks before, 0 now; longest 2.8 s, where a neighbour closes one side. Every railing tried again: 799 with a drop, nobody through.

**In the garden** the view rises to 44 degrees down and stands a third further back, over 2 s, and is given back outside; the mouse still moves it, no zoom (`node tools/gardenview.mjs`). Near rails and leaves are not thinned out: from up there none stood in the way in the pictures. gather: the rectangle is `TEND` in `camera.ts`, the same as your `GARDEN`; tell me if the fence moves. No player has tried it.
**Framed shots** (`cam.focus`) of anybody now wait while the player runs, jumps or glides, and begin once they stand or the controls are locked. One gate for all callers, in the camera.
**Sitting against a back:** `player.sit(at, yaw, true)` lays the tail round the hip and into the lap; the same for a rig, `rig.sit(true, true)`. Looked at with fox, red panda, cat, squirrel and beaver in two armchairs. **house:** pass it for seats with a back. The seat height lies 6 to 8 cm under the cushion on wing-chair, rocking-chair and orchard-chair, so legs sink in there.

**Doorways:** indoors the lens is tied to what it can see: walking through an arch while the view turns used to leave a wall in between for up to two seconds (found by baking's blind player). Now 0 of 40,320 views, both cameras: `node tools/arch.mjs`. Whipping the view round in a doorway draws the lens in quickly.

**Garden on foot:** among the beds the view lines up with their rows (the nearest of the four sides with room, at most 20 degrees a second, waits for the player's own turning), and distance and height hold still. 96 short steps from 24 places: all along a row, distance within 8 cm. `node tools/rows.mjs`.

**Ember foxes** (`creatures/foxes.ts`, `createFoxes`, `node tools/foxes.mjs`): asleep by day in ash; three breaths wake one; it comes along and lights every `wick(x, z)` with its tail; by themselves at night. Events `fox-awake`, `fox-lit`. Blind judge: craft 5, style 6, appeal 6; all five points reworked since, not judged again.

**Snow owlets** (`creatures/owlets.ts`, `createOwlets`): PAUSED for the bug pass. They hide, shut their eyes when you run, fly to a roost when greeted; event `owlet-found`. No check of their own, not judged, not seen on snow.

**Sounds:** a running crab patters, a claw taking a light clicks; sand and snow have their own steps outside the valley.

**Round rooms:** the lens keeps inside the lighthouse's curved wall, 0 of 9,600 views outside (`node tools/roundroom.mjs`).

## Bell frogs (new, for the Drowned Wood)

`createFrogs(ctx, { seats, notes, tune? })` from `src/critters/creatures/index.ts`. One frog and one lily pad for each note; they sing from the first pad to the last, one throat at a time. A frog cannot change its note, so whoever wants a tune **carries frogs from pad to pad** (pick up, put down, swap). When they have sung it through and it is right: event `frogs-in-tune`. Without `tune` it is low to high, which is also big to small and dark to pale, so it can be solved without sound. Silent when somebody runs by; carried off too far, it is home again. Pads can be somebody else's (`bare: true`, seats with a height). `node tools/frogs.mjs` plays the whole puzzle. Developer mode: Creatures, "Bell frogs, on the lake shore".
- **audio:** they use `bell` (an octave up, tuned) with a little `talk` under it. A real frog's note, round and tuned, would be better: `play('frog', { pitch })`.
- Judged blind once (craft 5, style 6, appeal 7), then rebuilt where it said: the throat swells out of the skin instead of a ball in front, four round toes, contact shadows, damp mottled skin, held in a real hug. Not judged again.
- **Arms that carry:** `rig.arms = [left, right]`, places in the body's own space; the legs go on walking. For a lantern, a plank, a basket.

## Thistle sheep (new, for Harrow Heath)

`createSheep(ctx, { x, z, r, count, fold?, windy? })` from `src/critters/creatures/index.ts`. Wool of thistledown; every step is half a flight, and a gust carries them off a little way with their eyes shut (`windy`: 0 still .. 1 as strong as the heath can be). They make way for whoever walks at them, so a flock can be **driven**, or one is **picked up over the head**: it does instead of the umbrella, and jumps last three times as long. Inside `fold` they stay, wind or not: event `sheep-home` { flock, home, of }. `node tools/sheep.mjs` tries all of it. Developer mode: Creatures, "Thistle sheep, on the green".
- For whoever builds the heath: the sheep of the first week (Tilly's yard) is `count: 1`.
- **audio:** a small, breathy bleat would be welcome: `play('baa', { pitch })`. Until then they rustle.
- Judged blind once (craft 5, style 6, appeal 7), then reworked where it said: tufts, ruff and cap, leaf ears, a lamb's muzzle. Not judged again.

## Faces (parked by the director's order)
Last blind round: appeal 6 to 7.5, nobody mad; owl a little sad, cat and mouse slightly eerie. Open: smoother eye outlines, real paws, one treatment of fur, faces that differ in lid and brow, a "happy" that is a performance, arms that swing past the body.

---

**Now, getting about** (the owner's words: camera on the back, coyote time and climbing, umbrella gusts). Constants in `src/critters/moves.ts`, all on buttons in developer mode under Moving.
- Camera comes round behind 0.4 s after the last look, critically damped, quicker at a run and gliding; small steering does not swing it. `settings.follow`: firm (default), gentle, off. C or the right stick button recentres at once. A held key keeps the direction it had when pressed, so walking toward the lens stays a straight line while the view turns: hero moved 0 degrees, view 170, in a scripted run.
- Late jump 0.18 s, early press 0.18 s. Short by up to 0.45 m: lifted on. More: paws catch, legs paddle, belly over, a shake (0.36 to 0.5 s), up to 1.9 m above where the feet last stood. Rocks, stumps, logs, hedges, walls, decks and banks can now be stood on. Not in the house.
- Umbrella: hold or press again from about 1.2 m. Shift or RB in a glide is a gust: 2.5 m up, three a flight, shown as three glowing leaves on the back of the umbrella. From 4 m up: 20 m with none, 51 with one, 115 with three.
- Scripted: late jump 0.15 yes, 0.22 no; ledges 0.5, 0.9, 1.3, 1.9 and rails yes, 2.3 no. Film strips looked at. No blind player yet, no real gamepad or touch.
- **explore:** a collider with `noClimb: true` is never climbed or stood on. Please set it on puzzle barriers and valley boundaries; none has it yet, so anything with a `y1` up to 1.9 m can now be got over.
- **ui, audio:** thank you for the setting, hints and sounds; `player.gusts` is filled in, and a wind button shows on touch while gliding (not tried on a device). The list of controls still lacks C or the right stick button: look ahead.
- **Developer mode:** group Looks calls all twelve in a row, as themselves or with nothing on; be any animal; clothes; every act and mood on you or the nearest villager. Every button in both groups pressed without an error.

**Cuteness judged** (two judges at once, before the pear-shaped bodies): averages 6.8 and 7.1 of 10. Hedgehog and red panda 8 from both; frog 5 and 5.5, owl 5.5 and 6, mouse 5.5 and 6.5. Run and flower 8 or more; trot from the side 6 to 6.5. **8 for every one is not reached.** Main complaint: one head and one pair of eyes under twelve coats. Portraits to match: Sable's monocle and Osric's half-moons now hang on a cord, Sable has a pale muzzle, bib and mittens.

**Cuteness pass (docs/refs/cuteness.md), step 1:** changes 1 to 6, 8 and 9 are in for all twelve. The numbers live in `src/critters/cute.ts` (one table for every animal) and `EYE` in species.ts. Eyes are dark with one white highlight, bigger, taller than wide and nearer the middle of the face; faces are short plush with no pointed locks; muzzles, noses and mouths are smaller; ears bigger; cheeks blush; scarves sit lower and thinner. Lids no longer droop for character. Happy now closes the eyes to upward arches for a second or so, every few seconds. 
**Step 2, movement:** nobody goes on all fours any more. Waddle, trot and run are paced in steps a second (2.9, 3.9, 4.9) with both feet off the ground between steps; the run has arms swept back. Standing: a 2 s breath the whole body takes part in, head tilts, a sequence for noticing somebody (eyes, head, ears, brows, smile), and the player glances back at the camera after 4 s. Blinks and sleep are a soft curved line. Every species has its own eye shape. First blind judge on step 1: new preferred in 11 pairs of 11, average 6.8; its fix for each animal is in step 2 and has not been judged again.
**In:** 12 species with shell fur, feathers, quills or skin; faces and moods; clothing; all act() clips; controller, camera, mouse, keyboard, gamepad and touch input; mirror panel; footprints, dust and splashes.
**Judge** (fresh reviewer each round, average of eight areas): 5.0, 5.8, 5.9, 5.6, 5.9. Five rounds, not passed. No frame kept; the mirror portrait came closest.
Round 5: faces 7, eyes 7, fur 6, clothing 6, from behind 6, body shape 5, motion 5, style 5.
Beside the references: CRITTERZ has long uneven strands, eyes seated in shaded sockets and one continuous head and body; ours still reads as a very good soft toy, with one shared body plan under twelve heads. First reactions are adoring for red panda, rabbit, hedgehog, mouse, otter; lukewarm for squirrel, badger, frog, owl. Nobody was called mad after round 2.
Changed after round 5 and not judged: tapered squirrel tail, hedgehog chin, coats dimmed to suit the house.

**Fur locks** (`src/critters/locks.ts`): up to 4,000 instanced locks per furred critter over the shells, paid for by drawing fewer shells. Longest on tail, cheeks and chest; they lag, blow in the wind, clump when wet and lie flat under scarves, straps and packs. Coat colour, wind and lag are shared with the shells.
Blind judge, new against old: new preferred in all four pairs (noon, dusk, night, group), each "clearly"; fur 5.5 to 6 of 10. Its complaint was feathery clumps and long fur everywhere; both were refined afterwards and not judged again. Still open from it: otter and mouse look short-coated beside the foxes, ball heads on bean bodies, flat light between clumps.
Badger's scarf end no longer floats and its ears are clean; scarves and ears looked at on all 12 species at portrait distance.

**Cost** (all passes, front of the house, main + shadow): hero 42k triangles at low, 111k at high (limits 45k, 120k). Villagers with a scarf: at low 10k to 14k (limit 10k); at high 41k to 46k at 4 m, 32k to 34k at 7 m, 26k at 10 m (limit 35k). Within 3 m a villager gets the hero's detail. 14 close critters add about 0.18M at low.
**Blind pair after the shell cut** (old critter code against new, same world): hero no visible difference; the group was clearly worse (broken glasses, thin tails). Glasses are now never simplified, tails keep their locks first, pieces no longer bleed colour into each other. Looks right to me; not judged again.
**Happy face:** open smile, cheeks pushing up across the whole lower eye. **Walk:** weight now goes over the planted foot (it went the wrong way), drops on landing, rises over the step. Neither judged.
**Body trial:** `?bodies=1` shows a long otter (own spine length, thick neck, short legs, small flat head, heavy tail). Off by default, waiting for the owner. Clothes are not fitted to it yet.
Pale hair (tail bands, ruffs, cheeks) is now cream and keeps its shading in full sun and indoors.
Old Mother camera spot: checked at noon, view is clear since flora's change.

**Camera among people:** near other animals or the stall the view eases down and in, and faces the counter; looking down on purpose switches it off. Backed against a wall it still rises (explore's fix), and if the view stays blocked it now drifts round to the nearest side from which the player can be seen.
**Blocked views** (trunks, posts, walls): anything hiding the player for more than 0.4 s makes the view drift round and stay there; steering the camera yourself cancels it; things merely passed change nothing. Both trunk spots reported by the director went from 22% and 0% of the body visible to 67%. 114 views against village walls: 0 inside a wall, head out of frame in 0 (105 before); it also avoids looking through low eaves where it can (they have no collider). Four 10 s walks through Hushwood: the view never turned faster than 18 degrees a second.
Other animals count as well: a deer standing 0.8 m from the lens filled the view, and is now walked round within 2 s, sooner straight after a talk.
**Tools:** trowel, can and pick are 1.6 times larger, swung out to the right, and the camera leans round to that side while they are used. All three show from the follow camera.
**Talking:** `rig.talk(true)` now also moves the hands (four small gestures, chosen by mood) and brows appear with feeling, readable in the conversation shot. The owl has no brows and uses its eyelids. No change needed in talk.ts.
**White specks on fur edges:** lock tips thinner than about 1.5 pixels are cut, distant shells stop a little lower, and edge light keeps the hair's own colour. Far fewer specks at 4 to 6 m; a few remain where a pale strand crosses a dark background.
**Blind pair 3** (critter code before these fixes against after, same world and script, order shuffled): after preferred in all seven pairs. By far: wall behind, watering. Clearly: both conversation moods, forest. Slightly: group, stall ("a matter of taste"). Scores of the better frames: conversation 7 and 7, group 6.5, watering 6.5, stall 6, wall 5, forest 3. "None is near a finished animated film."
Fixed after it, not judged again: green stain beside pale mouths (grass light on fur), quills through hat brims, brows like stickers, half-moon glasses sitting too low.
All 12 species looked at front and three-quarter, noon and 23:00, with hats, scarves and glasses: the four fixes hold. That sheet also showed lenses turning eyes grey in sunlight (owl, frog); lenses are now nearly clear.
**Night:** world owns the light on faces (`uAtmos[7]` in `src/world/atmos.ts`: warm fill and moon edge within 3.2 m of the player). Fur answers to it, and critters adds no light of its own. At 23:00 at `[-10,82]` the hero reads clearly. Animals beyond about 3 m stay dim.
Still open from it: forest view (player tiny behind a log), dotted fur edges on pale cheeks, player seen mostly as head and tail from behind, player's head brighter than the speaker in conversations (framing is in talk.ts).

**Walking camera:** the player stands a little to one side (open side ahead), 19 to 27% of frame height in the 8 views measured (3 fixed, 5 random). Off the path it climbs, comes within 4.9 m and keeps the horizon; it does not climb while the player steers. Blind pair against the old camera: first version lost, second lost narrowly, third preferred at about 90%, 6.5 to 4.5. Walls: 114 views, 1 reported inside, which is a lens passing a metre above a garden fence whose collider has no height. Walks: at most 18 degrees a second.
**Behind the stall:** the awning (no collider) now counts as something in the way, so from `[94,95]` the camera goes round to the open front and looks in over the counter. Checked from four directions; from two of them the counter hides all but the player's head. The list `CLOTH` in camera.ts holds only that awning. On arrival anywhere the camera chooses its side again for the first 0.3 s, while nearby walls load.
**From behind:** the finer, flatter coat lost two blind pairs, so the old locks are back, with a slight tuck and shade at the nape and warmer low sun. The red panda's tail is 12% smaller and carried to one side. The pair before the last tail change went to the old version at about 60% (6.5 to 6); the final tail has not been judged.
**Villagers' faces** (`src/critters/personas.ts`, from the portraits): eye size, lids, brows, pupils, mouth, head, ears, blinking and hat colours for each of the eleven; Isolde has lashes and a garland. Blind pair: preferred, 7 to 6, more of the portrait in all eleven. Softened afterwards (owl, fox, deer, mouse) and not judged again. Not done: muzzles, ear tufts, buck teeth and held props, which go with separate bodies or belong to the shop.
Fixed: hair poked through hats on main from `e345ba5` until this commit.

**Next:** real jewellery on the bones is with the shop stream through `adorn` (below); separate body builds (shoulders, elbows, long otter, slim deer); brow and cheek planes in the skull; frog skin; owl chest.

**Checked:** same speed and distance at 30, 60 and 144 fps; jump, glide, swim; mirror changes and saves species and clothes; house camera from 96 spots (1 inside a wall, 15 tight in corners). 14 critters: see Cost and 0.4 to 0.6 ms of CPU a frame.
**Not checked:** real frame rate (no GPU here), touch, gamepad and pointer lock on a device.

**Needs from others**
- flora: plants between camera and player should clear away completely. Tall flowers and berry bushes hid the player in every judge's random-spot frame.
- world: a swimmer's underwater body turns white, because the shore foam (`touch * 1.3` in `src/world/water.ts`) treats it as shoreline.
- director: the world alone draws 5.7M to 7.5M triangles and about 520 to 600 calls in front of the house.

## For other streams
- `ctx.makeCritter(look)`: call `update` every frame, even when idle. `act()` resolves at its contact moment.
- Clothes: ids are in `WARDROBE` (src/critters/wear.ts): hats felt beret newsboy beanie straw flowers acorn; scarves rust moss cream ink plum mustard; glasses round half square monocle; bags satchel pack basket. `necklace` takes any item id and uses its colour for the stone.
- Jewellery: set `adorn.worn = (root, look) => ...` (src/critters/index.ts). Called after every build of a body; while it is set, `jw_` ids lose the stock pendant and circlets the hat.
- Natural coats per species: `speciesDef(id).coats` from src/critters/index.ts.
- House: `openMirror(ctx)` from src/critters/index.ts opens the mirror.
- `player.act(kind, at)` turns and steps to `at`. `player.sit(at, yaw)`: `at` is the seat surface; moving or jumping stands up.

**Step 3, bodies and light:** arms stand clear of the belly and end in paws with fingers and pads; a wave when somebody first notices you; front teeth on rabbit, squirrel and mouse, as in their portraits; new squirrel tail, frog body, badger tummy, pale muzzle, bib and mittens on the black cat; gold eyes on frog, owl and cat; hops now leave the ground. Fixed a real fault: the fur and eye shaders read the sun from `directionalLights`, which has been empty since the sun became a `SunLight`, so light through the fur had been zero. Blind judges, average of twelve: 6.7, 6.8, 7.2 (lowest 5.5). The goal is 8 on every one, so this is not finished.

## Bug pass: movement and camera

List: `docs/bugs.md`, "Movement and camera". All of it with simulated keys, mouse, gamepad and fingers; no real player, device or graphics card.

- `tools/wander.mjs` plays at random at 20, 30 and 60 frames from every place: the valley twice over, the four parts of the wide country once, the house six times.
- `tools/pockets.mjs`: every spot of the house (1,181) and 6,400 round the village: nobody is held. The rest of the valley is not swept.
- `tools/getup.mjs`: all 48 seats offered in the valley and the house can be left with the keys.
- `tools/hands.mjs`: keys, mouse, gamepad, fingers; nothing stays pressed after the hand has gone.
- `tools/treelens.mjs`: pictures of walking away from a tree of each kind; trunks dissolve before the lens (a small addition in `src/world/flora/material.ts`).
- Open: whipping the view round in a doorway cuts by up to 2.7 m; being eased off furniture; gaps under the belly when seated, seen from the front.
- `tools/tracks.mjs`: footprints in snow and sand under the hero's and a neighbour's steps and under a landing. Foxes, cloud sheep and the moss-back press too, but that is not tested.
- Not tried: the inside of each shop, gliding in and out of buildings, the wagon and boat views, small screens.

## Downland sheep
- `createSheep(ctx, { breed: 'down', ... })`, shapes, faces and habits in `src/critters/creatures/downs.ts`, in the order of the almanac's table. `flock.ring(x, z)` is the bell, `flock.brolly = true` an umbrella held open at them.
- `tools/downs.mjs`, on the downs themselves: the seven habits, the bell, all seven driven into the fold by its opening, never in a wall.
- Bell and umbrella: `src/critters/creatures/crook.ts`, made by the flock itself for `breed: 'down'`. F opens and closes the umbrella, R rings. They turn only from an umbrella that points at them. Sounds: 'handbell' and 'bleat'.
- When the keys show (after a blind player never learned what they are for): the nearest sheep in view within 25 m lifts its head and looks for about 6 s, then lets go for 8 to 12 s; the keys come with the look, or while the umbrella is open. "Umbrella: they turn away", "Ring: they follow"; after three uses of each one word. The first sheep ever to walk over to the bell and stand clear of the hero nods once. Uses and nod are saved ('herding'). `tools/lookkeys.mjs`.
- After the bell they follow the way the player came, through a gate and round a wall. With a wall behind them they go along it. At the opening of the fold they go in.
- `tools/homeward.mjs`: the whole way from the hare through the gate to the fold, 205 m, by simulated actions. All seven home in 412 s of playing: five by the bell, In a Minute by the umbrella (230 s), Yes carried.
- Dev panel: 'Downland sheep, by the lighthouse'.
- Three levels by distance from the camera (`sort` in `sheep.ts`): about 16,700, 6,100 and 2,500 triangles a sheep, changing at about 6 and 16 m; low quality starts at the second. The shop's flock seen from (106,412): 48,000 triangles in 11 calls with one shadow pass (was 250,000 in 26).
- Event 'down-bell' with `all`: for 14 s every head comes up and turns to the bells on Kite Down, and Thank You walks over to look, no further than the wall if it is in the fold.
- Unexplained: in two of some ten runs the finest level had more triangles than it should (body 8,108 instead of 5,008). 423 builds in the browser and 1,859 of a similar shape in Node were all alike, and the sheep looked right.
- The shop's flock is of this breed now. Open: nobody has listened to the sounds in place; the buttons on a touch screen have not been looked at; no fresh judge has seen them.

## Hares, on the turf round the chalk hare
- `src/critters/creatures/harebody.ts` (shape, coat, pose), `hares.ts` (mind). Already, Nearly and Quite Soon. Built after a leveret, not a grown hare: grown ones have a gaunt face and a pale ring round a yellow eye, which reads as a glare.
- At 15 m one sits up and looks. At 6.5 m it dashes 18 to 29 m on at up to 12 m/s, sits, looks back and waits up to 50 s, five times. Then once round you, a leap with a twist, and it lies down 1.4 m away; E strokes it. Leave and it goes back to its supper, from any point. Event `hare-met`.
- They come into being when somebody first gets within 136 m with the wide country open. Developer menu: "Hares, on the downs".
- `node tools/hares.mjs` plays a whole race with the walking keys: settled after 26 s of play, never inside a collider, about 40,000 triangles in 17 meshes for all three near by, 0.04 to 0.16 ms a frame. `node tools/hares.look.mjs <folder>`: poses close to.
- Not checked: a fresh judge, a small screen, how it goes together with the turf plough of the chalk hare.

## The view: always free to look, and explore's five places
- **Fault found and mended.** A framed picture (`cam.focus`) that leaves the player the controls let go only when they *walked*; until then the mouse did nothing. A real turn of the view (about 17 degrees) now lets go of it, a nudge does not, and it does not come back by itself; no new one begins for 1.5 s after. Scenes that lock the controls keep their picture. `node tools/lookfree.mjs`. Whether this is what explore's blind player met between the wreck and the pans is likely, not proved: that place shows such a picture for a few seconds, not for thirty.
- Hero more than half hidden, walking / steering, `tools/narrow.mjs`, one seed, 14 walks each: gully (113, 517) 1% / 0%, foot of the cliff (119, 562) 0% / 0%, wreck (378, 632) 0% / 0%, field west of the lighthouse (145, 552) 0% / 0%. Before, the chalk wall hid the hero at the first two: it was not in the see-through rule. One line in `src/world/wide/chalk.ts`. The fence was not found by name.
- Still true: beside a wall the front of the picture is often more than 40% filled: wreck about a third of the views, gully and cliff 10 to 19%, Drowned Stair 26 to 34%.
- Leaps of the lens at the Drowned Stair: the big ones are explore's arrival picture being let go as one sets off, a cut and meant. A smaller one (15 m/s, where the lens began nearer than 1.1 m) was a fault of the camera and is gone.
- The tool now asks the ground for its height and leaves out water and shadow shapes: the ground's mesh holds every level of detail at once, and rays hit the coarse ones nobody sees.
- `indoor.mjs`, `comfort-all.mjs`, `gardenview.mjs` pass. No blind player has tried any of it yet.

## Skylarks, in the long grass above the cliffs
- `src/critters/creatures/larkbody.ts` (shape, feathers, pose), `larks.ts` (mind). Five, round (235, 464). Streaked back, streaks that stop halfway down a pale breast, a crest that goes up when it is interested, white edges to the tail. No line over the eye: that is what makes real ones look cross.
- They walk and peck. Within 3.4 m of somebody walking or 6.5 m of somebody running one bursts out, goes round and up to 17 to 26 m singing, hangs there 16 to 32 s, comes down with its wings held up, at least 11 m from the player where there is room. One is up about 84% of the day. Stand still and they come to within 1.6 m. At night they sleep as balls in the grass and stay.
- `node tools/larks.mjs` plays all of that: never in a collider or under the ground, 28,000 triangles in 11 meshes on low (68,000 on high), under 0.1 ms a frame. `node tools/larks.look.mjs <folder>`: close to, and at each level of detail. Developer menu: "Skylarks, above the cliffs".
- Song: `ctx.audio.play('lark')`, about every 2 s while one is up. Nobody has listened to it in place. In tall grass they are hard to see on the ground, even near. No fresh judge has seen them.

## Running past a small thing
- What was shown last stays usable a little beyond its own reach (0.9 m more, at most 2.3 m), whichever way one faces; anything that is itself in reach wins. `late` in `src/core/interact.ts`. Letting go of the keys beside a small thing stops the hero in about half the distance (`player.ts`); nothing slows down while the keys are held.
- `node tools/overrun.mjs 20` runs at 20 small things of the valley, lets go some time after the prompt came and looks what E would do. Running, after 0.2 s: 11 of 20 before, 15 now; 0.3 s: 2 before, 13 now; 0.4 s: 2 before and 2 now (some 3.6 m past by then); walking, 0.4 s: 15 and 15. Most of the rest offer a neighbour that is nearer. E turns the hero to the thing. `facing.mjs` passes.

## The cave mouth in the Saltings
- A blind player had a whole picture of rock there. Not reproduced: 0% hidden and nothing filling the front in 24 walks at the mouth and inside, but also in the state before the see-through rule (10 walks), and in two walks in by night, picture by picture. So nothing says which change, if any, mended it.

## Paws that close round a handle
- `src/critters/grip.ts`: the shader bends the toes round towards the pads, the rig lays the paw across the handle. Hooves and wings stay as they were.
- For other streams: `Carry.bars` beside `Carry.hands` (which way the handle runs, in the world), or `player.rig.bars` beside `rig.arms` (in the body's space). `hands`/`arms` are then the middle of the handle. Leave `bars` out for an open paw. `rig.palm(0 | 1, out)` gives the middle of what a closed paw holds, in the world.
- Used by hammer, pick, trowel, the umbrella, and the umbrella and bell among sheep.
- The umbrella is now held at one side, the other arm out for balance: before, both paws were inside the forehead. A raised hammer leans outwards: before, it was inside the head.
- `node tools/paws.look.mjs <folder> [species] [hammer,glide,...]` makes the pictures. Looked at on the red panda, the frog and (umbrella only) the bunny; not judged by anybody fresh. The trowel in the ground is hidden by grass in the pictures.

## The lighthouse, after a blind player (handling 5, beauty 8)
- Room: `node tools/narrow.mjs lighthouse` measures it. The lens keeps 1 m from the round wall, inside of the stair, and starts looking down from above; the rush inwards when walking towards the wall is gone (most 5.9 m/s before, 4.9 now). Front over 40% filled while walking: 15% before, 11% now; after settling 17% and 4% (one seed; a second seed after gives 8% and 4%). The steps themselves still do not open in front of the hero: with the house stream.
- Gallery: `node tools/lantern.mjs`. The lens was inside the lamp in 15.7% of the views while walking round, now 0; it now goes round the glass, no faster at its most than before (8.4 m/s), a little faster on the whole (95% under 3.8 m/s, before 2.9).
- Told others: stair prompt, steps and stove flames (house); the opening in the railing at the head of the outside stair (wide country); the view while talking with Pell (villagers).
- Still open from that report: the foot of the cliff fills the picture with rock; at the head of the gully the view looks down and looking up does little; the outside stair, where the hero's head hides the steps; nobody comes when one stands in the meadow at golden hour.

## From ui's thirty-minute player and house's blind player
- **After a talk or a scene** the view cuts once, to straight behind the hero, and stays still: 0 degrees and 0 m in the three seconds after, before 16 to 24 degrees, 1 m, ending some 60 degrees to the side. `node tools/aftertalk.mjs` (three villagers). Scenes that set the view themselves with `snap()` keep theirs. Only with the steady camera.
- **A wall close behind, indoors:** the lens may always stand within 1.6 m of the hero, wall or no wall; the piece of wall and furniture between it and the hero's back opens like an archway, and the rooms stay as they are (`around`, `through` in `src/critters/indoor.ts`; `archway` in `src/house/index.ts`; `uBack` in `src/house/mats.ts`). `node tools/walls.mjs <home>` walks backwards on to every wall of every square room: in all four homes the view looks down 23 degrees at most, tips by itself at 17 degrees a second at most in 95% of the places (135 before), the hero is whole and never nearer than 1.7 m, and nothing stands in between. A banister, and a chair that covers one of three lines to the hero, open now too (`hidden` in `src/house/aside.ts`). `node tools/narrow.mjs home:bramble,-1.8,-1,3.2` walks about in a home. `tools/indoor.mjs` allows the lens in a wall that is open, and nowhere else.
- **Carried planks:** under the right arm, a slim board with its red rag for each, moving with the body: `player.underArm` in `src/core/types.ts` serves anything long.
- **Narrow ways that forgive:** `src/critters/ways.ts` is a list; footbridge (both ends) and the root ramp of the Old Mother are in it. `node tools/mouths.mjs <0..2>`: straight on, one gets in from 1.2 m beside the middle of the footbridge (0.8 before) and 1.6 m of the ramp (0.4 to one side, 0.8 to the other before). No wall; whoever steers away is left alone. Others can add a way.
- **Grotto:** the bare mountain rock hid the hero; it and the cliffs of the valley now open like everything built (one line each in `src/world/rock/massif.ts` and `cliff.ts`). Lamp post and signpost in the village: nothing hides the hero there in 19 walks round the square; what my script counts as hidden (5%) shows the hero in the pictures.
- **Pots, ivy and driftwood** open between the lens and the hero too (`mw-leaf` in `src/explore/material.ts`, `src/world/wide/drift.ts`); awning, stall, lamp posts and fences did already. Round the stall and round the house (28 walks): the hero is over half hidden in 1% of the views at most, and never for good. `node tools/opens.mjs` lists drawn things that do not open.
- **The character maker** opens the moment the title lets go of the keys; tried with P pressed all the while.
- **A rock or a wall close behind, outdoors** (steady camera): the lens keeps 1.9 m, standing in the rock if need be, and the opening round the hero grows to about three times its width. `node tools/steep.mjs`: foot of the cliff and foot of the lighthouse now look down 19 to 22 degrees in 95% of the views (65 to 72 before). Head of the gully, where the ground itself rises behind: 49 (74 before); the lens may not go into the ground, so this one is only better, not solved.
- **Nothing gross** (the owner's rule): every small creature looked at close to, `node tools/small.look.mjs <folder> [name ...]`. Rebuilt: lantern crabs and the steward (round, two mittens, four stumps, eyes on the brow; eight legs before), snails (a round shell, a round face, no feelers), jellies (sleeping paper lanterns with a tassel, no threads), lantern moths and garden moths (a ball of fluff with a face, no feelers), bees and butterflies (rounder, no feelers). Shapes for other streams' creatures are in `src/critters/creatures/small.ts`; called from explore's wild.ts, places/small.ts, places/crabcave.ts and crab.ts, play's moths.ts; gather's dusk.ts has its own. Not touched: dragonflies, the pale moths round lamps (wings only), fishing's shrimps.
- **Skis, board, skates, chairlift** (`src/critters/snow.ts`, `Carry.sport` in core/types.ts): whoever carries the player gives `sport: { kind, lean, pace, plough, air, grab, tumble, stride, glide, spin, wobble, gear, paint }`, changing the numbers in place each frame; the pose, boots, skis, poles, board and skates come with it. `don` 0..1 puts the things on, backwards takes them off (2.4 s). `at` gives the snow under the feet (on the lift: the seat), `tilt` the slope (leaning back is positive). A neighbour does the same with `rig.hold = { sport }`. Worn: `glasses: 'goggles'`, `mittens: 'red' | 'blue' | 'green' | 'cream' | 'plum'`, `hat: 'beanie'`; the scarf's ends fly with `pace`. Check: `node tools/snow.mjs`. Pictures: `node tools/snow.look.mjs <folder> [pose ...]`, docs/media/snow-poses.jpg. To do: seen on real snow and in motion; the neighbours who ski; a judge.
- **Neighbours in the way** thin out between the lens and the hero, and close to the lens (`inTheWay`, `thinned` in veil.ts; `tools/behind.mjs`). **Raised arms** keep their length and stay out of the face (`tools/gestures.look.mjs`).
- **Small creatures, second pass**: felt, painted glaze and gauze are surfaces of explore's material now (`b.use('felt' | 'glaze' | 'gauze', ...)`); dragonflies are round with a face; freckles on the crabs. docs/media/small-creatures-2.jpg. The fishes, the lamp moths and butterflies are still the old ones.
- **Ski glasses** (`src/critters/shades.ts`, `glasses: 'goggles'`): one wraparound lens one sees the eyes through; down on skis and board, up on the brow otherwise and on the lift. Whoever skis with bare eyes is lent a pair.
- **Neighbours at Snow Cross** (`creatures/snowfolk.ts`, `tools/snowfolk.mjs`): a badger, a mouse and a cat on the runs and the chairlift, a deer and a hedgehog on the tarn; 7:30 to 20:00, near the player only. They have no names or words yet: that is the villagers' to write. docs/media/snowfolk.jpg.
- **Sitting** (`src/critters/perch.ts`, `tools/perch.look.mjs`): the cushion and the back of each seat are measured from its model, and the hero and guests sit on top of the one and clear of the other. `player.sit(at)` now takes the true top of the seat.
- **Sleeping** (`Carry.lie`, `Carry.asleep`; `toBed` in `src/house/use.ts`; `tools/bed.mjs`): up onto the bed, back onto the pillow, under the blanket, eyes shut, slow breath; bag, hat and glasses come off; the same way out in the morning. docs/media/bed.jpg.
