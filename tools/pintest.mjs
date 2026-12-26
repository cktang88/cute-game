/* The flame over what is followed keeps clear of the task card and the corner map, all the way round; and the bucket by the river can be looked into before it says "Fish here".
   node tools/pintest.mjs [nobuild=1 dist=] */
import { open } from './lib.mjs'
const g = await open({ w: 1280, h: 720, q: 'low' }), P = g.page; let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x)) }
await P.evaluate(() => { __game.ctx.renderer.render = () => {} }); const step = s => P.evaluate(s => __game.step(s, 1 / 20), s)
// one step nine metres off is put in the place of whatever is followed
await P.evaluate(async () => { const { leads } = await import('/src/core/leads.ts'), c = __game.ctx; c.player.teleport(-8, 90, 0); const at = { x: -8, z: 81, y: c.player.position.y + 9 /* high, so that it runs along the top edge */ }; leads.add({ id: 'pin-test', title: 'A test', who: 'Nobody', letter: '', status: () => 'open', at: () => at, steps: () => [{ text: 'Go and look at it', at, done: () => false }] }); leads.refresh(); leads.follow?.('pin-test') }); await step(1)
let seen = 0, sides = new Set(), hit = []
for (let i = 0; i < 24; i++) {
  await P.evaluate(y => { __game.ctx.cam.yaw = y }, i * Math.PI / 12); await step(0.6)
  const r = await P.evaluate(() => { const e = document.querySelector('.hud-flame'); if (!e.classList.contains('on')) return null; const a = e.querySelector('svg').getBoundingClientRect(), over = [...document.querySelectorAll('#ui > *')].filter(q => q !== e && !q.contains(e) && !q.matches('.prompt, .stage')).filter(q => { const b = q.getBoundingClientRect(); return b.width > 12 && b.width < innerWidth * .9 && b.bottom < innerHeight / 2 && +getComputedStyle(q).opacity > .15 && b.left < a.right - 1 && b.right > a.left + 1 && b.top < a.bottom - 1 && b.bottom > a.top + 1 }).map(q => q.className); return { side: e.dataset.side, over } })
  if (r) { seen++; sides.add(r.side); if (r.over.length) hit.push([i * 15, ...r.over]) }
}
ok('the flame shows', seen > 12 && sides.has('l') && sides.has('r'), { seen, sides: [...sides] }); ok('and lies over nothing', !hit.length, hit)
const near = () => P.evaluate(() => document.querySelector('.prompt')?.textContent ?? ''), it = await P.evaluate(() => { const i = [...__game.ctx.interactables].find(i => i.prompt() === 'Look in the bucket'); return i && { x: i.position.x, z: i.position.z } }); ok('there is a bucket', !!it)
await P.evaluate(p => __game.ctx.player.teleport(p.x, p.z + .5, 2), it); await step(1); let t = await near(); ok('it can be looked into', /bucket/.test(t), t)
await P.keyboard.down('KeyE'); await step(.1); await P.keyboard.up('KeyE'); await step(2.5); ok('the paper boat', /paper boat/i.test(await P.evaluate(() => document.querySelector('#ui').textContent))); t = await near(); ok('then one can fish', /Fish here/.test(t), t)
await g.close(); process.exit(bad ? 1 : 0)
