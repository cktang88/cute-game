# References: what makes a character cute, in numbers
Measured 25 December 2026 for `src/critters`. Learn proportions and principles; copy nobody's design. Where this disagrees with [critters.md](critters.md), this wins.
**M** = measured from an image or clip. **E** = my estimate. **S** = from a source. Our own numbers come from `.shots/round6-hero.jpg`, `judge6-hero2.jpg`, `judge6-talk.jpg` and the code.

## 1. The answer
Our animals already have the right head-to-body ratio. The **eyes** and the **movement** are what fail.
1. **Our eyes are pale.** Only 30 to 47% of the red panda's eye is dark. Nine of the eleven loved ones I could measure sit at 81 to 92% (Perrito 60, Marshal 55, who show coloured iris or white). Ours is a light brown ring round a small pupil, which reads as a startled stare.
2. **Our eyes are small and too low.** Each is 11% of the visible head width (loved median 22%). The centre sits 26% of the way up the face (loved range 35 to 57%, two outliers), so there is a huge blank forehead and a crowded chin.
3. **The highlight is grey, not white.** None of our eye pixels pass 80% brightness (left eye 0.5%). Maple, Poppy, Eevee, Rowlet, Puss and Kitty: 4 to 10%. The photographed puppets and CRITTERZ have only a pinpoint.
4. **The walk is a blur.** At walking speed we take 6.9 steps a second. A one-year-old takes about 3. Nobody can see a bounce at 6.9.
5. **They run on all fours.** The face points at the ground and the character stops being a little person. Nintendo gives every villager the player's own upright movement so that people feel for them.
6. **Standing still, they are nearly statues.** One breath every 3.7 s, chest 1%. 3D Pokemon idle loops last 1 to 2 s and visibly move the whole body.
7. **The coat is thatch.** Stiff pointed clumps, and cheek tufts that add about 12% to head width and make the eyes look smaller. The loved furry ones are plush.

Proof inside our own game: Isolde the deer has darker eyes, 21% of her head, on short fur, and she is visibly cuter than the hero. Look at `.shots/judge6-talk.jpg`.

## 2. Measurements
Method: each picture scaled to 600 px with a 50 px grid and read by eye. Error about 2 points on widths, 4 on vertical position; three-quarter views are worse. Head width is the visible silhouette with fur, without ears. Eye width includes white if it shows. Height runs from crown to feet, no ears. Eye level: 0 = chin, 1 = crown. **Dark** = share of eye pixels under 35% brightness (computed). **White** = share over 80%. "-" = cannot be read from that picture.

