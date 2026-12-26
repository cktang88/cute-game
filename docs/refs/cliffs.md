# Rocks and cliffs

*The owner, 26 December: "Why your rocks and cliffs look so terrible. Why don't you find references of cute cliffs." They are right. This page is the director's; whoever builds or judges stone starts here.*

## Look at these first
Fetch them with `node tools/refs.mjs "Immortals Fenyx Rising" "Spyro Reignited Trilogy" "My Time at Sandrock" "DRAGON QUEST XI S" "The Witness" "Tchia"` (to `.refs/`, never committed). The ones that matter:
- `immortals-fenyx-rising-1`: stacked warm grey blocks, every ledge a green cushion. **The nearest to what we want.**
- `spyro-reignited-trilogy-3`: islands of big wedge-shaped chunks under a thick, rounded turf lip.
- `my-time-at-sandrock-2`: one boulder made of five planes, soft edges, light top, dark foot. Slabs leaning together as a landmark.
- `the-witness-5`: how few planes a rock needs.
- `dragon-quest-xi-s-2`: a wall that is a real thing standing on the grass, not grass that turned grey.

Compare with `node tools/refs.mjs --compare out refs.. ours..`, always at equal size. Find more of the same kind (stylised cliff sculpts); no photographs as the main reference: photographs led us here.

## What is wrong with ours
| Theirs | Ours |
|---|---|
| Three to seven big forms per view, then a few middle ones, then almost nothing | The same small crack pattern everywhere, at one size |
| Forms are geometry, seen in the outline | A slope of the height grid with a pattern painted on; the outline is a soft hill |
| Flat faces, edges bevelled a hand wide that catch light | Noise on every face, no edge that catches light |
| Tops clearly light, sides middle, undersides dark and cooler: three values | One muddy grey-brown, sun and shade hardly differ |
| Clean colour: warm stone, violet or blue shade | Beige haze |
| A thick turf cushion hangs over the edge; ferns, ivy and flowers sit on ledges | Grass fades into rock through a smear |
| Fallen blocks of the same stone at the foot | The wall just ends in the lawn |
| Peaks are leaning, broken blocks with one strong direction | Peaks are cones |

## How to build it
1. **Stone that was worn, not cut.** *(Corrected 26 December. This point used to say "cut by a few chosen planes, no noise on faces". The owner on the result: "it looks like someone sliced it with a laser sword".)* Sculpt each piece as a distance field: few big masses joined by a soft union, the whole bent slowly so that no face is flat and no edge straight, corners worn by unequal amounts and most on top, hollows washed out under the harder beds, two or three cracks that wander, thin and end. Turn it into a mesh with smooth normals, and bake wear and hollows into it. Judge it first in one flat colour: if it reads as boxes, or as slices, it is not done. Three ways of doing it stand side by side in `src/world/rock/dev/sculpt.ts`.
2. **Cliffs are stacked from the kit**, along a line that follows the present cliffs: big pieces first, tilted along one bedding direction, stepping back in two to four terraces, clefts between towers, then middle pieces in the gaps, a few small ones at the foot. The height grid behind only fills. Collision stays honest.
3. **Material:** three values from the direction of the face, a painterly gradient from light top to darker, cooler foot, warm bounce from the grass below, bright worn bevels, dark seams where pieces meet, one large soft colour change across several metres, a few broad brush strokes. Cracks: at most two or three long ones per big face.
4. **Turf cap:** a real cushion with a rounded, drooping rim and blades on it, on every ledge that faces up; ferns, ivy and flowers there (flora has them).
5. **Loose rocks and boulders everywhere in the valley from the same kit**, half sunk, moss on top, grass at the foot, in families of three (large, middle, small), never strewn evenly.
6. **Far mountains:** the same language in very few planes: leaning blocks with light and shade sides and snow on the top planes. No cones, no needles.
7. Each land its own stone from the same kit: valley warm grey, Saltings white chalk, Amberlands banded red, Heath dark slabs, Elderwood green with moss, Whitecap blue-grey under snow caps.

## Order
Veil Falls wall and its boulders until it is right (it is the first cliff a player meets), then all loose rocks, then the gorge and the rim, then the far mountains, then each land.

## Passed when
A fresh judge, shown ours among the references with names hidden, gives shape 8, light and shade 8, charm 8, and says "cute" or "inviting" unprompted; draws at most 15 percent more triangles than now on medium; and the owner no longer laughs.
