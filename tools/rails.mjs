// Do the railings hold? Walks the Old Mother's stair while leaning outward, running and jumping. Usage: node tools/rails.mjs [url]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', e => console.log('ERR', e.message))
await p.goto((process.argv[2] ?? 'http://127.0.0.1:5173/') + '?test&fresh&q=low'); await p.waitForFunction('window.__ready', null, { timeout: 100000 })
const r = await p.evaluate(() => {
  const g = window.__game, c = g.ctx, P = c.player, pl = [...c.spaces.world.platforms], out = [], key = (k, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true }))
  const G = 16, O = g.layout.POIS.find(q => q.id === 'greattree'), N = 46
  // the stair is found by its rails: low noClimb boxes in a ring round the trunk
  const rails = [...c.spaces.world.colliders].filter(q => q.rail && Math.hypot(q.x - O.x, q.z - O.z) < 30).sort((a, b) => a.y0 - b.y0)
  if (rails.length < 20) return ['FAIL no rails found: ' + rails.length]
  let cx = 0, cz = 0; for (const q of rails) { cx += q.x / rails.length; cz += q.z / rails.length }
  const at = q => { const d = Math.hypot(q.x - cx, q.z - cz); return [q.x + (cx - q.x) / d * .85, q.z + (cz - q.z) / d * .85] }
  for (const [name, lean, run, jump] of [['walking, leaning out', .9, 0, 0], ['running, leaning out', .9, 1, 0], ['running straight at the rail', 3, 1, 0], ['running, leaning, jumping', .9, 1, 1]]) {
    const s = at(rails[0]), over = pl.filter(f => f(s[0], s[1]) > rails[0].y0 + 3); over.forEach(f => c.spaces.world.platforms.delete(f)); P.teleport(s[0], s[1], 0); g.step(.1); over.forEach(f => c.spaces.world.platforms.add(f)); const y0 = P.position.y; let k = 1, fell = 0, top = 0; key('KeyW', 1); key('ShiftLeft', run)
    for (let i = 0; i < 30 * 40 && k < rails.length; i++) { const t = at(rails[k]), dx = t[0] - P.position.x, dz = t[1] - P.position.z, L = Math.hypot(dx, dz) || 1; if (L < .7) { k++; continue }
      const ox = P.position.x - cx, oz = P.position.z - cz, o = Math.hypot(ox, oz) || 1, mx = dx / L + ox / o * lean, mz = dz / L + oz / o * lean; c.cam.yaw = Math.atan2(-mx, -mz); if (jump) key('Space', i % 24 < 3)
      g.step(1 / 30); top = Math.max(top, P.position.y); if (P.position.y < top - 1.8 || o > Math.hypot(rails[Math.min(k, rails.length - 1)].x - cx, rails[Math.min(k, rails.length - 1)].z - cz) + 1.2) { fell = 1; break } }
    for (const q of ['KeyW', 'ShiftLeft', 'Space']) key(q, 0); g.step(.5); out.push(`${fell ? 'FAIL' : lean > 2 || k >= rails.length ? 'ok' : 'STUCK'} ${name}: rail ${k} of ${rails.length}, from ${y0.toFixed(1)} to ${top.toFixed(1)} m`) }
  return out
}); console.log(r.join('\n')); await b.close(); process.exit(r.some(l => !l.startsWith('ok')) ? 1 : 0)
