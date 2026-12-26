/** Pure painting: no three.js and no layout, because it runs in a worker while the main thread builds the terrain. */
const rng = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const sheet = (n: number) => { if (typeof document === 'undefined') return new OffscreenCanvas(n, n) as unknown as HTMLCanvasElement; const c = document.createElement('canvas'); c.width = c.height = n; return c }
/** Every painted foliage picture, one per layer of a texture array: no atlas bleeding, one bind for all plants. */
export const L = {
  solid: 0, birch: 2, beech: 3, puff: 8, cherryPuff: 9, fern: 10, bush: 11,
  ivy: 12, daisy: 13, cornflower: 14, buttercup: 15, lupin: 16, foxglove: 17, bluebell: 18, lavender: 19, pad: 20, seedhead: 21,
  barkOak: 22, barkBirch: 23, barkBeech: 24, barkPine: 25, clover: 26, bramble: 27, petals: 28, moss: 30, stone: 31, poppy: 32,
  // Crowns (see crown.ts). r = tone, gb = how each leaf is tipped. Sprays hold four silhouettes, 2 x 2; walls tile.
  sprayOak: 1, sprayMaple: 4, sprayCherry: 5, sprayWillow: 6, sprayPine: 7, wallPine: 29, sprayBirch: 33, sprayBeech: 34, wall: 35, wallCherry: 36, sprayMoss: 37, dots: 38,
  // Orchard twigs (see fruit.ts): each leaf stands apart, so the kind can be told by it.
  twigPlum: 39, twigPear: 40, twigCherry: 41, twigSloe: 42, twigRose: 43, twigFig: 44,
  // Shore (see strand.ts).
  twigTamarisk: 45, twigPine: 46, plume: 47, sprayLimonium: 48, sprayCedar: 49, sprayGorse: 50, barkCedar: 51,
  // Snow Cross (see snow.ts).
  twigFir: 52,
} as const
export const COUNT = 53
type G = CanvasRenderingContext2D
type R = () => number
export const S = 512, TAU = Math.PI * 2
/** Grey-green ramp: shaded leaves lean blue, sunlit ones lean yellow. Multiplied by plant colour in the shader. */
const leafTone = (v: number, r: R, warm = 1) => {
  const j = (r() - 0.5) * 0.1, k = 0.5 + 0.5 * v + j
  return `rgb(${255 * Math.min(1, k * (0.8 + 0.24 * k * warm))},${255 * Math.min(1, k * 1.02)},${255 * Math.min(1, k * (1.08 - 0.34 * k * warm))})`
}
function outline(g: G, kind: string, s: number) {
  g.beginPath()
  if (kind === 'oak') {
    g.moveTo(0, s * 0.55); const n = 4
    for (const m of [1, -1]) { const P: number[][] = []
      for (let i = 0; i < n; i++) { const y = 0.42 - i * 0.26, w = [0.17, 0.29, 0.34, 0.24][i]; P.push([w * m, y - 0.05], [w * 0.55 * m, y - 0.18]) }
      if (m < 0) P.reverse()
      if (m > 0) for (let i = 0; i < P.length; i += 2) g.quadraticCurveTo(P[i][0] * 1.25 * s, (P[i][1] + 0.1) * s, P[i + 1][0] * s, P[i + 1][1] * s)
      else { g.quadraticCurveTo(0, -0.66 * s, P[0][0] * s, P[0][1] * s); for (let i = 0; i < P.length - 1; i += 2) g.quadraticCurveTo(P[i + 1][0] * 1.25 * s, (P[i + 1][1] + 0.1) * s, (P[i + 2]?.[0] ?? 0) * s, (P[i + 2]?.[1] ?? 0.55) * s) }
    }
  } else if (kind === 'maple') {
    const tips = [[-90, 0.62], [-38, 0.55], [14, 0.4], [166, 0.4], [218, 0.55]]; const ord = [2, 3, 4, 0, 1]
    g.moveTo(0, s * 0.35)
    for (const i of ord) { const a = tips[i][0] * Math.PI / 180, l = tips[i][1] * s, w = 0.2
      g.lineTo(Math.cos(a - w * 1.5) * l * 0.55, Math.sin(a - w * 1.5) * l * 0.55); g.lineTo(Math.cos(a - w) * l * 0.78, Math.sin(a - w) * l * 0.78); g.lineTo(Math.cos(a) * l, Math.sin(a) * l)
      g.lineTo(Math.cos(a + w) * l * 0.78, Math.sin(a + w) * l * 0.78); g.lineTo(Math.cos(a + w * 1.5) * l * 0.55, Math.sin(a + w * 1.5) * l * 0.55) }
  } else { const w = kind === 'birch' ? 0.38 : kind === 'willow' ? 0.13 : kind === 'round' ? 0.44 : 0.3
    g.moveTo(0, s * 0.5); g.bezierCurveTo(w * s, s * 0.3, w * s * 0.9, -s * 0.22, 0, -s * 0.55); g.bezierCurveTo(-w * s * 0.9, -s * 0.22, -w * s, s * 0.3, 0, s * 0.5) }
  g.closePath()
}
function leaf(g: G, r: R, kind: string, x: number, y: number, rot: number, s: number, v: number, fold = 1, warm = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(fold, 1)
  outline(g, kind, s); g.fillStyle = leafTone(v, r, warm); g.fill(); g.save(); g.clip()
  g.fillStyle = 'rgba(20,40,60,.16)'; g.fillRect(0, -s, s, s * 2)                    // folded half in shade
  const gr = g.createLinearGradient(0, -s * 0.55, 0, s * 0.5); gr.addColorStop(0, 'rgba(255,255,220,.22)'); gr.addColorStop(1, 'rgba(10,30,50,.22)'); g.fillStyle = gr; g.fillRect(-s, -s, s * 2, s * 2)
  g.strokeStyle = 'rgba(255,255,225,.3)'; g.lineWidth = Math.max(1, s * 0.03); g.beginPath(); g.moveTo(0, s * 0.5); g.lineTo(0, -s * 0.5)
  if (s > 50) for (let i = -2; i < 3; i++) { g.moveTo(0, i * s * 0.14); g.lineTo(s * 0.3, i * s * 0.14 - s * 0.16); g.moveTo(0, i * s * 0.14); g.lineTo(-s * 0.3, i * s * 0.14 - s * 0.16) }
  g.stroke(); g.restore(); g.restore()
}
/** A ball of leaves: dark ones behind, bright ones in front, ragged edge. */
/** Lobed scatter: a few offset sub-clumps, so no card ever reads as a disc. */
function lobes(r: R, spread: number) { const c = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU + r() * 0.8, d = spread * S * (0.42 + 0.38 * r()); return [Math.cos(a) * d, Math.sin(a) * d, spread * S * (0.3 + 0.22 * r())] }); c.push([0, 0, spread * S * 0.62])
  return () => { const q = c[Math.floor(r() * c.length)], a = r() * TAU, d = Math.sqrt(r()) * q[2]; return [q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d] } }
