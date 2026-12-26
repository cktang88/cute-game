/* The game opened again: what you chose to follow stays chosen, also beside a puzzle that has a lead of its own;
   and every page of the notes opens when things were first seen at three minutes to midnight, which is kept as hour 24.0.
   node tools/reopened.mjs [dist=folder of another build] [nobuild=1]     about a minute */
import { readFileSync } from 'node:fs'
import { launch, make, sleep } from './player.mjs'
const o = Object.fromEntries(process.argv.slice(2).map(a => a.split(/=(.*)/s).slice(0, 2))); if (!o.nobuild) await make()
const load = async (save, seconds = 4) => { const g = await launch({ look: false, ...o, w: 640, h: 360, save }); await g.begin(); await g.page.evaluate(() => { const S = __shop.S; if (!S.did.includes('hail')) S.did.push('hail') }); if (!save) { for (let i = 0; i < 40 && !await g.page.evaluate(() => __game.ctx.ui.openPanel); i++) await sleep(500) /* the mirror opens when it is ready */; await g.page.keyboard.press('Escape'); await sleep(800); await g.page.evaluate(() => __game.ctx.player.teleport(-36, -176, 0)) } await sleep(seconds * 1000); const s = JSON.parse(await g.save()); await g.close(); return s }
let bad = 0; const ok = (v, name, x) => { if (!v) bad++; console.log(`${v ? 'ok   ' : 'WRONG'} ${name}: ${x}`) }
const a = await load(null, 6); ok(a.leads.f === 'workbox', 'walking up to the Listening Stones leaves the story where it is', a.leads.f)
const b = await load(JSON.stringify({ ...a, leads: { ...a.leads, f: 'workbox', a: false, n: false } })); ok(b.leads.f === 'workbox', 'chosen, then opened again beside them', b.leads.f)
{ const old = readFileSync('tools/saves/rich.json', 'utf8').replace(/"(h|hour)":[\d.]+/g, (m, k) => `"${k}":24`), s = JSON.parse(old), was = JSON.parse(readFileSync('tools/saves/rich.json', 'utf8')); s.clock = was.clock
  const g = await launch({ look: false, ...o, save: JSON.stringify(s) }), p = g.page; await g.begin(); await sleep(1500); await p.keyboard.press('j'); await sleep(1500); const tabs = await p.locator('.panel [role=tab]').count(); let said = 0
  for (let i = 0; i < tabs; i++) { await p.locator('.panel [role=tab]').nth(i).click({ timeout: 3000 }).catch(() => {}); await sleep(500); const c = p.locator('.panel button:not([role=tab])'), n = Math.min(12, await c.count()); for (let k = 0; k < n; k++) { await c.nth(k).evaluate(e => e.click(), null, { timeout: 4000 }).catch(() => {}); await sleep(60); if (/day \d+, night/.test(await p.evaluate(() => document.querySelector('.panel')?.innerText.toLowerCase() ?? ''))) said++; if (await p.locator('.panel [role=tab]').count() !== tabs) { await p.keyboard.press('Escape'); await sleep(300); await p.keyboard.press('j'); await sleep(500) } } }
  ok(tabs > 3 && said > 0 && !g.logs.length, 'notes full of things first seen at 24.0', `${tabs} pages, night read ${said} times, ${g.logs.length} errors ${(g.logs[0] ?? '').slice(0, 200)}`); await g.close() }
process.exit(bad ? 1 : 0)
