# Queue (director owns this file)

**08:45 UTC, round 4:** types, smoke, production build, 23 gather checks and trample tests pass on 76605ee; triangles within limits (worst low 0.77M, high 2.84M). First full playthrough done: an adult would play a second hour once the interface bugs are fixed. Writing 9, jewelry design 9, pace, gathering, house, exploring 8, farming 7, camera 6, clarity 5. Its bugs are items 27 to 33 and come before art. No part has passed its art judge yet (8 needed).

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
| 11 | P0 | director | Playtest judges: full playthrough, visual, adult-taste | first playthrough done; second after items 27 to 33 |
| 12 | P1 | director | Fix round from playtests | waiting on 11 |
| 13 | P1 | explore | 5 to 8 optional environmental puzzles (see DESIGN.md) | queued to explore |
| 14 | P0 | world | Global illumination shared by all materials (src/world/gi.ts), erosion-based terrain | queued to world |
| 15 | P0 | flora | Grown trees, ecological forest generation | queued to flora |
| 16 | P0 | all | Triangle limits in docs/RENDERING-PLAN.md. 07:20: worst spot low 0.91M (started at 3.78M, limit 1.0M), high 3.39M (started at 7.80M, limit 3.5M). Keep it there: `node tools/cost.mjs low --gate` | met, hold |
| 17 | P0 | director | Trample map with tests | done |
| 18 | P1 | world, flora, critters | docs/RENDERING-PLAN.md, from the owner's rendering study | queued |
| 19 | P0 | crowns (new) | New tree crown and trunk technique; old one failed five judges at 5 to 6.5 | building |
| 20 | P0 | flora | Real geometry for close-up ferns, flowers and leaves; value grouping | first version in, not judged as a set |
| 21 | P1 | ui | Items as flat prints so the notebook has one art style (round 6 scored lower: 6.5) | done, 320 items converted; portraits next |
| 22 | P1 | house | Four houses, all furnished; Bramble 6.0, others 6.3, best rooms 7 to 7.5. Paused until the full playtest, except dashed lines on panelling | paused |
| 23 | P1 | explore | House exterior in the valley matches the chosen house | queued |
| 24 | P1 | critters | Fur outline locks done and preferred blind 4 of 4. Next: hero cost, then a body of its own for each species | body per species waits for the owner |
| 25 | P0 | owner, director | Real frame rate: press ` or F3 in the game and report the numbers | waiting for owner |
| 26 | P2 | later | More biomes, multiplayer visits, fishing | not started |
| 27 | P0 | ui | Panels scroll and keep their main button visible at every window size; test at four sizes | building |
| 28 | P0 | ui | Purse shows the right amount after Continue; Space cuts gems | building |
| 29 | P0 | ui | Accepted wants appear in Intentions; hint where ingredients were found | building |
| 30 | P0 | gather | Actions act on the thing the prompt names; hint F for seeds; arbour post hides the player | building |
| 31 | P0 | house | Painting thumbnails face the viewer; decorating view shadows; purse and ceremony after buying a room | building |
| 32 | P1 | explore | Sluices show their state; forgiving grotto crystals; walk the untried puzzles | building |
| 33 | P1 | shop | Rarer filler lines; gentler jewel income from day 3 | building |
| 34 | P0 | world | Forest floor texture reads as a print; characters dark at night | building |
