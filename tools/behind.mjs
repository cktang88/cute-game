/** A neighbour between the lens and the hero thins out, and comes back. node tools/behind.mjs <folder> */
import { open } from './lib.mjs'
const out = process.argv[2], g = await open({ w: 1000, h: 560, q: 'high' })
const say = await g.page.evaluate(async () => { const G = __game, c = G.ctx; globalThis.requestAnimationFrame = () => 0; c.clock.hour = 10.6; await c.enter('world', 88, 100, 0); G.step(2, 1 / 30); const r = c.makeCritter({ ...c.player.look, species: 'deer', base: '#b98a55' }), cam = c.cam.camera.position; c.spaces.world.scene.add(r.root); globalThis.R = r
  globalThis.PUT = (f, off) => { const p = c.player.position, dx = cam.x - p.x, dz = cam.z - p.z; r.root.position.set(p.x + dx * f - dz * off, p.y, p.z + dz * f + dx * off); for (let i = 0; i < 40; i++) { r.update(1 / 30, { speed: 0, grounded: true }); G.step(1 / 30, 1 / 30) } G.render(); let m = 0; return m } })
void say
for (const [n, f, o] of [['between', .5, 0], ['close', .8, 0], ['beside', .4, .35], ['behind', -.3, .15]]) { await g.page.evaluate(([f, o]) => PUT(f, o), [f, o]); await g.page.screenshot({ path: `${out}/${n}.png` }) }
console.log(g.logs.filter(l => /error/i.test(l)).slice(0, 4).join('\n').slice(0, 1500)); await g.close()
