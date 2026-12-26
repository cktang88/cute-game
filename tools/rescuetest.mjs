/* Held is let out, and only held: a pocket of four boulders; a corner, a niche and a wall one keeps running at; the same with the view turning. node tools/rescuetest.mjs */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' }), p = g.page; let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x)) }
const r = await p.evaluate(async () => {
  const c = __game.ctx, P = c.player, C = c.spaces.world.colliders, { rescue } = await import('/src/critters/rescue.ts'), X = -60, Z = 60, res = {}; c.renderer.render = () => {}; globalThis.requestAnimationFrame = () => 0; const near = [...C].filter(q => Math.hypot(q.x - X, q.z - Z) < 14); near.forEach(q => C.delete(q))
  const key = (k, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true })), step = async s => { for (let t = 0; t < s - 1e-6; t += .2) { __game.step(.2, 1 / 30); await new Promise(r => setTimeout(r)) } }
  const box = (x, z, hx, hz) => ({ kind: 'box', x: X + x, z: Z + z, hx, hz, y1: 99, noClimb: true }), W = { n: box(0, -1.3, 2, .4), s: box(0, 1.3, 2, .4), e: box(1.3, 0, .4, 2), w: box(-1.3, 0, .4, 2) }
  const go = async (name, walls, keys, turn = 0) => {
    P.teleport(X - 12, Z, 0); c.cam.yaw = -Math.PI / 2; key('KeyW', 1); await step(2); key('KeyW', 0); const free = P.position.clone(); P.teleport(X, Z, 0); const l = walls.map(k => W[k]); l.forEach(q => C.add(q)); P.teleport(X, Z, 0); await step(.5); const n = rescue.n; let t = 0; c.cam.yaw = 0
    for (; t < 30 && rescue.n === n; t++) { const k = keys[t % keys.length]; for (const q of k) key(q, 1); for (let i = 0; i < 5; i++) { c.cam.yaw += turn / 5; await step(.2) } for (const q of k) key(q, 0) }
    await step(1); res[name] = { let: rescue.n - n, t, d: Math.hypot(P.position.x - X, P.position.z - Z), locked: c.input.locked, back: P.position.distanceTo(free) }; l.forEach(q => C.delete(q)); await step(.2)
  }, W4 = [['KeyW'], ['KeyD'], ['KeyS'], ['KeyA'], ['KeyW', 'KeyD'], ['KeyS', 'KeyA'], ['KeyS', 'KeyD'], ['KeyW', 'KeyA']]
  await go('pocket', ['n', 's', 'e', 'w'], W4); await go('turning', ['n', 's', 'e', 'w'], [['KeyW']], .7); await go('wall', ['n'], [['KeyW']]); await go('corner', ['n', 'e'], [['KeyW'], ['KeyD'], ['KeyW', 'KeyD']]); await go('niche', ['n', 'e', 'w'], [['KeyW'], ['KeyD'], ['KeyA'], ['KeyW', 'KeyD'], ['KeyW', 'KeyA']]); await go('open', [], W4); return res
})
for (const n of ['pocket', 'turning']) ok(`${n}: let out in ${r[n].t} s`, r[n].let === 1 && r[n].d > 4 && r[n].t >= 6 && r[n].t <= (n === 'turning' ? 30 : 15) /* nobody turns like that for long */ && !r[n].locked, r[n]); for (const n of ['wall', 'corner', 'niche', 'open']) ok(`${n}: left alone for half a minute`, !r[n].let, r[n])
await g.close(); process.exit(bad ? 1 : 0)
