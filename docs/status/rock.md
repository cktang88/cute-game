# Rocks and cliffs

## Where it stands, 26 December
- **The owner has chosen the worn wall** ("fix all the issues you mentioned with the rock, you're spot on"). Not yet passed by a fresh judge: four rounds were judged on the older plane-cut wall (best picture 7/7/6/8/7, most 5 to 6), none on this one.
- **How it is made:** `stack.ts` says where the masses stand; `weather.ts` gives each its worn skin, with one bedding through the whole cliff; the fine levels are carved in a worker (`detail.ts`); great masses step back 20 to 45 cm along their bedding, and lose a corner here and there (`ledge` in `weather.ts`); `grain.ts` bakes two tiles, fractures and grain with pits, painted after the start, and `sWorn` lays them on: a few long bedding lines, fractures gathered along them and at edges, calm stone between; `material.ts` colours it; `cliff.ts` raises, tiles and makes it solid. Loose stones: `settle()`, or `settleNow()` for whoever builds after the cliffs. Flora's `rock()` (`plants.ts`) and its rock paint use the same skin, tile and colours.
- **Three sculpted proposals** (`dev/sculpt.ts`, `rock/proposals.jpg`) were made before that word and are kept only as a study.

## Checks
`dev/solid.mjs "Veil cliff|falls boulders" 0` and `1` (drops the hero on the stone), `dev/walk.mjs` (walks the hero at the wall), `dev/time.mjs`. Both measure against the worn skin.
79 drops on low: nobody in stone, 2 above it (0.56 m at 101.5,-148.5; 0.36 m at 171.5,-109.4). 14 walks: nobody in stone; the player asks the stone after every move (`guard` in `cliff.ts`).
Triangles on medium: falls 1.22M, foot 1.38M (1.43M once every fine tile is in), far 2.55M; before all this 1.61, 1.87, 2.75.
Not verified: time on a laptop; low and high quality by eye; the other places that use flora's rocks have not been looked at one by one.

## Next
Mountains behind the falls, the chalk cliff under the lighthouse, the valley's loose rocks, then the gorge and the rim.

## The mountains round the valley

`massif.ts` (asks, raises, collision), `massif.work.ts` (carves, in a worker), `massif.worker.ts`. The steep of the rim is covered with leaning buttresses in the stone of the falls, five times as large: one bedding for the range, gullies between, meadow on ledges, snow only on flat tops above about 100 m. `blunt()` in `layout.ts` takes away the thin blades the weathering of the height grid had left on the rim; that was where the needles came from.

Checked on medium: no usable thing and no road under stone (every interactable, a 3 m grid over the ring); 48 walks outward with real keys, one 17 cm into stone, none through it; collision against the drawn stone at 60 places, nearly all within half a metre, one 1.7 m off at an edge; the five gathering parts and the balloon pass. Things that stand on steep ground on purpose need a line in `KEEP` in `massif.ts`.

The shape was chosen from several versions built in the game, not from three grey sketches. Not done: scree at the foot, a fresh judge, times on a real laptop, low and high quality by eye.

### Judge, round 5: not passed

Six of our frames among six references: shape 5.6 (references 7.6), light and shade 5.8 (7.3), charm 7.2 (7.8); ours ranked 7 to 12 of 12. "Soft, inflated forms with detail drawn on top." Wanted: fewer and bigger masses, hard breaks between planes, one direction of fracture, fallen blocks and soil at the foot. Faults named in the mountains: a stepped shadow edge, saw-tooth skyline, visible triangles. Not fully blind: one reference carries a copyright line.

After it, by the director's decision, the harder stone is the only one: straighter breaks, flatter faces, tighter corners (`blocks` and `wear` in `weather.ts`). The mountains' shadows come from a finer mesh; the two pale columns are hewn unlike each other and a buried corner is cut away (`hew` in `cliffs.ts`). Silver Thread's gorge is built from the stone kit instead of the old shells, and the peak above it from four great masses with one way of breaking (`GREAT` in `massif.ts`). `crown` no longer lets anyone stand half way up a wall. Smoke fails above 1.5 million triangles.

Known: two of 83 drops stand 0.4 to 0.5 m above the drawn stone (88.5,-149.5 and 184.5,-114.5). Open: scree along the mountains' feet and a collapsed corner; no judge has seen the harder stone.

## The white cliffs (`src/world/wide/chalk.ts`)

One wall, no longer a rippled sheet: great leaning masses with broken shoulders (`masses`), six places where the face came down with heaps at their feet (`FALLS`), two beds of flint, turf that rolls over the edge and soil of uneven depth. The face always stands before the ground's own step (`hillAt`), clear of the baskets (`CLEAR`) and outside the Sea Cave (`CAVE`). The ground there is drawn at full fineness from the cliff's western end on (`keep` in `terrain.ts`), or it would stand before the wall. `node src/world/rock/dev/chalk.mjs 0|1` drops the hero along the edge and walks them at the wall from the beach. Known: a stair-like corner at the far western end (113,512); bare chalk on the steep turf in the gap above the Sea Cave.

