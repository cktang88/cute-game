# World

## The wide country (26 December)
**Size.** The valley is still 512 m; the country round it is 1536 m, baked by `node tools/wide.mjs` (about 15 s) from `src/world/wide/plan.ts` to `ground.bin` (438 kB). On by default; `?wide=0` leaves it out, `?wide=all` or the developer switch "Open the unfinished lands" opens all of it.
**Cost, medium, software renderer** (`tools/widediff.mjs`, before the downs were planted): geometry 380 to 453 MB, heap 703 to 894 MB, setup 17.5 to 20.3 s. Smoke now, low: 259 calls and 1.40M triangles, against 179 and 1.15M without. Not measured: high quality, a real graphics card.
**The downs** (`wide/downs.ts`, `beacon.ts`, `shelf.ts`, `giant.ts`). Flint walls (`WALLS`), gates where roads pass, a fold (222,420), a dew pond (238,408), the chalk hare (saved as 'chalk'), three benches, a shelf with something new every morning at Saltings Cross, a beacon (233,556) that burns until six the next morning (event 'beacon-lit').
**Prints** in sand, snow and mud, also on the lake's shore.
**Save names.** `ctx.save.slice` with a name already taken logs an error, and that fails the smoke test.
**Walking judges, downs only.** Round 1: composition 5, ground 4, plants 4, light 6, interest 3, style 5 (plants not fully sown in its pictures). Round 2: 6, 5, 6, 6, 4, 6. No pass. Changed since and not judged again: beacon, shelf, cope stones, one unbroken path.
Round 3: 6, 5, 5, 6, 4, 6. No pass. Changed since, not judged: the cove, two worn-down stretches of road, flora's lead flowers, Kite Down and the Red Door.
**The cove.** The white cliffs turn in between x 233 and 280; the path `salt-edge` ends on the west rim (227.5,580), bench (224.5,577), white headland and stack opposite, best in the evening. Keep tall plants out of the 9.5 m round (231,582).
**Kite Down** (`wide/kitedown.ts`, 206,445) **and the Red Door** (`wide/reddoor.ts`, `CELLAR` in plan.ts). One story: a locked cheese cellar by the road > five bells that only a kite's string can reach (sixth peg, `flown.pegs[5]`) > the biggest clanks, three knocks and the key falls out > cellar, ledger, nine cheeses to turn once a day, one to take. Lead 'red-door', saves 'kite-bells' and 'red-door', event 'down-bell' { bell, all }. Played through with the kite really steered: `node src/world/dev/reddoor.mjs`.
**Winch baskets** (`wide/lift.ts`): headland (119,530) and cove (243,561), up and down the white cliffs; `SPOTS` holds how far out each hangs, and `node src/world/dev/lift.mjs` fails if rock comes nearer than 0.62 m, so run it after any change to `chalk.ts` or the cliff line. A fence with a notice stands along the brow by the Drop.
**Stops** (`wide/stops.ts`, test `src/world/dev/stops.mjs`): a gap in a flint wall at (136,509), nine stones to set, a toad with opinions and a piece of amber at the end; a walkers' cairn where the roads part at (221,546), one stone a day, up to fourteen, and a book in a tin with eleven entries. Save `wide-stops`. The gorse between the bench and the white bay at the end of `salt-edge` is cleared.
**Judge, walking, round 4** (blind, c72672f): composition 6, ground 5, plants 4, light 6, interest 5, style 5; no pass. Gorse and turf are the first two of its five points and went to flora, the bay view and two of the four empty stations are done above, brighter cloud shade is open.
**Behind hills** (`wide/hills.ts`): explore's places that the land hides are not drawn (from 130 m on; lighthouse and Tide Mirror excepted). Worst view on the downs, high: 3.88M to 2.75M triangles. 16 random views, 242 places left out, no pixel different. Veil Falls asks as well (`pastHills`). Frame at (217,563) towards (205,540): medium 1.97M and 430 calls, high 2.43M and 436 (limits 2.2M, 2.9M, 450).
**Elderwood, begun, still closed.** `wide/districts.ts`: `elderAt(x, z)` gives trunks, gorge, city, crowns (add up to 1), `litterAt` how much of the floor is needles; colour, `soilAt().earth` and the ground shader use both. A gorge for the brook with a path along it (road `elder-gorge`, from the ford at (-528,-101) to the loom road at (-600,-236)), banks of moss and wet earth, humps all over the forest floor. The Stone Face stands free above the land from the bend of the pass at (-324,-37), but trees hide it: flora is asked for a gap.
**Open.** No lines in the villagers' mouths about bells or cheese yet. An encounter every 40 to 50 m is not reached between the cross and the hare. The camera stays outside the cellar's doorway. A real graphics card has never been measured.

