/* Plays the game by keys and pictures only, for somebody who has never seen it. Time passes only while you act.
   node tools/play.mjs serve 7801 &     starts a new game (wait for "ready")
   node tools/play.mjs 7801 "hold w 3; look 200 0; press e; wait 1; click 640 400; shot /tmp/a.jpg"
   node tools/play.mjs serve 7801 3,8,14,20,27     the game stops at these minutes and goes on after: goal <what next, where, how do you know>
   RESUME=.shots/play-7801.json before serve: goes on with a game that was cut off. It is written down after every line
   hold <keys joined by +> <seconds>   press <key>   look <pixels right> <pixels down>   wait <seconds>   click <x> <y>   shot <file> */
import http from 'node:http'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const [a, b] = process.argv.slice(2)
if (a !== 'serve') { const r = http.request({ port: +a, method: 'POST' }, s => { s.pipe(process.stdout); s.on('end', () => process.exit(0)) }); r.on('error', e => { console.log('no game there: ' + e.message); process.exit(1) }); r.end(b) }
else {
  const { open } = await import('./lib.mjs'), g = await open({ w: 1280, h: 720, q: 'low', params: process.env.PARAMS ?? '' }) /* PARAMS=&wide=all: the wide country, open */, p = g.page; let played = 0; const halts = (process.argv[4] ?? '').split(',').filter(Boolean).map(Number), goals = []; const halted = () => halts.length && played >= halts[0] * 60
  const step = async s => { for (let left = s; left > 0.001; left -= 0.5) await p.evaluate(d => { for (let t = 0; t < d; t += 0.05) __game.step(Math.min(0.05, d - t)) }, Math.min(0.5, left)); played += s }
  const KEY = { esc: 'Escape', space: 'Space', shift: 'Shift', enter: 'Enter', tab: 'Tab', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }, key = k => KEY[k.toLowerCase()] ?? k.toLowerCase()
  const DO = {
    async hold(k, s) { const ks = k.split('+').map(key); for (const q of ks) await p.keyboard.down(q); await step(Math.min(30, +s)); for (const q of ks) await p.keyboard.up(q); await step(0.1) },
    async press(k) { await p.keyboard.down(key(k)); await step(0.1); await p.keyboard.up(key(k)); await step(0.4) },
    async look(x, y = 0) { await p.mouse.move(640, 330); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(640 + x * i / 8, 330 + y * i / 8); await step(0.05) } await p.mouse.up(); await step(0.3) },
    async wait(s) { await step(Math.min(60, +s)) }, async click(x, y) { await p.mouse.move(+x, +y); await p.mouse.down(); await step(0.1); await p.mouse.up(); await step(0.4) },
    /* for whoever hunts a fault, not for the player */ async state() { return JSON.stringify(await p.evaluate(() => { const c = __game.ctx, o = c.player.position, l = c.cam.camera.position, r = v => +v.toFixed(2); return { space: c.space.id, at: [r(o.x), r(o.y), r(o.z)], camYaw: r(c.cam.yaw), pitch: r(c.cam.pitch ?? 0), lens: [r(l.x), r(l.y), r(l.z)] } })) },
    async shot(f) { await p.evaluate(() => { __game.render(); __game.render() }); await p.waitForTimeout(700); await p.screenshot({ path: f, type: 'jpeg', quality: 85, timeout: 60000 }) }
  }
  const FILE = `.shots/play-${b}.json`, keep = async () => { const save = await p.evaluate(async () => (await import('/src/core/save.ts')).save.write() ? localStorage.getItem((await import('/src/core/save.ts')).SAVE_KEY) : null).catch(() => null); if (save) mkdirSync('.shots', { recursive: true }), writeFileSync(FILE, JSON.stringify({ played, halts, goals, save })) }
  if (process.env.RESUME && existsSync(process.env.RESUME)) { const o = JSON.parse(readFileSync(process.env.RESUME, 'utf8')); await p.evaluate(async t => { const m = await import('/src/core/save.ts'); localStorage.setItem(m.SAVE_KEY, t); m.save.loadAll(); if (__game.ctx.ui.openPanel) __game.ctx.ui.close() }, o.save); played = o.played; halts.splice(0, 99, ...o.halts); goals.push(...o.goals); console.log(`goes on at ${Math.floor(played / 60)} min`) }
  let line = Promise.resolve(); const srv = http.createServer((q, r) => { let t = ''; q.on('data', d => { t += d }); q.on('end', () => { line = line.then(async () => { try { for (const c of t.split(';').map(c => c.trim()).filter(Boolean)) { const [n, ...x] = c.split(/\s+/); if (n === 'goal') { if (!halted()) { r.write('no question just now\n'); continue } goals.push(`${halts.shift()} min: ${x.join(' ')}`); r.write('written down\n'); console.log(goals.at(-1)); continue } if (halted() && n !== 'shot') { r.write(`THE GAME WAITS at minute ${halts[0]}. Before anything else answer from what you know now (a shot is allowed): goal <what could I do next, where is it, how do I know>\n`); break } if (!DO[n]) { r.write(`unknown: ${n}\n`); continue } const said = await DO[n](...x); if (said) r.write(said + '\n') } } catch (e) { r.write('failed: ' + e.message.split('\n')[0] + '\n') } await keep(); r.end(`played ${Math.floor(played / 60)} min ${Math.round(played % 60)} s\n`) }) }) })
  if (process.env.START) await p.evaluate(([x, z, a]) => { const c = __game.ctx; c.player.teleport(x, z, a); c.cam.yaw = a + Math.PI }, process.env.START.split(',').map(Number)) /* START=x,z,yaw: somewhere else than at home */
  if (process.env.HOUR) await p.evaluate(h => { __game.ctx.clock.hour = h }, +process.env.HOUR) /* HOUR=19.5: later in the day than morning */
  await step(2); srv.listen(+b, '127.0.0.1', () => console.log('ready'))
}
