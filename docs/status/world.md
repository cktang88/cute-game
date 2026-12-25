# World
**In:** colour-scripted day, cloud sky with aurora nights, eroded chunked terrain, water with mirror and refraction, Veil Falls, GI probe volume, cascaded sun shadows, HDR pipeline (AO, bloom, rays, focus blur, grade).
**Checked by eye:** four hero views, two random spots, shore, dawn, sunset, night, house by day and night, focus blur, `medium`, `low`.

## Judge rounds: not passed (pass is 8 in every row)
A new judge each round, eight 960x540 to 1280x720 stills on `high`. After five rounds the best score is recorded, as JUDGING.md asks.

| Category | R1 | R2 | R3 | R4 | R5 |
|---|---|---|---|---|---|
| Light and value | 6 | 6 | 6 | 6 | 6 |
| Terrain and rock | 5.5 | 6 | 6 | 6 | 5.5 |
| Water | 6 | 6 | 5.5 | 6 | 6 |
| Sky and atmosphere | 6.5 | 7 | 6.5 | 7 | 6.5 |
| Depth and composition | 6.5 | 6.5 | 6.5 | 6.5 | 6.5 |
| Material detail | 5.5 | 5.5 | 5.5 | 5.5 | 5.5 |
| Colour | 6 | 6 | 6.5 | 6.5 | 6.5 |
| Style fit | 6.5 | 6 | 6 | 6 | 6 |

No frame was kept for the reference set. Every judge put the pier at golden hour nearest and night at home second; home at 9:30 was called weakest in three rounds.
Still open in this folder: lawns read as mown, even ground; peaks too busy at the overlook; the shore is a uniform outline from above; the falls still read as combed strands.
Automatic fails still standing: blank lawn, faceted flowers, stray white lines, uniform scatter, haze at 8am, dark slope in late afternoon.
Black specks named in rounds 3 to 5 were ours (stray AO pixels on leaf edges). Fixed after round 5; commit "Fix black specks (NaN in AO)" had the wrong cause and did not fix them.

## Not done or not known
- **Over the triangle budget** (2.5M, `high`, main + mirror + shadow): overlook 4.5 + 1.6 + 0.7 = 6.7M, pier 2.3 + 0.7 + 0.8 = 3.9M. Overlook is also over on draws (568 of 350). The smoke test's 2.4M is one lighter view on `low`.
- Terrain setup takes 5 to 7 s here against a 400 ms target. Nearly all of it is software-rendered texture baking, so a real GPU should be far quicker, but **nobody has measured setup or frame rate on one**.
- Player ripples not checked by eye.

## Requests
- **Explore:** kite strings (`place:overlook`, unlit white lines) glow at night and are read as a render bug by every judge. Tint them and let light and air reach them.
- **Flora:** judges name the willow, lupin and poppy petals, round crowns and even clover dots. Poppies by the house are as big as the player.
- **Critters:** fur reads as felt from behind. Unnamed standard-material groups were about 0.7M triangles at the overlook; I have not traced whose they are.

## For other streams
- Stock lit materials get aerial perspective, cloud shadows, shadows and bounced light with no work. Do not add your own sun or hemisphere light outdoors.
- **Shadow cost** (`sun.ts`): `shadowRule(obj, { far: false })` keeps a thing out of the far cascade, `shadowRule(obj, { within: 20 })` drops its shadow beyond 20 m, `shadowProxy(mesh)` draws a few-triangle stand-in into the shadow maps only. Small casters are skipped by themselves. `low` has one cascade, 34 m deep. Culling uses a mesh's bounds, so split merged places if you want parts culled; `frustumCulled = false` turns all of it off.
- **Contact map** (`contact.ts`): `contactAt(x, z)` gives [shade, moss, litter] around every base, for scattering; `stampContact(x, z, r)` and `stampContactBox(...)` add to it; `CONTACT_GLSL` reads it in shaders. Trees are in it from the first call, colliders after the first frame. Shade and forest litter are drawn. Thinning grass at trunks and wide stains lost blind comparisons, so the visible effect is deliberately slight until flora scatters by it.
- **Lake mist** (`mist.ts`): dawn only, won its blind comparison. The same mist in Hushwood, Lamplight Hollow and on the terraces did not, and is left out.
- Merged or huge meshes with their own vertex shader (sky dome) must set `userData.lod = false`: automatic LOD cut a black wedge out of the sky.
- Custom shaders: `groundcolor.ts` (soil colour, grass cover), `gi.ts` (`giUniforms`, `GI_GLSL`), `atmos.ts` (`atmosUniform`, `ATMOS_GLSL`: `cloudShade`, `applyAir`), `water.ts` (`ripple(x, z, strength)`).
- Set `object.userData.noReflect = true` on grass, small props and particles so the lake mirror skips them.
- Sun and sky are HDR; the pipeline tone maps. Emissive above about 1 blooms.
- **Ground moved (once):** the rim, plateau cliff and open hills are now eroded (`src/world/erosion.ts`, made by `tools/erode.mjs`). Paths, landmark flats and shores did not move. Veil Falls now lands in a plunge pool (`PLUNGE` in layout.ts, centre 127,-115, radius about 7.5) that joins the lake, so the `falls` point of interest is over water: place things on its banks, not at its centre.
