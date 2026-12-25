# Fishing
Folder `src/fish`. Read `docs/refs/fishing.md` first.
- **Works:** five rods ("Fish here": river, bridge, lake shore, below the falls, end of the pier) and your own from Marlow at any water deep enough ("Cast your line"). Aim, hold and let go to cast, nibbles, bite, playing the fish, the catch in the paws, let go or keep. Fifteen kinds by water and hour, three of them rare; a boot, bottles with notes, stones in the mud. Records in `log.ts` (save slice `fish`). Fish are items (category `fish`) and can be sold. Lead `fishing` in `lead.ts`, the words are in `src/shop/fish.ts`.
- **Test:** `node src/fish/dev/test.mjs` (every rod, every kind, clumsy hands, the simple way, own rod, lead, save; about 9 minutes).
- **For others:** `fishLog`, `FISH`, `fishModel(id, cm)`, `swim(model, t, speed)` from `src/fish/index.ts`. A place adds a rod with `rodSpots.push(...)` from `src/fish/spots.ts`.
- **Looking at fish without the game:** `node src/fish/dev/sheet.mjs out "?id=fish-perch&yaw=0.6"`.
- **Not there:** a rod at the springs (their pools are not deep water), weather and seasons (the game has none).
- **Next:** judge, blind player, pad, touch and phone; pond or tank with house; a dish at the cafe.