**Night, the owner's request** (brief and gates: `docs/refs/night.md`). In: night as a hue and not a darkness (grade), moonlight with soft shadows against violet shade, lamps softer and wider with a glow on the cobbles under the string lights, villagers lit like the player, green moonlit lawns, a bigger moon, large slow stars, a shooting star about once a minute and a shower one night in five (`day.shower`; it has no sound yet). Noon light was not touched by the night work.
Blind pairs: 10 of 10 night views better than before, dusk a tie. Judge beside Animal Crossing, Hello Kitty and Tiny Glade: bright 7.5, cozy 7.5, cute 8, colour 7, sky 7, light 6.5, calm surfaces 5; best the village 8.5, home, the villager's door and the path 8. **Not a pass** (8 everywhere).
Gates, midnight, before to now: median L* home 22 to 40, meadow 27 to 41, lake 26 to 36, village 18 to 40; teal 1 to 6%. Missed: home and meadow 2 to 3 over their ceiling, the giant trees far under (18), fine detail 3.0 to 3.3 against 2.6, p1 9 to 14 against under 9. Lit to moon shadow, pool to path and frame time were not measured.
Open: crowns read as frosted (flora's colour under my light), the giant trees too dark and gritty, dark kites and sunflowers against the light.
**Morning, 9 to 16.** Shade is open, most of all round the green; the sun is less yellow so whites are white; the slope behind the village has a lit and a dark side. Blind: 6 of 8 better, the village 4 of 4; home and wood edge slightly worse, so the open country got half of its contrast back (that last step not judged again).

**Light for the followed quest** (`leadlight.ts`). Soft shaft with drifting petals at `leads.now.spot`; wide and faint for search areas (`r` > 8); only guide 'full', outdoors, gone within 12 m or inside the area; house quests light the front door. Won 6 of 6 blind pairs against explore's column in `marks.ts`; night colour and far strength were changed after that and not judged again. It stays off while an object named 'lead light' (explore's) is in the scene. Weak spots: search areas have no clear edge, the shaft is still quite straight, petals hard to see by day.

**Medium** measured again after the night work: worst 1.96M triangles (village), limit 2.2M.

**Night: calmer surfaces, lighter giant trees.** The final pass melts small steps in brightness after dark, but not outlines, lamplit things or red fur; Hushwood and the Fallen Giant get their own night fill. Blind: 5 better, 1 tie, none worse. Fine detail 3.2 to 3.3 before, now 2.4 to 2.6 in the open (target 2.6), still 3.1 in Hushwood and 3.3 in the village. Median L* in Hushwood 19 to 30 and 24 to 35 (two views). Left for flora: pale flecks on giant bark, jagged moss edges, thin pale blades. Do not soften further: the judge already sees a little haze.

