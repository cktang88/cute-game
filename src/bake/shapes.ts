/** Shapes that the hand work and the finished goods share: a mould's carving, and a knot. */
const TAU = Math.PI * 2, st = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const MOULDS = ['the moon', 'the flower', 'the hare'] as const
/** What is carved, -1..1 each way: 0 the ground .. 1 as high as it gets. */
export function carved(m: number, x: number, z: number): number {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), in_ = (d: number, w = 0.045) => st(w, -w, d), el = (cx: number, cz: number, rx: number, rz: number, t = 0) => { const c = Math.cos(t), s = Math.sin(t), X = x - cx, Z = z - cz, u = (X * c + Z * s) / rx, v = (Z * c - X * s) / rz; return (Math.hypot(u, v) - 1) * Math.min(rx, rz) }
  const rim = in_(Math.abs(r - 0.86) - 0.035), beads = in_(Math.hypot(r - 0.74, (((a / TAU * 24) % 1 + 1) % 1 - 0.5) * TAU * 0.74 / 24) - 0.032, 0.02) * 0.8; let h = 0
  if (m === 0) { h = in_(Math.max(Math.hypot(x + 0.04, z) - 0.52, 0.44 - Math.hypot(x - 0.20, z + 0.06))); for (const [X, Z, q] of [[0.27, -0.13, 0.19], [0.36, 0.24, 0.14]]) { const A = Math.atan2(z - Z, x - X), R = Math.hypot(x - X, z - Z); h = Math.max(h, in_(R - q * (0.68 + 0.32 * Math.cos(A * 5 + 0.3)), 0.022)) } }
  else if (m === 1) { const p = 0.36 + 0.20 * Math.abs(Math.cos(a * 4)); h = in_(r - p) * (0.55 + 0.45 * st(0, 0.5, Math.abs(Math.cos(a * 4)))); h = Math.max(h * st(0.13, 0.20, r), in_(r - 0.12)) }
  else { h = Math.max(in_(el(-0.08, 0.16, 0.34, 0.24, 0.15)), in_(el(0.24, -0.06, 0.17, 0.15)), in_(el(0.12, -0.36, 0.065, 0.23, -0.28)), in_(el(0.27, -0.37, 0.06, 0.22, 0.06)), in_(el(-0.42, 0.13, 0.09, 0.08)), in_(el(0.16, 0.38, 0.17, 0.055))); h *= 1 - 0.9 * in_(Math.hypot(x - 0.29, z + 0.09) - 0.022, 0.02) }
  return Math.max(rim, beads, h)
}
/** A mooncake one wide: u round, v from the foot over the edge to the middle. */
export function moon(m: number, u: number, v: number): [number, number, number, number] {
  const a = u * TAU, H = 0.62, lobe = 1 - 0.055 * (1 - Math.abs(Math.cos(a * 6))) ** 1.5
  if (v < 0.26) { const t = v / 0.26; return [Math.cos(a) * lobe * (0.97 + 0.03 * Math.sin(t * Math.PI)), t * (H - 0.05), Math.sin(a) * lobe * (0.97 + 0.03 * Math.sin(t * Math.PI)), 0.25] }
  if (v < 0.32) { const t = (v - 0.26) / 0.06 * Math.PI / 2; return [Math.cos(a) * lobe * (0.91 + 0.06 * Math.cos(t)), H - 0.05 + 0.05 * Math.sin(t), Math.sin(a) * lobe * (0.91 + 0.06 * Math.cos(t)), 0.4] }
  const r = 0.91 * (1 - (v - 0.32) / 0.68), x = Math.cos(a) * r * (1 + (lobe - 1) * r), z = Math.sin(a) * r * (1 + (lobe - 1) * r), h = carved(m, x, z); return [x, H - 0.055 + h * 0.085 + 0.055 * st(0.86, 0.91, r), z, h]
}
/** The middle line of a knot, t 0..1; `k` 0 a straight rope .. 1 tied. */
export function tied(t: number, k: number): [number, number, number] {
  const a = 0.35 + t * (TAU - 0.55), q = 0.086, X = (Math.sin(a) + 2 * Math.sin(2 * a)) * q, Z = (Math.cos(a) - 2 * Math.cos(2 * a)) * q, Y = 0.092 - 0.070 * Math.sin(3 * a) + 0.055; const e = st(0, 1, k); return [(t - 0.5) * 0.94 * (1 - e) + X * e, 0.085 * (1 - e) + Y * e + 0.16 * Math.sin(e * Math.PI), Z * e]
}
/** A point on the rope: s round it, ribs that wind with the twist. */
export function rope(t: number, s: number, k: number, twist: number, fat: number): [number, number, number, number] {
  const p = tied(t, k), q = tied(Math.min(1, t + 0.004), k), o = tied(Math.max(0, t - 0.004), k); let tx = q[0] - o[0], ty = q[1] - o[1], tz = q[2] - o[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l
  let nx = -tz, nz = tx; const m = Math.hypot(nx, nz) || 1; nx /= m; nz /= m; const bx = ty * nz, by = tz * nx - tx * nz, bz = -ty * nx, A = s * TAU, rib = Math.cos(3 * (A - twist * TAU * t * (2.2 + 1.3 * k))), end = Math.sqrt(Math.max(0, 1 - (Math.abs(t - 0.5) * 2) ** 14)), r = (0.086 - 0.012 * k) * fat * end * (1 + 0.15 * rib), c = Math.cos(A) * r, d = Math.sin(A) * r
  return [p[0] + nx * c - bx * d, Math.max(0.004, p[1] * (0.7 + 0.3 * fat) - by * d), p[2] + nz * c - bz * d, 0.5 + 0.5 * rib]
}
/** A lotus root cut across, one wide: seven holes round two small ones. Nine, as it should be. x, z, radius. */
export const HOLES: [number, number, number][] = [...Array.from({ length: 7 }, (_, i): [number, number, number] => { const a = i / 7 * TAU + 0.2; return [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.185 + 0.012 * Math.sin(i * 2.4)] }), [-0.13, 0.05, 0.085], [0.13, -0.05, 0.085]]