| Character | Head / height | Body / head width | Eye W | Eye H | Gap between eyes | Eye level | Dark | White | Nose W | Eye to nose | Nose to mouth |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CRITTERZ hero (3/4) | .42 | 1.0 E | .16 | .16 | .14 | .35 | .88 | 0 | .09 | .10 | .09 |
| Maple, AC | .55 | .53 | .15 | .21 | .33 | .52 | .86 | .06 | .19 | .20 | .12 |
| Poppy, AC | .58 | .43 | .12 | .21 | .32 | .41 | .81 | .10 | .15 | .12 | .10 |
| Marshal, AC (has whites) | .58 | .38 | .25 | .23 | .20 | .44 | .55 | .31 | none | - | .24 eye to mouth |
| Stitches, AC | .55 | .55 | .10 (an X) | .13 | .43 | .46 | - | - | .10 | .13 | .08 |
| Eevee (3/4) | .53 | 1.1 with ruff | .21 | .36 | .37 | .38 | .87 | .04 | .05 | .13 | .09 |
| Sprigatito | .50 E | .5 E | .24 | .33 | .21 | .55 | - | - | .08 | .06 | .11 |
| Rowlet | one mass | 1.0 | .15 | .22 | .28 | - | .92 | .07 | .20 beak | .08 | - |
| Rot, Kena (3/4) | one mass | 1.0 | .36 | .31 | .20 | - | .75 E | .02 E | .12 | .25 E | none |
| Gidget, film (3/4) | one mass | 1.0 | .27, iris .11 | .26 | .05 | - | - | - | .09 | .12 | .08 |
| Perrito, film | .49 | .74 | .26 | .22 | .22 | .39 | .60 | .004 | .18 | .18 | .08 |
| Puss's kitten eyes, film | .5 E | - | .24 | .26 | .19 | .46 | .81 | .07 | .10 | .22 | .08 |
| Kitty beside him | .5 E | - | .30 | .31 | .17 | .41 | .83 | .09 | .10 | .24 | .08 |
| Gizmo, film puppet | .45 E | - | .20 | .17 | .18 | .57 | .92 | .003 | .10 | .10 E | .12 |
| Grogu, film puppet | .25 | 1.9 robe | .22 | .18 | .24 | .37 | .88 | 0 | .10 | .11 | .10 |
| Chocobo chick, FFVII R | .50 | .92 | .13 | .10 | .13 | .13 (tall crest) | - | - | .14 beak | .10 | - |
| Judy Hopps, print art | - | - | .33 | .28 | .19 | .66 | - | - | .18 | .15 | .08 |
| **Ours: red panda** | **.53** | **.47** | **.11** | **.12** | **.24** | **.26** | **.30 to .47** | **0 to .005** | .09 | .05 | .08 |
| **OUR TARGET** | **.50 to .56** | **.60 to .70** | **.17 to .20** | **.19 to .24** | **.19 to .25** | **.38 to .44** | **≥ .78** | **.04 to .08** | **.07 to .10** | **.10 to .13** | **.07 to .09** |

Other shapes (E unless marked):
| | Loved range | Ours now | Target |
|---|---|---|---|
| Muzzle depth past the face / head width | 0 to .10; Perrito about .15 | panda .06, badger .20, deer .25, mouse .25, fox .28 (from code) | .05 to .10; fox, deer, badger, mouse ≤ .15 |
| Main highlight, width / eye width | Puss .40 M, Kitty .36 M, Maple .35 M, Pikachu .33 M, Eevee .28 M, Perrito .12 M | .18, grey | .28 to .34, near white, high, **same side in both eyes** |
| Round ears, width / head width | AC .31 to .32 M | .20 M | .26 to .30, inner ear pale and warm |
| Leg showing below the body / height | AC .12 M, Gidget .08 M | about .12 | .08 to .12 |
| Hands and feet | stubs or mittens; toes hinted; pads seen in passing | mittens, thumbless | keep; pads one tone lighter than now |
| Fur length on the face / head width | Gidget, Mei's panda 2 to 3%, CRITTERZ 6 to 8% at the outline only | crown 4%, cheek tufts 10 to 12% | eyes and muzzle ≤ 1%, crown 3 to 4%, cheeks ≤ 5% |
| Main colours, not counting eyes and clothes | 2 to 3; Stitches is the exception | 3, but nearly black body under a bright head | 2 to 3, body no more than 35% darker than the head |

