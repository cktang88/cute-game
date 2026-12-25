# Café

**State (25 December):** done until the room exists. What a player can do is below; what follows here is the newest.

**The way in** (`lead.ts`): once there are 100 petals Bettony writes (one letter a morning for everybody, the main story first, a day later at most); the steps go from the notice to the first cup served, by way of the stall if petals are short. **Staying put** (`dev/stay.mjs`, real keys): nobody arrives, leaves or talks on while you are at the counter, closing time does not send a waiting guest home while you are near, Esc goes one step back (cup to counter, dough to stand to counter), nothing stays locked.

**A measured week** (`dev/week.mjs 7 6`; cups by hand cost 50 s, food put out every day, half the week with Wick; all prices stay):
| | guests a day | petals by hand | from the helper's drawer | spent on supplies | left over |
|---|---|---|---|---|---|
| alone, days 1 to 3 | 5 to 9 | 93 to 121 | 0 | 82, 34, 22 | 39, 59, 90 |
| with Wick, days 5 to 7 | 5 to 6 | 28 to 53 | 65 to 96 | 50 to 62 | 59, 65, 87 |

Day 4 was a stocking day (88 spent) with no drawer yet: 43 down. It is a scripted player, one seed, not a person. 68 lines were said, none twice (`lines.ts`: `fresh()` remembers seven days; `MORE`, `HELP_MORE` hold the extra words).

