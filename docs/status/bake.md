# Fruit and baking (src/bake)

## Done
- Bakes are items whose id says how they were made: `bk_<recipe>.<fruit>.<fruit>.<p|g|d>` (pale, golden, dark). Name, colour, look, words and price follow from it. Category `baked`.
- The range in the kitchen says "Bake something" when there is flour. Two recipes to begin with: country loaf, fruit tart. A nut in the loaf invents nut bread.
- Loaf by hand (`board/`): knead on the cafe's board, cover it (an hour and a half of the valley's time, then it waits for ever), shape, flour, cut, oven, out. Your own cuts open as it bakes. "Do it for me" at every step.
- Tart by hand: the cafe's own tart step, so there is one system.
- Both stand on the stall and sell (no change to the shop needed).
- Bettony's letter (`lead.ts`): one of the first mornings, three sacks of flour by the range, steps from picking fruit to the first sale.
- Sixteen new fruits as items with models (`fruit.ts`). Their trees and bushes are flora's.
- A pie (`board/pie.ts`): one fruit or two, a lattice laid strip by strip that weaves itself, a pinched rim, juice in the oven. Learnt when the first tart is sold. `board/bench.ts` is the shared table, oven and paw for further bakes.
- The shared tart takes every fruit (`moreFruit` in cafe/tart/fruit.ts).
- Speed, one frame against a valley frame at medium, software drawing (`dev/cost.mjs`): loaf 0.20 to 0.26, pie 0.29, kneading 0.19. Not tried on a real graphics card.
- Breads (`looks.ts`, one board and one shader): country, nut, sourdough (from a starter you name; it sleeps, it cannot die), soda (no waiting), milk, baguette (two at a time), oat, brioche. Neighbours tell you the recipes as bakes are sold; locked ones say how, with a count.
- Selling: up to six of a bake lie together in one place on the stall, loaves in a basket, tarts and pies on a stand (`display.ts`); every neighbour has a taste (`taste.ts`); each buys at most one bake a day, and not every day (`hungry` in shop/market.ts); more of one recipe on a day fetches less.
- Tests: `dev/breads.mjs`, `dev/stall.mjs`, `dev/pie.mjs`, `dev/tarts.mjs`.
- Tests: `dev/keep.mjs` (saving, letter, steps).
- Dev: House, Baking. Scripts: `src/bake/dev/loaf.mjs`, `sell.mjs`.

## Next
Pie with a lattice; breads, bakes, jam; recipe page; orders; lead letter; judges.

## Needs
- flora: the trees and bushes. shop: tastes and prices for bakes. cafe: `Step.on` taking a scene of ours.

## Judged
- Round 1 (pictures only): fail. Crust 5, pastry 6, fruit 4, light 5, shape 4.5, dressing 4, stall 4, panel 5, style 5.5. Since then: the torn cut, flat seated bases, baguette, brioche and milk bread shapes, crust gradient, cherries, darker filling, thinner strips, a kitchen and things on the table (`board/set.ts`), pictures on the recipe cards. Not yet: light and the bare wall at the stall (shop's), one main button in the panel.
- Round 2: fail. Crust 6, pastry 6, fruit 4, light 5, shape 5, dressing 5, stall 4, panel 6, style 6. Since then: window light with a thin edge, tinted contact shadow, holes in the crumb, uneven loaves, fluted brioche, tumbled cherries of many reds, stained custard, wet dark filling that runs over the strips, props that change. Not mine: the oven's embers (cafe's `hearth`), the stall's cloth and shade (shop).
- Round 3: fail. Crust 6, pastry 6, fruit 4, light 6, shape 6, dressing 5, stall 5, panel 6, style 6. Since then: an oven of my own with real coals (`board/oven.ts`), heart-shaped cherries that fill the tart and stain the cream, juice over the strips, broader lumps and fewer pimples on the crust, short cuts that open.
- Round 4: fail. Crust 6.5, pastry 6, fruit 4, light 6, shape 6, dressing 6, stall 4, panel 6, style 6. Since then: fruit made again beside photographs, with light through the skin, halves, seeds and a window in it; the finished tart seen from a chair; browning that follows edges and crossings; a thin ear, a full cross, flakes of oat, a flatter sourdough; the stall with a pale wall, slate, towels, sacks and linen, and bakes that stay golden in its shade.
- Round 5: fail, and the last of five. Crust 6, pastry 5.5, fruit 5, light 6, shape 6, dressing 6, stall 4.5, panel 5.5, style 6. No frame kept; nearest the milk bread, then the cherry tart. Since then, NOT judged: narrower strips without the ribbed sides, juice that soaks in at its edge, a lower ear without the horn, fewer cracks and a clearer cross on the soda bread; apricot halves with a cleft, plum wedges and fig quarters, each with its own rings and lean (`LAY` in `src/cafe/tart/fruit.ts`).
- Still open, most important first: close-up quality for the stall's bakes (plates cyan in the shade, slate with dashes for writing, flat lids on the sacks); a cool light from behind and a darker ground behind the crust; other cameras and other things on the table for each recipe; panel pictures that differ in outline.
- Cost, software drawing, valley = 2091 ms: loaf up to 725 (35%), pie 748 (36%), finished tart 424 (20%).
- The director looked and lifted the gate: one look step without a judge (done: paler glazed quince, cherries with a bloom and highlights that differ, a plain hem on the runner, less orange in the shade), then breadth.

