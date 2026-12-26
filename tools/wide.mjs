/* Makes the ground of the wide country from src/world/wide/plan.ts: rough shape, weather, water, coast, passes, roads. `node tools/wide.mjs [--quick]`
   Writes src/world/wide/ground.bin (heights and water levels on a 2 m grid over 1536 m, centimetres, deflated) and .shots/wide.png. */
import { writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { deflateRawSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import * as L from '../src/world/layout.ts'
import { inwards, landAt, WIDE_HALF as HF } from '../src/world/lands.ts'
import * as P from '../src/world/wide/plan.ts'
const { clamp, lerp, smooth, noise, fbm, curve, rng } = L, S = 2, n = HF * 2 / S + 1, NN = n * n, quick = process.argv.includes('--quick'), t0 = Date.now(), say = m => console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s', m)
const X = i => i * S - HF, H = new Float32Array(NN), each = f => { for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) f(X(i), X(j), k, i, j) }
const get = (x, z, g = H) => { const u = clamp((x + HF) / S, 0, n - 1.001), v = clamp((z + HF) / S, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i; return lerp(lerp(g[k], g[k + 1], a), lerp(g[k + n], g[k + n + 1], a), b) }
const ridge = (x, z, o = 4) => { let s = 0, a = 0.5, w = 1, t = 0; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(noise(x, z) * 2 - 1); r = r * r * w; w = clamp(r * 1.8, 0, 1); s += a * r; t += a; a *= 0.5; const q = x; x = x * 1.6 + z * 1.2 + 17.3; z = z * 1.6 - q * 1.2 + 9.1 } return s / t }
const hyp = Math.hypot

// ---- 1. rough shape: heights known at the sites and at a few hill tops, the rest between them
const KNOWN = P.SITES.filter(q => !['amber-canyon', 'salt-mirror', 'cap-ring', 'heath-harp', 'elder-face', 'salt-gate', 'drown-gate', 'elder-gate', 'cap-gate', 'heath-gate', 'amber-gate'].includes(q.id)).map(q => [...inwards(q.x, q.z), q.h]).concat([ // the hill tops and hollows below are written as they lay before the country grew: see inwards()
  [-300, -500, 96], [-200, -508, 104], [40, -506, 100], [210, -505, 104], [330, -480, 90], [500, -500, 104], [60, -380, 74], [-60, -390, 88], [150, -350, 66], [220, -330, 60], [-90, -300, 60], [100, -300, 58],
  [505, -250, 76], [505, -10, 46], [505, 100, 60], [508, 330, 40], [505, 410, 12], [330, -20, 40], [420, 20, 48], [360, -240, 46], [470, -170, 52],
  [470, 60, 58], [500, 160, 58], [402, 150, 48], [430, 230, 44], [400, 50, 50], [360, 130, 30], [350, 380, 11], [470, 380, 14], [360, 340, 13],
  [170, 350, 34], [118, 338, 25], [232, 338, 28], [262, 296, 27], [170, 300, 30], [96, 390, 22], [180, 392, 28],
  [0, 330, 1.2], [36, 372, 1.3], [-100, 384, 1.1], [-110, 320, 1.4], [-60, 306, 7], [-120, 284, 10], [-170, 262, 13], [-20, 300, 6],
  [-330, 230, 2.4], [-205, 356, 1.1], [-420, 380, 0.9], [-300, 440, 0.9], [-240, 420, 0.9], [-380, 300, 1.1], [-330, 320, 0.9], [-505, 400, 3], [-505, 260, 9], [-430, 220, 5], [-300, 190, 9],
  [-505, 150, 26], [-508, -100, 44], [-505, -400, 62], [-505, -230, 48], [-420, -400, 58], [-350, -430, 74], [-350, 20, 19], [-330, 90, 18], [-430, -120, 24], [-300, -140, 34], [-280, -280, 52]])
const macro = (X, Z) => { const [x, z] = inwards(X, Z); let s = 0, w = 0; for (const [a, b, h] of KNOWN) { const d2 = (x - a) ** 2 + (z - b) ** 2 + 260, q = 1 / (d2 * d2); s += h * q; w += q } return s / w }
const W = { valley: 0, saltings: 0, drowned: 0, elderwood: 0, whitecap: 0, heath: 0, amber: 0 }
const dunes = (X, Z) => { const [x, z] = inwards(X, Z); return smooth(250, 282, x) * (1 - smooth(372, 412, x)) * smooth(330, 352, z) }
const rimAt = a => { const k = (at, wide) => { let d = a - at; d -= Math.PI * 2 * Math.round(d / Math.PI / 2); return Math.exp(-((d / wide) ** 2)) }; return 44 + 14 * k(-2.35, 0.5) + 22 * k(0.35, 0.4) + 12 * k(2.9, 0.4) - 26 * k(-0.62, 0.42) - 10 * k(1.5, 0.3) - 12 * k(2.35, 0.35) }
const V = (x, z) => { const m = Math.max(1, Math.max(Math.abs(x), Math.abs(z)) / 255.5); return L.heightAt(x / m, z / m) }
each((x, z, k) => {
  landAt(x, z, W); const r = hyp(x, z), a = Math.atan2(z, x), q = 1 - W.valley || 1, m = macro(x + (fbm(x * 0.012, z * 0.012, 3) - 0.5) * 46, z + (fbm(x * 0.012 + 40, z * 0.012, 3) - 0.5) * 46)
  let h = m
  const wild = smooth(6, 26, m)
  // chalk is smooth and rolling; the marsh is flat and cut by creeks; dunes march inland
  if (W.saltings) { let e = (fbm(x * 0.014 + 8, z * 0.014, 2) - 0.5) * 13 * wild + (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 1.3 * (1 - wild); h += e * W.saltings / q }
  const D = dunes(x, z); if (D) h += D * (P.duneForm(x, z) * (5 + 6 * noise(x * 0.02 + 30, z * 0.02)) - 3)
  if (W.drowned) { const e = ((fbm(x * 0.03 + 12, z * 0.03, 3) - 0.56) * 9 - 0.5 * smooth(3, 1.6, m)) * (1 - wild) + (fbm(x * 0.016, z * 0.016 + 5, 3) - 0.5) * 10 * wild; h += e * W.drowned / q }
  if (W.elderwood) h += ((fbm(x * 0.013 + 3, z * 0.013, 3) - 0.5) * 17 + (fbm(x * 0.05, z * 0.05 + 9, 3) - 0.5) * 5) * W.elderwood / q
  if (W.whitecap) h += ((fbm(x * 0.012 + 30, z * 0.012, 3) - 0.5) * 20 + ridge(x * 0.012, z * 0.012 + 60, 4) * 12 - 5) * W.whitecap / q
  if (W.heath) h += ((fbm(x * 0.012 + 60, z * 0.012, 4) - 0.5) * 18 + (fbm(x * 0.045, z * 0.045 + 19, 3) - 0.5) * 3) * W.heath / q
  if (W.amber) { const b = h + (fbm(x * 0.014 + 90, z * 0.014, 3) - 0.5) * 22, t = (b + (noise(x * 0.05, z * 0.05) - 0.5) * 2) / 8.5, led = (Math.floor(t) + smooth(0.62, 0.92, t - Math.floor(t))) * 8.5; h = lerp(h, lerp(b, led, 0.86 * smooth(14, 26, b)), W.amber / q) }
  // three hills by themselves
  const hill = (id, w, rough) => { const p = P.site(id), d = hyp(x - p.x, z - p.z) * (0.86 + 0.28 * noise(x * 0.03 + p.x, z * 0.03)), t = 1 / (1 + (d / w) ** 2.4); h = lerp(h, p.h + 2, t) + rough * (ridge(x * 0.022 + p.x, z * 0.022) - 0.4) * t * smooth(12, 40, d) }
  hill('cap-ring', 62, 38); hill('heath-harp', 56, 8); hill('elder-face', 42, 16)
  // the valley's own rim, then its outer slope
  const ring = rimAt(a) * (0.6 + 0.8 * fbm(x * 0.018, z * 0.018, 4)) * Math.exp(-((Math.max(0, r - 262) / 36) ** 2)) * smooth(395, 320, r)
  const out = Math.max(h, 0) + ring; H[k] = r < 312 ? lerp(V(x, z), out, smooth(252, 306, r)) : out
})
say('shape')

// ---- 2. weather: rain cuts gullies in the high ground, scree slides. Never in marsh, dunes or chalk
const M = new Float32Array(NN); each((x, z, k) => { landAt(x, z, W); M[k] = smooth(258, 300, hyp(x, z)) * (0.9 * W.whitecap + 0.7 * W.heath + 0.55 * W.elderwood + 0.6 * W.amber + 0.5 * W.valley) * smooth(5, 14, H[k]) })
{
  const B = Float32Array.from(H), R = rng(77), N = quick ? 60000 : 945000, br = []; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const d = hyp(x, y); if (d < 2.3) br.push([y * n + x, 1 - d / 2.3]) } const bs = br.reduce((s, b) => s + b[1], 0)
  for (let d = 0; d < N; d++) {
    let x = 4 + R() * (n - 9), y = 4 + R() * (n - 9), dx = 0, dy = 0, v = 1, w = 1, s = 0; if (M[(y | 0) * n + (x | 0)] < 0.05) continue
    for (let t = 0; t < 60; t++) {
      const i = x | 0, j = y | 0, u = x - i, q = y - j, k = j * n + i, a = H[k], b = H[k + 1], c = H[k + n], e = H[k + n + 1], h = a * (1 - u) * (1 - q) + b * u * (1 - q) + c * (1 - u) * q + e * u * q
      const gx = (b - a) * (1 - q) + (e - c) * q, gy = (c - a) * (1 - u) + (e - b) * u; dx = dx * 0.1 - gx * 0.9; dy = dy * 0.1 - gy * 0.9; const l = hyp(dx, dy); if (l < 1e-5) break; dx /= l; dy /= l; x += dx; y += dy
      if (x < 4 || y < 4 || x > n - 5 || y > n - 5) break
      const dh = get(X(0) + x * S, X(0) + y * S) - h, cap = Math.max(-dh, 0.02) * v * w * 2.4
      if (s > cap || dh > 0) { const p = dh > 0 ? Math.min(dh, s) : (s - cap) * 0.28; s -= p; H[k] += p * (1 - u) * (1 - q); H[k + 1] += p * u * (1 - q); H[k + n] += p * (1 - u) * q; H[k + n + 1] += p * u * q }
      else { const p = Math.min((cap - s) * 0.24, -dh) * 0.9; s += p; for (const [o, g] of br) H[k + o] -= p * g / bs }
      v = Math.min(5, Math.sqrt(Math.max(0.01, v * v - dh * 3))); w *= 0.98
    }
  }
  for (let it = 0; it < 14; it++) for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; if (M[k] < 0.05) continue; const lim = 2.4 + 2.2 * noise(i * 0.09, j * 0.09); let mx = 0, to = 0; for (const o of [1, -1, n, -n]) { const d = H[k] - H[k + o]; if (d > mx) { mx = d; to = o } } if (mx > lim) { const m = (mx - lim) * 0.35; H[k] -= m; H[k + to] += m } }
  for (let k = 0; k < NN; k++) H[k] = B[k] + clamp(H[k] - B[k], -14, 9) * M[k]
}
say('weather')
{ // the giant's slope: one even face, so that the hare is not crumpled
  const g = P.GIANT, c = Math.cos(g.yaw), d = Math.sin(g.yaw); each((x, z, k) => { const a = x - g.x, b = z - g.z; if (hyp(a, b) > 75) return; const u = a * c + b * d, v = a * d - b * c, face = g.low + g.rise * clamp(v + 25, 0, 48) + 0.05 * Math.max(0, v - 23) + (noise(x * 0.04, z * 0.04) - 0.5) * 1.1
    H[k] = lerp(H[k], face, smooth(44, 31, Math.abs(u)) * smooth(-38, -23, v) * smooth(48, 24, v)) })
  // the hollow left at its foot fills up: turf creeps downhill
  for (let it = 0; it < 40; it++) { const o = H.slice(); each((x, z, k) => { const a = hyp((x - 122) / 1.5, z - 350); if (a > 22) return; H[k] = lerp(o[k], (o[k - 1] + o[k + 1] + o[k - n] + o[k + n]) / 4, smooth(22, 14, a) * smooth(g.low + g.rise * 60, g.low, 0)) }) } }

