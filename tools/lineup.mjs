/* Everybody in the valley in one open meadow, facing the camera: the picture to judge characters by.
 *   node tools/lineup.mjs [out] [--time 15] [--mood neutral] [--w 1600 --h 900]
 * Writes .shots/<out>-bodies.jpg (all twelve standing) and <out>-faces.jpg (a sheet of close faces). */
import { open } from './lib.mjs'
import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1] }, out = a[0] && !a[0].startsWith('--') ? a[0] : 'lineup'
mkdirSync('.shots', { recursive: true })
const g = await open({ w: +opt('w', 1600), h: +opt('h', 900), q: 'high' }), P = g.page
const n = await P.evaluate(async ([time, mood]) => {
  const G = __game, c = G.ctx, { PEOPLE } = await import('/src/shop/people/index.ts'), { DEFAULT_LOOK } = await import('/src/critters/player.ts')
  document.getElementById('ui').style.display = 'none'; c.clock.hour = time
  const x0 = -8, z0 = 76, yaw = 0; c.player.teleport(x0, z0 - 14, 0)
  const looks = [DEFAULT_LOOK, ...PEOPLE.map(p => p.look)], rigs = looks.map((l, i) => {
    const r = c.makeCritter(l), row = i % 2, x = x0 + (i - 5.5) * 0.72, z = z0 - row * 1.1
    r.root.position.set(x, c.space.groundAt(x, z), z); r.root.rotation.y = yaw; c.space.scene.add(r.root); r.mood(mood); return r })
  window.__line = { rigs, x0, z0 }
  G.setCam([x0, c.space.groundAt(x0, z0) + 1.35, z0 + 4.4, x0, c.space.groundAt(x0, z0) + 0.55, z0 - 0.6]); G.step(1)
  for (let i = 0; i < 30; i++) for (const r of rigs) r.update(0.05, { speed: 0, grounded: true })
  G.render(); G.render(); return rigs.length
}, [+opt('time', 15), opt('mood', 'neutral')])
await P.waitForTimeout(600); await P.evaluate(() => { __game.render(); __game.render() })
await P.screenshot({ path: `.shots/${out}-bodies.jpg`, type: 'jpeg', quality: 90 })
// faces: hide the valley (only lights, sky and the animals stay), which is most of the drawing time
const f = [], only = opt('only') // e.g. --only 0,6 for the hero and the bunny
await P.setViewportSize({ width: 480, height: 480 }); await P.waitForTimeout(500)
await P.evaluate(() => { const mine = new Set(__line.rigs.map(r => r.root)); for (const o of __game.ctx.space.scene.children) if (!mine.has(o) && !o.isLight) { let keep = false; o.traverse(q => { if (q.isLight || /sky/i.test(q.name)) keep = true }); if (!keep) o.visible = false } })
for (let i = 0; i < n; i++) {
  if (only && !only.split(',').includes(String(i))) continue
  await P.evaluate(i => {
    const G = __game, { rigs } = __line, r = rigs[i], p = r.root.position, s = r.root.scale.y || 1, k0 = r.height, y = p.y + k0 * 0.72
    rigs.forEach((q, k) => { q.root.visible = k === i }); r.lookAt(null)
    G.setCam([p.x + 0.28 * k0, y + 0.05, p.z + 1.05 * k0, p.x, y, p.z]); r.update(0.05, { speed: 0, grounded: true }); G.render(); G.render()
  }, i)
  await P.waitForTimeout(60); const o = `.shots/_f${i}.jpg`; await P.screenshot({ path: o, type: 'jpeg', quality: 90 }); f.push(o)
}
execFileSync('montage', [...f, '-tile', '4x', '-geometry', '+3+3', `.shots/${out}-faces.jpg`])
console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).join('\n') || 'no errors'); await g.close()
