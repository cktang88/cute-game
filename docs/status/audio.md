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
