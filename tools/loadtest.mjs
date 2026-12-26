// The loading screen (src/load), on the built game. node tools/loadtest.mjs [folder for pictures]
// It must stand before the script has come, move while the page is held, say what fails, and not make loading longer.
import { createRequire } from 'node:module'; import { build, preview } from 'vite'; import { gzipSync } from 'node:zlib'; import { readFileSync, existsSync } from 'node:fs'
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright') } catch { pw = (await import('playwright')).default }
const pics = process.argv[2]; let bad = 0; const ok = (c, t, v = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', t, typeof v === 'string' ? v : JSON.stringify(v)) }
const out = '.shots/loaddist'; await build({ logLevel: 'error', build: { outDir: out, emptyOutDir: true } })
const s = await preview({ build: { outDir: out }, preview: { port: 5398 }, logLevel: 'error' }), URL0 = 'http://localhost:5398/', b = await pw.chromium.launch()
const zip = gzipSync(readFileSync(out + '/index.html')).length; ok(zip < 40000, 'the page itself is under 40 KB zipped', String(zip))

// every tip: true sources, no two alike, short enough
const tips = JSON.parse(readFileSync('src/load/tips.json', 'utf8')), ids = new Set(tips.map(t => t.id))
ok(ids.size === tips.length && tips.length >= 60, 'at least sixty tips, none twice', String(tips.length)); ok(tips.every(t => t.t.length <= 95 && !/[!—]/.test(t.t)), 'short and quiet'); ok(tips.every(t => existsSync(t.src.split(':')[0])), 'each names the file that proves it')

const page = async (o = {}) => { const p = await b.newPage({ viewport: { width: o.w ?? 1280, height: o.h ?? 720 } }); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); if (o.save) await p.addInitScript(v => { if (!localStorage['mosswick-save-1']) localStorage['mosswick-save-1'] = v }, JSON.stringify(o.save)); return p }
{ // a slow line: the picture is there, the tips change, before one byte of the script
  const p = await page(); await p.route('**/assets/*.js', () => {}); await p.goto(URL0, { waitUntil: 'commit' }); await p.waitForTimeout(1500)
  const paint = await p.evaluate(() => performance.getEntriesByType('paint').find(e => e.name === 'first-contentful-paint')?.startTime); ok(paint > 0 && paint < 1500, 'it stands before the script', `${paint?.toFixed()} ms`)
  const tip = () => p.evaluate(() => window.__load.last), a = await tip(); ok(!!a, 'with a tip', a); await p.keyboard.press('Space'); const c = await tip(); ok(c && c !== a, 'a key brings another', c); await p.mouse.click(300, 300); const d = await tip(); ok(d !== c, 'so does a click', d)
  const seen = [a, c, d]; for (let i = 0; i < 30; i++) { await p.keyboard.press('Space'); seen.push(await tip()) } ok(new Set(seen).size === seen.length, 'none twice until all have been seen', String(seen.length)); await p.close() }
{ // somebody new is the red panda, with nothing before their paws, in every shape of window; with a gamepad the tips name its buttons
  for (const [w, h] of [[1280, 720], [390, 844], [844, 390]]) { const p = await page({ w, h }); await p.route('**/assets/*.js', () => {}); await p.goto(URL0, { waitUntil: 'commit' }); await p.waitForTimeout(500)
    const v = await p.evaluate(() => { const r = document.getElementById('loading').shadowRoot, h = r.querySelector('.hero').getBoundingClientRect(), low = [...r.querySelectorAll('.f')].filter(e => { const q = e.getBoundingClientRect(), x = q.x + q.width / 2; return x > h.x && x < h.right }); return { stripes: /M-62 -4/.test(r.querySelector('.hero').innerHTML), low: low.length > 0 && low.every(e => e.classList.contains('low')), whole: h.x + h.width * .5 > 0 && h.right - innerWidth < h.width * .1 } }); ok(v.stripes && v.low && v.whole, `${w} by ${h}: the red panda, whole, flowers low`, v); await p.close() }
  const p = await page(); await p.addInitScript(() => { localStorage['mosswick-pad'] = '1' }); await p.route('**/assets/*.js', () => {}); await p.goto(URL0, { waitUntil: 'commit' }); await p.waitForTimeout(500); const all = []; for (let i = 0; i < 90; i++) { all.push(await p.evaluate(() => window.__load.last)); await p.keyboard.press('Space') }
  const keys = new Set(all.flatMap(t => [...t.matchAll(/<kbd>(.*?)<\/kbd>/g)].map(m => m[1]))); ok(keys.size > 5 && [...keys].every(k => /^(A|B|X|Y|LB|RB|LT|RT|Up|Down|Left|Right|Back|Start)$/.test(k)), 'with a gamepad, only its buttons', [...keys].join(' ')); await p.close() }
{ const p = await page(); await p.route('**/assets/*.js', r => r.abort()); await p.goto(URL0); await p.waitForTimeout(800); const t = await p.locator('.tip').innerText(); ok(/did not arrive/.test(t) && await p.locator('#loading button').isVisible(), 'a broken line is told, with a way to try again', t); await p.close() }
{ // the whole way in, as a player has it
  const p = await page({ w: 1280, h: 720 }); await p.goto(URL0 + '?q=low', { waitUntil: 'commit' }); const t0 = Date.now(), at = {}; let last = ''
  const flowers = [], stages = new Set(); while (!(await p.evaluate(() => !!window.__ready).catch(() => false)) && Date.now() - t0 < 200000) {
    const v = await p.evaluate(() => { const r = document.getElementById('loading')?.shadowRoot; return r ? [r.querySelector('.say').textContent, r.querySelectorAll('.f.b.on').length] : null }); if (v) { flowers.push(v[1]); if (v[0] !== last) { last = v[0]; stages.add(v[0]); at[v[0]] = Date.now() - t0; if (pics && /Raising|ferns|neighbours|Bringing/.test(v[0])) await p.screenshot({ path: `${pics}/load-${stages.size}.png` }) } } await p.waitForTimeout(60) }
  ok(stages.size > 8, 'it says what is being made', [...stages].join(', ')); ok(flowers.every((f, i) => !i || f >= flowers[i - 1]) && flowers.at(-1) >= 18, 'the flowers only ever open', String(flowers.at(-1)))
  await p.waitForTimeout(2500); ok(await p.evaluate(() => !document.getElementById('loading')), 'it hands over and is gone', `${Date.now() - t0} ms`); ok(!p.errs.length, 'no errors', p.errs)
  const mine = await p.evaluate(() => JSON.parse(localStorage['mosswick-load'] ?? '{}')); ok(mine.terrain > 0 && mine.lod > 0, 'it remembers how long each step took here', { terrain: mine.terrain, lod: mine.lod }); await p.close() }
{ // without the third dimension
  const p = await page(); await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a) } }); await p.goto(URL0); await p.waitForTimeout(3000); const t = await p.locator('.tip').innerText().catch(() => ''); ok(/3D picture/.test(t), 'no WebGL is told in plain words', t); await p.close() }
await b.close(); await s.close(); console.log(bad ? `${bad} WRONG` : 'all well'); process.exit(bad ? 1 : 0)
