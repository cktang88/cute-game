# House

**Done**: four houses on one floor plan (Bramble House, The Fernery, Stillwater, Hollow Oak), picked on first entry and changeable from Rooms; 4 starting rooms, 7 to build, a walkable garden terrace in the three new houses; double-height living rooms with big windows on a planted garden; baked room light plus real sun; about 187 furnishings in six collections; decorating mode (B) with catalogue, storage, recolouring, finishes per room and undo; usable things; photo mode (P) with frames. Checked in the real game: in by the front door, choose, build, sleep, move house, save, reload, back out; place a piece by mouse in decorating mode; the jeweller's bench opens.

The four houses came from the owner, typed directly into the house session: "can we get several houses that the user can select by default, mostly same layout but doube height windows and ceilines would be nice occasionally in living room generally really exploring blending w nature and focusing on nature andhighligint gnature".

**Judge** (fresh reviewer each round)
- Fernery, Stillwater, Hollow Oak: 5.5, 5.5, 6, 6, 6.5, and 6.3 in the last round (each round had a different judge and different frames, so small moves mean little). Six rounds, not passed, no frame kept. Last round: light 6.5, materials 5.5, modelling 6, density 6, colour 7, nature 6.5, style 6.5. Best: Hollow Oak living room by day 7.5, Stillwater living room at night 7, Fernery kitchen in play 7. Weakest: Fernery bedroom 5, close-up of plaster and lampshade 4.5. Hollow Oak kitchen 6.5 (was about 5.5). Automatic fails were named in the bedroom, the close-up and the plates.
- Bramble House: first round 5.5 to 6.5 by room; second round, after the regrouping, **5.8** overall. Not passed, no frame kept. Light 6, materials 5, modelling 6, density 6, colour 6, nature 5.5, style 6. Frames: living room at golden hour 7 (closest to a keeper), living by day 6.5, kitchen 6.5, bedroom by day 6 and at night 5, hall 5 and 6, kitchen in play 5.5, close-up of the bed 4.5. Automatic fails named: angular cushions and coat, flat pans, stairs and mirror, wallpaper repeats, grey hall and ceilings. The two rounds had different judges and frames, so they do not show better or worse.

- Bramble House, third round: **6.0** overall. Not passed, no frame kept. Light 6, materials 6 (was 5), modelling 6, density 5.5, colour 6.5, nature 5.5, style 6.5. Frames: living room at golden hour 7 (closest to a keeper), living by day 6.5, kitchen at golden hour 6.5, bedroom by day 6.5 and at night 5.5, bed close-up 6 (was 4.5), random hall view 6, kitchen in play 5.5, hall 5. Automatic fails named: slab headboard, simple pans, the pouffe, blank wardrobe, mirrors reading as flat green, knit and papers still seen to repeat, hall and kitchen by day at one brightness.

**Bramble House, this round**: a 4.4 m garden window over the living room seat with roses round it, and a new arched window with a seat at the end of the hall (a doorway if the gallery is built). Mirrors show their room (medium and high quality; without the hero, retaken as the clock moves). Knitted throw, creases in cloth, rounder pillows, painted plates, brighter copper, larger hand-varied willow and rosebud papers, warmer ceilings, lamps faintly on by day, softer chequer. Fernery bedroom has the large bed. After the judging, not judged: more blue fill at night, and slightly less sun at golden hour (the wall by the living room lamps is still too bright).

**Cost** at high, all passes, nine judged views: 0.65M to 1.42M triangles, six under 1.2M. Highest: a view from the hall through to the kitchen (1.42M).

**Next**, from the last judge
1. Daylight with a clear subject in hall and kitchen: brighter window pools, darker coloured corners, stronger contact shadows.
2. Signs of life in clusters: hall floor and left wall, living room panelling, kitchen worktop.
3. Edge wear on wardrobe, chequer and ceilings; a carved headboard; a throw that drapes.
4. Mirrors opposite a plain wall still look empty.

**Needs from others**
- pipeline (src/world): dashed dark lines along wall panelling indoors come from the ambient occlusion pass counting mouldings 1 to 2 cm deep. Ignoring occluders nearer than about 3 cm in house mode should clear them.
- world: thin bright and dark edges still crawl a little because the main target has no multisampling. Worth a try on high if it fits the budget.
- explore: the outside of the house in the valley is still Bramble House whichever one is chosen. `home.style` in the `house` save slice says which.
- critters: the hero turns salmon pink under warm light and the longer fur reads as spikes, says the last judge. Part of the pink is house light.
