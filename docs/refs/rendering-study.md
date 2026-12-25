# Rendering study: fur, foliage, terrain and light

How a shipped, stylised, creature-in-a-forest 3D game gets a film-like picture on an ordinary laptop, and how to rebuild each part in three.js.

This is a study of technique. The words are our own, and the sample code was written fresh for three.js. Some samples follow maths and rounded numbers we measured; those say so. No models, textures or original shader files are included, and none should be added.

**How sure are we?** Each claim carries a tag:

- **[seen]** read directly from the shipped settings, scene data or compiled shaders
- **[likely]** our best reading of indirect evidence
- **[ours]** our suggestion, not something the game does
- **[ours, after measured values]** our code, built on maths and rounded numbers we measured

---

## 1. The short version

The surprise is what the game does *not* use. It runs on Unreal Engine 5, but turns off nearly every headline feature.

| Feature | Used? |
|---|---|
| Real-time global illumination (Lumen) | No [seen] |
| Ray tracing | No [seen] |
| Automatic mesh detail (Nanite) | No [seen] |
| Virtual shadow maps | No, plain cascaded shadow maps [seen] |
| Strand hair system | No [seen] |
| Engine terrain system | No, ordinary meshes [seen] |
| Engine lightmaps | No, but it bakes its own light grid [seen] |
| Temporal anti-aliasing (TAA) | **Yes, and the hair depends on it** [seen] |

So the look is copyable. It comes from six ideas:

1. **Fur is real geometry.** Thousands of small hair cards over a painted undercoat.
2. **Noise plus TAA makes soft edges.** Hair is never truly see-through. It is dithered, then averaged over frames.
3. **Artists choose the shade colour.** Shade is not "the lit colour, but darker". It has its own hue.
4. **Bounced light is baked into a 3D grid** that anything can look up, even a moving leaf.
5. **Everything reads the same few light values.** Sun, sky, horizon, ground, fog. Nothing looks pasted in.
6. **One final pass finishes the image.** Tone curve, split colours, vignette, focus.

```
 baked once                every frame                          last
+--------------+    +--------------------------+    +--------------------------+
| light grid   |--->| ground, plants, fur      |--->| fog + light shafts       |
| ground maps  |    | each: shade + sun*shadow |    | TAA (averages the noise) |
| placement    |    +--------------------------+    | bloom, focus, tone curve |
+--------------+         ^                          +--------------------------+
                         |
          shared: sun, sky, horizon, ground, fog, wind, player
```

---

## 2. Fur

### 2.1 What it is made of

No hair simulation, no strand renderer. A furry character is a stack of normal skinned meshes: [seen]

```
        \ | / / |      guard hairs: few, long, break up the outline
      \\|//\\|//|\     locks: the visible coat, thousands of cards
     ~~~~~~~~~~~~~     undercoat: solid body, painted as short fur
     =============     skeleton moves all of it together
```

A **card** is a thin strip of triangles with a picture of a hair clump on it. The picture's alpha channel cuts out the hair shape.

Why each layer matters:

- **Undercoat** fills the gaps. Without it you see bald skin between cards.
- **Locks** give direction and parting.
- **Guard hairs** give the fuzzy outline, which is what makes the eye say "fur".

### 2.2 Budgets

One hero, close to the camera: [seen]

| Part | Triangles |
|---|---|
| Undercoat body | 35,900 |
| Close locks | 89,400 |
| Other locks | 8,200 |
| Eyes, nose, claws, teeth | 7,000 |
| **Total** | **about 140,000** |

Roughly 70% of the triangles are hair. Detail then falls with distance:

| | Near | Mid | Far | Very far |
|---|---|---|---|---|
| Hero A | 140,000 | 53,000 | 35,500 | 20,600 |
| Other heroes | 150,000 | 50,000 | 10,000 | |

Far versions do more than drop triangles. They also swap to **separate far textures** with thicker, softer hair, because thin hairs vanish or sparkle when small. [seen]

