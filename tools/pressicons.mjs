/* Presses the printed picture of everything one can own and writes them to public/pictures.json, which the built game loads.
   Run after things were added or their models changed, on a fresh build:   npx vite build && node tools/pressicons.mjs [dist] && npx vite build
   In development nothing is read from there: pictures are pressed anew each time. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { launch } from './player.mjs'
const dist = process.argv[2] ?? 'dist', out = 'public/pictures.json', g = await launch({ dist, w: 480, h: 270, look: true, params: '&press=1' }), p = g.page
await p.evaluate(() => { window.__draw = true; window.__frozen = true })
const ids = await p.evaluate(() => __game.ctx.items.list().map(d => d.id)), all = {}; let none = []
for (let i = 0; i < ids.length; i += 6) Object.assign(all, await p.evaluate(l => Promise.all(l.map(async id => { try { const u = __game.ctx.items.icon(id); if (!u.startsWith('data:image/png')) return [id, u]; const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return [id, c.toDataURL('image/webp', 0.8)] } catch (e) { return [id, ''] } })).then(Object.fromEntries), ids.slice(i, i + 6)))
for (const id of ids) if (!all[id]) { none.push(id); delete all[id] }
const was = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {}, text = JSON.stringify(all).replace(/","/g, '",\n"')
writeFileSync(out, text); console.log(`${Object.keys(all).length} pictures, ${(text.length / 1e6).toFixed(2)} MB, ${Object.keys(all).filter(k => was[k] !== all[k]).length} new or changed${none.length ? ', none for ' + none.join(' ') : ''}`); console.log(g.logs.slice(0, 3).join('\n') || 'no errors'); process.exit(0)
