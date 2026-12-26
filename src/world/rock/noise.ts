/** The one noise all stone is made with. */
export const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
/** Value noise in space, 0..1 */
export function noise3(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = x - i, b = y - j, c = z - k, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = c * c * (3 - 2 * c)
  const e = (p: number, q: number) => { const s = hash(i, p, q); return s + (hash(i + 1, p, q) - s) * u }, f = (q: number) => { const s = e(j, q); return s + (e(j + 1, q) - s) * v }, g = f(k); return g + (f(k + 1) - g) * w
}