### What the studies add
- Baby-like faces (wide face, high forehead, big eyes, small nose and mouth) rate cuter: [Glocker 2009](https://pmc.ncbi.nlm.nih.gov/articles/PMC3260535). They kept changes within 2 standard deviations. Our forehead is far outside that.
- Eye size matters, with limits. Small eyes lost clearly; eyes enlarged by up to 15% were **not** reliably cuter than normal ones. **Expression mattered about twice as much as eye size** (effect .92 against .48 on adult faces, .85 against .43 on infants): [Yao 2022](https://www.frontiersin.org/articles/10.3389/fpsyg.2021.674456/full). So fix our undersized eyes, stop at .20, and spend the rest on a warm resting face.
- Bigger head for the body is cuter, most of all in outline: [Hwang 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10813407/). Ours is already there. Do not enlarge it again.
- A tilted head is rated cuter in puppies and adult dogs (student posters, small: [2017](https://encompass.eku.edu/swps/2017/undergraduate/27), [2018](https://encompass.eku.edu/swps/2018/graduate/5)).
- I found **no** study that isolates dark irises or highlights. Those targets rest on the measurements above.

## 3. The old rules, tested
| Rule in critters.md | Verdict | Why |
|---|---|---|
| One eye is 10 to 18% of head width | **Replace: 17 to 20% wide, 19 to 24% tall, measured on screen** | It came from photographs of wild animals. 11 of 17 loved characters are above 18%. Ours lands at 11% once fur is counted |
| Past that, and set wide, it stares | **Half true** | Staring comes from a small pupil in a pale ring, or visible white all round (Mei's panda uses exactly that for panic). Dark eyes at .20 to .30 do not stare |
| Coloured fur to a thin lash line, no dark ring | **Keep** | True of CRITTERZ, Eevee and Poppy. Ours still has a brown halo outside the eye |
| Eyes and nose one tight triangle, low on the face | **Replace: eye level .38 to .44, eye to nose .10 to .13** | Ours went to .26 and .05, lower and tighter than every character except the crested chick |
| Eyes sit in the fur | **Keep** | CRITTERZ and Rot. Hair may cover at most 5% of the eye edge |
| Wide pupils are friendly | **Keep, and enforce it** | `MOODS.neutral` has pupil .49. Go to about .74 |
| Eyes are wet: dark rim, **lit iris**, large and small catch light | **Replace "lit iris"** | Colour belongs in the lowest quarter of the eye only, as a glow. Highlight must be white |
| Upper lids nearly open | **Keep; personas.ts breaks it** | Deer, cat and frog rest at .42, fox at .28 with a flat lid. Marshal and Raymond get away with lids because the rest is a ball. Cap .22 |
| Muzzle is a shape, two puffs and a chin | **Keep, much shallower** | See depth above |
| No neck, short pear body | **Keep** | AC redrew bellies as eggs and backs as a soft S |
| Fur long, fine, clumped; outline never clean | **Replace: dense plush, soft halo** | Gidget, Mei's panda and Rot have an even, soft edge. No thatch, no spikes. Shagginess only on tail, nape and chest |
| Head, ears, tail and scarf arrive late | **Keep** | Section 4 gives the delays |
| One true trait of each animal | **Keep** | AC limits the outline to the species and leaves the rest to the surface |
| Wildlife photographs as reference | **Replace for faces** | Use them for markings and tails. For faces use the pictures in section 8 |

## 4. Movement
Sources:
- **Nintendo on New Horizons** ([Famitsu, CEDEC 2020, Japanese](https://www.famitsu.com/news/202009/05205296.html)): all 35 species share one skeleton and almost the same animation, **moving like the player, not like their species**. They added eyes that follow you as you pass ("being noticed makes people happy") and a "nothing in particular" mouth. Toes and paw pads were added to be glimpsed in walking and sitting. When a villager notices something, a beat of **hesitation** goes between the old action and the new, or it feels like a machine. Extra highlights were rejected when they changed who somebody was.
- **Astro Bot**: early bots were made to [waddle like toddlers](https://blog.playstation.com/?p=395223).
- **Rot, Kena**: rigged to stay [one connected mass](https://80.lv/articles/ember-lab-on-art-animation-behind-kena-bridge-of-spirits/); the charm is in touching: hopping from knee to hand to shoulder.
- **Toddlers**: about [180 steps a minute](https://elentra.healthsci.queensu.ca/community/limpingchild:normal_gait/glossary), feet wide apart, hands held high, trunk swaying; all three fade with age ([2023 study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9941512/)).
- **Blinking**: babies about 2 to 5 a minute, adults 10 to 15 or more ([review](https://www.livescience.com/62988-why-babies-rarely-blink.html)). Ours: about 18. A [slow blink](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7536207/) makes cats approach strangers.
- **Robot vacuum cleaners** with plain bodies were read as cute [from motion alone](https://par.nsf.gov/servlets/purl/10344602) (24 patterns, among them bounce, spiral, spin). The review I read gives no speeds.
- **Clips timed by me (M)**: Isabelle in Smash: fold .17 s, stretch by .33 s, hold about 1 s, fold back; happy clap about .7 s with closed arched eyes; laugh, deep crouch at 1.5 s (about 20% shorter), burst open .25 s later, settle by 2.25 s. Kirby's idle squash: about 20% of his height. Pokemon idle loops: Eevee 1.0 s, Rowlet 1.2, Pikachu 1.3, Sprigatito 1.5, Teddiursa 2.0; body height moves 2 to 4% (clips are 60 px tall, so roughly).

I found no frame data for AC's walk, Ori, Palicoes or Pikmin. Angles below marked E are starting points to tune by eye.

### Fifteen things to animate, most valuable first
Heights are shares of body height. Times in seconds.
| # | What | Numbers | Where |
|---|---|---|---|
| 1 | **Bouncy upright trot** at the 4.4 m/s walk | 3.6 to 4.2 steps/s (now 6.9), so one full stride of 2.1 to 2.4 m at 4.4 m/s; both feet off the ground 30 to 40% of the time; bounce .08 to .10; squash -.06 on landing, +.05 at the top (E) | rig.ts `stride`, `w1` |
| 2 | **Upright run**, no all fours | lean 14 to 18° (now 61°), 4.5 to 5.2 steps/s, bounce .10 to .13, arms back or out at 35°, ears flat, happy open mouth; face visible from the side (E). Keep the four-legged gallop, if at all, for the fox as a treat | rig.ts `r1` |
| 3 | **Slow waddle** below 2 m/s | 2.8 to 3.4 steps/s; roll 8 to 10° each way (now 6°), falling to 5° at full walk; feet 15% wider; hips lead, head arrives .07 to .09 later and counter-rolls 40% (S for the idea, E for angles) | rig.ts `roll`, feet, head |
| 4 | **Living idle** | breath 1.8 to 2.2 s (now 3.7), body 2% taller and 2% thinner on the in-breath, head .10 behind, ears .15 behind | rig.ts `breath`, `puff` |
| 5 | **Noticing you** within 4 m | eyes first at 0, head from .12 to .40, ears up at .15, brows up .25, then a smile at .6 and a .02 bob. Hold 1.5 to 3. Then look away and back once. Repeat after 20 or more, not constantly | rig.ts `lookAt`, callers in shop/folk.ts |
| 6 | **Head tilt** when listening, or when you stop near | 12 to 16° in .30, overshoot 2°, hold 1.2 to 2.0; the ear on the low side drops 10° more. Now 11°, and rarely | rig.ts `tiltR` |
| 7 | **Happy eyes** | eyes close to upward arches in .12, hold .7 to 1.2, cheeks up, .04 bounce at 3 per second. Use on greeting, gift, eating, praise. Not on every line | rig.ts `MOODS.happy`, face.ts lids |
| 8 | **Picking up**, then **admiring it** | crouch .12, grab .28, hold it up to the face by .55 with a tilt of 10°, hold .35, tuck away .25. Total 1.3 for anything new; the short clip for bulk gathering | acts.ts `pick`, `pluck` |
| 9 | **Joy hop** | squash -.18 for .12, up .22 in .18, stretch +.12, land -.14, second small hop .08, settle by 1.0; hands at cheek height, not over the head | acts.ts `cheer` |
| 10 | **Hesitation** between two actions | .35 to .7: stop, look at the new thing, half a tilt, then go | shop/folk.ts |
| 11 | **Sitting down** | look back .2, bottom lands with -.12 squash at .5, feet bounce up 20° and swing out of step at .7 per second, soles and pads showing | rig.ts `sitK` |
| 12 | **Sleeping** | breath 3.6 to 4.2 s, body ±4%, head sinks for 2 then jerks up 6° and sinks again; ear twitch every 8 to 14 | rig.ts `sl` |
| 13 | **Eating** | both hands to mouth, cheeks +12% wide, 4 to 5 bites a second for 1.0, stop, swallow, happy eyes .8 | acts.ts `eat` |
| 14 | **Sneeze, yawn, stretch, face rub** | one each 25 to 50 s. Sneeze: three small inhales .9, head back 15°, burst .08 with -.14 squash, ears flap, puzzled blink. Stretch: fold .17, up .33, hold 1.0, fold back | acts.ts, new |
| 15 | **Dance and sing** | on the beat at 96 to 112 bpm: bob .06, roll 9° on alternate beats, ears half a beat behind, eyes shut half of the time | acts.ts, new; shop/evening.ts |

Everywhere: **anticipate** .08 to .14 before any big move. **Delays** after the head: ears .06 to .10, ear tips .12 to .16, scarf .10, tail tip .25. **Blinks** every 5 to 9 s (now 1.8 to 6), .17 long, sometimes double; one slow blink of .6 when somebody trusted looks at you. **Ear flick**: one ear, 25°, .12 out and .20 back. Never two villagers in step.
**The player from behind** is the view people see most: the bounce, ears and tail must carry it. Ear lag and a small bottom sway (±4 cm) matter more there than any facial work. After 4 s standing still, the hero turns the head 35 to 50° back toward the camera, blinks, smiles for 1.5 s; at most every 20 s.

## 5. Voice
- [Mandai 2025](https://arxiv.org/html/2507.06235v1), 512 listeners: raising pitch and throat resonance finds a sweet spot for *some* voices, then hits a ceiling. Higher is not always cuter. Higher voices do sound younger.
- Children aged 3 to 6 speak near 265 Hz (from a search summary; I could not confirm it on the page), and immature voices are [liked more and heard as needing help](https://link.springer.com/article/10.1007/s12110-021-09418-4).
- Ours: `babble` picks 165 to 483 Hz at random by seed, so a mouse can growl. Tie it to size (E): mouse, frog, hedgehog 380 to 460; squirrel, rabbit, cat, owl, red panda 300 to 370; fox, otter 260 to 310; deer, badger 220 to 260. Roughness at most .25.
- Add five short non-word sounds, .12 to .35 s: "mm?" rising 4 semitones with the head tilt, "oh!" on noticing, "hup" on hopping, a chewing hum, a sleepy sigh. File: `src/ui/audio/sfx.ts`.

## 6. Clothes
No study found; this is from looking (E). AC villagers wear **one** clear garment that hides the join between head and body, and nothing covers the face. Gidget wears one bow, .25 of her head width.
- Our mustard scarf touches the lower lip, spreads as wide as the cheeks, and hides chin and chest. Lower it so 3 to 4 cm of chin shows, make it a third less wide, one soft knot.
- At most two pieces at first sight. Fewer, bigger details: buttons, knots, bells about 1.4 times real size. Knit ridges 3 to 4 times wider than now.
- Hats sit behind the ears and tip 8 to 12°. Never level, never over the eyes.
- Glasses must be larger than the eyes, with no grey over the eye. If they dull the highlight, slide them down the nose.

## 7. Ten changes, in order
Code size to screen size: on the red panda a radius of .049 shows as .11 of head width, so share ≈ 2.2 × `r` (about 2.45 × once the cheeks are trimmed). Always check on a screenshot.
1. **Dark, wet eyes.** Dark share ≥ .78. `face.ts`: take the iris down to about a quarter of its brightness except a crescent in the lowest 25% (cut `low` from 2.1 to about .8, `glow` ≤ 1.1). `rig.ts`: neutral pupil .49 to .74, other moods .66 to .80, iris brightness floor .13 to .05. Drop vertical pupils, or keep them for the cat alone at .2.
2. **White highlight.** `face.ts`: main one radius .165-.2 to .28-.31, at (-.25, .34), brighter than .85 in daylight and .6 at night whatever the light; second one .10 to .12 across, low on the other side; remove the third. Both eyes keep it on the same side.
3. **Bigger eyes, taller than wide.** `species.ts` `EYE.r`, starting points: panda .074, badger, cat, mouse .070, fox, rabbit, squirrel .068, hedgehog .066, otter, deer .064, owl, frog .080; `asp` 1.12 to 1.18. `personas.ts`: `eye` within .97 to 1.06. Stop at .20 of head width.
4. **Raise them.** `species.ts` `EYE.el` from about -.12 to between +.02 and +.06 (about 4 cm). Nose and mouth stay. Move the brow marks (panda at .22, fox at .21) and tear mark up by the same angle. `az` stays unless the gap leaves .19 to .25. The owl is close already; the frog keeps eyes on top.
5. **Plush coat, small cheeks.** `species.ts` `groom` cheek 1.7 to 1.15, fox 2 to 1.3. `locks.ts`: no pointed locks on the front half of the head; elsewhere round tips, half the clump size, 30% length variation. Head outline without ears should be a soft wide oval, 1.15 to 1.3 wide to 1 high.
6. **Warm resting face.** Lower lid .10 to .16, mouth corners up, brows slightly raised, blush at 20 to 30% strength, .15 of head width, just below and outside each eye. Upper lid ≤ .08 for eight of eleven villagers; cap .22 for the cat, fox and frog. Isolde: long lashes instead of a .42 lid. `personas.ts`, `rig.ts`, `fur.ts`.
7. **Trot and run on two legs.** Animations 1 to 3. `rig.ts`.
8. **Shorter muzzles.** `species.ts` `muz`: panda is fine; fox `z` .26 to .215 and depth .128 to .085; deer .25 to .215 and .105 to .075; mouse .245 to .21 and .10 to .07; badger .258 to .225 and .112 to .08; hedgehog .235 to .215 and .095 to .075.
9. **Egg body, one mass, lighter.** `species.ts` `hip` ×1.15, chest at .72 of hip width, tummy forward 2 to 3 cm, soft S in the back, legs ≤ .12 of height. Lighten the panda's body `#6b4638` to about `#8a5a42`, with a slightly paler tummy.
10. **Alive when still.** Animations 4 to 7, then 8 to 11. `rig.ts`, `acts.ts`, `shop/folk.ts`.

Do 1 to 5 together before judging: large pale eyes are worse than small ones, and dark eyes left at .26 still look sad.

## Uncanny traps
| Trap | Check |
|---|---|
| Staring | Any light ring right round the pupil at 3 m? Any white all round it? Fail |
| Dead black holes | Highlight visible in both eyes at 5 m, in shade, at 23:00. If not, raise its floor |
| Skull sockets | Blur the face by 8 px. You should see two dark ovals and a nose, no patches larger than 1.25 times the eye |
| Bug eyes | Side view: eye bulges ≤ 12% of its width. Front: each ≤ .20 of head width |
| Cross-eyed or wall-eyed | Look at the lens from 2 m: highlights at the same clock position |
| Glazed doll | A 10 s clip needs one gaze change, one blink and one ear or head movement |
| Sinister smile | Cover the mouth: eyes still warm? Cover the eyes: mouth still gentle? No tooth line at rest |
| Jelly | Feet stay planted while the body squashes; squash ≤ .20; volume kept |
| Sliding feet | Film one step from the side; a planted foot moves ≤ 4 cm. Shorten contact, do not add steps |
| Everybody the same | All 12 as black shapes: 11 or more named correctly by somebody new |
| Baby talk | Adult jokes, clothes and jobs stay. Nothing sucks a thumb, no hearts over heads, no New Super Lucky's Tale plastic or grins |
| Hot-glue fur | Close-up at 1 m: hair never crosses the pupil; no straw spikes over 5% of head width |

## 8. Pictures, and how to fetch them
From the repo root. They land in `.refs/cute-<name>.jpg`. Never commit them.
```sh
r(){ node tools/refs.mjs --url "cute-$1" "$2"; }; W=https://static.wikia.nocookie.net; N=https://dodo.ac/np/images; L=/revision/latest
r marshal $N/d/de/Marshal_NH_Model.png; r stitches $N/5/5d/Stitches_NH_Model.png; r maple $N/0/0f/Maple_NH_Model.png; r poppy $N/b/b6/Poppy_NH_Model.png; r molly $N/5/52/Molly_NH_1.png
r gidget $W/despicableme/images/7/7d/Gidget.png$L; r perrito $W/dreamworks/images/b/b5/Perrito_render.png$L; r rot $W/kena-bridge-of-spirits/images/4/47/Rot_CloseUp.jpg$L
r puss-eyes "$W/shrek/images/0/01/Cute_Faces_Staring_Contest_Scene_-_PUSS_IN_BOOTS_2-_The_Last_Wish_%282022%29$L"
r mei-panda "$W/disney/images/b/b6/Turning_Red_%E2%80%93_Mei_Lee_as_panda_%285%29.png$L"; r gizmo $W/gremlins/images/8/81/Gizmo-gremlins-so-cute.jpg$L; r grogu $W/starwars/images/f/f9/Grogu-SWI216.png$L
r judyhopps $W/zootopia/images/2/23/Judy_Hopps_Render_Printed.png$L; r chocobochick $W/finalfantasy/images/a/a0/Chocobo_Chick_summon_from_FFVII_Remake.png$L
for p in 25:pikachu 133:eevee 906:sprigatito 722:rowlet; do r ${p#*:} https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${p%%:*}.png; done
```
CRITTERZ: the two addresses in [JUDGING.md](../JUDGING.md). Moving clips (open in a browser): `https://ssb.wiki.gallery/images/` + `b/b4/SSBUIsabelleIdle1.gif`, `4/4a/SSBUIsabelleTaunt2.gif`, `5/58/SSBUIsabelleTaunt3.gif`, `e/ea/SSBUKirbyIdle1.gif`; and `https://play.pokemonshowdown.com/sprites/ani/eevee.gif` (also pikachu, rowlet, teddiursa, sprigatito).
Best six: puss-eyes, maple, eevee, gidget, rot, and `critterz-lake.jpg`. Avoid as models: Palworld's Cattiva and Chillet (half lids, pale rings), Raymond, Finnick: funny first, cute second.

## 9. Judging sheet
**Side by side.** Same crop for all: head and shoulders at 600 px, front and three-quarter; then full body at 400 px; then 100 px, the size in play. Row 1: critterz-lake, gidget, puss-eyes, maple, eevee. Row 2: ours, old and new unlabelled in random order. Same daylight; repeat at 23:00. Plus three clips of 8 s: standing with the player near, walking past, running, front and behind. A fresh judge says for each pair which they would rather hug, and why, before reading any number. Then measure ours again with the table in section 2.
Yes or no, for each species:
1. At 100 px, do the eyes read at once as two dark shining shapes?
2. Is the first word that comes to you warm (sweet, shy, cosy) and not startled, tired, sly or fierce?
3. Would you put it on the same shelf as row 1 without it looking like the odd one out?
4. Does the coat look soft enough to press your face into?
5. Is there one clear shape, a big soft head on a small round body, with nothing spiky or fussy breaking it?
6. Is the resting mouth gentle, with a chin you can see?
7. Sound off, walking: can you see and count each bounce?
8. Within 4 m, does it make you feel noticed inside 1 second?
9. In 8 s of doing nothing, did it do something you would show a friend?
10. Would an adult be happy to be seen playing it?

Pass: at least 9 yes for the player, rabbit, mouse and hedgehog, at least 8 for the rest, no uncanny trap, and "new" preferred to "old" in every pair.