// ---- 3. running and standing water. LV: the surface where it is above the sea, metres; NaN elsewhere
const LV = new Float32Array(NN).fill(NaN), near = (c, reach, f) => { // nearest point of a curve for all cells within reach
  const best = new Map(); for (let s = 0; s < c.length - 1; s++) { const [ax, az] = c[s], [bx, bz] = c[s + 1], dx = bx - ax, dz = bz - az, q = dx * dx + dz * dz || 1
    for (let j = Math.max(0, Math.ceil((Math.min(az, bz) - reach + HF) / S)); j <= Math.min(n - 1, (Math.max(az, bz) + reach + HF) / S); j++) for (let i = Math.max(0, Math.ceil((Math.min(ax, bx) - reach + HF) / S)); i <= Math.min(n - 1, (Math.max(ax, bx) + reach + HF) / S); i++) {
      const x = X(i), z = X(j), t = clamp(((x - ax) * dx + (z - az) * dz) / q, 0, 1), d = hyp(x - ax - dx * t, z - az - dz * t); if (d > reach) continue; const k = j * n + i, o = best.get(k); if (!o || d < o[0]) best.set(k, [d, s + t]) } }
  for (const [k, [d, s]] of best) f(k, d, s, X(k % n), X(k / n | 0)) }
const lay = (y, s) => { const i = Math.min(y.length - 2, s | 0); return lerp(y[i], y[i + 1], s - i) }
const streams = P.STREAMS.map(q => {
  const c = curve(q.pts, 4), g = c.map(p => get(p[0], p[1])), len = [0]; for (let i = 1; i < c.length; i++) len.push(len[i - 1] + hyp(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]))
  let y = g.map(() => q.to); if (q.from !== q.to) { let lo = q.from; y = g.map((h, i) => { const rest = len.at(-1) - len[i]; lo = Math.min(lo, Math.max(q.to, h - 1.4)); if (rest < (q.id === 'heath-water' ? 84 : 46)) lo = q.to; return lo })
    for (let it = 0; it < 6; it++) y = y.map((v, i) => i === 0 || i === y.length - 1 ? v : (y[i - 1] + 2 * v + y[i + 1]) / 4) }
  return { q, c, y }
})
const waters = (soft) => {
  for (const { q, c, y } of streams) near(c, 34, (k, d, s, x, z) => {
    const lv = lay(y, s), w = q.w * (0.85 + 0.35 * noise(x * 0.05, z * 0.05)), r = hyp(x, z); if (r < 250) return
    const bed = lerp(lv - q.deep, lv + 0.55, smooth(w * 0.35, w + 2.4, d)), wall = lv + 0.55 + Math.max(0, d - w - 2.4) * (q.from === q.to ? 0.55 : 0.8)
    H[k] = Math.min(H[k], d < w + 2.4 ? bed : wall)
    if (d > w + 0.5 && d < w + 9 && q.from !== q.to) H[k] = Math.max(H[k], lerp(lv + (q.id === 'elder-water' ? 0.45 + 0.75 * smooth(w + 1, w + 4, d) : 0.45), H[k], smooth(w + 5, w + 9, d)))
    if (q.from !== q.to && d < w + 6 && lv > 0.3) LV[k] = Math.max(Number.isNaN(LV[k]) ? -1e9 : LV[k], lv)
  })
  for (const p of P.POOLS) each((x, z, k) => { const a = Math.atan2(z - p.z, x - p.x), d = hyp((x - p.x) / p.rx, (z - p.z) / p.rz) / (1 + 0.1 * Math.sin(a * 3 + p.x) + 0.07 * Math.sin(a * 5 + p.z)); if (d > 2) return
    const m = Math.min(p.rx, p.rz); H[k] = lerp(Math.min(H[k], lerp(p.level - p.deep, p.level + 0.5, smooth(0.25, 1.12, d))), H[k], smooth(1.05, 1.7, d)); if (p.level > 0.3 && d > 1.04 && d < 1.7) H[k] = Math.max(H[k], lerp(p.level + 0.4, H[k], smooth(1.35, 1.7, d)))
    if (p.level > 0.3 && d < 1 + 6 / m) LV[k] = p.level })
}
// the ebb drains the flats through creeks that branch like trees
const creek = (x, z) => { const wx = x + 14 * (fbm(x * 0.03, z * 0.03 + 9, 2) - 0.5), wz = z + 22 * (fbm(x * 0.03 + 5, z * 0.03, 2) - 0.5), r = (f, o, w) => smooth(w, 0, Math.abs(2 * noise(wx * f + o, wz * f * 0.7) - 1)); return 0.75 * r(0.026, 3, 0.16) + 0.32 * r(0.071, 17, 0.2) }
const coast = () => each((x, z, k) => { const d = z - P.shoreZ(x) + (noise(x * 0.06, z * 0.06) - 0.5) * 5; if (d < -90) return; const west = x < 98
  const flat = d < 0 ? Math.min(H[k], 0.05 - d * 0.045) : 0.05 - d * (west ? 0.019 : 0.03) - Math.max(0, d - 46) * 0.05 + (west ? (fbm(x * 0.05, z * 0.09, 3) - 0.5) * 0.5 - creek(x, z) * smooth(3, 16, d) * smooth(98, 70, x) : 0)
  let h = d < 0 ? lerp(H[k], flat, smooth(-30, -6, d)) : flat; if (d > 0) h = Math.max(h, -9); H[k] = h })
