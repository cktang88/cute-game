# Café

## Where the café stands (26 December, wrapped up on the owner's word)

Done last: quick steaming in one gesture; the steam arm that no longer goes through the jug; the second cup; pay for care; Longjing.

- **Longjing**: out of the tea tin, on the slate after three cups for others; Barnaby and Isolde ask for it. Built from photographs of the tea in its glass: a little water, three pinches of flat leaves, a wait while they drink, then the rest from high up; the leaves dance, then some hang from the surface and some stand on the floor. 20 s by hand. Poured low, they stand all the same; only the words differ. `node src/cafe/dev/longjing.mjs [quiet]`, picture `cafe-steps/longjing.jpg`.
- **Left out of it**: pressing the leaves in the warm pan; the spring at the Terraces is only in the words, nobody fetches the water yet; nobody who knows the tea has looked at it.

Open, in the order I would take it up:

- **Latte art** stopped at 7.25 of 10 from a fresh judge (target 8). Weakest: the drifter, 5.5; the swan, 6: its neck can break or miss the wing and the head. The jug hides the next dots, and jumps to the first one.
- Glass drinks were judged 6.2 (target 8) and not since; the cold jar stands before a dark wall, and stirring it shows little; a cappuccino's foam looks like a milk coffee's.
- From the blind players, not looked into: the grinder says "heaped" while part of the basket is bare; "one side still lies lower" when it looks flat; the good moment of the pull is not marked; "Do this step for me" at the sift ran on into the water; a drag to look round that begins on "Go behind the counter" opens the page; shutters look closed while the sign says open; no moment of drinking one's own cup; drinks pay little beside produce.
- Making the machine, the glass or the paw the first time still has pieces over 50 ms; the tart's press step takes 3.4 ms of script a frame.
- Never verified: a real graphics card, 60 frames a second, touch, the sounds by ear, a person's hands. No blind player has tried the new steaming or Longjing.

## Steaming, the second cup, and what care is worth (26 December)

- **Steaming is one gesture**: hold, and let go when it shines. The milk climbs the jug, turns, loses its bubbles and goes from cold white to gloss; the hiss drops to a purr; when it is ready the jug trembles and rings once. About 3.6 s of holding. The jug follows the milk by itself; the paw a little lower makes more foam, a little higher less. One line of words, never a second one. Letting go too early costs nothing: hold again.
- **The second coffee of the day** finds the coffee ground (at the last setting; "Grind it fresh" is one press) and the jug filled, the shot runs faster, and good milk goes straight on to the cup.
- Seconds of play by a scripted hand, coffee with milk (`node src/cafe/dev/second.mjs`):

| cup | beans, grind | press | pull | steam | pour | in all |
|---|---|---|---|---|---|---|
| first today | 9.2 | 1.3 | 4.6 | 3.8 | 7.4 | 29.2 |
| second | none | 1.3 | 3.7 | 4.8 | 7.4 | 19.2 |

- **Pay**: the press earns the plain price. By hand, each thing done well adds to it, every time: a sweet shot 2, silky milk 3, a named pattern 4 (18 becomes 27), and the guest says for what. A step done for you earns nothing extra.
- **The steam arm** follows photographs of real machines: a knee above the jug, the lower part steep and lying in the spout, the tip a little off the middle and under the milk. The straight one went through the jug's wall by 0.28 of its units; now there is never less than 0.06 between them. `node src/cafe/dev/wand.mjs [shots]` measures it in every frame, from the bottle to the taps. The jug comes up from straight below.
- Pictures: `cafe-steps/steaming.jpg`. Not verified: the sounds by ear, a real graphics card, a person's hand. No blind player has steamed this version yet.

## The page behind the counter (26 December)

In the order of the page at the range: who is waiting; **the same again**, one press, for the guest or for yourself; what can be made now; what is missing something, and what; then the tins. The first of each drink is always made by hand, and "the same again" puts that very cup on the table, picture and all, for the plain price and out of the same tins. A cup made by hand earns more when it is made well (see above), and only over such a one do regulars tell their stories or two of them talk; the press keeps those for later, and the page says so. `src/cafe/page.ts`, test `src/cafe/dev/page.mjs`, picture `cafe-steps/counter-page.jpg`. Not yet used by anybody who had not seen it.

