# Night: bright, cozy, cute
Measured 25 December 2026 from 31 pictures of 14 games and 7 of ours. Images live in `.refs/` (ignored, never commit). L* is perceived lightness, 0 black to 100 white. "C" is mean Lab chroma (colourfulness).
**Verdict.** Our night is pretty but a full step too dark on ground, grass and trees, too teal, and too busy. Black shadows are not the problem and lamps are not the problem. Everything *between* them sits at L\* 15 to 26, where the cute games sit at 30 to 48.

## 1. Measurements
All frames scaled to 960x540, HUD and logos masked. Whole-frame numbers include sky, so a frame that is half sky reads darker than its ground.

| Frame (`.refs/night-*.jpg`) | mean L\* | median | p5 | p95 | under L10 | C | blue px | teal px | fine detail¹ |
|---|---|---|---|---|---|---|---|---|---|
| Animal Crossing NH, blossom picnic `ac-hanami` | 37 | 40 | 11 | 58 | 4% | 25 | 31% | **0%** | 1.9 |
| ACNH plaza, fireworks `ac-plaza` | 30 | 24 | 12 | 58 | 2% | 27 | 56% | 3% | 2.4 |
| ACNH telescope, half sky `ac-star` | 19 | 16 | 6 | 38 | 18% | 31 | 91% | 6% | 1.0 |
| ACNH snowy lamps `ac-lamps` | 38 | 39 | 11 | 62 | 4% | 25 | 85% | 3% | 1.8 |
| ACNH aurora `ac-aurora`, `ac-aurora2` | 30, 35 | 25, 32 | 8, 14 | 66, 61 | 10, 2% | 34, 43 | 95, 87% | 3% | 1.1 |
| ACNH meteor night `ac-meteor` | 26 | 26 | 9 | 45 | 7% | 24 | 68% | 20% | 1.6 |
| ACNH rain, dim evening `ac-rain`, `ac-tent-rain`² | 35, 46 | 35, 48 | 13, 15 | 60, 72 | 3, 1% | 22 | 26, 39% | 13% | 1.4, 0.9 |
| Hello Kitty Island `hk-beach`, `hk-towel` | 58, 56 | 60, 61 | 28, 31 | 99, 68 | 0% | 49, 58 | 81, 89% | 7, 1% | 1.0 |
| Hello Kitty `hk-cafe`, `hk-stones` | 50, 35 | 48, 34 | 28, 24 | 77, 60 | 0% | 37, 31 | 79, 93% | 6, 1% | 1.6, 0.9 |
| Pokemon Scarlet `sv-dog`, `sv-field` | 35, 26 | 34, 27 | 17, 1 | 72, 53 | 3, 31% | 26, 24 | 76, 63% | 7, 26% | 0.6, 2.1 |
| Pokemon Legends Arceus `la-moon` | 27 | 21 | 8 | 63 | 11% | 12 | 5% | 86% | - |
| Cozy Grove `cozygrove-1`, `-3` | 45, 43 | 47, 36 | 19, 13 | 63, 89 | 2, 4% | 24 | 60, 40% | 4% | -, 3.4 |
| Wylde Flowers meadow `wylde-1` | 35 | 36 | 24 | 42 | 0% | 16 | 31% | 14% | 0.9 |
| Tiny Glade `tg-square`, `tg-court`, `tg-inn` | 34, 32, 23 | 31, 30, 21 | 10, 16, 4 | 64, 55, 51 | 5, 0, 19% | 38, 21, 23 | 91, 76, 55% | 0, 0, 11% | 1.2, 2.3, 2.2 |
| Slime Rancher 2 `sr2-aurora`, `sr2-pond` | 44, 29 | 41, 27 | 24, 17 | 68, 46 | 0% | 46, 29 | 90% | 4, 2% | -, 1.0 |
| Dreamlight Valley `ddv-beach`, `ddv-valley` | 28, 22 | 27, 20 | 3, 6 | 61, 46 | 18% | 28, 23 | 82, 48% | 2% | 2.6, 2.4 |
| Sandrock `sandrock-2`; Dorfromantik; Spiritfarer `spirit-ship` | 25, 27, 21 | 23, 28, 20 | 14, 12, 4 | 44, 39, 45 | 3, 3, 12% | 32, 21, 30 | 93, 79, 88% | 0, 13, 0% | 0.7, -, 1.9 |
| Zelda Tears of the Kingdom `totk` | 39 | 38 | 25 | 57 | 0% | 19 | 0% | 94% | - |
| *Not cozy:* Palworld wild `pal-sky` | 13 | 11 | 1 | 33 | 47% | 24 | 84% | 4% | - |
| **Ours** `now-night-home` | 31 | 25 | 14 | 66 | 2% | 18 | 44% | 9% | **3.2** |
| **Ours** `now-night-midnight` | 28 | **24** | 12 | 59 | 3% | **16** | 50% | **21%** | **3.6** |
| **Ours** `now-night-village` | 32 | 30 | 9 | 68 | 7% | 20 | 31% | 8% | **3.6** |
| **Ours** `now-night-meadow` (really the lake bank) | **19** | **16** | 8 | 41 | 11% | 21 | 98% | 1% | 2.4 |
| Ours, older `j5-night` | 26 | 23 | 13 | 48 | 2% | 17 | 47% | **32%** | 2.6 |
| Ours, Long Evening `round8-evening` | 40 | 37 | 15 | 82 | 1% | 18 | 18% | 1% | 3.5 |
| Ours, living room `judge6-living-night` | 31 | 27 | 4 | 70 | 11% | 24 | 4% | 1% | 2.4 |