// the white cliffs: turf to the very edge, then one step down to a narrow beach of flints; the wall itself is geometry (chalk.ts) that stands before the step. The top rises and falls like a row of sisters
const under = new Float32Array(NN), chalk = (first) => { const o = [0, 0]; each((x, z, k) => { P.chalkAt(x, z, o); const [d, s] = o; if (d < -62 || d > 40) return; const e = P.chalkEnds(s), top = 19 + 9 * Math.sin(s / 21) ** 2 + 3 * Math.sin(s / 9 + 1)
  under[k] = H[k]; if (d < -0.4) { if (first) H[k] = lerp(H[k], Math.max(H[k], top), smooth(-60, -9, d) * e); return }
  const slope = 1.5 + 1.6 * smooth(0.45, 0.7, noise(s * 0.11, 3)) * smooth(9, 2, d) - Math.max(0, d - 2) * 0.13; H[k] = lerp(under[k], Math.min(under[k], Math.max(slope, -9)), e * smooth(40, 26, d) * smooth(266, 250, inwards(x, z)[0])); if (d < 16) H[k] = lerp(H[k], Math.max(H[k], slope), e * smooth(16, 5, d)) }) }
// the salt marsh: a level lawn a metre above the sea, cut by winding creeks of a steady width that branch, and by pans that keep the tide
const marsh = () => { const M = new Float32Array(NN); const F = (x, z, f, o) => fbm(x * f + o, z * f + o * 0.7, 2), away = (x, z, f, o) => { const n = F(x, z, f, o), gx = F(x + 1, z, f, o) - n, gz = F(x, z + 1, f, o) - n; return Math.abs(n - 0.5) / Math.max(0.004, Math.hypot(gx, gz)) }
  each((x, z, k) => { { const [u, v] = inwards(x, z); if (v < 262 || u > 60 || u < -300) return }; landAt(x, z, W); const h = H[k], south = z - P.shoreZ(x), in_ = smooth(0.35, 0.75, W.saltings) * smooth(-4, -18, south) * smooth(3.2, 2.2, h) * smooth(-0.1, 0.05, h); if (!in_) return
    const lawn = Math.max(h, 0.95 + 0.5 * fbm(x * 0.05, z * 0.05 + 3, 2)), wx = x + 9 * (fbm(x * 0.045, z * 0.045 + 7, 2) - 0.5), wz = z + 9 * (fbm(x * 0.045 + 31, z * 0.045, 2) - 0.5)
    const c1 = 2.1 * smooth(4.6, 0.8, away(wx, wz * 0.8, 0.021, 4)), c2 = 1.7 * smooth(3.1, 0.6, away(wx * 0.9, wz, 0.047, 21)), pan = 1.8 * smooth(0.6, 0.72, noise(x * 0.075 + 70, z * 0.075)); H[k] = lerp(h, lawn - Math.max(c1, c2, pan), in_); M[k] = in_ })
  for (let n = 0; n < 2; n++) { const O = H.slice(); each((x, z, k) => { if (M[k] > 0) H[k] = lerp(O[k], (O[k] * 4 + 2 * (O[k - 1] + O[k + 1] + O[k - n] + O[k + n]) + O[k - n - 1] + O[k - n + 1] + O[k + n - 1] + O[k + n + 1]) / 16, M[k]) }) } }
