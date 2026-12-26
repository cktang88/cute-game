/* The normal page, as somebody at home has it: title, live loop, real keys, real clocks, saves. Not test mode.
   Only the drawing is left out until a picture is wanted, so the game keeps real time on a machine without a graphics card.
   PICTURES: what the game bakes while loading (ground, clouds, light) must have been drawn, or the ground is black in every picture. So loading draws, unless launch({ look: false }):
   half the loading time, for tools that take no pictures; shot() refuses there. After loading only the frames of a picture are drawn.
   Used by tools/monkey.mjs and by hand:
   node tools/player.mjs serve 7801 [w=1280 h=720 fps=60 touch=1 save=file.json params=&wide]    then, as in play.mjs but in real time:
   node tools/player.mjs 7801 "begin; hold w 3; press e; click 640 400; tap .btn; state; shot a.jpg; save b.json; reload; js <expression>" */
import http from 'node:http'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { build, preview } from 'vite'
const require = createRequire('/opt/node22/lib/node_modules/')
let pw; try { pw = require('playwright') } catch { pw = (await import('playwright')).default }
export const DIST = `/tmp/mosswick-play${process.cwd().replace(/\W/g, '-')}`
/** A readable build: errors name the function they come from. */
export const make = (outDir = DIST) => build({ logLevel: 'error', build: { outDir, emptyOutDir: true, minify: false } })
export const sleep = ms => new Promise(r => setTimeout(r, ms))
/** Runs in the page before the game. */
const before = ({ save, settings, fps, look }) => {
  try { if (!sessionStorage.getItem('put')) { sessionStorage.setItem('put', '1'); if (save) localStorage.setItem('mosswick-save-1', save); if (settings) localStorage.setItem('mosswick-settings', JSON.stringify(settings)) } } catch { /* a page of its own */ }
  /* only the frames themselves are left out: what the game bakes on the card in between (clouds, light, ground) is always drawn, or later pictures show black ground and clouds cut off at the edge of a tile */
  window.__draw = look; window.__frozen = false; const bakes = gl => !window.__frame && window.__bakes !== false && gl === window.__game?.ctx.renderer.getContext()
  { let g; Object.defineProperty(window, '__game', { configurable: true, get: () => g, set: v => { g = v; const I = v?.ctx?.items; if (I && !I.drawn) { I.drawn = true; const f = I.icon.bind(I); I.icon = id => { const w = window.__draw; window.__draw = true; try { return f(id) } finally { window.__draw = w } } }
    const P = v?.ctx?.pipeline; if (P && !P.drawn) { P.drawn = true; const f = P.render.bind(P); P.render = (...a) => { const w = window.__draw, i = window.__frame; window.__frame = true; if (document.documentElement.classList.contains('house-snapping') && a[2] === 0.016) window.__draw = true; try { return f(...a) } finally { window.__draw = w; window.__frame = i } } } } }) } // a photograph is a picture too // pictures of things are made once and kept: made undrawn they stay empty
  /* the cup and the glass have a picture of their own, and the milk in it moves by being drawn: one small picture from another. Those small steps are always done, or the milk never shows (a blind player poured four cups of plain green) */
  /* a second renderer that is not in the page, or that is square for a moment, is taking a picture to keep (tiles, stickers, the cup from above): undrawn it stays black in every list afterwards */
  const keeps = gl => gl !== window.__game?.ctx.renderer.getContext() && window.__game && (!gl.canvas.isConnected || gl.canvas.width === gl.canvas.height)
  const sums = (gl, n) => { if (keeps(gl)) return true; if (n > 6 || gl === window.__game?.ctx.renderer.getContext() || !gl.getParameter(gl.FRAMEBUFFER_BINDING)) return false; const v = gl.getParameter(gl.VIEWPORT); return v[2] === v[3] || v[2] * v[3] <= 1 << 17 }
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__draw || bakes(this) || sums(this, n.startsWith('drawElements') ? a[1] : a[2])) f.apply(this, a) } }
  const more = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { const x = more.call(this, n), this_ = this; if (n === 'WEBGL_multi_draw' && x && !x.quiet) { x.quiet = true; for (const k of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) { const f = x[k]; x[k] = function (...a) { if (window.__draw || bakes(this_) || keeps(this_)) f.apply(x, a) } } } return x }
  const raf = window.requestAnimationFrame.bind(window); let last = 0, q = []
  window.requestAnimationFrame = f => { q.push(f); return 0 }
  const go = t => { raf(go); if (window.__frozen || t - last < 1000 / fps - 3) return; last = t; const r = q; q = []; for (const f of r) f(t) }; raf(go)
}
export async function launch({ w = 1280, h = 720, fps = 60, touch = false, save = null, settings = null, params = '', q = 'low', dist = DIST, /** false: nothing is drawn while loading, for tools that take no pictures */ look = true } = {}) {
  const server = await preview({ build: { outDir: dist }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), url = `http://127.0.0.1:${server.httpServer.address().port}/?q=${q}${params}`
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, hasTouch: touch, isMobile: touch }), logs = []
  page.on('console', m => { if (m.type() === 'error') logs.push(m.text()) }); page.on('pageerror', e => logs.push('pageerror ' + (e.stack ?? e.message).split('\n').slice(0, 4).join(' | ')))
  await page.addInitScript(before, { save, settings, fps: +fps, look: !!look })
  const ready = async () => {
    await page.waitForFunction('window.__ready===true', null, { timeout: 240000 })
    await page.evaluate(() => { window.__draw = false; // who holds the keys, and which sounds were never let go
      const c = __game.ctx, held = window.__locks = new Map(), sounds = window.__sounds = new Map(); let n = 0
      const lock = c.input.lock.bind(c.input); c.input.lock = r => { const k = ++n, un = lock(r); held.set(k, r); return () => { held.delete(k); un() } }
      if (!c.audio.held) return; /* a build from before */ const hold = c.audio.held.bind(c.audio); c.audio.held = s => { const k = ++n, x = hold(s), stop = x.stop?.bind(x); sounds.set(k, s); x.stop = () => { sounds.delete(k); stop?.() }; return x }
    })
  }
  await page.goto(url); await ready()
  const G = {
    page, logs, url,
    reload: async () => { await page.evaluate(() => { window.__frozen = false }); await page.reload(); await ready() },
    /** Past the title, whichever button it offers. In a new game the character maker is open from then on: whoever begins one closes it. */
    begin: async () => { await page.evaluate(() => document.querySelector('.title .li')?.click()); await page.waitForFunction(() => !__ui.title.on && (!__game.ctx.input.locked || [...__locks.values()].some(l => /mirror/.test(l)) || __game.ctx.ui.openPanel === 'mirror'), null, { timeout: 15000 }) },
    shot: async path => { if (!look) throw new Error('launched with look: false: the ground would be black. Leave that out to take pictures'); await page.evaluate(async () => { const f = window.__frozen; window.__frozen = true; window.__draw = true; for (let i = 0; i < 3; i++) __game.render(); window.__frozen = f }); await sleep(200); await page.screenshot({ path, type: 'jpeg', quality: 82, timeout: 90000 }); await page.evaluate(() => { window.__draw = false }) },
    save: () => page.evaluate(() => { __game.ctx.save.write(); return localStorage.getItem('mosswick-save-1') }),
    state: () => page.evaluate(() => {
      const c = __game.ctx, p = c.player.position, t = s => document.querySelector(s)?.textContent?.trim() || undefined
      return { at: [p.x, p.y, p.z].map(v => +v.toFixed(2)), yaw: +c.player.yaw.toFixed(2), is: c.player.state, space: c.space.id, day: c.clock.day, hour: +c.clock.hour.toFixed(2), panel: c.ui.openPanel, talk: __ui.talk.active || undefined, says: t('.dlg.on .who') && `${t('.dlg.on .who')}: ${t('.dlg.on .say')}`, opts: [...document.querySelectorAll('.dlg.on .opt')].map(e => e.textContent), locks: [...__locks.values()], sounds: [...__sounds.values()], carried: !!c.player.carried || undefined, petals: c.inventory.petals, prompt: document.querySelector('.prompt.on')?.textContent, toasts: [...document.querySelectorAll('.toast')].map(e => e.textContent.trim()), fps: undefined }
    }),
    close: async () => { await browser.close(); await server.close() },
  }
  return G
}
const [a, b, ...rest] = process.argv.slice(2)
if (import.meta.filename === process.argv[1]) {
  if (a !== 'serve') { const r = http.request({ port: +a, method: 'POST' }, s => { s.pipe(process.stdout); s.on('end', () => process.exit(0)) }); r.on('error', e => { console.log('no game there: ' + e.message); process.exit(1) }); r.end(b) }
  else {
    const o = Object.fromEntries(rest.map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)] })); if (o.save) o.save = readFileSync(o.save, 'utf8'); o.touch = !!o.touch; o.look = true; if (!o.nobuild) await make()
    const g = await launch(o), p = g.page, W = p.viewportSize(), freeze = v => p.evaluate(v => { window.__frozen = v }, v)
    const KEY = { esc: 'Escape', space: 'Space', shift: 'Shift', enter: 'Enter', tab: 'Tab', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }, key = k => KEY[k.toLowerCase()] ?? k.toLowerCase()
    const DO = {
      begin: () => g.begin(), reload: () => g.reload(), async state() { return JSON.stringify(await g.state()) }, shot: f => g.shot(f), async save(f) { writeFileSync(f, await g.save()) },
      async hold(k, s) { const ks = k.split('+').map(key); for (const q of ks) await p.keyboard.down(q); await sleep(+s * 1000); for (const q of ks) await p.keyboard.up(q) },
      async press(k) { await p.keyboard.press(key(k), { delay: 60 }); await sleep(250) }, async quick(...ks) { for (const k of ks) await p.keyboard.press(key(k)) },
      async look(x, y = 0) { const cx = W.width / 2, cy = W.height * 0.45; await p.mouse.move(cx, cy); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(cx + x * i / 8, cy + y * i / 8); await sleep(20) } await p.mouse.up(); await sleep(200) },
      /** on foot, by keys: straight there, running, round what is in the way */ async walk(x, z, near = 0.6) {
        let best = 1e9, stall = 0, side = 1, tries = 0, d = 0, a; await p.keyboard.down('w'); let run = false
        for (let i = 0; i < 1200; i++) {
          a = await p.evaluate(([x, z]) => { const c = __game.ctx, q = c.player.position; return { d: Math.hypot(x - q.x, z - q.z), way: Math.atan2(-(x - q.x), -(z - q.z)), x: q.x, z: q.z, locked: c.input.locked || !!c.ui.openPanel } }, [+x, +z]); d = a.d; if (d < +near || a.locked) break
          await p.evaluate(y => { __game.ctx.cam.yaw = y }, a.way); if (run !== d > 6) { run = d > 6; await p.keyboard[run ? 'down' : 'up']('Shift') }
          if (d < best - 0.15) { best = d; stall = 0 } else if (++stall > 14) { if (++tries > 6) break; await p.keyboard.down(side > 0 ? 'd' : 'a'); if (tries > 1) await p.keyboard.press('Space'); await sleep(500 + 250 * tries); await p.keyboard.up(side > 0 ? 'd' : 'a'); side = -side; stall = 0; best = 1e9 }
          await sleep(45)
        }
        await p.keyboard.up('Shift'); await p.keyboard.up('w'); await sleep(250); if (d > +near) return `did not get there: ${d.toFixed(1)} m short, at ${a.x.toFixed(1)}, ${a.z.toFixed(1)}${a.locked ? ', stopped by a panel or a talk' : ''}`
      },
      /** what one could do near here */ near: (m = 14) => p.evaluate(m => { const c = __game.ctx, q = c.player.position; return [...c.interactables].filter(i => i.space === c.space.id).map(i => [Math.hypot(i.position.x - q.x, i.position.z - q.z), i]).filter(([d]) => d < m).sort((a, b) => a[0] - b[0]).map(([d, i]) => { const t = i.prompt(); return t && `${d.toFixed(1)}m ${i.position.x.toFixed(1)},${i.position.z.toFixed(1)} ${t}${i.hold ? ` (${i.hold}s)` : ''}` }).filter(Boolean).slice(0, 24).join('\n') }, +m),
      /** walk to the nearest thing whose prompt has these words, and use it */ async use(...t) {
        const f = await p.evaluate(t => { const c = __game.ctx, q = c.player.position, l = [...c.interactables].filter(i => i.space === c.space.id && (i.prompt() ?? '').toLowerCase().includes(t)).sort((a, b) => a.position.distanceTo(q) - b.position.distanceTo(q))[0]; return l && { x: l.position.x, z: l.position.z, r: l.radius, hold: l.hold ?? 0, d: Math.hypot(l.position.x - q.x, l.position.z - q.z) } }, t.join(' ').toLowerCase()); if (!f) return 'nothing says ' + t.join(' ')
        const say = f.d > f.r * 0.7 ? await DO.walk(f.x, f.z, Math.max(0.5, f.r * 0.65)) : undefined; const now = await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r([...__game.systems] && document.querySelector('.prompt')?.textContent)))))
        await p.keyboard.down('e'); await sleep(80 + f.hold * 1100); await p.keyboard.up('e'); await sleep(500); return `${say ? say + '; ' : ''}pressed E on "${now}"`
      },
      wait: s => sleep(+s * 1000), async click(x, y) { await p.mouse.move(+x, +y); await sleep(40); await p.mouse.down(); await sleep(60); await p.mouse.up(); await sleep(300) },
      /** the mouse, held down from x y to x2 y2, taking some seconds */ async drag(x, y, x2, y2, s = 0.5) { await p.mouse.move(+x, +y); await sleep(40); await p.mouse.down(); for (let i = 1; i <= 12; i++) { await p.mouse.move(+x + (x2 - x) * i / 12, +y + (y2 - y) * i / 12); await sleep(+s * 1000 / 12) } await p.mouse.up(); await sleep(150) },
      /** a real finger (touch=1): a tap, or put down at x y, drawn to x2 y2 and held there for some seconds */ async finger(x, y, x2, y2, s = 0) { const c = await p.context().newCDPSession(p), at = (type, a, b) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: +a, y: +b }] }); await at('touchStart', x, y); await sleep(60); if (x2 !== undefined) { for (let i = 1; i <= 6; i++) { await at('touchMove', +x + (x2 - x) * i / 6, +y + (y2 - y) * i / 6); await sleep(30) } await sleep(s * 1000) } await at('touchEnd'); await c.detach(); await sleep(300) },
      /** a button by its words */ async tap(...t) { const e = p.locator('button:visible', { hasText: t.join(' ') }).first(); await e.click({ timeout: 3000 }); await sleep(300) },
      async js(...t) { return JSON.stringify(await p.evaluate(t.join(' '))) }, /** a file of page code; its last value comes back */ async run(f) { return JSON.stringify(await p.evaluate(readFileSync(f, 'utf8'))) }, async text(s = '#ui') { return (await p.locator(s).first().innerText()).replace(/\n+/g, ' / ') }, /** faster than life, for walking and waiting */ async step(s) { await p.evaluate(s => __game.step(s, 1 / 30), +s) }, async quit() { await g.close(); process.exit() },
    }
    let line = Promise.resolve()
    http.createServer((q, r) => { let t = ''; q.on('data', d => { t += d }); q.on('end', () => { line = line.then(async () => { const n0 = g.logs.length; await freeze(false).catch(() => {}); for (const c of t.split(';').map(c => c.trim()).filter(Boolean)) try { const [n, ...x] = c.split(/\s+/); if (!DO[n]) { r.write(`unknown: ${n}\n`); continue } const v = await DO[n](...x); if (typeof v === 'string') r.write(v + '\n') } catch (e) { r.write(`failed (${c}): ` + e.message.split('\n')[0] + '\n') } await freeze(true).catch(() => {}); r.end(g.logs.slice(n0).map(l => 'ERROR ' + l + '\n').join('') + 'done\n') }) }) }).listen(+b, '127.0.0.1', () => console.log('ready'))
    await freeze(true)
  }
}
