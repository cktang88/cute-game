/* Screenshot of any dev page served by vite: node tools/page.mjs '/src/shop/dev/gallery.html?ids=...' out [w h] */
import { createServer } from 'vite'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const pw = createRequire('/opt/node22/lib/node_modules/')('playwright'), [path, out, w = 1360, h = 1020] = process.argv.slice(2); mkdirSync('.shots', { recursive: true })
const s = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await s.listen()
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +w, height: +h } })
p.on('console', m => /error|warn/.test(m.type()) && !/GL Driver/.test(m.text()) && console.log(m.text())); p.on('pageerror', e => { console.log(e.message); process.exit(1) })
await p.goto(`http://127.0.0.1:${s.httpServer.address().port}${path}`); await p.waitForFunction('window.__ready===true', null, { timeout: 40000 }); await p.screenshot({ path: `.shots/${out}.jpg`, type: 'jpeg', quality: 90 }); await b.close(); await s.close(); console.log(`.shots/${out}.jpg`)
