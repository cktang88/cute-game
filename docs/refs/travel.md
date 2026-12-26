# The wagon (src/travel): references and rules

Pictures looked at: three photographs of English living-wagons (vardos) and one of a capybara, from Wikimedia Commons, kept in `.refs/`, never shipped. The games and the film are described from memory, not from new captures.

## What we took
- **Real vardos.** Crimson ribbed sides with gilded scrolls, a bowed roof on ribs with carved brackets at the porch, lamps beside the opening, back wheels clearly larger than the front, cream running gear with coloured lines, a step between the wheels.
- **Animal Crossing, boat and bus.** The ride is a rest, not a loading screen: somebody talks, and it can be skipped.
- **Stardew Valley, minecarts.** A short list, one press, no preparation.
- **Catbus, for the feeling only.** It comes to you out of the landscape, warm and lit, a little absurd and entirely trustworthy. No likeness.
- **A capybara.** Blunt square muzzle, small ears set high and far back, half-closed eyes, barrel body, short legs.

## Rules
- It never appears or vanishes in view. A call starts it behind a hill, behind the lens or beyond the bend, 34 to 90 m away by road; it is there in about 10 to 20 s.
- It uses the paths and nothing else (`road.ts`): every path at one metre, pushed clear of walls and trunks; corners become bends.
- It stops for the hero and for animals, rings once, and waits. Neighbours are led aside.
- Home is free. Elsewhere 4 to about 10 petals; without petals a common flower; with neither, on the house. Nobody is ever stranded.
- Home, the village and the lavender are always on the list; every other place once it has been found.
- "Doze" at any time: short fade, the clock moves on by the time the road would have taken, the map opens along it.
- From eleven at night to six in the morning it sleeps.
- The Kite Overlook's ramp is too steep (0.58): the stop is at its foot and the driver points the way.
- The capybara does the talking and the pulling. A neighbour on the other cushion is a passenger, says so, and says goodbye: a first blind player took the passenger for the driver, and then for a driver who had vanished.
- The lens rides beside the wagon, level with whoever sits there (`film()` in `wagon.ts`): it looks four seconds down the road for walls and trunks and moves over or closer in good time. The mouse always wins.
- Getting off early gives back the petals for the road not driven.

## Blind judging of the looks (0 to 10, pass is 8 in every category)
| Round | Silhouette | Materials | Capybara | Harness | Light | Night | Style |
|---|---|---|---|---|---|---|---|
| 3 | 6.5 | 4.5 | 5 | 5 | 5 | 5 | 4.5 |
| 4 | 7 | 6 | 5.5 | 6.5 | 6 | 6.5 | 5.5 |

**Not a pass.** After round 4: heavier lids, set-in nostrils, a coat with light and dark in it, worn gilt over its own shadow, a rolled canvas bed, a back window that faces out, mud on the rims, softer front lamps. That version was looked at in ten frames but **not judged**: the director closed the rounds.
Second blind player (before the later lens and look changes): home to the lavender in 1 min 52 s; clarity 8, convenience 9, charm 9, lens 5. No player has tried it since.

## Blind player, second time (26 December, empty save, low)
Home to the lavender and back without walking, in 17 calls; the bell was found through the map's line "Ring a bell post" about 20 s after the start. Clarity 7, convenience 9, charm 9, camera on the ride 6 (5 before), look 8.
- **Not told early enough**: neither the letter nor the world names the bell; bell posts are not on the map; "Go to a place I know" is empty on the first day and does not point to the wagon.
- **On the way**: the task card changed by itself three times (box, waterwheel, chess); it and the place sign cover the capybara's bubble; the map does not show where you are going or how far it still is.
- **Lens**: a lamp post close before it. 21 of 884 moments on three rides. Tried: moving the front plane 3 m out. It opened bushes (3 of 4 blind pairs won) but cut a bell post into a stump, clearly lost; with posts kept whole most of the gain was gone. Left out.
- **"Scrapes the wall"**: measured, it does not. Its middle keeps 1.25 m from houses; the only tighter place is between the parapets of the bridge.

## The lens on the ride, planned ahead (26 December)
`src/travel/lens.ts` works out the whole way of the lens when the ride begins, since the road is known: for every stage of about 3 m, 48 directions and 3 heights are marked for walls, trunks, bushes, posts and rising ground, and the cheapest way through is taken that turns no more than one step a stage. A lens that reacts dodges late and quickly; this one drifts. Distance is fixed (7.4 m), it aims 1 m before the axle, a little to the side of the animal so that the face shows. Looking round with the mouse always wins; 2.5 s later it finds its way back.
- `node tools/ridecam.mjs` measures it. Fastest turning over five rides 15 degrees a second (before: 115 to 347 for single frames), nodding 7 at most, distance to the wagon almost still.
- Blind judge, 16 stills of home to lavender: reacting lens 4.5; planned 6.5; with the face and road ahead 6.5, chosen over the version before each time. Not 8. Left over: the tree in the village square and one bush still pass before the animal, posts cross the wagon for a moment, and forty seconds at one distance are calm but even. It asks for slow moves closer; that is zoom, so it is left out on purpose.
- The last change (trunks and bushes also kept off the animal and the passenger, not only the middle) was looked at but not judged.
