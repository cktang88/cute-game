// Can you find your way without the map?  node tools/legible.mjs [--before] [out.ppm]
// 1 where a small animal can walk  2 how many skyline landmarks each spot sees  3 how long until something new comes into view
import { writeFileSync } from 'fs'
const L = await import('../src/world/layout.ts')
const { POIS, heightAt, forestAt, pathDist, waterAt, pathCurves, clamp } = L
const { theStand } = await import('../src/world/flora/place.ts')
/** Skyline landmarks: id, x, z, height of the top above the ground there. Keep in step with src/explore. */
const FLAGS = [['falls', 128, -118, 0], ['greattree', -122, -84, 30], ['windmill', 104, 174, 17], ['overlook', 116, -170, 9], ['arches', 7, -139, 13], ['village', 92, 104, 12], ['home', -8, 62, 13], ['grotto', -150, -146, 12]]
const NEW = [['mushrooms', -166, 122.6, 19], ['belfry', -54, -93, +(process.env.BELFRY ?? 34)], ['landlocked', -121, 44, +(process.env.BOAT ?? 33)], ['balloon', 6, -174, +(process.env.BALLOON ?? 42)], ['sunflower', -20, 195, 22], ['thread', -212, -61, 34]]
if (process.argv.includes('--before')) FLAGS.push(['mushrooms', -174, 122, 9]); else FLAGS.push(...NEW)
if (process.env.EXTRA) FLAGS.push(['extra', ...process.env.EXTRA.split(',').map(Number)]) // try a site: EXTRA=x,z,height
const CROWN = { oak: 4.9, birch: 2.3, pine: 2.8, beech: 4.1, willow: 4.3, cherry: 3.7, maple: 3.6, elder: 7.2 }
const trees = theStand().trees, buckets = new Map(), key = (x, z) => (Math.floor(x / 12) + 60) * 200 + Math.floor(z / 12) + 60
for (const t of trees) { const r = CROWN[t.kind] * t.s * .8, q = { x: t.x, z: t.z, r, lo: t.y + t.height * .32, hi: t.y + t.height * .95 }; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(t.x + i * 12, t.z + j * 12); (buckets.get(k) ?? buckets.set(k, []).get(k)).push(q) } }
const STEP = 6, R = 204, pts = []
for (let x = -R; x <= R; x += STEP) for (let z = -R; z <= R; z += STEP) if (Math.hypot(x, z) < R && waterAt(x, z) === -Infinity) pts.push([x, z])
// ---- walking: 1 m cells, you slip above a gradient of 1.25
const N = 2 * R + 1, seen = new Uint8Array(N * N), H = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = heightAt(i - R, j - R)
const flood = back => { const s = new Uint8Array(N * N), q = [(62 + R + 12) * N + (-8 + R)]; s[q[0]] = 1; while (q.length) { const k = q.pop(), i = k % N, j = (k / N) | 0; for (const [a, b, d] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= N || J >= N) continue; const m = J * N + I; if (s[m]) continue; const up = (Math.max(0, H[m]) - Math.max(0, H[k])) / d * (back ? -1 : 1); if (up < 1.15) { s[m] = 1; q.push(m) } } } return s }
const out = flood(false), home = flood(true); let n = 0, ok = 0, trap = 0, steep = 0
for (const [x, z] of pts) { const k = (z + R) * N + x + R; n++; if (out[k]) { ok++; if (!home[k]) trap++ } const g = Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) / 2; if (g > .7) steep++ }
console.log(`walk: ${(ok / n * 100).toFixed(1)}% of dry land reachable on foot from home, ${trap} spots with no way back, ${(steep / n * 100).toFixed(1)}% steeper than 35 degrees`)
for (const q of POIS) if (!out[(Math.round(q.z) + R) * N + Math.round(q.x) + R]) console.log('  cannot walk to ' + q.id)
// ---- seeing: straight line to the upper part of each landmark, through hills and leaves
const tops = FLAGS.map(([id, x, z, h]) => [id, x, z, id === 'falls' ? 29 : heightAt(x, z) + h - 2])
const sees = (x, z, f) => { const y0 = heightAt(x, z) + 2.6, [, X, Z, Y] = f, d = Math.hypot(X - x, Z - z); if (d < 14) return true; if (f[0] === 'falls' && z < -108) return false; for (let s = 2; s < d - 7; s += 2.5) { const t = s / d, a = x + (X - x) * t, b = z + (Z - z) * t, y = y0 + (Y - y0) * t; if (y > 75) break; if (heightAt(a, b) > y) return false; const q = buckets.get(key(a, b)); if (q) for (const o of q) if (y > o.lo && y < o.hi && (o.x - a) ** 2 + (o.z - b) ** 2 < o.r * o.r) return false } return true }
const tally = {}, count = new Map(); let blind = 0, two = 0; const blindAt = []
for (const p of pts) { let c = 0; for (const f of tops) if (sees(p[0], p[1], f)) { c++; tally[f[0]] = (tally[f[0]] ?? 0) + 1 } count.set(p.join(), c); if (!c) { blind++; blindAt.push(p) } if (c > 1) two++ }
console.log(`see: ${(100 - blind / n * 100).toFixed(1)}% see a skyline landmark, ${(two / n * 100).toFixed(1)}% see two or more`)
console.log('  ' + Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / n * 100).toFixed(0)}%`).join('  '))
const cells = {}; for (const [x, z] of blindAt) { const k = Math.round(x / 40) * 40 + ',' + Math.round(z / 40) * 40; cells[k] = (cells[k] ?? 0) + 1 }
console.log('  blind: ' + Object.entries(cells).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `(${k}) ${v * 36}m2`).join('  '))
// ---- on the road: longest walk with no landmark in sight, at 3 m/s
for (let i = 0; i < pathCurves.length; i++) { let run = 0, worst = 0, at = null; const c = pathCurves[i]; for (let k = 1; k < c.length; k++) { const l = Math.hypot(c[k][0] - c[k - 1][0], c[k][1] - c[k - 1][1]), any = tops.some(f => sees(c[k][0], c[k][1], f)); run = any ? 0 : run + l; if (run > worst) { worst = run; at = c[k] } } console.log(`  path ${i}: longest stretch with nothing on the skyline ${(worst / 3).toFixed(0)} s${at ? ` near ${at.map(v => v | 0)}` : ''}`) }
const png = process.argv.slice(2).find(a => !a.startsWith('--')); if (png) { const W = N, b = Buffer.alloc(W * W * 3); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = i - R, z = j - R, o = (j * W + i) * 3, k = j * W + i; let c = [16, 20, 28]; if (Math.hypot(x, z) < R) { if (H[k] < 0) c = [40, 90, 130]; else { const v = count.get([Math.round((x + R) / STEP) * STEP - R, Math.round((z + R) / STEP) * STEP - R].join()) ?? 0; c = [[190, 40, 40], [220, 150, 50], [150, 190, 70], [70, 180, 90], [40, 150, 120]][Math.min(4, v)]; if (!out[k]) c = [20, 10, 30]; if (pathDist(x, z) < 1.5) c = [250, 240, 210] } } b[o] = c[0]; b[o + 1] = c[1]; b[o + 2] = c[2] } writeFileSync(png, Buffer.concat([Buffer.from(`P6 ${W} ${W} 255\n`), b])) }
