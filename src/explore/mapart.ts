/** Paints the valley: watercolour washes from the layout, then ink over the top. A generator, so it can be done a few milliseconds at a time. */
import { clamp, curve, fbm, forestAt, HALF, heightAt, lakeDistAt, lerp, meadowAt, noise, normalAt, pathCurves, pathDist, poi, POIS, riverCurve, riverDistAt, rng, smooth, upperRiverCurve, waterAt, type V2 } from '../world/layout.ts'

export const ART = 1536, PX = ART / 512
export const INK = '#1d3b3a'
const G = 257, hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const mix = (a: number[], b: number[], t: number) => { a[0] += (b[0] - a[0]) * t; a[1] += (b[1] - a[1]) * t; a[2] += (b[2] - a[2]) * t }
/** Colour each place lends to the ground round it. */
const TINT: Record<string, [string, number, number]> = { lavender: ['#a68bd4', 42, .8], blossom: ['#f0a2ba', 38, .75], mushrooms: ['#6fa0c4', 36, .7], springs: ['#f0b489', 30, .75], village: ['#f2c274', 38, .7], greattree: ['#9ccb5c', 42, .7], grotto: ['#8fa3dc', 30, .75], stones: ['#b9a2d8', 32, .7], grove: ['#4f9c86', 44, .55], overlook: ['#f4c866', 34, .7], windmill: ['#f2d568', 32, .75], home: ['#efa27e', 26, .55], log: ['#86bf6a', 24, .5], arches: ['#e8c48c', 28, .6] }

