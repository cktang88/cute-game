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

No full round has been run since round 5, so the changes below are not scored yet.

## Cost, all passes, worst of six spots (`tools/cost.mjs`, 25 December, all streams' work included)
| | Before | Now | Limit |
|---|---|---|---|
| low | 3.28M (village) | 0.84M (village) | 1.0M |
| high | 7.31M (village) | 3.01M (village) | 3.5M |

`medium` not measured. Terrain setup is about 2.5 s here in software rendering, from 4 to 7 s; most of what is left is GPU texture painting. **Nobody has measured setup or frame rate on a real GPU.**

## Rendering plan, item by item
Blind comparisons: one fresh judge per sheet, sides shuffled, 800x450 or 960x540 stills on `high`. Motion was never judged.

| Item | Result |
|---|---|
| P0 shadows | Done: one cascade on low, far cascade every other frame, rules and proxies |
| P1 contact map | Shipped for its API. Visible effect is near neutral: wide stains lost, tight shade reads as no difference. The final version (thinning removed) was not judged again |
| P2 lake mist | Shipped. Won at two lake views (strength 2 and 1); then made less bright on the judge's advice, not judged again |
| P2 mist in Hushwood, Lamplight Hollow, terraces | Left out: lost or could not be seen |
| P2 two-step parallax, corrected height blend, wear on paths | Left out: judged together, lost three rows of four, jagged stones |
| P2 shade tint, olive side light | Not started. GI already bounces ground and leaf colour |
| P3 tone curve | Ours kept: 7 rows of 8 over `softFilm`. Night lost, so night exposure went up |
| P3 finer GI, temporal AA | Not started |

## Director's round 2 faults
Changed and checked by eye only: Hushwood at 22:00, pier dusk, falls pool, falls outline, 07:00 meadow, darker garden soil, shore foam on swimmers (foam not seen with a swimmer in water).
Still open: dither grid in soft shadows, characters dark at night, falls still combed, wider AO blur indoors.
Player ripples not checked by eye.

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
