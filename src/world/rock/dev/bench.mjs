/* Pictures of the stone bench: node src/world/rock/dev/bench.mjs '[{"out":"a","do":"put(\"boulder0\",1,0,0,0)","from":[4,2,6],"to":[0,1,0]}]' */
import { createServer } from 'vite'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), shots = JSON.parse(process.argv[2]); mkdirSync('.shots', { recursive: true })
const s = await createServer({ logLevel: 'error', cacheDir: '/tmp/stone-bench-vite', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await s.listen()
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.on("console", m => { if (/error|warn/.test(m.type()) && !m.text().includes("GL Driver")) console.log(m.text().slice(0, 900)) }); p.on("pageerror", e => console.log(e.message))
await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/src/world/rock/dev/bench.html`); await p.waitForFunction('window.__ready', null, { timeout: 40000 })
for (const q of shots) { const t = await p.evaluate(q => { if (!q.keep) wipe(); (0, eval)(q.do ?? ''); look(q.from, q.to, q.fov); return tris() }, q); await p.screenshot({ path: `.shots/${q.out}.jpg`, type: 'jpeg', quality: 90 }); console.log(q.out, t, 'triangles') }
await b.close(); await s.close()