waters(); coast(); waters(); marsh(); chalk(true)

// ---- 3b. the floor of the old forest: a cleft for the brook, moss in humps as high as one's knee or one's head
{ const RD = new Float32Array(NN).fill(99), GR = new Float32Array(NN).fill(99); P.ROADS.forEach((r, ri) => near(P.roadCurves[ri], 36, (k, d) => { const D = r.id === 'elder-gorge' ? GR : RD; D[k] = Math.min(D[k], d) })); const dry = Float32Array.from(LV)
  const st = streams.find(s => s.q.id === 'elder-water'), city = P.site('elder-city'), part = (x, z) => Math.max(smooth(-500, -440, z) * smooth(-300, -350, z) * smooth(-515, -465, x), smooth(-232, -190, z) * smooth(40, -40, z))
  near(st.c, 104, (k, d, s, x, z) => { const p = part(x + 46 * (fbm(x * 0.022 + 7, z * 0.022, 3) - 0.5), z + 46 * (fbm(x * 0.022, z * 0.022 + 31, 3) - 0.5)); if (!p) return; const e = d + (fbm(x * 0.09, z * 0.09, 3) - 0.5) * 7, lv = lay(st.y, s), tall = 6.5 + 4 * noise(s * 0.13, 7) + 5 * (fbm(x * 0.03 + 50, z * 0.03, 3) - 0.5), t = Math.min(smooth(5.5, 17, e), smooth(4.5, 15, GR[k])) * smooth(102, 24, e + 34 * (fbm(x * 0.03, z * 0.03 + 70, 2) - 0.5)) * smooth(9, 34, RD[k]) * smooth(30, 60, hyp(x - city.x, z - city.z)) * p
    H[k] = Math.max(H[k], lerp(H[k], lv + 0.5 + tall * (0.72 * smooth(0, 0.62, t) + 0.28 * t), smooth(0, 0.12, t))) })
  each((x, z, k) => { landAt(x, z, W); const w = smooth(0.55, 0.95, W.elderwood); if (!w || !Number.isNaN(dry[k]) && H[k] < dry[k] + 1.5) return; const r = Math.min(RD[k], GR[k]), n1 = noise(x * 0.17 + 3, z * 0.17), n2 = noise(x * 0.34 + 40, z * 0.34)
    H[k] += w * smooth(3.4, 7.5, r) * (1.25 * smooth(0.5, 0.78, n1) + 0.6 * smooth(0.52, 0.8, n2) - 0.25) }) }