/** The pens and brushes every sheet is painted with: `X`, `Z` turn metres into pixels, `PX` is how many there are to one. */
export function brushes(g: CanvasRenderingContext2D, r: () => number, X: (x: number) => number, Z: (z: number) => number, PX: number) {
  const line = (pts: V2[], w: number, a = .85, col = INK, jit = .5) => { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => { const px = X(p[0]) + (r() - .5) * jit, pz = Z(p[1]) + (r() - .5) * jit; i ? g.lineTo(px, pz) : g.moveTo(px, pz) }); g.stroke(); g.globalAlpha = 1 }
  const blobTree = (x: number, z: number, s: number, tone: string, lit: string) => { const cx = X(x), cy = Z(z), R = s * PX, n = 9, sd = r() * 6, P: [number, number][] = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + sd; P.push([cx + Math.cos(a) * R * (.86 + (r() - .5) * .2), cy - R * 1.15 + Math.sin(a) * R * .88 * (.9 + (r() - .5) * .16)]) }
    const crown = (ox: number, oy: number, k: number) => { g.beginPath(); for (let i = 0; i <= n; i++) { const p = P[i % n], q = P[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = mx - cx, dy = my - (cy - R * 1.15); const v = [cx + (p[0] - cx) * k + ox, cy - R * 1.15 + (p[1] - cy + R * 1.15) * k + oy]; if (!i) g.moveTo(v[0], v[1]); const w = P[(i + 1) % n], e = [cx + (w[0] - cx) * k + ox, cy - R * 1.15 + (w[1] - cy + R * 1.15) * k + oy]; if (i < n) g.quadraticCurveTo(cx + dx * 1.42 * k + ox, cy - R * 1.15 + dy * 1.42 * k + oy, e[0], e[1]) } }
    g.globalAlpha = .28; g.fillStyle = '#2d3f78'; g.beginPath(); g.ellipse(cx + R * .55, cy + R * .02, R * 1.15, R * .34, .12, 0, 7); g.fill()
    g.globalAlpha = 1; g.fillStyle = tone; crown(1.6, 1.4, 1); g.fill(); g.save(); g.clip(); g.fillStyle = lit; g.globalAlpha = .9; g.beginPath(); g.ellipse(cx - R * .35, cy - R * 1.55, R * .85, R * .62, -.4, 0, 7); g.fill(); g.restore()
    g.strokeStyle = INK; g.globalAlpha = .9; g.lineWidth = 1.7; crown(0, 0, 1); g.stroke(); g.lineWidth = 2.1; g.beginPath(); g.moveTo(cx - .4, cy - R * .32); g.lineTo(cx + .3, cy + R * .16); g.stroke()
    g.lineWidth = 1.1; g.globalAlpha = .7; for (let k = 0; k < 3; k++) { const t = k / 3; g.beginPath(); g.moveTo(cx + R * (.62 - t * .3), cy - R * (1.05 - t * .32)); g.lineTo(cx + R * (.32 - t * .25), cy - R * (.72 - t * .22)); g.stroke() } g.globalAlpha = 1 }
  const pine = (x: number, z: number, s: number, tone: string) => { const cx = X(x), cy = Z(z), H = s * PX * 2.5, w = s * PX * .8, tiers = 3, half = (sd: number) => { const o: [number, number][] = [[cx, cy - H]]; for (let i = 0; i < tiers; i++) { const t = (i + 1) / tiers; o.push([cx + sd * w * (.42 + t * .6) * (.92 + r() * .16), cy - H * (1 - t * .86)]); if (i < tiers - 1) o.push([cx + sd * w * (.42 + t * .6) * .45, cy - H * (1 - t * .86) - H * .035]) } return o }, L = half(-1), Rr = half(1), path = (o: number) => { g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p[0] + o, p[1] + o * .7) : g.moveTo(p[0] + o, p[1] + o * .7)); [...Rr].reverse().forEach(p => g.lineTo(p[0] + o, p[1] + o * .7)); g.closePath() }
    g.globalAlpha = .28; g.fillStyle = '#2d3f78'; g.beginPath(); g.ellipse(cx + w * .6, cy, w * 1.2, w * .32, .1, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = tone; path(1.5); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.globalAlpha = .9; path(0); g.stroke(); g.beginPath(); g.moveTo(cx, cy - H * .12); g.lineTo(cx, cy + 1); g.stroke(); g.lineWidth = 1; g.globalAlpha = .65; for (let k = 0; k < 4; k++) { const y = cy - H * (.2 + k * .16), q = w * (.75 - k * .15); g.beginPath(); g.moveTo(cx + q, y); g.lineTo(cx + q * .3, y - H * .06); g.stroke() } g.globalAlpha = 1 }
  const peak = (x: number, z: number, s: number) => { const cx = X(x), cy = Z(z), w = s * PX, h = w * (.7 + r() * .5), lean = (r() - .5) * .3 * w, L: [number, number][] = [], Rr: [number, number][] = [], n = 6; for (let i = 0; i <= n; i++) { const t = i / n, j = i && i < n ? (r() - .5) * w * .1 : 0; L.push([cx + lean - (w * .62 + lean) * Math.pow(t, .92) + j, cy - h * (1 - t)]); Rr.push([cx + lean + (w * .62 - lean) * Math.pow(t, .92) + j, cy - h * (1 - t)]) } const mid: [number, number][] = L.map((p, i) => [cx + lean * (1 - i / n) + (i ? (r() - .5) * w * .16 : 0) + w * .05 * i / n, p[1]])
    const poly = (A: [number, number][], B: [number, number][], col: string, al: number) => { g.globalAlpha = al; const q = g.createLinearGradient(0, cy - h * .55, 0, cy); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.fillStyle = q; g.beginPath(); A.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); [...B].reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fill() }
    poly(L, mid, '#eef0ea', 1); poly(mid, Rr, '#a9a6cf', 1); poly(mid.slice(0, 3), Rr.slice(0, 3), '#d3d3ea', 1); poly(L.slice(3), mid.slice(3), '#d9cfc6', .7)
    g.globalAlpha = .92; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); [...L.slice(0, 6)].reverse().forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); Rr.slice(0, 5).forEach(p => g.lineTo(...p)); g.stroke(); g.lineWidth = 1.3; g.globalAlpha = .7; g.beginPath(); mid.slice(0, 5).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke()
    for (let k = 0; k < 7; k++) { const t = .22 + k * .1, i = t * n, a = Rr[Math.min(n, Math.ceil(i))], b = mid[Math.min(n, Math.ceil(i))]; g.beginPath(); g.moveTo(a[0] - w * .02, a[1] - h * .02 * (k % 3)); g.lineTo(a[0] + (b[0] - a[0]) * (.35 + r() * .3), a[1] + h * (.05 + r() * .05)); g.stroke() } g.globalAlpha = 1 }
  return { line, blobTree, pine, peak }
}
export const TONES: [string, string][] = [['#4c9a72', '#a5cf73'], ['#5fa866', '#bcd873'], ['#3f8f80', '#86c48a'], ['#7bb055', '#cfe07a'], ['#46967a', '#93c67c']], AUT: [string, string][] = [['#d9803f', '#f2c25a'], ['#c65a45', '#eca05a']], PINK: [string, string][] = [['#e58aa6', '#fbd3dc'], ['#d9738f', '#f5bccb']]

