# Bugs

Found by playing the whole game on the normal page with real keys (`tools/player.mjs`) and by `tools/monkey.mjs`. How bad: **1** loses progress or blocks, **2** confuses, **3** ugly.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| 1 | A frog with any glasses except the monocle breaks the mirror, and from then on every load drops the player's place | Mirror: frog, round glasses, That's me; reload | 1 | critters | fixed, `tools/looks.mjs` wears everything on everybody |
| 2 | Whatever is still in the air is lost if the page closes just then: a harvest, shaken fruit, a gem, a rare find held up, a seed going down, a loaf, and the barrow's petals | Take the purse, Esc, Save and leave at once; reload | 1 | gather | fixed: it is saved as owed and handed over on loading, `tools/losstest.mjs` saves at every second frame of all of them |
| 3 | A save holding a thing this game does not know (picked with `?wide`, opened without) breaks the bag, the barrow and the heap | Pick samphire with ?wide, reload without, open the bag | 1 | gather, core/inventory | fixed: it stays in the save and is not shown, `tools/losstest.mjs` |
| 4 | In the middle of watering the key turns into compost or clover | Water a bed near the gate, keep pressing | 2 | gather | fixed: nothing else asks for four seconds |
| 5 | The letter sends you to bed with plants still dry | Plant four, water one | 2 | gather | fixed: it counts them |
