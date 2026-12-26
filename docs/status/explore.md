# Explore

## Done
- All 16 places, 32 small finds, night trail, wayside pieces, wildlife, map on M, puzzles.
- Finding your way without the map: belfry (-54,-93), treetop boat (-121,44), tethered balloon you can ride (6,-174), Silver Thread waterfall on the west rim, a 15 m mushroom at the Hollow, 71 waymarks along the paths. Look-outs at the top of the first three fill in the map.
- Old Faithful (-20,195), a 23 m sunflower whose face follows the sun, covers the southern wood.
- The house outside follows the house inside (`style` in `src/house/styles.ts`): Bramble House, The Fernery, Stillwater, Hollow Oak, one footprint and porch, with the place name to match. `Place.drop()` takes a place out again, colliders and all.
- Shop: `HOMES` in `src/shop/places.ts` already works out the village doors from my layout and agrees with it, so there is no `DOORS` export.
- Corner map: closer in, and painted in about half the time after loading.
- Camera (`src/critters/camera.ts`, my small edit): with a wall at your back it rises and looks over your head. Before, 68 of 288 views taken against village walls ended inside the wall; now none. There is no `cameraBlockers`; the camera reads the ordinary colliders and lets trunks under 0.7 m through.
- After the playthrough: the aqueduct sluices are tall red gates that visibly rise and fall, with water leaping out or not; grotto crystals answer from 1.9 m, light and ring, keep what is right lit, forgive a double tap, say when a note is wrong, and the great crystal plays the phrase on request; the standing stones keep right notes lit too. Five pinned notes by A.F. with broken rock and chips (or driftwood and pebbles) show where amethyst, aquamarine, amber, moonstone, driftwood and river stones are found.
- Lamplight Hollow, any evening after 18:00: three frogs beat twice and leave room for two. Drum on a giant stem in the room (generous window) and each answered bar brings more frogs and fireflies in; four bars sets the whole hollow going, caps lighting in turn, and gives the Frog Drum keepsake. No fail message; readable without sound. By day a drum gets one line hinting at evening. `glows(n)` in `fx.ts` is a batch of moving glows; ordinary `lamp()` halos cannot pulse.
- Bark in `material.ts` has two plate sizes and slanted, broken joints, so no trunk of ours reads as planks. Library thatch has a rolled verge with cut straw ends (thatch with u over 100). Stair tower collider is 1.7 m, so the camera stays outside the stairs; the stair was walked down and up. Chess: black's bishop, castling, note and biscuit appear on the board the morning after each move.
- Fox's clearing in Hushwood: the two boulders by the path have ledges, a split and moss only on top; my fern cards there are gone, replaced by flora's own ferns, litter and moss (a small block at the end of `plantBags` in `src/world/flora/understorey.ts`).
- Balloon rebuilt, not judged since: gores belly and pucker between tapes, cloth (`silk` in `material.ts`) lets the sun through and glows from the burner at night, wicker is woven over and under, ropes hang slack, bare ground planted.
- Library has combed thatch, ricks are solid, stump and Old Mother roots are gnarled, bark has plates, slopes by Silver Thread are planted, lamp post moved off the notice board.
- Levels of detail for every place and animal (`src/explore/lod.ts`, made in a worker): one draw call per mesh still, separate cheap versions for the far view, the lake mirror and both shadow cascades. New places get it from `finish()`. `tools/cost.mjs` now waits for the worker.
- Kite strings are warm twine that sags and fades out by 85 m. The near-black stump by the house is rebuilt.
- `node tools/legible.mjs` measures it (`--before` leaves the new landmarks out). Reasons and rules: `docs/refs/explore.md`.

| | before | now |
|---|---|---|
| land that sees a skyline landmark | 84.5% | 94.6% |
| land that sees two or more | 68.2% | 88.4% |
| longest path stretch with none | 10 s | 3 s |
| dry land you can walk to by slope (ignores colliders) | 100% | 100% |


- Puzzle rework after the second playthrough. Each was then played by a fresh reader with only pictures and prompts.
  - Stones: marks face inward and pulse by day; strokes are the count; six waning moons on a slab give the order (most strokes first). Solved: they stay lit and the fallen stone uncovers moonstone that regrows every 3 days.
  - Grotto: the five singers stand in no order, each on a pale dish; listening turns the view to them. Solved: the chamber keeps a slow wave of light.
  - Aqueduct: moss and a worn channel show which gates ran. Solved: the view turns to the fountain, straw becomes a garden, lilies to lift every 2 days.
  - Chess: a table by the lane into the village (62,98). A real mate in three, three moves offered a day, the hint is in S.'s note; a poor move is handed back next morning. Solved: tea is left out every day. Seat for a villager: `chessStool`.
  - Frogs: once solved, the hollow starts by itself each evening when you come near.
