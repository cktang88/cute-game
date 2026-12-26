# Jewelry

What is here (`src/shop/jewelry`): 13 forms, 109 designs, 4 sizes, 8 chains.

- Older forms: earrings 15, rings 15, necklaces 16, brooches 11, bracelets 10, hair 10, circlets 7, longevity locks 5.
- New forms, 4 designs each: ear cuff, cloak clasp, belt piece (buckle, chatelaine, watch and fob, garland), anklet, and tail ring. Nettle sells the card for each. Whoever has a short, thin or missing tail wears the tail ring on the ankle.
- Every piece is one body. `node src/shop/dev/connect.mjs --n 160` checks it (about 9 s) and the build stops on a fault. `--form belt --design watch` checks one thing.
- Contact sheets: `src/shop/dev/gallery.html`, worn: `src/shop/dev/worn.html` (views head, chest, bust, paw, leg, tail, all).

- The full count, `--n 5000 --top 40` (four workers, 4 to 6 minutes): no loose part in the last run; 6 pieces with a small fault, all rare mixtures of older designs (four with wire or enamel up to 0.3 mm inside a stone, two large grass rings with a part drawn inside out). Open. Run it before pushing new designs.
- Cost and shimmer: `src/shop/dev/cost.mjs`. All the metal of a full stall is about 2% of a frame (software rendering, medium). It also walks the camera past the hero at 5 m.
- Worn at 5 m: chains have fewer and bigger links than on the bench, wire is thicker, and metal too small to hold a picture goes to one quiet colour. Rings and bracelets go round the paw, not the wrist: the skin at the wrist is wrung thin when the arm hangs.
- Blind player, first gem to first sale (15 min of game, 177 commands): made four pieces, sold a ring, bought the brooch card, would go on. Fixed from their report: a ring too small and dark to see on a paw (its head is drawn larger when worn, driftwood is paler); studs beside their stand; a ring cut off at its cushion; a worn piece that stayed on after it was given or sold; a chosen card with dark words on dark; "Your book" showing Ansel's drawings as yours; the tray line. Not mine, passed on: E picks a gift, the followed job changes by itself.
- Found on the way: every ring band, bracelet band and stone collar was drawn inside out, so one looked through its front at its far wall. Now solid, and connect.mjs fails if it comes back (94 of 300 pieces before, 0 of 5,000 now).
- **Look closed (director), judges not passed (8 needed), no frame ever kept.** Last worn round: craft 6.5, proportion 6, material 6, variety 7, style 5.5, worn 5 (necklace 7, lock 6.5, buckle 6.5, hairpin 6, earrings 5, circlet 5, ring 4.5). Earlier rounds for how it sits: 3.5, 3, 4, 4, 4, 5.
- Last round of the ten forms: craft 6, proportion 6, material 5.5, variety 7, style 6, stall 5.5 (brooch 7, circlet and tail ring 6.5, cuff and lock 6, hairpin, bracelet, clasp and anklet 5.5, belt 5). The aim, no form below 6, was not reached.
- They still ask for: earrings clear of the red panda's head; a circlet with one visible band and shadow under it; a darker stone on the ring; silver engraving with fewer, wider grooves; stones deeper in their collars; a motif of its own for each lock; wrapped strands on plain straw parts; a curved garland.
- As the player sees it: `src/shop/dev/seen.mjs` (the hero wearing pieces in the running game) and `src/shop/dev/stall.mjs` (the stall). Judge metal there, not in the dev pages, whose light is stronger.
- Worn: earrings hang from the lower edge of the ear (frog and owl: the side of the head), pins sit in the hair in front of the left ear, the buckle is on a real belt, fur lies flat and darker under a piece, paws keep clear, and the scarf comes off for a necklace, lock or clasp. Not looked at on the new keepers.

Metal and stone: broad metal is chased with raised scrolls over a dark ground, thin wire stays polished, enamel lies over the same work, cut stones show light beside dark, cabochons hold a window. Shaders in `smith.ts` and `gems.ts`.

`node src/shop/dev/fit.mjs` dresses all twelve animals in all 109 designs and measures them on the bent skin (1,308 dressings, 5 to 7 minutes). It did not look for stones that had lost their metal until the end of December; two hairpins had them on every animal, now fixed and tested. Last run (26 Dec): 12 of 1,308 with a fault, none in the new pieces; what is left is mostly stones partly in the skin, mostly bracelets on the thicker paws. The test allows for the length of the coat, and knows one of each design on one size of animal.

The bench by real keys and mouse: `node src/shop/dev/keys.mjs` (letter, Esc and reload at the wheel, empty bag, full bag, every form and design pressed, thirteen pieces made, wearing, an old save).

