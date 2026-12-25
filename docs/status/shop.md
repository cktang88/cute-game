# Shop, jewelry, villagers
**In:** jewelry as ids with traced stones, the bench and its cutting step, the stall (14 spots, 3 tiers, prices, customers, haggling, honesty box), Nettle's cart, Fennimore's table, the notice board (38 open wants), 11 villagers with routines, 14 conversations and a 5-step story each, gifts, the first letter and the last one.
**Next:** judge rounds, tuning.
**Check:** `node src/shop/dev/play.mjs` plays the opening, a day of routines, every conversation and every want without drawing (about a minute).

## For other streams
- `openBench(ctx)` and `buildBench()` from `src/shop/index.ts`.
- Villagers notice places through `poi:discover` or by the player standing there.
- `ctx.weather.kind` ('clear' | 'wind' | 'mist' | 'grey') is used in conversation if anybody ever sets it.
- The post office stands on the path to the springs; the player squeezes past, villagers go round.
