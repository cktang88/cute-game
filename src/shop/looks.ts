/** Every picture the shop paints for itself: wood, cloth, stone, and the studio that jewelry reflects. Pure numbers, no three.js, so a worker can do it. */
// The same noise as the map's, copied: importing the map would make the worker build the terrain first.
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** Value noise, 0..1 */
function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10)
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v)
}
function fbm(x: number, y: number, oct = 4) {
  let s = 0, a = 0.5, n = 0
  for (let i = 0; i < oct; i++) { s += a * noise(x, y); n += a; a *= 0.5; const t = x; x = x * 1.6 + y * 1.2 + 17.3; y = y * 1.6 - t * 1.2 + 9.1 }
  return s / n
}
export interface Look { size: number; col: Uint8Array<ArrayBuffer>; nor: Uint8Array<ArrayBuffer>; rgh: Uint8Array<ArrayBuffer> }
type Px = (u: number, v: number) => { c: [number, number, number]; h: number; r?: number }
/** Periodic noise: blends two copies so the seam vanishes. */
const per = (u: number, v: number, fx: number, fy: number, o = 3, s = 0) => {
  const w = u > 0.8 ? smooth(0.8, 1, u) : 0, z = v > 0.8 ? smooth(0.8, 1, v) : 0, x = u * fx + s, y = v * fy + s; let a = fbm(x, y, o) // most of the tile needs only the one copy
  if (w) a = a * (1 - w) + fbm(x - fx, y, o) * w
  if (z) { let b = fbm(x, y - fy, o); if (w) b = b * (1 - w) + fbm(x - fx, y - fy, o) * w; a = a * (1 - z) + b * z }
  return a
}
const RECIPES = {
  wood: [384, 2.2, (u, v) => {
    // u runs along the grain
    const warp = per(u, v, 2.2, 3, 3) * 0.16, y = v + warp, ring = Math.sin(y * 44 + per(u, v, 3, 9, 3, 7) * 7) * 0.5 + 0.5, fine = per(u, v, 6, 120, 2, 31), crack = smooth(0.70, 0.79, per(u, v, 3, 46, 2, 77))
    const g = 0.80 + ring * 0.09 + (fine - 0.5) * 0.16 - crack * 0.15, w = per(u, v, 3, 5, 3, 15)
    return { c: [clamp(g * (0.98 + w * 0.12), 0, 1), clamp(g * (0.84 + w * 0.12), 0, 1), clamp(g * (0.68 + w * 0.16), 0, 1)], h: ring * 0.3 + fine * 0.3 - crack * 0.8, r: 0.72 + 0.2 * fine + crack * 0.1 }
  }],
  paint: [256, 1.8, (u, v) => {
    const s = per(u, v, 4, 90, 2, 3), b = per(u, v, 5, 6, 4, 40), chip = smooth(0.71, 0.74, per(u, v, 12, 22, 3, 60)), g = 0.86 + (s - 0.5) * 0.12 + (b - 0.5) * 0.22
    return { c: chip ? [g * 0.72, g * 0.62, g * 0.5] : [g, g, g], h: s * 0.6 - chip * 0.9, r: 0.55 + b * 0.25 + chip * 0.2 }
  }],
  weave: [256, 1, (u, v) => { const a = Math.sin(u * Math.PI * 32), b = Math.sin(v * Math.PI * 32), o = (Math.floor(u * 32) + Math.floor(v * 32)) % 2 ? Math.abs(a) : Math.abs(b), g = 0.84 + o * 0.12 + (per(u, v, 5, 5, 3) - 0.5) * 0.2; return { c: [g, g, g], h: o * 0.5, r: 0.95 } }],
  stone: [256, 2.4, (u, v) => { const a = per(u, v, 6, 6, 5), b = per(u, v, 30, 30, 3, 9), l = smooth(0.6, 0.7, per(u, v, 9, 9, 4, 50)), g = 0.6 + a * 0.4 + (b - 0.5) * 0.3; return { c: [g * (1 - l * 0.25), g * (0.98 - l * 0.04), g * (0.93 - l * 0.4)], h: a * 1.6 + b, r: 0.9 } }],
} satisfies Record<string, [number, number, Px]>
export type LookName = keyof typeof RECIPES
export const LOOKS = Object.keys(RECIPES) as LookName[]
export const sizeOf = (n: LookName) => RECIPES[n][0]
/** Tileable-enough painted texture with matching normal and roughness maps. */
export function paintLook(name: LookName): Look {
  const [size, bump, f] = RECIPES[name] as [number, number, Px], N = size * size, col = new Uint8Array(N * 4).fill(255), H = new Float32Array(N), nor = new Uint8Array(N * 4).fill(255), rgh = new Uint8Array(N * 4).fill(255), b = (x: number) => Math.max(0, Math.min(255, Math.round(x * 255)))
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const k = j * size + i, p = f(i / size, j / size), q = k * 4; H[k] = p.h; col[q] = b(p.c[0]); col[q + 1] = b(p.c[1]); col[q + 2] = b(p.c[2]); rgh[q + 1] = b(p.r ?? 0.8) }
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const w = size - 1, o = j * size, dx = (H[o + (i + w) % size] - H[o + (i + 1) % size]) * bump, dy = (H[(j + w) % size * size + i] - H[(j + 1) % size * size + i]) * bump, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), q = (o + i) * 4
    nor[q] = b(dx * l * 0.5 + 0.5); nor[q + 1] = b(dy * l * 0.5 + 0.5); nor[q + 2] = b(l * 0.5 + 0.5)
  }
  return { size, col, nor, rgh }
}
/** x, y, z, half-width across, half-height, softness, r, g, b. Softboxes as a jeweller hangs them: one large and warm, tall cool strips, and black card between. */
const LIGHTS = [
  [0.55, 0.62, 0.5, 0.34, 0.26, 0.03, 17, 15.4, 12.8], [-0.8, 0.32, 0.36, 0.1, 0.62, 0.02, 10, 12, 15], [-0.42, 0.28, 0.86, 0.05, 0.5, 0.015, 7, 7.6, 8.6],
  [0.95, 0.18, -0.05, 0.07, 0.5, 0.02, 9, 7.4, 5.2], [0.1, 0.34, -0.95, 0.3, 0.12, 0.03, 9, 6.6, 4.6], [0.05, 0.98, -0.1, 0.24, 0.24, 0.05, 6, 6.2, 6.6], [0.2, -0.55, 0.8, 0.5, 0.05, 0.04, 1.3, 0.8, 0.5],
]
const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const fl = new Float32Array(1), bits = new Int32Array(fl.buffer), half = (v: number) => { if (v < 6.2e-5) return 0; fl[0] = v; return Math.max(0, ((bits[0] >> 23) - 112) << 10 | bits[0] >> 13 & 1023) }
/** Half floats, laid out the way three.js reads an equirect picture (the middle column faces +x). */
export function paintStudio(w: number, h: number) {
  const a = new Uint16Array(w * h * 4)
  const L = LIGHTS.map(([x, y, z, hw, hh, soft, r, g, b]) => { const l = Math.hypot(x, y, z), n = [x / l, y / l, z / l], s = Math.hypot(n[0], n[2]) || 1, rx = [n[2] / s, 0, -n[0] / s], up = [n[1] * rx[2], n[2] * rx[0] - n[0] * rx[2], -n[1] * rx[0]]; return { n, rx, up, hw, hh, soft, c: [r, g, b] } })
  for (let j = 0; j < h; j++) {
    const th = (j + 0.5) / h * Math.PI, y = -Math.cos(th), st = Math.sin(th), lo = step(-0.7, 0.02, y), hi = step(0.02, 0.75, y), dark = step(-0.02, 0.02, y)
    for (let i = 0; i < w; i++) {
      const ph = (i + 0.5) / w * Math.PI * 2 - Math.PI, x = st * Math.cos(ph), z = st * Math.sin(ph), o = (j * w + i) * 4
      // table below, a grey room above, near-black card all around the horizon
      let r = 0.02 + 0.26 * lo * (1 - dark), g = 0.015 + 0.15 * lo * (1 - dark), b = 0.02 + 0.09 * lo * (1 - dark); const room = hi * (0.75 + 0.25 * Math.sin(ph * 3 + 0.4)); r += 0.42 * room; g += 0.5 * room; b += 0.62 * room
      for (const l of L) {
        const f = x * l.n[0] + y * l.n[1] + z * l.n[2]; if (f < 0.2) continue
        const u = Math.abs(x * l.rx[0] + z * l.rx[2]) / f, v = Math.abs(x * l.up[0] + y * l.up[1] + z * l.up[2]) / f, k = step(l.hw + l.soft, l.hw, u) * step(l.hh + l.soft, l.hh, v); if (!k) continue
        r += (l.c[0] - r) * k; g += (l.c[1] - g) * k; b += (l.c[2] - b) * k
      }
      a[o] = half(r); a[o + 1] = half(g); a[o + 2] = half(b); a[o + 3] = 15360
    }
  }
  return a
}
