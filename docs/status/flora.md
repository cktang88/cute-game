# Flora
**In:** eight grown tree kinds x 3 variants (space colonisation, pipe-model limbs), placed by a small forest-succession simulation with kept view corridors; four-ring instanced grass; ferns, bushes, brambles, saplings, logs, stumps, mushrooms, litter; twelve or so flowers in drifts; lavender rows, bluebell carpets, reeds, lilies, shingle; rocks; petals, pollen, leaves, fireflies.

## Bug pass
- Plants drew into the far shadow map even on frames that keep it, and small ones that should never be in it. Now `sun.ts` decides. Stool by the lake, high, two frames in a row: 523 and 456 calls before, 510 and 432 after; river bank 506 and 440, now 494 and 417. The footbridge (663 to 690 calls) did not measurably change. The goal is 350, so the river is still over; plants are about 130 to 170 of the calls.
- The downs round the lighthouse (`downs.ts`): hawthorns leaning from the sea wind, two sizes of gorse, scabious, poppies and long grass, thickest at the foot of the field walls (`WALLS` in wide/plan.ts) and along the roads. Nothing over a metre within 25 m of the lighthouse. Shore pine and tamarisk stay off the hills. Not judged yet. Flowers come in drifts of one colour, 15 to 30 m, with grazed turf between; gorse in thickets of 4 to 10 m that follow the slope. Bushes and trees keep about 5 m off all four sledge runs (`RUNS` in lands.ts, copied from play/sledge.ts) and 2 m off the shelf at Saltings Cross. Lands' share in six views: 294–503k high, up to 432k medium and 130k low (medium and low measured before the lightest far gorse went in).
- `tools/pops.mjs`: how much of the picture changes shape when the eye is told it is a metre further on, with the camera held still. High, meadow 5.2 %, downs 6.5 %, marsh 3.5 %, the rest under 3 %; about half of that is blades of grass turning to the viewer. Plants now shrink only right at the lens or between it and the player (it began up to 2.7 m off before), and each swaps its level at its own distance.
- Cliff ledges (`ledge.ts`, sown at the end of `understorey.ts`): grass that spills over the rim, two ivies that hang down the face, ferns and flowers. The way out over the drop is worked out from the stone kit's blocks, so new cliffs made with `raise()` before the plants are sown get them by themselves. Veil Falls, high: about 20,000 triangles and 2 to 3 calls more. Not judged yet.
- `index.ts` takes out, over the first seconds, small plants that came up through floors, stairs, decks and walls: about 230 on high, 2 left. `node tools/growthrough.mjs --list` checks it. Still listed: 23 trees and about 20 stones touching something solid, and plants other streams placed by hand, mostly in tubs.

## Outer lands (behind `?wide`)
`lands.ts` sows 32 m tiles round the player (small plants to 100 m, trees and shrubs to 230 m) and drops them when far; `strand.worker.ts` grows the plants off the main thread, only when the land is near. Distant trees are pictures in one draw. Rules per plant read `soilAt()` and the land's weight. The valley's blade grass now reaches outside too, coloured and shortened by World's maps. `clearGround()` works out there as well.

**Saltings: planted, judged in place three times, not passed.** Each time a fresh hostile judge; no frame was kept.

| Plant, marks of 10 | round 1 | 2 | 3 (walking distance) |
|---|---|---|---|
| marram | 6 | 5 | 6 |
| sea lavender | 3 | 4 | near 7, mid 4 |
| thrift | 4 | 3 | 5 (3 close) |
| shore pine | 3 | 3 | near 6, far 3 |
| dune rose | 3 | 3 | 4 |
| tamarisk | 3 | 2 | 3 |
| fescue | | 2 | 3 |

Scenes in round 3: 4 to 7. Small changes made after round 3 (tamarisk, rose, thrift, lavender, fescue) have not been judged. Still wanted: near and middle levels that match, a feathery tamarisk, leaflets on the rose.

**Marsh replanted (`marsh.ts`, rules `fen`, `violet`, `stand`, `reds` in `lands.ts`):** fields of sea lavender 20 to 30 m across, red glasswort along the creeks, sea purslane as a silver rim, cordgrass to ear height, thrift on the meadow. First blind judge: 4.5 overall (planting 4 to 7, near plants 3 to 5). After it, cordgrass heads, purslane, glasswort colours, tamarisk and pine were rebuilt. Sea lavender has one more level (3.8 to 9.5 m) grown from the same twigs; its share of the shape change on the creek fell from 2.2 to 1.55 %, thrift from 1.1 to 0.8 %, scabious stayed at 0.56 %. A leaf picture must cover less than half of its area, or its small copies close up into a broad leaf (the pine did).
Second blind judge: about 5.5 (glasswort 7, sea lavender, thrift and rose 6, tamarisk, purslane and marram 5, pine and turf 4, distant shrubs 3, distant poppies 2). After it: turf in patches with tussocks (`grass.ts`, `tuss`), seed grass, sorrel and dock in the meadow, and gorse grown anew from one sheet of spiny shoots (`sprayGorse`) used at every distance. That last round has not been judged.
My plants in six marsh views: high 0.20 to 0.78M, medium 0.14 to 0.41M, low 0.04 to 0.13M; the gorse thicket at (300, 392) 0.56M on medium.