Judge of the first chalk (af101cf), eleven frames, five of them ours: shape 5.4, light 5.0, charm 6.6; the six references 7.8, 8.0, 8.5. Not passed. Named: torn patches of light, flint like stitching, soft and even columns, drawn-out textures on the sides, too bright, a thumb of a stack. Changed since, and not judged again: the shadow comes from a mesh that lies behind the face everywhere, light goes by the planes, flints are single nodules, masses have true corners and differ in width, chalk is darker with bluer shade and a damp foot, arch and stack are jointed prisms.

## Scree round (after the director's look at the chalk)
- West peak: the great masses have come apart along one direction (`cleave` in massif.work.ts), each piece settled by itself; the piece with the summit keeps its height. Collision takes every piece of a mountain stone, not only the first.
- Fallen stones: fans under every third mass, more under a broken corner; never on roads, water or KEEP spots. The smallest cast no distant shadow.
- Gorge: gaps are closed with stones twice the size (`fill` in `Hill`).
- White cliffs: smoother knobs under the turf, softer small form in low light, more masses that end half way up; the turf starts 2.6 m farther inland, because the ground's own step showed as pale plates beside the baskets.
- Not done: beds running across neighbouring mountains; no judge has seen this round.
- `WEDGED` in massif.ts: a boulder in each hollow that held the player. `node tools/ringwalk.mjs`: 0 faults in both parts, 4 lesser pockets still opened by the general rescue.
- After the director's second look: one broad summit on the west peak, its neighbours well below (`GREAT`, `main` in massif.work.ts). No stone of the gorge or the mountains ends in a tooth (`blunt` in kit.ts); large gorge blocks have one crack that runs through what stands behind them too (`crack`).
- `tools/ringwalk.mjs` on this state: one fault, 1.28 m sideways in one frame at 235.6,26.9,-12.8, high up behind the gorge; not repaired.

## Judge over all four places (state 8e2a2e95, one round, 15 frames, 8 ours, names hidden)
Not passed. Ours: shape 5.9, light 6.3, charm 6.8. References: 7.5, 7.9, 8.1. It saw that our eight belong to one project. It called the gorge close-up "the most inviting", but the brief itself had used that word, so it does not count as unprompted.
Best of ours: gorge foot (7, 7, 7.5) and Veil Falls (7, 6.5, 7.5). Weakest: the white cliffs from the bench (4.5, 5, 6), from the beach (5, 5, 5.5), in the evening (5.5, 6.5, 6.5).
Main lesson: "fix form before texture": forms are inflated, edges evenly rounded, detail drawn on top.
Done since: mesh points lie on the true edges of a stone and a face shades as a face up to its edge (`weather()`); all stone gets it, loose rocks too, no more triangles. No judge has seen it.
- White cliffs after that round: light goes by the great masses (`faceAt(.., plain)` gives their normals), narrower and less purple shade in creases, fewer streaks and flints, blocks with flat broken faces, arch and stack more unevenly jointed. No judge has seen it. Since then: the arch has a broken shoulder, the turf edge sags where the chalk fell and stands in heads between, fallen blocks take the eight shapes of loose.ts.

## Nobody held, thrown or in the stone (ring walk, seeds 1, 2, 4, 5, 6, both parts: 0 faults)
Causes, all mended: the mountains' guard only knew one level and let the body sink in (now the depth and the way out are measured on the stone itself, small steps, never through the edge of the world); the cliffs' guard threw up to 2 m at once (now .12 m a step); the hop out of a pocket and the catching of a ledge could end inside a mountain or beyond the world (`Space.shut` is asked first); the strip behind the crystal hollow is filled by a larger wedged boulder.
Still there: two to seven times in a part the rescue lets somebody out of a pocket, as it is meant to.

## Loose stones (`src/world/rock/loose.ts`)
Eight shapes, each one to three broken masses with an outline of its own; used by the valley's stones (`rock0`..`rock7`, `stone`, `pebbles`) and by the kit's boulders (`settle`, through `spin`: drawing, standing and collision ask the same shape). Moss only where water would stand. Every large stone lies half in the ground with two middling ones and gravel at its foot; the old places are kept, own dice.
Learnt: nothing finer than the mesh may be form. Flakes and hairline cracks as form smeared into faces like skulls; they belong to the shader.


