/* Opens every save in tools/saves (made by playing older builds, and one with everything) in today's build, on the normal page.
   Nothing may be lost: bag, purse, look, place, mended things, friends, beds, rooms and furniture. node tools/oldsaves.mjs [name] */
import { readdirSync, readFileSync } from 'node:fs'
import { launch, make, sleep } from './player.mjs'
const names = readdirSync(new URL('./saves', import.meta.url)).filter(f => f.endsWith('.json') && f.includes(process.argv[2] ?? '')); if (!process.argv.includes('nobuild')) await make()
let bad = 0; const g = await launch({ look: false, save: '{}' }), p = g.page, count = l => Array.isArray(l) ? l.length : l && typeof l === 'object' ? Object.keys(l).length : 0
for (const f of names) {
  const raw = readFileSync(new URL('./saves/' + f, import.meta.url), 'utf8'), A = JSON.parse(raw), fails = [], ok = (n, v, x) => { if (!v) fails.push(`${n}: ${JSON.stringify(x)}`) }
  await p.evaluate(s => { window.__nosave = true; localStorage.setItem('mosswick-save-1', s) }, raw); g.logs.length = 0; await g.reload(); await sleep(300)
  ok('the title offers to continue', /Continue/.test(await p.evaluate(() => document.querySelector('.title .li')?.textContent ?? '')), 'no'); await p.evaluate(() => { window.__far = 0; const f = () => { const c = __game.ctx; if (!__ui.title.on && !document.getElementById('fade').classList.contains('on')) __far = Math.max(__far, c.cam.camera.position.distanceTo(c.player.position)); requestAnimationFrame(f) }; f() })
  await g.begin(); await sleep(1500); { const far = await p.evaluate(() => __far); ok('no flight across the valley on the way in', far > 0 && far < 16, `the camera is seen ${far.toFixed(0)} m from the player`) }
  const B = JSON.parse(await g.save()), now = await p.evaluate(() => ({ petals: __game.ctx.inventory.petals, bag: Object.fromEntries(__game.ctx.inventory.all().map(i => [i.id, i.n])), unknown: __game.ctx.inventory.all().filter(i => !__game.ctx.items.has(i.id)).map(i => i.id), at: __game.ctx.player.position.toArray() }))
  const inv = A.inventory, had = Object.fromEntries((inv.items ?? inv.i ?? Object.entries(inv).find(([, v]) => v && typeof v === 'object')?.[1] ?? []).map?.(e => Array.isArray(e) ? e : [e.id, e.n]) ?? Object.entries(inv.items ?? inv.i ?? {}))
  ok('the bag was read by this test', count(had) > 5, Object.keys(inv)); ok('things gone from the bag', Object.keys(had).every(k => (now.bag[k] ?? 0) >= had[k]), Object.keys(had).filter(k => (now.bag[k] ?? 0) < had[k]).map(k => [k, had[k], now.bag[k] ?? 0]))
  ok('things nobody knows', !now.unknown.length, now.unknown); const purse = inv.petals ?? inv.p; ok('the purse', now.petals === purse, [purse, now.petals])
  ok('mended', Object.keys(A.valley ?? {}).every(k => k in B.valley), [A.valley, B.valley]); ok('the look', !A.player?.look || A.player.look.species === B.player.look.species, B.player?.look)
  if (A.player?.in === 'world') ok('the place', Math.hypot(now.at[0] - A.player.x, now.at[2] - A.player.z) < 2.5, [A.player, now.at])
  for (const k in A.garden?.owned ?? {}) if (A.garden.owned[k]) ok('a bed', B.garden.owned[k], k); for (const s of Object.keys(A)) ok('a whole part of the save', s in B, s)
  const pets = x => Object.values(x.shop?.people ?? {}).filter(q => q.met).length; ok('friends', pets(B) >= pets(A), [pets(A), pets(B)]); ok('the workbox', (B.shop?.opening ?? 0) >= (A.shop?.opening ?? 0), B.shop?.opening)
  const chairs = x => { let n = 0; const w = (v, d) => { if (!v || typeof v !== 'object' || d > 6) return; if (!Array.isArray(v) && typeof v.id === 'string' && 'x' in v && 'z' in v) n++; for (const q of Object.values(v)) w(q, d + 1) }; w(x.house, 0); return n }; ok('furniture', chairs(B) >= chairs(A), [chairs(A), chairs(B)]); ok('rooms', count(B.house?.owned) >= count(A.house?.owned), [A.house?.owned, B.house?.owned])
  for (const l of new Set(g.logs)) ok('error', false, l.slice(0, 400)); bad += fails.length; console.log(fails.length ? `FAIL ${f}\n  ${fails.join('\n  ')}` : `ok   ${f}: ${count(had)} kinds of things, ${chairs(A)} pieces of furniture, ${pets(A)} friends`)
}
await g.close(); process.exit(bad || !names.length ? 1 : 0)