## The steps, so that nobody has to guess (26 December)

- **Milk**: cold from a bottle into the jug, white beside the steel; the wand goes in, the milk turns, grows and steams harder as it warms; two taps at the end. Times are above.
- **Matcha**: scoop (two scoops from the tin), sift, water, whisk. The whisk stands beside the bowl from the start and is taken up by itself. Any movement whisks, held or not; arrow keys and Space too. A moving W shows how. "Do this step for me" shows the whisking; the first Skip goes to it, only the second ends it.
- **A row of small pictures** at the top of every drink, the present step lit (`src/cafe/rail.ts`).
- **Blind readers**: three fresh ones, twelve stills without words or buttons, shuffled: 36 of 36 steps named, both orders right each time. `BARE=1 node src/cafe/dev/steps.mjs latte|coffee` makes the stills, without `BARE` they carry the interface.
- **What they disliked, answered since** (not judged again): the milk pours off the lip instead of standing like a rod, bubbles are half as wide, powder on the scoop, ground coffee falls in crumbs, the tamper's handle is in view, crema is one hazel skin with dark threads, the label is sharp. Still open: a dashed line on the hopper's rim, no milk to be seen before the pour begins.
- **Steady camera** (`calm()` in film/cut.ts, on by default): the short cuts hold almost still (a twentieth of their way; none with reduced motion), and the bar goes from one view to the next by a cut. The sip in the garden still blends through the game's own camera.
- **Words**: every line in the café says the act first, then the charm.
- **Sounds**: ice, glass, spoon, beans and sip are the real ones now.
- **A counter that stood still on a slow machine** (`node src/cafe/dev/live.mjs`, the game's own loop, software drawing, medium, 1280x720, a coffee that makes itself). Real seconds for one second of play: 85 on the build of 25 December 23:15; now 1.4 grinding, 1.3 at the machine, 4.0 pouring the latte. It was a matter of slow frames, not an endless loop: the valley was drawn behind the counter in every frame (4270 ms each, now 430 at the machine and 1600 at the pour), and a frame never counted for more than 0.05 s of play. The valley had already been put to rest that night; now slow frames are also played in up to eight small steps with one drawing, and the picture gets smaller when three frames in a row take over 0.4 s. Single stops of 4.9 s and 2.8 s came when a picture was first shown: that is shaders. Proof (`first.mjs`): once a picture was made ready, its first drawing takes as long as its fourth and builds no program; the 1 to 3 s are all in making it ready. Pictures were already made ready on the walk to the counter, but the queue stopped when a counter opened. Now the drink's own pictures go first, also when the tearoom's sheet is read, and the queue goes on under a still clip or a resting paw, for this drink only. With everything ready (`WALK=1`) the worst frame is 0.64 s at the beans and 0.56 s at the machine. Opened at once, without any walk, the two stops are still there on this machine. Not reproduced: a stop of 590 s (longest seen in the old build: 8.5 s).
- **Holding**: Space pours the milk too, Shift or the right button lifts the jug, and a press shorter than a frame counts (`hold.mjs`).
- **Glass drinks, fourth round** (after a judge gave 5 to 6.5): the wall of the glass shows as a clear band between dark lines, full or empty; the drink ends at that wall; seven smaller cubes; browner coffee; wood instead of white sky at the bottom of clear water; the iced americano ends as one colour, and mixing no longer loses coffee.
- **Latte art: the pattern book.** Heart, layered heart, tulip, fern, swan, and "free paw" (no help, Shift lifts the jug, as before). A page is a list of small stages; dashes on the coffee show the jug's path for the present one, a dark bead runs along it at the right pace, and the words ask for one thing at a time. In a page the jug lifts itself for the line, so the line needs only "hold and draw away". The milk still makes the shape: the book pulls the paw toward the path (switch: "Steady my paw"), it does not stamp anything, and the name comes from what was done. The last cup of each kind replaces the faded picture on its page. Tests: `novice.mjs` (eight clumsy players, bare cup, 20 s each), `lesson.mjs` (the dashes), `book.mjs` (in the game), `table.mjs` (a counter to be played from a shell, for blind players).
- **Glass drinks, fifth round** (after a judge gave 5 to 6.5 again): the cortado ends in a round bowl over a clear foot; coffee and milk meet in thin upright runs; clear water without the tan slab; milk rounder and warmer.
- **Glass drinks, third round**: a garden window stands right behind them (only the jar keeps the lamp-lit wall), so light comes through; ice is clear, and glows amber in coffee; water is clear and shows the window upside down; the cortado glass has round-topped flats and a thick clear foot. Pouring on ice 800 ms a frame, very close 1373 (were 700 and 1310). Stills: cafe-steps/glass-*.jpg.
- **Tart**, same renderer: pressing the rim 508 ms a frame, script 3.4 ms (was 8.7: the whole crust was worked out again every frame, now only the stretch under the paw); the finished tart with 170 cherries 573 ms, script 1.1 ms.
- **Cost of steaming**, software renderer, 1280x660: 634 ms a frame against about 3560 for the valley; script 1.1 ms.
- **Not verified**: a real graphics card, a person's hands, touch.
- The second hostile judge of the six glass drinks also failed all six (4 to 7); its list comes after this.

## The slate, the glass and the short cuts (26 December)
**Seven new drinks:** americano, long black, iced latte, iced americano, cold brew, cortado, cappuccino. `src/cafe/menu/recipes.ts` is the whole list: what goes in, in which order, how full, what is said, when it is on the slate (by cups made for other people) and what is lacking. `menu/wishes.ts` has the neighbours' own words for them (first drafts, the shop stream may correct them). Another drink in a glass is mostly one more entry in that list.
- **The jar for cold brew** is filled behind the counter (3 cups of coffee make 6) and is ready the next morning.
- **`src/cafe/glass`**: `flow.ts` is an upright sheet of fluid (48 x 96 cells, dye 256 x 512): heavy things sink, hot thin ones stay up, ice is in the way. Layers, curtains and smoke come from that and are not drawn. `look.ts` walks each ray once through the liquid (11 steps, two nearest cubes), so coffee swallows light, milk throws it back, and the window glows through the edge. `scene.ts` is the stage, `mix.ts` the step by hand.
- **`src/cafe/film`**: `cut.ts` runs a short look from one camera to another inside any picture (`Cut.play(name, seconds, ways)`): several ways to look at each thing, whole twice, then 80 percent, and after the fifth time only every third, shorter. Any press ends it. `macro.ts` is the close lens: beans into the hopper, ground coffee raining. Cuts so far: beans or grounds, first drops, crema, coffee onto ice, the finished glass sliding in, the neighbour's first sip (in the world, `firstSip` in tearoom.ts).
- **References**: docs/refs/coffee-film.md (48 opened, 10 known from a search only, 30 photographs).

**Pace, in seconds of play** (`dev/pace.mjs`, `dev/slate.mjs`, everything making itself): coffee with milk 21.7 before the cuts, matcha 15.3, a glass alone 5 to 8; "Same again" reaches the pour in 5 s; every step has Skip. Not measured with a person's hands.
**Cost at 1280x660, software renderer** (valley at medium about 3560): glass 700, very close 1310, beans 261, grounds 174 (577 and 961 before the table was dressed); script up to 2.6 ms; no new shaders at the first look. Making the machine (64 to 115 ms) and the glass (58 ms) are each still one piece while preparing, over the 50 ms limit.
**First hostile judge (26 December): failed, all six parts**, 2 to 6 of 10. Worst: the sip showed the back of a head, streams were ribbons, ice was stone, crema had no thickness, the cortado stood in a bucket. Changed since, not judged again: the sip is seen from the side they look to, with the cup at the mouth and the interface away; thin glossy streams with a landing; clear ice; crema and foam as a band through the wall; a pressed cortado glass; coffee that hangs down into the milk; cloth, beans and a jug on the table; crockery on the shelf.
**Tests:** `dev/order.mjs` (an order from the slate to the sip, locks, the jar overnight), `dev/slate.mjs icedlatte,jar [auto|hand|key|film]`, `dev/glass.mjs latte2,americano`.
**Not verified:** a real graphics card, 60 frames a second, touch for the new steps, a blind player. Close sounds are asked for and not there: `ting`, `rustle`, `whisk` stand in.

## Speed (26 December)

`node src/cafe/dev/cost.mjs [pour,cup,bar,bowl,dough,tart|opening|parts|habits] [w] [h]` measures every picture; `node tools/closeup.mjs cup,bar medium` sets them beside the valley. Software renderer, 1280 by 660, one pixel per CSS pixel: milliseconds here only compare with each other. **No real graphics card has been tried.** One valley frame at medium, same size: 3560.

| picture | frame, before | after | part of a valley frame | script ms | calls | thousand triangles |
|---|---|---|---|---|---|---|
| pouring | 2438 | 1171 | 33% | 3.1 to 3.1 | 97 to 59 | 871 to 229 |
| cup, done | 751 | 600 | 17% | 1.8 to 1.9 | 65 to 36 | 529 to 125 |
| grinding | 487 | 354 | 10% | 8.6 to 1.8 | 57 to 59 | 153 to 103 |
| finger | 1212 | 500 | 14% | 9.9 to 2.2 | 80 to 25 | 465 to 83 |
| the shot | 573 | 364 | 10% | 1.0 to 1.8 | 78 to 45 | 203 to 66 |
| steaming | 1567 | 731 | 21% | 1.4 to 1.0 | 86 to 29 | 546 to 102 |
| sieve | 654 | 569 | 16% | 1.6 to 1.9 | 52 to 20 | 617 to 145 |
| whisk | 1438 | 705 | 20% | 2.0 to 3.3 | 48 to 19 | 430 to 97 |
| dough | 1101 | 583 | 16% | 2.2 to 3.2 | 32 to 14 | 330 to 76 |
| oven | 629 | 623 | 18% | 0.6 to 0.9 | 18 to 13 | 41 to 22 |
| tart | 870 | 687 | 19% | 1.5 to 2.7 | 32 to 14 | 325 to 70 |

Script times wander by about 1 ms between runs here. Making the pictures (cup, bar, bowl, dough, tart) held the page for 1267, 1003, 621, 321, 319 ms; now no piece holds it longer than about 70, and all of it happens while the player walks the last 40 metres to the tearoom (`prepare` in `counter.ts`). After that no step of any drink or bake meets a shader that is not compiled (`cost.mjs opening`). Opened from elsewhere without the walk, the first picture still has to wait for its shaders.

What was done: fur in one call of nine shells instead of 22 calls and 22 shaders, with the cheap light; the noise in wood, linen, tiles, crema read from one picture (`noise()`), not summed; the soft focus on a quarter of the pixels (22 looks there, 5 on the rest, was up to 75); 11-bit colour instead of half floats; the shadow map 1024 and drawn only when something moved, every other frame; the counter drawn last, so that nothing hidden is lit; at most two steps of the milk a frame; the grounds without square roots. `core/crisp.ts` decides the number of pixels; when it goes below one, `lens.ts` also takes fewer samples and a smaller shadow. Still there: the second WebGL context (the valley's own is asleep meanwhile), clearcoat (6% of a frame, measured).

**For other close-ups** (`cup/lens.ts`): `lens.fit(r, w, h)`, `lens.shoot(r, scene, cam, at, soft, sharp)`, `lens.touch(scene)` when a caster changed its shape, `prepare(ctx, ['dough', 'tart'])` some seconds before; `kitchen()` is the one renderer; `NOISE` only in materials that go through `indoors(scene)`, `NOISE_SUMS` for those the valley sees too.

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
