# Jewelry

What is here (`src/shop/jewelry`): 13 forms, 108 designs, 4 sizes, 8 chains.

- Older forms: earrings 15, rings 15, necklaces 15, brooches 11, bracelets 10, hair 10, circlets 7, longevity locks 5.
- New forms, 4 designs each: ear cuff, cloak clasp, belt piece (buckle, chatelaine, watch and fob, garland), anklet, and tail ring. Nettle sells the card for each. Whoever has a short, thin or missing tail wears the tail ring on the ankle.
- Every piece is one body. `node src/shop/dev/connect.mjs --n 160` checks it (about 9 s) and the build stops on a fault. `--form belt --design watch` checks one thing.
- Contact sheets: `src/shop/dev/gallery.html`, worn: `src/shop/dev/worn.html` (views head, chest, bust, paw, leg, tail, all).

- The full count, `--n 5000 --top 40` (four workers, 4 to 6 minutes): 0 faults at the last run. Run it before pushing new designs.
- Cost and shimmer: `src/shop/dev/cost.mjs`. All the metal of a full stall is about 2% of a frame (software rendering, medium). It also walks the camera past the hero at 5 m.
- Worn at 5 m: chains have fewer and bigger links than on the bench, wire is thicker, and metal too small to hold a picture goes to one quiet colour. Rings and bracelets go round the paw, not the wrist: the skin at the wrist is wrung thin when the arm hangs.
- Blind player, first gem to first sale (15 min of game, 177 commands): made four pieces, sold a ring, bought the brooch card, would go on. Fixed from their report: a ring too small and dark to see on a paw (its head is drawn larger when worn, driftwood is paler); studs beside their stand; a ring cut off at its cushion; a worn piece that stayed on after it was given or sold; a chosen card with dark words on dark; "Your book" showing Ansel's drawings as yours; the tray line. Not mine, passed on: E picks a gift, the followed job changes by itself.
- Found on the way: every ring band, bracelet band and stone collar was drawn inside out, so one looked through its front at its far wall. Now solid, and connect.mjs fails if it comes back (94 of 300 pieces before, 0 of 5,000 now).
- Judges, not passed; no frame kept in any round. Worn, six rounds, for how it sits: 3.5, 3, 4, 4, 4, 5. Round six: craft 6, proportion 6, material 5.5, variety 7, style 5.5 (lock 7, lavalier 6.5, earrings 6, buckle 5.5, circlet 5, hairpin 4.5, ring 4).
- The ten other forms, two rounds: craft 5.5 then 6, proportion 5.5 then 5.5, material 4.5 then 5, variety 7 and 7, style 5 then 5.5, stall 4 then 4.5 (circlet, brooch, cuff, lock 6.5; hairpin, clasp, tail ring 6; anklet 5.5; bracelet, belt 5).
- Done between those rounds: hanging earrings start from a button on a visible part of the ear (a clip for frog and owl); necklaces lie on the skin and long drops follow the belly; pieces press into their cushions and shade the cloth; broad woven faces are plaited; few large scrolls instead of many small ones; no black emerald.
- They still ask for: a thick visible band and a smaller stone on the ring; a curved stem and clear flowers on the hairpin; silver that turns warm in the evening; a flat stitched belt; stands smaller and darker than the pieces; bigger charms; a watch with a dial one can read; lock drops that do not look like nails.
- As the player sees it: `src/shop/dev/seen.mjs` (the hero wearing pieces in the running game) and `src/shop/dev/stall.mjs` (the stall). Judge metal there, not in the dev pages, whose light is stronger.
- Worn: earrings hang from the lower edge of the ear (frog and owl: the side of the head), pins sit in the hair in front of the left ear, the buckle is on a real belt, fur lies flat and darker under a piece, paws keep clear, and the scarf comes off for a necklace, lock or clasp. Not looked at on the new keepers.

Judges (8 needed in every category): earrings 6.3, rings 6.0, necklaces 6.0 (worn: 4), all after two rounds and before the work on worn pieces and metal. None passed. The other forms have not been judged.

Worn has judge rounds of its own: 3.5, 3, 4, then 4 (fourth round: craft 6, proportion 5, material 5.5, variety 7, style 5, worn 4). None passed. One round is left. The fourth came after the new metal and stone, and it moved material by half a point: what holds the score down is how pieces sit in fur, and thin parts that break up at a distance.

Metal and stone: broad metal is chased with raised scrolls over a dark ground, thin wire stays polished, enamel lies over the same work, cut stones show light beside dark, cabochons hold a window. Shaders in `smith.ts` and `gems.ts`.

`node src/shop/dev/fit.mjs` dresses all twelve animals in all 108 designs and measures them on the bent skin (1,296 dressings, 5 to 7 minutes). It did not look for stones that had lost their metal until the end of December; two hairpins had them on every animal, now fixed and tested. Open: see the last run; what is left is stones partly in the skin, mostly bracelets on the thicker paws. The test allows for the length of the coat, and knows one of each design on one size of animal.

The bench by real keys and mouse: `node src/shop/dev/keys.mjs` (letter, Esc and reload at the wheel, empty bag, full bag, every form and design pressed, thirteen pieces made, wearing, an old save).

Developer mode, Jewelry, "Try every design": all 108 on one page, in every size and metal, to turn and to wear.

Pearl, sea glass and carnelian can be set (only with `?wide`, and the bench shows them once one is in the bag). Pearl and sea glass are never cut with corners.

Still to do: what the last two judges asked for (below); judge rounds for the forms never judged; drops that swing on the bench and when worn; the other gems and metals of the wide country, and the great heart settings.
