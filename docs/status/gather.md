# Gather stream

## Done
- **Models** (`models.ts`): every nature item, used by `ctx.items.model/icon`. Perfect and cross-bred kinds are registered as items tagged `perfect` and `cross`.
- **Wild finds** (`wild.ts`): placed by habitat, night-only glowcaps, respawn by day, glints, bushes, shakeable fruit and nut trees with windfalls.
- **Gem seams** (`seams.ts`): three or four blows, optional timing bonus, cracks from each blow, burst, return after a few days. Sites are spread so that no gem is scarce (3 to 19 of each).
- **Garden** (`garden.ts`, `plants.ts`, `props.ts`): beds, seed wheel, brush tilling, planting, watering and harvest, growth that never wilts, neighbours, perfect crops, cross-breeding, orchard, beds to buy.
- **Outdoor display:** plinths, shelf, pots. Everything saves.
- **River stones:** 18 lie in eight clusters on the bank between home and the bridge (`BANK` in `wild.ts`), back after two days. `node tools/stonetest.mjs high` walks home to village and back once a day, picks only stones whose pixels show on screen, within 16 m of the path: 12, 3 and 10 stones on days 1 to 3. It takes about 20 minutes headless.
- **Tending** (`garden.ts`, `trug.ts`): one optional job a stage, part of hold-and-walk; dry plants droop; a sweep climbs a scale and a finished bed ripples; harvests heap up in a willow basket (`trug.ts`). Now and then a giant (three heaves) or a stranger that sowed itself overnight. **Not judged, and seen only in stills.**
- **The rill** (`rill.ts`): along the north beds, dry with leaves in it until `valley.has('wheel')`. The first water waits until the player is within 13 m, then runs down it; the row beside it (two plots in each north bed) stays wet by itself.
- **Grain and bread** (`grain.ts`, `bread.ts`): `wheat` and `oats` grow in beds and run wild in the fields round the mill: 4 m clear of paths, 3 m of anything solid, never inside a place's levelled ground. A hopper beside the mill door turns two wheat into one `flour` once `valley.has('mill')`; perfect wheat makes `flour-fine`. `canBake()` and `bake(at)` in `src/gather/index.ts` are for the kitchen range: two flour make a `bread`, or `bread-fine`. Eating a loaf makes every fourth thing in a run bring one more for seven game hours (every third for fourteen with the proud loaf); without it, every sixth. Prices of flour and bread are first guesses.
- **For the café** (`glasshouse.ts`, `cups.ts`): ids `coffee-cherry`, `tea-leaves`, `honey`, each with a `perfect-` version. Three coffee shrubs in a glasshouse by the potting shed (30 game hours watered a crop; never dry for more than 4 hours gives perfect). Twelve tea bushes round the Steaming Terraces, back after two days, perfect from 5 to 10 in the morning. Two jars of honey every second day from the hives at Lavender Steps, perfect from 15 to 19.
- **The wheel's jewel** is an aquamarine (the director's decision). Two seams stand beside the path between home and the village, one on each bank, so there are now nine in the valley.
- **Developer mode** (`dev.ts`): Farm and Go entries for all of the above; `tools/devtest.mjs` presses them.
- **Night garden** (`dusk.ts`): moon melons, whose white flowers open at 20:00 and set fruit only once night has fallen (or you dust them); evening primroses, buds by day, open and pickable after dark, 50 wild; hawk moths that visit both, and will land on you if you stand still. Dev: Farm, Night garden.
- **Tea garden** (`wild.ts`): clipped rows along the contour near the Steaming Terraces, wide enough apart to walk between, placed where the hill leaves it in sun from 10 to 16 h.
- Checks: `node tools/gathertest.mjs` plays the loop (49 checks, including blank icons); `node tools/icons.mjs` draws the icon sheet.

## Judge scores: the bar (8 in every category, one frame kept) was NOT met
Seven rounds, a fresh judge each time. No judge kept a frame. Rounds 1 to 5 gave one score per category; rounds 6 and 7 scored each frame, shown here as the range over the seven stills (j1, j3, j4, j5, k4, k6, k9). Frames changed between the two sets, so do not read R5 to R6 as a trend.

