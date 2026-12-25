/** Which starting pieces overlap, leave their room or do not exist, per house. node src/house/dev/check.mjs */
import { createServer } from 'vite'
import { createRequire } from 'node:module'
const pw = createRequire('/opt/node22/lib/node_modules/')('playwright'), s = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await s.listen()
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.stack))
await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/src/house/dev/index.html?test=1&q=low`); await p.waitForFunction('window.__ready===true', null, { timeout: 50000 })
for (const id of ['bramble', 'fernery', 'stillwater', 'hollow']) console.log(id, await p.evaluate(id => { const H = __house; H.go(id); const its = H.home.items, out = []; for (const a of its) { const f = H.FURN.get(a.id); if (!['floor', 'wall', 'rug', 'ceiling'].includes(f.kind)) continue; const w = H.why?.(a); if (w) out.push(`${a.room}: ${a.id} @${a.x},${a.y},${a.z}: ${w}`) } return its.length + '\n  ' + out.join('\n  ') }, id))
await b.close(); await s.close()
