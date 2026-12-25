# Café

**Playable now:** developer mode, Cafe, The cup. Hold to pour, wiggle for leaves, right button or Space lifts the jug to draw a line through. "Just make it" pours one for you. Coffee or matcha; silk, thin or stiff milk.
**How it works:** `src/cafe/cup/sim.ts` is the fluid (exact source flow in a disc plus a small Navier-Stokes grid), `stage.ts` the counter, `pour.ts` the station, `hands.ts` known pours for hired neighbours and tests.
**Check:** `node src/cafe/dev/cups.mjs` (bare patterns), `stage.mjs` (dressed cup), `play.mjs` (in the game, as a player).
**Not verified:** speed on a real graphics card (only a software renderer here).
**Next:** judge the cup; grinder, machine, milk, matcha whisk; then the room.
