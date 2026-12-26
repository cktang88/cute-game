/* Does the page keep eating memory? One long game on the normal page: walking, picking, panels, the house, back again, and what the page holds after each lap.
   node tools/memory.mjs [laps=8] [save=tools/saves/rich.json] [dist=folder nobuild=1]     a lap takes about 40 s; js: what scripts hold after tidying up, process: the whole renderer
   Fails when the scripts' share still grows by more than 3 MB in each of the last four laps. */
import { readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { launch, make, sleep } from './player.mjs'
const o = Object.fromEntries(process.argv.slice(2).map(a => a.split(/=(.*)/s).slice(0, 2))); if (o.save) o.save = readFileSync(o.save, 'utf8'); if (!o.nobuild) await make()
const g = await launch({ look: false, ...o }), p = g.page, KB = p.keyboard, cdp = await p.context().newCDPSession(p), rows = []; await g.begin(); for (let i = 0; i < 40 && !o.save && !await p.evaluate(() => __game.ctx.ui.openPanel); i++) await sleep(500); await KB.press('Escape'); await cdp.send('HeapProfiler.enable')
const { processInfo } = await (await p.context().browser().newBrowserCDPSession()).send('SystemInfo.getProcessInfo'), pid = processInfo.filter(q => q.type === 'renderer').map(q => q.id)
const close = async () => { for (let i = 0; i < 12 && await p.evaluate(() => __game.ctx.ui.openPanel || __ui.talk.active); i++) { const n = await p.locator('.dlg.on .opt').count(); await KB.press(n ? '1' : 'Escape', { delay: 60 }); await sleep(450) } }
for (let lap = 1; lap <= +(o.laps ?? 8); lap++) {
  for (const [x, z] of [[-20, 75], [92, 112], [47, -58], [-130, 60], [-36, -176], [160, 125]]) { await close(); await p.evaluate(([x, z]) => __game.ctx.player.teleport(x, z, 0), [x, z]); await sleep(600); await KB.down('w'); await sleep(1500); await KB.up('w'); await KB.press('e', { delay: 60 }); await sleep(900) }
  for (const k of ['i', 'j', 'm', 'h', 'l']) { await close(); await KB.press(k, { delay: 60 }); await sleep(900); for (let i = 0; i < 3; i++) await p.locator('.panel [role=tab]').nth(i + lap % 3).click({ timeout: 400 }).catch(() => {}) }
  await close(); await p.evaluate(() => __game.ctx.enter('house', 0, 0)); await sleep(2500); await close(); await p.evaluate(() => __game.ctx.enter('world', -4, 76)); await sleep(2500)
  await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); const { usedSize } = await cdp.send('Runtime.getHeapUsage'), mb = pid.map(q => { try { return +execSync(`ps -o rss= -p ${q}`) / 1024 } catch { return 0 } }).reduce((a, b) => a + b, 0)
  rows.push(usedSize / 1e6); console.log(`lap ${lap}: js ${(usedSize / 1e6).toFixed(0)} MB, process ${mb.toFixed(0)} MB, ${await p.evaluate(() => document.querySelectorAll('*').length)} elements`)
}
const d = rows.slice(1).map((v, i) => v - rows[i]).slice(-4), bad = d.length === 4 && d.every(v => v > 3); console.log(bad ? `FAIL still growing: +${d.map(v => v.toFixed(0)).join(', +')} MB` : 'levels off'); await g.close(); process.exit(bad ? 1 : 0)
