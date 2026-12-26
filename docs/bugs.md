# Bugs

Found by playing the whole game on the normal page with real keys (`tools/player.mjs`) and by `tools/monkey.mjs`. How bad: **1** loses progress or blocks, **2** confuses, **3** ugly.

| # | What happens | How to repeat it | Bad | Whose | State |
|---|---|---|---|---|---|
| 1 | A frog with any glasses except the monocle breaks the mirror, and from then on every load drops the player's place | Mirror: frog, round glasses, That's me; reload | 1 | critters | fixed, `tools/looks.mjs` wears everything on everybody |
