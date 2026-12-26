/* node src/fish/dev/sheet.mjs out ["?id=fish-perch&yaw=0.6"] [w] [h]: pictures of the fish without starting the game */
import { createServer } from 'vite'
import { createRequire } from 'node:module'
const pw = createRequire('/opt/node22/lib/node_modules/')('playwright'), [out, q = '', w = 1600, h = 900] = process.argv.slice(2)
const s = await createServer({ logLevel: 'error', cacheDir: '/tmp/fish-vite', server: { port: 0, host: '127.0.0.1', hmr: false } }); await s.listen()
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +w, height: +h } })
p.on('console', m => m.type() !== 'debug' && console.log(m.text())); p.on('pageerror', e => console.log('error', e.message))
await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/src/fish/dev/${process.env.PAGE ?? 'fish'}.html${q}`); await p.waitForFunction('window.__ready===true', null, { timeout: 90000 }); await p.screenshot({ path: `.shots/${out}.jpg`, type: 'jpeg', quality: 92 }); await b.close(); await s.close()