## Breads (`looks.ts`, `recipes.ts`)
Done: country, nut, sourdough, soda, milk, baguette, oat, brioche, seeded (sunflower and poppy), focaccia (tomato; the dents are pressed by paw, `dents` in `looks.ts`), rye (cracks by itself, no blade), plaited (three ropes crossed by paw, then egg; `plait.ts`, `board/plait.ts`). Tests: `dev/plait.mjs`, `dev/buns.mjs`, `dev/route.mjs` (every recipe, card to bag), `dev/breads.mjs`, `dev/focaccia.mjs`. Sweet buns (biscuit crust, scored crosswise) and steamed buns (any fruit, pleated shut) are in: `board/buns.ts`. Flatbread (rolled, panned, turned once) and jam (any fruit or two, stirred, ladled into three jars) are in: `board/pan.ts`, `dev/pan.mjs`. All 14 breads are in but bread pudding. Done of the old list: steamed buns, sweet bun, flatbread; jam; trays and "same again".

## Orders ahead (`orders.ts`)
After three bakes sold, a neighbour now and then asks for something you can bake, by name and by a day three days off. One at a time, two days' rest between; it is taken in the talk ("Here is your order"), pays the fair price and a quarter, and late is only late. Kept in the save. Test: `dev/orders.mjs`.

