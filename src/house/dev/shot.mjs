import { createServer } from 'vite'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const pw = createRequire('/opt/node22/lib/node_modules/')('playwright'), a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1] }
const shots = JSON.parse(a[0]); mkdirSync('.shots', { recursive: true })
const s = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await s.listen()
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await b.newPage({ viewport: { width: +opt('w', 960), height: +opt('h', 540) } }), logs = []
page.on('console', m => logs.push(m.type() + ': ' + m.text())); page.on('pageerror', e => logs.push('pageerror: ' + e.stack)); const T = Date.now(); let die; const dead = new Promise((_, n) => { die = n }); dead.catch(() => {}); page.on('response', r => { if (r.status() >= 500) die(new Error('500 ' + r.url())) }); page.on('pageerror', e => die(e))
await page.goto(`http://127.0.0.1:${s.httpServer.address().port}/src/house/dev/index.html?q=${opt('q', 'medium')}`)
await Promise.race([dead, page.waitForFunction('window.__ready===true', null, { timeout: 50000 })]).catch(e => { console.log(e.message, logs.join('\n').slice(0, 6000)); process.exit(1) }); console.log('boot', Date.now() - T)
for (const s of shots) { const t = Date.now(); const r = await page.evaluate(async s => { const G = __game, c = G.ctx; if (s.time !== undefined) c.clock.hour = s.time; if (s.tp) c.player.teleport(...s.tp); if (s.orbit) { c.cam.yaw = s.orbit[0]; c.cam.pitch = s.orbit[1]; c.cam.distance = s.orbit[2] } G.setCam(s.cam ?? null); let r; if (s.eval) r = await (0, eval)(`(async()=>{${s.eval}})()`); G.step(s.step ?? 0.4, s.dt ?? 0.1); document.getElementById('ui').style.display = s.hud ? '' : 'none'; if (s.out) { G.render() } const i = c.renderer.info.render; return [r, i.calls, i.triangles] }, s); if (s.out) await page.screenshot({ path: `.shots/${s.out}.jpg`, type: 'jpeg', quality: 88 }); console.log(s.out ?? '-', Date.now() - t + 'ms', JSON.stringify(r)) }
console.log(logs.filter(l => a.includes('--verbose') || /^(error|pageerror|warn)/.test(l) && !/GL Driver/.test(l)).join('\n').slice(0, 5000) || 'no errors'); await b.close(); await s.close()
