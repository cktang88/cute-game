/* Elderwood's small things: where they stand, that each hollow can be walked into and hummed in, every shelf trunk climbed with plain jumps, and every fern holds, lifts and lets go. `node src/world/dev/oldwood.mjs [hollow|shelves|fern]` */
import assert from 'node:assert/strict'
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 960, h: 540, q: 'medium', params: '&wide=all' }); g.page.setDefaultTimeout(400000); const ev = (f, a) => g.page.evaluate(f, a), shot = n => g.page.screenshot({ path: `.shots/${n}.jpg`, type: 'jpeg', quality: 88, timeout: 120000 })
await ev(async () => { window.O = (await import('/src/world/wide/oldwood.ts')).oldWoodTest; __game.ctx.clock.hour = 11 })
console.log(await ev(() => O.SMALL.map(q => `${q.kind}${q.n} ${q.x.toFixed(0)},${q.z.toFixed(0)}`).join('  ')))
const go = (kind, n, u, v, pitch = 0.1, turn = 0) => ev(async ([kind, n, u, v, pitch, turn]) => { const c = __game.ctx, q = O.SMALL.find(s => s.kind === kind && s.n === n), [x, z] = O.at(q, u, v), yaw = Math.atan2(q.x - x, q.z - z); c.player.teleport(x, z, yaw); __game.step(0.2); for (let w = 0; !window.__sower && w < 400; w++) await new Promise(f => setTimeout(f, 50)); await window.__sower.all(x, z); c.cam.yaw = yaw + Math.PI + turn; c.cam.pitch = pitch; __game.step(0.6); __game.render(); __game.render() }, [kind, n, u, v, pitch, turn])
const only = process.argv[2] ?? '', r = await ev(only => {
  const c = __game.ctx, P = c.player.position, out = { hollow: [], shelves: [], fern: [] }, key = (code, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code, key: code, bubbles: true }))
  const press = re => { const i = [...c.interactables].filter(i => i.space === 'world' && i.position.distanceTo(P) < i.radius && re.test(i.prompt() ?? ''))[0]; if (i) i.interact(); return !!i }
  // walks towards a point, jumping if asked; true when there
  const to = (x, z, secs, near, jump) => { key('KeyW', 1); if (jump) key('Space', 1); let t = 0; for (; t < secs; t += 1 / 30) { c.cam.yaw = Math.atan2(x - P.x, z - P.z) + Math.PI; __game.step(1 / 30); if (jump && t > 0.1) key('Space', 0); if (Math.hypot(x - P.x, z - P.z) < near) break } key('KeyW', 0); key('Space', 0); return Math.hypot(x - P.x, z - P.z) < near + 0.05 }
  for (const q of O.SMALL) { if (only && q.kind !== only) continue; const [x, z] = O.at(q, 0, 5); c.player.teleport(x, z, q.yaw + Math.PI); __game.step(0.5)
    if (q.kind === 'hollow') { const inside = to(q.x, q.z, 4, 0.5); __game.step(0.2); out.hollow.push([q.n, inside, press(/^Hum/)]); __game.step(1); const [a, b] = O.at(q, 0, 4); out.hollow.at(-1).push(to(a, b, 4, 0.6)) }
    if (q.kind === 'shelves') { let k = 0, tries = 0; const at = i => { const s = O.shelf(i); return O.at(q, s.x * 0.98, s.z * 0.98) }; const s0 = O.shelf(0), [a, b] = O.at(q, s0.x * 2.1, s0.z * 2.1); c.player.teleport(a, b, 0); __game.step(0.5)
      while (k <= O.STEPS && tries++ < 24) { const [tx, tz] = k < O.STEPS ? at(k) : [q.x, q.z], h = q.y + (k < O.STEPS ? O.shelf(k).y : O.TOP); to(tx, tz, 1.3, 0.3, true); __game.step(0.6); if (Math.abs(P.y - h) < 0.12) k++; else if (P.y < h - 1.8) break }
      out.shelves.push([q.n, k, press(/^Tap/)]) }
    if (q.kind === 'fern') { const [a, b] = O.at(q, 0, 1.6); c.player.teleport(a, b, q.yaw); __game.step(0.3); const y = P.y, held = press(/^Hold on/); let top = y, t = 0; for (; t < 8; t += 1 / 30) { __game.step(1 / 30); top = Math.max(top, P.y); if (!c.player.carried && P.y < q.y + 1 && t > 3) break } out.fern.push([q.n, held, +(top - y).toFixed(1), c.player.carried ? 'stuck' : 'free']) } }
  return { ...out, S: JSON.parse(JSON.stringify(O.S)) }
}, only); console.log(JSON.stringify(r))
if (!only) { await go('hollow', 1, 1.5, 7); await shot('ow1'); await go('shelves', 0, 2, 9, 0.02); await shot('ow2'); await go('fern', 0, 5, 6, 0.08); await shot('ow3')
await go('fern', 1, 0, 1.6, 0.1); await ev(() => { const c = __game.ctx, P = c.player.position, i = [...c.interactables].find(i => i.position.distanceTo(P) < i.radius && /^Hold/.test(i.prompt() ?? '')); i?.interact(); c.cam.yaw += 1.2; __game.step(1.75, 1 / 30); __game.render(); __game.render() }); await shot('ow4')
await ev(() => { __game.ctx.clock.hour = 21.5 }); await go('hollow', 2, 1, 6); await shot('ow5'); await go('shelves', 1, 3, 11, -0.05); await shot('ow6') }
const bad = g.logs.filter(l => /^(error|pageerror)/.test(l)); assert(!bad.length, bad.join('\n')); await g.close()
assert(only || r.hollow.length === 7 && r.hollow.every(h => h[1] && h[2] && h[3]), 'a hollow'); assert(r.shelves.every(h => h[1] === 7 && h[2]), 'a shelf trunk'); assert(r.fern.every(h => h[1] && h[2] > 5 && h[3] === 'free'), 'a fern'); assert(only || r.S.chorus); console.log('ok')