| Saltings, six morning spots | whole frame | outer plants with shadows |
|---|---|---|
| high | 0.92 to 1.34M | 0.08 to 0.24M |
| medium | 0.55 to 1.03M | 0.07 to 0.18M |
| low | 0.18 to 0.67M | 0.02 to 0.06M |

**Tower cedars (`giants.ts`, `node tools/onetree.mjs 0|1|2` shows one alone), seven blind judges, not passed (needs 7).** The last four gave averages of about 5.7, 6.0, 6.3 and 6.2 as it was rebuilt. Last marks: foot and bark 7, from below 7, species 6.5, silhouette, foliage, boughs, light and far version 6, in the forest 5.5. After that, not judged: irregular twigs, the storm-broken tree redrawn, wider range of heights. Still asked for: crown in a few big unequal masses, a dark core with burning rims against the sun, some bronze dead foliage, moss with thickness. Placement: smaller roots, no giant at a drop, on a rim or within about 8 m of a road, a free line of sight to the Stone Face from the bend, ferns and maples by district (`elderAt`), ferns and sorrel for the gorge's banks. The bank ferns are mostly hidden, because the drawn ground there lies above `soilAt`.

**Elderwood: planted, judged twice, not passed.** `giants.ts` grows the tower cedars limb by limb, `elder.ts` the rest: mossy maple, tree fern, sword fern, sorrel, grape on dead snags, windfalls, litter, truffle ground. The forest was already sown when the first tower was judged, so the tree was not proved alone first.

| Marks of 10 | round 1 | round 2, after a rebuild |
|---|---|---|
| tower with spire: silhouette, foot, crown, size, style | 5 7 4 5 5 | 5 6 4 5 5 |
| broken tower: the same | 6 7 4 6 5 | 6 7 5 6 5 |
| six scenes, all marks | 3 to 7 | 4 to 7 |
| grape | 2 | 3 |
| tree fern, sword fern, sorrel | 4, 5, 5 | 4, 5, 5 |
| mossy maple | 4 | 4 |

The rebuild barely moved the marks. Both judges want the same: cedar crowns of many small divided sprays hiding the upper stem (cards are about three times too large), small trees in several shapes instead of one lollipop, a shaggy skirt on the tree fern, thicker lichen, sharper bark within arm's reach. From others: mist between trunks, less yellow on leaves at evening, less lawn.

| Elderwood, six spots | whole frame | outer plants with shadows |
|---|---|---|
| high (before vine leaves and log ends were refined) | 1.69 to 2.39M | 0.69 to 1.25M |
| medium | 1.12 to 1.67M | 0.46 to 0.91M |
| low | 0.35 to 0.61M | 0.12 to 0.21M |

Sowing while walking through Elderwood takes 0.15 ms a frame (mean) and 8.3 ms at worst on high, on this machine's processor; 2 of 11,657 frames over 3 ms. An earlier note here of a 1.6 s stop was wrong: that was the test's own call that sows everything at once.

Measured before the Saltings rebuild: walking the whole coast: sowing takes 0.35 ms a frame (mean), 3.5 ms at worst, on this machine's processor. Not measured: the moment the pools and tree pictures are made, and any real graphics card. Without `?wide` nothing changes.
Next: Elderwood's crowns, then Drowned Wood, Harrow Heath, Amberlands, Whitecap.

**Judge: did not pass.** Five rounds, a fresh hostile judge each time, 960x540 or 1280x720 stills.

| Round | Beauty | Appeal | Craft | Adult taste | Style fit |
|---|---|---|---|---|---|
| 1 | 5.5 | 6 | 4.5 | 5.5 | 6 |
| 2 | 6 | 6.5 | 5 | 5.5 | 6 |
| 3 | 6 | 6.5 | 5 | 5.5 | 6 |
| 4 | 6 | 6.5 | 5 | 5.5 | 6 |
| 5 | 6 | 6.5 | 5 | 5 | 6 |

No frame was kept for the reference set. Nearest every round: Hushwood bluebells (`-122,36`). References won every pair. Scores barely moved after round 2, so more tuning of the same technique is unlikely to pass; the first item below needs a different approach.

## What the last judge still wants
1. Crowns: smaller leaf sprays in 3 or 4 silhouettes, cooler shade, more visible limbs. Cards still read as clumps.
2. Values: large shade shapes over meadows, less yellow-green, one bright focal clearing per view.
3. Close-ups: ferns with separate pinnae, veined poppies, smaller seed heads.
4. Ground: thin woodland grass shows soil (`70,-150`); trunk moss reads as speckle; bark needs real relief.
5. Conifers still look tiered at distance.

## Since round 5: director's review and RENDERING-PLAN items
Blind left/right pairs, same camera, two fresh judges who were not told which was new. "New" won every row below.

