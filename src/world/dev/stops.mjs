/* The gap in the wall and the cairn: set every stone, add one a day, and find it all after a save. `node src/world/dev/stops.mjs` */
import assert from 'node:assert/strict'
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 960, h: 540, q: 'medium', params: '&wide' }), ev = (f, a) => g.page.evaluate(f, a), shot = n => g.page.screenshot({ path: `.shots/${n}.jpg`, type: 'jpeg', quality: 88, timeout: 120000 })
await ev(() => { __game.ctx.clock.hour = 10 }); await g.page.addStyleTag({ content: 'body>*:not(#game):not(canvas){opacity:0!important}' })
const go = (x, z, yaw, pitch = 0.12) => ev(async ([x, z, yaw, pitch]) => { const c = __game.ctx; c.player.teleport(x, z, yaw); __game.step(0.2); await window.__sower?.all(x, z); c.cam.yaw = yaw + Math.PI; c.cam.pitch = pitch; __game.step(0.6); __game.render(); __game.render() }, [x, z, yaw, pitch])
const use = want => ev(want => { const c = __game.ctx, P = c.player.position, i = [...c.interactables].find(i => i.space === 'world' && i.position.distanceTo(P) < i.radius + 0.6 && i.prompt() && i.prompt().includes(want)); if (!i) return null; const p = i.prompt(); i.interact(); for (let k = 0; k < 40; k++) __game.step(1 / 30); return p }, want)
const S = () => ev(async () => ({ ...(await import('/src/world/wide/stops.ts')).stopsTest.SAVE }))
await go(134.6, 503.2, 0.55); await shot('p1'); await go(140, 506, -0.93); await shot('p2')
await go(136.6, 506.4, -0.2); for (let i = 0; i < 9; i++) { const p = await use('stone'); assert(p, `stone ${i}: no prompt`); if (i === 4) { await go(139.4, 506.4, -0.93); await shot('p3'); await go(136.6, 506.4, -0.2) } }
assert.equal((await S()).set, 9); assert.equal(await use('stone'), null); await go(139.4, 506.4, -0.93); await shot('p4'); await go(137.6, 506.9, -0.93, 0.02); assert.equal(await use('toad'), 'Ask the toad'); await shot('p9')
await go(229.5, 539, -0.9); await shot('p5'); await go(222.4, 544, -0.6)
for (let d = 0; d < 14; d++) { assert.equal(await use('Add a stone'), 'Add a stone to the cairn'); assert.equal(await use('tin'), 'Read the book in the tin'); await ev(async () => { (await import('/src/world/wide/stops.ts')).stopsTest.SAVE.day = -1 }) }
assert.equal((await S()).stones, 14); { const t = await ev(async () => { const a = performance.now(); for (let i = 0; i < 10; i++) __game.step(1 / 30); const b = performance.now(); __game.render(); const c = performance.now(); return [b - a, c - b].map(Math.round) }); console.log('ten steps', t[0], 'ms, a picture', t[1], 'ms, notes waiting', await ev(() => document.querySelectorAll('[class*=toast]').length)) }
await go(224, 543, -0.75); await shot('p6')
await go(222, 573, 1.45, 0.05); await shot('p7'); await go(218, 563, 0.3); await shot('p8')
const bad = g.logs.filter(l => /^(error|pageerror)/.test(l)); assert(!bad.length, bad.join('\n')); await g.close(); console.log('ok')
