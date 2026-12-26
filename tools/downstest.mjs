// The Saltings' downs: something every 40 m along the roads, nothing inside a body, each kind picked by its own prompt and giving what it should, and still picked after a reload.
import { open } from './lib.mjs'
const g = await open({ w: 480, h: 270, q: 'low', params: '&wide' }), { page } = g; let bad = 0
const ok = (name, v, note = '') => { console.log(`${v ? 'ok  ' : 'FAIL'} ${name} ${note}`); if (!v) bad++ }
const r = await page.evaluate(async () => {
  const c = window.__game.ctx, go = n => { for (let i = 0; i < n; i++) window.__game.step(0.05) }, { shoreList: L } = await import('/src/gather/shore.ts'), { ROADS } = await import('/src/world/wide/plan.ts'), { curve } = await import('/src/world/maths.ts'), { landAt } = await import('/src/world/lands.ts'), { keptFree } = await import('/src/gather/downs.ts'), { soilAt } = await import('/src/world/wide/soil.ts')
  const D = L.filter(f => ['ring', 'flint', 'feather', 'berry'].includes(f.kind)), o = { n: D.length, gaps: [], walked: 0, got: {}, inside: [], free: [] }, w = {}
  for (const road of ROADS) { if (!/salt/.test(road.id)) continue; let gap = 0, worst = 0, where = ''; const pts = curve(road.pts); for (let i = 1; i < pts.length; i++) { const [x, z] = pts[i], l = Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]), s = soilAt(x, z); landAt(x, z, w); if (Math.max(Math.abs(x), Math.abs(z)) < 262 || !(w.saltings > 0.6) || s.site > 0.3 || s.above < 1.2) { gap = 0; continue } o.walked += l; gap = D.some(f => Math.hypot(f.x - x, f.z - z) < 12) ? 0 : gap + l; if (gap > worst) { worst = gap; where = `${x.toFixed()},${z.toFixed()}` } } o.gaps.push([road.id, Math.round(worst), where]) }
  o.free = D.filter(f => keptFree(f.x, f.z)).map(f => f.key)
  for (const f of D) for (const b of c.spaces.world.colliders) if (Math.hypot(b.x - f.x, b.z - f.z) < (b.r ?? 0)) o.inside.push(`${f.key} ${f.x.toFixed()},${f.z.toFixed()}`)
  c.clock.hour = 10; const want = { ring: ['field-mushroom'], flint: ['flint', 'quartz', 'shepherds-crown'], feather: ['lark-feather'], berry: ['strawberry'] }
  for (const k in want) { let f, it; for (f of D.filter(f => f.kind === k)) { c.player.teleport(f.x + 0.8, f.z, -Math.PI / 2); go(30); it = [...c.interactables].find(i => i.space === 'world' && Math.hypot(i.position.x - f.x, i.position.z - f.z) < 0.1 && i.prompt()); if (it) break } const n = () => want[k].reduce((s, i) => s + c.inventory.count(i), 0), a = n(), p = it?.prompt(); it?.interact(); it?.interact() /* twice at once gives once */; go(100); o.got[k] = [p, n() - a, f.key, !![...c.interactables].find(i => i.space === 'world' && Math.hypot(i.position.x - f.x, i.position.z - f.z) < 0.1 && i.prompt())] }
  return o
})
ok('finds on the downs', r.n > 120, r.n); ok('no road empty for 45 m', r.walked > 600 && r.gaps.every(q => q[1] <= 45), `over ${Math.round(r.walked)} m of road, longest ${JSON.stringify(r.gaps.sort((a, b) => b[1] - a[1])[0])}`); ok('giant, sledge runs, fold, pond and walls left free', !r.free.length, r.free.join(' ')); ok('nothing inside a body', !r.inside.length, r.inside.join(' '))
for (const [k, [p, n, , again]] of Object.entries(r.got)) ok(`${k}: "${p}"`, p && n === { ring: 2, flint: 1, feather: 1, berry: 3 }[k] && !again, `gave ${n}${again ? ', still offers' : ''}`)
await page.evaluate(() => { const S = window.__game.ctx.save, d = S.peek('shore'); S.put('shore', []); S.put('shore', JSON.parse(JSON.stringify(d))) }) // as a reload does it
const saved = await page.evaluate(async keys => { const { shoreList: L } = await import('/src/gather/shore.ts'); return L.filter(f => keys.includes(f.key)).every(f => f.back > window.__game.ctx.clock.day) }, Object.values(r.got).map(q => q[2])); ok('each knows the day it comes back', saved)
ok('no errors', !g.logs.some(l => /^error|pageerror/.test(l)), g.logs.filter(l => /rror/.test(l)).slice(0, 3).join(' | '))
await g.close(); process.exit(bad ? 1 : 0)