function cluster(g: G, r: R, kind: string, n: number, size: number, spread = 0.36) {
  const at = lobes(r, spread * (n > 280 ? 1.12 : 1))
  for (let i = 0; i < n; i++) {
    const t = i / n, [ox, oy] = at(), sh = 1.05 - 0.2 * t, x = S / 2 + ox * sh, y = S / 2 + oy * sh, a = Math.atan2(oy, ox)
    leaf(g, r, kind, x, y, a + Math.PI / 2 + (r() - 0.5) * 1.7, size * (0.75 + 0.5 * r()), 0.44 + 0.46 * t + (0.5 - y / S) * 0.24, 0.55 + 0.45 * r())
  }
}
function flower(g: G, x: number, y: number, n: number, len: number, w: number, col: (i: number) => string, rot = 0, tip = 1) {
  for (let i = 0; i < n; i++) { g.save(); g.translate(x, y); g.rotate(rot + i / n * TAU); g.fillStyle = col(i); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -len * 0.35, w * tip, -len, 0, -len); g.bezierCurveTo(-w * tip, -len, -w, -len * 0.35, 0, 0); g.fill()
    g.strokeStyle = 'rgba(90,80,140,.14)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -len * 0.2); g.lineTo(0, -len * 0.85); g.stroke(); g.restore() }
}
const disc = (g: G, x: number, y: number, rad: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill() }
function blossom(g: G, r: R, n: number, s: number, spread: number) {
  for (let i = 0; i < n * 0.25; i++) leaf(g, r, 'beech', S / 2 + (r() - 0.5) * spread * S * 1.7, S / 2 + (r() - 0.5) * spread * S * 1.7, r() * TAU, s * 1.1, 0.62, 0.7)
  const at = lobes(r, spread)
  for (let i = 0; i < n; i++) { const t = i / n, [ox, oy] = at(), sh = 1.08 - 0.2 * t, x = S / 2 + ox * sh, y = S / 2 + oy * sh
    const l = 0.7 + 0.3 * t + (0.5 - y / S) * 0.1, q = s * (0.75 + 0.45 * r()), pk = 0.76 + r() * 0.16
    g.save(); g.translate(x, y); g.rotate(r() * TAU); g.scale(1, 0.65 + 0.35 * r())
    flower(g, 0, 0, 5, q * 0.62, q * 0.44, k => `rgb(${255 * l},${255 * l * (pk + k * 0.012)},${255 * l * (pk + 0.075 + k * 0.008)})`, 0, 0.95)
    disc(g, 0, 0, q * 0.12, `rgb(${238 * l},${150 * l},${165 * l})`); g.restore() }
}
/** Flower spires, painted for the far LOD. */
function spire(g: G, r: R, n: number, w0: number, w1: number, cols: string[], blob: number, y0 = 0.72, droop = false) {
  g.strokeStyle = '#6f9446'; g.lineWidth = 11; g.beginPath(); g.moveTo(S / 2, S); g.lineTo(S / 2, S * 0.06); g.stroke()
  for (let i = 0; i < n; i++) { const t = i / n, y = lerp(S * y0, S * 0.05, t), w = lerp(w0, w1, t) * S
    for (let k = 0; k < 6; k++) { const u = (r() - 0.5) * 2, x = S / 2 + u * w, b = blob * lerp(1, 0.45, t) * (0.8 + 0.4 * r())
      g.save(); g.translate(x, y + (droop ? Math.abs(u) * 12 : 0)); g.rotate(u * (droop ? 2.2 : 1.1)); g.fillStyle = cols[Math.floor(r() * cols.length)]
      g.beginPath(); g.ellipse(0, 0, b * 0.62, b, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.24)'; g.beginPath(); g.ellipse(-b * 0.16, -b * 0.3, b * 0.26, b * 0.42, 0, 0, TAU); g.fill()
      g.fillStyle = 'rgba(40,20,90,.18)'; g.beginPath(); g.ellipse(0, b * 0.55, b * 0.5, b * 0.35, 0, 0, TAU); g.fill(); g.restore() } }
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Tileable value noise for bark. */
function tileNoise(r: R, fx: number, fy: number) {
  const g = Float32Array.from({ length: fx * fy }, () => r())
  return (u: number, v: number) => { const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), q = (p: number, o: number) => g[(o % fy) * fx + p % fx]
    return lerp(lerp(q(i, j), q(i + 1, j), s), lerp(q(i, j + 1), q(i + 1, j + 1), s), t) }
}
function bark(g: G, seed: number, f: (u: number, v: number, n: ((u: number, v: number) => number)[]) => [number, number, number]) {
  const r = rng(seed), n = [tileNoise(r, 8, 3), tileNoise(r, 22, 6), tileNoise(r, 64, 20), tileNoise(r, 5, 32), tileNoise(r, 128, 128), tileNoise(r, 150, 7)], N = 384, im = g.createImageData(N, N)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = f(i / N, j / N, n), k = (j * N + i) * 4; im.data[k] = c[0] * 255; im.data[k + 1] = c[1] * 255; im.data[k + 2] = c[2] * 255; im.data[k + 3] = 255 }
  const c = sheet(N); c.getContext('2d')!.putImageData(im, 0, 0); g.drawImage(c, 0, 0, S, S)
}
const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const furrow = (n: ((u: number, v: number) => number)[], u: number, v: number) => Math.abs(n[1](u + n[0](u, v) * 0.12, v) - 0.5) * 2

