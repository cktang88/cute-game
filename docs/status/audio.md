# Audio
**In:** a recorded church bell and a kettle that whistles flat, a second dance, held sounds for the café; recorded steps, splashes, coins, spade, drips, and birds and an owl near by, several takes each; recorded music for thirteen scenes with crossfades, rests, ducking under talk, and a tune left early going on where it was; thirteen recorded beds mixed by place, hour and wind; the theme's last bars when something is mended, the whole theme when Barnaby is found; notes of the pickup sound sit in the key of what plays; credits in Settings and `public/audio/CREDITS.md`; developer mode, group Music. If a file cannot be had, the sound made in code plays as before. **Nobody has listened yet.**

## For other streams
- `ctx.audio.scene('lost')`, `scene('ending')` (lets go when you leave the house), `scene(null)`: holds music that neither clock nor place can tell. `ctx.audio.quiet(seconds)`: no music while your puzzle has notes of its own.
- `ctx.audio.held('grind' | 'pump' | 'drip' | 'steam' | 'pour' | 'whisk' | 'oven')` gives `{ set(level, tone), stop() }`: what tone means is in `src/core/types.ts`. Sounds begun with a panel open stop by themselves when it closes. One-shots `cup` and `tamp`.
- `ctx.audio.bar()`: whole bars of the dance gone by, with a fraction, or null. Step when the whole number changes; counting seconds drifts, and the waltz breathes.
- Never add a recording without its line in `library.ts`: `node tools/music.mjs` fails on a file without a credit.

## Tests
`node tools/music.mjs` (files, licences, loudness, scenes, seams), `node tools/frame.mjs` (built game in a sandboxed frame), `node tools/audio.mjs` (what is made in code).

## Next
Ears: developer mode, Music (Mix, scenes, held sounds). Barnaby's search calls `audio.scene('lost')`. Safari and iPhone are untested.

## Third round: 25 December

- **Levels, measured at the loudspeaker** (`node tools/music.mjs`, default sliders): music scenes -26 to -23 LUFS, the valley alone -34 to -28. Everything at once (dance, river, falls, fire, steam, grinder, bell, kettle, voices, two effects every quarter second) peaks at -2.3 dB, so nothing clips. The game has no rain yet, so rain is not in that. The browser's compressor adds about 4 dB by itself; the extra lift of the second round was therefore too much and is gone.
- **New sounds:** `gust` and `scramble` (for critters), `letter` (a metal letterbox, then paper), `done`, `pin`, `lamp`. `letter` and `done` play by themselves from `core/leads.ts`: a new unread letter, or a step of an open lead getting further. Nobody needs to call them.
- **Tuned:** the bells for finds, solved puzzles, sales and gems are written in D and follow the key of the piece that is playing.
- **Café:** grinder, pump, drip, steam, milk, kettle, whisk and oven follow the hand in all of its scenes.
- **Not heard by anybody yet.** Not tried in Safari or on a phone.

## Fourth round: 25 December, evening
60 pieces, three to nine per scene, short rests, no repeats within 40 minutes, `songbook.ts` (play, next, heart, cross), `settings.musicHow`, sounds for fishing. Details in `docs/refs/music.md`. Open: the Songbook page and the next-song key (ui), a gramophone (house, café), ears.

## The wide country: 26 December
- **By land**: `src/ui/audio/lands.ts`. World calls `useLands(landAt, seaDistAt)` once; until then everywhere is the valley. Seven new recordings: surf, gulls, creaking old trees, a bog, heath grass, cicadas, a whistling snow wind; ravens from recordings; woodpecker, lark and curlew made in code. Songbirds, crickets, frogs, owls and wind come and go with the same weights.
- **Music**: three pieces of the songbook for each land by day; nights share the night's music. No new pieces.
- **The six Works**: `soundAt('tide-mirror' | 'root-loom' | 'heron-lock' | 'wind-harp' | 'great-kiln' | 'orrery', [[x, y, z]], () => awake)`. All made in code, on the valley's notes.
- **Room**: music encoded once more from the original files, one step smaller: 80.3 MB of 90 with everything above.
- Swing: `rope`.
- Nobody has listened to any of it.

## The Saltings: 26 December
- `ask` is the light's question (D, A, F sharp, B: it ends on a note that waits); `answer` is the same four an octave up, uneven, with a breath before the third, and carries across the country. Call `quiet(8)` first, so that no music is in another key.
- `held('lens')`: level is how fast the great lens turns, tone how near the light is to looking at you. `mirror-wake` 9 s, `sea-in` 12 s (a recorded wave, slowed). `crab`, `crab-take`; the row (`crabs-lined`) is played from here.
- Bread: `dough`, `dent`, `oil`, `crust`. Ground: `step-sand`, `step-snow` (recorded), for critters to choose.
- Walked in the running game with `?wide`: woods in the valley, gulls from the Chalk Gap, surf 0.12 at the lighthouse to 0.55 at the mirror with the tide out. That needs the distance to the sea, which wide country is asked for; until then all the Saltings hear a middling surf.
- Nobody has listened.

## Bug pass: 26 December
- `node tools/audio-life.mjs` (40 s): held sounds, music, hidden tab, volume, slow machines. Faults and their state are in `docs/bugs.md`, Sound.
- A held sound is let go when nobody calls set() for half a second, and comes back with the next set(). `ctx.audio.tone(f, len, vol, kind)` for puzzles that sing.
- Everything made for the Saltings and for bread is wired. `held('fizz')` is the one sound nobody uses.

## Whitecap and damp sand

Held: `ski`, `board`, `skate` (level speed, tone edge), `powder`, `rush` (wind in the ears), `chair` (level near, tone near a pylon). Single: `snow-spray`, `snow-land`, `skate-push`, `chair-bar`, `ice-sing`; `sand-scoop`, `sand-pat`, `sand-turn`, `sand-lift`, `sand-carve`. By itself on Whitecap: the tarn's ice (more often at night), and, only on nights with an aurora (`day.aurora`), its shimmer and its music; other nights keep Whitecap's quiet pieces. `scene('slopes')` while something is on the feet, `scene(null)` after; it ends by itself off Whitecap. All made, none recorded, except a little of the snow and sand. Not heard by anybody.