Developer mode, Jewelry, "Try every design": all 109 on one page, in every size and metal, to turn and to wear.

Pearl, sea glass, carnelian and malachite can be set (only with `?wide`, and the bench shows them once one is in the bag). Pearl, sea glass and malachite are never cut with corners.

Setting by hand (`setting.ts`): after the cut the stone is set with a few touches or by holding the key, 2 to 4 seconds. It cannot fail and does not change the worth. "Do it for me", and after two pieces of a form an offer to have it always done (taken back on the Setting tab). `node src/shop/dev/setting.mjs NAME ids` shows it frame by frame and tests the offer.

Worn together: one piece for each of nine places (`PLACES` in `spec.ts`; `wear`, `unwear`, `wornAll` in `state.ts`; the look carries `jewels`, and `necklace` is the last one put on). Buckle, brooch, hairpin and bracelet look for a place where they touch nothing. `node src/shop/dev/many.mjs 4` counts what still touches: mostly the ends of a circlet against an earring, slightly. `play.mjs wearing` tests the rules. What is new is made ready in slices of 5 ms a frame (`wearTick`, `calm` in `worn.ts`) and the old things stay on until then; `node src/shop/dev/slices.mjs ids` measures it: 0.2 to 1.4 s of work here (slow machine), nearly all slices under 50 ms, one of 80 to 180 ms for the largest pieces.

**This stream is closed** (owner, 26 Dec). Open, for whoever comes next:
- Four cuts, and money from "The same again": both want a player over several days. Nobody blind has played the new cutting.
- Whether the prompt "Watch ... try it on" (about four seconds) is noticed. Nothing here was seen on a real graphics card.
- Not begun: sets (Shop's wish: `belong(a, b)`, asked for one piece after another, no bonus), cloisonne, the other metals of the wide country, the great heart settings (waiting for the hearts), a look at jewelry on the new keepers.
- Only hairpins swing when worn (`SWAYS` in `model.ts`); earrings and necklaces swing at the bench only.
- "The wrong place name" that the interface session had for us never arrived in words; nothing wrong was found at the bench.

**A buyer tries it on** (`jewelry/tryon.ts`, phase `try` in `trade.ts`): within 14 m of you they put the piece on where they stand, look down at it, then the face, then (1.9 s) cheer or droop, and only after that the words. The camera comes only on E ("Watch Isolde try it on"), and gives itself back; E or cancel ends it sooner. Off again unless bought. `node src/shop/dev/trying.mjs [NAME [who.form.1]]` tests it, with a NAME it makes pictures. A bracelet follows the twist of the wrist (`follow` in `worn.ts`): before, it sank into any raised arm.

**The bench after a blind player** (26 Dec): four cuts instead of eight; the due line is orange, the light white; a miss says "Not yet" or "Just past"; the diamonds are explained beside the wheel; the finished wheel stone stays to be seen; the wheel's card stands on top and has the focus; what lies ready is something you can make. **The same again**: pieces from the book for which the bag has everything, one press each, as well made as last time (`S.deft`); also on the result page. `node src/shop/dev/play.mjs again`.

**From Jiangnan** (`docs/refs/jiangnan.md`): the *ping an kou*, a jade disc that nothing but cord holds: a lark's head through the hole, a vajra knot above it (`Smith.vajra`), a bead of metal between two small knots on each side, a sliding knot at the nape. It has one shape of stone (`ONE_CUT` in `spec.ts`) and no setting, so the last step at the bench ties itself. Jade has soft cloud in it now instead of dark veins. The *step shaker* (buyao, `hairpin.sway`) was there; its strings now really sway. No judge who knows the real things has seen either.

**What hangs, swings** (`swing.ts`): small damped pendulums that lag behind whatever carries them. At the bench and in the trays everything that hangs does; worn, the hairpins with drops: a tremble when idle, about 25 degrees when walking, plumb at rest.

**Pictures at the bench**: empty places first, the open page before the hidden ones, a pale round until they are there. All pieces of one design are seen from where the first looked best (`userData.like` in `linocut.ts`), and only from the front. Here, in software: about 5 s for twelve after opening, before 8 to 9 s.

**Tools**, all in `src/shop/dev`, run from the root: `connect.mjs` (nothing floats), `fit.mjs` (on every animal), `many.mjs` (worn together), `slices.mjs` (putting on does not stop the game), `keys.mjs` (the bench by real keys, long; `keys.mjs old` is the short part), `play.mjs again|wearing|trays|unlock`, `trying.mjs` (the buyer), `setting.mjs`, `cost.mjs`, `page.mjs '/src/shop/dev/gallery.html?ids=...' NAME` (a contact sheet), `seen.mjs` (on the hero in the game). Pictures go to `.shots/`.