// ---- 4. level ground where something will stand
const flats = () => { for (const p of P.SITES) near([[p.x, p.z], [p.x + 0.01, p.z]], p.flat * 2.4 + 4, (k, d, _s, x, z) => { if (hyp(x, z) < 236) return; const e = d + (noise(x * 0.12, z * 0.12) - 0.5) * 3; H[k] = lerp(p.h, H[k], smooth(p.flat * 0.9, p.flat * 2.2 + 3, e)) }) }
// the canyon: walls in three beds, a sandy floor
{ const c = curve(P.CANYON, 4), y0 = 19.5; near(c, 44, (k, d, s, x, z) => { const e = d + (fbm(x * 0.07, z * 0.07, 3) - 0.5) * 9 - 5.5, t = clamp(e / 13, 0, 1) * 3, f = t - Math.floor(t), up = (Math.floor(t) + smooth(0.45, 0.8, f)) / 3, ends = smooth(0, 9, s) * smooth(c.length - 1, c.length - 14, s); H[k] = lerp(H[k], lerp(Math.min(H[k], y0 + s * 0.02), H[k], e <= 0 ? 0 : up), ends) }) }
flats()
// Snow Cross: a hill for three runs. Between them the ground lies as the runs do, with humps and banks where nobody grooms
{ const B = 58.4, TOP = P.site('cap-slope').h, len = c => { const o = [0]; for (let i = 1; i < c.length; i++) o.push(o[i - 1] + hyp(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1])); return o }, sum = new Float32Array(NN), wt = new Float32Array(NN), dm = new Float32Array(NN).fill(999)
  // eased over 18 m above and 34 m below, one slope between
  const fall = (s, L) => { const a = 18, b = 34, v = 1 / (L - (a + b) / 2); return s < a ? v * s * s / a / 2 : s < L - b ? v * (s - a / 2) : 1 - v * (L - s) ** 2 / b / 2 }
  P.RUNS.forEach((r, ri) => { const c = P.runCurves[ri], o = len(c), L = o[o.length - 1], y = o.map(s => { let h = lerp(TOP, B, fall(s, L)); if (r.id === 'red') h += 0.75 * Math.sin((s - 50) / 19 * Math.PI * 2) * smooth(50, 62, s) * smooth(L - 52, L - 66, s); if (r.id === 'black') { const e = smooth(6, 60, s) * smooth(100, 92, s); h += e * lerp(0, 4.2, smooth(6, 92, s)) - 1.6 * smooth(93, 103, s) * smooth(L - 50, 125, s) } return h })
    console.log(r.id, L.toFixed(0) + ' m, steepest', Math.max(...y.map((v, i) => i ? (y[i - 1] - v) / (o[i] - o[i - 1]) : 0)).toFixed(2))
    near(c, 74, (k, d, s) => { const e = Math.max(0, d - r.half), w = 1 / (0.4 + e * e * e); sum[k] += lay(y, s) * w; wt[k] += w; dm[k] = Math.min(dm[k], e) }) })
  each((x, z, k) => { if (!wt[k]) return; const e = dm[k], off = smooth(0.5, 13, e), h = sum[k] / wt[k] + off * ((fbm(x * 0.045 + 3, z * 0.045, 3) - 0.42) * 9) + 0.7 * smooth(0, 1.6, e) * smooth(7, 2.5, e); H[k] = lerp(h, H[k], smooth(20, 66, e)) }) }
