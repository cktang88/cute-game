# Queue (director owns this file)

Status per stream lives in docs/status/. Every part is judged against real references (docs/JUDGING.md). P0 blocks a playable game, P1 makes it special, P2 is polish.

| # | Pri | Stream | Work | State |
|---|---|---|---|---|
| 1 | P0 | core | Map layout, contracts, boot, test harness | done |
| 2 | P0 | world | Terrain, water, falls, sky, day/night, light, post | building |
| 3 | P0 | flora | Grass, trees, flowers, bushes, rocks, wind | building |
| 4 | P0 | critters | Player body, fur, animation, controller, camera, customisation, 12 species | building |
| 5 | P0 | gather | Item models, gathering, mining, farming | building |
| 6 | P0 | explore | 16 landmarks, map that uncovers, wildlife, secrets | building |
| 7 | P0 | house | Interior, furniture, decorating, paintings, expansion | building |
| 8 | P0 | shop | Villagers, dialogue, jewelry bench, stall, customers | building |
| 9 | P0 | ui | HUD, bag, dialogue, journal, sound and music | building |
| 10 | P0 | director | Integration pass, performance pass | waiting on 2-9 |
| 11 | P0 | director | Playtest judges: full playthrough, visual, adult-taste | waiting on 10 |
| 12 | P1 | director | Fix round from playtests | waiting on 11 |
| 13 | P1 | explore | 5 to 8 optional environmental puzzles (see DESIGN.md) | queued to explore |
| 14 | P0 | world | Global illumination shared by all materials (src/world/gi.ts), erosion-based terrain | queued to world |
| 15 | P0 | flora | Grown trees, ecological forest generation | queued to flora |
| 16 | P2 | later | More biomes, multiplayer visits, fishing | not started |
