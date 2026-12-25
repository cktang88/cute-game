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
- Gather: lavender and bluebell read as clumps at icon size; the crossed flowers differ from their parents only by colour.

## Judge
Five rounds, fresh judge each time; rounds 4 and 5 beside Spiritfarer, Strange Horticulture, Metaphor, Persona 5, Hades II and Tiny Glade. **Not a pass.**

| | light | density | silhouette | material | colour | style |
|---|---|---|---|---|---|---|
| Round 4 | 7 | 6.5 | 7 | 6.5 | 8 | 7 |
| Round 5 | 7.5 | 7 | 7 | 7 | 8.5 | 7.5 |

No automatic fail in round 5. It would keep the Places page. Rounds 1 to 3 used other categories, so they are not comparable; round 1 averaged about 7.

**Still open:** portraits are model renders and lose to drawn ones; pages below the headers are still grids; the discovery label is a plain rectangle; settings is plain.
**Not checked:** a real gamepad, a real phone, and anybody listening to the sound (levels, spectra and tuning are measured only).