// its tarn, level as a table, with a low bank
each((x, z, k) => { const t = P.tarnAt(x, z); if (t < -16) return; H[k] = t > 0 ? P.TARN.y : lerp(P.TARN.y + 0.9 * smooth(0, -3.5, t), H[k], smooth(-4, -16, t)) })
// the bank of drifted snow that closes the district in: steep to the inside, long to the outside, notched where a road goes through
{ const RD = new Float32Array(NN).fill(99); P.roadCurves.forEach(c => near(c, 14, (k, d) => { RD[k] = Math.min(RD[k], d) }))
  const gates = []; P.roadCurves.forEach(c => { for (let i = 1; i < c.length; i++) if (P.crossAt(...c[i]) > 0 !== P.crossAt(...c[i - 1]) > 0) gates.push(c[i]) }) // where a trestle bars the road: only there is the bank notched, or a road that leaves at a slant leaves a way round it
  const was = H.slice(), low = (x, z) => was[Math.round((z + HF) / S) * n + Math.round((x + HF) / S)]
  each((x, z, k) => { const d = P.crossAt(x, z); if (d < -40 || d > 5 || z > -262) return; const e = d + 3 * (noise(x * 0.05 + 8, z * 0.05) - 0.5), tall = 8.5 + 3.5 * noise(x * 0.035, z * 0.035 + 20) /* a blown edge: steeper than a body climbs (1.25), all the way round */
    const gx = P.crossAt(x + 1, z) - P.crossAt(x - 1, z), gz = P.crossAt(x, z + 1) - P.crossAt(x, z - 1), l = Math.hypot(gx, gz) || 1, foot = low(x + gx / l * (3 - d), z + gz / l * (3 - d)) /* the ground one stands on before it: where the land falls away behind, the drift is so much thicker */
    H[k] += (tall + Math.max(0, Math.min(14, foot - was[k]))) * smooth(1.6, -2.6, e) * smooth(-36, -12, e) * Math.max(smooth(2.6, 4.8, RD[k]), smooth(3, 6, Math.min(99, ...gates.map(([a, b]) => Math.hypot(a - x, b - z))))) * smooth(-262, -276, z) }) }
say('water, coast, sites')