¹ Mean difference between L\* and the same picture blurred by 1.6 px. High = glitter, thin bright blades, dots. ² Lamp and tent light with a dim sky; exact hour unknown.
On the 0-255 scale, mean/median: AC picnic 87/90, AC plaza 71/57, HK beach 138/143; ours home 72/59, midnight 65/55, village 76/68, lake 44/37.

**Same thing, theirs and ours** (box averages, hex then L\*)

| | Theirs | Ours |
|---|---|---|
| Open grass | AC picnic `#4d614b` 39; AC telescope `#1e4e66` 31; Scarlet `#2c6976` 41; Wylde `#465f51` 38 | home `#2a4237` 26; midnight `#28403c` 25; village `#384e56` 32 |
| Ground or path, no lamp | AC plaza `#8d6666` 47; HK `#758cf8` 61; Scarlet road `#4b5283` 36; Dreamlight sand `#4d5488` 37 | `#3c3543` 23; `#2e3248` 21 |
| Cast shadow on that ground | AC grass `#2d412b` 25; plaza `#614d50` 35; Scarlet `#262850` 18 | faint smudge at best |
| Lit to shadow, linear light | AC 1.9 to 2.6 : 1; Scarlet 3.5 : 1; edges soft | estimated 1.2 : 1 away from lamps: **almost no moon shadow** |
| Tree crowns | AC `#112940` 16 to `#45586f` 37; Wylde `#354c54` 31 | `#1a385a` 23, `#192f4a` 19; one crown jumps to turquoise `#30667f` 41 |
| Sky top, then horizon | AC `#0e164a` 10, `#253a6a` 25; aurora `#19185a` 13, `#21337a` 24; Tiny Glade `#213977` 26, `#608bc7` 57 | `#162553` 16; mountains fill most of the sky |
| Darkest tenth of frame | AC `#161e45`, `#1d1a58`; HK `#483f6e`, `#413ba1`: a **colour** | `#162035`, `#141a2d`: near neutral |
| Lake or river | AC `#152e76` 22, clearly blue | `#112843` 16 |
| Face minus ground under it | AC +8, +14; HK cafe +13; Scarlet dog +31 | home (back of head) +4; midnight body **-1**; swimmer **-1** (invisible); village by lamp +25 |
| Lamp pool on ground | Cozy Grove `#e8bf9a` 80; AC barely tints the ground | `#d08d5d` 65: good, but **9 : 1** over the path beside it |
| Lamp or window colour | AC `#e1a342`, `#cda658`; Dreamlight `#e2b780`; Tiny Glade `#f19a65` | `#deaf7a`, `#e5a969`: right |
| Separate warm lights in view | AC 24, 49; Tiny Glade 76, 103; Dreamlight 86; Spiritfarer 52 | 88, 56, 56; lake bank **2** |
| Area at lamp brightness | village frames 0.5 to 2.7%, Cozy Grove 7.8% | 4.9, 2.8, 6.1%; lake 0.02% |
| Distance haze | none to light; far things go *bluer and lighter*, never grey | fine by day; at night far meadow is a carpet of white dots |

