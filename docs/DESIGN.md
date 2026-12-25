# Mosswick: design bible

A third-person cozy game. You are a small, very charming animal with a surprisingly nice house in a valley worth getting lost in. Wander, gather, plant, set gems into jewelry, sell it from your own stall, fill in the map, and make the house beautiful. One biome, done extremely well: a temperate highland valley ringed by mountains.

**The bar:** someone climbs a hill, stops, and takes a screenshot. Then loses two hours.

## What we are beating
CRITTERZ (OpenAI, GPT-Ada, Unreal, Dec 2026).
- Look: a fluffy white horned critter with big glossy blue eyes; dense ferns, daisies and lupins; woven wicker huts; a stream; mossy trunks; a mountain lake at sunset; compass strip along the top; parchment dialogue box with vines.
- Reviewers liked: fur, the character shaking off water, bending grass, cliffs and lakes that change how you move, webs with consequences.
- Reviewers disliked: choppy movement, thin fetch quests, dialogue that only issues instructions, background characters with no reason to talk to them, no customisation.
- Our read: it is dark, brown-green and murky, midground reads as noise, and there is little to *do*.

So we win on: **light and colour** (clear value structure, luminous greens, coloured shadows, real vistas), **movement that feels wonderful**, **things to do that feel good every time**, **characters worth talking to**, **making things yours**.
Do not copy its characters, huts, parchment or vine frames.

Other references: Palworld (open field to horizon, gather verbs), Animal Crossing NH (decorating, tactility), Tiny Glade (warm light, everything responds with charm), Stardew (loops that interlock), A Short Hike (exploration as reward, gliding), Spiritfarer (adult warmth), Breath of the Wild / Ghibli backgrounds (painterly foliage, rim-lit grass, big clouds), Moomin and Wind in the Willows (small animals with adult inner lives), Slime Rancher (satisfying pickup), Sky.

