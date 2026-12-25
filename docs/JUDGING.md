# References and judging

The owner's instruction: *always find great references for every single part of the game, for the implementer and the judge; have an adversarial judge compare them with the three.js output; no empty, first-year-computer-graphics, low-poly AI slop.* This applies to every stream and every part, including UI, item icons, sound and writing.

**Style anchor:** CRITTERZ, Kena, Tiny Glade (see Art direction in DESIGN.md). Realistic references are for craft: structure, light, materials. The judge scores a separate category, *style fit*: does it look like a frame from a gorgeous animated film about small animals, neither photoreal nor toy-like?
CRITTERZ images to fetch with `--url`: https://images.ctfassets.net/kftzwdyauwt9/2PAogoMOeUC7GAnaJyEsw1/08252b15d581c71584bad54b297a8415/dc01c7adf851cb3bb3b5d776cc827073.jpg and https://static.tweaktown.com/news/1/1/115406_2_openai-builds-original-game-from-scratch-in-unreal-engine-and-you-can-play-it-now_full.jpg

## 1. Before building a part
Collect 4 to 8 excellent references for **that specific part** (not one mood board for everything) and look at them. Write down 5 to 10 concrete observations you will build to: silhouette, density, value range, hue shifts, material response, edge detail, scale cues, what fills the empty space. List the sources (names and links) in `docs/refs/<stream>.md`.
- `node tools/refs.mjs "Tiny Glade" "Kena Bridge of Spirits"` pulls Steam screenshots and a contact sheet.
- `node tools/refs.mjs --url name https://...` saves any image found by web search: concept art, photography, interiors, real animals, film stills, ArtStation breakdowns.
- Images stay in `.refs/`, which git ignores. Never commit, ship or trace them. Learn from them; do not copy characters or designs.

| Part | Start from |
|---|---|
| Light, vistas, landscape | Tiny Glade, Kena, The Witcher 3, Ghost of Tsushima, Horizon Forbidden West, Ghibli backgrounds, landscape photography |
| Trees, forest floor, flowers | Kena, Ori, Tiny Glade, Planet Zoo, forest photography, ProcThreeTree, living-trees |
| Water | Sea of Thieves, Palworld, Kena, photographs of alpine lakes and tufa pools |
| Critters | Kena's Rot, Palworld, Stray, Planet Zoo fur, Ghibli animals, wildlife photography, Pixar and DreamWorks fur |
| Buildings and landmarks | Tiny Glade, Hogwarts Legacy, The Witcher 3 (Toussaint), Fable, Cotswold and Alsace villages |
| Interiors | House Flipper 2, Hogwarts Legacy common rooms, Tiny Glade, real interior design photography |
| Items, gems, food | Jewellery and food photography, Dave the Diver, Ghibli food, Planet Zoo props |
| UI | Tiny Glade, Spiritfarer, Hades, Persona 5, Animal Crossing NH, printed natural history books |

## 2. While building
Match camera and time of day to a reference, then flip between them. Fix the largest difference first. Nearly always it is, in this order: light and value structure, density and scale variation, silhouette, material detail, colour.

## 3. The judge
Start a **fresh** subagent each round. It gets the reference images, your screenshots, and side-by-side sheets from `node tools/refs.mjs --compare out refA.jpg,refB.jpg oursA.jpg,oursB.jpg`. It does not get your explanations. Show it at least: the best view, an ordinary gameplay view, a close-up, a random spot you did not choose (`rng` position), and another time of day. Brief:

> You are a hostile senior art director at the studio that made the references. Put our frames beside theirs. For each pair say which looks more expensive and why, naming exact places in the image. Assume the work is AI slop until the pixels prove otherwise. Score 1-10 (10 = could sit in the reference set unnoticed; 7 = good indie release; 5 = student project). Then list the five changes that would close the most distance, most important first.

**Automatic fail, whatever the score:**
- Bare ground, blank lawn, empty horizon, or any gameplay view with nothing interesting in one of foreground, midground, background
- Visible primitives: spheres, cones, boxes, capsules, untouched cylinders; faceted low-poly shading
- Flat single-colour or plastic materials; missing contact shadows; objects floating or not settled into the ground
- Obvious tiling, repetition, uniform scatter or grid placement; popping LODs, z-fighting, shimmering
- Grey or black shadows, washed-out haze, everything at one brightness
- Looks like a children's mascot game (New Super Lucky's Tale)

**Pass:** 8 or more in every category, no automatic fails, and the judge names at least one frame it would keep in the reference set. Otherwise fix the top five and go again with a new judge. The earlier three-round limit is lifted: after five rounds without passing, record the best score honestly, with the side-by-side sheet's findings, in your status file and tell the director.

Never tell the judge what score you need, and never soften its report.