| Change | Result |
|---|---|
| Grass hue drifts (blue-green, lime, gold) and height drifts | preferred at noon (low-medium) and night (low) |
| Flowers hold to 235 m as two-triangle dabs; more of them in open ground | preferred, high |
| Village square and path edges trimmed | preferred, medium |
| Hushwood at night: near leaves shrink away from 3 m, more fireflies, glowing fungi | preferred, medium-high; some of it is framing |
| View to the Old Mother kept open | preferred, high |
| Trample map in grass and plants (`arcBend`), pale trail | could not tell at first; reworked, preferred, 85% |
| Forest floor by species: needles and cones, acorns, twigs, gone by 25 m, no shadows | acorns preferred; pine litter rejected, reworked, preferred at 60% |

After the last judging, cones got smaller, acorns and twigs slightly larger, and the trail less pale. Those tweaks are unjudged. The trail pair also had different planting, so it is not a pure comparison.

**Not done:** leaves lit per vertex on medium and low (P2); litter from the contact map. The judge also saw a semi-transparent foxglove at the overlook, probably the level-of-detail dither band.

## Close-up rework (director's rounds of 06:14 to 06:52)
- `hero.ts`: real curved geometry within 5 to 8 m for ferns, bluebells, poppies, daisies, cornflowers, buttercups, foxgloves, lupins, clover, and a new broad glossy leaf (`broad0`, `broad1`). Veins are drawn in the material from uv. Left out on low.
- Culling is per plant, not per 14 m cell. Before, whole cells were drawn at every level and hidden in the shader (bluebells 651k triangles in Hushwood, now about 26k before the new close-ups).
- Small plants and leaf cards between the camera and the player shrink away. Grass now does too (next section); trunks do not.
- Short turf patches with clover, mixed flower paths, flowers on slopes, lighter blue-green shade in grass, craggier rocks with moss on top only.

Blind pairs against main: new preferred in 7 of 9. Several of those were partly framing luck. Close-up craft scores, old to new: 3 to 7, 4 to 5, 5 to 7, 5 to 7. The two losses were the open meadow at `16,-57` (too few flowers) and trunk moss I had stretched. Both were changed afterwards and **not judged again**. The merge with the new crowns was also not judged.

**Not done:** zone-by-zone value composition; night mismatch between pale and dark bush leaves; leaves lit per vertex on medium and low; litter from the contact map.