## Adorable, for adults
What makes a creature adorable (Lorenz's baby schema and what working character artists do with it): large head (about 45% of height), high rounded forehead, big glossy eyes set wide and **at or below the middle of the face**, small nose and mouth close to the eyes, plump cheeks, short stubby limbs, soft round silhouette, slightly clumsy motion. Overall *simplicity* matters as much as proportion. Life comes from blinks, ear flicks, weight, anticipation, looking at things.

| Kids' games | This game |
|---|---|
| Saturated primaries, flat plastic | Natural palettes with rich, chosen accents; real materials, nuanced light |
| Exclaims, explains, praises | Understated, dry, trusts you to notice. No exclamation-mark cheerleading |
| One right answer, constant prompts | Your own goals, taste as the skill; the game suggests, never nags |
| Simple loops, instant payoff | Interlocking loops, small optimisations, things that take a few days |
| Generic niceness | Characters with opinions, histories, small regrets, running jokes |
| Toy-like rooms | Interiors you would actually want to live in |

Never: baby talk, emoji, streaks, energy meters, punishing timers, wilting crops, fail states. Nothing is ever lost.

## Cozy without tedium
Safety, abundance, softness (Project Horseshoe). Chores become tedious when actions are slow, repeated identically, or gated by menus. So: contextual tools with no hotbar juggling; actions under 0.8 s with anticipation, contact, and overshoot; every pickup *flies to you* with a pitch-rising sound; chain bonuses for flow; generous ranges. Not automatic either: watering, harvesting, cutting a gem and arranging a shelf are done by hand because they feel good.

## Loops
- **Minute:** see something pretty, pick it, it pops. Find a gem seam, chip it out.
- **Ten minutes:** plant, water, harvest; cut and set a piece of jewelry; restock the stall; talk to someone.
- **Hour:** uncover a new corner of the map, buy furniture, finish a room, unlock the next room.
- **Long:** every landmark, the whole herbarium, a grand house.
Money goes: gather or craft → sell → furnish and expand → a nicer house and more recipes → reason to explore further.

## Rendering and generation ambition
**Anti-reference: New Super Lucky's Tale.** The owner called it "way too kidlike and terrible graphics". If a frame has plasticky surfaces, flat ambient, candy saturation, chunky toy props, blank lawns or a mascot grin, it has failed. Judges check for this explicitly.

The owner wants serious shaders, global illumination, and rich forest and world generation:
- **Global illumination, really.** Light must bounce. An irradiance volume or probe grid over the valley (sky visibility from the heightfield and canopy, sun bounce picking up ground and leaf colour, updated a slice at a time as the sun moves), plus screen-space GI and AO on high. Shade under trees glows green, cliffs warm what faces them, caves fall off softly. Indoors: probes per room with window and lamp bounce. Shared by every material through one GLSL chunk, `src/world/gi.ts`.
- **Shaders with physical ideas behind them:** subsurface in leaves, petals, fur and wax; anisotropic fur and silk; layered wet and mossy surfaces; parallax or displaced ground near the camera; dispersion in gems; volumetric light and mist; caustics.
- **World generation:** hydraulic and thermal erosion over the layout heights (gullies, talus, ridgelines, alluvial fans), then strata, moisture and soil maps derived from flow. Baked offline to a compact asset if slow. Paths, landmark flats, shorelines and `heightAt` as the single source of truth must hold.
- **Forest generation:** trees grown by algorithm (space colonisation or similar, competing for light), placed by ecology: moisture, slope, altitude, sun, age, canopy gaps, nurse logs, saplings near parents, understorey by shade. A forest with a history, not scattered props.
- **Tree references from the owner** (technique, not look; the owner finds these trees too realistic for our style):
  - [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) (TreeGen, MIT). May be used directly: a three.js module with species recipes, bark and leaf maps, LOD chains, impostors, wind. Keep its licence file and credit it in the README. Tested here with three 0.188: 0.4 to 0.8 s and 140k to 263k triangles per tree at `balanced`, so grow a small shared pool at low detail, or bake offline, and use impostors.
  - [living-trees](https://github.com/lovisdotio/living-trees) (Living Forest). Study it for light through leaves, gusts travelling through a crown, sculpted bark and branch collars. Its own code has **no licence**: study the ideas and the papers it cites, copy no code or assets.
- All of it scales down: high is lavish, medium holds 60 fps on a mid laptop, low drops GI to the baked volume.

## Puzzles
Occasional, optional, found rather than assigned. They live in the landscape and are read from it: chime the Listening Stones in the order the wind plays them; turn the aqueduct's sluices so water reaches a dry fountain; line up a shadow at golden hour; follow a trail of lanterns that only shows at night; offer the right flower to a mossy statue. Five to eight in all, one idea each, solvable by looking and listening. No timers, no failing, no hint pop-ups; a villager may let something slip. Rewards change the place (water runs, a garden opens) and give a keepsake or rare gem.

## Art direction
**Where the style sits (owner's call):** the CRITTERZ world is the style anchor, "really good". Animated-feature stylisation: simplified, rounded, slightly exaggerated shapes; oversized ferns and flowers seen from a small animal's height; thick mossy trunks with character; soft lush foliage masses; and on top of that rich material detail and cinematic light. We keep that and make it brighter, clearer and more colourful. Tiny Glade and Kena sit at the same point. The two tree repos below, The Witcher 3 and photographs are **too realistic as a look**: use them for structure, light and material behaviour only. Botanically accurate, twiggy, thin-leaved, grey-green trees are wrong here. So are low-poly lollipops.
Stylised, detailed, physically lit. Painterly shapes, believable materials. Not low-poly flat shading, not photoreal.
- **Value first.** Every view needs a readable foreground, midground and background, helped by aerial perspective. Squint test.
- **Greens** run from yellow-lime (sunlit tips) to blue-teal (shade). Never one flat green, never brown murk. Shadows are blue-violet, not grey.
- **Light** is the star: low warm key, sky-blue fill, bounce, translucency in leaves and petals, bloom only on real highlights. Golden hour should stop people walking.
- **Silhouettes** are round and generous with crisp accents. Bevel everything; nothing has a hard CG edge.
- **Detail** clusters at points of interest and calms down between them.
- Everything is procedural three.js: geometry, canvas or shader textures. No downloaded models or textures.
- Budget at q=high on a mid laptop GPU, 60 fps: under 350 draw calls, under 2.5M triangles in view including shadows. Instance, merge, LOD, cull. `low` must run on integrated graphics.

## Tone samples
> "The last tenant left a kettle and an apology."
> "I sold a chair once. I still think about it."
