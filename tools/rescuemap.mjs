/* Where would the rescue fire? At everything one can use, and on every small floor round it, somebody pushes all eight ways, a second each, twice round. It may only fire where one is truly held.
   node tools/rescuemap.mjs [space=house|tearoom] [part=1/2] [save=file.json] */
import { readFileSync } from 'node:fs'
import { open } from './lib.mjs'
const o = Object.fromEntries(process.argv.slice(2).map(a => a.split(/=(.*)/s).slice(0, 2))), [part, of] = (o.part ?? '1/1').split('/').map(Number), g = await open({ w: 320, h: 180, q: 'low' }), p = g.page
const list = await p.evaluate(async ([space, raw]) => {
  const c = __game.ctx, { save } = await import('/src/core/save.ts'); c.renderer.render = () => {}; globalThis.requestAnimationFrame = () => 0; c.pipeline.render = () => {}; if (raw) { const d = JSON.parse(raw); for (const k in d) try { save.put(k, d[k]) } catch { /* its own */ } } c.clock.paused = true; __game.step(2, .1); if (space === 'tearoom') await (await import('/src/house/cafe.ts')).enterCafe(c); else if (space) await c.enter(space, 0, 0); __game.step(1, .1)
  window.RM = { R: (await import('/src/critters/rescue.ts')).rescue, L: [], key: (k, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true })) }; const seen = new Set()
  for (const i of c.interactables) { if (i.space !== c.space.id) continue; let t = null; try { t = i.prompt() } catch { /* not now */ } const q = i.position, k = `${Math.round(q.x)},${Math.round(q.y)},${Math.round(q.z)}`; if (seen.has(k) || !Number.isFinite(q.x) || c.space.id === 'world' && !__game.layout.canGo(q.x, q.z)) continue; seen.add(k); RM.L.push({ x: q.x, y: q.y, z: q.z, r: i.radius, t }) } return RM.L.length
}, [o.space ?? '', o.save ? readFileSync(o.save, 'utf8') : null])
let n = 0, fired = 0
for (let i = part - 1; i < list; i += of) {
  const r = await p.evaluate(async i => {
    const c = __game.ctx, P = c.player, q = RM.L[i], out = []; for (const a of [0, 2.1, 4.2]) {
      const x = q.x + Math.sin(a) * Math.min(1, q.r * .5), z = q.z + Math.cos(a) * Math.min(1, q.r * .5); if (c.ui.openPanel) c.ui.close(); P.teleport(x, z, a); if (Math.abs(P.position.y - q.y) > 3.4 || c.input.locked || P.carried) continue; __game.step(.2, 1 / 20); const at = P.position.toArray().map(v => +v.toFixed(1)), n0 = RM.R.n; c.cam.yaw = 0
      for (let k = 0; k < 16 && RM.R.n === n0; k++) { const ks = [['KeyW'], ['KeyD'], ['KeyS'], ['KeyA'], ['KeyW', 'KeyD'], ['KeyS', 'KeyA'], ['KeyS', 'KeyD'], ['KeyW', 'KeyA']][k % 8]; for (const b of ks) RM.key(b, 1); __game.step(1, 1 / 20); for (const b of ks) RM.key(b, 0); if (Math.hypot(P.position.x - at[0], P.position.z - at[2]) > 6) break }
      if (RM.R.n > n0) out.push(at); await new Promise(r => setTimeout(r)); if (c.space.id !== 'world' && c.space.id !== 'house') break
    } return { t: q.t, out }
  }, i); n++; for (const a of r.out) { fired++; console.log('fires at', a.join(', '), '|', r.t) }
}
console.log(`${n} places, fired ${fired} times`); await g.close(); process.exit(fired ? 1 : 0)