The switch is based on **how much of the screen the character fills**, at about 91%, 39% and 20%, not on metres. A gap of about 5% either way stops it flickering between two versions. [numbers seen; which version each one picks is likely]

Staged close-ups use special models of 1.3 to 2.2 million triangles. Those are for controlled shots only. [seen]

### 2.3 Drawing one lock

Textures are small: 1024 or 2048 pixels square, shared by the whole coat. [seen]

For every pixel of a card:

1. **Read the hair picture** at a slightly sharper mip level than normal. This keeps thin hairs from blurring away. [seen]
2. **Fade the root and the tip.** The root melts into the undercoat. The tip thins out. [seen]
3. **Compare alpha with noise**, not with a fixed number. [seen]
4. **Tint** with a coat colour stored on the mesh. Card texture gives hair detail, mesh colour gives markings. [seen]
5. **Darken toward the root**, as less light gets in there. [seen]

Step 3 is the important one:

```
Fixed cut-off:   alpha > 0.5         hard, jagged, crawling edges
Noise cut-off:   alpha > random      speckled in one frame
Noise + TAA:     average many frames soft, wispy, looks see-through
```

It also avoids sorting. Real transparency needs cards drawn back to front, which is slow and often wrong. Dithered cards write depth like solid objects.

```glsl
// [ours] same idea, written for WebGL2
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }

// v runs 0 at the root to 1 at the tip
float lockAlpha(float texAlpha, float v) {
  float root = smoothstep(0.0, 0.12, v);
  float tip  = 1.0 - smoothstep(0.75, 1.0, v);
  return sqrt(texAlpha) * root * mix(0.35, 1.0, tip);
}

// frame must change every frame, and only when temporal AA is on
void cutHair(float a, vec2 pixel, float frame) {
  if (a < max(fract(ign(pixel) + frame * 0.618034), 0.004)) discard;
}
```

### 2.4 Lighting it

Fur lit like plastic looks like plastic. The game layers these: [seen]

| Layer | What it does | Example |
|---|---|---|
| Body normals on cards | Cards shade like the round body, not like flat paper | A belly reads as one soft ball |
| Normals tipped toward the sun | Hides harsh card-to-card changes | About a quarter of the way |
| Three-colour ambient | Sky from above, horizon from the side, ground from below | Blue back, warm-brown belly |
| Soft wrap | Light creeps past the shadow line | No hard line on the cheek |
| Rim | Edges facing away get brighter | Glowing outline |
| Back light | Sun behind the animal shines through thin fur | Halo at sunset |

```glsl
// [ours, after measured values] y is up
vec3 ambient3(vec3 n, vec3 sky, vec3 horizon, vec3 ground) {
  float y = n.y;
  return max(horizon + 0.27 * y * (sky - ground)
           + (0.156 * y * y + 0.115) * (sky + ground - 2.0 * horizon), 0.0);
}

vec3 furLight(vec3 albedo, vec3 bodyN, vec3 V, vec3 L, vec3 sun, float shadow, vec3 amb, float v) {
  vec3  N    = normalize(mix(bodyN, L, 0.24));
  float wrap = clamp((dot(N, L) + 0.35) / 1.35, 0.0, 1.0);
  float edge = 1.0 - clamp(dot(bodyN, V), 0.0, 1.0);
  float rim  = edge * edge * 0.19;
  float back = pow(clamp(dot(-V, L), 0.0, 1.0), 4.0) * edge * v;  // strongest at tips
  float root = mix(0.45, 1.0, smoothstep(0.0, 0.7, v));
  return albedo * root * (amb * (1.0 + rim) + sun * shadow * (wrap * wrap + 0.5 * back));
}
```

The three-colour ambient formula is a smooth fit, so there is no visible seam where sky turns to ground. The same formula lights plants, which is why animals sit well in the scene. [seen]

### 2.5 Small touches that sell it

- The undercoat shader adds **bent noise** that looks like short combed hair, so gaps between cards still read as fur. [seen]
- Coat markings use **positions on the resting body**, so they do not slide when the character moves. [seen]
- The final pass applies **extra softening only around the character**. [seen]
- A few invisible balls follow the head, belly and feet to darken nearby ground and air. Cheap contact shadow. [seen]

