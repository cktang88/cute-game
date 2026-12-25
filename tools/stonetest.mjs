/* Can a wanderer fill a pocket with river stones? Walks home > bridge > village and back once a day for three days, and only picks up stones that really show on screen.
 * A stone counts as seen when hiding all stones changes at least MIN pixels round it, so grass, trees and banks all count. node tools/stonetest.mjs [quality] [views] */
import { open } from './lib.mjs'
const q = process.argv[2] ?? 'high', g = await open({ w: 480, h: 270, q })
const r = await g.page.evaluate(async () => {
  const G = window.__game, c = G.ctx, W = await import('/src/gather/wild.ts'), L = await import('/src/world/layout.ts'), I = (await import('/src/core/interact.ts')).interaction, MIN = 14, cv = document.createElement('canvas'); cv.width = 480; cv.height = 270; const x2 = cv.getContext('2d', { willReadFrequently: true })
  const stones = W.wildSpawns.filter(s => s.id === 'riverstone'), src = c.renderer?.domElement ?? document.querySelector('canvas'), log = [], cam = c.cam.camera, v = cam.position.clone(); let secs = 0
  const step = async s => { for (let t = 0; t < s; t += 1 / 30) { G.step(1 / 30); await 0 } secs += s }, shot = () => { G.render(); x2.drawImage(src, 0, 0, 480, 270); return x2.getImageData(0, 0, 480, 270).data }
  const look = () => {
    const near = stones.filter(s => s.on && Math.hypot(s.x - c.player.position.x, s.z - c.player.position.z) < 32); if (!near.length) return []
    shot(); const a = shot(), back = near.map(s => s.back); near.forEach(s => { s.back = 1e9 }); W.wildDirty(); W.wildSystem.update(c, 0); const b = shot(); near.forEach((s, i) => { s.back = back[i]; s.on = true; s.grow = 1 }); W.wildDirty(); W.wildSystem.update(c, 0)
    return near.map(s => { v.set(s.x, s.y + 0.15, s.z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return [s, 0]; const d = Math.hypot(s.x - cam.position.x, s.z - cam.position.z), R = Math.max(3, Math.min(30, 130 / d)), px = (v.x + 1) * 240, py = (1 - v.y) * 135; let n = 0; for (let y = Math.max(0, py - R | 0); y < Math.min(270, py + R); y++) for (let x = Math.max(0, px - R | 0); x < Math.min(480, px + R); x++) { const k = (y * 480 + x) * 4; if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > 36) n++ } return [s, n] }).filter(e => e[1] >= MIN)
  }
  const walk = async (x, z) => { const p = c.player.position, d = Math.hypot(x - p.x, z - p.z), yaw = Math.atan2(x - p.x, z - p.z), n = Math.max(1, Math.ceil(d / 4.2 / 0.1)), x0 = p.x, z0 = p.z; for (let i = 1; i <= n; i++) { c.player.teleport(x0 + (x - x0) * i / n, z0 + (z - z0) * i / n, yaw); await step(0.1) } }
  const way = L.pathCurves[0].filter((_, i) => i % 2 === 0), found = [], seen = {}
  for (let day = 0; day < 3; day++) {
    c.clock.day += day ? 1 : 0; c.clock.hour = 10; await step(0.5); let got = 0; const t0 = secs
    for (const [x, z] of [...way, ...[...way].reverse()]) { await walk(x, z); for (let go = 0; go < 4; go++) { const sight = look(); for (const [s, n] of sight) seen[s.key] = Math.max(seen[s.key] ?? 0, n); const next = sight.map(e => e[0]).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (!next || Math.hypot(next.x - x, next.z - z) > 16) break
      const k = c.inventory.count('riverstone'), a = Math.atan2(c.player.position.x - next.x, c.player.position.z - next.z); await walk(next.x + Math.sin(a) * 0.8, next.z + Math.cos(a) * 0.8); c.player.teleport(c.player.position.x, c.player.position.z, a + Math.PI); await step(0.1); c.input.simulate('interact', true); await step(0.1); c.input.simulate('interact', false); await step(1.2); const won = c.inventory.count('riverstone') - k; got += won; if (!won) { log.push(`could not pick ${next.key}: "${I.label}"`); break } } await walk(x, z) }
    found.push(`day ${day + 1}: ${got} stones, ${Math.round(secs - t0)} s of walking`)
  }
  return { found, total: c.inventory.count('riverstone'), log, seen, placed: stones.filter(s => s.key.startsWith('bank')).map(s => s.key).join(' ') }
})
console.log(r); console.log(r.total >= 12 ? 'ok' : 'FAIL', `${r.total} stones in sight over three days (${q})`); const bad = g.logs.filter(l => /pageerror/.test(l)); if (bad.length) console.log(bad.slice(0, 3)); await g.close(); process.exit(r.total >= 12 ? 0 : 1)
