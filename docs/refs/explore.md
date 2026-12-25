# References: landmarks, small finds, wildlife, the map

Sheets made with `node tools/refs.mjs`: Tiny Glade, Kena: Bridge of Spirits, Fable Anniversary, Hogwarts Legacy, A Short Hike, Moonglow Bay. Single images: the two CRITTERZ frames linked in JUDGING.md.

## Buildings and ruins (Tiny Glade 1, 3, 5; Fable)
1. Stone is a few big warm blocks with soft bevels, each its own tint. Mortar is a shadow, not a line.
2. Walls end in broken steps, never a clean cut, and flowers are thickest where wall meets ground.
3. The outline does the work: chimney, dormer, tower, lean-to. No two rooflines share a height.
4. One material is allowed to be busy. If the wall is busy, the roof is calm.
5. At night the building is one dark shape with six small warm holes in it. The lamp lights a wall, not the air.
6. Monumental things get steps, and something on each side of the steps.

## Forest places (Kena 1, 4, 6; CRITTERZ)
1. Frame first: dark leaves and rock on both sides, the subject in the light behind.
2. Moss sits on top faces and in joints, and hangs over edges in uneven strands.
3. Background goes pale and blue within twenty metres; only the middle distance has full contrast.
4. The ground is never one plant. Ferns, broad leaves and flowers stand in clumps with dark gaps.
5. Magic is one saturated colour, small, and it lights what is next to it.

## Small finds (A Short Hike, Moonglow Bay)
1. Each has one idea that reads at five metres, and one detail that only reads at one.
2. They face the path, or face the view. They are never in a row.
3. Somebody has just left. A warm cup says more than a sign.

## Wildlife
1. Birds do things in groups, a beat apart. Never in unison.
2. A butterfly's path is all correction. A dragonfly's is stops and straight lines.
3. Ducklings keep station on the one in front, so the line bends like a rope.

## Map
Flat ink on sage paper, like the rest of the interface. The world comes up through the paper like a wash, wettest at the edge. Icons are drawn over it and name themselves only when you are near enough to care.

## Finding the way without the map
What the big ones do:
- Ghost of Tsushima ([taxonomy](https://gamedeveloper.com/design/a-taxonomy-of-weenies-the-landmarks-that-define-i-ghost-of-tsushima-i-)): tall flags on the skyline, short flags that confirm you have arrived, breadcrumbs at ground level between them. Trees that hid a flag were cut. Smoke and light keep a flag readable at night.
- Breath of the Wild ([summary](https://gmtk.substack.com/p/how-nintendo-solved-zeldas-open-world)): big shapes are goals, middle shapes hide and reveal, small ones set the pace. Flags differ in how far they pull, so there is always a choice.
- Kevin Lynch's paths, edges, districts, nodes and landmarks, [applied to games](https://gamedeveloper.com/design/realism-and-legibility-in-open-world-level-design): put landmarks at nodes, give each district its own look, avoid dead ends.

Rules here:
1. From anywhere, at least one landmark on the skyline; from most places two, so you can tell which way you face. `node tools/legible.mjs` measures it against the real terrain and trees.
2. No two flags share an outline. Round balloon, thin tower, striped sail, white line of water, spread of the Great Tree, turning windmill.
3. A flag is lit at night, and pays you for reaching it: climb it, and the map fills in as far as you can see.
4. Between flags, a waymark about every 26 m of path: painted arrows in the colour of the place at each end, a cap that glows after dark.
5. When a tree hides a flag from a path, the tree goes (`SIGHT` in `src/world/flora/place.ts`), not the flag.
