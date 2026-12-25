/* Does the story find a player who never opens the workbox? node tools/storytest.mjs  : once talking to everybody, once to nobody. */
import { open } from './lib.mjs'
const g = await open({ w: 1280, h: 720, q: 'low' }), P = g.page, run = (f, a) => P.evaluate(f, a); let bad = 0
const st = () => run(async () => { const { leads } = await import('/src/core/leads.ts'), { S } = await import('/src/shop/state.ts'); return { day: __game.ctx.clock.day, opening: S.opening, now: leads.now?.id, leads: leads.list().map(l => l.id + ':' + l.state + (l.unread ? '*' : '')) } })
const ok = (n, v, x) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)) }, days = (a, b) => run(([a, b]) => { for (let d = a; d <= b; d++) { __game.ctx.clock.day = d; __game.ctx.clock.hour = 9; __game.step(1.5, 0.1) } }, [a, b])
await run(async () => { const c = __game.ctx; __game.step(1, 0.1); window.__said = []; const { S } = await import('/src/shop/state.ts'); window.__blank = { shop: structuredClone((await import('/src/core/save.ts')).save.peek('shop')), leads: (await import('/src/core/save.ts')).save.peek('leads') }; void S
  window.__real = c.ui.dialogue; c.ui.dialogue = async (l, ch) => { __said.push(...l.map(q => q.who + ': ' + q.text)); return ch ? ch.length - 1 : 0 } })
// nobody met, box shut
await days(2, 2); let s = await st(); ok('a letter on the second morning without a word to anybody', s.now === 'footbridge', s)
await run(() => __game.ctx.clock.hour = 9.5); await run(() => __game.render()); await P.screenshot({ path: '.shots/story-letter.jpg', type: 'jpeg' })
// start again: the first day, everybody met once
await run(async () => { const { save } = await import('/src/core/save.ts'); save.put('shop', __blank.shop); save.put('leads', __blank.leads); __game.ctx.clock.day = 1; __game.ctx.clock.hour = 10 })
const heard = await run(async () => { const { bodies } = await import('/src/shop/folk.ts'), { converse } = await import('/src/shop/talk.ts'), out = {}; for (const b of bodies) { if (!b.rig || b.inside) continue; __said.length = 0; __game.ctx.player.teleport(b.pos.x + 1.2, b.pos.z, 0); __game.step(0.2, 0.1); await converse(__game.ctx, b); out[b.v.id] = __said.length + ' lines'; if (b.v.id === 'dorrit') out.words = __said.slice(-3) } return out }); console.log(JSON.stringify(heard))
await run(() => __game.step(1.5, 0.1)); s = await st(); ok('something of the story after meeting everybody on day one', s.leads.some(l => /^(footbridge|order-osric|wheel):/.test(l)), s)
await days(2, 5); s = await st(); ok('three parts of the story by the fifth morning', s.leads.filter(l => /^(footbridge|order-osric|wheel|board|fountain):/.test(l)).length >= 3, s)
console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).slice(0, 4)); await g.close(); process.exit(bad ? 1 : 0)