| | R1 | R2 | R3 | R4 | R5 | R6 | R7 |
|---|---|---|---|---|---|---|---|
| Composition | 5.5 | 5.5 | 5.5 | 6 | 5.5 | 4-7 | 5-7 |
| Lighting | 6 | 6.5 | 6.5 | 6.5 | 6.5 | 5-7 | 5-7 |
| Density | 6 | 6.5 | 6.5 | 7 | 6.5 | 4-7 | 5-8 |
| Material | 5.5 | 5 | 6 | 5.5 | 6 | 4-6 | 4-6 |
| Silhouette | 5.5 | 6 | 6 | 6 | 6.5 | 5-7 | 5-7 |
| Colour | 6.5 | 6.5 | 6.5 | 6.5 | 6.5 | 5-8 | 6-8 |
| Style fit | 6 | 6 | 6.5 | 6.5 | 6.5 | 5-7 | 5-7 |
| Readability | 7.5 | 7.5 | 5.5 (icons blank, since fixed) | 7.5 | 7.5 | 4-7 | 5-8 |

Actions, from contact sheets (`node tools/film.mjs`), feel / readability, R6 then R7: pick 4/4, 5/6; shake 5/6, 3/5; mine 4/5, 5/6; till 4/6, 4/6; water 3/4, 3/4; pull 5/7, 5/7.
Icons scored 6 in R6 and 5 to 8 in R7, but both judges were shown a sheet from before the printed icon style, so those icon scores no longer apply. The new sheet has no blank icons and has not been judged.
Nearest to the bar: the garden before its beds are built (j3) and glowcaps at night (k4).

**Round 8** (fresh judge; five stills: garden by day, plum tree, garden at dusk, wild oak, chestnut): light 5-7, density 5-7, silhouette 5-6, material 3-6, colour 6-7, style 5-6. None kept, automatic fails in all five. Best: the garden apple tree. Worst: the plum tree close up (material 3). Shake film: feel 5, readability 6.
Fixed since, **not judged again**: faceted plums near the camera, larger nuts, root tips set into the soil, a stronger shake with more leaves.

Unbuilt beds are now old furrows with self-sown fennel, beans on canes, squash, kale and leeks (`fallow()` in `garden.ts`), and garden soil is darker. Also **not judged**; the director asked for no more rounds before the playthrough. The survivors vanish when a bed is bought and cast no sun shadow.

**Farm round, December** (fresh hostile judge beside real photographs, overall per subject): basket 4.5, giant pumpkin 6, wheat 4, glasshouse 5, tea 4, hives 4.5. None kept; the photograph won all six pairs. Rebuilt since: wheat ears with husks and beards, a woven basket, a gabled glasshouse with streaked and misted panes, tea rows, one curved lobed leaf for every squash, pumpkin ribs, cabbage edges, the globe flower. The hives belong to explore (`places/farm.ts`).

| Overall, a fresh judge each time | basket | giant | wheat | glasshouse | tea, near / far | night bed / night wild |
|---|---|---|---|---|---|---|
| Before the rebuild | 4.5 | 6 | 4 | 5 | 4 | - |
| Round 2 | 5 | 5.5 | 6 | 5 | 4 / 4 | 6 / 5.5 |
| Round 3 | 5 | 5.5 | 6 | 6 | 4.5 / 4.5 | 4.5 / 5.5 |

