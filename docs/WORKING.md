# Working on this repo

`npm i`, `npm run dev`. `npm run check` (types), `npm run smoke` (boots, walks every path, seconds), `npm run shot -- '[...]'` (screenshots, see tools/shot.mjs). `docs/map.png` is the map (`npm run map`); red dots are points of interest, north is up.

**Read first:** docs/DESIGN.md, src/core/types.ts (contracts), src/world/layout.ts (the map and every spatial query), src/data/items.ts, src/main.ts (boot order).

## Rules
1. **Own your folder.** Only edit files in your stream's folder. `src/core`, `src/data`, `src/world/layout.ts`, `src/main.ts`: additive changes only, in their own small commit. Keep the exports your folder's `index.ts` already has.
2. **Small commits straight to `main`,** often: `git pull --rebase origin main && npm run check && npm run smoke && git push origin HEAD:main`. Never force-push. Never leave main broken. If somebody else's change broke it, tell them in your status file rather than rewriting their work.
3. **Status:** keep `docs/status/<stream>.md` short and current: done, next, needs from others, latest judge scores. Only the director edits TODO.md.
4. **Look at your work.** Nothing visual is done until you have looked at screenshots of it in the real game, at several times of day and distances, and fixed what is wrong. Headless rendering is software GL: slow is normal, so batch shots into one call.
5. **Adversarial judge.** At each milestone, start a fresh subagent that has not seen your reasoning. Give it docs/DESIGN.md, the screenshots, and the CRITTERZ description; tell it to be a harsh, specific critic who scores 1-10 on beauty, appeal, craft, adult taste and (where relevant) feel, and lists the five worst problems. Fix them. Repeat until it gives at least 8 everywhere or three rounds have passed. Write scores honestly in your status file.
6. All placement uses `rng(seed)` so the world is identical each run. Allocate nothing per frame in hot loops. Put `ctx.uniforms` objects by reference in custom materials. Use `onBeforeCompile` or ShaderMaterial for WebGL 2; make sure shadows and fog still work.
7. Saveable state goes through `ctx.save.slice`. UI goes through `ctx.ui` with the tokens in src/ui/theme.css. No emoji anywhere; item pictures come from `ctx.items.icon(id)`.
8. Keep setup fast: each system under about 400 ms on a laptop, whole boot under 6 s.
9. Colliders keep off paths (`pathDist < 2.2`). Smoke checks this.
