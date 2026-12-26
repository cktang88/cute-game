import { createServer } from 'vite'
import { createRequire } from 'node:module'
const require = createRequire('/opt/node22/lib/node_modules/')
let pw; try { pw = require('playwright') } catch { pw = (await import('playwright')).default }
/** PARAMS="&wide" before any tool adds to the address. */
/** Opens the game headless in test mode (no loop; you step it). Returns { page, logs, close }. */
export async function open({ w = 1280, h = 720, q = 'high', scale = 1, params = '', touch = false, init = null } = {}) {
  const server = await createServer({ logLevel: 'error', cacheDir: `/tmp/mosswick-vite${process.cwd().replace(/\W/g, '-')}`, /* a second checkout that shares node_modules must not share this */ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await server.listen()
  const url = `http://127.0.0.1:${server.httpServer.address().port}/?test=1&fresh=1&q=${q}${params}${process.env.PARAMS ?? ""}`
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale, hasTouch: touch, isMobile: touch }), logs = []
  page.on('console', m => logs.push(`${m.type()}: ${m.text()}`)); page.on('pageerror', e => logs.push(`pageerror: ${e.message}`))
  let again = false; page.on('response', r => { if (r.status() === 504 && !again) { again = true; logs.length = 0; setTimeout(() => page.reload().catch(() => {}), 1500) } }) // the first start after new packages: the server has bundled them meanwhile
  if (init) await page.addInitScript(init); /* runs in the page before the game */ await page.goto(url); await page.waitForFunction('window.__ready===true', null, { timeout: 240000 }).catch(e => { console.log(logs.join('\n')); throw e })
  return { page, logs, close: async () => { await browser.close(); await server.close() } }
}
