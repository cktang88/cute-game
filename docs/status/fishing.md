# Fishing
Folder `src/fish`. Read `docs/refs/fishing.md` first.
- **Works:** five rods ("Fish here": river, bridge, lake shore, below the falls, end of the pier) and your own from Marlow at any water deep enough ("Cast your line"). Aim, hold and let go to cast, nibbles, bite, playing the fish, the catch in the paws, let go or keep. Fifteen kinds by water and hour, three of them rare; a boot, bottles with notes, stones in the mud. Records in `log.ts` (save slice `fish`). Fish are items (category `fish`) and can be sold. Lead `fishing` in `lead.ts`, the words are in `src/shop/fish.ts`.
- **Camera:** with the steady camera or reduced motion (steady is the default) one still picture holds from cast to landing, another for the catch, with a cut between them; only somebody aiming turns it. `test.mjs` measures it: 0.000 m, 0.0000 rad, no zoom. The moving version (closer in the fight, zoom at a leap) is only for those who switch steady off.
- **The fight:** hold to reel, let go when it pulls. Holding on through a pull loses the fish (a minnow too); letting go half a second late still lands it. Boots and bottles do not pull.
- **Test:** `node src/fish/dev/test.mjs` (every rod, every kind, careless and slow hands, still lens, camera and trees, simple way, own rod, lead, save; about 12 minutes). `dev/hands.mjs touch | touch wide | pad`. `dev/cost.mjs` for frame cost. `dev/blind.mjs [x z yaw hour]` serves the game to a blind player on 127.0.0.1:8123.
- **Breaking it:** `node src/fish/dev/break.mjs [fps=20] [save=file.json] [only=rod]`, the normal page with real keys and mouse.
- **Finding the first rod:** the lead is on the maps from the first morning (without a letter until day 2), and rods glow until the first fish.
- **For others:** `fishLog`, `FISH`, `fishModel(id, cm)`, `swim(model, t, speed)`, `makeTank(ids, TANK | BOWL)` from `src/fish/index.ts`. A place adds a rod with `rodSpots.push(...)` from `src/fish/spots.ts`.
- **Looking at fish without the game:** `node src/fish/dev/sheet.mjs out "?id=fish-perch&yaw=0.6"`.
- **Judged:** five rounds, not passed. 4.6, 6, 6, 6, 6 of 10; no frame kept, nearest is the leaping perch (j3). What still holds it back: the hero's paws are round balls with patchy fur and no toes to hold with (critters), bright head at night (three poses by size and a view from the side came after the last judge), fish finish still a little lacquered.
- **Blind players:** three, all caught fish without help. Fight 3, 4, then 7; wait and bite 7, 7, 8; catch 9, 9, 9; finding the rod 4 to 5.
- **Not there:** a rod at the springs (their pools are not deep water), weather and seasons (the game has none).
- **Next:** waters of the Saltings, then of the Drowned Wood; tanks in the house (house); a dish at the cafe.
