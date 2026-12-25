# Audio
**In:** recorded music for thirteen scenes with crossfades, rests, ducking under talk, and a tune left early going on where it was; thirteen recorded beds mixed by place, hour and wind; the theme's last bars when something is mended, the whole theme when Barnaby is found; notes of the pickup sound sit in the key of what plays; credits in Settings and `public/audio/CREDITS.md`; developer mode, group Music. If a file cannot be had, the sound made in code plays as before. **Nobody has listened yet.**

## For other streams
- `(ctx.audio as AudioExtra).scene('lost')`, `scene('ending')`, `scene('cafe')`, `scene(null)`: holds music that cannot be told from the clock or the place. `quiet(seconds)`: no music while your puzzle has notes of its own.
- The Long Evening's waltz has a bar of exactly **2.02 s** (`WALTZ_BAR` in `library.ts`).
- Never add a recording without its line in `library.ts`: `node tools/music.mjs` fails on a file without a credit.

## Tests
`node tools/music.mjs` (files, licences, loudness, scenes, seams), `node tools/frame.mjs` (built game in a sandboxed frame), `node tools/audio.mjs` (what is made in code).

## Next
Recorded one-shot effects with variants; hooks for lost, café and kettle where those scenes are; a merrier second dance.
