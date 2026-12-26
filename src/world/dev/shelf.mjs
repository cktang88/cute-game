/* The shelf at Saltings Cross: take one, leave one, thanks the next morning, also across a reload. `node src/world/dev/shelf.mjs` */
import assert from 'node:assert/strict'
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 960, h: 540, q: 'medium', params: '&wide' }), shot = n => g.page.screenshot({ path: `.shots/${n}.jpg`, type: 'jpeg' })
const tick = t => g.page.evaluate(t => { __game.step(t); __game.render(); __game.render() }, t), use = () => g.page.evaluate(() => { const c = __game.ctx, i = [...c.interactables].find(i => Math.hypot(i.position.x - 79, i.position.z - 361.5) < 0.6), p = i.prompt(); if (p) i.interact(); return p })
await g.page.evaluate(async () => { const c = __game.ctx; c.clock.hour = 10; c.player.teleport(78, 359.4, 0.4); __game.step(0.2); await window.__sower?.all(78, 359); c.cam.yaw = 0.4 + Math.PI; c.cam.pitch = 0.1; window.__said = []; const t = c.ui.toast; c.ui.toast = (m, o) => { window.__said.push(`${o?.title ?? ''} | ${m}`); t.call(c.ui, m, o) }; c.inventory.add('plum', 2); c.inventory.add('keepsake_boot', 1) })
assert.equal(await use(), 'Take what was left for you'); assert.equal(await use(), 'Leave something for somebody'); await g.page.waitForSelector('.grid .cell'); await tick(0.5); await g.page.waitForTimeout(600); await shot('l1')
const cells = await g.page.evaluate(() => [...document.querySelectorAll('.grid .cell')].map(c => c.title)); assert(cells.length && !cells.includes('The left boot'), cells.join())
await g.page.evaluate(() => [...document.querySelectorAll('.grid .cell')].find(c => /plum/i.test(c.title)).click()); await tick(1.5); assert.equal(await use(), null); assert.equal(await g.page.evaluate(() => __game.ctx.inventory.count('plum')), 1); await shot('l2')
// the next morning, and twenty more
for (let d = 0; d < 9; d++) { await g.page.evaluate(() => { __game.ctx.clock.day++; __game.step(0.2) }); assert.equal(await use(), 'Take what was left for you'); await g.page.waitForTimeout(120); await g.page.evaluate(async () => { const S = await import('/src/world/wide/shelf.ts'); S.leave(__game.ctx, S.canLeave(__game.ctx)[0]) }) }
const said = await g.page.evaluate(() => window.__said); console.log(said.join('\n')); assert.equal(said.filter(s => s.startsWith('A note about yesterday')).length, 9); assert(!said.some(s => /Nettle|Bettony|Osric|Pell/.test(s)), 'signed by a stranger')
assert(said.filter(s => s.startsWith('A note')).every((s, i, a) => !i || s.split('|')[1].replace(/the [a-z ]+/i, '') !== a[i - 1].split('|')[1].replace(/the [a-z ]+/i, '')), 'the same note twice running')
// once you know Nettle, Nettle signs
await g.page.evaluate(async () => { (await import('/src/shop/state.ts')).person('nettle').met = true; window.__said.length = 0 }); for (let d = 0; d < 6; d++) { await g.page.evaluate(() => { __game.ctx.clock.day++; __game.step(0.2) }); await use(); await g.page.waitForTimeout(120); await g.page.evaluate(async () => { const S = await import('/src/world/wide/shelf.ts'); S.leave(__game.ctx, S.canLeave(__game.ctx)[0]) }) }
assert(await g.page.evaluate(() => window.__said.some(s => /Nettle$/.test(s))), 'Nettle never signed')
// what is left stays left through a save
const keep = await g.page.evaluate(() => { const c = __game.ctx, k = JSON.stringify(c.save.peek('cross-shelf')); c.save.put('cross-shelf', JSON.parse(k)); __game.step(0.2); return [k, JSON.stringify(c.save.peek('cross-shelf'))] }); assert.equal(keep[0], keep[1]); console.log(keep[0]); assert.equal(await use(), null)
const bad = g.logs.filter(l => /^(error|pageerror)/.test(l)); assert(!bad.length, bad.join('\n')); await g.close(); console.log('ok')
