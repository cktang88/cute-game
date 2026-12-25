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
- Item pictures are printed from the model by `src/core/linocut.ts`: camera angle, inks, white lines and highlight are chosen automatically. Fix a bad angle in `VIEW`, a too-pale stone in `TINT`. `icon()` took about 0.3 to 0.6 s each in the software-rendered test browser (not timed on a real graphics card), so fill long lists with `lazyIcon` from `src/ui/journal.ts`.
- `node tools/uitest.mjs` plays the interface with real keys. `node tools/audio.mjs [sfx|voice|tuning|ambience|music]` renders sound offline and flags clipping, harshness, DC and tuning.

## Needs
- Shop: the notice board prints `*remark*` with its asterisks; use plain words there or an `<em>`.
- Critters: the badger's scarf has an end that floats free of the knot, and the ears are ragged at the silhouette. Both show in portraits.
- Shop, house: lists that call `items.icon()` in a loop should use `lazyIcon`.
- Gather: lavender and bluebell read as clumps at icon size; the crossed flowers differ from their parents only by colour.

## Judge
Seven rounds, fresh judge each time; rounds 4 to 7 beside Spiritfarer, Strange Horticulture, Metaphor, Persona 5, Hades II and Tiny Glade. **Not a pass.**

| | light | density | silhouette | material | colour | style |
|---|---|---|---|---|---|---|
| Round 4 | 7 | 6.5 | 7 | 6.5 | 8 | 7 |
| Round 5 (best) | 7.5 | 7 | 7 | 7 | 8.5 | 7.5 |
| Round 6 | 7 | 6 | 6 | 6 | 7.5 | 7 |
| Round 7 (latest) | 7 | 6 | 7 | 6 | 8 | 7 |

Round 6 judged the pen-drawn shelves and had one automatic fail (moonstone). Then every item and portrait became a linocut (`src/core/linocut.ts`). A side by side against the old pictures preferred the prints, 5.8 to 5.0; that judge could guess which was older. Round 7 judged the shipped prints: no automatic fail, and it would keep the title. Rounds 1 to 3 used other categories.

**Still open, worst first (round 7):** portraits look traced, with small flaws (a speck above Nettle, a hatch line across Barnaby's chest); neutral, happy, surprised and smug are nearly one face; page bodies are plain below the header (intentions, settings, half-empty shelves); some items read poorly (poem, button, emerald); bottom rows fade through their captions. The judge's advice: draw the portraits by hand in the title mascot's style.

**Not checked:** a real gamepad, a real phone, and anybody listening to the sound (levels, spectra and tuning are measured only; not compared with reference recordings).