### Judge round: loose stones and white cliffs together. NOT passed
Fresh judge, names hidden, eight of ours among seven references (it recognised several of the shipped games, so not fully blind). Means of shape / light / charm: ours 5.3 / 5.4 / 6.2, references 7.8 / 7.8 / 8.1. Best of ours: chalk at dusk 6.8 / 7.3 / 7.5. Worst: pale stones in the meadow 3.8 / 4.0 / 5.5. Never said "cute" or "inviting". The earlier round (5.9 / 6.3 / 6.8) had other pictures, so the two are not a trend.
What it said, in short: no lack of detail but of decisions. No clear way the rock breaks, no hard edges, no weight on the ground.
1. Stones: one rounded-box recipe with the same soap-bar bevel; wants three or four clear planes, one broken corner, some edges sharp and some worn.
2. Chalk: melted relief; wants upright joints, level beds and set-back ledges at a middle size. Bleached in noon sun, dull in shade.
3. Moss is a flat green spray; wants thickness, along cracks and ledges.
4. Bases cut cleanly by the grass; wants soil, taller grass, contact shadow. Pebbles too evenly strewn.
5. Stretched texture on the mound under the fallen chalk; dark ovals on the wall read as stickers.

### One stone by hand (`src/world/rock/hewn.ts`). NOT passed, three rounds; stands at 15, 77 by the director's rule: this one in, no more
Asked: 7.5 or more before any others are made from it. Fresh judge each round, two 15 h pictures of ours among six references, names hidden (both judges recognised several of the games). Taken with the cloud shadow switched off.
Round 1 (a wedge on a slab), shape / light / charm: 4.6 / 5.6 / 5.2 and 3.8 / 4.6 / 4.3. Round 2 (a bedded boulder with a joint, two breaks and its fallen corner): 6.9 / 6.6 / 6.4 and 6.5 / 6.0 / 6.3. References 6.7 to 7.9.
What helped: chosen planes with real worn edges instead of a mesh spun over a grid; forms of a middle size (skins that end at a broken line, corners knocked off); one joint running through.
Still wrong: the fallen corner is a pyramid; the lower bed is a loaf; the upper left is one bare ramp in flat light; streaky texture on steep faces; pits strewn evenly; pebbles nearly black; edges still too alike.
Round 3, as a player meets it (opening clouds on, walking up from the start, 10 h and 17 h): 5.6 / 5.8 / 5.5 and 5.4 / 4.5 / 4.7; references 6.6 to 7.9; last. Rounds 1 and 2 were taken at 15 h without clouds, round 2 from chosen angles: they flattered it.
Said: assembled, not broken by nature; blocks pushed through one another; every bevel alike; moss in separate buttons; at 17 h yellow light wipes out the difference between top, side and shade. Its advice: the form first, no light will save it.
Afterwards, not judged again: stone had the glow of a leaf (light through it), taken away for all loose stones.
Now 3620 triangles near, about 1500 middle, under 200 far. All loose stones are a little darker on top, their grain gathers along beds.

## Three more stones by hand
The owner saw the seat and said they like it and want a few more. Not judged by a fresh judge.
Tall (a split standing stone, its head at its foot), low (two beds, a loose plate), bench (a bed with a back and an arm): 2,250 / 1,570 / 1,640 triangles near, about 1,050 / 620 / 990 middle, under 120 far.
Nine of them stand beside ways (`HEWN_AT` in rock/hewn.ts), each with its front to the nearest way; the grass round them is short and none grows through them.
In the open meadows every single loose stone above .3 m went. Woods, banks and steep ground keep theirs.

## The mountains under one's paws (`src/world/rock/near.ts`)
The owner, after climbing: "the polys were rly low quality and blurry". Cause: the ring is carved at a fifth of its size and blown up; faces were metres wide and most of the paint was stretched with them.
Now the worker that carved the mountains stays, and whenever the hero has gone three metres it cuts the stone within 26 m small (17 m on low) and breaks it like the cliffs at the falls: beds, joints, shoulders, grass on ledges and in joints. The touched mountains leave out those triangles meanwhile. The paint works in real metres within about 46 m (`arm` in material.ts). Beyond, everything is as it was.
Collision is the old one: walls stand at most .26 m before or .55 m behind it, where one stands about a sixth of that.
Measured: no open edge in the patch; about 0.2 s in the worker, 0.5 at worst; memory steady over 24 moves. Pictures: docs/media/ring-before-after.jpg, the six places the tester's climbers reach most (docs/climbing.md), 11 o'clock, medium; the third right-hand one was taken before the last change of light.
In deep shade the near stone gets more of the scattered light by day, none at night (material.ts, `nigh`).
The goat's path (first way over) looked at along its length, docs/media/goat-path-rock.jpg: the steps stay clear.
Still weak: the fourth place sits in a deep notch and stays dark; blades on that ledge are too big before the lens.
Not done: the second way over (not built yet); grass tufts also grow under water where a mountain stands in a pool; without a worker the old stone stays; no judge; no real laptop; low and high looked at in two and one places.
In the snow of Whitecap mountains and loose stones carry snow, not moss, and no grass (`snowLand`, once in material.ts and once in near.ts: keep both the same).