### 2.6 What this means for our fur

`src/critters/fur.ts` uses **shells**: the body drawn many times, each copy slightly larger, with a 3D noise deciding where hairs are. It already has root darkening, a rim, back light, normals tipped to the sun, tufts that hold at a distance, and a shell budget shared between critters. That is a good fit for us. It needs no hand-made cards and suits short coats.

Shells are weak at one thing: **the outline**. Seen edge-on, they look like stacked rings.

```
shells from above:  . : . : .   good
shells edge-on:     = = = = =   layers show
cards edge-on:      / | \ / |   good
```

Suggested steps, best value first: [ours]

1. **Keep the shells and add 1,500 to 4,000 cards**, mainly at cheeks, chest, elbows, tail and back of the head. Use one instanced draw call per critter.
2. **Grow the cards in code.** Pick random points on the body and reuse the fur direction already in `aFur`. Paint one small lock texture on a canvas at start-up. This respects our "no downloaded assets" rule.
3. **Reuse the coat colour function** (`coat()`), so cards and shells always match.
4. **Fade cards out with distance**, before the shell count drops.

**A warning on dithering.** We use SMAA, not TAA. SMAA cannot average noise over time, so moving noise would sparkle. Two safe choices:

- Leave the noise still (`frame = 0`) and use it only in a narrow band at hair edges.
- Add a temporal pass first. That needs motion vectors for skinned critters, wind-blown grass and shells. It is a project of its own.

---

## 3. Foliage

### 3.1 Scale

The scene holds over **500,000 instanced plants and bits of litter**, plus about 14,500 tree trunk instances. [seen]

It stays fast because most things are tiny, simple, and vanish early.

| Item | Count | Gone by |
|---|---|---|
| Grass clumps | 143,000 | 48 m |
| Fallen twigs and needles | 98,000 | 28 m |
| Leaf litter | 48,000 | 28 m |
| Tall seeding grass | 42,000 | 48 m |
| Bark pieces, chips, twigs | 40,000 | short range |
| Ferns | 14,600 | 48 m |
| Pebbles | 9,800 | short range |
| Flowers | 11,000 | 165 m |
| Trees and boulders | thousands | 900 to 1,400 m |

Three lessons:

- **Litter is a third of everything.** Fallen needles and leaves make a forest floor believable. Grass alone looks like a lawn.
- **Flowers draw three times further than grass.** They are bright dots of colour, so you would notice them vanish.
- **Small things cast no shadows.** [seen]

### 3.2 Meshes

| Plant | Near | Mid | Far | Very far |
|---|---|---|---|---|
| Grass clump | 271 | 75 | 16 | |
| Fern | 756 | 168 | 84 | |
| Flower | 620 | 135 | 30 | 25 |
| Tree trunk | 3,700 | 496 | 40 | 16 |
| Tree canopy section | 1,984 | 452 | 142 | 72 |

(Triangles.) [seen] A tree about 20 m tall changes model when it fills about 66%, 26% and 16% of the screen. [seen]

Trees have a **separate invisible collision shape**. The pretty mesh never handles physics. [seen]

One leaf material covers about 237,000 instances. Species differ only by settings: cut-off, light passing through, roughness, bendiness, dryness. [seen]

### 3.3 Leaf shading: do the hard work per corner

This is the best performance trick in the study. [seen]

Leaves overlap a lot, so each pixel may be shaded many times. The game computes lighting **once per vertex** and passes down two finished colours:

```
per vertex (few)                         per pixel (many)
----------------                         ----------------
ambient from sky/horizon/ground    -->   read ONE texture
bounce from the 3D light grid      -->   multiply by shade colour
sunlit colour, back-lit colour     -->   add sunlit colour * shadow
wind and bending                         cut out the leaf shape
```

Leaves are small, so nobody can see that the light changes smoothly between corners.

Other details: [seen]

