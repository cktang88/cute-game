# Working on this repo

`npm i`, `npm run dev`. `npm run check` (types), `npm run smoke` (boots, walks every path, seconds), `npm run shot -- '[...]'` (screenshots, see tools/shot.mjs). `docs/map.png` is the map (`npm run map`); red dots are points of interest, north is up. `node tools/threads.mjs` plays every thread of the valley and the Saltings from the first find to the reward (crabs and floats, bell, lights, tide things, shadow doors); it ends with "exit N", N being how many did not play. Before every update, and whenever a cliff, a rock or a rule moves; about 13 minutes with three browsers, or by name: `node tools/threads.mjs crabcave bell`.

**Read first:** docs/DESIGN.md, src/core/types.ts (contracts), src/world/layout.ts (the map and every spatial query), src/data/items.ts, src/main.ts (boot order).

## Rules
- **Never anything gross** (the owner, 26 December, about the shrimps: "never do gross things"). No crawling, slimy, many-legged or heaped-up creatures, no worms, eels, slugs, rot, spit or raw flesh, neither in pictures nor in words. Small creatures are round, soft and clean, with a face; if in doubt, leave them out.
1. **Own your folder.** Only edit files in your stream's folder. `src/core`, `src/data`, `src/world/layout.ts`, `src/main.ts`: additive changes only, in their own small commit. Keep the exports your folder's `index.ts` already has.
2. **Small commits straight to `main`,** often: `git pull --rebase origin main && npm run check && npm run smoke && git push origin HEAD:main`. Never force-push. Never leave main broken. If somebody else's change broke it, tell them in your status file rather than rewriting their work. **When somebody pushes while your smoke runs:** if your smoke was green and what came in touches none of the files you changed, pull, run `npm run check` only, and push; smoke again just after, and mend at once if it is red. Run the whole smoke first when what came in touches `src/core`, `src/main.ts` or a file of yours.
3. **Status:** keep `docs/status/<stream>.md` short and current: done, next, needs from others, latest judge scores. Only the director edits TODO.md.
4. **Look at your work.** Nothing visual is done until you have looked at screenshots of it in the real game, at several times of day and distances, and fixed what is wrong. Headless rendering is software GL: slow is normal, so batch shots into one call.
5. **References first, adversarial judge after.** Every part, no exceptions. Follow docs/JUDGING.md: gather strong references before you build, then have a fresh hostile judge compare them side by side with real screenshots. Not done until it passes.
6. All placement uses `rng(seed)` so the world is identical each run. Allocate nothing per frame in hot loops. Put `ctx.uniforms` objects by reference in custom materials. Use `onBeforeCompile` or ShaderMaterial for WebGL 2; make sure shadows and fog still work.
7. Saveable state goes through `ctx.save.slice`. UI goes through `ctx.ui` with the tokens in src/ui/theme.css. No emoji anywhere; item pictures come from `ctx.items.icon(id)`.
8. Keep setup fast: each system under about 400 ms on a laptop, whole boot under 6 s.
9. Colliders keep off paths (`pathDist < 2.2`). Smoke checks this.

## Long tests
Too slow for every push; the tester runs them in rounds. Run the one that fits after a larger change of that kind. At most two browsers at once, and `monkey.mjs` alone.

| After a change to | Run |
| --- | --- |
| the camera, sites, scenes | `tools/lenstest.mjs part=1/4` to `4/4`, `part=card`: nobody takes the lens from a player who pressed nothing |
| talks after a repair, the evening | `tools/scenes.mjs`: the six talks and the dance in the built page: nothing unasked, E listens, real reloads in between; `only=dance` for the dance alone |
| a new land, or what stands in one | `tools/bare.mjs lands=valley,<land>` (limits below; `open=1` only what is open today, `pics=1` pictures of the ten emptiest places, `list=1` what it counts) |
| anything one opens with E | `tools/seams.mjs part=1/8` to `8/8`, also `space=house save=tools/saves/rich.json` and `way=reload` |
| anything with a WebGL picture of its own, `core/lost.ts` | `tools/losttest.mjs small`, `mirror`, `outdoors` (a new one goes into the list in `small`) |
| mountains, rocks, movement | `tools/ringwalk.mjs n=48 part=1/2`, `tools/rescuetest.mjs`, `tools/rescuemap.mjs`, `tools/buried.mjs` |
| what holds the hero: solids, `canGo`, ways out | `tools/climber.mjs n=48 part=1/2` (people who want over the mountains; first table in `climbing.md`), `tools/unseen.mjs part=1/2` (walls nobody sees, all open land, by the file that set them; both exit with 1 while anybody is held by nothing) |
| the save, houses that are not home | `tools/oldsaves.mjs json`, `tools/losstest.mjs`, `tools/doorsteptest.mjs` |
| anything at all, now and then | `tools/monkey.mjs <seed> <how many> <seconds>` |

## No bare lands
The owner: "make sure there's lots of stuff to do in every new area, make sure none are wide open bare expanses." No land opens that is emptier than the valley, by `tools/bare.mjs` (it exits with 1 when one is):

| Measured | Limit | The valley, 26 December |
| --- | --- | --- |
| ground with nothing to do within 40 m | not more than the valley | 20 % (16 % without its passes into shut lands) |
| largest circle with nothing to do | not wider than the valley's | 109 m to the nearest thing |
| on foot (4.4 m/s) between two new things in reach or in view, on every road and three lines across | 25 s | kept but for four ways out over the rim, 34 s at most |

Picking, seats, signs, talk and animals do not count as something to do. Quiet places are allowed: on purpose, and with something to see.

## The animals stay as they are
No rework of bodies, arms, paws or faces without the owner's word. Mend what is wrong and leave the shape alone. An arm never changes its length, in any pose (3 % at most), and a paw stays out of the face unless it brings something to the mouth or the eye: `node tools/arms.mjs`.

## No unseen walls
The owner's rule: people can go wherever the shape of the land and the things in it let them. Whatever stops the hero can be seen, and looks as if it would: rock, deep water, a hedge, a railing, a closed door with its reason. `canGo` is only a net behind such a thing, never the first thing anybody meets. A solid is no larger than what is drawn, and goes when the thing goes. Whoever climbs a mountain gets over, through, or to a ledge worth the climb with a reason in sight.

## One thing at a time
Whatever announces itself unasked (a letter, a caller, a card, somebody with a request) asks `pace.may('name')` first and calls `pace.began()` when it is taken up (`src/core/pace.ts`): one beginning in about eight minutes, none while something is under way, none right after an ending. What players find by themselves never asks. No counts of what is left or unread, no percentages.

## Where people play
https://cktang88.github.io/cute-game/ (GitHub Pages). It only changes when the director puts a tested commit into `.github/live-version`; nobody else touches that file. `SITE=https://cktang88.github.io/cute-game/ node tools/prod.mjs` looks whether it really starts there.