**Night** (`late.ts`, `dev/late.mjs`): from half past nine until one, at most two who cannot sleep, one at a time, for hot milk with honey, drawn in honey on the milk (14 petals). Lanterns on the tables and bulbs to the parasols (explore's `places/tearoom.ts`). Against `docs/refs/night.md`: mean L* 46 wide and 44 at a table (village gate 38 to 44, so the wide view is a little bright), p5 14 and 13 (11 to 16), chroma 27, teal 1%, detail 3.1 and 2.8 (under 3).

**Touch:** `TOUCH=1 node src/cafe/dev/play.mjs coffee|matcha 390 844`, `bake.mjs 390 844`, `tart.mjs strawberry 390 844` drive every hand step with real touches and check that buttons are big enough, apart and on the screen. All finish without errors. The honey cup was looked at on that size but not drawn by touch. No real phone has been tried.

**Blind player 4** (buns and tart, all by hand) reached every goal. Answered, not played again: a real oven round the tray and the tart, who bought which bake is said and what it earned, a guest asks for food and the stand is pointed out, the first berry of a row lies like the rest, tips inwards, shown buns match the baked ones, a bake by hand earns 2 more, rolling gets quicker with each bun. Not done: choosing the colour of a tart.

**In normal play:** the notice on the tearoom's door; take the lease for 120 petals; the terrace opens. Behind the counter: three tins (coffee, green tea, milk), filled from the bag (coffee cherries, tea leaves, oats, hazelnuts) or bought by the sack, a cup for yourself, and the sign. While it says open and you are near, neighbours walk over, sit down and order in their own words. You make it by hand, or "Make the whole cup". The cup stands on their table with your pattern in it; they sip, say something, pay and go. Nobody is ever cross, and closing the counter half way uses nothing up. `tearoom.ts` (lease, tins, guests), `orders.ts` (who asks for what, in what words; first drafts, the shop stream may correct them). In `src/shop/folk.ts` a villager can now be `busy: 'cafe'`. Test: `node src/cafe/dev/open.mjs nettle` (door to payment, with pictures). Developer mode: The tearoom.

**Help** (`help.ts`): once Bettony, Wick, Osric or Barnaby have had two cups, they can be asked for a morning, from behind the counter. The first is a favour; if they stay, they keep a third of every cup. Each has hours, a day off and one drawing of their own (poured quietly on the hidden cup, one frame at a time, once). They stand by the door, leave you the first chance at every guest, serve whoever has sat about 25 seconds, and while you are away (also overnight) sell about a cup an hour out of your tins; the petals and a note wait in the drawer. Test: `node src/cafe/dev/help.mjs`. `keep.mjs` covers the quiet cases.

**Judge round 6** (hostile, stills; b70eee4): player's coffee 5.5, player's matcha 5, mid-pour 6, paws 4, bench fern 7, tulip 5, surface 6, cup 6, light 6, basket 5, machine 7, steaming 6, powder 4.5, whisking 6, foam 6, screen 6.5. Answered since, not judged again: cup full to the brim at the end, a wider wrist, deeper lines, stream without a knob, foam that reaches the wall, finer powder, darker latte green, empty basket with holes, round mound, the arm clear of the tamper, both paws in focus.

`pastry.ts`: the stand under the window: bread (a loaf from the oven at home), buns, fruit tart, honey cake; two guests in three take one with their cup, a helper sells them too. `regulars.ts`: orders that move on at a turn in a neighbour's story (told once, then a new usual), and nine pairs who take the same table and settle something; both only after the player has heard that step of the story. Test: `dev/regulars.mjs [pair]`. While the mill is broken, flour is sold by the sack at the stand (22 petals).

A tart can be made by hand (`tart/`): press the pastry into its flutes, it bakes, then lay the fruit wherever you like by tapping or drawing rows; the stand and every slice show exactly what was laid (`C.laid`). Seven fruits. Test: `dev/tart.mjs [fruit]`.

Buns can be made by hand (`dough/scene.ts`, `dough/bake.ts`: knead, rise, roll six, take them out when the colour pleases; the stand shows that colour); tart, cake and bread are a button. Test: `dev/bake.mjs`.

Judge round 7 (last one for the picture, by the director's word): bench tulip 7, player's fern 4, mid-pour 6, surface 6.5, cup 6.5, paws 5, basket 6.5, tamping 4.5, machine 7, steaming 6, matcha powder 6, whisking 6, bowl 6.5, matcha latte 4, bakes 4 (relit since, not judged again), layout 6.5.

Blind player 2 made both drinks by hand; steaming was the hard step (now told in two stages, with how warm and how grown), pictures stand the right way up, the slip no longer covers the gauge.

`window.ts`: the room seen through the big window while the place is open (one pane, drawn with depth).

Not there yet (waiting for the room, house and explore): the door ajar, the room inside, the wall of cups.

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

## Matcha, and judge round 4

- `src/cafe/bowl/`: `tea.ts` (how powder, water and foam behave, and the words for it), `scene.ts` (bowl, sieve, kettle, whisk), `whisk.ts` (sift, water, whisk), `froth.ts` (bubbles, shared with the milk jug). `openMatcha(ctx)` in `drink.ts`: drink it as it is, or go on to steam milk and pour on green. Developer mode: Cafe, "A bowl of matcha".
- Look at it: `PAGE=bowl node src/cafe/dev/stage.mjs name '[["sift"],["water"],["half"],["foam"]]' 1200 750`. Play it: `node src/cafe/dev/play.mjs matcha` or `automatcha`. Both finish without errors.
- Round 4 (fresh hostile judge, stills only; photographs won every pair): rosetta 7.5, mid-pour 6, tulip 6.5, heart 6, swan 5.5, a player's own cup 5, surface 6, cup 6.5, jug and stream 5, paws 4.5, light 6, basket 6, machine 6, espresso 5, steaming 6 and 5. The target is 8.
- Changed since, not judged again: whiter milk with solid hearts, finer crema, a rolled jug rim, shorter fur with darker folds, whiter steamed milk, cleaner drip tray. Matcha has not been judged at all.
- Known and open: the levelling step does not read; espresso streams look like rods; no pantry use yet, so tea and milk are free.
- After that: the jug comes in from the side (`CupStage.yaw`), its milk is a level sheet cut to the inside of the jug, paws wear striped linen oversleeves, deeper crema, a swan with a head. The by-hand coffee play, steaming included, finishes without errors.
- Judge round 5 (before the changes below): rosetta 7.5, tulip 7, mid-pour 6, heart 5, swan 5, surface 6.5, cup 6.5, jug 5, paws 5.5, light 5.5, basket 6.5, machine 5, espresso 5, steaming 6, bowl 7, powder 4, tea 4, whisk 3. Rounds 4 and 5 ask for opposite things about lines in the milk; thin ones are the compromise.
- Answered since, not judged again: `cup/lens.ts` (one soft-focus lens for all three pictures: focus point, softness, sharp band), a window shining back out of the liquids, chrome group with a forked spout, whisk held from the side, crumbly powder, dark tea with bubbles where the water lands, pinpricks in the foam. The lens costs one extra full-screen pass with 33 taps; its real GPU cost is not measured.