- **Glow-through.** Leaves lit from behind shift to yellow-green. This is a separate colour, not just extra brightness.
- **Only the green parts glow.** The shader checks how green a pixel is, so stems and brown spots stay dull.
- **Cut-off changes with distance**, so far leaves do not thin out and disappear.
- **Leaves dissolve close to the camera** (from about 1.1 m to 0.7 m). You never look at the inside of a leaf.

### 3.4 Wind

Wind is three sine waves stacked, each one pushing the next: [seen]

```
slow   big gust rolling over the hill     ~~~~~~~~~~~
medium branch sway                        ~~ ~~ ~~ ~~
fast   leaf flutter                       ^^^^^^^^^^^
```

Feeding one wave into the next stops it looking mechanical.

```glsl
// [ours, after measured values] p = world position in metres, h = height above the root in metres
vec2 windPush(vec3 p, float h, float t, float strength) {
  float gust  = sin(dot(p.xz, vec2(.17, -.06)) - t * .84);
  float sway  = sin(dot(p.xz, vec2(.57,  .31)) - t * 1.9 + gust * .8);
  float shake = sin(dot(p.xz, vec2(-.31, 1.2)) - t * 2.5);
  float bend  = h * h * .28 * strength;            // tips move most, roots stay put
  return vec2(sway * (.93 + .17 * gust) + shake * .19,
              gust * .29 + shake * .24) * bend;
}
```

Two rules make it look right:

- Bend grows with **height squared**.
- **Rotate, do not slide.** A bent blade must also get lower. If it only moves sideways, it stretches.

```glsl
// [ours] bend along an arc: length stays the same. push = direction * angle in radians
vec3 arc(vec2 push, float h) {
  float a = length(push);
  if (a < 1e-4) return vec3(0.0, h, 0.0);
  return vec3(push / a * sin(a) * h, cos(a) * h).xzy;
}
```

### 3.5 Grass that remembers you

The game keeps a small **bend map** around the player: 192 x 192 texels, 8 per metre, so a 24 m window that moves along. Each texel stores which way the grass is pushed, how hard, and at what height. [seen]

It updates in fixed steps of 60 per second. The player and companions press into it, and the blades recover like a damped spring. [spring: likely, the rest: seen]

```
frame 1: walk in      frame 30: walk on      frame 90
   \\ O //               \\  // O               | |  O
 pushed aside          trail still flat       standing up again
```

Compare this with pushing grass away from the player's current position. That leaves no trail, so it feels like a force field.

The previous bend is kept as well, so TAA knows how each blade moved. [seen]

### 3.6 Grass placement

- Close to the player, an **extra ring of small plants** is added on top of the clumps, out to 8 m, fading between roughly 3 m and 7 m. [seen]
- The ring reuses a fixed pool of 16,384 slots on a 14.5 cm grid. As you walk, slots behind you move in front. [seen]
- Each spot's random numbers come from its grid position, so the same plant returns when you walk back. [seen]
- A baked ground map gives every blade its height and a small colour shift. No raycasts. [seen]
- Paths stay clear because the shader tests distance to the path curve, with a wobbly edge. [seen]
- Blades are darker at the root and lighter at the tip. [seen]

### 3.7 What this means for our foliage

We already have clumps, matched ground colour, GPU culling, dithered level changes, player push, fallen leaves, pebbles, and leaves that dissolve near the camera. The gaps, best value first: [ours]

1. **Trample map.** A 192 x 192 half-float target covering 24 m around the player. Each frame: fade it, shift it as the player moves, stamp the walkers. Read it in `grass.ts` and `flora/material.ts` in place of `uPlayer`.
2. **More kinds of litter.** We scatter leaves and pebbles. Twigs, bark chips and cones are missing. Use 10 to 30 triangles each, no shadows, gone by 25 m, thickest under trees.
3. **Per-vertex light for leaves and grass**, especially at medium quality.
4. **Let flowers draw further than grass**, if they do not already hold up at a distance.

---

## 4. Terrain

### 4.1 Shape

The ground is one ordinary mesh: about 1.1 km across and **168,000 triangles**. [seen]