**Mist for a story evening.** `import { weather } from '../world/index.ts'`; `weather.mist = 1` and it rises within a minute, `0` and it lifts (at once if the hour jumps). About 35 m of sight on the valley floor, lamps and windows seen from further, Kite Overlook stands above it. Not saved, not judged. Known: some black dashes by the garden at home are not touched by it (a material without fog, not world's).

**Full judging round 8: 6/10, not a pass** (round 7 was 6.5; new judge, new frames, stills on high only). Night and dusk 7, plants 6.5, style 6.5, light 6, depth 6, colour 5.5, sky 5.5, water 5.5, rock 5. None kept in the reference set; nearest were a random spot in the wood at 16:00, the dance at 19:50 and the green at 19:50. Its five: (1) plan light and dark by day, 40 to 60% of a frame in coloured shade, and a lower sun from 10:00 to 15:00; (2) quieter backdrop; (3) rock and mountains in big planes with ledges, not a crack pattern; (4) planting in drifts with rests between, trunks and stones seated; (5) one calm depth gradient for the water, wet sand and a sun path.
After that round: colour steps back with distance, reds and mint first; the lake no longer marbles pink; the rainbow is a faint partial arc. Blind pairs: 5 better, 3 ties. No full round since.
Far rock was tried as smooth beds, gullies and big planes and lost 4 of 5, so it is not in: it wants real ledges in the geometry. Turf now holds on to gentle slopes above 46 m.
Triangles: all spots within the limits on low, medium and high (measured before the last colour change, which adds none).

**Hills, clouds, night plants.** Far shade by day opens up without losing its light and dark (`applyAir`), and the hill behind the green, which faces away from the sun all day, has a fill light of its own (`atmos.ts`, centre 140,152). Judges: far hills 3 better and 2 ties, village hill 5 of 5. Clouds: no smooth sausage overhead, frayed on one side, with torn scraps; 3 of 3. Night: leaves stay blue, not turquoise, and white flowers no longer shine; 2 better, 1 tie. Tried and dropped because judges liked it less: a stronger lift everywhere (mint, flat) and a mirrored fall in Silver Thread's pool. Still open: the meadow south of the village dark at 10:00, blotchy pale rock on far slopes.

**Dusk and lamplight.** 19:00 to 21:00 is a blue hour now, not purple. `lamps.ts` hands the 14 lamps nearest the player (9 on low) to every lit material, with strings of bulbs gathered into soft sources; `atmos.ts` adds a warm pool on ground, walls and fur, and a warm rim on fur. No real lights, so low has it too. Any `lamp()` with power above 0 gets a pool by itself. After dark lanterns keep their colour in the grade. Two blind judges: new preferred in 7 of 8, then after changes in 8 of 8 (dance 19:50 3.5 to 7.5, home 3.5 to 8.5). High is within the triangle limit; there is no GPU time for the lamp loop, only software rendering. Still open: the glow sprites by the clock tower pile up and burn out (explore's `glows`), the inn's big ground floor window stays dark, the yellow moss block by (90,109) is too bright, animals want firmer contact shadows.
**In:** colour-scripted day, cloud sky with aurora nights, eroded chunked terrain, water with mirror and refraction, Veil Falls, GI probe volume, cascaded sun shadows, HDR pipeline (AO, bloom, rays, focus blur, grade).
**Checked by eye:** four hero views, two random spots, shore, dawn, sunset, night, house by day and night, focus blur, `medium`, `low`.

## Memory, lost pictures and picture faults (26 December)
**Lost card** (`core/lost.ts`, `tools/losttest.mjs`): saves, starts the page anew and comes back to the same place without the title; twice in three minutes means one quality lower. It listens to the game's own canvas only: small renderers give theirs up on purpose.
**Arrays on the card only** (`core/onCard.ts`, `tools/oncard.mjs`): reading `.array` fetches it back, which is slow; ask `isAway(a)` first.
**Squeezed textures** (`core/squeeze.ts`): `squeeze(renderer, texture)` after baking gives one of a quarter the size, for sides that divide by 4; the caller lets the old one go. `keep = true` if a second renderer shows it. Error about 1 to 3 in a hundred. In software drawing it adds some 5 s to loading on low, 6 to 7 s on high; not measured on a real card.
**Test tool**: `tools/player.mjs` leaves out only the frames; what the game bakes for itself is drawn. Before, that was missing too and made black beds and cut clouds in testers' pictures.
**High ranges by day** keep part of their own colour in the air (`atmos.ts`, `hi`), weaker towards evening. **Light on the ground** at a followed goal follows the ground (`leadlight.ts`).
**The whole cloud map**: `tools/skymap.mjs`.

## Judge rounds: not passed (pass is 8 in every row)
A new judge each round, eight 960x540 to 1280x720 stills on `high`. After five rounds the best score is recorded, as JUDGING.md asks.

| Category | R1 | R2 | R3 | R4 | R5 |
|---|---|---|---|---|---|
| Light and value | 6 | 6 | 6 | 6 | 6 |
| Terrain and rock | 5.5 | 6 | 6 | 6 | 5.5 |
| Water | 6 | 6 | 5.5 | 6 | 6 |
| Sky and atmosphere | 6.5 | 7 | 6.5 | 7 | 6.5 |
| Depth and composition | 6.5 | 6.5 | 6.5 | 6.5 | 6.5 |
| Material detail | 5.5 | 5.5 | 5.5 | 5.5 | 5.5 |
| Colour | 6 | 6 | 6.5 | 6.5 | 6.5 |
| Style fit | 6.5 | 6 | 6 | 6 | 6 |

No frame was kept for the reference set. Every judge put the pier at golden hour nearest and night at home second; home at 9:30 was called weakest in three rounds.
Still open in this folder: lawns read as mown, even ground; peaks too busy at the overlook; the shore is a uniform outline from above; the falls still read as combed strands.
Automatic fails still standing: blank lawn, faceted flowers, stray white lines, uniform scatter, haze at 8am, dark slope in late afternoon.
Black specks named in rounds 3 to 5 were ours (stray AO pixels on leaf edges). Fixed after round 5; commit "Fix black specks (NaN in AO)" had the wrong cause and did not fix them.

**Round 6** (new judge, eleven stills with a random spot, an off-path spot and a ground close-up, new category list): overall **6, not passed**. Light 6, colour 6, sky 6, terrain and rock 4.5, water 5, air and depth 6.5, ground 5.5, night 6, composition 6, style fit 6.5. Nearest to the references: the pier at dusk, then the random spot under the trees. Weakest: the slope beside Silver Thread, before explore moved the water into the gorge.
Asked for, in order: rebuild rock; light midday with one bright pool and a darker foreground; break up lawns; depth, glitter and splash in water; darker unlit trees at night, no pattern in the aurora.
After round 6 the rock shading was redone (single crack scale, sharp blends, no fake facets). A blind judge preferred it in 4 of 4 views (strong, clear, strong, slight). The joints were then made straighter and far relief stronger on that judge's notes; that last step was checked by eye only, and rock has not been re-scored.

**Forest floor and gorge walls, after round 6** (asked for by flora and explore): turf and litter layers repainted as crumbs and needles with nothing larger than a few centimetres, broad variation from world noise, so the 1.6 m weave and the big swirls are gone. Gorge rock has larger slabs, no hairline cracks, wet dark stone by the water, moss on upward faces; the lower capstones are set into the walls. A blind judge preferred the new version in 4 of 4 views (strong, clear, strong, slight), but scored the floor only 5 and the rock 4.5 against Kena: strokes all one size, moss without thickness, rock like mortared paving with no ledges. Needles were then made thinner, straighter and patchier, and the ground under lawns became plain mottled crumbs. A second blind judge preferred that over the old ground in 5 of 5 views (clear three times, strong, slight) and saw no print, swirl or repeat, but found it soft close up and near black in deep shade. Grain at your feet and lighter soil went in after that; checked by eye only. Rock now needs real shape (ledges, strata) in the geometry, not more shading.

**Rock beds and falling water** (`cliffs.ts`, `falls.ts`): the height grid can only slope, so both wings of Veil Falls and both sides of the gorge now carry shells of real beds: broken blocks, open treads, undercuts, clefts that run through every bed, fallen blocks at the foot. A blind judge preferred them in 5 of 5 views (3 strong or clear by day, slight at night) and went from about 3.5 to 5.5 for rock; after a second pass (merged masses, uneven bed heights) another judge gave 6. The water falls in clots with bright leading edges, parts into ropes (a stray comment had switched that off), bursts where it lands, and meets the rock softly: preferred in 4 of 5 pairs, water 5.5. The lost pair was Silver Thread, whose bursts were removed. Changed afterwards and checked by eye only: lip, side strands, whiter mist, more spray, darker wet rock by the water. Still named: drawn crack lines on flat faces, no foam rings. `ledges` in `cliffs.ts` lists open treads for anyone who wants to plant them.

**Night sides, midday, village sun, indoor shade**: by moonlight crowns, walls and cliffs now have a silver side, a blue shadow side and a thin rim, and neighbours differ in brightness (`lights_fragment_end` in `atmos.ts`; the grass opts out through `NO_MOON_SIDE`, set in `index.ts`). A blind judge preferred it in 6 of 6 views (3 clear, or more). Midday has a stronger, warmer sun, crisper and deeper cloud shade, and lawns broken by straw, clover and tussock (`groundcolor.ts`): preferred in 4 of 6; both losses had more cloud over the subject, so cover was eased afterwards. The market sits in a permanent gap between clouds. Indoors the ambient shade is at 65%. These last three were checked by eye only. The judge scored night 5 and day 5 against Kena: moonlight does little for ground and trunks, no mist layers at night, midday pools still weak, greens close in value.

**Full judge, round 7: 6.5 of 10, not passed** (round 6 was 6). Light 7, colour 7, sky 5.5, rock 6.5, water 6.5, air 7, ground 5.5, night 6, composition 7, style 7. Corrected after it, checked by eye only: bristles on cloud undersides and the dot screen over the aurora (both ordered per-pixel noise), the acid-yellow patch by the home path, bright dots along rock ledges (very faint now), night crowns less turquoise. Still open, worst first: blades thin out to bare painted lawn round home (needs short turf from flora), smooth bare upper slopes seen from Kite Overlook, clouds without modelled billows, drawn crack lines on the cliff, milky lake by day without a shallow-to-deep gradient, no splash structure or foam rings at the fall's foot.

Worst spots after this round, measured before those last corrections (no geometry changed since): high 2.59M, medium 1.88M, low 0.68M triangles, all at the village.

**Day light and value** (asked for by flora's judges): shade is most of a stop darker and cooler (`uAtmos[6].w`), upright surfaces in shade get warm light thrown back from the ground, and the player keeps theirs. A gap in the clouds (`uAtmos[8]`) and, around midday, a patch of shade (`uAtmos[9]`) are laid on the ground near the player, sun ahead and shade behind. They stay where they are while the player walks and turns; 34 m on they fade over 5 s and form again. Leaves more than 3 m up let sun through in ragged shafts (`ShaderLib.depth` in `atmos.ts`, plants placed by `iPos` only). Eight blind pairs: new light preferred in 6 (2 strong, 3 clear, 1 slight), one tie (village 10:00), one slight loss (Hushwood 18:00); light 5 before, 6.5 after. Evening shade was then eased and bounce on walls raised, checked by eye only. The village green at 10:00 seen from the west looks into the sun, so house fronts there are on their shade side; before about 9:30 the valley rim hides the sun. Hushwood at 18:00 has no sun either: the rim is in the way.

**Fixed**: from 20b6f33's predecessors until this commit Veil Falls had no water on `low`, because its soft edge read a depth copy that `low` does not keep (`uCopyOn` is 0 there). Look at `low` after touching anything that samples `uDepth`.

**Greens step back** (whole-game judge): the grade takes 13% of the chroma from greens by day in the world, up to 18% in shade, and leans dark greens to blue-green. World does all of this cut; flora leaves albedo saturation alone. Eight blind pairs with the midday shade: new preferred in 7 (2 strong, 4 clear, 1 slight), one tie (Kite Overlook). The same judge said the shade looked attached to the player in motion; it was then anchored to the ground, and that fix is checked by eye on a walk and a turn, not judged again. Still open from that judge: the lawn at (80,92) looking east has no shade or lit destination, shade under the bush at (21,75) is near too dark, and Kite Overlook at 13:00 is murky with an unlit jetty.

**Falls and shore**: Veil Falls runs in uneven strands that keep their place, with dark wet rock between and beside them; spray covers the whole foot; the lake's lace foam comes and goes, over a dark wet edge. Five blind pairs: new preferred in 5 (3 strong, 2 slight); falls about 4.5 before, 6.5 after; shore barely moved (4 to 4.5).

**Shore, second pass**: `shore.ts` lays wave-sorted stones along the lake's edge (one merged mesh, name `shore stones`, 30k triangles at the falls on high); side threads of the fall fray into drops; lip foam softened. Four blind pairs: new preferred in 4 (1 strong, 2 clear, 1 slight to clear). After that the big stones were cut to facets, made smaller and sunk, by eye only. Setup: falls and cliffs take about 490 ms on high (over the 400 ms rule, before this change too), shore 31 ms. Still open: no real splash or churned foam at the foot, white blobs at the lip, no ripples round the stones.

**Silver Thread's water** is now world's (`thread.ts`, group `Silver Thread water`): three leaps, two ledges and the basin, on the same path, landing points and water level as explore's. It ships hidden; explore turns it on in the commit that removes its own. Three blind pairs: new preferred in 3 (1 strong, 1 clear, 1 slight). Bands on the lower body, the basin's colour and the landing foam were changed after that, by eye only.

## Cost, all passes, worst of six spots (`tools/cost.mjs`, 25 December, all streams' work included)
| | At first | Now | Limit |
|---|---|---|---|
| low | 3.28M (village) | 0.84M (village; six spots measured before the gorge. Home and village since: 0.64M, 0.77M) | 1.0M |
| medium | not measured | 2.09M (village) | 2.2M |
| high | 7.31M (village) | 2.75M (village) | 3.5M |

Lake mirror at high: 0.31M to 0.55M (home 0.50M to 0.42M, village 0.60M to 0.51M in the last step).
**Setup time:** terrain takes 2.5 to 4 s here in software rendering. In the profile, 1.8 s of about 3 s is one readback waiting for the software renderer to finish painting, which a worker or cache would not remove. Script work is roughly 1.2 s, about half of it growing the forest that flora needs anyway. So no worker was built. **Nobody has measured setup or frame rate on a real GPU.**

## Rendering plan, item by item
Blind comparisons: one fresh judge per sheet, sides shuffled, 800x450 or 960x540 stills on `high`. Motion was never judged.

| Item | Result |
|---|---|
| P0 shadows | Done: one cascade on low, far cascade every other frame, rules and proxies |
| P1 contact map | Shipped for its API. Visible effect is near neutral: wide stains lost, tight shade reads as no difference. The final version (thinning removed) was not judged again |
| P2 lake mist | Shipped. Won at two lake views (strength 2 and 1); then made less bright on the judge's advice, not judged again |
| P2 mist in Hushwood, Lamplight Hollow, terraces | Left out: lost or could not be seen |
| P2 two-step parallax, corrected height blend, wear on paths | Left out: judged together, lost three rows of four, jagged stones |
| P2 shade tint | Shipped, day and night, outdoors only. Won 4 of 5 views (two clear, two slight), no difference at night. The judge warned that foliage shade is near the limit of green. Pier dusk not judged (bad camera) |
| P2 olive side light | Not started. GI already bounces leaf colour |
| P3 tone curve | Ours kept: 7 rows of 8 over `softFilm`. Night lost, so night exposure went up |
| P3 finer GI, temporal AA | Not started |

## Director's round 2 faults
Changed and checked by eye only: Hushwood at 22:00, pier dusk, falls pool, falls outline, 07:00 meadow, darker garden soil, shore foam on swimmers (foam not seen with a swimmer in water).
Since then: sun shadows use a fixed smooth kernel, so the dots are gone (compared by eye at 3x). Faces at night get a little warm fill and a moon edge within about 3 m of the player: won 4 of 4 blind, then cut by about a third as that judge asked, not judged again.
Clouds: flat bases, broad shoulders, low uneven heads. Checked by eye in four directions at 10:00; none reads as a symbol.
Still open: falls still combed, wider AO blur indoors, one bright pool of sun on the village stall.
Player ripples not checked by eye.

## Requests
- **Explore:** kite strings (`place:overlook`, unlit white lines) glow at night and are read as a render bug by every judge. Tint them and let light and air reach them.
- **Flora:** judges name the willow, lupin and poppy petals, round crowns and even clover dots. Poppies by the house are as big as the player.
- **Critters:** fur reads as felt from behind. Unnamed standard-material groups were about 0.7M triangles at the overlook; I have not traced whose they are.

## Draw calls (high; aim: footbridge under 400, others under 350)
| spot | at first | now |
|---|---|---|
| footbridge | 646 | 386 |
| river bank | 682 | 396 |
| lake stool | 584 | 376 |
| home | 469 when first measured alike | 399 |
| village | 624 (medium) | 447 to 475, by who is about (407 on medium) |

Only the footbridge meets its aim. Largest left: villagers and stalls, Veil Falls (21), wagon (18), plants (about 113 in the main picture at home). Measure with `tools/calls.mjs`.
- **Still things that share a material**: call `fusable(material)` (`core/fuse.ts`) and small meshes of it are drawn together; hiding, moving or recolouring one works as before. `userData.alone = true` keeps a mesh out; one taken out of the valley's scene draws itself again. A material whose vertex code reads `modelMatrix` needs the `FUSED_AT` macro (see `explore/material.ts`).
- **Many pieces that never move**: `Many` (`core/many.ts`), one call a pass with culling and level for each piece.
- **Shaders** of what is not yet in view are compiled one at a time from the first frame, with a pause after each (`warm` in `pipeline.ts`). A walk through ten places made 28 during play before; now 1 if the game has run 45 s, 24 if only 14 s, on the slow test machine.
- **The stall in the first seconds, found.** When the clock jumps (a first-time player leaving the title, sleep, naps, scenes) `sky.ts` drew all 160 tiles of the cloud panorama in one frame and `gi.ts` traced all bounced light twice. In play both are now spread over 20 to 24 frames; at loading and with `?test=1` still at once. Longest frame on high, drawn in software where a usual frame takes 1.2 to 1.6 s: leaving the title 10.2 to 3.2 s, clock jump 9.3 to 1.8 s. On low the jump costs nothing worth naming (514 ms against 460 to 700 for a usual frame); the 2 to 3 s first put down to it there are the first-time mirror opening. Which way of drawing the sky: both stay, by case. Behind the loading screen and with `?test=1` it is one full draw (72b0904); in play it is spread. Merged and measured again on high: leaving the title 3.0 s, clock jump 2.1 s. Never measured on a real GPU.
- **What nobody can see is not drawn** (`src/world/sieve.ts`, by house): in the main picture of the valley an opaque lit mesh smaller than 0.7 of a pixel, or beyond 230 m and wholly behind the land, is skipped. `userData.always = true` keeps a mesh out; glowing, see-through, instanced and fused things are never asked. It matters most in the first seconds, before the small things are fused: smoke's home view 352 to 266 calls. `tools/sieve.mjs [quality]` draws the same instant with and without it and counts changed pixels.
- **Refused draws**: a GL error means that something is not drawn at all. The smoke test fails on one; `tools/glcheck.mjs [quality]` stands close to everything drawn together and says where.
- **`tools/player.mjs` skips drawing** unless `look: true` or `window.__draw`: times taken with it off leave out the cost of drawing.

## For other streams
- Stock lit materials get aerial perspective, cloud shadows, shadows and bounced light with no work. Do not add your own sun or hemisphere light outdoors.
- **Shadow cost** (`sun.ts`): `shadowRule(obj, { far: false })` keeps a thing out of the far cascade, `shadowRule(obj, { within: 20 })` drops its shadow beyond 20 m, `shadowProxy(mesh)` draws a few-triangle stand-in into the shadow maps only. Small casters are skipped by themselves. `low` has one cascade, 34 m deep. Culling uses a mesh's bounds, so split merged places if you want parts culled; `frustumCulled = false` turns all of it off.
- **Contact map** (`contact.ts`): `contactAt(x, z)` gives [shade, moss, litter] around every base, for scattering; `stampContact(x, z, r)` and `stampContactBox(...)` add to it; `CONTACT_GLSL` reads it in shaders. Trees are in it from the first call, colliders after the first frame. Shade and forest litter are drawn. Thinning grass at trunks and wide stains lost blind comparisons, so the visible effect is deliberately slight until flora scatters by it.
- **Lake mist** (`mist.ts`): dawn only, won its blind comparison. The same mist in Hushwood, Lamplight Hollow and on the terraces did not, and is left out.
- Merged or huge meshes with their own vertex shader (sky dome) must set `userData.lod = false`: automatic LOD cut a black wedge out of the sky.
- Custom shaders: `groundcolor.ts` (soil colour, grass cover), `gi.ts` (`giUniforms`, `GI_GLSL`), `atmos.ts` (`atmosUniform`, `ATMOS_GLSL`: `cloudShade`, `applyAir`), `water.ts` (`ripple(x, z, strength)`).
- Set `object.userData.noReflect = true` on grass, small props and particles so the lake mirror skips them.
- Sun and sky are HDR; the pipeline tone maps. Emissive above about 1 blooms.
- **Silver Thread's gorge** (`GORGE` in layout.ts): `GORGE.at(r, t)` gives x,z along it. Heights at every landmark, all 566 path points, home and the village are unchanged. The forest is grown on the ground as it was before the cut (`gorge.ts`, `beforeGorge`), because the seeded growth would otherwise replant the whole valley. **Do the same for any later change to heights**: wrap seeded placement in `beforeGorge` or everything moves.
- **Ground moved (before that):** the rim, plateau cliff and open hills are now eroded (`src/world/erosion.ts`, made by `tools/erode.mjs`). Paths, landmark flats and shores did not move. Veil Falls now lands in a plunge pool (`PLUNGE` in layout.ts, centre 127,-115, radius about 7.5) that joins the lake, so the `falls` point of interest is over water: place things on its banks, not at its centre.

## Full judge round 9 (after flora's crowns): 6.5, not a pass
Light 7, colour 7, depth and composition 6, plants 7.5, water 6.5, sky 6, rock and mountains 5, night 7.5, style 7. Worst views: behind the village, and the random spot (-150,-44); best: the meadow at 16:00.
Its five, in order: rock and mountains rebuilt (large planes, broken silhouettes, strata, scree, no cell-crack pattern); midday with the light of the late afternoon; ground varied, a real beach; cheap assets out (thatch, white sheeted lumps, berries, poppies, boulders); distance grouped into colour masses, long reflections.

**Mountains, two attempts, neither shipped.** Ledges as loose shells over steep slopes, and stepped rock in the height grid with shade in the gullies: each lost 5 of 5 blind pairs to what is on main (first: old 5.4, new 4.3; second: old 5.2, new 4.1). What the judge asks for: separate thick cliff meshes, 3 to 5 buttresses a massif; three value groups; a crisp grass edge with scree and boulders; side projection against stretching on the domes.

**Low quality at the start.** The production boot counts about 1.45M triangles at home, 18.4 h, and falls as explore's coarse levels arrive (0.92M after 130 frames, queue still busy); `tools/cost.mjs` with the queue empty: 0.55M.

## The wagon (src/travel)

**Looks closed at 6.1 of 10, not a pass** (round 4; table in `docs/refs/travel.md`). Newest version not judged. Medium is tight in the village: 2.17M of 2.2M.
First playable: sixteen stops with bell posts, call, ride, doze, pay. Rules and references in `docs/refs/travel.md`. The capybara is ours (`capybara.ts`, with critters' sdf and fur). Lines are placeholders until shop writes them. First blind player: home to the lavender and back without walking in 16 commands; clarity 7, convenience 9, charm 9, camera 5. The camera, the vanishing passenger, the bell's answer, refunds and the list were changed afterwards; not yet judged again. Known: two trunks near (-16,64) leave it about 0.2 m short on each side.

**26 December, after judge round 5 and a blind player.** Judge (stills, blind): composition 6, ground 5, plants 5.5, light 6, interest 5, style 5.5. It does not pass. Blind player of the kite story: finished it, something to do 9, understood 8, worth doing 9, looks 8, not boring 9. Fixed from both: the edge path ends at the white bay with a bench; long and bitten grass in drifts on the far slopes; Kite Down's board can be read from both sides; the cheese cellar has a roof that bears one (one fell in from the slope behind and stood among the cheeses with the door locked; `node src/world/dev/reddoor.mjs` now walks at it from seven sides); no word about falling off the edge after a ride in the basket; the tide's edge on the Long Flats runs out thin instead of ending in corners, and less glare on the shallows. Open: an open lit door at the lighthouse, somebody at the first notice board, drifts for the red spikes (flora), the hoops say neither how many nor when they end (activities).

**Elderwood's first sight.** The pass road bends at (-316, -42) and runs straight at the Stone Face, 240 m off; `rideAt` in districts.ts keeps the trees out of the line, `ride.ts` the undergrowth where it would stand in the view. Check the line with the plan: ground lets one see from height 66 upwards all the way from (-292, -20). Wants from explore: the face 1.6 times as large and turned to 0.4.

**Far shore, lighthouse, first board (26 December).** The far ranges were lit by a slope map of the raw heights, while the wide country squeezes and cuts those heights afterwards; the map is now taken from the finished shapes (about 140 ms at loading). The coast beyond the edge has headlands with cliffs and a ledge. The lighthouse road came to the tower's back; it now goes round by the stair and the garden wall and ends between the two doors. Tansy reads at the first board from 7 to 19:30 (`reader.ts`, `node src/world/dev/reader.mjs`), knows how far one is with the kite story and says what is next.

**What the hills hide is not drawn (26 December).** `src/world/wide/veil.ts` asks of every object in the world whether the land stands between it and the eye, and takes it off the drawing layer if so (`visible` stays with its owner). The lake's mirror is not painted when the lake cannot be seen. `node src/world/dev/veil.mjs` compares 126 views with and without it: one pixel of 129,600 differs at the most. Elderwood with its forest standing, 1280 x 720: high (-430,-94) looking east 2.46M triangles / 235 calls; medium there 1.81M / 212, medium in the gorge (-586,-206) 1.47M / 210. Views in the valley lose up to a third of their calls. Not hidden: BatchedMesh, instances whose buffer changes, meshes with `frustumCulled = false`. Whoever clones a mesh out of the scene from afar should check its layer 0. Earlier Elderwood numbers of mine (1.99M, 1.87M) were taken without the trees and do not count.

**Arriving in Elderwood.** At a run (8.5 m/s) along the pass road everything within 74 m stands at every point, measured at medium. After a leap: 40 m full after 0.7 s, 80 m after about 3 s (this machine, which is slow and was busy).

**Railings outside the valley (26 December).** `src/world/wide/guard.ts` sets a fence wherever a road of an open land runs beside a drop, found from the ground itself; the Whitecap road above the valley had 3 to 5 m falls with nothing beside them. A fence stands above the red door. Checks: `node tools/everyrail.mjs 0|1|2 wide` (305 lengths, none run through) and the new `node src/world/dev/edges.mjs` (every floor and 12.7 km of road, runs at each edge without a rail). Left open, all in explore's files: the drowned stair's ring (1.9 m) and tower sill (5.7 m), the Tide Mirror's steps (1.6 m), the wreck's deck (2.4 m).

**Elderwood's floor and the pass banks (26 December).** Bare soil there is dark umber with short straight needles from where the old forest begins (it was orange road earth in the whole pass). The pass cut has shelves, slumps and moss humps (`wild` in `tools/wide.mjs`). Pictures: `docs/media/elderwood-first-sight.jpg`, `-gorge.jpg`, `-plain-spot.jpg`.

**Snow Cross, the ground and the chair (26 December), behind `?wide=all`.** Three runs from the Long Slide (-114,-606, height 124) to the run-out by the hamlet (-44,-424, height 58.4): blue 306 m, never steeper than 0.23, groomed 18 m wide; red 207 m with rollers, 14 m wide; black 291 m along a ridge with a wind-lip about 98 m down, 12 m wide. Level frozen tarn, about 58 m across, round (30,-462) at height 57.4. `RUNS`, `runCurves`, `runAt(x, z, out?)` (metres inside the groomed edge, which run, how far down), `TARN`, `tarnAt(x, z)` (metres from the shore) and `CHAIR` in `src/world/wide/plan.ts`. The chair (`snowcross.ts`) runs without stopping, slowly at the stations, about 80 s up; a jump lets go of it anywhere. Check: `node src/world/dev/snowcross.mjs`. The Frozen Tarn, the Long Slide and the Hot Cabin have moved for it. Not there yet: hamlet, trees between the runs, ice and snow as materials, anything to do between the runs.

**The Root Arch (26 December), behind `?wide=all`** (`src/world/wide/rootgate.ts`): two roots across the pass road into Elderwood with a gate of bent wood. It opens by itself once `forestStands(-300, -30)`, and after 9 s near it in any case; from inside it always opens. Check: `node src/world/dev/rootgate.mjs` (through in 2.4 s with the giants standing, 11.1 s without them, 2.3 s from inside). It has no sound of its own yet (it borrows `rustle`).

**Cost at (-430,-94), whole turn, all lands open, 10 h, trees sown:** high 1.99 to 2.47M triangles, at most 218 calls; medium 1.33 to 1.77M; low 0.56 to 1.10M, over the 1M limit only to the north-east, where `place:thread` alone is 256,000.

## Snow, ice and aurora (26 December, afternoon)
- **Snow** (`terrain.ts` SNOW_LIGHT, `snowSkin`, `glint`): cream in the sun, blue-violet turned away; the eye narrows on it (`daylight.ts` `bright`). Glitter lies fixed in the world.
- **How it lies** (`snowSkin`, `snowRipple` in `terrain.ts`; `snowlie.ts` round the hamlet): round swells, ripples only in patches on open slopes that face the wind, hollows and drifts at walls, collars at poles, trodden lanes from door to door. The map is drawn from `HOUSES` and `LAMPS`; a new house needs its lane in `lanes()`. Pictures: `docs/media/snowcross*-before-after.jpg`.
- Near the feet: fine grain and more flakes; a paw in snow also presses a soft hole round itself (`press('paw')` in `prints.ts`).
- **Things made of snow** (`snowstuff.ts`): `snowStuff({ packed, lumps })` is a material like the ground's snow; its grain rolls with the thing. The ground takes its glitter and light from the same file. Picture: `docs/media/snow-stuff.jpg`.
- **Sand** close by is grain now, with single dark and pale grains and a few shells, most of them near the last tide line; the soil texture's clods and chips no longer show where the ground is sandy. Picture: `docs/media/sand-before-after.jpg`.
- The cyan snow at 21 h was the aurora's light on the land, seen facing away from the curtains: less than half as strong now.
- **Tracks and powder** (`snowplay.ts`): `track('ski' | 'board' | 'sledge', x, z, x2, z2, edge)`, `spray(x, y, z, dx, dz, amount)`. 4000 strokes are remembered and pressed again when one comes back; not in the save.
- **Ice** (`ice.ts`): both tarns. `onIce(x, z)`, `skate(x, z, x2, z2, press)`; lines are in the save, half a minute of snowfall covers them.
- **Aurora** (`aurora.ts`): `auroraTonight()` 0, 1, 2 (a great one), from the morning on, for whoever speaks of it. One night in four, never two running; after two nights in Whitecap without it, the third has it.
- The judge gave aurora 5.5, ice 6.5, snow 6.5; the curtains, the hero's reflection and the blue in the shade were made anew after that and have not been judged again. Open: the bare steep bank at the small tarn, snow on rocks, track rims in shade.

**Snow Cross, the hamlet (26 December), behind `?wide=all`** (`src/world/wide/hamlet.ts`): five red cabins (one with the baker's hatch, a bun a day), the ski hut beside the rack's place (-62,-412), warm windows at every hour, smoke, 17 lamps (round the crossing and down one side of the blue run), a snow person to finish in four steps. Run poles are taller and carry flags. Steep ground in Whitecap is grey rock in beds with snow on its ledges, no longer brown earth. Checked: every door and the hatch answer, nobody walks through a wall from four sides, no lamp stands on a run. Cost at (-44,-430), whole turn, medium: at most 1.11M triangles, 140 calls. The cabins cannot be entered.

**Elderwood's small things (26 December), behind `?wide=all`** (`src/world/wide/oldwood.ts`): seven hollow trunks that each keep one note of the Root Loom, 14 dead trunks with fungus shelves to jump up by and a lamp on top, some twenty great ferns that unroll and lift one 8 m. Check: `node src/world/dev/oldwood.mjs [hollow|shelves|fern]`. tools/bare.mjs, before the last small move of places: nothing to do within 40 m 65 % (was 95 %), five of 13 ways over 25 s (was nine), the longest on a road 31 s (was 117 s). Not yet enough: the valley has 20 %.

**Snow Cross can open by itself (26 December).** `SNOW_OPEN` in `src/world/lands.ts` (still off; `?wide=snow` tries it out). `crossAt(x, z)` in plan.ts is the line round the district; on it stands a bank of drifted snow with firs, 4 to 7 m high, notched where a road leaves, and there the road is barred with a notice. Flooded from the pass: hamlet, hut, tarn and the top of the chair can be reached, the Hot Cabin, the Orrery, the White Firs and Elderwood cannot. Small things (`whitehare.ts`): a white hare followed by its tracks through eight holes, seven icicles that hold a scale, a summit bell with an echo, a fire on the pass, the Cold Door. Skis and board stay on for the chair (`ride(ctx, down, worn)`). Checks: `node src/world/dev/snowsmall.mjs`, `node src/world/dev/snowcross.mjs`. `PARAMS='&wide=snow' node tools/bare.mjs lands=whitecap open=1`: nothing to do within 40 m 37 % (valley 20 %; skiing, gates and lanterns are not counted), one of seven ways over 25 s.
