/* Presses the printed picture of everything one can own and lays them on sheets in public/pictures/, which the built game loads.
   Run after things were added or their models changed, on a fresh build:   npx vite build && node tools/pressicons.mjs [dist] && npx vite build
   In development nothing is read from there: pictures are pressed anew each time. */
import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { launch } from './player.mjs'
const dist = process.argv[2] ?? 'dist', out = 'public/pictures', g = await launch({ dist, w: 480, h: 270, look: true, params: '&press=1' }), p = g.page
await p.evaluate(() => { window.__draw = true; window.__frozen = true })
const ids = await p.evaluate(() => __game.ctx.items.list().map(d => d.id)), S = 224, SIDE = 12, names = [], none = []
await p.evaluate(([S, SIDE]) => { window.__sheet = Object.assign(document.createElement('canvas'), { width: S * SIDE, height: S * SIDE }); window.__n = 0 }, [S, SIDE])
mkdirSync(out, { recursive: true }); for (const f of readdirSync(out)) if (/^\d+\.webp$|^names\.json$/.test(f)) unlinkSync(`${out}/${f}`)
let sheet = 0, kb = 0
const flush = async () => { const u = await p.evaluate(() => { const c = window.__sheet, u = c.toDataURL('image/webp', 0.82); c.getContext('2d').clearRect(0, 0, c.width, c.height); window.__n = 0; return u }), b = Buffer.from(u.split(',')[1], 'base64'); kb += b.length / 1024; writeFileSync(`${out}/${sheet++}.webp`, b) }
for (const id of ids) {
  const n = await p.evaluate(async ([id, S, SIDE]) => { try { const u = __game.ctx.items.icon(id); if (!u.startsWith('data:image/png')) return -1; const i = new Image(); i.src = u; await i.decode(); if (i.width !== S || i.height !== S) return -1; const n = window.__n++; window.__sheet.getContext('2d').drawImage(i, n % SIDE * S, Math.floor(n / SIDE) * S); return n } catch { return -1 } }, [id, S, SIDE])
  if (n < 0) { none.push(id); continue } names.push(id); if (n === SIDE * SIDE - 1) await flush()
}
if (names.length % (SIDE * SIDE)) await flush()
writeFileSync(`${out}/names.json`, JSON.stringify({ size: S, side: SIDE, sheets: sheet, names }))
console.log(`${names.length} pictures on ${sheet} sheets, ${kb | 0} KB; pressed in the game itself: ${none.join(' ') || 'none'}`); console.log(g.logs.slice(0, 3).join('\n') || 'no errors'); process.exit(0)