Cliffs, caves and overhangs are separate sculpted meshes of 100,000 to 256,000 triangles, pushed into the ground. A height map cannot make a cave. [seen]

A simpler hidden copy handles collision. Sea and horizon are big, cheap sheets. [seen]

### 4.2 Surface

Shape is simple, but the surface is rich. The ground shader contains about **55 texture reads**, though many sit inside branches that are skipped. [seen]

```
      footprints, wetness, ripples        <- live
      moss / rock / gravel / dirt         <- blended by height
      path, water depth, cave shade       <- one painted control map
      large slow colour changes           <- hides repetition
      baked light grid                    <- soft bounce
```

**Blend by height, not by fading.** This matters most.

```
Plain fade:      moss 50% + rock 50%  =  green-grey fog
Height blend:    moss fills the cracks, rock tops stay bare
```

```glsl
// [ours] hA and hB are the height channels of the two materials, 0..1
float heightBlend(float mask, float hA, float hB, float soft) {
  float d = (hB + mask) - (hA + 1.0 - mask);
  return smoothstep(-soft, soft, d);   // 0 = all A, 1 = all B; try soft = 0.15
}
```

Other tricks: [seen]

- **Fake depth.** Read the height once, nudge the texture position along the view, then read again. Two reads make pebbles look raised.
- **Same texture at two sizes.** Small for detail up close, large for patches far away. Rotated, so tiles do not line up.
- **Bring in the large copy with distance.** It blends in between roughly 17 m and 53 m, just as the small detail gets too fine to see.
- **Moss follows rules.** It likes flat tops, damp places and cave edges, and avoids paths.
- **Live footprints.** A short list of recent paw prints is passed to the shader, which draws them only on soft ground near the player.

### 4.3 Joining things to the ground

Objects look pasted on when they meet the ground in a clean line. Four fixes work together: [seen]

1. Soft dark patches under objects. They tint the ground a little instead of going black.
2. Moss grows over the base of rocks and trunks, in the same colours as the ground.
3. Litter gathers around the base.
4. Grass takes its colour from the soil below.

### 4.4 What this means for our terrain

We already have chunked detail levels, tile hiding, shared ground colour, and **height blending** between layers (`tLayer` in `terrain.ts`). Worth adding: [ours]

1. **Contact patches** under trees, rocks and buildings. Stamp them into a map like the one `clearGround` uses.
2. **Two-read fake depth** on paths and pebbles, high quality only, near the camera.
3. **Footprints** on sand, snow and mud. The trample map can feed these too.
4. **Moss bases** on more rocks and trunks, using `groundAt()` for the colour.

---

## 5. Light

### 5.1 Pick the shade colour yourself

Most engines do this:

```
final = surface colour * (sun * shadow + ambient)
```

Shade is then just a darker copy of the surface, often grey and dull. This game works out two finished colours: [seen]

```
shade  = the colour this should be in shadow   (cool, rich)
sunlit = the colour this should be in sun      (warm, bright)
final  = shade + (sunlit - shade) * shadow
```

The engine only answers one question: *does the sun reach this pixel?*

Example, a mossy rock:

| | Sun | Shade |
|---|---|---|
| Usual way | yellow-green | same green, 30% as bright |
| This way | yellow-green | deep blue-green |

In three.js this is simple, because we can write the shader directly:

```glsl
// [ours]
vec3 shadeAndSun(vec3 albedo, vec3 amb, vec3 bounce, vec3 sun, float wrap, float shadow) {
  vec3 shade  = albedo * (amb + bounce);
  vec3 sunlit = shade + albedo * sun * wrap;
  // gentle shoulder: bright surfaces keep their colour instead of going white
  sunlit = sunlit / (1.0 + max(sunlit - 0.75, 0.0) * 0.6);
  return mix(shade, sunlit, shadow);
}
```

Starting light values, before time-of-day changes: [seen]

