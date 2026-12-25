# Fishing
Folder `src/fish`. Read `docs/refs/fishing.md` first.
- **Works:** the rods by the river and on the bridge ("Fish here"), aim, hold and let go to cast, nibbles, bite, playing the fish, the catch in the paws, let go or keep. Three kinds: roach, perch, tench. Records in `log.ts` (save slice `fish`). Fish are items (category `fish`) and can be sold.
- **For others:** `fishLog`, `FISH`, `fishModel(id, cm)`, `swim(model, t, speed)` from `src/fish/index.ts`. A place adds a rod with `rodSpots.push(...)` from `src/fish/spots.ts`.
- **Looking at fish without the game:** `node src/fish/dev/sheet.mjs out "?id=fish-perch&yaw=0.6"`.
- **Next:** the other kinds and finds, more rods, Marlow's rod and letter, sounds of its own, simple way in Settings, judge.
