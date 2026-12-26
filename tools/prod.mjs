/* Boots the production build in dist/ as a player would (no test mode) and reports errors. SITE=https://… looks at a page on the web instead. Writes .shots/prod.jpg. */
import { readdirSync } from 'node:fs'
import { preview } from 'vite'
import { createRequire } from 'node:module'
const pw = createRequire('/opt/node22/lib/node_modules/')('playwright')
const SITE = process.env.SITE, s = SITE ? null : await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(SITE && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}) })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), bad = []
p.on('console', m => m.type() === 'error' && bad.push(m.text())); p.on('pageerror', e => bad.push(e.message)); p.on('requestfailed', r => bad.push('failed ' + r.url()))
const t = Date.now(); await p.goto(`${SITE ?? `http://127.0.0.1:${s.httpServer.address().port}/`}?q=low${process.env.PARAMS ?? ""}`); await p.waitForFunction('window.__ready', null, { timeout: SITE ? 300000 : 90000 }); console.log('ready', Date.now() - t, 'ms')
if (await p.evaluate(() => sessionStorage.getItem('mosswick-no-wide'))) bad.push('the country outside the valley did not arrive')
const odd = readdirSync('dist', { recursive: true }).filter(f => /\.(bin|dat|wasm|glb|ktx2|hdr)$/.test(f)); if (odd.length) bad.push('hosts may hand these out as downloads only (use ?carried): ' + odd.join(', '))
await p.waitForTimeout(4000); await p.screenshot({ path: '.shots/prod.jpg', type: 'jpeg', timeout: 60000 }).catch(e => console.log('shot', e.message.slice(0, 80))); await p.keyboard.press('Backquote'); await p.waitForFunction(() => /fps/.test(document.getElementById('perf').textContent), null, { timeout: 40000 }).then(async () => console.log(await p.textContent('#perf')), () => bad.push('performance readout did not appear')); await p.screenshot({ path: '.shots/prod-perf.jpg', type: 'jpeg', timeout: 60000 }).catch(() => {}); console.log(bad.join('\n') || 'no errors'); await b.close(); process.exit(bad.length ? 1 : 0)