## Two bakes for each land (docs/refs/wide-country.md)
Each needs what grows there; the recipe card says where. They appear on the card list when the land opens. Ids agreed with gather, who defines, models and places all of them except `fig`, `grape` and `blueberry` (they exist) and `almond` (mine or flora's); nothing is built before a land is near opening.

| Land | Bread | Bake | Needs |
|---|---|---|---|
| Saltings | sea salt loaf: a pale crust that glitters | samphire tart, the only savoury one | `sea-salt`; `samphire` |
| Elderwood | truffle bread, dark and marbled | wild grape tart | `truffle`; `grape` |
| Drowned Wood | steamed lotus buns, white, in a basket | water mint flatbread, blistered in a pan | `wild-rice`, `lotus`; `water-mint` |
| Harrow Heath | bilberry scones | heather honey cake in layers | `blueberry`; `honey-heather` |
| Amberlands | fig and almond galette | prickly pear jam, in jars | `fig`, `almond`; `prickly-pear` |
| Whitecap | juniper loaf, black and close | snow rose biscuits, cut and iced | `juniper`; `snow-rose` |

## Fruit in the valley
Flora's trees and bushes give my items: an old orchard west of home (about x -58, z 118) with a hedge behind it, the rest about the valley; five at a shake from a tree, four from a bush, ripe again next day. Not yet: grape, player's own saplings, a walnut in its husk, calmer medlar colours.

## Blind player after the first three new breads
Found and made alone: who asked, what, by when; a focaccia and a soda bread by hand; reached Tilly. Liked: kneading, the cross opening, the finished loaves.
- Worst: Tilly took the bread and the order stayed open. Cause: `converse()` in `src/shop/talk.ts` ignores orders at a first meeting (`first ? null : order(...)`) but still offers a present. Fixed, with `dev/first.mjs` (bread and Nettle's ring at a first meeting); an older save whose bread was swallowed is paid once on loading.
- Fixed by us: the order has a face, a sentence, a place and "in your kitchen"; it stands first and gold in the baking list; words for stretching and crumbly dough; no undo before the first cut; the oven says when to take it out and that it never burns; a loaf no longer keeps the turn of the one before (prints landed beside the paw); raw soda bread; a bowl under a cloth by the range.
- Not done: laying the tomatoes by hand; the kitchen camera behind a wall on the way out (house); icons show a stock loaf.
Trays: 1, 2 or 3 at once and "same again" once a thing has been made by hand (`dev/tray.mjs`). Sounds: dough, dent, oil, crust (from audio).
Idea waiting: a cake from gather's `giant-strawberry`, one berry for the whole cafe.

**Second and third blind players, and a judge of all fifteen breads.** The second player never found out that one can bake: the range was silent without flour. Now it always answers; `dev/empty.mjs` guards it. The third went from an empty kitchen to a sold jar alone; a loaf by hand was the high point. The judge, before the newest looks: crust 6, shape 5, light 6, the set 5, world models 3, jam 5, stall 4, style 7. Fail. Since then, not judged again: own cuts for each loaf (`MARKS` in `looks.ts`), a cross on the soda bread, new world models, a track in the jam, light in the jars.
Money (`dev/income.mjs`, before the flour price below): about three bakes are bought a day in all. A mixed baker takes about 189 petals a day at list price, 110 after flour; pies alone 292 (190); jam alone 95. The bench brings about 300. Until the mill turns, flour is 16 a sack at the range (the cafe asks 22).
Open: the loaf on the stall does not show the player's own cuts; more bread on the counter; the bag picture is a stock one; photographs still missing for focaccia, plait, walnut, country, brioche and baguette. In the shared plant material a gloss of 0.11 to 0.21 means stone: keep bakes at 0.22 or more.

## Judged: all fifteen and the jam (a new judge each round, pictures only, pass is 8 in every category)
| | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| crust and crumb | 6.5 | 6.5 | 7 | 6.5 | 6.5 |
| shapes | 7 | 7 | 7.5 | 7.5 | 7 |
| light | 7.5 | 7.5 | 8 | 7.5 | 7.5 |
| the set | 6.5 | 6.5 | 7 | 7 | 7 |
| in the world | 5 | 5 | 6 | 6 | 5.5 |
| jam | 5 | 4.5 | 6 | 6 | 6 |
| stall | 6 | 6 | 6 | 5.5 | 6.5 |
| bag pictures | 5.5 | 7.5 | 7 | 6.5 | 6.5 |
| own cuts | 7.5 | 7.5 | 7 | 7 | 7.5 |
| style | 6.5 | 6.5 | 7 | 7 | 7 |
| average | 6.3 | 6.5 | 6.9 | 6.7 | 6.7 |

FAIL after five rounds; the best was round 3. Since round 5, not judged: fruit in the jars is soft and dark instead of rings, less white on the walnut loaf's flour.
Then one pass on shapes, NOT judged (the director decided so): oat out of a tin, seeded a pointed spindle, walnut small and knobbly, sourdough a flat oval; the crumb in a cut is hollow in the shape itself (`crumbAt` in `board/loaf.ts`); oats, seeds, walnuts, tomatoes and rosemary are things of their own, half sunk (`board/toppings.ts`). Picture: docs/media/fifteen-breads.jpg. Still open: shine and shadow under things outdoors; the left end of the baguette does not touch its board.

World bakes are drawn by `crust.ts` (skins per pixel). Sea salt: `board/salt.ts`, test `dev/salt.mjs`.
Third blind player (empty save, one day): never heard of baking. Bettony now writes by the second morning; not tried again with a player.

## Cakes
`board/cake.ts`; tests `dev/cake.mjs` (by hand, any fruit as argument) and `dev/cakeauto.mjs` (for me, held key, closed half way, closed at the end). A sponge with cream and any one or two fruits (Barnaby, after sixteen sales), and the giant strawberry cake, learnt from gather's `giant-strawberry`; picture `docs/media/giant-strawberry-cake.jpg`. Isolde wants the giant one most. Not judged; touch and pad not tried.

## Small bakes
`board/small.ts`, test `dev/small.mjs [scone|turnover] [fruit.fruit]` (by hand, for me, by key, left half way, on the stall). Six at a time. Scones: cut from a sheet, the rest from scraps (Bettony, after three sales). Turnovers: a corner drawn over the fruit (Wick, after twelve). About 20 to 33 petals each, by the fruit. Neighbours never order the giant cake. Not judged; touch and pad not tried.
Nothing on the list is left to build. Dropped by the director, because they would play and look like others: danish, financier, biscuit, muffin, crumble, hand pie.

Money with the cakes and small bakes (`dev/income.mjs`, list price, then after flour): a mixed baker 183 (110), sponges alone 315 (212), turnovers alone 77 (52), scones alone 68 (43). The bench: about 300, measured earlier. A giant cake is 256 for one, and needs a rare berry. `dev/sold.mjs` sells them to real customers for five days; `dev/drawn.mjs` draws every recipe with every fruit and lets every neighbour tell what they know (a notice for a bake with nothing in it used to break the sale).

Knots and mooncakes: `board/sweet.ts`, shapes shared with the stall in `shapes.ts`, test `dev/sweet.mjs [knot|mooncake]`. Knots are twisted by drawing the paw along the rope (Tilly, after fifteen sales, 19 petals). Mooncakes take a ball with fruit in it and one of three moulds, the moon, the flower or the hare (Isolde, after eighteen, about 25). On the stall and in the bag the fruit chooses the carving, not the mould used. Not judged; touch and pad not tried.

Galette (`board/galette.ts`): lay fruit on a round of pastry, then go round the edge and it turns in after the paw; it can go in half folded. Dorrit, after four sales; 62 with blackberries. Honey cake (`board/honey.ts`): seven layers set down one by one, then honey poured, which runs over where it is poured. Wick, after twenty; 124; takes two jars from the lavender bees, so nobody orders one. Test `dev/round.mjs [galette|honeycake]`. Not judged; touch and pad not tried.

A day's sales with the last four in the mix (`dev/income.mjs`, list price, then after flour and jars): everything but the giant cake 185 / 117, galettes only 237 / 186, honey cake only 347 / 123, mooncakes only 87 / 61, knots only 53 / 28. The mix was 183 / 110 before them, so no price was changed.

**The page at the range** (`page.ts`, `page.css`, pictures and checks `dev/page.mjs`): wide, a list and beside it the chosen one. Order: dough under a cloth, asked for (a neighbour; the notice board as soon as one of its papers accepts a bake), the same again with one press, what can be made now, what is missing something, larder, not yet. `openKitchen(c, id)` opens it at a recipe; tests use `__bake.at(c, 'title')`. After the last same-again the focus goes to a tile that only looks, so a held key never bakes something else.

**Second blind player** (from the second morning, told nothing of baking): the letter led to the range; tart and loaf made by hand late that morning and in the afternoon, both on the stall by golden hour, the tart sold that evening. Gold went dark in six seconds while they read, so gold now lasts about fifteen (`browned` in `board/bench.ts`).

## The beach fire (src/bake/shore), handed to fishing on 26 December
A ring of stones at (-218, 588) on the west shore of the Saltings, logs, a tin of marshmallows, a jar of sticks. Six pieces of driftwood lie about each day, three make a fire, it burns until morning. Seated: marshmallow or apple on a stick (turned by hand, or by itself), flatbread or a fish in a leaf on the stone (one side, then the other). Eat it, or give it to whoever sits there: up to three neighbours come one by one between five and half past ten, talk, and go home by themselves. Nothing made here is sold.
- fire.ts the place, driftwood, flames; food.ts how things brown; cook.ts sitting and cooking; company.ts and words.ts the neighbours. Test: `node src/bake/dev/fire.mjs [look]`; developer page: "The beach fire, west shore".
- Not done: no judge and no blind player has seen it, no touch or pad test; no sandcastle stall or ice handcart; fishing's tide line may one day take over the driftwood (strew() in fire.ts).

## Three dishes from Jiangnan (board/morning.ts, 26 December)
Rules and owner's words: docs/refs/jiangnan.md. Each has its one true gesture, 20 to 30 seconds by hand, one key does it all, "Do it for me" too.
- **Shengjian bun**: seven to a pan, pleats up, greens and mushroom; fried on the foot, water in, lid on, lid lifted off the steam, sesame and scallion, foot shown at the end. Two flour, a cabbage, two brown caps; six for the stall. Barnaby, after nine bakes.
- **Scallion pancake**: strewn, rolled into a rope, coiled like a snail (the end tucked under), pressed flat, turned once. Two flour, three pancakes. Dorrit, after five.
- **Osmanthus lotus root**: rice into nine holes (seven round two), its own end back on with three picks, simmered with jujubes and brown sugar from sand to red, sliced, osmanthus syrup. One honey, four plates. Barnaby, after thirteen; he grows the root.
- Test: `node src/bake/dev/morning.mjs [shengjian|cong|lotus]`, pictures in .shots/mo-*.
- Sources: kingarthurbaking.com (mushroom and cabbage sheng jian bao), chillcrispbyxueci.substack.com and norecipes.com (coil, end tucked under), ehangzhou.gov.cn and redhousespice.com (lotus root: end cut off as a lid, picks, slices, osmanthus).
- A judge (an agent looking at pictures, asked to judge as somebody from Shanghai or Hangzhou; not a real person from there) gave the first version truth 6/7/7 and looks 7/5/6. Mended after that, not judged again: pleating on a floured board, bubbling oil, chopped filling, the lid no longer cuts the buns; scallions as rings instead of green patches; darker root and broth, three picks and no knob, a knife, syrup on the plate.
- Left as it is: the rice looks a little woven close up; the pancake has few raised flakes. Not tried: touch, gamepad, a blind player, how it sounds.
- Closing run, 26 December, on 3ed5c399: morning, fire, cakeauto, sweet, round, gone, buns, pan, income, tray, keep, route, drawn, page, orders without a fault; upset, small and cake on 6286c617. sell.mjs still clicked through the old recipe list; it now puts five goods straight on the stall (tart, loaf and scallion pancake sold; the shengjian bun and the lotus root were still there when it ended).
- For whoever bakes next: sea buckthorn, red glasswort and samphire (from gather) have no recipes made for them yet.

