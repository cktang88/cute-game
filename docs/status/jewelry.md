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

Worn has judge rounds of its own: 3.5, 3, then 4 (third round: craft 6, proportion 6, material 5, variety 7, style 5). None passed. Next, from the third judge: ring band closed round the wrist; belt gap on the bunny, pin strands cut on the owl, lock bells buried on the mouse; a clip for the owl; circlet ends behind the ears; tighter contact shadows; relief and enamel on the lock plate, clearer cabochons, thicker chains.

Still to do: judge rounds; drops that swing on the bench and when worn; the "Try every design" page; a blind player at the bench; gems and metals of the wide country, and the great heart settings.
