# The Makers: one hand for every ruin, sign and Work

*Owner: explore. Code: `src/explore/makers.ts` (parts and signs), `src/explore/places/signs.ts` (the six in the valley), `src/explore/places/saltings.ts` (the first land). Anybody who needs a piece of the Makers' work uses these parts, never a look-alike.*

## Who they were, in one breath
People who thought a year was a thing one could look after, like a clock. They left no writing, only things that still nearly work. What they looked like is told twice and never in words: a sleeping stone face in the Elderwood, and an outline on a door there, which is yours. Never a warning, never a trap: the Makers are kind, thorough, and gone.

## Where the look comes from
Three things in the valley are theirs already, and everything grows out of them: the aqueduct (pale blocks, round arches), the Listening Stones (big plain stones with one line of light), the sundial (a round, a bronze pointer, the sky as the engine).

Real things kept in mind. Photographs could not be fetched on 26 December (Commons, Openverse and the Library of Congress all refused), so these are from knowledge and still want a picture sheet:

| Real thing | What we take |
|---|---|
| Jantar Mantar, Jaipur | instruments as big as buildings; the stair is part of the instrument; scales cut into stone |
| Newgrange and its carved kerb | signs cut shallow in a big rough stone; light that comes to one place on one day |
| Antikythera mechanism | green bronze, wheels inside wheels, a small thing that knows the sky |
| Tide mills | a pool, a gate, a wheel, and patience: water is let in when it offers itself |
| Saint Michael's Mount, the Broomway | a way that is there only when the sea allows |
| First-order Fresnel lens (4 m high, 2 m across, floating in mercury, turned by one finger) | rings of glass round a small flame; tons of it, moving without effort |
| Hama's norias | wood, water, a low groan one hears before one sees |

## Nine rules
1. **Round in plan, stepped in height.** Rings within rings. A straight wall is a neighbour's, not a Maker's.
2. **Pale limestone**, honey to grey (`PALE`), blocks of half a metre and more, soft edges, every joint a shadow. `drum` for walls, `annulus` for floors and copings, `horseshoe` for a way through.
3. **Bronze only where something moves or is held.** Green and matt where weather has it, gold where hands go. Gold therefore means *touch this* (`bronze(b, worn)`).
4. **One line of blue glass** (`GLASS`). Dark while the thing sleeps, lit when it is awake. No other colour glows.
5. **Numbers are studs** (`studs`), never figures. Nothing is written.
6. **The sky or the water does the work.** A Maker never pushes a stone up a hill: a moon lifts the sea, a shadow opens a door, wind turns a vane.
7. **You see the whole machine.** No hidden wheels: what you handle, what it moves and what it is for stand in one view, the aim highest.
8. **Broken gently.** Something stopped, silted or fell off. Break a silhouette in one place only, and let the land grow on it: weed and tide lines in the Saltings, roots in the Elderwood, reeds, heather, dust, ice.
9. **It answers.** Every handle does something at once, right or wrong, and nothing has to be done fast.

Sound: one low stone hum for a machine at rest, one glass note when it wakes, both in the scale of the Listening Stones.

## The six signs
Each stands in a ring, and **the ring is open at one place. With north at the top, the gap points to the land the sign belongs to.** Nobody says so. A player who has learnt one sign will find the stone at home lit, and see where the others point.

| Sign | Drawn as | Gap | Land | Its stone in the valley |
|---|---|---|---|---|
| Star | a star of four long points and four short | north | Whitecap | Glimmer Grotto, in the way in |
| Wind | a line that curls, a line below | north-east | Harrow Heath | Kite Overlook, by the kites |
| Sun | a round with eight rays | east by south | Amberlands | Kite Overlook, by the sundial |
| Water | a moon over three waves | south | Saltings | under the arch of the aqueduct |
| Stone | two uprights, a lintel, a ball between | south-west | Drowned Wood | in the middle of the Listening Stones |
| Seed | an almond with a stem and two leaves | north-west | Elderwood | at the foot of the Old Mother |

