import { open } from './lib.mjs'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const out = process.argv[2] ?? '.shots/shore'; mkdirSync(out, { recursive: true })
const g = await open({ params: '&wide' }), { page } = g, step = async s => { await page.evaluate(s => { for (let i = 0; i < s * 20; i++) window.__game.step(0.05) }, s); await page.evaluate(() => window.__game.render()) }
console.log(page.url(), await page.evaluate(async () => { window.H = await import('/src/gather/shore.ts'); window.E = await import('/src/gather/seams.ts'); window.__game.setCam?.(null); document.head.insertAdjacentHTML('beforeend', '<style>#ui{opacity:0!important}</style>'); const n = {}; for (const f of window.H.shoreList) n[f.kind] = (n[f.kind] ?? 0) + 1; return JSON.stringify([n, window.E.seamList.filter(s => s.gem === 'carnelian').map(s => [s.x | 0, s.y.toFixed(1), s.z | 0])]) }))
const banks = await page.evaluate(async () => {
  const { isClear } = await import('/src/world/flora/api.ts')
  const { all } = await import('/src/world/flora/scatter.ts')
  const { theStand } = await import('/src/world/flora/place.ts')
  const { UPPER_WATER, heightAt, waterAt } = await import('/src/world/layout.ts')
  const { waterMeshes } = await import('/src/world/water.ts')
  const salt = window.H.shoreList.filter(f => f.kind === 'salt')
  const { trees, saplings } = theStand()
  const deep = (x, z, y = heightAt(x, z)) => waterAt(x, z) === UPPER_WATER && y < UPPER_WATER - .3
  let submerged = [...trees, ...saplings].filter(t => deep(t.x, t.z)).length
  for (const s of all) if (/^(sapling|bush)/.test(s.name)) {
    const a = s.data
    for (let i = 0; i < a.length; i += 8) if (a[i + 3] > 0 && a[i + 1] > 20 && deep(a[i], a[i + 2], a[i + 1])) submerged++
  }
  // The sheet used to stop short of the east bank above Veil Falls.
  const { Raycaster, Vector3 } = window.__game.THREE
  const sheet = waterMeshes.find(m => m.material.name === 'water' + UPPER_WATER)
  const covered = [143, 145, 147, 149, 151, 153].every(x => {
    const ray = new Raycaster(new Vector3(x, UPPER_WATER + 1, -131), new Vector3(0, -1, 0))
    return ray.intersectObject(sheet, false).length > 0
  })
  return { saltClear: salt.length > 0 && salt.every(f => isClear(f.x, f.z)), submerged, covered }
})
for (const k of ['salt', 'glass', 'oyster']) {
  const ok = await page.evaluate(k => { const c = window.__game.ctx, f = k === 'carnelian' ? window.E.seamList.find(s => s.gem === k) : window.H.shoreList.filter(f => f.kind === k)[k === 'oyster' ? 0 : 3]; if (!f) return false; c.clock.hour = 10; const R = k === 'carnelian' ? 3 : 1.5, a = 2.6; c.player.teleport(f.x + Math.sin(a) * R * 2, f.z + Math.cos(a) * R * 2, a + Math.PI); c.cam.yaw = a; const V = c.player.position.constructor; window.F = f; window.V3 = V; c.cam.focus({ position: new V(f.x + Math.sin(a + 0.5) * R, f.y + R * 0.75, f.z + Math.cos(a + 0.5) * R), target: new V(f.x, f.y + 0.15 * R / 1.5, f.z), fov: 42 }); return true }, k); if (!ok) { console.log('none', k); continue }
  await step(2.6); await page.screenshot({ path: `${out}/${k}.png` }); await page.evaluate(() => window.__game.ctx.cam.focus(null)); if (k === 'oyster') { await step(2); await page.screenshot({ path: `${out}/${k}-play.png` }) }
}
// each kind is picked, and gives what it should
for (const k of ['oyster', 'glass', 'salt', 'samphire']) { const r = await page.evaluate(async k => { const c = window.__game.ctx, f = window.H.shoreList.filter(f => f.kind === k && f.y > -1.2)[1], ids = ['pearl', 'seaglass', 'shell', 'sea-salt', 'samphire'], n = () => ids.map(i => c.inventory.count(i)).join(); c.player.teleport(f.x + 0.8, f.z, -Math.PI / 2); for (let i = 0; i < 30; i++) window.__game.step(0.05); const a = n(), it = [...c.interactables].filter(i => i.space === 'world' && Math.hypot(i.position.x - f.x, i.position.z - f.z) < 0.3)[0], p = it?.prompt(); it?.interact(); for (let i = 0; i < 80; i++) window.__game.step(0.05); return [k, p, a, n(), f.back] }, k); console.log(JSON.stringify(r)) }
console.log((g.logs ?? []).slice(0, 5)); for (const id of ['pearl', 'seaglass', 'carnelian', 'shell', 'sea-salt', 'samphire']) { const u = await page.evaluate(async id => { const i = window.__game.ctx.items.icon(id); return typeof i === 'string' ? i : await i }, id); if (u?.startsWith?.('data:')) (await import('node:fs')).writeFileSync(`${out}/i-${id}.png`, Buffer.from(u.split(',')[1], 'base64')); else console.log(id, String(u).slice(0, 60)) }
await g.close()
assert.deepEqual(banks, { saltClear: true, submerged: 0, covered: true })