| Light | Linear RGB | Feels like |
|---|---|---|
| Sun | 1.00, 0.90, 0.76, times 1.35 | warm cream |
| Sky | 0.36, 0.47, 0.65 | soft blue |
| Horizon | 0.28, 0.29, 0.20 | olive |
| Ground | 0.12, 0.09, 0.05 | brown |
| Fog | 0.29, 0.42, 0.59 | blue |

Note the olive horizon. In a forest, light from the side comes through leaves, so it is green, not blue.

### 5.2 The baked light grid

With no real-time global illumination, where does the soft bounce come from? From a **3D grid of light values**, worked out ahead of time and stored in one large texture. [seen]

```
        +---+---+---+
       /   /   /   /|     each cell remembers:
      +---+---+---+ +      - how much sky it sees
     /   /   /   /|/       - how much sun bounces here
    +---+---+---+ +        - which way that light comes from
    |   |   |   |/
    +---+---+---+
```

| Area | Cell size | Grid |
|---|---|---|
| Whole forest | 2.25 m | 192 x 256 x 48 |
| One important place | 28 cm | 112 x 96 x 48 |
| Another important place | 20 cm | 144 x 96 x 104 |

(Sizes [seen]. What each cell remembers is [likely], worked out from how the shaders use it.)

Fine grids sit inside the coarse one and fade in at their edges. So the forest is cheap, and the spots where players linger get real detail.

Storing the **direction** matters. One side of a trunk then gets more bounce than the other, so things look round even in full shade.

```glsl
// [ours, after measured values] WebGL2 has real 3D textures, so no packing into a 2D sheet is needed
vec3 gridLight(vec3 p, vec3 n, vec3 amb, vec3 sun) {
  vec3 q   = (p - uGridMin) / uGridSize;
  vec4 sky = texture(uGridSky, q);              // rgb: sky seen, a: openness
  vec4 dir = texture(uGridDir, q);              // rgb: direction, a: bounce
  float side = clamp(1.0 + 1.7 * dot(n, dir.rgb * 2.0 - 1.0), 0.4, 2.0);
  vec3 open  = amb * (0.43 + 0.59 * sqrt(sky.rgb)) * (0.68 + 0.32 * sky.a);
  return (open + sun * dir.a * dir.a * 0.4) * side;
}
```

Shade never goes fully black here. Even a closed cell keeps some ambient light.

**For us:** `gi.ts` already does this live, with probes every 4 m, and light that moves with the sun. That is more flexible than the game's version. The idea to borrow is **finer grids in special places**: the home, the stall, the grove. [ours]

### 5.3 Shadows

- Ordinary cascaded shadow maps, up to 1536 pixels on this platform. [seen]
- They are kept **short**: 1, 2 or 3 cascades reaching only 18, 33 or 45 m, apparently by quality level. Short range means sharp shadows. The light grid covers the distance. [numbers seen; quality link likely]
- Shadows are 95% dark, never fully black. The three-cascade setting adds small contact shadows. [seen]
- **22 pre-made height pictures** sit next to the light grid, seen from different directions. They hold solid ground and leaf cover separately, so light shafts can pass *partly* through leaves. [pictures seen; purpose likely]
- Small plants cast nothing. The grid's darker values under trees cover for them. [seen]

### 5.4 Fog and light shafts

Fog is a custom full-screen pass, not the engine's fog. It adds these in order: [seen]

1. **Distance haze.** Starts around 30 m, so the character stays clear.
2. **Height fog.** Thick in valleys, half as thick about every 40 m up.
3. **Sun glow.** Haze turns warm when you look toward the sun.
4. **Light shafts.** Only 3 to 5 steps along the ray, with a noisy start point. TAA cleans up the noise.
5. **Hand-placed mist.** Soft blobs drifting at chosen spots.
6. **Distant painted hills**, blended by the same haze.

Fog is what makes depth readable:

```
near  : full contrast, full colour
middle: slightly blue, softer
far   : flat pale shapes
```

`atmos.ts` already does 1 to 3 for all materials. `falls.ts` has mist at the waterfall. The same idea could be reused elsewhere: over the lake, at the grove, at dawn. [ours]

