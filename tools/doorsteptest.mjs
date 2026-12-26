/* A game closed inside the tearoom or the lighthouse opens again in front of that door; one closed at home, in front of the house. node tools/doorsteptest.mjs */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low', params: '&wide=all' }); let bad = 0
for (const [n, off, d] of await g.page.evaluate(async () => {
  const c = __game.ctx, S = c.save, H = await import('/src/house/index.ts'), P = c.player.position, res = [], sites = (await import('/src/explore/places/saltings.ts')); void sites; c.pipeline.render = () => {}
  const tick = async (f, s = 9) => { let done = false; const q = Promise.resolve(f()).then(() => { done = true }); for (let i = 0; i < s * 20 && !done; i++) { __game.step(.1, .05); await new Promise(r => setTimeout(r, 25)) } await q; __game.step(.3, .05) }
  const back = async (name, x, z) => { const s = S.peek('player'), was = c.space.id; await tick(() => c.enter('world', -8, 76, 0)); S.put('player', s); __game.step(.3, .05); res.push([`${name} (was in ${was})`, Math.hypot(P.x - x, P.z - z), [P.x, P.z]]) }
  const { tearoom } = await import('/src/explore/places/tearoom.ts'); await tick(() => H.enterCafe(c)); await back('the tearoom', tearoom.door.x, tearoom.door.z)
  const u = [...c.interactables].filter(i => i.space === 'world' && Math.hypot(i.position.x - 175.1, i.position.z - 551) < 3).find(i => i.prompt() === 'Go in'); c.player.teleport(u.position.x, u.position.z + 1, Math.PI); u.interact(); for (let i = 0; i < 400 && c.space.id === 'world'; i++) { __game.step(.1, .05); await new Promise(r => setTimeout(r, 25)) } await new Promise(r => setTimeout(r, 500)); __game.step(.5, .05); await back('the lighthouse', u.position.x, u.position.z)
  await tick(() => c.enter('house', 0, 0)); await back('home', -8, 76); return res
})) { const ok = off < 3.5; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, off.toFixed(1) + ' m from its door', d.map(v => v.toFixed(1)).join(', ')) }
await g.close(); process.exit(bad ? 1 : 0)
