# Jewelry

What is here (`src/shop/jewelry`): 13 forms, 108 designs, 4 sizes, 8 chains.

- Older forms: earrings 15, rings 15, necklaces 15, brooches 11, bracelets 10, hair 10, circlets 7, longevity locks 5.
- New forms, 4 designs each: ear cuff, cloak clasp, belt piece (buckle, chatelaine, watch and fob, garland), anklet, and tail ring. Nettle sells the card for each. Whoever has a short, thin or missing tail wears the tail ring on the ankle.
- Every piece is one body. `node src/shop/dev/connect.mjs --n 160` checks it (about 9 s) and the build stops on a fault. `--form belt --design watch` checks one thing.
- Contact sheets: `src/shop/dev/gallery.html`, worn: `src/shop/dev/worn.html` (views head, chest, bust, paw, leg, tail, all).

- The full count, `--n 5000 --top 40` (four workers, 4 to 6 minutes): 0 faults at the last run. Run it before pushing new designs.
- As the player sees it: `src/shop/dev/seen.mjs` (the hero wearing pieces in the running game) and `src/shop/dev/stall.mjs` (the stall). Judge metal there, not in the dev pages, whose light is stronger.
- Worn: earrings hang from the lower edge of the ear (frog and owl: the side of the head), pins sit in the hair in front of the left ear, the buckle is on a real belt, fur lies flat and darker under a piece, paws keep clear, and the scarf comes off for a necklace, lock or clasp. Not looked at on the new keepers.

Judges (8 needed in every category): earrings 6.3, rings 6.0, necklaces 6.0 (worn: 4), all after two rounds and before the work on worn pieces and metal. None passed. The other forms have not been judged.

Worn has judge rounds of its own: 3.5, 3, then 4 (third round: craft 6, proportion 6, material 5, variety 7, style 5). None passed. Rounds 4 and 5 wait until the material has a new approach: tuning did not move it in three rounds.

Since the third judge: `node src/shop/dev/fit.mjs` dresses all twelve animals in all 108 designs and measures them on the bent skin (1,296 dressings, 5 to 7 minutes). None floats or stands off. Open: 15 dressings with more than a third of their stones partly in the skin, seven designs of them on the frog or the otter. The test allows for the length of the coat and for a few hidden stones at the back; it knows one of each design, on one size of animal.

The bench by real keys and mouse: `node src/shop/dev/keys.mjs` (letter, Esc and reload at the wheel, empty bag, full bag, every form and design pressed, thirteen pieces made, wearing, an old save).

Developer mode, Jewelry, "Try every design": all 108 on one page, in every size and metal, to turn and to wear.

Pearl, sea glass and carnelian can be set (only with `?wide`, and the bench shows them once one is in the bag). Pearl and sea glass are never cut with corners.

Still to do: a different approach to metal and stone; tighter contact shadows; judge rounds for the forms never judged; drops that swing on the bench and when worn; a blind player at the bench; the other gems and metals of the wide country, and the great heart settings.
