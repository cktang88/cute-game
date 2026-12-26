# Rocks and cliffs

## Where it stands, 26 December
- **Not passed.** Four rounds of hostile judging of the plane-cut wall; the best single picture got 7/7/6/8/7, most 5 to 6. The owner: "it looks like someone sliced it with a laser sword".
- **Veil Falls now** (`stack.ts`, `weather.ts`, `cliff.ts`, `material.ts`): stones still say where the mass is, but wear a weathered skin instead of showing their planes. A stopgap until a direction is chosen. No judge has seen it. Still soft and a little blurred within about 5 m; pale plain loose boulders; a green spur of ground at the west foot.
- **Three proposals for the stone itself** (`dev/sculpt.ts`, distance field and surface nets): worn blocks, layered beds, rounded buttresses. Picture: `rock/proposals.jpg` (rows: one flat colour, 13:00, 8:30, close by). To see them again: `node src/world/rock/dev/sculpt.mjs 0`, `1`, `2`, pictures in `.shots/p-*.jpg`. Nothing in the game uses them yet. 78 to 93 thousand triangles and 3 to 4 seconds each at 10 cm: must be thinned, and made in a tool or a worker.

## Checks
`dev/solid.mjs "Veil cliff|falls boulders" 0` and `1` (drops the hero on the stone), `dev/walk.mjs` (walks the hero at the wall), `dev/time.mjs`.
On f7d8ba6: 14 walks and 83 drops, nobody in stone; 6 drops ended 0.4 to 0.8 m above the drawn stone.
Not verified: time on a laptop; low and high quality have not been looked at.

## Next
The choice between the three, then the wall at Veil Falls, then mountains, the chalk cliff, loose rocks.
