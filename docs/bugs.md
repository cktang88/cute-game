# Bugs

Found by playing the whole game on the normal page with real keys (`tools/player.mjs`) and by `tools/monkey.mjs`. How bad: **1** loses progress or blocks, **2** confuses, **3** ugly.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| 1 | A frog with any glasses except the monocle breaks the mirror, and from then on every load drops the player's place | Mirror: frog, round glasses, That's me; reload | 1 | critters | fixed, `tools/looks.mjs` wears everything on everybody |
| 2 | While the footbridge has no middle, somebody swimming under it is offered a seat on it, and sits on air | Swim under the gap, E | 3 | explore | fixed, `tools/reachable.mjs` |
| 3 | A bench by the aqueduct can only be read, never sat on; the same nearly so at the gorge ("Sit on the left") and for the stool at the postal chess | Walk round the bench, look at what E offers | 2 | explore | fixed: read from behind, sit from the front; `tools/reachable.mjs` asks this of everything |

## Sound

Heard by nobody, found by reading and measuring; every one failed in `tools/audio-life.mjs` or in the running game before it was fixed, unless it says so.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| A1 | The balloon's burner roars on for ever after landing; any held sound does whose owner forgets it | Fly, step out | 2 | audio | fixed, by reading; the test covers the forgotten sound in general |
| A2 | The oven falls silent when a panel closes, though the loaf is still in it | Loaf in the range from a panel, close it | 3 | audio | fixed, `tools/audio-life.mjs` |
| A3 | A held sound that began before the first click is never heard | Reload with a loaf in the oven | 3 | audio | fixed, `tools/audio-life.mjs` |
| A4 | After a counter was open, the search for the lost one has lost its music | Open and close a counter during the search | 3 | audio | fixed, `tools/audio-life.mjs` |
| A5 | A song chosen in the Songbook just after something was mended does not play for up to 40 s | Mend, then choose a song | 2 | audio | fixed, `tools/audio-life.mjs` |
| A6 | A tune begins in the middle, at the place of the one before it | Two changes of place before the first file has arrived | 3 | audio | fixed, `tools/audio-life.mjs` |
| A7 | Media keys, a phone call or pulled headphones stop the music until the next piece never comes | Press the pause key | 2 | audio | fixed, `tools/audio-life.mjs` |
| A8 | Singing stones, crystals and the kite ignore parts of the volume settings and ring on in a hidden tab | Lower effects, touch a stone | 2 | audio | fixed, read, not reproduced first; tested now |
| A9 | The café's music goes on for minutes after leaving, and the start is silent, where the picture is slow | A slow machine, in and out of the tearoom | 2 | audio | fixed, `tools/audio-life.mjs` |
| A10 | The tearoom has the music of the house between two drinks | Stand in the tearoom | 3 | audio | fixed, read, not reproduced first; checked in the running game |
| A11 | The light's question can be asked twice at once | At the lighthouse at 20:00 | 3 | audio | fixed, read, not reproduced first; tested now |
