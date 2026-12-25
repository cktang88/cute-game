/* node src/fish/dev/blind.mjs [x z yaw hour]: a game that somebody plays by letter, for blind tests. It listens on 127.0.0.1:8123:
 *   curl -s 127.0.0.1:8123 -d '{"down":["KeyW"],"for":1.5,"up":["KeyW"],"shots":2}'
 * down/up: keys (KeyboardEvent.code) at the start and the end. drag: [dx, dy] of the mouse. for: seconds of the game. shots: pictures spread over that time. */
import { createServer } from 'node:http'
import { execFileSync } from 'node:child_process'
import { open } from '../../../tools/lib.mjs'
const [x = 34, z = 126, yaw = 0, hour = 9.5] = process.argv.slice(2).map(Number), g = await open({ w: 960, h: 540, q: 'medium' }), p = g.page; let n = 0
await p.evaluate(([x, z, yaw, h]) => { const c = __game.ctx; c.clock.hour = h; c.player.teleport(x, z, yaw); c.cam.yaw = yaw + Math.PI; __game.step(4) }, [x, z, yaw, hour])
const one = async f => { await p.evaluate(() => { __game.render(); __game.render() }); await p.waitForTimeout(500); await p.screenshot({ path: f, type: 'jpeg', quality: 85, timeout: 120000 }) }
createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', async () => { try { const o = JSON.parse(b || '{}'), k = Math.min(6, o.shots ?? 1), T = Math.min(8, o.for ?? 0.5), l = []; if (o.drag) await p.evaluate(([x, y]) => { const c = document.querySelector('canvas'); c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 2, bubbles: true })); __game.ctx.cam.yaw -= x * 0.0032; __game.ctx.cam.pitch += y * 0.0025; dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 })) }, o.drag)
  for (const c of o.down ?? []) await p.keyboard.down(c); n++; for (let i = 0; i < k; i++) { await p.evaluate(s => __game.step(s), T / k); if (i === k - 1) { for (const c of o.up ?? []) await p.keyboard.up(c) } const f = `.shots/blind-${n}-${i}.jpg`; await one(f); l.push(f) } const out = `.shots/blind-${n}.jpg`; execFileSync('montage', [...l, '-tile', k > 1 ? '2x' : '1x', '-geometry', '+3+3', out]); r.end(JSON.stringify({ picture: process.cwd() + '/' + out }) + '\n') } catch (e) { r.statusCode = 500; r.end(String(e)) } }) }).listen(8123, '127.0.0.1', () => console.log('ready'))
