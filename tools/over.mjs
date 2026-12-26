/* The ways over the mountains, walked by a stubborn player with real keys: straight for the next mark, a jump whenever it does not go on.
   node tools/over.mjs [way] [back]      prints where it took long; fails when a mark is not reached */
import { open } from './lib.mjs'
const WAYS = Object.fromEntries(Object.entries((await import('../src/explore/places/overdata.ts')).OVER).map(([k, w]) => [k, w.line]))
const back = process.argv.includes('back'), names = process.argv.slice(2).filter(a => WAYS[a]), g = await open({ w: 480, h: 270, q: 'low' }), p = g.page; let bad = 0
await p.evaluate(() => { const c = __game.ctx; window.__draw = c.renderer.render.bind(c.renderer); c.renderer.render = () => {}; globalThis.requestAnimationFrame = () => 0; c.clock.paused = true; window.key = (k, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true })) })
for (const n of names.length ? names : Object.keys(WAYS)) {
  const pts = back ? [...WAYS[n]].reverse() : WAYS[n]
  const r = await p.evaluate(async ({ pts, H }) => { const c = __game.ctx, P = c.player, out = []; if (c.ui.openPanel) c.ui.close(); P.teleport(pts[0][0], pts[0][1], 0); __game.step(.5, H); let total = 0
    for (const q of pts.slice(1)) { let t = 0, best = 1e9, since = 0, jumps = 0; key('KeyW', 1); const w = P.position; for (; t < 25; t += H) { const dx = q[0] - w.x, dz = q[1] - w.z, d = Math.hypot(dx, dz); if (d < .8) break; const side = since > 2.5 ? Math.sin(t * 2.2) * 1.1 : 0; c.cam.yaw = Math.atan2(dx, dz) + side + Math.PI; if (d < best - .05) { best = d; since = 0 } else since += H; if (since > .25 && (t * 1000 | 0) % 1100 < H * 1000 && P.state !== 'jump') { key('Space', 1); jumps++ } else if ((t * 1000 | 0) % 1100 > 450) key('Space', 0); __game.step(H, H) } key('Space', 0); total += t; const ok = Math.hypot(q[0] - w.x, q[1] - w.z) < .8; if (jumps || !ok) out.push(`${ok ? 'ok  ' : 'FAIL'} to ${q} at ${w.toArray().map(v => +v.toFixed(1))} ${t.toFixed(1)} s, ${jumps} jumps, ${P.state}`); if (!ok) { P.teleport(q[0], q[1], 0); __game.step(.5, H) } await new Promise(r => setTimeout(r)) } key('KeyW', 0); return { out, total } }, { pts, H: 1 / 30 })
  console.log(n, back ? 'back' : 'out', r.total.toFixed(0) + ' s'); for (const l of r.out) { console.log(' ', l); if (l.startsWith('FAIL')) bad++ }
}
await g.close(); process.exit(bad ? 1 : 0)
