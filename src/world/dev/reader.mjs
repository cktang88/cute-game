/* Tansy at the first board: there by day, gone by night, talks and is saved. `node src/world/dev/reader.mjs` */
import assert from 'node:assert/strict'
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 960, h: 540, q: 'medium', params: '&wide' }), ev = (f, a) => g.page.evaluate(f, a), shot = n => g.page.screenshot({ path: `.shots/${n}.jpg`, type: 'jpeg', quality: 88, timeout: 120000 })
await ev(() => { __game.ctx.clock.hour = 10 }); const at = await ev(async () => { const r = (await import('/src/world/wide/reader.ts')).readerTest; return [r.at.x, r.at.z] })
const go = (x, z, yaw, p = 0.08) => ev(async ([x, z, yaw, p]) => { const c = __game.ctx; c.player.teleport(x, z, yaw); __game.step(0.2); await window.__sower?.all(x, z); c.cam.yaw = yaw + Math.PI; c.cam.pitch = p; for (let i = 0; i < 30; i++) __game.step(1 / 30); __game.render(); __game.render() }, [x, z, yaw, p])
await go(76, 352, 0.4); await go(76, 352, 0.4); await shot('t1'); await go(at[0] - 0.5, at[1] - 1.4, 0.35); await shot('t2')
const T = () => ev(() => import('/src/world/wide/reader.ts').then(m => ({ there: m.readerTest.there, ...m.readerTest.S }))); assert((await T()).there)
const use = (only = false) => ev(only => { const c = __game.ctx, P = c.player.position, i = [...c.interactables].filter(i => i.space === 'world' && Math.hypot(i.position.x - P.x, i.position.z - P.z) < i.radius && i.prompt()).sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))[0], p = i?.prompt(); if (!only) i?.interact(); return p }, only)
assert.equal(await use(), 'Talk to somebody who is reading'); await g.page.waitForTimeout(500); for (let i = 0; i < 40; i++) await ev(() => __game.step(1 / 30)); await ev(() => { __game.render(); __game.render() }); await shot('t3')
// through all of it with the keys, as a player would
for (let i = 0; i < 26 && (await ev(() => !!document.querySelector('#dialogue.on, .dialogue.on, .talk.on') || __game.ctx.input.locked)); i++) { await g.page.keyboard.press('Enter'); await g.page.waitForTimeout(120); await ev(() => __game.step(0.2)); if (i === 8) { await ev(() => { __game.render(); __game.render() }); await shot('t4') } }
const s = await T(); console.log(JSON.stringify(s), 'locked', await ev(() => __game.ctx.input.locked)); assert(s.met); assert.equal(await ev(() => __game.ctx.input.locked), false); assert.equal(await use(true), 'Talk to Tansy')
await ev(() => { __game.ctx.clock.hour = 22 }); await go(76, 300, 0); assert.equal((await T()).there, false, 'still there at night')
const bad = g.logs.filter(l => /^(error|pageerror)/.test(l)); assert(!bad.length, bad.join('\n')); await g.close(); console.log('ok')
