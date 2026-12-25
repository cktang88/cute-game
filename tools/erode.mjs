/* Weathers the valley: sharpens the rim into real mountains, then runs rain (droplet) and thermal erosion over it.
   Paths, landmark flats, shores and rivers are masked out, so heightAt there never moves. Writes src/world/erosion.ts. */
import { writeFileSync } from 'node:fs'
globalThis.__noErosion = true
const L = await import('../src/world/layout.ts'), { GRID, HALF, smooth, noise, fbm, clamp, lerp } = L, n = GRID, B = Float32Array.from(L.heightGrid), H = Float32Array.from(B), M = new Float32Array(n * n), R = L.rng(71)
const rid = (x, z) => { let s = 0, a = .5, w = 1, t = 0; for (let i = 0; i < 6; i++) { let r = 1 - Math.abs(noise(x, z) * 2 - 1); r = r * r * w; w = clamp(r * 1.8, 0, 1); s += a * r; t += a; a *= .5; const q = x; x = x * 1.7 + z * 1.05 + 9.2; z = z * 1.7 - q * 1.05 + 4.1 } return s / t }
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const x = i - HALF, z = j - HALF, k = j * n + i, h = B[k]; let m = smooth(5, 15, L.pathDist(x, z)) * smooth(1.3, 4, h) * smooth(9, 18, L.upperRiverDistAt(x, z)) * smooth(9, 20, L.riverDistAt(x, z)) * smooth(2, 12, L.lakeDistAt(x, z))
  for (const p of L.POIS) { const d = Math.hypot(x - p.x, z - p.z), f = p.flatR ?? p.r * .6; m *= smooth(f * 1.1, f * 1.9, d) }
  m *= smooth(14, 26, Math.hypot(x - L.PLUNGE.x, z - L.PLUNGE.z)); M[k] = m
  const r = Math.hypot(x, z), rim = 208 + 14 * Math.sin(Math.atan2(z, x) * 3 + .6) + 10 * Math.sin(Math.atan2(z, x) * 7), q = smooth(rim + 4, rim + 60, r) * smooth(16, 50, L.riverDistAt(x, z) + (z < 200 ? 50 : 0)) * smooth(9, 24, L.upperRiverDistAt(x, z))
  if (q > 0) { const wx = x + (fbm(x * .02, z * .02, 3) - .5) * 40, wz = z + (fbm(x * .02 + 9, z * .02, 3) - .5) * 40; H[k] = lerp(h, 6 + h * .62 + rid(wx * .0115 + 3, wz * .0115) * 104, q * .9) }
}
const P0 = Float32Array.from(H)
// --- rain
const br = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const d = Math.hypot(x, y); if (d < 3) br.push([y * n + x, 1 - d / 3]) } const bs = br.reduce((s, b) => s + b[1], 0)
const N = +(process.argv[2] ?? 170000)
for (let d = 0; d < N; d++) {
  let x = 4 + R() * (n - 9), y = 4 + R() * (n - 9), dx = 0, dy = 0, v = 1, w = 1, s = 0
  for (let t = 0; t < 72; t++) {
    const i = x | 0, j = y | 0, u = x - i, q = y - j, k = j * n + i, a = H[k], b = H[k + 1], c = H[k + n], e = H[k + n + 1], h = a * (1 - u) * (1 - q) + b * u * (1 - q) + c * (1 - u) * q + e * u * q
    const gx = (b - a) * (1 - q) + (e - c) * q, gy = (c - a) * (1 - u) + (e - b) * u; dx = dx * .08 - gx * .92; dy = dy * .08 - gy * .92; const l = Math.hypot(dx, dy); if (l < 1e-5) break; dx /= l; dy /= l; x += dx; y += dy
    if (x < 4 || y < 4 || x > n - 5 || y > n - 5) break
    const i2 = x | 0, j2 = y | 0, u2 = x - i2, q2 = y - j2, k2 = j2 * n + i2, h2 = H[k2] * (1 - u2) * (1 - q2) + H[k2 + 1] * u2 * (1 - q2) + H[k2 + n] * (1 - u2) * q2 + H[k2 + n + 1] * u2 * q2, dh = h2 - h, cap = Math.max(-dh, .012) * v * w * 3.4
    if (s > cap || dh > 0) { const p = dh > 0 ? Math.min(dh, s) : (s - cap) * .28; s -= p; H[k] += p * (1 - u) * (1 - q); H[k + 1] += p * u * (1 - q); H[k + n] += p * (1 - u) * q; H[k + n + 1] += p * u * q }
    else { const p = Math.min((cap - s) * .26, -dh) * .9; s += p; for (const [o, g] of br) H[k + o] -= p * g / bs }
    v = Math.sqrt(Math.max(.01, v * v - dh * 4)); v = Math.min(v, 6); w *= .985
  }
}
// --- scree: anything steeper than its angle of repose slides
for (let it = 0; it < 25; it++) for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i, lim = 1.7 + 1.5 * noise(i * .06, j * .06); let mx = 0, to = 0; for (const o of [1, -1, n, -n]) { const d = H[k] - H[k + o]; if (d > mx) { mx = d; to = o } } if (mx > lim) { const p = (mx - lim) * .24; H[k] -= p; H[k + to] += p } }
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (i < 6 || j < 6 || i > n - 7 || j > n - 7) H[j * n + i] = H[clamp(j, 6, n - 7) * n + clamp(i, 6, n - 7)]
// --- keep what must hold
const m2 = 257, out = Buffer.alloc(m2 * m2 * 2); let mx = 0, mn = 0
for (let j = 0; j < m2; j++) for (let i = 0; i < m2; i++) {
  let s = 0, w = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i * 2 + a, y = j * 2 + b; if (x < 0 || y < 0 || x >= n || y >= n) continue; const g = (2 - Math.abs(a)) * (2 - Math.abs(b)), k = y * n + x; s += (H[k] - B[k]) * g; w += g }
  const k = j * 2 * n + i * 2, x = i * 2 - HALF, z = j * 2 - HALF, r = Math.hypot(x, z), cap = lerp(3.2, 60, smooth(205, 240, r)); let d = clamp(s / w, -cap, cap) * M[k]
  if (B[k] > 1.2) d = Math.max(d, 1.2 - B[k] + .3 * (1 - M[k])); if (Math.abs(M[k]) < .001) d = 0; mx = Math.max(mx, d); mn = Math.min(mn, d); out.writeInt16LE(Math.round(d * 100), (j * m2 + i) * 2)
}
writeFileSync('src/world/erosion.ts', `/** Written by \`node tools/erode.mjs\`. Height change in centimetres on a 2 m grid (int16, base64). Applied in layout.ts. */\nexport const EROSION = '${out.toString('base64')}'\n`); console.log('delta', mn.toFixed(1), mx.toFixed(1))