// ---- 5. roads. A pass is cut through the hills; every other road eases the ground under it
const surf = (x, z) => { const i = Math.round((x + HF) / S), j = Math.round((z + HF) / S), v = LV[j * n + i]; return Number.isNaN(v) ? 0 : v }
const profile = (r, c) => {
  const m = c.length, wet = c.map(p => { const h = get(p[0], p[1]), l = surf(p[0], p[1]); return h < l - 0.05 ? l : null })
  let y = c.map((p, i) => wet[i] !== null ? wet[i] - 0.18 : r.id === 'salt-shore' && p[1] > P.site('salt-stair').z - 16 ? p[1] > P.site('salt-stair').z + 15 && p[1] < P.site('salt-mirror').z - 14 ? -0.6 : hyp(p[0] - P.site('salt-stair').x, p[1] - P.site('salt-stair').z) < 16 ? -0.55 : Math.max(0.3, get(p[0], p[1])) : Math.max(1, get(p[0], p[1])))
  const fix = new Map([[0, y[0]], [m - 1, y[m - 1]]]); c.forEach((p, i) => { for (const q of P.SITES) if (hyp(p[0] - q.x, p[1] - q.z) < 2) fix.set(i, q.h) })
  if (r.pass) { fix.set(0, L.heightAt(...c[0])); const ks = [...fix.keys()].sort((a, b) => a - b); for (let a = 0; a < ks.length - 1; a++) for (let i = ks[a]; i <= ks[a + 1]; i++) y[i] = lerp(fix.get(ks[a]), fix.get(ks[a + 1]), (i - ks[a]) / (ks[a + 1] - ks[a])) }
  const low = c.map(p => { let l = 0; for (let a = 0; a < 6.2; a += 0.785) for (const r of [0, 4, 8]) l = Math.max(l, surf(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r)); return l > 0 ? l - 0.18 : -1e9 }), hold = () => { for (let i = 0; i < m; i++) if (y[i] < low[i]) y[i] = low[i] }
  if (r.pass) for (let i = 1; i < 5; i++) { y[i] = get(...c[i]); fix.set(i, y[i]) }
  for (const [i, v] of fix) y[i] = v
  for (let it = 0; it < 30; it++) y = y.map((v, i) => fix.has(i) || wet[i] !== null ? v : (y[i - 1] + 2 * v + y[i + 1]) / 4)
  for (let it = 0; it < 400; it++) for (let i = 1; i < m; i++) { const lim = 0.3 * hyp(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]), d = y[i] - y[i - 1]; if (Math.abs(d) > lim) { const f = (Math.abs(d) - lim) * Math.sign(d) / 2, a = fix.has(i - 1), b = fix.has(i); if (!a) y[i - 1] += b ? 2 * f : f; if (!b) y[i] -= a ? 2 * f : f } hold() }
  return y
}
P.ROADS.forEach((r, ri) => { if (!r.pass) return; const c = P.roadCurves[ri], y = profile(r, c)
  near(c, 64, (k, d, s, x, z) => { const wild = r.id === 'pass-elder' ? smooth(-238, -272, x) : 0, h = H[k], yy = lay(y, s), e = Math.max(0, d - 7 - 3 * noise(x * 0.06, z * 0.06) + wild * (3.2 - 11 * smooth(0.36, 0.7, fbm(x * 0.045 + 12, z * 0.045 + 5, 2)))), a = smooth(4, 10, s) * smooth(c.length - 1, c.length - 8, s) * (hyp(x, z) < 250 ? smooth(44, 32, d) : smooth(62, 46, d)), cut0 = yy + (e * 0.55 + e * e * 0.022) * (0.8 + 0.5 * fbm(x * 0.06, z * 0.06, 3)), up = cut0 - yy, bed = 3.8, n0 = 3 * noise(x * 0.05 + 8, z * 0.05), q = (up + n0) / bed, f = q - Math.floor(q)
    // an old forest does not leave a cut face: slumps and shelves, and humps of moss over what fell
    const cut = lerp(cut0, yy + Math.max(0, lerp(up, (Math.floor(q) + smooth(0.3, 0.85, f)) * bed - n0, 0.55) + smooth(0.5, 4, e) * (2.6 * smooth(0.48, 0.8, noise(x * 0.15 + 9, z * 0.15 + 2)) + 1.1 * (noise(x * 0.33, z * 0.33 + 7) - 0.4))), wild); H[k] = lerp(h, Math.min(h, Math.max(cut, yy)), a) }) })
{
  const sum = new Float32Array(NN), wt = new Float32Array(NN), dist = new Float32Array(NN).fill(99), on = new Float32Array(NN)
  P.ROADS.forEach((r, ri) => { const c = P.roadCurves[ri], y = profile(r, c); if (r.id === 'salt-red') c.forEach((p, i) => { for (const [x, z, long] of P.HOLLOWS) y[i] -= 0.95 * smooth(long, long * 0.45, hyp(p[0] - x, p[1] - z)) }) // worn down between its banks
    near(c, 9.5, (k, d, s) => { const w = 1 / (0.3 + d * d * d * d); sum[k] += lay(y, s) * w; wt[k] += w; dist[k] = Math.min(dist[k], d); on[k] = Math.max(on[k], r.pass ? smooth(1, 6, s) : 1) }) })
  for (let k = 0; k < NN; k++) if (wt[k]) { const r = hyp(X(k % n), X(k / n | 0)); H[k] = lerp(H[k], sum[k] / wt[k], (1 - smooth(2.6, 9, dist[k])) * on[k]) }
}
{ // the way along the cliff foot to the Sea Cave stays as it was laid
  const was = H.slice(); chalk(false); const c = P.roadCurves[P.ROADS.findIndex(r => r.id === 'salt-cave')]; near(c, 9.5, (k, d) => { H[k] = lerp(was[k], H[k], smooth(4, 9.5, d)) }) }
{ // the cellar behind the red door: a level floor cut into the bank, and the bank carried round it
  const q = P.CELLAR, S = Math.sin(q.yaw), C = Math.cos(q.yaw); each((x, z, k) => { const dx = x - q.x, dz = z - q.z; if (hyp(dx, dz) > 16) return; const u = dx * C - dz * S, v = dx * S + dz * C, side = Math.abs(u), bank = Math.max(H[k], lerp(H[k], q.floor + 2.7, smooth(13, 6, hyp(u, v + 3)) * smooth(0.6, -1.4, v)))
    const cut = smooth(4.4, 2.6, side) * smooth(-6.4, -4.4, v) * (1 - smooth(2.5, 7, v)); H[k] = lerp(bank, q.floor - 0.12, cut) }) }
say('roads')

