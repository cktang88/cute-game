/** Raised arms: every speaking gesture of six animals at its highest moment. node tools/gestures.look.mjs <folder> */
import { open } from './lib.mjs'
const out = process.argv[2], g = await open({ w: 1500, h: 420, q: 'high' })
await g.page.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}' })
await g.page.evaluate(async () => { const G = __game, c = G.ctx; globalThis.requestAnimationFrame = () => 0; c.clock.hour = 10.6; await c.enter('world', 88, 84, 0); G.step(1.5, 1 / 20); const { createRig } = await import('/src/critters/rig.ts'), { speciesDef } = await import('/src/critters/species.ts'), S = c.spaces.world.scene, X = 88, Z = 100.5, Y = c.spaces.world.groundAt(X, Z) + .12
  const rigs = ['redpanda', 'fox', 'bunny', 'otter', 'deer', 'cat'].map(sp => { const r = createRig({ ...c.player.look, bag: undefined, species: sp, ...(({ name, ...k }) => k)(speciesDef(sp).coats[0]) }); r.awake = r.hero = true; S.add(r.root); return r })
  globalThis.GL = (act, t) => { rigs.forEach((r, i) => { r.root.position.set(X + (i - 2.5) * .95, Y, Z); r.root.rotation.set(0, .25, 0); for (let k = 0; k < 150; k++) r.update(1 / 60, { speed: 0, grounded: true }); void r.act(act); for (let k = 0; k < t; k += 1 / 60) r.update(1 / 60, { speed: 0, grounded: true }) }); G.setCam([X, Y + .8, Z + 3, X, Y + .5, Z]); G.render(); G.render() } })
for (const [a, t] of [['wave', .36], ['wave', .52], ['talkA', .42], ['talkB', .53], ['talkC', .7], ['talkD', .3], ['cheer', .36], ['show', .7]]) { await g.page.evaluate(([a, t]) => GL(a, t), [a, t]); await g.page.screenshot({ path: `${out}/${a}${t * 100 | 0}.png` }) }
console.log(g.logs.filter(l => /error/i.test(l)).slice(0, 4).join('\n').slice(0, 1500)); await g.close()
