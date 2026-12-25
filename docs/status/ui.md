# UI and audio
**In:** title, HUD, bag, field notes (herbarium, minerals, places, neighbours, keepsakes, intentions), dialogue with printed portraits, discovery labels, toasts, pause, settings, hints, loading; keyboard, mouse, gamepad and touch; all sound synthesised (every `Sfx`, voices by seed, ambience by place and hour, generative music).
**Idea:** matchbox labels. Flat inks on sage paper, cut edges, lino pictures, panels that slide out of a sleeve, a flame as the marker.

## For other streams
- Tokens and shared classes are listed at the top of `src/ui/theme.css`. Use px and %, never vw/vh: `#ui` is zoomed as a whole for screen size and text size.
- Prefix your own class names. A plain `.note` or `.card` will meet somebody else's.
- From `src/ui/index.ts`: `registerItemAction` (bag buttons), `registerPerson` (neighbours page and portraits), `uiIcon`, `labelArt`, `portrait`.
- In dialogue, `*word*` is emphasis. It is not parsed anywhere else.
- `src/core/settings.ts`: `settings`, `onSettings`. Respect `settings.reducedMotion`.
- `addMenu` only shows the key; bind it yourself. `audio.fire = true` while a fire is near.
- Item icons are lit, cropped and given an ink contour in `src/core/items.ts`.
- `node tools/uitest.mjs` plays the interface with real keys. `node tools/audio.mjs [sfx|voice|tuning|ambience|music]` renders sound offline and flags clipping, harshness, DC and tuning.

## Needs
- Shop: the notice board prints `*remark*` with its asterisks; use plain words there or an `<em>`.
- Critters: the badger's scarf has an end that floats free of the knot, and the ears are ragged at the silhouette. Both show in portraits.
- Gather: moonstone needs facets or a matrix, it caused the automatic fail; lavender and bluebell read as clumps at icon size; the crossed flowers differ from their parents only by colour.

## Judge
Six rounds, fresh judge each time; rounds 4 to 6 beside Spiritfarer, Strange Horticulture, Metaphor, Persona 5, Hades II and Tiny Glade. **Not a pass.**

| | light | density | silhouette | material | colour | style |
|---|---|---|---|---|---|---|
| Round 4 | 7 | 6.5 | 7 | 6.5 | 8 | 7 |
| Round 5 (best) | 7.5 | 7 | 7 | 7 | 8.5 | 7.5 |
| Round 6 (latest) | 7 | 6 | 6 | 6 | 7.5 | 7 |

Round 6 came after the plates, die-cut labels, moods and bag change, and scored lower than round 5. It called one automatic fail: the moonstone reads as two smooth ellipsoids (bag, minerals). It would keep the Places page. Rounds 1 to 3 used other categories; round 1 averaged about 7.

**Fixed after round 6, not judged again:** ragged die-cut edges, unreadable small print on the shrunken label, a cropped portrait, heavy gouge marks.

**Still open, worst first:** flat print headers, shaded 3D item renders and pen shelves are three styles on one page; moods show in pose more than in the face (no mouth moves); page bodies are plain below the header (intentions, settings); HUD buttons and minimap are ordinary.
**Not checked:** a real gamepad, a real phone, and anybody listening to the sound (levels, spectra and tuning are measured only; not compared with reference recordings).