- `SIGNS[id]` name, land, gap. `signPath(id)` an SVG path in a box from -1 to 1, for map, journal and letters (stroke, no fill, width about .11).
- `carve(b, id, r, 'cut' | 'bronze' | 'glass')` upright, `carveFlat` on the ground with its gap truly pointing.
- Learnt: `found.has('sign-water')`, or `knows('water')` from `places/signs.ts`. Looked at in the valley: `found.has('mark-water')`.

## What a Work is
Three parts, always in this order, all visible from the first step: **the arm** (what reaches for sky, sea or wind), **the heart** (a setting for a jewel in the shape of its sign's ring, open at the gap), **the hand** (one golden wheel). It is mended with things of the land, woken with a jewel from your own bench, and set going by hand. Then the blue line runs from the heart outwards, and the land changes while you watch.

## Puzzles
The aim is the highest thing and is seen first. The means are gold. Any way that works is right: the drowned stair looks whether you can climb it, not whether you did it in our order. Three hints come by themselves (`site.ts`): a shimmer on the next thing, the step in other words, an offer to do it.

### The drowned stair (Saltings, Water)
A round basin whose water follows a stone moon. Wind the moon up its rail and the water stands up in the ring, over the wall and all; one can swim in it and fall out of its side. Six pillars float in it, each with a pin on the wall. A pin holds its pillar where it is. Pin each a little higher than the last, let the moon go down, and there is a stair to the disc in the tower. `tools/tidestair.mjs` plays it, and tries to cheat.

### The Tide Mirror (Saltings, the Work)
A stone crescent on three round steps holds a silver dish nine metres across, face down. Four panes have fallen out (sand, round wall, keeper's cottage, cliff); the golden wheel is buried; the ring in the bud of stone before it is empty and takes any piece from the player's bench with a stone that remembers the sea. Three turns, and the mirror looks up, the blue line runs round the crescent and down the steps, and the sea comes in. Afterwards the wheel calls the sea in, sends it out, or lets it be, so nobody ever has to wait for a tide. `tools/tidemirror.mjs` plays it.

### The shadow doors (Elderwood, Seed)
Round millstone doors, like those of the underground cities of Cappadocia, each with an outline cut into it and a bowl of kept sunlight in the ground before it. The shadow on the door is real: whatever stands between lamp and door is drawn there (`src/explore/shadowdoor.ts`), the player included.
- The first wants somebody. Seven stones lead from the lamp to the door; on one of them your shadow is as big as the outline. Stand still.
- The second wants a seed. Three bronze branches on turning stones, a lamp on a rail. Of the 2,560 ways to set them, one makes the sign. `tools/shadowdoors.mjs` tries them all, then plays both doors.

### The Root Loom (Elderwood, the Work)
A bronze hoop held by two living trees and strung with seven roots, like a harp. Let neighbours change places until none cross (each sounds its note when it hangs straight), set a jewel of amber, jade or emerald (malachite, once there is any) in the shuttle, turn the golden wheel three times. Then water climbs the roots and the trunks. Afterwards the wheel plays it. `tools/rootloom.mjs` plays it.

## Awake glass
`living(part(...))` gives a lit part the Makers' glass: light that pools, thins and runs on slowly, weak at the joints. Never an even line.

## The Grass Bird, on the plains (`places/grassbird.ts`, `tools/grassbird.mjs`)
From life: hill figures (the Uffington horse is 110 m long, and people scoured it every few years or it closed up) and mown stripes. Grass that leans away from you shows its broad lit side and looks pale, so a lane is real blades lying the way the comb went, not a painted line. A swallow 30 m across with one wing; drag the comb from stone to stone as the other wing goes; two stones belong to no wing. Then the wind gets under it and combs the road to the bells (`windroad.ts`). The big picture waits until the player stands still.
