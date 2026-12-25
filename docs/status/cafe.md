# Café

**Playable now** (developer mode, Cafe):
- *A coffee, from the beans*: grind into the basket, level with a finger, lean on the tamper, turn it home, pull the lever, stop when it looks right, taste it in words, steam the milk, pour it. "Just make it" at every step.
- *Milk under the steam*: the tip at the surface lets air in and the milk rises, so the jug has to follow it down; deeper it turns and the bubbles fold away. How it came out changes the pour.
- *The cup*: only the pour. Hold to pour, wiggle for leaves, right button or Space lifts the jug to draw a line through. The cup then turns round to whoever will drink it. Silk, thin or stiff milk; matcha.

**How it works:** `cup/sim.ts` is the fluid (exact source flow in a disc plus a small Navier-Stokes grid), `cup/stage.ts` the cup, `cup/pour.ts` the pouring, `cup/hands.ts` known pours for hired neighbours and tests; `bar/shot.ts` how a shot runs and tastes, `bar/scene.ts` basket and machine, `bar/pull.ts` the steps; `bar/milk.ts` how milk takes air and heat, `bar/steam.ts` the steaming; `counter.ts` the one panel they share.

**Check:** `node src/cafe/dev/cups.mjs` (bare patterns, as the drinker sees them), `stage.mjs` (dressed; `PAGE=bar` for the machine), `play.mjs pour|milk|coffee|auto` (in the game, as a player).

**Judged** (fresh hostile judge each time, beside photographs; the bar is 8):
| | fern | tulip | heart | surface | cup | jug, stream | paws | light | composition | basket | machine | shot |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 7 | | 3 | 5 | 5 | 5 | 3 | 4 | 4 | | | |
| 2 | 5 | 3 | 2 | 5 | 6 | 4 | 5 | 6 | 5 | 5 | 4 | 3 |
| 3 | 7.5 | 7 | 5 | 6 | 6.5 | 4 | 5 | 5.5 | 6 | 6 | 4.5 | 5 |

Round 3 also gave the swan 5 and a player's own pour 3.5. The photographs won every pair each time. After round 3: jug, stream and grip rebuilt, tan threads inside the milk, real reflections, new heart and swan, thinner milk from a quick wrist, a steadier last line, names that say what was drawn. Not judged since.

**Not verified:** speed on a real graphics card (only a software renderer here); no person or blind player has tried it.

**Next:** judge again; matcha; then opening the tearoom (outside by explore, room by house), customers, hiring, money; baking.
