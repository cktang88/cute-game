# Rendering plan

Built from docs/refs/rendering-study.md, which the owner supplied as "a good start" and asked us to implement **and beat**. The study explains one shipped game well. This plan fixes its mistakes, adds what it lacks, and says who builds what. Where the two disagree, follow this file.

**Use the ideas, not the numbers.** Constants tagged "measured" in the study describe somebody else's picture. Tune ours by eye against docs/JUDGING.md references. No code, models or textures from any commercial game.

## Corrections to the study (checked numerically)
| Study | Problem | Use instead |
|---|---|---|
| `heightBlend` | At mask 0 it still returns 0.5 where B is high and A is low, so material B leaks everywhere | `smoothstep(-s, s, mix(-1.-s, 1.+s, mask) + hB - hA)`, which reaches 0 and 1 at the ends (to float rounding) for every height pair |
| `arc()` "length stays the same" | False when the angle grows with height: blades stretch 29% at 1 rad, 55% at 1.5 rad | `arcBend` in `src/world/trample.ts`, exact at any angle |
| `windPush` with height squared, in radians | A 4 m sapling bends about 280 degrees | Bend by height *relative to the plant* times a stiffness per species, capped near 1 rad. Keep WIND_GLSL as the single wind and feed gust into sway into flutter there |
| `shadeAndSun` shoulder | Applied to the sunlit colour only, so bright surfaces can end up darker in sun than in shade; it also fights our tone curve | Leave highlight roll-off to the pipeline |
| Fixed artist-picked shade colours | Works for one time of day. We have 24 hours | Shade hue driven by hour and by GI: a per-material shade tint multiplied into indirect light only |
| Dither everything, let TAA fix it | We have SMAA. Animated noise would sparkle | Stable, object-space hashed alpha now; animated only once TAA is in |

## Where we go past it
The studied game bakes its light for one mood. Ours changes through the day, reflects, and can be redecorated. So: bounce light that follows the sun, planar and refracted water, weathered seasons of light, and ground that keeps a memory.

## Work
**Done: the trample map** (`src/world/trample.ts`, director). 32 m window, 12.5 cm texels, true damped spring, trails linger about five seconds, all critters leave them, no blur while scrolling, no gaps at a run, plus a wear channel that lasts about a minute. Checked by `node tools/trample-test.mjs`.

| Pri | Owner | Item | Beats the study by |
|---|---|---|---|
| 0 | world, flora, explore | **Pay for it first.** `low` is 2.4M triangles; target 0.7M. `high` under 2.5M | Nothing below ships until `low` is under 1M |
| 1 | flora | **Trample adoption** in `grass.ts` and `flora/material.ts`: replace the `uPlayer` push with `trampleAt` + `arcBend`; combine with wind as one lean vector | Blades keep length; brushed trails show paler undersides |
| 1 | world | **Contact and moss map**: one map stamped from trees, rocks, buildings and props (stream API like `clearGround`), giving soft occlusion, damp soil, moss and gathered litter around every base | One stamp drives shade, moss, litter density and grass height together, so everything grows out of the ground |
| 1 | critters | **Fur outline**: keep shells, add 1,500 to 4,000 lock cards at cheeks, chest, elbows, back of head and mostly tail, as one instanced draw, grown from `aFur` and coloured by `coat()`. Stable hashed alpha. Remove shells to pay | Cards get spring motion from the rig (lag on tail and ruff), wind from WIND_GLSL, wet clumping after a swim |
| 1 | flora | **Forest floor**: twigs, bark chips, cones, needles, husks; thickest under the right species, along the contact map and on the lee side of logs; no shadows, gone by 25 m | Placed by the ecology, not evenly |
| 2 | world | **Shade tints and bounce**: per-material shade tint in the shared lighting patch; olive side light inside forest from canopy density; sun bounce colour from `groundcolor.ts` | Works at every hour |
| 2 | world | **Ground wear**: trample wear drives paw scuffs, prints in sand and mud, flattened path edges; two-step parallax on paths and pebbles on high within 12 m; corrected height blend everywhere | Prints belong to every critter |
| 2 | world | **Mist**: reuse the falls' soft particles for dawn over the lake, Hushwood, Lamplight Hollow, the springs; pooled in low ground, lit by sun and lamps | Drifts with the wind and thins as the day warms |
| 2 | flora | **Leaves lit per vertex** on medium and low: ambient, GI and glow-through as two varyings; glow only where the texel is green | Frees fill rate for density |
| 2 | flora | **Flowers hold to 160 m** as few-triangle dots of colour, grass to its present range | Drifts read as painted strokes across the valley |
| 3 | world | **Finer GI** near home, the stall and Hushwood: nested volume about 0.75 m cells, blended at its edges, updated in turn | Still follows the sun |
| 3 | world | **Temporal AA**, high only, behind `?taa=1` at first. Camera reprojection from depth, a velocity target for critters, jitter, variance clipping in YCoCg, foliage flagged reactive, history reset on cuts and space changes. Then AO, shafts and hashed alpha may animate their noise | Ships only if a blind side-by-side, including motion strips, beats SMAA. Otherwise delete it |
| 3 | world | **Tone curve test**: ours against `softFilm` on the eight hero views, blind, keep the winner | |

## Triangle limits
Measured by `node tools/cost.mjs low|medium|high`, which counts one real frame with **every** pass (shadow cascades and lake mirror included) at six spots. `npm run smoke` reports one easy view, so its number is not the budget. Limits for the worst spot: low 1.0M, medium 2.2M, high 3.5M. On 25 December at 06:45 UTC: low 3.78M, high 7.51M.

| Owner | At home or village today | Limit, all passes, low / high |
|---|---|---|
| gather (garden, crops, finds) | about 1.0M at low, home | 120k / 450k |
| explore (landmarks, village shells, wildlife) | about 0.7M at low | 200k / 700k |
| critters (hero and villagers) | hero alone about 250k at low | hero 45k / 120k, each villager 10k / 35k |
| shop (stall, homes, props) | about 0.4M at low | 80k / 300k |
| world (terrain, backdrop, falls) | about 0.25M at low | 150k / 450k |
| flora and crowns | about 0.6M at low | 350k / 1.4M |

**Done for you:** `src/core/lod.ts` gives every opaque static mesh coarser versions by distance and per shadow cascade, and cuts merged regions into 20 m tiles. It does not cover alpha-cut or see-through materials, skinned bodies in view, `BatchedMesh`, custom instanced geometry, terrain or backdrop: those are still yours. `cluster()` in that file makes coarser index lists you can use for them. Opt out with `mesh.userData.lod = false`.

How: name every top-level group (`obj.name = 'gather:beds'`) so the tool can attribute it; levels of detail by distance; cull whole places beyond about 90 m; only simple proxy meshes cast shadows, small things cast none, and nothing casts past the first cascade unless it is a building or tree; low has one cascade and no fur shadow.

## Proof
Every item lands with: an A/B sheet (`node tools/refs.mjs --compare`, before and after from the same camera) at noon, golden hour and night; the change in draw calls and triangles; and a judge who does not know which is new. If the judge cannot tell, or prefers the old one, it does not ship.