// ---- 6. checks
if (process.env.DBG) { const ri = P.ROADS.findIndex(r => r.id === process.env.DBG), c = P.roadCurves[ri]; c.forEach(p => console.log(p.map(v => v.toFixed()).join(), get(...p).toFixed(2), surf(...p).toFixed(2))) }
let bad = 0; const fail = m => { bad++; console.log('FAIL', m) }
P.ROADS.forEach((r, ri) => { const c = P.roadCurves[ri]; let mx = 0, at, deep = 0; for (let i = 1; i < c.length; i++) { const l = hyp(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]), g = Math.abs(get(...c[i]) - get(...c[i - 1])) / l; if (g > mx) { mx = g; at = c[i] } deep = Math.max(deep, surf(...c[i]) - get(...c[i])) } if (mx > 0.48) fail(`${r.id} climbs ${mx.toFixed(2)} at ${at.map(v => v | 0)}`); if (deep > 0.7) fail(`${r.id} is ${deep.toFixed(2)} m under water`) })
for (const p of P.SITES) { const d = get(p.x, p.z) - p.h; if (Math.abs(d) > 0.8 && !p.id.endsWith('gate')) fail(`${p.id} lies ${d.toFixed(1)} m off its height`) }
let far = 0, spot; for (let x = -730; x <= 730; x += 8) for (let z = -730; z <= 730; z += 8) { if (hyp(x, z) < 300 || z > P.shoreZ(x) - 5) continue; let d = 1e9; for (const p of P.SITES) d = Math.min(d, hyp(p.x - x, p.z - z)); if (d > far) { far = d; spot = [x, z] } }
console.log(`furthest from any place: ${far.toFixed()} m at ${spot}; heights ${H.reduce((a, b) => Math.min(a, b)).toFixed(1)} to ${H.reduce((a, b) => Math.max(a, b)).toFixed(1)}`)

// ---- 7. pack: each number as its difference from what its neighbours foretell
const pack = (g, none) => { const q = new Int16Array(NN); for (let k = 0; k < NN; k++) q[k] = Number.isNaN(g[k]) ? none : Math.round(g[k] * 100); const lo = Buffer.alloc(NN), hi = Buffer.alloc(NN); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const a = i ? q[k - 1] : 0, b = j ? q[k - n] : 0, c = i && j ? q[k - n - 1] : 0, e = (q[k] - (j ? i ? a + b - c : b : a)) << 16 >> 16, zz = (e << 1 ^ e >> 31) & 65535; lo[k] = zz & 255; hi[k] = zz >> 8 } return [lo, hi] }
const bin = deflateRawSync(Buffer.concat([...pack(H, 0), ...pack(LV, -30000)]), { level: 9 }); writeFileSync('src/world/wide/ground.bin', bin); say(`ground.bin ${(bin.length / 1024).toFixed()} kB`)

// ---- 8. a picture
mkdirSync('.shots', { recursive: true }); const px = 1024, img = Buffer.alloc(px * px * 3), TINT = { valley: [120, 160, 95], saltings: [170, 185, 120], drowned: [95, 120, 90], elderwood: [70, 115, 70], whitecap: [235, 240, 250], heath: [150, 120, 150], amber: [205, 150, 85] }
const rd = new Float32Array(NN).fill(99); P.roadCurves.concat(L.pathCurves).forEach(c => near(c, 6, (k, d) => { rd[k] = Math.min(rd[k], d) }))
for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) { const x = (i - 512) * 1.5, z = (j - 512) * 1.5, h = get(x, z), dx = get(x - 1, z) - get(x + 1, z), dz = get(x, z - 1) - get(x, z + 1), l = hyp(dx, 2, dz), sh = clamp((-dx * 0.55 + 2 * 0.7 - dz * 0.55) / l * 1.25, 0.1, 1.5), k = Math.round((z + HF) / S) * n + Math.round((x + HF) / S), lv = Number.isNaN(LV[k]) ? 0 : LV[k]; landAt(x, z, W); let c = [0, 0, 0]; for (const id in TINT) for (let q = 0; q < 3; q++) c[q] += TINT[id][q] * W[id]; if (2 / l < 0.72) c = c.map((v, q) => lerp(v, [150, 142, 134][q], 0.7))
  if (h < lv) c = [60, 130, 165].map(v => v * clamp(1 + (h - lv) * 0.07, 0.4, 1)); else c = c.map(v => v * sh); if (rd[k] < 1.6) c = [240, 215, 150]; for (const p of P.SITES) if (hyp(p.x - x, p.z - z) < 4) c = p.kind === 'work' ? [255, 40, 200] : p.kind === 'sight' ? [255, 160, 0] : [220, 40, 50]; for (let q = 0; q < 3; q++) img[(j * px + i) * 3 + q] = clamp(c[q], 0, 255) }
writeFileSync('/tmp/_wide.ppm', Buffer.concat([Buffer.from(`P6 ${px} ${px} 255\n`), img])); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', '/tmp/_wide.ppm', '.shots/wide.png']); rmSync('/tmp/_wide.ppm')
say(bad ? `${bad} faults` : 'no faults'); process.exit(bad ? 1 : 0)