- Overlook faces the lake, wall open in the middle, bench and telescope at the rim; the telescope pans and names what you hold it on. Sight lines are in `SIGHT` in flora's `place.ts` (also keeps trees out of the hot pools and round the tall sunflower).
- Tall sunflower: steps and small sunflowers lead in from the south path; it and Silver Thread have title cards.
- For the story: jackdaw and nest by the path to the bridge (23,82.6); `ninthLantern(on)` and `NINTH` in `places/water.ts`.
- After the round 6 art judge: moss on worked stone is ragged tufts with worn stone between (`mossAt` in `material.ts`, everywhere at once) plus raised cushions in the bridge copings (`A.cushion`); the round house has a thick eave on rafter feet, uneven rain-stained limewash, a flowering climber and things by the door (its wall used to poke through the door); all waymarks are oak posts with nailed boards and a small lantern.
- Standing flowers in our places are flora's modelled ones (`flower()` in `kit.ts` calls `plantGuest` by colour), not painted cards; the card picture itself is deleted (`L.flower` is only a marker). Lavender Steps has no cards of ours left; flora plants the rows.
- `oakwood.ts`: the great tree and the boat tree wear the forest's own bark, moss and shader. Shapes, trails and colliders of the great tree are unchanged.
- Silver Thread's water is world's (`src/world/thread.ts`); ours are the stones, plants, spray and the find. `hits` in `thread()` must match its landings.
- Blind scores, latest: aqueduct 8, chess 7.5, stones 7, grotto 7 (both retested after their rework). Since then: the three notes the great crystal gives stay lit, so finishing with two works as well as all five; stones strike from 2.5 m; no glow through their backs.
- For the story: `onPhrase(f)` in `places/stone.ts` (green chip falls from the great crystal, then f(at), every time the phrase is finished); `eveningLights(on)` and `DANCE` (95.5, 103.5, clear 4.5 m) in `places/village.ts`.
- A.F.'s pinned notes: each now has at least two seams of its gem within 25 m (`seams.ts`, added last). All seams checked against colliders, water, finds and prompts.
- Village on low is 220k triangles from [92,110,0] (was 309k): coarser levels start at 0, 6 and 24 m on low, for all places.
- Silver Thread: the fern row is open in the middle, ivy hangs down the lower gorge walls (sampled from world's cliff shells). All leaf cards of ours clear the lens and the player as flora's trees do (`crownGap`).
- The grotto's singers are solid now, so gem seams no longer grow in front of them; seam places moved with that.
- Boat tree uses flora's own `trunk()`, roots and oak bark.

## Judge scores (did not pass; all five rounds used)
| round | silhouette | material | density | light | grounding | style | overall |
|---|---|---|---|---|---|---|---|
| 1 | 6 | 4.5 | 4.5 | 5 | 4 | 5.5 | 5 |
| 2 | 6.5 | 5 | 5 | 5.5 | 5.5 | 6 | 5.5 |
| 3 | 6.5 | 5 | 6 | 6 | 5.5 | 6.5 | 6 |
| 4 | 7 | 5 | 5.5 | 5.5 | 5 | 6.5 | 6 |
| 5 | 7 | 5 | 6 | 6 | 5 | 6 | 6 |

The landmarks came after round 5 and were judged once, by a new reviewer: **5.5 overall, not a pass**.

| | silhouette | material | density | light | grounding | style | all |
|---|---|---|---|---|---|---|---|
| belfry, far | 6 | 5 | 6 | 5 | 5 | 6 | 5.5 |
| belfry, top | 5 | 5 | 7 | 6 | 3 | 5 | 5 |
| treetop boat | 7 | 5 | 7 | 6 | 5 | 6 | 6 |
| balloon | 6 | 4 | 6 | 5 | 6 | 5 | 5 |
| Silver Thread | 3 | 2 | 3 | 4 | 2 | 3 | 3 |
| giant mushroom | 8 | 6 | 8 | 8 | 7 | 8 | 7.5 |
| waymark in the bluebells | 5 | 5 | 8 | 7 | 6 | 6 | 6 |
| belfry, base | 6 | 6 | 7 | 5 | 6 | 6 | 6 |

Second look at the waterfall, belfry and balloon after rework, by another new reviewer: **still not a pass**. Silver Thread 4 and 4, belfry top 5.5, belfry from afar 6, belfry base 6.5, balloon 6. Changed after that and not judged again: the fall is uneven in width with no stones or seams in it, foam below each drop, cool mist; belfry pillars reach the ring in smaller broken courses, bronze bell, every lantern on a bracket. The sunflower, the three new house exteriors and the library thatch have not been judged.

Third look, new reviewer, after the gorge and the new balloon: **not a pass**. Silver Thread 5 far, 5 near, 3.5 at the pool; belfry top 6, from afar 6; balloon 6.5, close against the sun 4. Fixed after that and not judged again: the fall breaks up and lands in foam, the pool has depth colour instead of a caustic net, no moire on the balloon cloth, belfry roof in separate lifted shingles, no blocky patches in my stone, stray stone off the cliff.
For world: the gorge walls read as crackled leather with see-through overlapping patches (top item on the reviewer's list); they want big planes and ledges, dark and wet by the water. For flora: ball-shaped canopies again.

## Next
- Ground near (-80,160), (-200,40) and the wood round (-40,-40) still has small patches with no landmark in sight.
- Silver Thread reseated in world's gorge: three free falls, two ledges, a level basin at `GORGE.water`, foam where it lands, planting only on flat ground. The bench with two sets of initials now faces it across the pool; `small.ts` keeps its finds out of the basin.
- Triangles, explore only: low is inside 200k at the six spots measured (worst village 175k, Hushwood 166k); high inside 700k (worst village 393k).

## Needs from others
- Flora: I added `SIGHT` to `place.ts`. It drops trees on ten sightlines after the forest has grown; no other tree moves. Tall grass still hides low things beside paths; a falling leaf near the lens reads as a yellow disc.
- Flora: of the props you listed, only the stump at (16,60) was mine. At (-122,36) I found only an elder trunk and its mossy base; the ribbed pale lavender spikes and the root plate in the poppies match nothing I place.
- World: sun shadow edges are dotted or sawtooth (`sun.ts`); path chips are evenly spaced.
- Everybody: high quality views run 200 to 670 draw calls and 2 to 9.3 M triangles in total.
- Flora: the reviewer saw smooth inner shells and smeared streaks in tree canopies (right of the belfry base, the conifers behind the balloon).
- Flora: both reviewers marked down smooth dome canopies with leaf cards only on top. World: the heart-shaped cloud reads as mascot-game to the second reviewer.

## Third playthrough and night (25 December)
**Done.** Sluices and the aqueduct leak pour real water (`src/explore/cascade.ts`, world's falls shader at small scale; reuse it for any small fall). Drums show their note (a ring over the cap, spores that jump as high as the pitch), and four buttons by the frogs count the bar: gold is theirs, blue is yours. Chess says why a move was put back and when the answer comes. The fountain's note names the moss; the middle gate says its water has nowhere to go. Pier bulbs hang 1.5 m higher, round the edge only. Lamps about every 15 m along the main paths where nothing else was lit, with pots or small glowing caps at the foot, and moths round the five nearest lamps (`src/explore/places/lights.ts`).
**Village on low.** 219k and 214k in two views, 252k in the busiest (looking back over the square from 97,104). A coarser middle level reached 230k but tore the stepped gable, so it stayed. Whole view 0.78M of 1M.
**Night plan, in order** (after `docs/refs/night.md`):
1. Lake: small lanterns afloat off the pier and along the far bank, 8 or more in view, with their reflections.
2. Moon-flowers that open at 20:00 beside the path lamps and at the grotto, the stones and the great tree; small, pale at the core.
3. Sleepers: a hedgehog under the mushrooms, ducks with heads tucked in on the lake, an owl awake on the bell tower, a cat on an inn windowsill. Walk softly or they lift their heads.
4. Village windows that go out one by one from 22:30, never all.
5. A stargazing blanket on the best hill, facing the shooting stars.

## The wide country (26 December)

![The Saltings on the bench](../media/saltings.jpg)

**The Makers' hand**: `docs/refs/makers.md`, `src/explore/makers.ts`. Six signs with a gap that points to their land (`signPath` for paper, `carve` and `carveFlat` for stone), pale blocks in rounds, bronze that is green until touched, one line of blue glass.

**The six stones in the valley** (`places/signs.ts`, on main): aqueduct, Old Mother, Listening Stones, kites, sundial, grotto. Ornament at first. Learn a sign out in the country and its stone at home lights up and can be read.

**The Saltings, on a bench page** (`?xp=saltings`, stand-in ground, not in the normal game):
- Lighthouse with a stair outside, a gallery, a turning lens whose beams sweep at night, a keeper's cottage.
- The drowned stair: a stone moon lifts a basin of water, pins hold six floating pillars. Gives the sign of Water. Played by `tools/tidestair.mjs` (27 checks).
- The Tide Mirror: four panes, a buried wheel, a jewel from the player's bench, three turns. Then the sea moves, and the wheel calls it. Played by `tools/tidemirror.mjs`.
- `tide(ctx)` in `places/saltings.ts` gives the height of the sea; nothing else in the game moves the water yet.

**Waiting for**
- World: the Saltings ground (chalk headland about 24 m, a tide flat between -1.2 and +.3, an open shore 16 m round for the mirror), and a sea surface that follows `tide(ctx)`.
- Shop and gather: pearl, sea glass and carnelian. Until they are gems at the bench, moonstone and aquamarine fit the mirror.
- Photographs: every picture archive refused on 26 December, so the look is from knowledge. Still to be checked against real pictures.

**Not judged yet**: the 8 of 10 screenshots, and whether somebody new solves the stair without the plain-words hint. Both need the real ground.

**The bench**: `src/explore/bench.ts` hides the valley and lays a stand-in ground, so that a land's things can be built before its land exists.
