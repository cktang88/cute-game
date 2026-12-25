// Renders docs/map.png: top-down shaded relief of the layout. `npm run map`
import * as L from '../src/world/layout.ts'
import { execFileSync } from 'node:child_process'
import { writeFileSync, rmSync } from 'node:fs'
const N = 1024, b = Buffer.alloc(N * N * 3)
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = i / 2 - 256, z = j / 2 - 256, h = L.heightAt(x, z), n = L.normalAt(x, z)
  const s = Math.max(0, n[0] * -0.5 + n[1] * 0.7 + n[2] * -0.5) * 1.25, w = L.waterAt(x, z) > h
  const f = L.forestAt(x, z), t = Math.min(1, h / 60)
  let c = w ? [70, 140, 170 + h * 4] : [130 + t * 110 - f * 80, 175 + t * 50 - f * 65, 95 + t * 130 - f * 40]
  if (!w && n[1] < 0.7) c = [130, 120, 112]
  if (!w && L.pathDist(x, z) < 1.6) c = [215, 185, 130]
  for (const p of L.POIS) if (Math.hypot(p.x - x, p.z - z) < 3) c = [230, 60, 70]
  for (let k = 0; k < 3; k++) b[(j * N + i) * 3 + k] = Math.max(0, Math.min(255, c[k] * (w ? 1 : 0.35 + 0.65 * s)))
}
writeFileSync('/tmp/_map.ppm', Buffer.concat([Buffer.from(`P6 ${N} ${N} 255\n`), b]))
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', '/tmp/_map.ppm', 'docs/map.png']); rmSync('/tmp/_map.ppm')
for (const p of L.POIS) console.log(p.id.padEnd(10), 'h', L.heightAt(p.x, p.z).toFixed(1), 'slope', L.slopeAt(p.x, p.z).toFixed(2))
let bad = 0
L.pathCurves.forEach((c, i) => { let mx = 0, at, mn = 99; for (let k = 1; k < c.length; k++) { const a = L.heightAt(...c[k - 1]), d = L.heightAt(...c[k]), g = Math.abs(d - a) / Math.hypot(c[k][0] - c[k - 1][0], c[k][1] - c[k - 1][1]); if (g > mx) { mx = g; at = c[k] } mn = Math.min(mn, d) } if (mx > 0.8) bad++; console.log('path', i, 'max grade', mx.toFixed(2), at.map(Math.round), 'min h', mn.toFixed(1)) })
console.log(bad ? `${bad} paths too steep` : 'paths ok')
