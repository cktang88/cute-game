# Queue (director owns this file)

**16:00 UTC, round 9**: every check passes (d0747b0). Three requests from the owner lead the queue: cuter animals, brighter nights, a plot where helping people mends the valley; and a developer mode (rows 47 to 50).

Status per stream lives in docs/status/. Every part is judged against real references (docs/JUDGING.md). P0 blocks a playable game, P1 makes it special, P2 is polish.

| # | Pri | Stream | Work | State |
|---|---|---|---|---|
| 1 | P0 | core | Map layout, contracts, boot, test harness | done |
| 2 | P0 | world | Terrain, water, falls, sky, light, post: complete, judged 5.5 to 6.5. Shadow, mirror and load cost now; art again after flora, crowns and critters | building |
| 3 | P0 | flora | Grass, trees, flowers, bushes, rocks, wind | close-up plants in; grass clearing next |
| 4 | P0 | critters | Player body, fur, animation, controller, camera, customisation, 12 species | features in; faces, camera, villager cost next |
| 5 | P0 | gather | Item models, gathering, mining, farming: playable, 23 of 23 play checks pass; art 5.5 to 7.5. Cost first, then a lusher garden and deeper gems | features in, judged 5.5 to 7.5; two fixes, then wait for playtest |
| 6 | P0 | explore | 16 landmarks, map, wildlife, puzzles, plus skyline landmarks and waymarks the owner asked for (92.7% of land sees one): complete, judged 6. New landmarks not judged | building |
| 7 | P0 | house | Interior, furniture, decorating, paintings, expansion | features in, paused until playtest |
| 8 | P0 | shop | Villagers, dialogue, jewelry bench, stall, customers | features in, judged 5.5 to 7; waits for playtest |
| 9 | P0 | ui | HUD, bag, dialogue, journal, sound and music | features in, judged 6.8; portraits next |
| 10 | P0 | director | Integration pass, performance pass | waiting on 2-9 |
| 11 | P0 | director | Playtest judges: full playthrough, visual, adult-taste | third running |
| 12 | P1 | director | Fix round from playtests | waiting on 11 |
| 13 | P1 | explore | 5 to 8 optional environmental puzzles (see DESIGN.md) | queued to explore |
| 14 | P0 | world | Global illumination shared by all materials (src/world/gi.ts), erosion-based terrain | queued to world |
| 15 | P0 | flora | Grown trees, ecological forest generation | queued to flora |
| 16 | P0 | all | Triangle limits in docs/RENDERING-PLAN.md. 07:20: worst spot low 0.91M (started at 3.78M, limit 1.0M), high 3.39M (started at 7.80M, limit 3.5M). Keep it there: `node tools/cost.mjs low --gate` | met, hold |
| 17 | P0 | director | Trample map with tests | done |
| 18 | P1 | world, flora, critters | docs/RENDERING-PLAN.md, from the owner's rendering study | queued |
| 19 | P0 | crowns (new) | New tree crown and trunk technique; old one failed five judges at 5 to 6.5 | in, judged 5 to 6.5; roots and petals, then stop |
| 20 | P0 | flora | Real geometry for close-up ferns, flowers and leaves; value grouping | first version in, not judged as a set |
| 21 | P1 | ui | Items as flat prints so the notebook has one art style (round 6 scored lower: 6.5) | done, 320 items converted; portraits next |
| 22 | P1 | house | Four houses, all furnished; Bramble 6.0, others 6.3, best rooms 7 to 7.5. Paused until the full playtest, except dashed lines on panelling | paused |
| 23 | P1 | explore | House exterior in the valley matches the chosen house | done |
| 24 | P1 | critters | Fur outline locks done and preferred blind 4 of 4. Next: hero cost, then a body of its own for each species | body per species waits for the owner |
| 25 | P0 | owner, director | Real frame rate: press ` or F3 in the game and report the numbers | waiting for owner |
| 26 | P2 | later | More biomes, multiplayer visits | not started |
| 27 | P0 | ui | Panels scroll and keep their main button visible at every window size; test at four sizes | done |
| 28 | P0 | ui | Purse shows the right amount after Continue; Space cuts gems | done |
| 29 | P0 | ui | Accepted wants appear in Intentions; hint where ingredients were found | done |
| 30 | P0 | gather | Actions act on the thing the prompt names; hint F for seeds; arbour post hides the player | done |
| 31 | P0 | house | Painting thumbnails face the viewer; decorating view shadows; purse and ceremony after buying a room | done |
| 32 | P1 | explore | Sluices show their state; forgiving grotto crystals; walk the untried puzzles | done |
| 33 | P1 | shop | Rarer filler lines; gentler jewel income from day 3 | done |
| 34 | P0 | world | Forest floor texture reads as a print; characters dark at night | done; water, midday light and lawns next |
| 35 | P0 | explore | Puzzles: stones readable and reacting, grotto not solved by accident, aqueduct without the answer beside it, chess with a choice, rewards that change something | done: aqueduct 8, chess 7.5, stones 7, grotto 7 |
| 36 | P0 | shop | No scene ever replays; lines about events check the event; one story step a day per villager | done; rhythm rewrite of idle lines |
| 37 | P0 | shop, director | A story thread after the first sale (docs/refs/story.md first), always one current wish in Intentions | done; judged in play by the third playthrough |
| 38 | P1 | explore | Kite Overlook view and telescope; no trees in the hot springs; gorge place card; way to the sunflower | done |
| 39 | P1 | ui | Phone dialogue, sliders by keyboard, names on journal tabs, correct controls list, pop-ups off the prompt | done |
| 40 | P1 | house | Room building always visible, day and night, all four houses; kitchen haze; cellar camera | done |
| 41 | P1 | world | Rock with real ledges, water, midday light, moon side at night | rock 6.5, water, night done; light pools, shore, clouds next |
| 42 | P0 | critters | Follow camera composes the picture; hero fur from behind; villagers' 3D faces as adult as their portraits | camera and faces done; fur from behind no better, separate bodies wait for the owner |
| 43 | P0 | flora, world | Calmer greens, light in pools, flower drifts instead of confetti, village flower spikes replaced, turf to the path edges | done; mornings brighter next (world) |
| 44 | P1 | crowns | New far and middle tree outlines, silhouettes judged first | in, trees 5.5; stopped until the next whole-game judge |
| 45 | P2 | explore, gather | Raised moss on built stone, round house dressed, lake path post, smaller fruit | done |
| 46 | P0 | world, shop | Dusk 18:30 to 21:00 beautiful and readable; warm pools of light on the green for the Long Evening | done |
| 47 | P0 | critters | Owner: the animals are not cute yet. docs/refs/cuteness.md, ten changes, all twelve judged with tools/lineup.mjs until each is 8+ | building |
| 48 | P0 | world, flora, explore | Owner: nights bright, cozy and cute. docs/refs/night.md, targets and gates | building |
| 49 | P0 | shop (lead), explore, gather, critters, ui | Owner: quests help people, puzzles mend the world, all of it one plot. docs/refs/valley-mends.md, shared state in src/core/valley.ts | building |
| 50 | P0 | ui (panel), everybody (entries) | Owner: developer mode in Settings: go anywhere, reset puzzles, try farming, any item, jewelry, house. src/core/dev.ts | building |
| 51 | P0 | shop, house, explore, critters | Third playthrough: story 8, writing 9, economy 4, puzzles 6, camera 5; ten faults assigned | building |
| 52 | P0 | cafe (new), shop, gather, house | Owner: a café with coffee, matcha and baking; a full craft with latte art, or hire a neighbour to run it. docs/refs/cafe.md | building |
| 53 | P0 | audio (new) | Owner: the best free music, analysed to fit each scene, 5+ tracks with a theme, plus effects and wilderness ambience. docs/refs/music.md | building |
| 54 | P0 | critters (lead), explore, ui | Owner: moving feels good. Camera stays behind, kinder jumps, climbing edges, jump off every bridge, umbrella with an updraft on Shift, collision boxes swept | building |
| 55 | P0 | shop (content), ui, explore, everybody | Owner: always clear where to go and what to do. Letters, marks on the maps, own pins, plain steps at every site. docs/refs/guidance.md, src/core/leads.ts | building |
| 56 | P0 | gather, ui | Owner: gardening glitchy. The mouse chooses any square, seeds always in sight, no carrots by default, one press one square | building |
| 57 | P0 | flora, gather, explore | Owner: what looks pickable is pickable: scattered flowers and mushrooms too, each with a use | building |
| 58 | P1 | fishing (former crowns session) | Owner: every fishing rod works. Casting, bites, about 14 fish, notes page, aquarium, letter from Marlow | building |
| 59 | P0 | critters | Owner: the hero sometimes runs backwards. Never may. Known: the back-step before a near pick (player.ts act). Test: tools/facing.mjs | building |
| 60 | P0 | shop, cafe | Owner: talks break off ("I have something for you" and they leave). Presents, orders and services stay inside the conversation; every reply tested | done |
| 61 | P0 | audio, ui, house | Owner: more and better music. 45 pieces or more, melodic and warm, shorter rests, songbook with hearts and skip | done |
| 62 | P0 | critters (central), explore, house | Owner: sits the right way round, faces what it uses (benches, striking stones). Turn towards every interactable, act for each, measured | done |
| 63 | P0 | activities (cafe session), explore | Owner: board the balloon, fly kites, and every place has an activity of its own. docs/refs/activities.md, src/play | building: kite, rowing, swing, balloon, wagon done; Tuesday door next |
| 64 | P0 | shop (leads), activities, ui, explore | Owner: the door that says Tuesday. Weekdays on screen (src/core/week.ts, day 1 is a Monday); the door opens on Tuesdays; no text that sounds like a clue and is not | building |
| 65 | P0 | explore | Owner: nobody falls off a staircase; railings hold everywhere. kit.ts rail(), tools/rails.mjs. The Old Mother is done | done |
| 66 | P1 | gather, flora | Owner: rare wild varieties (giant strawberry, glowing mushrooms), found by eye | building: 34 kinds modelled |
| 67 | P1 | ui (hold B), world (wagon and bell posts), activities (balloon home) | Owner: fast travel | done in the valley; new lands with 79 |
| 68 | P1 | director | Owner: a much better README with pictures and moving pictures | done |
| 69 | P0 | house (lead), ui, explore | Owner: the four homes: obvious how to switch, at any time; each keeps its own furniture; four real fronts outside | done |
| 70 | P0 | critters, house | Owner: indoors the camera never goes through a wall; only the inside is seen. Sweep of every spot must show 0 | done |
| 71 | P1 | shop, ui, house, cafe | Owner: whatever is locked says how to unlock it, on hover, focus and tap; jewelry forms first | done |
| 72 | P1 | shop, ui, house | Owner: a copy of every piece of jewelry you make stays in your collection, to look at any time, while the original is sold | building |
| 73 | P1 | jewelry (new session) | Owner: many more designs, forms and sizes of jewelry from many cultures; every part connected, nothing floating, proven by a test | building: 55 designs, worn views judged low |
| 74 | P1 | baking (new session) | Owner: lots of fruit to pick, all kinds of bread and baked goods from it, and sell them | building: fruit still 4 of 10 |
| 75 | P0 | café craft (new session) | Owner: coffee and baking far too slow (valley no longer drawn behind: done), steps that make sense (whisk, real milk), cinematic shots, more drinks, more latte art | building: speed, matcha and milk, seven drinks done; latte art open |
| 76 | P0 | gather | Owner: choose from the whole wheel at every planting; nothing is planted by itself | done |
| 77 | P1 | gather, world | Owner: the market barrow must explain itself: who takes it, when, what it pays | done |
| 78 | P0 | director | Owner: gets motion sick. Steady camera by default, slow follow, no zoom or bounce, fewer leaps at walls, field of view (tools/comfort.mjs). To be confirmed by the owner | in the owner's preview, waiting for their word |
| 79 | P0 | world (lead), everyone | Owner: map about four times bigger, six new lands that make sense beside each other, one larger scheme: docs/refs/wide-country.md | building: landAt, lighthouse, drowned stair, Tide Mirror, lantern crabs |
| 80 | P0 | world, activities, ui | Owner: finish fast travel: wagon, balloon, hold B, and pick a place on the map; then the same in every new land | done in the valley |
| 81 | Owner: "rocks and cliffs look so terrible": stone kit, stacked cliffs, turf caps, boulders, far mountains, after docs/refs/cliffs.md | rocks session | Veil Falls rebuilt and in the owner's preview; then mountains, chalk, loose rocks |
| 82 | Owner: "do a bugfixing pass, make sure it all works": every feature played by hand on fresh and old saves, no new features meanwhile | everybody, and a tester session | first round done by most, about 40 faults fixed; list in docs/bugs.md |
| 83 | Owner: review every region: many things to do, joined in threads, some to the larger world; lands bigger (1536 m); snow not just white, desert not just tan; snow prints: docs/refs/regions.md | wide country leads, everybody | 1536 m map on by default, Saltings open in the owner's preview, prints sink in; districts and threads to come |
