# Shop, jewelry, villagers
**In:** a jewelry designer (8 forms, 3 metals, 3 finishes, up to 3 stones from 8 gems, a cut for each stone from 10, 7 settings, 10 details; some forms and details are bought or earned), the cutting step, stands for each kind of piece, the stall (14 spots, 3 tiers, prices, customers, haggling, honesty box), Nettle's cart, Fennimore's table, the notice board (41 wants), 11 villagers with routines, about 15 conversations, 25 or so idle lines and a 5-step story each, gifts, the first letter and the last one. The Chinese half of the design set (longevity lock, hairpin with drops, jade peace ring and gourd, lotus seat, ruyi clouds, moon gate, kingfisher enamel, old gold, bamboo, ginkgo, knot and tassel) comes from the references in `docs/refs/shop.md`.

**After the second playthrough:** nothing is told twice. A villager has at most two pieces of news a day, or one story step; the first meeting is only hello, and stories start the day after. With no news they say something short about the weather, the hour, what you wear, what sold or where you have been (`people/idle.ts`). Lines that mention an event check it (`S.did`, `w.at`, other people's steps). Fennimore's "All" button shows what he will really pay. `play.mjs talk` plays 26 days and fails on any repeat, on two steps in a day, or on an idle line coming back within 12.
**Ansel's story, all ten steps** (`ansel.ts`, `evening.ts`, plan in `docs/refs/story.md`): slip, key, tin, moonstone for the ninth lantern, jade from the Grotto's song, a ring for nobody, white lavender, a circlet kept by whoever you show it to, the Long Evening on the green, then the letter and the kettle. Saved by step name in `S.tale.done`; saves that ended the short version go on with the middle steps. `play.mjs ansel` plays it ignored, half done, out of order, with a missed evening and from old saves.
**After the third playthrough:** everybody in the ring can be danced with ("Dance with ..."), and a borrowed partner's place is taken by Tilly. The opening cuts between Tilly, Wick and Isolde so both spoken lines are seen. The village talks about the party for three days and Isolde's older lines are retired. A ring or circlet made that day is recognised at once; Isolde's needs the white lavender, chosen at the bench ("Woven round it") and visible in the piece.
**Money** (`market.ts`): each villager has savings that grow daily. The village buys two jewels a day outright (three on days 1 and 2, when anything up to 240 is affordable); after that people ask you to keep a piece and come back on the day they name with the money. Fennimore has a table budget. `play.mjs purse` plays 12 busy days: about 470 petals by day four, 2,560 in all, 280 a day in the second week.
**Mending the valley** (`works.ts`, words in `people/works.ts`, plan in `docs/refs/valley-mends.md`): footbridge (Dorrit, Marlow) and wheel (Nettle, Bettony), from the first complaint to what is different next day. Dorrit's and Marlow's days change, villagers walk over the bridge, the bench cuts a plain aquamarine for the wheel. Told people's troubles are in Intentions. `play.mjs works` plays them asked for, then done alone and undone. Fountain (Wick, Sable) too. **Barnaby** (`lost.ts`, `people/lost.ts`): one misty evening after the bridge and one more work, four pages lead to the Fallen Giant and you walk him home; the evening waits for you. Afterwards a bench there and a light in front of every house. `play.mjs lost`. Not read by a fresh reader yet. **The mill** (Tilly, Isolde): seven years of "no wind", forty yards of stage curtain, a bread table by Bettony's afterwards; lines that need a turning mill wait for it. `play.mjs mill`. Next: bell, lamps. **The order book** is a page with three orders, what each needs and what you have.
**The story finds you** (`hail.ts`, words in `people/hail.ts`): about 40 s into play Dorrit runs up, wherever you are (she knocks if you are indoors), says what is broken and starts the footbridge; old saves that never heard it too. Anybody you talk to while you follow nothing of the story ends on whom to see, and that lead starts. The workbox is never needed. Off in `?test=1` (`__shop.hail.hail.on = true`). `play.mjs orders` plays five orders (box shut, box first, speaks to nobody, finds things first, old save) to the end of the first order and three mendings.
**Leads** (`leads.ts`): every start point, letter, step and place for the workbox, footbridge, wheel, fountain, Ansel's three orders, the Evening, the kettle, notices and evening callers. One new letter a morning, or at once if there would be nothing to do; standing at a broken thing starts it too. Titles at most 26 letters, steps 34. `play.mjs leads` walks from an empty save to the end and fails if there is ever nothing known to do.
**After the story** (`after.ts`): each evening from about six somebody waits by the stall wanting one piece, eleven in all, up to three open. Each hangs a paper lantern in its stone's colour; after the last a postcard comes. Nettle's cart then offers a gramophone (900; an evening's dancing any night for 60) and a painted sign with the stall's name (600). `play.mjs after`.
**The Long Evening** opens at about 18:25 on its one night. When you reach the green the view cuts to the whole ring, all in place, with a gap for you; picking prompts are off (`quiet` in `src/core/interact.ts`). `eveningOn()` says whether it is on. Dusk light there is world's.
**The Evening's visual judge, one round, not passed (8 needed):** light 6.5, composition 4.5, characters 6, environment 7, materials 6.5, style fit 6. No keeper; the late talk with Tilly came nearest. Changed since, not judged again: dancing with somebody is now seen side on, close, with the other couples kept out of the way. Open, for others: about forty lanterns all equally bright, few pools of light on the paving (world, explore); one head and eye shape for every species, sphere hands, stippled fur edges (critters); small blue blocks on the green by Wick, same-sized slabs with the same moss (explore); bloom softens the middle distance (render).
**Jewellery is worn as itself** (`jewelry/worn.ts`, through critters' `adorn`): the bench model, made light (about 2,500 to 8,000 triangles, 700 to 4,400 at low, gone past 16 m), fitted to each animal by measuring its body, for villagers, player and mirror. All eight forms looked at, on eleven kinds between them. Weak: the frog's hairpin mostly sits behind its eyes. Critters checked the mirror, running and jumping.
**Idle lines:** about 170 of 270 rewritten in three passes. Two fresh readers, before and after the second pass: voices 7 and 7, free of machine sound 6 and 6, charm 8 and 8; clipped last lines 31 then 22 of about 120. The third pass is not judged. First version after a blind reader heard one shape too often (short, short, dry last one). Bettony never ends dry. A place or a sale is remarked on by two villagers at most.
**Puzzles:** the Grotto teaches crystal points, the Stones moon phases; after chess Sable sits at the far stool on odd afternoons.

**Judges, five rounds, not passed (8 needed):**

| | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Stall and props | 6 | 6 | 6 | 6 | 6 |
| Jewelry and stones | 6 | 6 | 7 | 6.5 | 6.5 |
| Bench UI | 6.5 | 7 | 7 | 7 | 7 |
| Composition and light | 5.5 | 5.5 | 6 | 5.5 | 5.5 |
| Conversation | 6 | 6 | 5.5 | 5 | 5.5 |
| Style fit | 6 | 6.5 | 6.5 | 6.5 | 6.5 |

No keeper frame; the night stall and the lotus pendant on the bench came nearest. Automatic fails still open: weak foreground (paving) by the stall, simple shapes in the back-shelf jars and drawers, repeated moss slabs, clipped "Read the notice board" prompt, speckled fur edges.
Set-up takes about 500 ms here on the software renderer (was 930); the budget is 400. Two thirds of it is painting material textures.
**Triangles** (`tools/cost.mjs`, village spot): furniture 31k at low, shadows of the whole village 124k to 59k. Groups are named `shop:*`; `src/shop/cost.ts` swaps true shadows for blocks past 22 m and hides everything past 90 m. Standing at the counter the stall is 97k low, 111k high. `shop:villager` (77k low, 199k high) is bodies from the critter stream.
## Writing, three hostile reviews (whole script, beside real quoted lines from Frog and Toad, Moomin, Night in the Woods or Spiritfarer)
| | r1 | r2 | r3 |
|---|---|---|---|
| voices | 7 | 7 | 7 |
| humour | 7.5 | 7.5 | 7.5 |
| the long stories | 8 | 8 | 8 |
| player replies | 5.5 | 6.5 | 7 |
| notice board | 8 | 7 | 6.5 |
| free of AI habits | 4.5 | 6 | 5.5 |

**Not passed** (8 needed everywhere). Changed: contractions and italics set per person, morals cut from story endings, practical replies, eleven plain or cross talks, talks retired once their story moves on, ten notices rewritten as errands. The last batch (named faults, notices) came after r3 and has not been judged. Barnaby and Isolde were rewritten after that and about 35 closing lines cut.
**Fresh reader of the first three works** (before the last fixes): clarity 6, voices 9, humour 8, emotional truth 9, 8 and 7, machine habits 6, errand feeling 6. Since then gifts and orders happen inside the talk, the reader's facts are corrected and the stone's thief is asked about; not read again.
**Weekdays** (`week.ts`): a day named by anybody is kept, or plainly past. Teasel the dormouse is at home on Tuesdays (`people/teasel.ts`; room by the café stream).
**Voices, blind test** (44 lines without names, one fresh reader per sheet, same draw for old and new; guessing gets 4): after meeting everyone once, old script 23, new script 31. Cold, from names and jobs only, 20 and 21. Weakest: Bettony 1 of 4 (more habit added since, not retested), then Tilly and Marlow. One rule per person is in `docs/refs/shop.md`.
**Rules for more lines:** stop on the fact; one joke type per person; no feelings said aloud; no "thing with feelings" jokes.

**Bench:** metal reads a 512 x 256 studio directly (`painted.ts`); the Piece tab ends with the last eight designs made, or Ansel's sketches. **Setup** 361 ms: wood, cloth, stone and studio are painted in `looks.worker.ts`, by hand if there is no worker.
**After the first playthrough:** answers sit under the villager's own last line (no more "looks at the weather"); one talk is never told twice in a sitting. Talk camera: a two-shot for the first line, then the speaker's face (about a quarter of a wide screen, half of a phone, where there is no two-shot). `sight.ts` gathers the solid triangles nearby once per talk and picks an angle that sees the face; plants shrink aside. It hands the view back on its own side. Checked on all eleven at 1280 x 720 and 390 x 844, one spot each. From day 3, a third similar jewel or stone sold that day fetches 10% less, each one after that 10% less again, down to 60%; something new gets 6% more (`market.ts`). Eight mixed jewels lose 4%, eight the same 22%.
**Your name** (`journal.me`): `people/name.ts` cleans it (letters and digits, 14 at most, '' if nothing is left) and villagers read it as `w.you`. Sable enters it in the register, Dorrit reads it off an envelope, Barnaby always has it slightly wrong, Nettle will not say it until you are friends. No name, no such lines. `play.mjs name` tries 29 odd names.
**Next, in the shop:** jade that glows, crisper gold, resculpted shelf clutter, props in paws.

## For other streams
- Camera: by day it sits high behind the hero, so paving fills half the frame at the stall. Every judge put this first or near it.
- World: one bright pool of light on the stall by day, quieter flowers behind it. The dark lamp post by the notice board cuts that view in two.
- Critters: brows and eyelids that read at conversation distance, a talking gesture in `acts.ts`, white specks along fur edges.
- UI: the interact prompt is cut off at its right edge while it opens.
- `openBench(ctx)` and `buildBench()` from `src/shop/index.ts`.
- `ctx.weather.kind` ('clear' | 'wind' | 'mist' | 'grey') is used in conversation if anybody ever sets it.
- House: the umbrella dream came on days 8, 9 and 10 (`DREAMS` in `src/house/use.ts`).

**Check:** `node src/shop/dev/play.mjs opening|wants|talk|designs|routine|name|ansel|purse|after|works|leads|gifts|esc|week|lost|mill|orders` (`leads` takes about four minutes).