export function* paint(): Generator<void, HTMLCanvasElement> {
  const cv = document.createElement('canvas'); cv.width = cv.height = ART; const g = cv.getContext('2d')!, r = rng(20261)
  // ---- coarse fields, 2 m apart
  const Fo = new Float32Array(G * G), Me = new Float32Array(G * G), Sh = new Float32Array(G * G), Sl = new Float32Array(G * G), He = new Float32Array(G * G), La = new Float32Array(G * G)
  for (let j = 0; j < G; j++) { for (let i = 0; i < G; i++) { const x = i * 2 - HALF, z = j * 2 - HALF, k = j * G + i, n = normalAt(x, z, 2); Fo[k] = forestAt(x, z); Me[k] = meadowAt(x, z); Sh[k] = n[0] * -.62 + n[2] * -.62 + n[1] * .48; Sl[k] = 1 - n[1]; He[k] = heightAt(x, z); La[k] = lakeDistAt(x, z) } if (j % 4 === 3) yield }
  const at = (f: Float32Array, x: number, z: number) => { const u = clamp((x + HALF) / 2, 0, G - 1.001), v = clamp((z + HALF) / 2, 0, G - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * G + i; return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + G] * (1 - a) + f[k + G + 1] * a) * b }
  // ---- washes
  const W = 768, wc = document.createElement('canvas'); wc.width = wc.height = W; const wg = wc.getContext('2d')!, im = wg.createImageData(W, W), d = im.data
  const C = Object.fromEntries(Object.entries({ low: '#cfe08c', mid: '#e2dc92', high: '#eccfa0', forest: '#5ea287', deep: '#3f8584', rock: '#cfc6da', snow: '#eef1ee', shade: '#7f7fbd', lake: '#6fc0cb', dark: '#2f8fac', shoal: '#b9e0cf' }).map(([k, v]) => [k, hex(v)])) as Record<string, number[]>
  const tints = Object.entries(TINT).map(([id, [c, R, a]]) => ({ p: poi(id), c: hex(c), R, a })), c = [0, 0, 0], tk = [0, 0, 0]
  for (let j = 0; j < W; j++) {
    for (let i = 0; i < W; i++) {
      const x0 = i / 1.5 - HALF, z0 = j / 1.5 - HALF, wob = noise(x0 * .16, z0 * .16) - .5, x = x0 + wob * 5, z = z0 + (noise(x0 * .16 + 40, z0 * .16) - .5) * 5, h = at(He, x0, z0), q = (j * W + i) * 4
      const big = fbm(x0 * .035 + 7, z0 * .035, 2), gran = noise(i * .9, j * .9), R = Math.hypot(x0, z0)
      c[0] = C.low[0]; c[1] = C.low[1]; c[2] = C.low[2]
      if (h < 0) { const dp = clamp(-h / 6, 0, 1); mix(c, C.shoal, 1); mix(c, C.lake, smooth(.0, .22, dp + (big - .5) * .2)); mix(c, C.dark, smooth(.3, 1.1, dp + (big - .5) * .7)); const e = smooth(.55, 0, -h); mix(c, C.dark, e * .45) }
      else {
        mix(c, C.mid, smooth(5, 15, h + big * 6 - 3)); mix(c, C.high, smooth(14, 34, h + big * 8 - 4))
        for (const t of tints) { const D = Math.hypot(x - t.p.x, z - t.p.z); if (D < t.R) mix(c, t.c, t.a * smooth(t.R, t.R * .25, D) * (.7 + big * .6)) }
        const f = at(Fo, x, z) + (big - .5) * .35, a = smooth(.22, .5, f); mix(c, C.forest, a * .72); mix(c, C.deep, smooth(.5, .95, f) * .55); mix(c, C.deep, smooth(.14, 0, Math.abs(f - .3)) * .3)
        const rim = smooth(206, 236, R + wob * 18); mix(c, C.rock, rim * .85); mix(c, C.snow, smooth(30, 60, h + big * 14) * rim)
        const s = at(Sh, x0, z0); tk[0] = c[0] * C.shade[0] / 255; tk[1] = c[1] * C.shade[1] / 255; tk[2] = c[2] * C.shade[2] / 255 + 20; mix(c, tk, clamp((.44 - s) * 1.5, 0, .75)); mix(c, C.snow, clamp((s - .55) * .9, 0, .4))
      }
      const m = .93 + (gran - .5) * .09 + (big - .5) * .2 + .05; d[q] = c[0] * m; d[q + 1] = c[1] * m; d[q + 2] = c[2] * m; d[q + 3] = 255
    }
    if (j % 6 === 5) yield
  }
  wg.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(wc, 0, 0, ART, ART); yield
  const X = (x: number) => (x + HALF) * PX; const { line, blobTree, pine, peak } = brushes(g, r, X, X, PX)
  g.lineCap = g.lineJoin = 'round'
  // ---- contours by marching squares
  const iso = (f: Float32Array, lv: number, w: number, a: number, keep: (x: number, z: number) => boolean, col = INK) => {
    g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = a; g.beginPath(); const e: number[] = []
    for (let j = 0; j < G - 1; j++) for (let i = 0; i < G - 1; i++) { const k = j * G + i, A = f[k] - lv, B = f[k + 1] - lv, D = f[k + G + 1] - lv, E = f[k + G] - lv; if (A > 0 && B > 0 && D > 0 && E > 0 || A <= 0 && B <= 0 && D <= 0 && E <= 0) continue; const x = i * 2 - HALF, z = j * 2 - HALF; if (!keep(x, z)) continue; e.length = 0
      if (A > 0 !== B > 0) e.push(x + 2 * A / (A - B), z); if (B > 0 !== D > 0) e.push(x + 2, z + 2 * B / (B - D)); if (D > 0 !== E > 0) e.push(x + 2 * E / (E - D), z + 2); if (E > 0 !== A > 0) e.push(x, z + 2 * A / (A - E)); if (e.length >= 4) { g.moveTo(X(e[0]), X(e[1])); g.lineTo(X(e[2]), X(e[3])) } }
    g.stroke(); g.globalAlpha = 1 }
  iso(He, 0, 5.5, .16, () => true, '#2f8fac'); iso(He, 0, 2.1, .92, () => true); yield
  ;[[-4, .5], [-8.5, .38], [-15, .28], [-24, .2]].forEach(([lv, a], i) => iso(La, lv, 1.3, a, (x, z) => noise(x * .09 + i * 9, z * .09) > .4 + i * .05)); yield
  // upper river: a wash and two banks
  { g.globalAlpha = 1; g.strokeStyle = '#6fc0cb'; g.lineWidth = 9 * PX; g.beginPath(); const up = upperRiverCurve; up.forEach((p, i) => i ? g.lineTo(X(p[0]), X(p[1])) : g.moveTo(X(p[0]), X(p[1]))); g.stroke(); const off = (s: number) => up.map((p, i) => { const a = up[Math.max(0, i - 1)], b = up[Math.min(up.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * s, p[1] + (b[0] - a[0]) / l * s] as V2 }); line(off(4.5), 2); line(off(-4.5), 2); line(off(1.4).slice(4, 22), 1.1, .5); line(off(-1.6).slice(24, 40), 1.1, .5) }
  // current lines down the lower river
  for (let k = 0; k < 34; k++) { const i = 6 + Math.floor(r() * (riverCurve.length - 14)), o = (r() - .5) * 6; line(riverCurve.slice(i, i + 3 + Math.floor(r() * 3)).map(p => [p[0] + o, p[1]] as V2).filter(p => waterAt(...p) > -99 && lakeDistAt(...p) > 2), 1.2, .45) }
  for (let k = 0; k < 46; k++) { const x = 40 + r() * 116, z = -98 + r() * 86; if (lakeDistAt(x, z) > -9 || noise(x * .05, z * .05 + 3) < .42) continue; const w = 2 + r() * 2.4; line([[x - w, z], [x - w * .5, z - .8], [x, z], [x + w * .5, z - .8], [x + w, z]], 1.3, .5) }
  yield
  // ---- hachures on slopes, following the fall of the ground
  for (let z = -214; z < 214; z += 5) { for (let x = -214; x < 214; x += 5) { const a = x + r() * 5, b = z + r() * 5, s = at(Sl, a, b); if (s < .055 || Math.hypot(a, b) > 212 || at(Fo, a, b) > .45 || heightAt(a, b) < 1 || pathDist(a, b) < 3) continue; const n = normalAt(a, b, 2), l = Math.hypot(n[0], n[2]) || 1, L = clamp(s * 16, 1.6, 6), cnt = s > .3 ? 2 : s > .18 ? 3 : 2; for (let k = 0; k < cnt; k++) { const o = (k - 1) * 1.7, px = a - n[2] / l * o, pz = b + n[0] / l * o; line([[px, pz], [px + n[0] / l * L, pz + n[2] / l * L]], s > .25 ? 1.7 : 1.1, clamp(.28 + s * 1.6, 0, .8)) } } if ((z + 214) % 40 === 0) yield }
  // falls
  { g.globalAlpha = 1; g.fillStyle = '#f2f7f1'; g.beginPath(); g.moveTo(X(127), X(-124)); g.lineTo(X(135), X(-121)); g.lineTo(X(131), X(-101)); g.lineTo(X(121), X(-104)); g.fill(); for (let k = 0; k < 6; k++) line([[128 + k * 1.2, -123.5 + k * .4], [126.5 + k * 1.3, -114], [122.5 + k * 1.6, -103.5 + (k % 2) * 2]], 1.4, .75); for (let k = 0; k < 7; k++) { const x = 119 + k * 2.3; line([[x, -101], [x + .8, -102.4], [x + 1.9, -101.6]], 1.4, .8) } }
  yield
  // ---- everything that stands up, drawn back to front
  type Th = { z: number; f: () => void }; const up: Th[] = [], near = (x: number, z: number, m: number) => POIS.some(p => Math.hypot(p.x - x, p.z - 4 - z) < m)
  for (let z = -232; z < 236; z += 7.6) for (let x = -232; x < 236; x += 7.6) { const a = x + (r() - .5) * 6, b = z + (r() - .5) * 5, R = Math.hypot(a, b); const f = at(Fo, a, b); if (R > 226 || f < .16 + r() * .5 || pathDist(a, b) < 4.4 || near(a, b, 15) || riverDistAt(a, b) < 9) continue
    const h = heightAt(a, b), pin = h > 13 ? r() < .66 : r() < .24, s = 2.7 + r() * 1.5, B = Math.hypot(a + 62, b - 168) < 46, t = B ? PINK[r() * 2 | 0] : r() < .045 ? AUT[r() * 2 | 0] : TONES[r() * 5 | 0]; up.push({ z: b, f: () => pin && !B ? pine(a, b, s, t[0]) : blobTree(a, b, s, t[0], t[1]) }) }
  // loose cherries on the walk
  for (let k = 0; k < 26; k++) { const a = -62 + (r() - .5) * 60, b = 168 + (r() - .5) * 44, t = PINK[k % 2]; if (pathDist(a, b) > 4 && !near(a, b, 13)) up.push({ z: b, f: () => blobTree(a, b, 2.8 + r(), t[0], t[1]) }) }
  // mountains round the rim
  for (let z = -262; z < 290; z += 17) for (let x = -270; x < 270; x += 25) { const a = x + (r() - .5) * 12, b = z + (r() - .5) * 8, R = Math.hypot(a, b); if (R < 236 || R > 330 || riverDistAt(a, b - 6) < 16 || (a > 118 && Math.abs(b + 122) < 24)) continue; const s = 17 + r() * r() * 30 + smooth(236, 280, R) * 12; up.push({ z: b, f: () => peak(a, b, s) }) }
  up.sort((a, b) => a.z - b.z); for (let i = 0; i < up.length; i++) { up[i].f(); if (i % 30 === 29) yield }
  // ---- paths, stitched on
  for (const p of pathCurves) { const q = curve(p.filter((_, i) => i % 3 === 0 || i === p.length - 1), 1.1), dry = q.filter(v => waterAt(...v) === -Infinity || Math.hypot(v[0] - 43, v[1] - 97) < 13); g.globalAlpha = .8; g.strokeStyle = '#f3efd9'; g.lineWidth = 9; g.beginPath(); dry.forEach((v, i) => i ? g.lineTo(X(v[0]), X(v[1])) : g.moveTo(X(v[0]), X(v[1]))); g.stroke(); for (let i = 0; i + 2 < dry.length; i += 4) line([dry[i], dry[i + 1], dry[i + 2]], 3.6, .95, '#b23a48', .8) }
  yield
  // ---- grass ticks, meadow flowers, rows of lavender
  for (let k = 0; k < 1500; k++) { const x = (r() - .5) * 430, z = (r() - .5) * 430; if (Math.hypot(x, z) > 215 || at(Fo, x, z) > .2 || heightAt(x, z) < 1 || pathDist(x, z) < 3.5 || near(x, z, 9) || at(Sl, x, z) > .1) continue; const m = at(Me, x, z), La2 = Math.hypot(x - 184, z - 26) < 36, B = Math.hypot(x + 62, z - 168) < 30
    if (La2) { for (let i = 0; i < 4; i++) line([[x + i * 1.5, z], [x + i * 1.5 + .2, z - 2.2]], 2.6, .8, i % 2 ? '#7a5aa8' : '#9a7cc8') } else if (r() < m * 1.1 || B) { g.globalAlpha = .95; for (let i = 0; i < 3; i++) { g.fillStyle = B ? '#e58aa6' : ['#c0265a', '#f4f1e2', '#f0b02e', '#7a5aa8'][(k + i) % 4]; g.beginPath(); g.arc(X(x + r() * 3), X(z + r() * 2.4), 2.2 + r() * 1.2, 0, 7); g.fill() } g.globalAlpha = 1 } else if (k % 3 === 0) { line([[x - .8, z - 1.1], [x - .2, z]], 1.1, .55); line([[x + .2, z - 1.5], [x, z]], 1.1, .55); line([[x + 1.1, z - 1], [x + .3, z]], 1.1, .55) } }
  yield
  return cv
}
void lerp