**The bar of 8 is not met and no frame was kept.** Camera angles for the basket and the near tea changed between rounds 2 and 3. Changed after round 3, not judged: finer squash leaves, tea leaves down to the ground, a calmer moon melon. Still open: one-tone wicker and wheat, smooth pumpkin skin, tomatoes with one highlight, dark gaps between tea rows, no light plan at night. Both judges also marked down the hero as a plush toy (critters' stream).

## Blind player, three game days (before the night garden)
Clear what to do 5, satisfying to harvest 8, to plant and look after 5, variety 7, not tedious 5, wants a fourth day 7.
Fixed since, not replayed: a bed is only sold to a long press that began on its sign (a held harvest key had bought one); four corners mark the plot the key will act on, and the prompt holds steadier between beds; one-time notes say that a crop is its own seed, what water and tending do, and why a crop came out extra or perfect.
For others: the shop's "All" is the default button and sold everything on a stray press; no cooking or jam found at home; only the head shows in bed; the mirror prompt grabs you on the way to the bedroom.

## After the first playthrough (gathering 8, farming 7)
- Watering goes to the plant the prompt names. `gathertest` tries digging, planting, watering, harvesting and mining while facing eight ways.
- "F for other seeds" stays on the plant prompt until the wheel is opened that way or five seeds are in (Y on a pad, + on touch).
- The rose arch hides while one of its posts stands between camera and hero. The barrow is solid and stands clear of the bed.

## Next, mine (from rounds 7 and 8)
0. Lavender in the bed is smooth purple blobs, the slate markers vanish edge-on, and the cloche glass is almost invisible.
1. Crop leaves: strawberry as three toothed leaflets, lobed pumpkin leaves, veins in the surface, holes and yellowing.
2. Gems: coloured light spilled on rock and fur, uneven tips, bases set in rubble. Seams should lose a chunk with each strike and leave a stump.
3. Water: a continuous arc from the can's spout. Tilling: one furrow a stroke.
4. Pick and pull: keep the item in the paws for a moment before it flies.
5. More variation between cabbages and between strawberry plants.

## Cost, my named groups, every pass (`tools/cost.mjs`, thousands of triangles)
Limits given: 120 low, 450 high.
With all six beds planted and ripe, measured from the middle of the garden: 108 low and 427 high (it was 157 and 749). Crops beyond 9 m and all crop shadows use a merged, thinned shape (`coarse()` in `geo.ts`), and the path dressing is cut into 4 m squares (`spreadOut()` in `lod.ts`). High has almost no room left: the next thing added to the garden must pay for itself. The table below is for the usual garden and is older than this.

| | in front of the house | in the garden | meadow | village | Hushwood |
|---|---|---|---|---|---|
| low | 75 | 105 (118 beside the planted bed, with the rill and the glasshouse) | 20 | 26 | 31 |
| high | 234 | 397 (419 beside the planted bed) | 51 | 95 | 89 |

Starter garden, fixed views. House and garden were measured last; the other three columns are slightly older. A garden with all six beds full costs more and was not measured. Frame rate on a real GPU and level-of-detail popping in motion are untested.
Fruit trees are in `orchard.ts`: it lends our tree shapes to the forest's `buildTree` and draws them with the forest's material, so changes to `src/world/flora/trees.ts` or its instance layout reach them too. They add about 0.6 s to loading here.
How: `lod.ts` builds fixed things at three levels with one merged shadow shape; `batch.ts` has `shade()` for shadow-only shapes; a `Sculpt` below 0.12 detail turns leaves into slivers and boards into boxes.

## Notes for others
- **World/flora:** round 8 also marked down things fruit trees share with the forest: hard-edged moss on trunks, canopy dither near the camera, flat repeated blossom discs, smooth far crowns.
- **World:** the sun's soft shadow edges show a fine dither grid on smooth leaves and pumpkins. Also: even turf, the brown hill, near-black shade in the forest and at night, large crystal pillars that outshine the seams.
- **Camera and character:** bushes, big mushrooms and the garden arch hide the player; the player is almost black at night.
- **Critters:** the trowel, pick and can are in the paws but hide behind the big head from the follow camera, and both judges missed them. Larger tools, or arms held further out, would help every garden action.
- `wear()` and `clearGround()` thin grass around my finds and garden through the shared ground map.

## Late December round: budget, replay, tea, basket
**One thing at a time, judged once each** (fresh hostile judge beside photographs): tea 4.5 to **5**, basket 5 to **5.5** (the wicker alone 7). No frame kept, bar of 8 not met. After its verdict the tea got a dark inside with leaves lapping over it, and the basket's heap now settles piece by piece on what lies below; neither change has been judged.

**Second blind farming player** (three days, the version before the changes below): clear 5, harvest 8, plant and look after 6, variety 6, not tedious 5, fourth day 7. The bar of 7 was missed on four of six. Its words: "Positioning is the tedium, not the farming."

Changed because of it:
- (Replaced since by "Choosing a square", below.)
- The bed in front of you wins over the one behind; reach is 2.15 m; show stands keep quiet while there is work in hand.
- Beds not yet bought are weeds and old furrows. They used to carry crops nobody could pick.
- The seed wheel keeps one order, and says what a perfect seed is good for.
- `market.ts`: the barrow by the gate takes any kind of surplus, all of it at once, and the mill cart pays 60 percent of its value next morning. Perfect ones stay with you.
- **Guidance** (`guide.ts`, `core/leads.ts`): lead `garden` for the first day (arch, pull, dig, plant, water, sleep, pick) and lead `bread` once the mill works (wheat, hopper, range, loaf). They replace the garden's own first-day notes about the way. The ui draws them now (card top left).

Seen by the player, in other folders: a dotted hole through the blanket in bed; a framed picture sunk into the staircase; the camera jamming on walls; E opening the box before the letter was read; no prompt at the seed cart in Mosswick; the notice board found only by chance on day three.


## Choosing a square, choosing a seed (the owner's note on the garden)
- `point.ts` says what the player points at: the free mouse, the middle of the view with the mouse caught, or nothing (pad, keys alone, finger). While nothing moves, the choice does not change.
- One press does one square; holding goes along whatever is pointed at, with the same act. A whole bed only by its named button. R, or a click on a bed, shows it from above.
- **A choice is good for one planting** (the owner's rule). E on an empty square always opens everything you own, over that square, with the cursor on what went in last: E, E repeats it on purpose. 1 to 9 plant in the square at once. From above you mark squares first (click or draw), then choose once for exactly those; if the seeds run out, the rest stay marked. Nothing is remembered as "in hand" (`seeds.ts`; every job in `garden.ts` carries its own seed).
- Every kind keeps its number for good; new kinds go to the end.
- Checks: `node tools/gardentest.mjs`, 33: also six kinds on six neighbouring squares by keys, mouse, finger and pad, with nothing planted unasked.
- **Third blind player** (before this): clear 5, harvest 8, plant 6, variety 6, not tedious 5, fourth day 7.
- **Fourth blind player**, asked for a lavender row, a strawberry row and one carrot in a corner: got exactly that, no wrong square. Choosing the square **8**, choosing what to plant **6**, clear 5, plant and look after 7, harvest 8, not tedious 5, another day 7. The low scores: card numbers that moved, a second hold that opened the seeds instead of digging on, the key offering another crop in a square just picked, buttons that shifted, and the way to bed and its three naps.
- Changed after that player, with the rule above, **not played again**: numbers that stay for the day; without a pointer the next square that wants the same act comes first; the buttons above a bed stay put; the lead leads to the bed itself indoors and says to wait for evening.
- Still open: seedlings of different crops look alike from above; the hero can stand on the square just worked.

## What looks pickable is pickable
- `meadow.ts` picks what flora's `pickable()` offers: 25 kinds. Point and press (the hero walks the last steps), or stand by it. Keep the key down and walk and you go on with the same kind.
- Fifteen new items (`meadowmodels.ts`, tag `wild`): cornflower, buttercup, lupin, cow-parsley, sorrel, iris, meadow-lily, moonflower, clover, browncap, glimmercap, reed, fern, seedhead, twig. Uses: vases take the nine flowers; the compost heap takes everything. The house has been asked to take reeds, ferns, seed heads and twigs in jars (tag `vase`), the café about teas.
- `compost.ts`: the heap by the gate. 24 of anything, or 16 when green and dry are mixed, make one load by morning; a load feeds eight plants (faster, likelier perfect).
- The barrow pays its price in full for the first sixteen of a wild kind and a sixth for the rest. The stall has its own falling demand and was not changed.
- The bag keeps everything tagged `wild` in one cell and one tab.
- `node tools/meadowtest.mjs` walks 60 m through a meadow, a wood and Lamplight Hollow. Nothing to pick on: green dock leaves, grass plumes, broad and strap leaves, moss, fallen leaves, pebbles, bushes without fruit, saplings.

## The market barrow
`market.ts`. Empty it says "Sell from the barrow", loaded "Barrow: 29 things, 136 petals tomorrow". The panel says who, when and how much, with the price here and at the stall; load by kind and number, take back until it leaves; perfect, rare and cross-bred things only on a second press. At six Tilly (busy as a guest in `shop/folk.ts`) comes and wheels it off, at seven she brings it back with a purse and a slip. Not near, or Tilly not free: it has simply happened. A purse nobody takes comes by post at ten in the evening. `node tools/barrowtest.mjs`, 12 checks. **Not judged, not played.** Tilly rather than Teasel, who is awake on Tuesdays only; the wagon driver may take over, world has been asked.

## Player five (blind, on 4556525)
Planted a plan of seven kinds in eight squares exactly, by mouse and by keys. Scores: choosing the square 9 from above, about 3 in the walking view; choosing what to plant 8; clear what to do 7; gathering 7; planting 7; harvest 6; not tedious 7; another day 7.
Fixed since: a picked square could stay busy for good and look empty; "nearly ripe" flowers stood in full bloom (now fat buds, only ripe is open); card numbers changed overnight (now fixed for good); a click picks in the wild too; clover and twigs no longer talk over a flower. Open: the camera inside the garden (critters), why clover and seed heads cannot be planted is nowhere said, tending does not say what it did.

## Rare finds
`rare.ts` holds the 34 kinds (seven giants, glowing, white, black, golden, striped, frosted at dawn, twins, a four-leaved clover, and one that only comes on Tuesdays): what each is a sort of, its words, its hint, when and where it likes to be. The models are the everyday ones repainted, swollen, doubled or lit. `rarefinds.ts` puts them out: every 30 m of walking is one chance (1 in 110, better the longer nothing came), 28 to 55 m ahead, out of sight, beside its own kin. It stays until picked or three days, is saved, and never goes while you are near. No marker: size, light, small wings round it, a ting within 8 m. Picking: closer view, a longer pull, then held up on both paws. Planted, one in three comes true. All in developer mode under Farm ("Rare: ..."). `node tools/raretest.mjs [folder] [id@hour,...]`, 7 checks.
Not yet: judged against references, played blind, uses at the bench, in the kitchen and with neighbours. Frame cost not measured.

## One fruit by hand
Point at a fruit within reach and the prompt says "Pick an orchard apple": that one, and only that one. Point at the tree and it is shaken as before. Berry bushes keep giving a handful.

## Tests
`gathertest` is in five parts now (garden, faces, beds, wild, cups), two at a time by itself, `JOBS=4` for more, or one by name: `node tools/gathertest.mjs faces`.

## Rare finds, judged and walked
- Hostile judge, round one, before these changes: shape 5, material 4, light 5.5, sits in the ground 3.5, stands out 6, desirable 5, style 5. Not passed. Since then six have shapes of their own (`rareshapes.ts`: strawberry on its side with dimpled seeds, firebird feather, silver fern, wishing stone, clover, and repainted widow's cap and lantern chanterelle), all stand in a dark pressed hollow that heals when they are gone, ordinary plants beside them do not sparkle, and the name shows while you hold the find up.
- Blind walker six, about six minutes with luck times 8, noticed none. Measured on a similar walk: they stood 12 to 25 m off, 5 to 40 pixels tall. They now stand within about 7 m of your line. Walk stat: `tools/walkstat.mjs`.
- A meadow flower no longer beats a hammock, a bell or a toadstool for the E key.

Second hostile judge, new photographs, after the first round of rebuilding: shape 6, material 4, light 5, ground 5, stands out 5, desirable 6, style 5. Not passed. Fern, butterflies, sizes and the widow's cap were changed after it and have not been judged again.

## The garden on foot
Blind player eight, in critters' new garden view: eight of eight squares as planned, choosing the square 6 (3 before), knowing what will be planted 9, watering 8, not tedious 6.

## The Saltings (only with `?wide`)
`shore.ts`. Oysters on the flats, dry only at low water; one in three holds a pearl and shows it by a gleam between its lips, the others leave a shell. Sea glass and scallops where the last high water stopped, sea salt dried in pans above it, samphire on the mud, carnelian in nine seams under the chalk (`seams.ts`). Glass and shells are new every day, the rest after two. Ids: `pearl`, `seaglass`, `carnelian`, `shell`, `sea-salt`, `samphire`; each says in its words where it is wanted. All five kinds are picked in `tools/shoretest.mjs`; looked at by day only, not judged, not walked blind. The bench does not know the three gems yet.

## Bug pass, 26 December
- `tools/losstest.mjs`: saves at every second frame of every taking, 15 of 15. Without the ledger of owed things (`owe` in `fx.ts`) eleven of them lose something.
- `tools/breaktest.mjs`: twelve deeds, each broken off by Esc, bag, map, build, journal, a second press, the view from above, midnight, being elsewhere and two panels at once, early and late. All 240 pass at 20 frames; harvest, plant, heap and rare also at 60.
- `tools/monkey.mjs` with `near=` round the garden, mill, hives and grotto, from an empty and from a full old save: no fault of ours but rounding in `cups`, fixed.
- Blind player seven: rare finds are not seen. Six live, five passed at 2 to 17 m, one taken through its prompt. Next: silhouette, own light and movement, something that points there.
- Walking up to a person, the key is theirs: the meadow offers nothing while somebody stands within a few steps in front of you (58 of 144 places offered a flower before, 11 now; behind you it works as ever). Once a rock is struck it keeps the key.

## The downs of the Saltings (`downs.ts`, `tools/downstest.mjs`)
- About 240 finds: field mushrooms in rings of six clumps, flints that ring at the first tap and split at the second (four in ten hold quartz, two or three in ten a shepherd's crown, else flint) and lie there open for three days, lark feathers standing in the turf, wild strawberries on banks that fall to the south.
- `keptFree` leaves the chalk giant, the sledge runs, the sheepfold, the dew pond and the walls alone. Along all twelve roads on alternate sides, nowhere more than 30 m without one; some further out for those who leave the road. `shore.ts` keeps, draws and hands them out. The ground is cleared under each.
- Uses: mushrooms and strawberries to eat, bake, sell; the others for shelves and the stall.

## Rare finds, seen from afar
- Player seven passed five of six at 2 to 17 m. Bigger models, wings and halos alone still drowned among the flowers. Now each stands in a narrow shaft of light with dust climbing in it (`shafts` in `halo.ts`, fades out within 13 m), on a mossy hummock of its own with no other flower on it, a third larger than it is in the bag; five butterflies circle over it, a sixth flies out to you, turns in front of you and goes back; two notes from 26 m; all have a glow after dark. No mark on the map.

## Blind players nine, 26 December
- Planting, on foot with keys: 10 of 10 squares as planned. Choosing the square 8, seeing it 6, knowing what will be planted 9, clear next 7, planting 7, watering 6, not tedious 7. Changed after it: a number on a fresh seedling swaps it and gives the seed back (kept in the save, rare seeds too); every sprout has a round label with its crop; the seed bar stands left of the middle on foot, off the framed square; the view from above is always the same way round; a mouse left lying no longer holds a far square after that view; planted and watered, the frame goes to the next empty square; the card counts what is still dry.
- Walking: the one rare find that came up was seen from 25 m by its light and taken. One is no proof of four in six. Afar 8, belongs 8, special 7, not dull 9. Changed after it: the light is rose, since gold is the task's; the hummock has grass and earth; the feathers on the downs are larger and paler.
- Open: amber, quartz and silver end in the same small note as a daisy.
- Player ten, rare finds turned up (x40): seven live, six within 15 m, four taken, all four seen first by their light from 35 to 60 m. Afar 8, belongs 7 (after the third shaft it reads as a marker), special 8, not dull 9. Overshot three of four because the light went out close by: it now stays at two fifths.
- The first crystal, pearl or shepherd's crown of each kind is held up and turned in the light with its name for two and a half seconds (`src/gather/holdup.ts`); E, Esc, Space or F ends it. Later ones leave the corner note. A save in the middle still owes it. `tools/firsttest.mjs`.
- Player eleven, the Saltings' downs, 55 moves (build c1de64a): something to do 9, seen by eye 8, worth having 7, belongs 9, not dull 9. Best: plough and chalk line, tray, shelf. Bored only while hunting the plough and in the cove under the cliff (both told to wide country). Mine: feathers a quarter smaller; mushroom rings and feathers answer from 2.3 m.
- `raretest` counts chance finds over 19 km: 4.8 km failed about once in six by luck alone. Measured, before and after the held-up crystals: 13 and 12 finds.

## Elderwood, what is worth stooping for (`src/gather/elder.ts`, drawn and handed out by `shore.ts`; barred to players until the land opens, `?wide=all` to see it)
| District | Along the roads | Off the roads, under a column of fireflies | For whom |
|---|---|---|---|
| trunks | great cones, shelf mushrooms, amber | black truffles too, and only here | Nettle, Tilly's soup, bench and Root Loom; truffle bread |
| gorge | fern crooks | fern crooks, truffles, amber, shelf mushrooms | soup, pie |
| city | glazed tiles, wild grapes on column drums | the same | Sable's records, Dorrit's blue letter; grape tart |
| crowns | a fallen nest with blue eggshells, cones | nests, amber | Dorrit's blue letter, a shelf |
| rock of gorge and city | malachite (10 seams) | | the bench (polished round) and the Root Loom |

Placed by rule beside the roads; the districts come from `elderAt`. What a trunk or its roots cover rolls out by itself (`rollOut`). Stump, bark, scrape, nest and column stay standing when picked (`BARE`, `STAYS`). `tools/eldertest.mjs`.
Off the roads there is also a hoard now and then (`hoard`, about 20): a hollow stump full of nuts, with one better thing under them. A find can be taken from 3.4 m, because the camera makes that look like touching.
Blind players: twelve (everything everywhere): seen by eye 9, belongs 8, to do 7, not dull 7, worth having 6, parts differ 3. Thirteen (districts apart, 120 finds off the roads; saw only trunks and gorge): 9, 8, 6, 6, 7, 4, worth leaving the road 4. Fourteen (from the Fallen City, with 230 finds off the roads, hoards, longer reach; half of it at night): seen by eye 6, belongs 9, to do 7, not dull 6, worth having 8, parts differ 6, worth leaving the road 5; finds without a light were missed, and the bank south-west of the ruins was empty. Since then holes are filled (nothing further than about 25 m) and there are real fireflies (`flies.ts`): until then halo.ts had melted them into one dim pool. Fifteen (from the Mapmaker's Camp, afternoon into night): seen by eye 8, belongs 8, to do 8, not dull 8, worth having 7, parts differ 6, worth leaving the road 7. Then: amber by the roads and tiles halved; the hill in the east, where my sowing had stopped short of the forest's edge, has foxfire that nobody else has (blue, glows at night); the finds' fireflies are golden, the summer night's own are green; mining says how many strikes are left. Not walked since. Roots that swallow or hang are flora's and wide country's.
- `away.ts`: from far off the kitchen garden is not drawn (behind a hill from 300 m, always from 480 m).
- The "boulders that do nothing" on the downs were our own flints. Now several small ones lie together, grey, sunk in the turf, one broken open and black.
- The mouse passes through the task flame and the garden's labels now: `#ui > *` had given both the mouse, and a plant under them could not be picked. Close before a new bed's sign and facing it, the sign gets the key, not the ripe carrot next door.

**Things to do on the bare coast** (`src/gather/coast.ts`, shapes in `coastmodels.ts`, `node tools/coasttest.mjs` plays all five through):
- Between the pines and the dunes: a sea-buckthorn hedge (351,460): take the cloth, spread it, shake in time with the swing, fold up what fell. A pine with bees (307,470): they hear running; come slowly for the best honey. A weaver's place (357,498): cut three tufts, choose the colour of each band: 27 baskets.
- On the marsh: samphire that jumps into the creel as one walks along the beds (-190,460); a salt garden (-150,433): set cuttings, lift the board once a day, pick green on the third day or leave it to turn red.
- New items: `sea-buckthorn` (fruit), `red-glasswort` (flower), `basket-***` (material; a shelf in the house would need house's own entry).
- Nothing to do within 40 m: 47 % of the Saltings before, 40 % with these. The rest is the west shore (fishing) and the north edge (explore).
- The creek at the beds does not feel the tide (it lies more than 60 m inland), so the samphire comes back by days and not by low water.
- Second blind player, coast (183 moves): the cloth and the hedge found and finished, "berries landing on the cloth" among the best; about a dozen shakes were too many, the bush went bare all at once, a bare bush said nothing, two bundles for a full round with the creel were too few, mushrooms among the samphire stole the key. Changed after it: five shakes in time or eight out of it, berries thin out as they fall, folding from the same place, bare bushes say where the next one is, a creel pays two thirds more, no mushrooms in the bed. To be seen from the road: a dead tree with four finished baskets at the weaver's place, bees circling over the pine with a hum from 48 m. Hedge, bees and weaver were not walked again since.
- Judge, coast, round 2: average 4.8, hedge from near 7, hedge in the evening 6.5, hollow with bees 3.5, keeps none (light 5, density 4.5, modelling 4.5, materials 4, colour 6, composition 4.5, style 4.5). Asks first for: something on the bare sand round hedge and weaver, real wood for log, stump, posts and poles, softer bees and a comb that sits in the tree, shaped light, an animal at work. Changed since, not judged: the comb in the hollow twice reminded somebody of a wound, so the bees live in a straw hive on a shelf at the pine; a driftwood bench instead of the log; coral instead of crimson glasswort; marram, sea holly, bindweed and yellow mats on the sand (`strand`).

**Snow Cross** (`src/gather/snow.ts`, shapes in `snowmodels.ts`, `node tools/snowtest.mjs` plays all of it):
- Ledge (32,-394): eight icicles ring when touched, short ones high. The wind plays four; whoever plays the same four gets three icicles, once a day. Ringing one three times breaks it off. Back in two days.
- Warm spring (8,-376): paws in, eight cushions of moss (three days), and an icicle laid in the water thaws: every second one had something in it.
- Birds' tree (-34,-400): each bunch of rowan brings a finch, five make a chord; next day they have left a feather, a cone, a stone.
- Frost flowers on the tarn's ice, north side, open from about 5 to 8.30; hold the key to lift one. Rowans give two bunches each three days; a shaken fir drops four to six cones into the snow, taken up by walking.
- New items: `rowan` (fruit), `icicle`, `fir-cone` (material), `spring-moss`, `frost-flower` (flower), `ice-bell` (gem). Wood and snow take flora's `SNOW_SHADE`; without it anything white looks green here.
- Judge, round 1: 4 of 10, keeps none (light 5, density 3, modelling 3, materials 3, colour 6, composition 4, style 4). It read the pool's red rim as a sore, the icicles as lilac carrots, the birds as balls. Rebuilt since: pale crust and broken stones round the pool, a collar of snow, thin steam; ice one sees into; stone in beds with boulders; feathers, necks and toes for the finches; a crooked tree with twigs; frost three times as dense with needles between.
- Judge, round 2: 4.5 (light 6, density 3, modelling 4, materials 3.5, colour 6, composition 4, style 4.5), birds 6, tree in the evening 5.5, spring from near 3, keeps none. Its first wish, the pool as a bun on the snow, is done since: the pool lies in the snow behind grey stones. Open from it: real strata and an uneven snow lip on the ledge, more in the empty snow in front, thinner frost, ripples in the icicles.
- Blind player 1 at Snow Cross (90 steps, day 3 from first light) used none of these: the birds' tree was too small to see from 17 m, the spring's steam knee-high behind a ridge, the ledge a rock like others. Since then: a tall plume over the spring (seen from the tarn), a sheaf of oats with a red bow on a 5 m pole by the birds' tree with nine finches wheeling round it, the ledge's four notes heard to 60 m and glints in its ice. Not played blind again yet. What they found elsewhere went to the wide country.
- Solids end where the rock ends (`tools/unseen.mjs`).
- Wide country took out its own seven icicles by the tarn, so that these are the only ones. Not walked by a blind player yet.