/** Tiling stretched cells: distance to the nearest crack, and a shade per plate. */
function plates(seed: number, nx: number, ny: number) {
  const r = rng(seed), P = Array.from({ length: nx * ny }, () => [0.15 + r() * 0.7, 0.05 + r() * 0.9, r()])
  return (u: number, v: number): [number, number] => { const x = (u % 1 + 1) % 1 * nx, y = (v % 1 + 1) % 1 * ny, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, t = 0
    for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const q = P[((j + dj + ny) % ny) * nx + (i + di + nx) % nx], d = Math.hypot(i + di + q[0] - x, (j + dj + q[1] - y) * 0.8); if (d < a) { b = a; a = d; t = q[2] } else if (d < b) b = d } return [b - a, t] }
}
/** Draws a stroke and its copies across the borders, so the picture tiles. */
const wrap = (x: number, y: number, m: number, f: (x: number, y: number) => void) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx > -m && x + dx < S + m && y + dy > -m && y + dy < S + m) f(x + dx, y + dy) }
const PAINT: Record<number, (g: G, r: R) => void> = {
  // Moss: thousands of little star tufts, dark hollows first, pale tips last.
  [L.moss]: (g, r) => { g.fillStyle = '#26331c'; g.fillRect(0, 0, S, S); g.lineCap = 'round'
    for (let i = 0; i < 3000; i++) { const t = i / 3000, x = r() * S, y = r() * S, z = 9 + r() * 12, a0 = r() * TAU, v = 0.16 + 0.62 * t + r() * 0.16, n = 5
      wrap(x, y, 24, (X, Y) => { g.strokeStyle = `rgb(${255 * v * (0.72 + 0.2 * t)},${255 * v},${255 * v * 0.42})`; g.lineWidth = 2.6; g.beginPath(); for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU; g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * z, Y + Math.sin(a) * z * 0.8 - 2) } g.stroke() }) } },
  // A drift of flowers seen from across the valley: loose dabs, nothing else.
  [L.dots]: (g, r) => { for (let i = 0; i < 26; i++) { const x = S * (0.08 + 0.84 * r()), y = S * (0.12 + 0.76 * r()), v = 0.72 + 0.28 * r(), k = 255 * v; g.fillStyle = `rgb(${k},${k},${k})`; g.beginPath(); g.ellipse(x, y, 34 + r() * 26, 22 + r() * 16, r() * 0.8 - 0.4, 0, TAU); g.fill() } },
  // Stone: broken planes with chipped edges, cracks and lichen rings.
  [L.stone]: (g, r) => { const N = 256, C = 6, w = N / C, pts = Array.from({ length: C * C }, (_, i) => [(i % C + 0.1 + r() * 0.8) * w, (Math.floor(i / C) + 0.1 + r() * 0.8) * w, 0.6 + r() * 0.3]), im = g.createImageData(N, N), nz = [tileNoise(r, 12, 12), tileNoise(r, 40, 40), tileNoise(r, 128, 128), tileNoise(r, 6, 22)]
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, big = nz[0](u, v), wx = i + (big - 0.5) * 35, wy = j + (nz[0](v, u) - 0.5) * 35, ci = Math.floor(wx / w), cj = Math.floor(wy / w); let d1 = 1e9, d2 = 1e9, c = 0
      for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = ci + a, Y = cj + b, mx = (X + C) % C, my = (Y + C) % C, p = pts[my * C + mx], dx = p[0] + (X - mx) * w - wx, dy = p[1] + (Y - my) * w - wy, d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; c = p[2] } else if (d < d2) d2 = d }
      const e = (d2 - d1) * 2, crack = 1 - sm(0, 5, e), chip = sm(4, 9, e) * (1 - sm(9, 22, e)); let k = c + 0.12 * (nz[1](u, v) - 0.5) + 0.16 * (nz[2](u, v) - 0.5) + 0.14 * (nz[3](u, v) - 0.5) + 0.1 * chip; k *= 1 - 0.62 * crack * sm(0.35, 0.6, big + 0.12)
      const o = (j * N + i) * 4; im.data[o] = 255 * Math.min(1, k * 1.02); im.data[o + 1] = 255 * Math.min(1, k); im.data[o + 2] = 255 * Math.min(1, k * 0.96); im.data[o + 3] = 255 }
    const c = sheet(N); c.getContext('2d')!.putImageData(im, 0, 0); g.drawImage(c, 0, 0, S, S) },
  // A whole poppy plant from the side, for the middle distance: stems, buds, cups at every tilt.
  [L.poppy]: (g, r) => { for (let s = 0; s < 7; s++) { const x = S * (0.12 + s * 0.127), y = S * (0.12 + 0.42 * ((s * 0.618) % 1)), x0 = S / 2 + (x - S / 2) * 0.35, z = 44 + r() * 14, bud = s === 2 || s === 5, tilt = (r() - 0.5) * 1.1
      g.strokeStyle = '#7d9a52'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, S); g.quadraticCurveTo(x, S * 0.6, x, y + 8); g.stroke(); g.save(); g.translate(x, y); g.rotate(tilt)
      if (bud) { g.fillStyle = '#7f9a4c'; g.beginPath(); g.ellipse(0, 6, 13, 21, 0.3, 0, TAU); g.fill(); g.fillStyle = '#d8402a'; g.beginPath(); g.ellipse(4, 0, 4, 13, 0.3, 0, TAU); g.fill() } else {
        const red = [['#8f1a18', '#c92a1e', '#e8472c'], ['#9c2016', '#d93a20', '#f26a3c'], ['#7d1420', '#b8202a', '#d93a3a']][s % 3]
        red.forEach((c, k) => { const w = z * (1.05 - k * 0.1), y1 = -z * (0.75 - k * 0.32); g.fillStyle = c; g.beginPath(); g.moveTo(0, z * 0.42); g.bezierCurveTo(-w * 1.15, z * 0.3, -w * 1.2, y1, -w * 0.5, y1 + 5); g.quadraticCurveTo(-w * 0.2, y1 - 11, 0, y1 + 3); g.quadraticCurveTo(w * 0.3, y1 - 10, w * 0.55, y1 + 4); g.bezierCurveTo(w * 1.2, y1, w * 1.15, z * 0.3, 0, z * 0.42); g.fill()
          if (k === 0) { g.fillStyle = '#24121c'; g.beginPath(); g.ellipse(0, -z * 0.2, z * 0.36, z * 0.22, 0, 0, TAU); g.fill() } }) }
      g.restore() }
    for (let k = 0; k < 9; k++) { g.strokeStyle = ['#6f9a48', '#5d8a42'][k % 2]; g.lineWidth = 9; const x = S * (0.14 + 0.09 * k); g.beginPath(); g.moveTo(S / 2, S); g.quadraticCurveTo(x, S * 0.8, x + (r() - 0.5) * 60, S * (0.68 + 0.1 * r())); g.stroke() } },
  [L.sprayOak]: (g, r) => sprays(g, r, 'oval', 0.29), [L.sprayBirch]: (g, r) => sprays(g, r, 'birch', 0.23), [L.sprayBeech]: (g, r) => sprays(g, r, 'beech', 0.28), [L.sprayMaple]: (g, r) => sprays(g, r, 'maple', 0.33),
  [L.twigPlum]: (g, r) => twigs(g, r, { n: 7, len: 0.38, w: 0.3, tip: 0.14, out: 1.15 }), [L.twigPear]: (g, r) => twigs(g, r, { n: 9, len: 0.31, w: 0.37, tip: 0.02, out: 1.1 }), [L.twigCherry]: (g, r) => twigs(g, r, { n: 8, len: 0.42, w: 0.24, tip: 0.24, out: 1.75 }),
  // Tamarisk: a wand with fine scale-leaved shoots along it, some ending in a slim catkin of flower (told from leaf by its light tone).
  [L.twigTamarisk]: (g, r) => quarters(g, (cx, y0, Q, k) => { const n = [7, 6, 8, 6][k]; g.lineCap = 'round'
    for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.15 + (r() - 0.5) * 0.12, L0 = Q * (0.62 + 0.3 * r()) * (1 - 0.25 * Math.abs(a)), bend = a * 0.5 + (r() - 0.5) * 0.5, tone = 0.5 + 0.36 * r(), tx = (r() - 0.5) * 1.2, ty = (r() - 0.5) * 1.2; let x = cx, y = y0
      for (let j = 0; j < 22; j++) { const t = j / 22, d = a + bend * t, X = x + Math.sin(d) * L0 / 22, Y = y - Math.cos(d) * L0 / 22; g.strokeStyle = t < 0.3 ? code(0.33, 0, 0) : code(tone, tx, ty); g.lineWidth = Q * (0.017 - 0.006 * t); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke()
        if (t > 0.18) for (const m of j % 2 ? [1] : [-1]) { const e = d + m * 0.55, l = Q * 0.075 * (1.15 - 0.6 * t) * (0.7 + 0.6 * r()); g.strokeStyle = code(tone * (0.88 + 0.25 * r()), tx, ty); g.lineWidth = Q * 0.0105; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.sin(e) * l, Y - Math.cos(e) * l); g.stroke() } x = X; y = Y } } }),
  // Tamarisk flower: a loose spray of slim catkins, each beaded with tiny flowers. Painted pale, coloured by the plant.
  [L.plume]: (g, r) => quarters(g, (cx, y0, Q, k) => { const lean = [0.05, 0.35, -0.15, -0.4][k], T = Q * 0.62; g.lineCap = 'round'; const one = (x: number, y: number, d: number, l: number) => { for (let j = 0; j < 17; j++) { const u = j / 16, X = x + Math.sin(d) * l * u, Y = y - Math.cos(d) * l * u + l * 0.22 * u * u, v = 175 + 80 * r(), w = Q * 0.0135 * (1.15 - 0.6 * u); disc(g, X + (r() - 0.5) * Q * 0.012, Y, w, `rgb(${v},${v * (0.86 + 0.1 * r())},${v * 0.93})`) } }
    g.strokeStyle = '#8a5a52'; g.lineWidth = Q * 0.012; g.beginPath(); g.moveTo(cx, y0); g.quadraticCurveTo(cx, y0 - T * 0.5, cx + Math.sin(lean) * T, y0 - T); g.stroke()
    for (let i = 0; i < 11; i++) { const t = 0.12 + 0.86 * i / 10, m = i % 2 ? 1 : -1; one(cx + Math.sin(lean) * T * t * t, y0 - T * t, lean * t + m * (0.8 - 0.45 * t) * (0.8 + 0.4 * r()), Q * (0.3 - 0.1 * t) * (0.8 + 0.4 * r())) } }),
  // Sea lavender from the side: wiry stalks that fork twice into a level top, flowers only in short combs at the ends. Pale; the plant colours it.
  [L.sprayLimonium]: (g, r) => quarters(g, (cx, y0, Q) => { g.lineCap = 'round'
    const go = (x: number, y: number, d: number, l: number, w: number, k: number) => { const X = x + Math.sin(d) * l, Y = y - Math.cos(d) * l; g.strokeStyle = k > 1 ? '#7f8a55' : '#8c8f66'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(d * 0.7) * l * 0.5, y - Math.cos(d * 0.7) * l * 0.5, X, Y); g.stroke()
      if (k) { const n = k === 3 ? 3 : 2 + (r() < 0.25 ? 1 : 0); for (let i = 0; i < n; i++) go(X, Y, d * 0.75 + (i / (n - 1) - 0.5) * (k === 3 ? 1.75 : 1.15) + (r() - 0.5) * 0.2, l * (k === 3 ? 0.62 : 0.6) * (0.55 + 0.85 * r()), w * 0.78, k - 1); return }
      const m = d > 0 ? 1 : -1; for (let i = 0; i < 9; i++) { const t = i / 8, v = 150 + 95 * r(), a = d + m * t * 0.9; g.fillStyle = `rgb(${v},${v * (0.84 + 0.12 * r())},${v * 0.98})`; g.beginPath(); g.ellipse(X + Math.sin(a) * Q * 0.085 * t, Y - Math.cos(a) * Q * 0.06 * t - Q * 0.006, Q * 0.0078, Q * 0.0125, a * 0.5 + (r() - 0.5) * 0.8, 0, TAU); g.fill() } }
    go(cx, y0, (r() - 0.5) * 0.16, Q * 0.34, Q * 0.017, 3) }),
  // Cedar: a thin twig hung with many small flat sprays, each one divided again, with light between them.
  // Gorse in its own colours: branched spiny shoots, small flowers crowded in short spikes. 0, 1 in full flower, 2 a little, 3 only green.
  [L.sprayGorse]: (g, r) => quarters(g, (cx, y0, Q, k) => { const n = [7, 6, 7, 8][k]; g.lineCap = 'round'; const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`, order = Array.from({ length: n }, (_, i) => i).sort((a, b) => ((a * 7 + k) % n) - ((b * 7 + k) % n))
    order.forEach((i, z) => { const lean = ((i + 0.5) / n - 0.5) * 1.75 + (r() - 0.5) * 0.12, T = Q * (0.6 + 0.3 * r()) * (1 - 0.28 * Math.abs(lean)), bend = -lean * 0.45, front = z / n, at = (t: number): [number, number, number] => { const a = lean + bend * t; return [cx + Math.sin(a) * T * t, y0 - Math.cos(a) * T * t, a + bend * t] }
      for (let j = 0; j < 40; j++) { const t = 0.12 + 0.88 * j / 39, [x, y, a] = at(t), sd = j % 2 ? 1 : -1, e = a + sd * (0.75 - 0.5 * t) * (0.7 + 0.6 * r()), l = Q * (0.11 - 0.05 * t) * (0.7 + 0.6 * r()), px = Math.cos(e) * Q * 0.0085, py = Math.sin(e) * Q * 0.0085
        g.fillStyle = mix([44, 74, 40], [142, 164, 78], Math.min(1, 0.15 + 0.45 * t + 0.25 * front + 0.2 * r())); g.beginPath(); g.moveTo(x - px, y - py); g.lineTo(x + Math.sin(e) * l, y - Math.cos(e) * l); g.lineTo(x + px, y + py); g.fill() }
      const full = k < 2 ? (i % 4 === 3 ? 0.35 : 1) : k === 2 ? (i % 3 === 0 ? 0.7 : 0) : 0, m = Math.round(34 * full), top = 0.8 + 0.14 * r()
      for (let j = 0; j < m; j++) { const t = top - (0.52 * full) * (1 - j / m), [x, y, a] = at(t), sd = j % 2 ? 1 : -1, d = Q * (0.012 + 0.03 * Math.sin(Math.min(1, (top - t) * 3 + 0.15) * 1.57)) * (0.5 + 0.7 * r()), X = x + Math.cos(a) * sd * d, Y = y + Math.sin(a) * sd * d, w = Q * (0.017 + 0.007 * r()), tone = Math.min(1, 0.2 + 0.4 * front + 0.5 * r())
        g.fillStyle = mix([196, 118, 14], [226, 150, 20], tone); g.beginPath(); g.ellipse(X, Y + w * 0.5, w * 0.95, w * 0.8, a, 0, TAU); g.fill(); g.fillStyle = mix([238, 172, 24], [255, 226, 72], tone); g.beginPath(); g.ellipse(X, Y - w * 0.15, w, w * 0.72, a + sd * 0.5, 0, TAU); g.fill() } }) }),
  [L.sprayCedar]: (g, r) => quarters(g, (cx, y0, Q, k) => { const lean = [0.05, 0.2, -0.1, -0.22][k], T = Q * [0.74, 0.7, 0.76, 0.68][k]; g.lineCap = 'round'; const line = (x: number, y: number, d: number, l: number, w: number, c: string) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(d) * l, y - Math.cos(d) * l); g.stroke() }, at = (t: number): [number, number, number] => { const a = lean * t * 1.4; return [cx + Math.sin(a) * T * t, y0 - Math.cos(a) * T * t, a] }
    for (let i = 0; i < 12; i++) { const [x, y] = at(i / 12), [X, Y] = at((i + 1) / 12); g.strokeStyle = code(0.3, 0, 0); g.lineWidth = Q * 0.016 * (1.4 - i / 12); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke() }
    /** A scaly finger: broad where it leaves the rib, a point at its end, a little curved. */
    const finger = (x: number, y: number, d: number, l: number, w: number, c: string, b: number) => { const e = d + b, X = x + Math.sin(e) * l, Y = y - Math.cos(e) * l, mx = x + Math.sin(d) * l * 0.5, my = y - Math.cos(d) * l * 0.5, px = Math.cos(d) * w, py = Math.sin(d) * w; g.fillStyle = c; g.beginPath(); g.moveTo(x - px * 0.6, y - py * 0.6); g.quadraticCurveTo(mx - px * 1.5, my - py * 1.5, X, Y); g.quadraticCurveTo(mx + px * 1.5, my + py * 1.5, x + px * 0.6, y + py * 0.6); g.fill() }
    /** One small spray: a curved rib with fingers that shorten toward its pointed end. */
    const small = (x: number, y: number, d: number, l: number, tone: number, bend: number) => { const n = Math.max(5, Math.round(l / (Q * 0.036))); let X = x, Y = y, a = d; for (let i = 0; i < n; i++) { const u = i / n, st = l / n, tx = Math.sin(a) * 0.6, ty = -Math.cos(a) * 0.5; line(X, Y, a, st, Q * 0.015 * (1.25 - 0.8 * u), code(tone * (0.72 + 0.5 * u), tx, ty)); X += Math.sin(a) * st; Y -= Math.cos(a) * st; a += bend / n
      for (const q of [-1, 1]) finger(X, Y, a + q * (0.62 - 0.22 * u), l * (0.3 - 0.17 * u) * (0.8 + 0.4 * r()) * Math.min(1, 0.55 + u * 3), Q * 0.0095, code(tone * (0.7 + 0.66 * u) * (0.9 + 0.2 * r()), tx + q * 0.3, ty), -q * 0.3) }
      finger(X, Y, a, l * 0.15, Q * 0.009, code(tone * 1.35, 0, -0.5), 0) }
    for (let i = 0; i < 12; i++) { const t = 0.08 + 0.92 * i / 11, [x, y, a] = at(t), m = i % 2 ? 1 : -1, last = i === 11; small(x, y, last ? a : a + m * (0.95 - 0.5 * t) + (r() - 0.5) * 0.3, Q * (last ? 0.24 : 0.42 - 0.14 * t) * (0.65 + 0.6 * r()), 0.44 + 0.3 * t + 0.2 * (r() - 0.5), -m * (last ? 0 : 0.55)) } }),
  // Shore pine: long needles in pairs, brushed forward into round tufts at the end of each shoot.
  [L.twigPine]: (g, r) => quarters(g, (cx, y0, Q, k) => { const lean = [0, 0.16, -0.12, -0.2][k], T = Q * 0.5, n = [25, 21, 23, 27][k]; g.lineCap = 'round'
    // One shoot, few needles: they must stay two apart, for whatever closes up in the smaller copies of this picture reads as a broad leaf from afar.
    const at = (t: number): [number, number] => [cx + Math.sin(lean) * T * t, y0 - Math.cos(lean) * T * t]; g.strokeStyle = code(0.33, 0, 0); g.lineWidth = Q * 0.022; g.beginPath(); g.moveTo(cx, y0); g.lineTo(...at(1)); g.stroke()
    for (let i = 0; i < n; i++) { const t = i / (n - 1), sd = i % 2 ? 1 : -1, [x, y] = at(0.3 + 0.7 * t ** 0.8), e = lean + sd * (1.5 - 1.42 * t) + (r() - 0.5) * 0.1, l = Q * (0.31 + 0.07 * r() + 0.05 * t), X = x + Math.sin(e - sd * 0.12) * l, Y = y - Math.cos(e - sd * 0.12) * l, mx = x + Math.sin(e) * l * 0.55, my = y - Math.cos(e) * l * 0.55, w = Q * 0.0125
      g.fillStyle = code(0.42 + 0.34 * t + 0.16 * (r() - 0.5), Math.sin(e) * 0.7, -Math.cos(e) * 0.7); const px = Math.cos(e) * w, py = Math.sin(e) * w; g.beginPath(); g.moveTo(x - px * 0.6, y - py * 0.6); g.quadraticCurveTo(mx - px, my - py, X, Y); g.quadraticCurveTo(mx + px, my + py, x + px * 0.6, y + py * 0.6); g.fill() } }),
  // Fir: a flat fan of side twigs, each thick with short blunt needles; dark along the wood, light where this year's growth ends.
  [L.twigFir]: (g, r) => quarters(g, (cx, y0, Q, k) => { const lean = [0.04, 0.16, -0.1, -0.18][k]; g.lineCap = 'round'
    const brush = (x: number, y: number, d: number, l: number, bend: number, tone: number) => { const n = Math.round(l / (Q * 0.027)); let X = x, Y = y, a = d
      for (let i = 0; i <= n; i++) { const u = i / n, tip = i === n; for (const q of tip ? [-0.5, 0, 0.5] : [-1, 1]) { const e = a + q * (0.95 - 0.35 * u) + (r() - 0.5) * 0.2, h = Q * (0.074 - 0.022 * u) * (0.85 + 0.3 * r()); g.strokeStyle = code(tone * (0.42 + 1.0 * u) * (0.88 + 0.24 * r()), Math.sin(e) * 0.6, -Math.cos(e) * 0.6); g.lineWidth = Q * 0.0125; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.sin(e) * h, Y - Math.cos(e) * h); g.stroke() }
        X += Math.sin(a) * l / n; Y -= Math.cos(a) * l / n; a += bend / n } }
    const T = Q * 0.62, at = (t: number): [number, number, number] => [cx + Math.sin(lean * t) * T * t, y0 - Math.cos(lean * t) * T * t, lean * t * 1.6]
    for (let i = 0; i < 8; i++) { const t = 0.05 + 0.83 * i / 7, [x, y, a] = at(t), m = i % 2 ? 1 : -1; brush(x, y, a + m * (1.05 - 0.4 * t), Q * (0.39 - 0.18 * t) * (0.8 + 0.4 * r()), -m * 0.45, 0.44 + 0.14 * t) }
    brush(cx, y0, 0, Q * 0.86, lean * 1.6, 0.5) }),
  [L.twigSloe]: (g, r) => twigs(g, r, { n: 15, len: 0.19, w: 0.25, out: 0.9, thorns: true }), [L.twigRose]: (g, r) => twigs(g, r, { n: 3, len: 0.66, w: 0.38, out: 1.2, leaflets: 3 }), [L.twigFig]: (g, r) => twigs(g, r, { n: 4, len: 0.56, w: 0, out: 1.15, hand: true }),
  [L.wall]: (g, r) => thatch(g, r, 'oval', 44, 1500),
  // Loose sprigs, ragged and unequal, so no spray reads as a round stamp: a few soft petals behind, single blossoms strayed over the edge.
  [L.sprayCherry]: (g, r) => quarters(g, (cx, y0, Q, k) => { const n = [44, 36, 48, 32][k], cy = y0 - Q * 0.46, arms = [3, 2, 4, 3][k], a0 = r() * TAU
    const at = (t: number): [number, number] => { const arm = Math.floor(r() * arms), a = a0 + arm / arms * TAU + (r() - 0.5) * 1.15, d = Math.pow(t, 0.7) * (0.28 + 0.15 * ((arm * 0.618 + k * 0.37) % 1)) * Q; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d] }
    for (let i = 0; i < 9; i++) { const [x, y] = at(r() * 0.6); disc(g, x, y, Q * (0.05 + 0.03 * r()), code(0.6 + 0.1 * r(), (r() - 0.5) * 0.8, (r() - 0.5) * 0.8)) }
    for (let i = 0; i < 3; i++) { const [x, y] = at(0.8); dab(g, r, 'beech', x, y, r() * TAU, Q * 0.13, 0.55) }
    for (let i = 0; i < n; i++) { const [x, y] = at(r()); if (i % 4 === 3) for (let j = 0; j < 3; j++) disc(g, x + (r() - 0.5) * Q * 0.08, y + (r() - 0.5) * Q * 0.08, Q * (0.014 + 0.012 * r()), code(0.66 + 0.2 * r(), (r() - 0.5) * 1.4, 0)); else bloom(g, r, x, y, Q * (0.044 + 0.046 * r() * r()), 0.66 + 0.32 * (i / n)) } }),
  [L.sprayMoss]: (g, r) => quarters(g, (cx, y0, Q) => { for (let i = 0; i < 46; i++) { const t = i / 46, u = r() * 2 - 1; dab(g, r, 'needle', cx + u * Q * 0.3, y0 - Q * 0.1 * (1 - u * u), u * 0.95 + (r() - 0.5) * 0.5, Q * (0.72 - 0.34 * t) * (1 - 0.35 * u * u) * (0.75 + 0.3 * r()), 0.45 + 0.4 * t + 0.14 * (r() - 0.5)) } }),
  [L.wallCherry]: (g, r) => { g.fillStyle = code(0.5, 0, 0); g.fillRect(0, 0, S, S); for (let i = 0; i < 1300; i++) { const x = r() * S, y = r() * S, z = 11 + r() * 5, s0 = Math.floor(r() * 1e6); wrap(x, y, 30, (X, Y) => bloom(g, rng(s0), X, Y, z, 0.48 + 0.4 * i / 1300)) } },
  // A hanging plume: one long stem and two short ones, needles swept toward the tip with air between them.
  [L.sprayPine]: (g, r) => quarters(g, (cx, y0, Q, k) => { const lean = [0, 0.16, -0.1, -0.2][k], H = Q * [0.74, 0.7, 0.62, 0.72][k]
    const plume = (x: number, y: number, a: number, l: number, z: number, tone: number, n: number) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), m = i % 2 ? 1 : -1; dab(g, r, 'needle', x + Math.sin(a) * l * t, y - Math.cos(a) * l * t, a + m * (0.95 - 0.8 * t) * (0.8 + 0.3 * r()), z * (1.1 - 0.35 * t), tone + 0.16 * t + 0.14 * (r() - 0.5)) } }
    for (const m of [1, -1]) plume(cx, y0 - H * (0.12 + 0.14 * r()), lean + m * 0.62, H * 0.52, Q * 0.2, 0.46, 9); plume(cx, y0, lean, H, Q * 0.29, 0.56, 17) }),
  [L.wallPine]: (g, r) => { g.fillStyle = code(0.26, 0, 0); g.fillRect(0, 0, S, S); for (let i = 0; i < 1500; i++) { const x = r() * S, y = r() * S, l = 46 + r() * 26, a = Math.PI + (r() - 0.5) * 1.9, tone = 0.3 + 0.4 * i / 1500, s0 = Math.floor(r() * 1e6); wrap(x, y, 74, (X, Y) => dab(g, rng(s0), 'needle', X, Y, a, l, tone)) } },
  // Four hanging shoots side by side, foot of the shoot at the top.
  [L.sprayWillow]: (g, r) => { for (let q = 0; q < 4; q++) for (let s = 0; s < 3; s++) { const x0 = S * (q + 0.24 + s * 0.26) / 4, len = S * (0.6 + 0.38 * r()), bow = (r() - 0.5) * 26; for (let y = 4; y < len; y += 11) { const t = y / S, m = r() < 0.5 ? 1 : -1; dab(g, r, 'slip', x0 + bow * Math.sin(t * 3), y, Math.PI - m * (0.5 - 0.2 * t), 40 * (1.1 - 0.45 * t), 0.5 + 0.35 * t + 0.16 * (r() - 0.5)) } } },
  [L.solid]: g => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S) },
  [L.birch]: (g, r) => cluster(g, r, 'birch', 230, 42, 0.41),
  [L.beech]: (g, r) => cluster(g, r, 'beech', 200, 58, 0.39),
  [L.bush]: (g, r) => cluster(g, r, 'round', 200, 48, 0.39),
  [L.puff]: (g, r) => cluster(g, r, 'beech', 330, 38, 0.4),
  [L.cherryPuff]: (g, r) => blossom(g, r, 560, 22, 0.43),
  [L.fern]: (g, r) => { g.strokeStyle = '#8a9a50'; g.lineWidth = 9; g.beginPath(); g.moveTo(S / 2, S); g.lineTo(S / 2, 12); g.stroke()
    for (let i = 0; i < 20; i++) { const t = i / 20, y = S * 0.97 - t * S * 0.94, w = S * 0.47 * Math.pow(Math.sin(Math.min(1, (t + 0.13) * 1.02) * Math.PI), 0.62) * (1 - t * 0.35)
      for (const m of [1, -1]) { const n = Math.max(3, Math.floor(w / 13)); for (let k = n; k > 0; k--) { const u = k / n, x = S / 2 + m * w * u, yy = y - w * u * 0.32, s = 25 * (1.1 - u * 0.75) * (1.12 - t * 0.6)
        for (const q of [1, -1]) { g.save(); g.translate(x, yy); g.rotate(m * 1.2 + q * 0.8); g.fillStyle = leafTone(0.62 + 0.24 * t + 0.12 * (q > 0 ? 1 : -1) + 0.1 * r(), r); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 0.34, -s * 0.3, 0, -s * 0.95); g.quadraticCurveTo(-s * 0.34, -s * 0.3, 0, 0); g.fill(); g.restore() } } } } },
  [L.ivy]: (g, r) => cluster(g, r, 'maple', 60, 105, 0.38),
  [L.bramble]: (g, r) => { cluster(g, r, 'birch', 70, 92, 0.38); for (let i = 0; i < 9; i++) { const x = S * (0.25 + r() * 0.5), y = S * (0.25 + r() * 0.5); for (let k = 0; k < 9; k++) disc(g, x + (r() - 0.5) * 20, y + (r() - 0.5) * 22, 8, i % 3 ? '#4a2140' : '#a03040') } },
  [L.clover]: (g, r) => { for (let i = 0; i < 34; i++) { const x = S * (0.1 + 0.8 * r()), y = S * (0.1 + 0.8 * r()), a = r() * TAU, v = 0.5 + 0.4 * i / 34; for (let k = 0; k < 3; k++) leaf(g, r, 'round', x + Math.cos(a + k * TAU / 3) * 17, y + Math.sin(a + k * TAU / 3) * 17, a + k * TAU / 3 + Math.PI / 2, 40, v) } },
  [L.daisy]: (g, r) => { const s = S / 2; flower(g, s, s, 21, s * 0.94, 34, i => i % 2 ? '#fffdf6' : '#eeeaf4', r()); flower(g, s, s, 15, s * 0.8, 32, () => '#fffef9', r()); disc(g, s, s, s * 0.27, '#d8921c'); disc(g, s - 6, s - 8, s * 0.22, '#f4bd35'); for (let i = 0; i < 60; i++) disc(g, s + (r() - 0.5) * 100, s + (r() - 0.5) * 100, 4, i % 2 ? '#ffd95e' : '#c57f14') },
  [L.cornflower]: (g, r) => { const s = S / 2; flower(g, s, s, 11, s * 0.96, 74, i => i % 2 ? '#4c6fe0' : '#3f5ccd', r(), 1.5); flower(g, s, s, 9, s * 0.66, 50, () => '#6d8cf0', r(), 1.5); for (let i = 0; i < 40; i++) disc(g, s + (r() - 0.5) * 110, s + (r() - 0.5) * 110, 9, i % 3 ? '#5a3aa8' : '#8f63d6') },
  [L.buttercup]: (g, r) => { const s = S / 2; flower(g, s, s, 5, s * 0.95, 190, i => i % 2 ? '#ffd83a' : '#fbcb22', r(), 0.95); flower(g, s, s, 5, s * 0.6, 100, () => '#ffe566', r()); disc(g, s, s, 44, '#dda312'); for (let i = 0; i < 26; i++) disc(g, s + Math.cos(i) * 62, s + Math.sin(i) * 62, 9, '#f2b51c') },
  [L.lupin]: (g, r) => spire(g, r, 24, 0.2, 0.04, ['#6f62cf', '#8a78e2', '#5c55c2', '#b9a4f0', '#d9c4f4'], 34, 0.8),
  [L.foxglove]: (g, r) => spire(g, r, 15, 0.22, 0.04, ['#cf6fa8', '#b95595', '#e08fbd', '#d47bb0'], 50, 0.76, true),
  [L.lavender]: (g, r) => { for (let s = 0; s < 8; s++) { const x = S * (0.1 + s * 0.114 + (r() - 0.5) * 0.05), y0 = S * (0.04 + 0.34 * r()); g.strokeStyle = '#8fa06c'; g.lineWidth = 6; g.beginPath(); g.moveTo(S / 2 + (x - S / 2) * 0.4, S); g.quadraticCurveTo(x, S * 0.7, x, y0); g.stroke()
    for (let i = 0; i < 30; i++) { const t = i / 30; g.fillStyle = ['#8e76cf', '#a48ee0', '#7660b8', '#b7a5ea'][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(x + (r() - 0.5) * 26 * (1 - t * 0.5), y0 + (1 - t) * S * 0.3 + (i % 5 === 0 ? 34 : 0), 9, 13, r(), 0, TAU); g.fill() } } },
  [L.bluebell]: (g, r) => { for (let s = 0; s < 5; s++) { const dir = s % 2 ? 1 : -1, foot = S * (0.42 + 0.04 * s), top = S * (0.07 + 0.42 * ((s * 0.37) % 1)), kx = S * (0.2 + 0.15 * s), tip = kx + dir * S * 0.13, P = (t: number) => { const a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), d = t ** 3; return [a * foot + b * foot + c * kx + d * tip, a * S + b * S * 0.6 + c * (top - S * 0.09) + d * (top + S * 0.09)] }
    g.strokeStyle = ['#6f8f58', '#5f8450'][s % 2]; g.lineWidth = 7; g.beginPath(); for (let i = 0; i <= 20; i++) { const [x, y] = P(i / 20); i ? g.lineTo(x, y) : g.moveTo(x, y) } g.stroke()
    for (let i = 0; i < 8; i++) { const [x, y] = P(0.6 + i * 0.057), z = 1.1 - i * 0.05; g.save(); g.translate(x + dir * 4, y); g.rotate(-dir * (0.15 + r() * 0.35)); g.scale(z, z); g.fillStyle = ['#5f6fd2', '#7383e2', '#8a7fe0', '#5563c4'][Math.floor(r() * 4)]; g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(0, -12, 9, 0); g.lineTo(12, 26); g.lineTo(18, 34); g.lineTo(5, 30); g.lineTo(0, 37); g.lineTo(-5, 30); g.lineTo(-18, 34); g.lineTo(-12, 26); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-6, 2, 4, 20); g.restore() } } },
  [L.pad]: (g, r) => { const s = S / 2; g.fillStyle = '#b9cf86'; g.beginPath(); g.moveTo(s, s); g.arc(s, s, s * 0.94, 0.2, TAU - 0.12); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,220,.4)'; g.lineWidth = 5; for (let i = 0; i < 15; i++) { const a = 0.3 + i / 15 * 5.8; g.beginPath(); g.moveTo(s, s); g.lineTo(s + Math.cos(a) * s * 0.88, s + Math.sin(a) * s * 0.88); g.stroke() } g.strokeStyle = 'rgba(150,90,60,.5)'; g.lineWidth = 9; g.beginPath(); g.arc(s, s, s * 0.92, 0.22, TAU - 0.14); g.stroke(); void r },
  [L.seedhead]: (g, r) => { for (let s = 0; s < 9; s++) { const x = S * (0.08 + s * 0.105), top = S * (0.03 + 0.34 * r()), b = (r() - 0.35) * 90, x0 = S / 2 + (x - S / 2) * 0.4; g.strokeStyle = ['#a9bb6a', '#c3c07c', '#93ad5c'][s % 3]; g.lineWidth = 4.5; g.beginPath(); g.moveTo(x0, S); g.quadraticCurveTo(x, S * 0.5, x + b, top); g.stroke()
    const len = S * (0.17 + 0.1 * r()), fat = s % 3 === 0; for (let i = 0; i < 17; i++) { const t = i / 17, y = top + t * len, cx = x + b * (1 - t * 0.55); for (const m of [1, -1]) { const w = (fat ? 4 : 9) * Math.sin((t + 0.06) * 2.7) * (0.7 + 0.6 * r()); g.fillStyle = ['#e2d59b', '#cfc07c', '#efe5bb', '#c9a994', '#b9bf79'][Math.floor(r() * 5)]; g.beginPath(); g.ellipse(cx + m * w, y, 1.9, 7, m * 0.6, 0, TAU); g.fill() } } }
    for (let k = 0; k < 7; k++) { g.strokeStyle = ['#8db052', '#79a049'][k % 2]; g.lineWidth = 7; const x = S * (0.2 + 0.1 * k); g.beginPath(); g.moveTo(S / 2 + (x - S / 2) * 0.5, S); g.quadraticCurveTo(x, S * 0.65, x + (r() - 0.5) * 150, S * (0.42 + 0.2 * r())); g.stroke() } },
  [L.petals]: (g) => { flower(g, S / 2, S * 0.95, 1, S * 0.9, S * 0.5, () => '#ffffff', 0, 0.9) },
  // Plated bark: long lozenges split by deep fissures, grain running down each plate.
  [L.barkOak]: g => { const c = plates(41, 9, 5); bark(g, 5, (u, v, n) => { const [e, t] = c(u + (n[0](u, v) - 0.5) * 0.13 + (n[1](u, v) - 0.5) * 0.03, v + (n[1](u, v) - 0.5) * 0.1), d = sm(0.0, 0.34, e), lip = sm(0.16, 0.34, e) * (1 - sm(0.34, 0.6, e)), grain = n[5](u + (n[0](u, v) - 0.5) * 0.13, v), k = 0.5 + d * (0.2 + 0.12 * t) + 0.09 * lip + (grain - 0.5) * 0.12 * (0.35 + 0.65 * d) + (n[2](u, v) - 0.5) * 0.06; return [k * lerp(0.9, 1.03, d), k * lerp(0.84, 0.95, d), k * lerp(0.98, 0.86, d)] }) },
  [L.barkBirch]: g => bark(g, 9, (u, v, n) => { const b = n[3](u, v), l = sm(0.7, 0.8, b) * sm(0.35, 0.55, n[1](u, v * 0.9)), s = 0.9 + 0.1 * n[2](u, v) - 0.13 * sm(0.45, 0.8, n[0](u, v)), k = lerp(s, 0.16, l); return [k, k * lerp(0.975, 0.92, l), k * lerp(0.93, 0.88, l)] }),
  [L.barkBeech]: g => bark(g, 13, (u, v, n) => { const sc = sm(0.72, 0.8, n[3](u, v)) * sm(0.4, 0.6, n[1](u, v)), li = sm(0.55, 0.75, n[1](u * 0.5, v * 2)), k = 0.6 + 0.22 * n[0](u, v) + 0.14 * n[2](u, v) + 0.06 * n[4](u, v) - 0.26 * sc + 0.1 * li; return [k * lerp(1, 0.93, li), k, k * lerp(0.92, 0.84, li)] }),
  // Old cedar: long flat strips, a hand wide and taller than a badger, that part, cross and peel, with fine fibre running down them.
  [L.barkCedar]: g => { const c = plates(91, 13, 2), f = plates(33, 40, 4); bark(g, 23, (u, v, n) => { const w = u + (n[0](u, v) - 0.5) * 0.07 + (n[1](u, v) - 0.5) * 0.02, [e, t] = c(w, v + (n[0](v, u) - 0.5) * 0.2), [e2, t2] = f(w + 0.015 * (n[1](u, v) - 0.5), v), d = sm(0.03, 0.24, e), d2 = sm(0, 0.26, e2), lip = sm(0.12, 0.26, e) * (1 - sm(0.26, 0.5, e)), k = 0.2 + d * (0.36 + 0.24 * t) + 0.1 * lip + (d2 - 0.6) * 0.24 * (0.3 + 0.7 * d) + (t2 - 0.5) * 0.16 * d + (n[5](w, v) - 0.5) * 0.14, grey = d * sm(0.35, 0.8, t); return [k * lerp(1.12, 0.98, grey), k * lerp(0.8, 0.95, grey), k * lerp(0.72, 0.93, grey)] }) },
  [L.barkPine]: g => { const c = plates(77, 9, 7); bark(g, 17, (u, v, n) => { const [e, t] = c(u + (n[0](u, v) - 0.5) * 0.1, v + (n[1](u, v) - 0.5) * 0.06), d = sm(0.02, 0.26, e), k = 0.56 + d * (0.17 + 0.18 * t) + (n[2](u, v) - 0.5) * 0.14 * d; return [k * 1.05, k * lerp(0.72, 0.84, d), k * lerp(0.66, 0.68, d)] }) },
}
/** Stored so that the sampler's sRGB decoding gives the plain number back. */
const enc = (v: number) => { v = Math.min(1, Math.max(0, v)); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)) }
const code = (tone: number, tx: number, ty: number) => `rgb(${enc(tone)},${enc(0.5 + tx * 0.5)},${enc(0.5 + ty * 0.5)})`
/** One brush-mark leaf: a flat plane of light with a soft fold, darker toward the stalk. Points along -y from its foot. */
function dab(g: G, r: R, shape: string, x: number, y: number, rot: number, len: number, tone: number) {
  const tx = (r() - 0.5) * 1.5, ty = (r() - 0.5) * 1.5, w = len * ({ oval: 0.225, birch: 0.35, beech: 0.24, maple: 0.4, needle: 0.085, slip: 0.12 }[shape] ?? 0.26) * (0.8 + 0.4 * r()), bend = (r() - 0.5) * len * 0.22
  const path = (k: number) => { g.beginPath(); g.moveTo(0, 0)
    if (shape === 'maple') { const q = len * k; g.bezierCurveTo(w * 0.9, 0, w * 1.25, -q * 0.28, w * 0.98, -q * 0.46); g.quadraticCurveTo(w * 0.42, -q * 0.52, bend * 0.6, -q); g.quadraticCurveTo(-w * 0.42, -q * 0.52, -w * 0.98, -q * 0.46); g.bezierCurveTo(-w * 1.25, -q * 0.28, -w * 0.9, 0, 0, 0) }
    else { g.bezierCurveTo(w * 1.3, -len * 0.25, w * 1.1 + bend, -len * 0.7, bend, -len); g.bezierCurveTo(-w * 1.1 + bend, -len * 0.7, -w * 1.3, -len * 0.25, 0, 0) } g.closePath() }
  g.save(); g.translate(x, y); g.rotate(rot); path(1); const gr = g.createLinearGradient(0, 0, 0, -len); gr.addColorStop(0, code(tone * 0.72, tx, ty)); gr.addColorStop(0.45, code(tone, tx, ty)); gr.addColorStop(1, code(tone * 1.07, tx, ty)); g.fillStyle = gr; g.fill()
  g.clip(); g.fillStyle = code(tone * 0.9, tx - 0.35, ty); g.globalAlpha = 0.55; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(bend * 0.4, -len * 0.5, bend, -len); g.lineTo(w * 3, -len); g.lineTo(w * 3, 0); g.fill(); g.restore()
}
/** An open five-petal blossom with a darker heart. */
function bloom(g: G, r: R, x: number, y: number, z: number, tone: number) {
  const tx = (r() - 0.5) * 1.3, ty = (r() - 0.5) * 1.3, a0 = r() * TAU, sq = 0.68 + 0.32 * r()
  // A soft dark edge underneath keeps each flower apart from the next.
  for (let k = 0; k < 5; k++) { const a = a0 - 0.25 * TAU + k / 5 * TAU; disc(g, x + Math.cos(a) * z * 0.55 + z * 0.06, y + Math.sin(a) * z * 0.55 * sq + z * 0.12, z * 0.36, code(tone * 0.72, tx, ty)) }
  g.save(); g.translate(x, y); g.rotate(a0); g.scale(1, sq)
  for (let k = 0; k < 5; k++) { g.save(); g.rotate(k / 5 * TAU); g.fillStyle = code(tone * (0.86 + 0.24 * r()), tx + (r() - 0.5) * 0.5, ty + (r() - 0.5) * 0.4); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(z * 0.5, -z * 0.3, z * 0.6, -z * 1.2, 0, -z * 0.8); g.bezierCurveTo(-z * 0.6, -z * 1.2, -z * 0.5, -z * 0.3, 0, 0); g.fill(); g.restore() }
  disc(g, 0, 0, z * 0.11, code(tone * 0.7, tx, ty)); g.restore()
}
const quarters = (g: G, f: (cx: number, y0: number, Q: number, k: number) => void) => { const Q = S / 2; [[0, Q], [Q, Q], [0, 0], [Q, 0]].forEach(([ox, oy], k) => { g.save(); g.beginPath(); g.rect(ox + 3, oy + 3, Q - 6, Q - 6); g.clip(); f(ox + Q / 2, oy + Q * 0.96, Q, k); g.restore() }) }
/** Four sprays, each rooted at the bottom of its quarter: a fan, a leaning twig, a trio, a loose drooping one. */
function sprays(g: G, r: R, shape: string, len: number) {
  const Q = S / 2, at = [[0, Q], [Q, Q], [0, 0], [Q, 0]]
  at.forEach(([ox, oy], k) => { g.save(); g.beginPath(); g.rect(ox + 3, oy + 3, Q - 6, Q - 6); g.clip(); const cx = ox + Q / 2, y0 = oy + Q * 0.96, lean = [0, 0.35, -0.12, -0.4][k], n = [18, 20, 15, 18][k], tall = [0.62, 0.68, 0.54, 0.7][k] * Q
    const L: [number, number, number, number][] = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), m = i % 2 ? 1 : -1, a = lean * t + m * (0.8 - t * 0.5) * (0.7 + 0.5 * r()), out = m * r() * (0.3 - 0.2 * t) * Q, px = cx + Math.sin(lean) * tall * t + out, py = y0 - tall * t - Math.abs(out) * 0.45; L.push([px, py, i === n - 1 ? lean : a, len * Q * (0.65 + 0.6 * r()) * (1 - 0.12 * t)]) }
    L.forEach((q, i) => dab(g, r, shape, q[0], q[1], q[2], q[3], 0.62 + 0.3 * i / n + 0.12 * (r() - 0.5))); g.restore() })
}
/** One orchard leaf with its stalk at 0,0: w is half width over length, tip how long the point is drawn out. */
function blade(g: G, r: R, x: number, y: number, rot: number, len: number, w: number, tip: number, tone: number) {
  const tx = (r() - 0.5) * 1.5, ty = (r() - 0.5) * 1.5, b = (r() - 0.5) * len * 0.16, W = len * w * (0.72 + 0.4 * r()), st = len * 0.14
  const path = () => { g.beginPath(); g.moveTo(0, -st); g.bezierCurveTo(W * 1.25, -st - len * 0.06, W * 1.3 + b, -len * (0.86 - tip), b, -len); g.bezierCurveTo(-W * 1.3 + b, -len * (0.86 - tip), -W * 1.25, -st - len * 0.06, 0, -st); g.closePath() }
  g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = code(0.4, tx, ty); g.lineWidth = Math.max(2, len * 0.05); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -st * 1.4); g.stroke()
  g.lineWidth = 3; g.strokeStyle = code(tone * 0.55, tx, ty); path(); g.stroke(); const gr = g.createLinearGradient(0, 0, 0, -len); gr.addColorStop(0, code(tone * 0.76, tx, ty)); gr.addColorStop(0.5, code(tone, tx, ty)); gr.addColorStop(1, code(tone * 1.08, tx, ty)); g.fillStyle = gr; g.fill()
  g.save(); g.clip(); g.fillStyle = code(tone * 0.84, tx - 0.4, ty); g.globalAlpha = 0.6; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(b * 0.4, -len * 0.5, b, -len); g.lineTo(len, -len); g.lineTo(len, 0); g.fill(); g.restore()
  g.strokeStyle = code(Math.min(1, tone * 1.25), tx, ty); g.lineWidth = Math.max(1.5, len * 0.022); g.beginPath(); g.moveTo(0, -st); g.quadraticCurveTo(b * 0.4, -len * 0.5, b * 0.9, -len * 0.9); g.stroke(); g.restore()
}
/** A leaf with rounded fingers, like a fig's. */
function hand(g: G, r: R, x: number, y: number, rot: number, len: number, tone: number) {
  const tx = (r() - 0.5) * 1.4, ty = (r() - 0.5) * 1.4; g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = code(0.5, tx, ty); g.lineWidth = len * 0.05; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len * 0.3); g.stroke(); g.translate(0, -len * 0.3)
  for (const [c, k] of [[code(tone * 0.55, tx, ty), 1.05], [code(tone, tx, ty), 1]] as const) { g.fillStyle = c; for (const [a, l, w] of [[-1.75, 0.36, 0.13], [1.75, 0.36, 0.13], [-0.85, 0.58, 0.14], [0.85, 0.58, 0.14], [0, 0.7, 0.16]]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-len * 0.07, len * 0.04); g.bezierCurveTo(-len * w * 0.7 * k, -len * l * 0.4, -len * w * 1.5 * k, -len * l * k, 0, -len * l * k); g.bezierCurveTo(len * w * 1.5 * k, -len * l * k, len * w * 0.7 * k, -len * l * 0.4, len * 0.07, len * 0.04); g.fill(); g.restore() } }
  g.strokeStyle = code(Math.min(1, tone * 1.28), tx, ty); g.lineWidth = Math.max(1.5, len * 0.018); for (const [a, l] of [[-0.85, 0.5], [0.85, 0.5], [0, 0.62], [-1.75, 0.28], [1.75, 0.28]]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * len * l, -Math.cos(a) * len * l); g.stroke() }
  g.restore()
}
/** Four twigs with their leaves set one by one along the stem. */
function twigs(g: G, r: R, o: { n: number; len: number; w: number; tip?: number; /** 0 stands up along the twig, 1.5 square to it, more hangs back */ out: number; thorns?: boolean; leaflets?: number; hand?: boolean }) {
  quarters(g, (cx, y0, Q, k) => { const lean = [0.05, 0.3, -0.12, -0.32][k], tall = Q * (o.hand ? 0.42 : [0.7, 0.74, 0.62, 0.72][k]), at = (t: number): [number, number, number] => { const a = lean * (0.4 + t); return [cx + Math.sin(a) * tall * t, y0 - Math.cos(a) * tall * t, a] }
    g.strokeStyle = code(0.34, 0, 0); g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const [x, y] = at(i / 8), [X, Y] = at((i + 1) / 8); g.lineWidth = Q * 0.024 * (1.2 - i / 10); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke() }
    if (o.thorns) for (let i = 0; i < 6; i++) { const [x, y, a] = at(0.12 + i * 0.14), m = i % 2 ? 1 : -1; g.lineWidth = Q * 0.013; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * m * Q * 0.12, y - Q * 0.05); g.stroke() }
    const N = o.n + (k & 1), L: [number, number, number, number, number][] = []
    for (let i = 0; i < N; i++) { const t = 0.1 + 0.9 * i / (N - 1), [x, y, a] = at(t), last = i === N - 1, m = i % 2 ? 1 : -1; L.push([x, y, last ? a : a + m * o.out * (1.05 - 0.35 * t) * (0.6 + 0.8 * r()), o.len * Q * (0.78 + 0.4 * r()) * (last ? 1 : 1.05 - 0.2 * t), 0.58 + 0.3 * r()]) }
    for (const j of L.map((_, i) => i).sort(() => r() - 0.5)) { const [x, y, a, l, v] = L[j]
      if (o.hand) hand(g, r, x, y, a, l, v)
      else if (o.leaflets) { const n = o.leaflets; g.strokeStyle = code(0.45, 0, 0); g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l * 0.8, y - Math.cos(a) * l * 0.8); g.stroke(); for (let q = 0; q <= n * 2; q++) { const u = q === n * 2 ? 0.78 : 0.24 + 0.5 * Math.floor(q / 2) / Math.max(1, n - 1), m = q % 2 ? 1 : -1; blade(g, r, x + Math.sin(a) * l * u, y - Math.cos(a) * l * u, q === n * 2 ? a : a + m * 1.05, l * 0.36, o.w, o.tip ?? 0.1, v + 0.1 * (r() - 0.5)) } }
      else blade(g, r, x, y, a, l, o.w, o.tip ?? 0.1, v) } })
}
/** Tiling thatch of the same leaves, for the hull that shows between sprays. */
function thatch(g: G, r: R, shape: string, len: number, n: number) {
  g.fillStyle = code(0.3, 0, 0); g.fillRect(0, 0, S, S)
  for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, a = Math.PI + (r() - 0.5) * 3.4, l = len * (0.75 + 0.5 * r()), tone = 0.34 + 0.4 * (i / n) + 0.1 * (r() - 0.5), s0 = Math.floor(r() * 1e6); wrap(x, y, l * 1.1, (X, Y) => dab(g, rng(s0), shape, X, Y, a, l, tone)) }
}
const SOLID = new Set<number>([L.solid, L.barkOak, L.barkBirch, L.barkBeech, L.barkPine, L.barkCedar, L.moss, L.stone])
export function paintLayers(): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(S * S * 4 * COUNT), c = sheet(S)
  // Painted upside down, so row 0 of the texture is the bottom of the picture and v points up.
  const g = c.getContext('2d', { willReadFrequently: true })!; g.setTransform(1, 0, 0, -1, 0, S)
  for (let k = 0; k < COUNT; k++) {
    g.clearRect(0, 0, S, S); PAINT[k](g, rng(900 + k))
    const px = g.getImageData(0, 0, S, S).data
    if (!SOLID.has(k)) {
      // Transparent texels take the average colour so mip levels do not darken at the edges.
      let R = 0, G = 0, B = 0, n = 1; for (let i = 0; i < px.length; i += 28) if (px[i + 3] > 200) { R += px[i]; G += px[i + 1]; B += px[i + 2]; n++ }
      R /= n; G /= n; B /= n
      const u32 = new Uint32Array(px.buffer), fill = (B << 16) | (G << 8) | R
      for (let i = 0; i < u32.length; i++) if (u32[i] >>> 24 < 12) u32[i] = fill
    }
    data.set(px, k * S * S * 4)
  }
  return data
}
