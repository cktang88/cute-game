/* Contact sheet of item icons: node tools/icons.mjs [out] [size] [filter-regex]  ->  .shots/<out>.png */
import { open } from './lib.mjs'
import { mkdirSync } from 'node:fs'
const [out = 'icons', size = '64', re = '^(?!perfect)'] = process.argv.slice(2), g = await open({ w: 1200, h: 800, q: 'low' }); mkdirSync('.shots', { recursive: true })
const r = await g.page.evaluate(([size, re]) => {
  const I = window.__game.ctx.items, d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:1200px;z-index:99;background:#21393a;display:flex;flex-wrap:wrap;gap:8px;padding:12px;color:#fff;font:11px sans-serif;text-align:center'; const T = []
  for (const x of I.list()) { if (!new RegExp(re).test(x.id)) continue; const t = performance.now(), u = I.icon(x.id); T.push(`${x.id} ${(performance.now() - t).toFixed(0)}`); const m = I.model(x.id); let n = 0; m.traverse(o => { if (o.geometry) n += (o.geometry.index?.count ?? 0) / 3 }); T[T.length - 1] += 'ms ' + n + 't'; d.insertAdjacentHTML('beforeend', `<div style="width:${+size + 8}px"><img src="${u}" width=${size} height=${size}><br>${x.id}</div>`) }
  document.body.append(d); document.getElementById('ui').style.display = 'none'; return T.join(', ')
}, [size, re])
await g.page.waitForTimeout(300); const h = await g.page.evaluate(() => document.body.lastElementChild.scrollHeight); await g.page.setViewportSize({ width: 1200, height: Math.max(300, Math.min(1900, h)) }); await g.page.screenshot({ path: `.shots/${out}.png` }); console.log(r); console.log(g.logs.filter(l => /error|warn/i.test(l)).slice(0, 8).join('\n').slice(0, 3000)); await g.close()
