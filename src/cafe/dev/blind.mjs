/* A pair of hands for somebody who has never seen the game. Time only passes while a command runs; every answer is a picture.
   node src/cafe/dev/blind.mjs [port] [petals]     then: curl -s localhost:PORT -d 'key w 1.5'      (one command a line)
   look | wait S | key K [S] | click X Y | path S X,Y X,Y ... (button held) | right S X,Y ... (right button held as well) | wiggle S X Y DX DY TIMES | move X Y | turn DX DY */
import { createServer } from 'node:http'; import { mkdirSync } from 'node:fs'; import { open } from '../../../tools/lib.mjs'
const [port = 7801, petals = 200] = process.argv.slice(2), dir = `.shots/blind-${port}`; mkdirSync(dir, { recursive: true }); const g = await open({ w: 1200, h: 720, q: 'low' }), P = g.page, HZ = 20; let n = 0, last = [600, 360]
await P.evaluate(p => { const c = __game.ctx; c.inventory.petals = p; c.clock.hour = 9; c.player.teleport(93.35, 116.5, 0); __game.step(2, 1 / 20) }, +petals)
const tick = blind => P.evaluate(([b, HZ]) => { const c = window.__cafe?.counter; if (c) c.blind = b; __game.step(1 / HZ, 1 / HZ); if (c && !b) { const q = c.cup.r.getContext(); q.readPixels(0, 0, 1, 1, q.RGBA, q.UNSIGNED_BYTE, new Uint8Array(4)) } }, [blind, HZ])
const run = async (sec, f) => { const N = Math.max(1, Math.round(sec * HZ)); for (let i = 1; i <= N; i++) { if (f) { last = f(i / N); await P.mouse.move(...last) } await tick(i < N && i % 40 !== 0) } }
const along = pts => k => { const s = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(s)), t = s - i; return pts.length < 2 ? pts[0] : [0, 1].map(j => pts[i][j] + (pts[i + 1][j] - pts[i][j]) * t) }
const settle = async () => { for (let i = 0; i < 300; i++) { if (!await P.evaluate(() => !!document.querySelector('.cf.wait'))) return; await tick(true); await P.waitForTimeout(150) } }
async function act(line) {
  const [c, ...a] = line.trim().split(/\s+/), pts = l => l.map(p => p.split(',').map(Number)); await settle()
  if (c === 'wait') await run(Math.min(60, +a[0])); else if (c === 'key') { const k = a[0].length === 1 ? 'Key' + a[0].toUpperCase() : a[0]; await P.keyboard.down(k); await run(+(a[1] ?? 0.1)); await P.keyboard.up(k); await run(0.3) }
  else if (c === 'move') await run(0.3, along([last, [+a[0], +a[1]]])); else if (c === 'click') { await run(0.2, along([last, [+a[0], +a[1]]])); await P.mouse.down(); await run(0.1); await P.mouse.up(); await run(0.4) }
  else if (c === 'path' || c === 'right') { const p = pts(a.slice(1)); await run(0.2, along([last, p[0]])); await P.mouse.down(); if (c === 'right') await P.mouse.down({ button: 'right' }); await run(+a[0], along(p)); if (c === 'right') await P.mouse.up({ button: 'right' }); await P.mouse.up(); await run(0.1) }
  else if (c === 'wiggle') { const [s, x, y, dx, dy, t] = a.map(Number); await run(0.2, along([last, [x, y]])); await P.mouse.down(); await run(s, k => [x + dx * Math.sin(k * t * 6.283), y + dy * Math.sin(k * t * 6.283)]); await P.mouse.up(); await run(0.1) }
  else if (c === 'turn') { await P.mouse.move(600, 300); await P.mouse.down(); await run(0.5, along([[600, 300], [600 + +a[0], 300 + +(a[1] ?? 0)]])); await P.mouse.up(); await run(0.3) } else if (c !== 'look') return 'unknown command: ' + c
  await settle(); return ''
}
let queue = Promise.resolve(); createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { queue = queue.then(async () => { try { let e = ''; for (const l of b.split('\n').filter(l => l.trim())) { e = await act(l); if (e) break } await P.evaluate(() => __game.render()); const f = `${process.cwd()}/${dir}/${String(++n).padStart(3, '0')}.jpg`; await tick(false); await P.screenshot({ path: f, type: 'jpeg', quality: 85, timeout: 120000 }); const bad = g.logs.filter(l => /^pageerror/.test(l)); r.end(`${e ? e + '\n' : ''}${f}${bad.length ? '\nERROR ' + bad.at(-1) : ''}\n`) } catch (x) { r.end('failed: ' + x.message.slice(0, 300) + '\n') } }) }) }).listen(+port, '127.0.0.1', () => console.log('ready', port))
