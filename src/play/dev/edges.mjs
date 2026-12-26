/* The balloon against every edge of the map, with real keys: 12 headings, the key held for two minutes each. It must never leave the map, never hang in the hill, never stop answering; and you can get out of it again.
   node src/play/dev/edges.mjs [fps=20]        PARAMS="&wide" for the wide country */
import { open } from '../../../tools/lib.mjs'
const fps = +(process.argv[2] ?? 20), g = await open({ w: 480, h: 270, q: 'low', params: process.env.PARAMS ?? '' }), P = g.page; let bad = 0
const step = async s => { for (let t = 0; t < s; t += 5) await P.evaluate(([s, h]) => { __game.step(s, h) }, [Math.min(5, s - t), 1 / fps]) }, hold = async (k, s) => { await P.keyboard.down(k); await step(s); await P.keyboard.up(k); await step(0.2) }
await P.evaluate(() => { __game.ctx.renderer.render = () => {}; const D = __play.balloon.D, c = __game.ctx; c.clock.hour = 10; c.player.teleport(D.x + 1, D.z + 12, 0); __game.step(14, .1) })
for (let k = 0; k < 12; k++) {
  await P.evaluate(() => { const D = __play.balloon.D, c = __game.ctx; Object.assign(__play.balloon.S, { mode: 'moored', x: D.x, y: D.y, z: D.z, vx: 0, vy: 0, vz: 0, heat: 0 }); c.player.teleport(D.x + 1.2, D.z + 3.4, Math.PI); __game.step(.5, .1) })
  await P.keyboard.down('KeyE'); await step(0.1); await P.keyboard.up('KeyE'); await step(3)
  const a = k * Math.PI / 6; await P.keyboard.down('KeyW'); let low = 1e9, far = 0, out = 0, roll = 0
  for (let i = 0; i < 24; i++) { await P.evaluate(a => { __game.ctx.cam.yaw = a }, a); if (i % 4 === 0) await P.keyboard.down('Space'); if (i % 4 === 2) await P.keyboard.up('Space'); await step(5); const s = await P.evaluate(async () => { const c = __game.ctx, S = __play.balloon.S, { inBounds } = await import('/src/world/layout.ts').catch(() => ({})), u = c.cam.camera.matrixWorld.elements; return { in: inBounds ? inBounds(S.x, S.z) : true, over: S.y - c.spaces.world.groundAt(S.x, S.z), r: Math.hypot(S.x, S.z), roll: Math.abs(u[1]), ok: [S.x, S.y, S.z, c.player.position.x].every(Number.isFinite), on: S.aboard } }); low = Math.min(low, s.over); far = Math.max(far, s.r); if (!s.in || !s.ok || !s.on) out++; roll = Math.max(roll, s.roll) }
  await P.keyboard.up('KeyW'); await P.keyboard.up('Space'); const e = await P.evaluate(() => [__play.balloon.S.x, __play.balloon.S.z].map(Math.round))
  // home, all the way, by the button nobody reads
  await hold('KeyE', 0.1); await P.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent === 'Take me home')?.click()); await step(1); await hold('KeyE', 0.1); await step(25); const s = await P.evaluate(() => { const c = __game.ctx, p = c.player.position; return { ...__play.held(), at: p.toArray().map(Math.round), under: +(p.y - c.space.groundAt(p.x, p.z, p.y + .3)).toFixed(2) } })
  const ok = low > 1 && !out && roll < 0.02 && !s.carried && !s.bar && !s.hides && Math.abs(s.under) < 0.3; if (!ok) bad++; console.log(ok ? 'pass' : 'FAIL', `heading ${k * 30}: farthest ${far.toFixed(0)}, lowest ${low.toFixed(1)}, roll ${roll.toFixed(3)}, outside ${out}, turned back at ${e}, home`, JSON.stringify(s))
}
const err = g.logs.filter(l => /^(error|pageerror)/.test(l) && !/404|Failed to load/.test(l)); if (err.length) { bad++; console.log('FAIL', err[0].slice(0, 300)) }
await g.close(); process.exit(bad ? 1 : 0)