## Player in view (director's 07:05 note)
- Grass blades are capped under the line from the lens to the player's feet, and kept low around the lens (`headroom` in grass.ts).
- Plants shrink by their own measured width and height, not one guess for all (`body` in scatter.ts, `inWay` in material.ts).
- Plants change level by swelling and shrinking, so ferns no longer show a dither pattern.
- Test: 22 spots (the director's two and 20 random), player drawn in a flat colour and counted with and without flora. Numbers below are from high. Before: grass and plants hid more than a quarter of the player at 8 spots, more than half at 3. After: 2 spots, both a pine trunk standing in the line of sight. Everywhere else they hide at most about 10%. Rerun after the camera fix for trunks: high 1 spot over half and 1 over a quarter, low 0 and 1. The two on high are the player standing right behind a fallen log, head and back in view; left as natural cover.
- Filmed two walks through tall grass, one frame every 0.1 s (tp `[36,-8]` and `[75.7,142.7]`): the grass parts and leaves a trail, no popping seen between frames. Not watched live at 60 fps. Shortened blades now thin in proportion, and every blade leaves the ground narrow and in the ground's colour (after judge round 2, so not scored).
- **Open, not ours:** `clear()` in `src/critters/camera.ts` skips round colliders under 0.7 m, so a trunk can hide the player completely: tp `[10,-160,3.4]` orbit `[0.2,0,8]`, tp `[-15.26,-152.19,0.06]` orbit `[0.75,0.23,6.97]`.

## Scored rounds beside references (hostile judge, new one each time; pass is 8 everywhere)
| | Light | Density | Shape | Material | Colour | Style | Forest floor m2 | Meadow m2 |
|---|---|---|---|---|---|---|---|---|
| Round 1 | 6 | 6 | 6 | 4 | 6 | 5 | 4 | 6 |
| Round 2 | 6 | 6 | 5.5 | 5 | 6.5 | 6 | 4.5 | 7 |
| Round 3 | 6 | 6 | 6 | 5 | 5.5 | 6 | 5.5 | 6 |
| Round 4 | 5.5 | 7 | 6.5 | 5.5 | 6 | 6 | 6 | 6.5 |
| Round 5 | 6 | 7 | 6 | 5.5 | 5.5 | 6 | 6 | 6.5 |

**Not passed**, after five rounds: automatic fails remain in every round, and no frame was kept for the reference set. Best score is round 4. References won every pair in rounds 3 to 5; nearest frame was the poppy and daisy close-up (`j2`). Round 5 used a new fern close-up (`cam [-116.4,6.58,25.6,-118.4,5.18,23.6]`) because a new tree root covered the old one, and the random spot changes each round, so scores are not strictly comparable. Between rounds: finer fern leaflets, rounded daisy petals, the trunk's moss on cushions and rocks, lighter blade bases, a short thatch under the tall grass, dead blades, contact patches under fallen leaves.
- Done since round 2, not yet scored: daisies in every stage from opening to dropping petals, in two plants; poppies with nodding buds and seed pods, in two plants; visible stems with stem leaves; curled young fern fronds; cow parsley, sorrel and seeding grasses through the meadows (`umbel`, `sorrel`, `seedA/B` close-ups); two-tone fold and more light through near blades; night bluebells softer.
- After rounds 3 and 4: a low turf layer under the tall grass within 7.8 m (medium and high), small planted groups wherever 5 m of open ground was empty, clover, plantain and moss in the open green, darker and cooler greens under trees, dark and bright stretches in the meadow, lupins of mixed height and age, blotched leaves with browning margins.
- After round 5, not scored: grass creeps raggedly over the edge of cleared ground (bald patches by the apple tree at `21,75`), smooth fiddleheads.
- **Single-species drifts were tried and dropped.** The brief asked for one or two species per drift with plain grass between. Two versions (one species; one colour family at three heights) each lost 6 of 7 blind pairs to the mixed borders we have, with two different judges: "single-colour sheets", "one lupin repeated too often", "bare grass". The one win both times was the reed stands. The old placement is back, unchanged.
- Shipped after that, 5 of 7 pairs won, both losses at low confidence: reed stands along lake and river, a modelled mid-distance bluebell (6 to 13 m), leaves 11 to 13% darker, grass 2 to 15% darker, less lime bushes. Changed after judging and not judged again: warmer blade tips, deeper bluebells, uneven reed heights. Lavender is modelled up to 13 m; not judged.
- `plantGuest(kind, x, z, scale, tint, y?)` in api.ts plants real flowers for other streams. The flat pink and purple slabs in the village and at Lavender Steps are explore's painted cards, not a flora species.
- Beyond 42 m, grass tiles that lie wholly inside the wood are skipped.
- In the new light: mown lawns keep a pile to the paths and into the distance, clover and plantain on the home lawn and path edges; cliff ledges planted from `ledges` in cliffs.ts (new plant `trail`, ferns, moss, small flowers); one flower leads each stretch of open meadow (`leads` in understorey.ts), borders within 13 m of a path stay mixed; petals darker at the base, veined bells. Grass beyond 11 m is one triangle a blade.
- Blind pairs for petals and drifts, one judge: new preferred in 5 of 6. Only the two drift views (close-up at `24,99`, lake view `36,-8`) are clearly ours; other pairs also held trees and bushes merged from other streams. The judge saw no clear change in the petals themselves. The one loss, the path at `-20,105`, led to the path-border rule; not judged again.
- **Open, not ours:** at the gorge pool (`-179,-51`) the ferns that hide the player are explore's (`leafy` in beacons.ts); they do not shrink near the lens. A bare cleared patch by the fence near `-92,80` comes from a clearing, not from the grass.
- What the round 5 judge wants most, in order: darker, cooler, less saturated shaded greens with lime only in sun pools; no bald patches (`16,-57` hill, soil in the fern close-up, the night lawn in Hushwood); a rebuilt fruit tree (gather's model: spike branches, apples hanging in air); petals and bells with more veins, translucency and colour shift; flowers in large one-species drifts with quiet gaps, softly blurred stems in front.
- Not ours, named by both judges: the printed leaf and swirl ground texture (terrain); the smooth boulder at `-123,32`; the cut-off comb fronds at `-126,34`, which are in mesh `place:grove`; dome-shaped far trees (crowns).

## Cost, flora with crowns (every pass, `tools/cost.mjs` spots)
| Spot | ours, high | crowns, high | ours, low | crowns, low | whole game, high | whole game, low |
|---|---|---|---|---|---|---|
| home | 847k | 92k | 79k | 3k | 2.22M | 0.49M |
| village | 785k | 139k | 76k | 8k | 2.50M | 0.66M |
| hushwood | 1044k | 228k | 118k | 59k | 2.37M | 0.60M |
| falls | 279k | 184k | 35k | 0k | 1.47M | 0.28M |
| meadow | 904k | 116k | 98k | 42k | 1.87M | 0.34M |
| lake | 992k | 99k | 102k | 13k | 2.18M | 0.38M |

Limits: flora with crowns 1.4M high, 350k low; whole game 3.5M high, 1M low. Fixed views, not a worst case. Frame rate on a real GPU, LOD popping and shimmer in motion are untested.

## For other streams
- `flora/api.ts`: `treeList()`, `shakeables()`, `shakeTree()`, `clearGround(x, z, r)`, `restoreGround`.
- Plants are cleared from inside any world collider that exists at the first update.
- Seen in our frames, not ours: smooth green dome in Hushwood by `-122,36`; ribbed purple spikes in the lavender; near-black bark and very large flat leaves on fruit trees; spiky root plate in the poppy meadow; black stump near `18,56`.
- Not ours, seen in our frames: smooth mossy boulders by `-123,32` and in the falls pool; comb-like striped fronds near `-126,34`.

## Petal close-ups, sight lines, the lawn
- Six species re-cut for the close view: daisy, poppy, buttercup, cornflower, lupin, bluebell. Shaded throat, fine veins that fade at the rim, a lit edge with a shadow inside it, rolled or cupped edges; lupin florets are rounded instead of pointed. Blind against the old version: first pass 5 of 6 (the daisy lost, its shade too cold; bluebell only just won). After a second pass the lupin, buttercup, poppy and daisy were judged again and won 4 of 4; the cornflower and bluebell were not judged again with the finer veins. Against the Kena still none is there yet: light through the petals, softer throats, the daisy's flat white, the lupin's muddy upper florets and bare front stem.
- Bushes, brambles, saplings, umbels and foxgloves keep off the near and far ends of every line in `SIGHT` (`shutsView` in place.ts), so new lines are respected without further work. No tree stands within 6 m of the hot pools at (166, 132); the nearest are pines and birches 7 to 10 m off.
- Hue patches in the grass (straw, olive, blue-green) were tried and dropped: blind, 0 of 5, straw blades read as stray noise. Grass and leaf colours are as they were. On the village lawn the blades are sparse and most of the green seen is the ground, so variety there has to come from the terrain.
- Measured in this batch: flora and crowns at most 1.24M (Hushwood) high, 168k low; whole game 2.57M high, .63M low; no fair spot hides the player by more than 25% on either.
- Lavender rebuilt after explore's cards left the Steps: a mound of narrow grey-green leaves, 16 stems, whorls of separate florets out to 13 m where smooth tubes stood before. Blind 2 of 2, high confidence. At the Steps the game draws at most 2.64M high and .57M low over four directions. Left to do: more spread in height and colour, softer leaf blades, the step to the pale far field. On low the plant is still a card.

## Night (changes 4, 5 and 9 of docs/refs/night.md), first round, before World's new light
- Turquoise is left in two directions: tree crowns go to blue, grass and low leaves go to warm green. Turning the grass blue as well was tried first and lost 0 of 6 blind ("ashen", "frost"); with green grass it won 6 of 6 against the old night. After that round the crowns were made richer and the blades calmer; not judged again.
- Blades, clover and pale flowers lose most of their contrast by night, the ring round the player is gone, white flowers are capped and dimmer far away. Every term is multiplied by `uNight`; noon frames measure the same within 1 L*.
- Fireflies are out in the open meadow too, blink slower, and drift toward whoever stands still for three seconds. New plant `moonflower` (evening stars): buds by day, open and glowing after dark, in small groups by the paths; glow caps where a path goes under trees. Moths are explore's.
- Measured at eight night views: mean L* 19 to 31, teal 12 to 46%, fine detail 2.9 to 3.7. The targets (36 to 41, under 8%, under 2.6) are not met yet. Lightness is World's; teal and detail are to be tuned again after that push. Dark gaps between bright blades make most of the remaining detail.

### Night, second round, under World's new light
- **Found and fixed:** `atmos.ts` calls the light function of a material again for lamps, for the moon's side and near the player, and `LIGHT_GLSL` added its whole night floor and pale rim every time. That was the frost on grass and clover and the half white, half green leaves of the saplings. The floor now belongs to the first call only (`gOnce`), and leaves and blades have no rim by night.
- Grass and low leaves take one muted green everywhere (near `#4d614b`, the lawn of the Animal Crossing still), in moonlight and in tree shade alike; leaves hardly shade each other by moonlight.
- Blind against the version before: two tries lost (3 of 7, 2 of 7), after the fix 7 of 7, four with high confidence. Its one complaint, bushes and shaded lawn too dark, was then answered with a brighter floor; that last step is not judged.
- Measured, eight views: mean L* 26 to 39, chroma 19 to 31, teal 4 to 21%, fine detail 2.9 to 3.9. Noon unchanged. Open: fine detail in the lupin meadow (3.9), where blue-grey soil shows between the blades; asked World to turn the lawn soil greener at night. The village is dark from its walls, not its plants.

### Hill behind the village by day
- Crowns no longer go mint in shade (`crownSky`: when blue comes near green, shade is held at a quiet green) and maples are russet, not signal red (tint in `index.ts`, shade in `crownSky`). Blind: 4 of 5 (two high, one medium), one low loss at home called nearly the same. Night frames are not touched by it, except that maple tints are a little less crimson. World's hill light and haze are unchanged.
- Left by that judge: shaded crowns on the hill are flat, with little lit side or dark underside.

### Trimmed lawn round the café
- `clearGround` used to leave bare green ground. Inside the boxes in `TRIM` (`api.ts`) it now leaves turf 4 to 14 cm high (mask value 128) wherever the ground is lawn; flowers still keep out. Only the terrace by the fountain is listed (x 89 to 97, z 111 to 118). Checked by eye from four sides at 11:00 on high; not looked at on low.

## Picking: what looks pickable is pickable
`src/world/flora/picks.ts`, public through `api.ts`.
- `pickable(x, z, r, yaw?)` gives the best plant in reach, always in the same object, about 0.4 µs a call. `takePlant(id)` shakes it, takes it away in 0.28 s and drops five petals.
- Kinds: daisy, cornflower, buttercup, poppy, bluebell, lavender, foxglove, lupin, umbel, sorrel, iris, lilium, waterlily, moonflower, toadstool, browncap, glowcap, reeds, fern, dock, clover, bramble, cone, twig, husk. Not grass and its plumes, moss, leaves, pebbles, bare strap and broad leaves, saplings, bushes without fruit.
- What stays: ferns, reeds and lavender are cut to a stump; iris, lily, water lily, clover and bramble keep their green and lose flowers or berries (+2 on the instance's seed, read as PICKED in material.ts).
- Regrowth: small after 3.6 game hours, full after two days. Flowers on kept green return when the player is more than 14 m away.
- Saved as `flora:picked`: place and day in pairs, at most 1500 (the oldest grows back first). Places, not indices, so another quality setting keeps what it also grows.
- Patches of mushrooms, cones, twigs and husks are drawn and picked in pieces (`parts` in plants.ts). Flower tufts are one plant with one root and go whole; twenty picks in a drift left no hole.
- `plantMushroom(x, z, s, cap, { spots, glow, y })` is one mushroom in the look of explore's `toadstool()`, and can be picked.
- A pick gathers again only the kind it touched: 0.46 ms for the slowest, on this machine's CPU.
- Rare plants: `dressPlant(id, { name, scale, petals, glow } | null)` changes one standing plant: size, petal colour (any, white included) and glow; leaves and stems keep theirs. `pickable()` then gives its name as `rare`. Not saved; picked, it grows back ordinary. White petals turn violet at night like all pale flowers.

## Crowns at night
Pale ice-blue tops became a dark blue-green (`crownlight.ts`), under World's new night light. Blind pairs: new chosen in 5 of 5 tree views (2 high, 2 medium, 1 low confidence). Smoother bark lost its one pair, so only a quarter of the bump is taken off at night. Still open: moss on the giant roots looks smeared at arm's length, and grass is lit very evenly at night.
Bark got a faint moonlit floor of its own at night, so the giant trunks do not sink into black (checked by eye only).

## Double flowers
`dressPlant(id, { name, double: true, … })` for daisy, poppy and buttercup; works together with `petals`, `scale` and `glow`. The plant is hidden by a flag (+32 on its seed) and a row of the `double:*` scatter follows it, sway and regrowth included. 12 rows of each kind; false when all are taken or the kind has no double. No cost while none is in view.

## Bark, moss and stems at night
Capped bump and a weaker rim end the white flecks on the giants' bark; moss keeps one soft edge instead of crumbs; the ridges on pale trunks are a quarter as strong; saplings, seed heads and stems are darker. Blind pairs: 4 of 5 (one high, two medium, one low; the loss was low, "practically the same"). Day unchanged. Saplings were darkened a touch more afterwards, not judged.

White and pale petals read as cool cream at night instead of violet (material.ts), checked by eye.

## Fruit trees and bushes
`fruit.ts` holds 17 kinds: plum and pear (new shapes), cherry, damson, quince, fig, medlar, apricot, russet, walnut, mulberry; bushes sloe, rosehip, raspberry, redcurrant, gooseberry, elderberry. Grape is not built. Each has a growth form (`forms.ts`: vase, spire, tiers, skirt, thicket, briar, canes), its own leaf (`paint.ts`, six `twig…` layers), bark, tint, and `hold`: how its fruit hangs. gather's `orchard.ts` draws them, `wild.ts` plants them: an old orchard west of home (x -77..-41, z 101..134) with a hedge on its far side, the rest about the valley.
- Trees are shaken (5 pieces), bushes picked (4), both ripe again next day; tested for seven kinds. Saplings and blossom come from the same entry; seen for plum, cherry, rose and quince.
- Blind judge, first version against the old trees: new plum (medium) and pear (high) taken. Naming 12 plants without help: 9 right at first guess, rose at second, sloe and walnut missed. Fruit hanging, leaflets and canes were changed afterwards and have not been judged again. No real photographs: the picture site refused us.
- Cost on high, whole game: orchard view 2.44M (was 2.39M), hedge 2.46M (2.31M), garden 2.40M (unchanged). Near level 2,000 to 7,500 triangles a tree, middle 1,100 to 3,000, far 190.

## The Saltings, on the bench (not in the game yet)
`strand.ts`: `strandPlants()` (marram, sea lavender, samphire, glasswort, sea holly, sea kale) and `STRAND_TREES` (dune rose, tamarisk, shore pine, through the crown builder; `dress()` adds roses, hips and plumes). Three painted layers more (45 to 47), two growth forms (`flag`, `plume`).
- Blind judge, one round: all nine named right at first guess, tamarisk with low certainty. Marks 2 to 6 of 10. Afterwards tamarisk, holly, kale, glasswort and the rose petals were rebuilt; that has been looked at by eye only.
- Triangles near / middle / far: marram 3,800 / 1,060 / 290, lavender 8,000 / 630 / 40 / 2, glasswort 6,800 / 1,630 / 50, holly 2,500 / 270 / 40, kale 3,300 / 160 / 14, rose 8,900 / 2,600, tamarisk 4,000 / 2,200, pine 6,200 / 2,500. The near level ends at 3 to 5 m for the small ones.

## Outer lands: sowing on arrival (26 December)
- **Fault found and mended:** any clearing anywhere (a site loading, a tilled bed) threw away every outer plant and sowed the land again, slowly, round the player. Now a clearing changes only its own ground (`mend()` in lands.ts, `wideTouches` in api.ts).
- Giants and trees come before small plants. At (-560,-206) in the test browser on software graphics, starting cold, all cedars stand between frame 200 and 300 (6 to 9 s); before, between 600 and 700. The first 200 frames are the worker building the plants, not sowing. Nothing yet holds the player at the pass until they stand.
- `node tools/elder.mjs` takes the three Elderwood pictures in docs/media, or a list of your own. Test mode has no running loop, so waiting sows nothing there: only steps do.
- Elderwood pictures and measurements taken before this may have missed part of the forest.

## The Saltings, round of 26 December
Blind judge: distant shrubs 4 (was 3), shore pine 5 (4), turf 5 (4), gorse 6, hawthorn 5, marsh foreground 5, grouping 4. **Not passed.** Afterwards, not judged: shrubs, roses and pines share large thickets with open ground between, red sorrel grows in drifts, hawthorn leaves are smaller with a dark heart and all lean one way. Turf itself was not changed after the marks.
Whole frame in six views, before that last change on low: high 1.4 to 2.7M, medium 0.8 to 2.1M, low 0.3 to 0.8M.

## Elderwood's floor (26 December)
The director passed the cedars by eye. New floor: sword ferns in deep beds (`bed()`), `nurse` (a 12 m fallen giant with moss, ferns and a row of young cedars; solid, laid along the contour), `seedlings`, `needles`, more sorrel; `glade()` keeps some places empty, though not where the road comes in. Not judged blind.
- Four views, whole frame: high 1.5 to 2.8M, medium 1.0 to 1.8M, low 0.4 to 0.75M. Plants alone reach 1.8M in the heaviest on high; the cedars are half of that.
- `forestStands(x, z, r)` in api.ts: do all giants within r metres stand yet? For the gate at the pass. On foot the plants are built from about 90 m before the gate already, so nothing had to start earlier.
- An instance's turn must stay below a full circle: more means a slope to the shader (it bent the first logs into the air).
- Still open: the soil itself is smooth and orange-brown (ground shader, wide country); ferns on the steep stream banks stay few until the drawn ground follows `heightAt` there.

## The Saltings, second round of 26 December
Two fresh blind judges on six views, the second on what is on main. **Not passed.**

| | before | first | second |
|---|---|---|---|
| distant shrubs | 4 | 4.5 | 4.5 |
| shore pine | 5 | 5 | 5 |
| turf | 5 | 5.5 | 5.5 |
| gorse | 6 | 6 | 6 |
| hawthorn | 5 | 4 | 4.5 |
| marsh foreground | 5 | 5.5 | 6 |
| grouping | 4 | 4.5 | 5 |

- Done: long hay in drifts with short turf between (`stand`, `lawn` in grass.ts), worn grass instead of bare ground on the sledge runs (`runs.ts`), gorse keeps its shape beyond 17 m, hawthorn olive and in cushions, far fewer red specks on the hill.
- Both judges ask first for the same thing: crowns as a few solid clumps with a bright top and a dark underside, small leaves only at the edge (thickets, pines, hawthorns). Then: bare-looking short turf at (203,441), a shore belt of reeds along the banks at (-107,402), low plants at the feet of the pines.
- Whole frame in six views: high 1.4 to 2.6M, medium 0.8 to 2.0M; low not measured again.

## Elderwood, the two heavy views measured again
(-430,-94) east: high 3.4M, medium 2.6M, low 1.85M, so over the limit on medium and low. In a count of a like frame the terrain mesh was by far the largest part (about 2.2M of its triangles); my plants there are 0.84M, 0.46M, 0.26M. (-586,-206): 1.9M, 1.2M, 0.5M, within.

## Shore thickets as solid clumps (26 December, on main in 8f9acdb8)
`clump.ts`: a shrub is a few solid bodies (dark core, two layers of small sprigs, light per body). The tamarisk is the first plant made so, in three shapes: round, leggy, creeping. Two fresh blind judges, thickets alone. **Not passed.**

| | first build | on main |
|---|---|---|
| shape | 5.5 | 6 |
| light and shade | 5 | 5 |
| leaves up close | 4 | 5.5 |
| from afar | 6.5 | 5 |
| variety | 5 | 4.5 |
| footing | 5.5 | 5 |
| overall | 5.5 | 5.5 |

- Asked for next: undersides less black and a warmer sunny side; the level beyond 24 m closer to the near one; other leaves, not only other shapes; low growth and litter at the foot.
- Tried on the valley's round bushes and **not kept**: at that size the first build turned into a smooth lump with large leaves. The later build (small wall leaves, two layers) was not tried there.
- Whole frame in the six Saltings views: high 1.4 to 2.7M, medium 0.8 to 2.0M, low 0.3 to 0.7M; calls up to 354 on high at (203,441). Close among thickets on high: up to 2.7M, 280 calls. Near level 2,800 to 6,300 triangles a plant, far 1,000 to 1,800.

## Snow Cross: loaded firs (26 December)
`snow.ts` (four fir shapes, bare rowan bushes), rules at the end of `lands.ts`, colour in the shade `SNOW_SHADE` in material.ts, shared by near trees and far pictures. See with `?wide=all`.
- Firs stand in companies between the runs, along the blue one and close on the red one; from four spots counted, no trunk nearer than 4.6 m to a run's edge, none on the ice.
- Brushing past a fir (one in three is frozen) drops part of its snow, from the top down. `MODE.snow` 4.2 is loose, 4.3 stays. The snow is back when the tile is sown again.
- Two fresh blind judges. **Not passed.** After the second one: near and far trees now match in colour, berries are round, needles greener, falling lumps smaller. That state has not been judged.

| | first build | second |
|---|---|---|
| shape | 6 | 6 |
| snow | 4 | 5 |
| needles | 4 | 4 |
| berry shrubs | 3 | 3 |
| grouping | 5 | 5 |
| near and far | 4 | 4 |
| close up | 2 | 3 |
| brushing | 3 | 3 |
| overall | 4 | 5 |

- Asked for next: softer, lumpier pads; denser sprays on visible twigs; the shed boughs spring up, with powder and a pile below; more saplings at the edge of a group.
- Whole frame, six views along the runs, high: 1.1 to 2.7M, up to 400 calls (at the top of the blue run, first picture after arriving). Medium and low were measured from other spots: 0.6 to 1.0M (first build) and 0.3 to 0.4M, leaving out the first picture after arriving (3.7M and 2.6M), which nobody has explained yet. Not tested: a real graphics card, a sledge.

## Shore thickets, one more round
Lighter undersides, three kinds of leaf, low growth and dead leaves at the foot, far level closer to the near one. The first try was flat and lost marks, so depth came back and leaves are fewer and larger. **Not passed.**

| | before | first try | now |
|---|---|---|---|
| shape | 6 | 5 | 6 |
| light and shade | 5 | 4 | 5 |
| leaves | 5.5 | 5 | 5 |
| from afar | 5 | 5 | 6 |
| variety | 4.5 | 4 | 5 |
| footing | 5 | 4 | 4 |
| overall | 5.5 | 5 | 5 |

- Asked for next: light on the whole clump that also holds in shadow, truly different species, thicker splayed stems and a soft shadow at the foot.

## Snow Cross: one fir by hand, and the heavy first picture
- The fir is built bough by bough (`bough` in snow.ts): a sagging branch, twigs in a fan that bend with it, short sprays of a needle picture of its own (`twigFir`), one unbroken load of snow whose rim follows the twigs, hanging inner twigs about the trunk. All fir shapes come from the same function.
- Five fresh blind judges, one a round: overall 5, 5, 5, 5, 5. **The 7 that was asked for is not reached.** Last round: shape 6, snow 5, needles 5, trunk 4, close-up 4. From some way off it is liked every time; close by, the loads are still called boulders with angular rims, the sprays flat fronds.
- Tried and dropped: a finger of snow on every twig (read as sausages, 51k triangles), extra lobes on the load (hard creases, 46-72k). No photograph was at hand; both open picture libraries refused for rate limits.
- Cost: 37k triangles a tree close by, 6k from the second step on. Snow Cross runs on high 0.55-2.0M a frame in the first settled build.
- Heavy arrival: jumping there right after loading drew 5.1M, because the valley's buildings had not got their far versions yet, and because grass tiles were laid on bare snow. The grass is mended (b70f5a3a): steady 1.1-1.2M where it was 1.7-1.9M. The few heavy frames right after loading remain and are not flora's.

## The mountain ring: what grows there (26 December)
- `crag.ts`. Everything is sown on the triangles of the stone as drawn (seam and worn edge come with every vertex, `aStone`), in tiles of 12 m round the player, so it follows whatever rocks and explore change. White and rose saxifrage, thyme, harebells, two fescues, spleenwort in the seams of walls, grass and ivy over the rims, bent pines on spurs (5 m apart at least).
- Ways over: read from `OVER` in explore's `overdata.ts`, every entry, so a second way comes by itself. A bright border to both sides, fullest in the first and last 40 m, nothing within 0.95 m of the middle. By hand (`HAND`): a bent pine on the lip at (-68, 246).
- Planting is full at the two feet, at bends and on level stretches, and quiet on the stairs between. Cushions and thyme only where it is nearly level (they were drawn out like slugs down slopes), ferns only near the foot of walls (they stood like shelves up blank faces), ivy grown from forking stems. Tried and thrown out: cushions hung on steep faces.
- Tall grass and harebells keep off worn edges, so a ledge's edge stays readable; cushions and thyme may lie there. Nothing on or right beside the stone seat (`FREE`).
- Whole frame, six views on high: 0.78-2.14M, but 2.63M and 530 calls at the seat on top looking back over the valley (plants 0.61M of it): over the goal of 2.5M / 350 calls, under the ceiling of 3.5M. Medium there 1.98M and 499 calls.
- Two blind judges before the last rebuild: 4.5 and 4 overall (hung cushions, fern ladders, bare grass). The rebuild answers those faults but has not been judged. Pines were marked 4 and 5 and still want better needle pads.
- Firs at Snow Cross: at most three at their finest at once over all fir kinds (`few` in scatter.ts).