### 5.5 The sky

An unlit dome with painted layers: sky, clouds, moon, hills, ridges. Far mountains are pictures, not geometry. [seen]

---

## 6. The final image

The game replaces the engine's tone curve with its own pass. In order: [seen]

1. Focus blur and motion blur, mostly around the character
2. Soft vignette, corners about 25% darker than the middle
3. Small saturation changes by colour and place
4. **Split colours:** darks lose red and gain a little blue; lights gain red and lose a touch of blue
5. **Tone curve**
6. Fine grain, which hides banding in fog and sky

Before this pass: gentle bloom, light ambient occlusion (about 46% strength), and exposure fixed by hand. Nothing auto-adjusts, so scenes keep the mood the artists chose. When things move fast, TAA leans more on the newest frame to avoid ghost trails. [seen]

The tone curve is a filmic one with lifted middles:

| Scene brightness | 0.02 | 0.10 | 0.18 | 0.5 | 1.0 | 2.0 | 5.0 |
|---|---|---|---|---|---|---|---|
| Shown (linear) | 0.02 | 0.13 | 0.25 | 0.56 | 0.76 | 0.89 | 0.97 |

Mid-grey (0.18) is raised to 0.25, and full white only arrives far above 1. That is the soft, storybook look: bright middles, no burnt highlights.

```glsl
// [ours, after measured values] rounded numbers that follow the table above
vec3 softFilm(vec3 x) {
  x = max(x, 0.0);
  return clamp(x * (1.5 * x + 0.2) / (x * (1.47 * x + 0.58) + 0.19), 0.0, 1.0);
}
vec3 splitTone(vec3 c) {
  float k = smoothstep(0.0, 0.28, dot(c, vec3(.2126, .7152, .0722)));
  return c * mix(vec3(0.88, 0.96, 1.035), vec3(1.035, 1.01, 0.995), k);
}
```

Apply `splitTone`, then `softFilm`, then sRGB encoding.

`pipeline.ts` already has its own curve, split colours, vignette and dithering. Try `softFilm` side by side with ours before switching. It is a matter of taste. [ours]

---

## 7. What to build first

All [ours], sorted by visual gain for effort.

| # | Change | Where | Effort | Gain |
|---|---|---|---|---|
| 1 | Contact patches under objects | `terrain.ts`, `flora/api.ts` | Medium | Large |
| 2 | Hair cards at the outline | `critters/fur.ts` | Medium | Large |
| 3 | Trample map | `flora/grass.ts`, `flora/material.ts` | Medium | Medium |
| 4 | Twigs, bark and cones | `flora/plants.ts`, `flora/understorey.ts` | Small | Medium |
| 5 | Mist over water and in the grove | reuse from `falls.ts` | Small | Medium |
| 6 | Hand-picked shade colours | `flora/material.ts`, `terrain.ts` | Medium | Medium |
| 7 | Finer light grids in key places | `gi.ts` | Large | Medium |
| 8 | Temporal AA | `pipeline.ts` and every moving material | Large | Unlocks soft hair |

**Watch the budget.** Our limits are 60 fps, under 350 draw calls and under 2.5M triangles in view. At the time of writing, the smoke test, at low quality, ended on a frame with about 220 draw calls and **2.4M triangles**. Draw calls have room. Triangles barely do.

So new triangles must replace old ones: [ours]

- Pay for hair cards by using fewer shells on the same critter.
- Pay for litter by thinning plants beyond 40 m.
- Contact patches, the trample map, mist and shade colours cost almost no triangles. Good places to start.

**Keep our own mood.** Our design asks for bright and readable. Borrow the methods, not the exposure.

---

## 8. Limits of this study

- It covers one game in depth, not a survey of many.
- We read settings, scene data and compiled shaders. We did not have source code, so names and intent are our own reading.
- We did not measure the game's frame times. Cost claims come from counts, not a profiler.
- The staged close-up fur uses a separate system that we did not fully work out.
- The GLSL here is a starting point. It has been compiled, but not tuned in our game.