Limits: compressed web pictures, some with fireworks or snow (snow raises ground L\*); boxes placed by hand, plus or minus 3 L\*; "warm" also counts orange paint and fur; player screenshots may use photo-mode filters (Tiny Glade, Hello Kitty). Steam's search for "night" picks the hour, not a random sample. Ratio of lit to shadow is computed from L\*.

## 2. Why the bright ones feel cozy
1. **Night is a colour, not a lack of light.** Darkest areas are indigo or plum. Valve on Leyendecker: "cool in the shadows, but never going black" ([source](https://gamedeveloper.com/art/in-depth-how-valve-makes-art-to-enhance-gameplay)). *Lake Ridden* gave its nights a blue tone by balancing light colour and saturation ([source](https://gamedeveloper.com/art/creating-a-sense-of-magical-realism-through-in-game-lighting)).
2. **The ground is the lightest big shape.** In ACNH the sky is L10 to 25 and the ground L31 to 47. You look at the ground, so the frame feels bright. Ours has ground 21 to 26 under sky 16: one dark sheet.
3. **Blue-violet, with green kept only where grass is.** The two cute leaders have 0 to 7% teal pixels in most frames. Teal nights (Arceus, Tears of the Kingdom) read as wild and lonely. This is the clearest split in the set.
4. **They keep the local colour.** ACNH grass is still a little green, brick still red, blossom still pink. Moonlight tints; it does not repaint.
5. **Small warm lights, many of them.** 25 to 100 lights covering 0.5 to 3% of the picture. Film does the same: when shooting day for night, lit windows and lamps sell the hour, the scene goes about two stops down, and unlit parts go "moonlight blue" ([source](https://en.wikipedia.org/wiki/Day_for_night)). We already have the lights; we need the rest of the picture up so they are cozy instead of rescue.
6. **Faces win.** The animal is 8 to 30 L\* above the ground, with a soft fill from the viewer's side and a cool rim. Valve: without the rim the shadow side "gets lost into the background" (same source).
7. **Calm surfaces.** Smooth grass, soft blob shadows, few hard edges. Fine detail 1 to 2.4; ours 3.2 to 3.6. Sparkle on every blade reads as frost, and it hides the stars, fireflies and faces.
8. **Night means "look up", not "beware".** Aonuma on Breath of the Wild: "We didn't want to create something that was dark and scary"; he wanted starlight that "made it brighter" ([EDGE via Nintendo Everything](https://nintendoeverything.com/?p=434288)).
9. **There are things only night has.** ACNH: Celeste visits 8 pm to 4 am ([source](https://nookipedia.com/wiki/Celeste)); each meteor has its own sound, you look up and wish, the star brightens, and fragments are on the beach next morning ([source](https://nookipedia.com/wiki/Meteor_shower)). Slime Rancher 2 and Cozy Grove float little lights on water and round camps.
10. **Slow sound.** ACNH hourly tunes move "at a soporific pace"; what matters is "the emptiness surrounding it" ([source](https://www.dazeddigital.com/music/article/48988/1/going-deep-on-the-blissful-brilliance-animal-crossings-soundtrack-new-horizons)).
The eye really does shift to blue in dim light, as an illusion ([Kirk and O'Brien](https://history.siggraph.org/?p=114629)), so blue is believable. I found no talk where Nintendo or Sanrio's studio gives its night numbers; those above are measured, not quoted.

## 3. Our targets
Whole frame unless noted, 960x540, UI hidden. Teal = hue 150 to 200; fine detail as in note 1.

| When or where | mean L\* | median | p5 | grass | bare path | C | teal | detail | feeling |
|---|---|---|---|---|---|---|---|---|---|
| Early night, 20:40 | 40-46 | 38-44 | 13-18 | 40-44 | 38-42 | 26-34 | <8% | <3 | lilac, windows just on |
| **Midnight, full moon, open meadow** | **36-41** | **34-38** | **11-17** | **35-39** `#46597a` | **32-36** `#4d4b6e` | **26-32** | **<8%** | **<2.6** | blue-violet, clear |
| Before dawn, 04:20 | 38-44 | 36-42 | 14-20 | 36-40 | 34-38 | 22-30 | <8% | <2.6 | rose at the rim, low mist |
| New moon³ | 31-36 | 29-33 | 9-14 | 30-34 | 28-32 | 26-34 | <8% | <2.6 | violet, half again the stars, lamps do more |
| Rain at night³ | 34-39 | 33-37 | 12-17 | 33-37 | 31-35, soft lamp reflections | 20-26 | <10% | <2.6 | windows glow, no stars |
| Under trees | 28-33 | 26-31 | 9-14 | 26-31 | 26-30 | 24-32 | <10% | <2.6 | indigo floor, fireflies, glow caps |
| Village | 38-44 | 35-40 | 11-16 | 34-38 | 36-42 | 24-32 | <8% | <3 | 30+ warm lights, 3 to 7% of area |
| Lake | 30-36 | 28-34 | 11-16 | 32-36 bank | - | 28-38 | <8% | <2.2 | water `#25407f` L28, 8+ lights and their reflections |
| Indoors, lamps on | 40-46 | 38-44 | 10-15 | floor 42-50 | walls 45-55 | 22-30 | <3% | <2.4 | honey light, blue only at the glass |

³ Not in the game yet: `sky.ts` draws one fixed moon phase and there is no rain weather. Targets for when they come.
Colours at midnight: sky top `#19235f` L16, horizon `#3f539a` L36, crowns lit `#3c5283` L35 and shaded `#232c5a` L20, deepest shade `#171a3c` L10, moon rim `#a9b8ff`, lamp core `#ffe0a0`, lamp pool `#d99c62` L69. Lit to moon-shadow 2 to 2.6 : 1. Lamp pool to unlit path at most 5 : 1. Face at least 12 above its ground, body at least 6. Day pictures must not change at all.
**Proof of direction:** `.refs/night-target-sim.jpg` is our four frames pushed through change 1 below (the values given). It measures mean 39, 37, 39 and lake 28; median 35, 34, 38, 26; C 29, 29, 28, 42. The fur, the plum path and the lamps all improve. The first try, brightness without added colour, hit the same L\* and looked milky. Even here p5 is 16 to 22, too high, because a grade cannot restore moon shadows: hence changes 2 and 3.

## 4. Ten changes, in order
Multiply every one by the existing `uNight` or `clock.night`. Measure after each. Numbers are starting points.
1. **Night lift and hue** (`src/world/pipeline.ts`, `finalFrag`, just after the "lantern keeps its colour" line, before `gt(c)`). Start at half (`k=.5`), finish the rest with 2 to 4. `k=1` is the simulation:
```glsl
float k = .5 * uNight * uWorld, m = max(c.r, max(c.g, c.b)), w = smoothstep(0., .35, (c.r - c.b) / max(m, 1e-4)); // w: lamplit or warm-coloured
c *= 1. + k * .62 * (1. - smoothstep(.12, .45, m)) * (1. - .75 * w);
c *= mix(vec3(1.), vec3(1.16, .93, 1.24), k * (1. - w));   // teal to blue-violet
```
   In `gt`, make the toe `c` a parameter: 1.42 by day, `1.42 - .10 * k` by night (for scale: a toe of 1.20 alone turns L12 into 16 and L25 into 28, and leaves L50 alone). After `t = mix(vec3(l), t, uSat)` add 38% saturation times `k * (1. - w)`.
2. **Sky, moon and air keys** (`src/world/daylight.ts`, table `K`, rows 0, 22 and 24). key `#9fb9ff` 1.05 to `#b3bcff` **1.7**; zenith `#101f52` to `#19235f`; horizon `#34548f` to `#3f539a`; ground `#1c2f4a` to `#33355f`; fog `#2b4679` to `#3a4a90`; sat 1.02 to 1.10; exposure stays 1.40, or lamps burn out. Row 20.7: key 0.80 to 1.3, zenith `#2f3f8e`, horizon `#8088cc`. Row 4.3: key to 1.3, horizon `#6f6bb0`, glow `#c99ac0`. In the same file cloud shadow at night `(1 - night * 0.6)` to `* 0.85`: moving dark patches cost light.
3. **Shade gets a violet floor, moonlight gets a side.** `src/world/gi.ts`, `under.setRGB` night part `.040, .095, .215` to `.085, .100, .270`. `src/world/atmos.ts`, block "the moon has a side": shade `vec3(.40,.46,.62)` to `(.60,.58,.84)`, patch dimming `mnG` low end `.46` to `.70`, silver `vec3(.80,.95,1.30)` to `(.94,.92,1.30)` and its share `.45` to `.25` so leaves keep some of their own colour. Check that the moon casts a visible soft shadow from trees, fences and the player (`src/world/sun.ts`, `shadow.radius` 1.7 to about 3 at night).
4. **Leaves: blue, not turquoise** (`src/world/flora/material.ts`, "readable blue floor"). `mix(vec3(.19,.31,.56), vec3(.26,.45,.66), gThin)` to `mix(vec3(.27,.31,.62), vec3(.34,.40,.74), gThin)`. Crowns use `crownSky` in `flora/crownlight.ts`; give them the same hue.
5. **Calm the grass and flowers** (`src/world/flora/material.ts`, `grass.ts`). Fade blade gloss `gGloss*.16` and pale tips by 70% at night; blend blade normals toward up beyond 8 m. In `now-night-home` and `-midnight` there is a visible border where near green blades meet pale blue-white tufts: match colour and brightness across it. White flowers in the far meadow at most L60. Goal: fine detail 3.6 to under 2.6.
6. **Light the animals** (`src/world/atmos.ts`, `nfW` block). Fill `vec3(.42,.32,.26)` to `(.72,.56,.50)`, rim `vec3(.50,.72,1.25)` times 1.5. The fill follows only the player: also apply it to any material with `HOLD`, so villagers get it. Swimming: draw a pale moonlit ring in the water round the body (`water.ts`).
7. **Lamplight softer and wider** (`atmos.ts` lamp loop, `lamps.ts`). Colour `vec3(1.,.52,.21)` to `(1.,.60,.30)`; falloff `lmQ*lmQ*.034` to `.020`; reach 80 to 120. Bright centre stays, edge fades over 3 m. Let lit windows leave a soft warm patch on the ground outside. Lake: lights at the pier and across the water, at least 8 in view with long reflections. Bloom at night `0.045` to `0.065` (`uBloomK`), no higher.
8. **A sky worth looking up at** (`src/world/sky.ts`). Moon radius `.036` to `.050`, with a soft halo; a faint second star layer plus 20 to 30 large slow-twinkling ones; one shooting star every 60 to 120 s, each with a small chime; on every fifth night a shower. Aurora exists already on one night in five: say so on the lamp-lit notice board that afternoon.
9. **Living lights** (`src/world/flora/particles.ts`). Fireflies in open meadow: floor `.12` to `.35`; add drift toward the player when standing still. Slower blink, core `#e9ff9a`. Glow caps and moon-flowers that open at 20:00 along paths and under trees, L55 to 70, small, at most 0.5% of the picture. Moths round lamps.
10. **Sleepy valley and warm rooms.** Out late: villagers yawn, walk slower, use `rig.mood('sleepy')`, carry a little lantern; one or two doze on a bench with `rig.sleep`, the rest have lit windows that go out one by one from 22:30, never all of them. Player: sit still 24 s and lie back to see the stars. Music theme `night` is right at 56 beats a minute; add a music-box voice and longer rests, with crickets and the owl a little quieter under it. Indoors (`src/house/light.ts`): `ambNight` `#4a5684` x 1.45 to `#75688a` x 2.1, and warm bounce up 40%, so no corner falls below L10.

## 5. Traps
- **Milky grey.** Lifting black without colour. Test: p1 must stay under L9 outdoors and mean C at least 24. Do not add a constant to `t`.
- **A blue-painted day.** If crisp, dark sun-like shadows stay, or the sky is lighter than the ground everywhere, it is a filter. Keep shadows soft, stars out, windows lit.
- **Turquoise foliage.** Hue 150 to 200. Comes from green albedo times cyan light; cut green in the *light*, not in the leaf.
- **Neon.** No outdoor area larger than 1% with C above 75. Glow plants are small and pale at the core.
- **Lost stars and lamps.** Do not lift the sky top above L20 or the pools go flat: lamp cores L85+, pools 2.5 to 5 times the ground.
- **Too flat.** Hello Kitty's beach (L58) works with toys, not with our fur and detail. Do not chase it: ACNH plus 3 is our ceiling.
- **Breaking the evening.** 19:55 is already good (mean 40). Night must arrive from it smoothly: no hour darker than midnight, no dip at 20:00 or 05:00 when the key fades to 0.02.

## 6. Judge's sheet
Frames: home, open meadow, village, lake bank, under trees and one random spot at 00:00; home at 20:40 and 04:20; one villager's face; one room. Put them beside `ac-hanami`, `ac-star`, `hk-stones`, `tg-court`.
1. Would a six-year-old walk into this picture alone? 2. Can you read the animal's eyes and smile at normal camera distance, with no lamp near? 3. Is the ground lighter than the sky top? 4. Are the darkest places blue or plum, not black or grey? 5. Is grass still a little green and a red door still red? 6. Do you see a soft moon shadow under trees and feet? 7. Are there at least ten warm lights, in small pools with soft edges, in the village and at home? 8. Is the grass calm, with no frost, dots or seam? 9. Are there stars or a moon in at least half the frames, and something alive that glows? 10. Is there something to do or watch that daytime does not have, and is someone sleepy?

**Gates** (fail one = not done): midnight meadow and home median L\* 34 to 38; village mean 38 to 44; lake median at least 28; p1 under 9; p5 from 9 to 17; mean C at least 24 (rain 20); teal under 8% (trees 10%); fine detail under 2.6 (home and village 3); face at least 12 above ground and body at least 6, for a villager too; lit to moon-shadow 2 to 2.6; pool to path at most 5; warm lights at least 10 (lake 8); noon frame differs by less than 1 L\* from today; frame time not more than 0.3 ms worse. Run:
```sh
python3 - .shots/now-night-*.jpg <<'P'
import sys,numpy as np
from PIL import Image,ImageFilter
def lab(im):
    c=np.asarray(im).astype(float)/255;l=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
    x=l@np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]]).T/np.array([.9505,1,1.089]);f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116)
    return 116*f[...,1]-16,np.hypot(500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2]))
for n in sys.argv[1:]:
    im=Image.open(n).convert('RGB').resize((960,540),Image.LANCZOS);L,C=lab(im);B,_=lab(im.filter(ImageFilter.GaussianBlur(1.6)))
    r,g,b=[v.astype(float) for v in np.moveaxis(np.asarray(im),-1,0)];mx=np.maximum(np.maximum(r,g),b);d=np.maximum(mx-np.minimum(np.minimum(r,g),b),1e-6)
    H=np.where(mx==r,60*(g-b)/d%360,np.where(mx==g,60*(b-r)/d+120,60*(r-g)/d+240));teal=(H>150)&(H<200)&(d/np.maximum(mx,1)>.25)
    print(n,'mean %.0f median %.0f'%(L.mean(),np.median(L)),'p1 %.0f p5 %.0f p95 %.0f'%tuple(np.percentile(L,[1,5,95])),'C %.0f teal %.0f%% detail %.1f'%(C.mean(),100*teal.mean(),abs(L-B)[60:480,60:900].mean()))
P
```

## 7. Fetch the pictures
```sh
while read n u; do node tools/refs.mjs --url night-$n "$u"; done <<'U'
ac-hanami https://dodo.ac/np/images/a/a0/NH_Press_Laughing.jpg
ac-plaza https://dodo.ac/np/images/1/17/NH_Promo_1.11.0_1.jpg
ac-star https://dodo.ac/np/images/b/b7/NH_Press_Sep_2019_Shooting_Star.png
ac-lamps https://dodo.ac/np/images/6/61/NH_Press_Winter_Update_Present_Delivery.png
ac-aurora https://dodo.ac/np/images/9/91/NH_Press_Aurora_Borealis.jpg
ac-aurora2 https://www.legitreviews.com/wp-content/uploads/2020/06/ac-auroras.jpg
ac-meteor https://dodo.ac/np/images/d/da/NH_Meteor_Shower_2.jpg
ac-rain https://dodo.ac/np/images/b/b7/NH_Press_Rainy.jpg
ac-tent-rain https://dodo.ac/np/images/4/40/NH_Press_Sep_2019_Rain.png
hk-beach https://images.steamusercontent.com/ugc/13989020919522560439/C31A4693A514D13EEE2F26917AEB30841203EC18/?imw=1920&ima=fit
hk-cafe https://images.steamusercontent.com/ugc/11352243951773824378/E51897C943FB1B4422B7EE55C2C08C7600746D78/?imw=1920&ima=fit
hk-stones https://images.steamusercontent.com/ugc/9289297915446445352/B2039C57F45368C71BDE0F8C9C44C2033EDAA4F4/?imw=1920&ima=fit
hk-towel https://images.steamusercontent.com/ugc/17662909753276153490/DB1B5781E4166023C8755237F8047196081FC54D/?imw=1920&ima=fit
ddv-beach https://images.steamusercontent.com/ugc/14797111004408667505/4B4D67C163262FF616855D9D1E3449F6D60B9C8B/?imw=1920&ima=fit
ddv-valley https://images.steamusercontent.com/ugc/17811923155037135851/41EBDAA1FEDE53EFFA97A9752F2991CFDD3EBE87/?imw=1920&ima=fit
sr2-pond https://images.steamusercontent.com/ugc/1827922492532034990/E4BE67A9C6EFDC160902A675DAFD4F0AB2127598/?imw=1920&ima=fit
sr2-aurora https://images.steamusercontent.com/ugc/2031741049208067978/6573E8AD7CCAF6118CE9BFD2CF9538BD410D4E5E/?imw=1920&ima=fit
tg-inn https://images.steamusercontent.com/ugc/15157678451949134096/6AA23B2137CE6DB35023F30434335655054000FC/?imw=1920&ima=fit
tg-square https://images.steamusercontent.com/ugc/11111482836500044173/F3FE151FE7546A0C3CDE48B7C6C13469FC1AC825/?imw=1920&ima=fit
tg-court https://images.steamusercontent.com/ugc/17050528680030937749/21A0AB7B3F6549F9F2E5D00E2C4D1B53F8C146E7/?imw=1920&ima=fit
pal-sky https://images.steamusercontent.com/ugc/13082357752044004930/DB22FF27144CD78DF57A9F8B2002B556C6FB492F/?imw=1920&ima=fit
spirit-ship https://images.steamusercontent.com/ugc/1840284294241720563/A542ED7D7CDA9EFDCBF7ADB75A11EE534C47A6AB/?imw=1920&ima=fit
dorf https://images.steamusercontent.com/ugc/10022218346082403862/AD37DA89FD17A38F8BEDB3E513E4C8217D3EC39F/?imw=1920&ima=fit
sv-field https://serebii.net/scarletviolet/9.jpg
sv-dog https://serebii.net/scarletviolet/66.jpg
la-moon https://serebii.net/legendsarceus/74.jpg
totk https://cdn.wikimg.net/en/zeldawiki/images/b/bd/TotK_Island_that_Glows_in_the_Night_Sky_Promotional_Screenshot.png
cozygrove-3 https://images.steamusercontent.com/ugc/1743448546637122223/072323A1C9B7E15DC87A888A811AD93D1CBD81AC/?imw=1920&ima=fit
cozygrove-1 https://images.steamusercontent.com/ugc/1707410313404393306/7333A6927776BE1CBD090F4FE383E011029697C5/?imw=1920&ima=fit
sandrock-2 https://images.steamusercontent.com/ugc/14443169384390567690/F7FA07C74816242D10AC7EFD8DECC5733A0A9B12/?imw=1920&ima=fit
wylde-1 https://images.steamusercontent.com/ugc/2467500224821512643/5FE0A46ED068FDEC402A844DE68AC3C8C31F2774/?imw=1920&ima=fit
U
```
RPGFan (406), the Bulbapedia archive, MobyGames and Reddit refused; Pokemon pictures came from Serebii, Animal Crossing from Nookipedia (Nintendo press shots).
