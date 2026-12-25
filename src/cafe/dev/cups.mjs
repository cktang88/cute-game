/* node src/cafe/dev/cups.mjs out "heart,tulip,rosetta,swan" [n] [upto,upto..] ['[{"grow":0.4},{}]']   pours known patterns on the bare simulation and lays them side by side, two at a time */
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import { mkdirSync } from 'node:fs'
const pw = createRequire('/opt/node22/lib/node_modules/')('playwright'), [out = 'cups', pats = 'heart,tulip,rosetta,swan', n = '512', ups = '1', tune = '[{}]'] = process.argv.slice(2)
mkdirSync('.shots', { recursive: true }); const server = await createServer({ logLevel: 'error', cacheDir: '/tmp/mosswick-vite-cups', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await server.listen()
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const jobs = JSON.parse(tune).some(t => t.p) ? JSON.parse(tune).map(t => [t.p, 1, t.o]) : JSON.parse(tune).flatMap(t => pats.split(',').flatMap(p => ups.split(',').map(u => [p, u, t]))), files = jobs.map((_, i) => `.shots/_${out}-${i}.png`); let next = 0, t0 = Date.now()
await Promise.all([0, 1].map(async () => {
  const page = await b.newPage({ viewport: { width: +n, height: +n } }); page.on('console', m => /error|warn/.test(m.type()) && !/GPU stall/.test(m.text()) && console.log(m.text().slice(0, 900))); page.on('pageerror', e => console.log(e.message))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/src/cafe/dev/cup.html?n=${n}&hz=${process.env.HZ ?? 40}`); await page.waitForFunction('window.__ready', null, { timeout: 30000 })
  while (next < jobs.length) { const i = next++, [p, u, t] = jobs[i]; await page.evaluate(([p, u, t]) => run(p, +u, t), [p, u, t]); await page.screenshot({ path: files[i] }) }
}))
execFileSync('montage', [...files, '-tile', `${Math.min(4, files.length)}x`, '-geometry', '420x420+4+4', '-background', '#222', `.shots/${out}.jpg`]); console.log(files.length, 'cups', Date.now() - t0, 'ms'); await b.close(); await server.close()
