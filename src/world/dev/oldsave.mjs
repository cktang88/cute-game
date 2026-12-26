// node src/world/dev/oldsave.mjs : a game saved without the outer country opens with it at the same place, hour and purse; and the bars hold.
import assert from 'node:assert/strict'
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 480, h: 270, q: 'low', params: '&wide=0' }), u = new URL(g.page.url()); u.searchParams.delete('fresh')
const at = () => g.page.evaluate(async () => { const c = __game.ctx, L = await import('/src/world/lands.ts'), Y = await import('/src/world/layout.ts'), p = c.player.position; return { wide: L.WIDE, open: L.OPEN.size, x: p.x, y: p.y, z: p.z, ground: c.space.groundAt(p.x, p.z, p.y), hour: +c.clock.hour.toFixed(2), day: c.clock.day, apples: c.inventory.count('apple'), saltings: Y.canGo(174, 548), snow: Y.canGo(0, -520) } })
await g.page.evaluate(() => { const c = __game.ctx; c.player.teleport(-60, -150, 1); __game.step(1); c.clock.hour = 15; c.inventory.add('apple', 7); if (!c.save.write()) throw new Error('not saved') }); const a = await at()
const load = async wide => { u.searchParams.set('wide', wide); await g.page.goto(u.href); await g.page.waitForFunction('window.__ready===true', null, { timeout: 120000 }); await g.page.evaluate(() => __game.step(0.2)); return at() }
const b = await load('1')
// the chalk hare and the Fallen Giant's pebbles each keep their own place in the save
await g.page.evaluate(async () => { const G = await import('/src/world/wide/giant.ts'); for (let u = -32; u < 0; u += 1) for (let v = -22; v < 22; v += 1) G.clearGiant(...G.giantPlace(u, v), 1.1); G.setEye(true); if (!__game.ctx.save.write()) throw new Error('not saved'); window.__half = G.giantDone() }); const half = await g.page.evaluate(() => window.__half), pebbles = await g.page.evaluate(() => JSON.stringify(__game.ctx.save.peek('giant')))
await load('1'); const back = await g.page.evaluate(async () => { const G = await import('/src/world/wide/giant.ts'); return { half: G.giantDone(), eye: G.eyeIn(), pebbles: JSON.stringify(__game.ctx.save.peek('giant')) } }); assert(half > 0.3 && Math.abs(back.half - half) < 0.02 && back.eye, `hare ${half} came back as ${back.half}`); assert.equal(back.pebbles, pebbles); assert(!/"m"/.test(pebbles))
 console.log(JSON.stringify([a, b])); console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).join('\n')); await g.close()
assert(!a.wide && b.wide && b.open === 2 && b.saltings && !b.snow); assert(Math.hypot(a.x - b.x, a.z - b.z) < 0.5 && Math.abs(b.y - b.ground) < 0.3); assert.equal(a.apples, b.apples); assert(Math.abs(a.hour - b.hour) < 0.1 && a.day === b.day); console.log('ok')
