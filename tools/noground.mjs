// The ground outside the valley cannot be fetched: the game must start with the valley alone. Usage: node tools/noground.mjs (after npx vite build)
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')
const s = spawn('npx', ['vite', 'preview', '--port', '5197', '--strictPort', '--host', '127.0.0.1'], { detached: true, stdio: 'ignore' }); for (let i = 0; i < 90; i++) { try { await fetch('http://127.0.0.1:5197/'); break } catch { await new Promise(r => setTimeout(r, 500)) } }
let code = 1
try {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }), errs = []
  p.on('pageerror', e => errs.push(e.message)); await p.route('**/*.bin', r => r.fulfill({ status: 404, body: '' }))
  await p.goto('http://127.0.0.1:5197/?test&fresh&q=low'); await p.waitForFunction('window.__ready && sessionStorage.getItem("mosswick-no-wide")', null, { timeout: 90000 })
  const y = await p.evaluate(() => { const g = window.__game; g.step(1 / 30); return g.ctx.player.position.y })
  code = Number.isFinite(y) && !errs.length ? 0 : 1; console.log(code ? 'FAIL' : 'ok  ', 'starts without the outer ground, y', y, errs.join(' | ')); await b.close()
} catch (e) { console.log('FAIL', e.message) }
try { process.kill(-s.pid) } catch { /* it never started, or is gone */ } process.exit(code)
