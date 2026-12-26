/**
 * What weather makes of a cut stone. The cuts only say where the mass is; the surface one sees and walks on is this skin:
 * corners rubbed round by unequal amounts, beds that swell and draw back and run on from one stone into the next, hollows, and clefts that wander and die out.
 */
import { clamp, smooth } from '../maths.ts'
import { type Cut, type Mesh, type V3, hull } from './solid.ts'

const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
/** Value noise in space, 0..1 */
export function noise3(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = x - i, b = y - j, c = z - k, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = c * c * (3 - 2 * c)
  const e = (p: number, q: number) => { const s = hash(i, p, q); return s + (hash(i + 1, p, q) - s) * u }, f = (q: number) => { const s = e(j, q); return s + (e(j + 1, q) - s) * v }, g = f(k); return g + (f(k + 1) - g) * w
}
export interface Mass { cuts: Cut[]; at: V3[]; faces: { n: V3; ids: number[] }[]; c: V3; lo: V3; hi: V3; /** half of the smallest side */ s: number; /** upper side, filled in as it is asked for */ map: Float32Array; nx: number; nz: number; step: number; hatch: number[]; /** more for firmer edges and flatter faces */ firm: number }
/** Read when a stone is first looked at. */
export const wear = { firm: 2 }
const known = new WeakMap<Cut[], Mass>()
export function mass(cuts: Cut[]): Mass {
  let m = known.get(cuts); if (m) return m
  const { at, faces } = hull(cuts, .01), lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9]; for (const p of at) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]) }
  const c: V3 = [0, 0, 0]; for (const p of at) for (let k = 0; k < 3; k++) c[k] += p[k] / at.length
  const s = Math.min(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2, step = clamp(s * .20, .12, .28), nx = Math.ceil((hi[0] - lo[0]) / step) + 3, nz = Math.ceil((hi[2] - lo[2]) / step) + 3
  known.set(cuts, m = { firm: wear.firm, at, faces, cuts, c, lo, hi, s, step, nx, nz, map: new Float32Array(nx * nz).fill(NaN), hatch: cuts.map(q => q.d - q.n[0] * c[0] - q.n[1] * c[1] - q.n[2] * c[2]) }); return m
}
/** How the rock has broken: rough blocks, each standing out by its own amount and with a tilted face of its own, a shoulder where one meets the next, and here and there the joint between them weathered open. */
let bOut = 0, bJoint = 0, bRim = 0
function blocks(x: number, y: number, z: number, open: number) {
  const wx = noise3(x * .55 + 3, y * .55, z * .55) - .5, wy = noise3(x * .45 + 40, y * .45, z * .45) - .5, wz = noise3(x * .55, y * .55 + 77, z * .55) - .5; y += wy * .34 + x * .10 - z * .06; x += wx * .50 + y * .10; z += wz * .50 - y * .08
  const i = Math.floor(x), j = Math.floor(y); let one = 1e9, two = 1e9, a1 = 0, a2 = 0
  for (let b = j - 1; b <= j + 1; b++) { const sx = hash(b, 5, 1), sz = hash(b, 9, 2), I = Math.floor(x + sx), K = Math.floor(z + sz) // each course sits off the one below, as broken beds do
    for (let a = I - 1; a <= I + 1; a++) for (let c = K - 1; c <= K + 1; c++) { const h1 = hash(a, b, c), h2 = hash(a + 91, b, c), h3 = hash(a, b + 57, c), dx = x + sx - a - .22 - .56 * h1, dy = y - b - .28 - .44 * h2, dz = z + sz - c - .22 - .56 * h3, d = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) + .12 * (Math.abs(dx) + Math.abs(dy) + Math.abs(dz))
      if (d < two) { const v = (hash(a, b, c + 33) - .5) * 1.0 + (h2 - .5) * .9 * dx + (h3 - .62) * .9 * dy + (h1 - .5) * .9 * dz; if (d < one) { two = one; a2 = a1; one = d; a1 = v } else { two = d; a2 = v } } } }
  const g = two - one, w = .5 + .5 * smooth(0, .07, g); bOut = a1 * w + a2 * (1 - w); bJoint = Math.exp(-(g * g) / .010) * open; bRim = Math.exp(-((g - .26) ** 2) / .012) * (a1 > a2 ? 1 : .15)
}
/** One bedding for the whole cliff: hard beds stand out, soft ones draw back, on through every stone alike. */
function bedding(x: number, y: number, z: number): [number, number] {
  const wob = noise3(x * .16, y * .16, z * .16) * 2.6 + noise3(x * .55 + 9, y * .55, z * .55) * .5, b = (y + x * .10 - z * .06 + wob) / 2.3, k = Math.floor(b), f = b - k // beds, warped
  const own = (i: number) => (hash(i, 7, 3) - .5) * (.35 + .9 * noise3(x * .13, i * 3.1, z * .13)), edge = .22 + .14 * hash(k, 1, 1), bed = own(k) + (own(k - 1) - own(k)) * smooth(edge, 0, f) * .5 + (own(k + 1) - own(k)) * smooth(1 - .30, 1, f) * .5
  const seam = Math.exp(-(Math.min(f, 1 - f) ** 2) / .026) * smooth(.46, .66, noise3(x * .24, k * 5.3, z * .24)) // parts of a bed's joint have opened
  return [bed, seam]
}
/** How far the weathering pushes the surface in or out at a place, in units of about a metre. The same for every stone that is there. */
export function relief(x: number, y: number, z: number, /** how finely the stone is worked: 1 for a great mass, more for a small one */ f0 = 2) {
  const X = x, Z = z, U = y; x *= f0; y *= f0; z *= f0; const [bed, seam] = bedding(X, U, Z)
  const u = noise3(x * .30 + y * .05, y * .10 + 40, z * .30) - .5, cleft = Math.exp(-(u * u) / .0011) * smooth(.50, .70, noise3(x * .2 + 70, y * .22, z * .2)) // upright ones, wandering
  blocks(x / 2.3, y / 1.9, z / 2.3, smooth(.36, .60, noise3(x * .26 + 20, y * .26, z * .26))); const big = bOut, joint = bJoint, rim = bRim, some = smooth(1.1, 1.7, f0) * smooth(.48, .66, noise3(x * .34 + 5, y * .34, z * .34 + 9)); if (some > 0) blocks(x / 1.15 + 30, y / .9, z / 1.15, .55) // small ones broken smaller in places
  const fine = (noise3(x * 2.1, y * 1.8, z * 2.1) - .5) * .07
  return { out: bed * 1.0 + big * .95 + bOut * .34 * some + fine - .40 * joint - .12 * bJoint * some - .26 * seam - .30 * cleft, dark: Math.max(seam * .5, cleft * .45, joint * .4, bJoint * some * .45), rim: Math.max(rim * .8, bRim * some * .5) }
}
/** The middle size of a great mass: along two or three bedding planes the stone above has drawn back 20 to 45 cm, here and there a whole corner has come away over one. Each ledge dies out sideways, and runs on into the neighbour. */
const DROP = 1.75
let lip = 0
function ledge(x: number, y: number, z: number, m: Mass) {
  const wob = noise3(x * .16, y * .16, z * .16) * 1.5 + noise3(x * .9 + 9, y * .3, z * .9) * .30, at = (h: number) => (h + x * .10 - z * .06 + wob) / DROP, b = at(y), mid = at(m.c[1]), a = Math.floor(Math.min(b, mid)), e = Math.ceil(Math.max(b, mid)) + 1; let out = 0; lip = 0
  for (let k = a; k <= e; k++) { const step = smooth(0, .10, b - k) - smooth(0, .10, mid - k), n = noise3(x * .24 + 60, k * 5.7, z * .24), deep = (.20 + .25 * hash(k, 3, 8)) * smooth(.34, .44, n) + .55 * smooth(.63, .67, n); if (step) out -= step * deep; const q = b - k; if (q > -.16 && q < 0) lip = Math.max(lip, smooth(-.16, -.04, q) * Math.min(1, deep * 2.5)) }
  return clamp(out, -.95, .55)
}
let gone = 0, dark = 0, rub = 0
/** Distance from the middle to the skin in a direction. After it, `gone` says how much of a corner is worn off here and `dark` how deep the crease is. */
function reach(m: Mass, dx: number, dy: number, dz: number) {
  let most = 0; const t: number[] = []; for (let i = 0; i < m.cuts.length; i++) { const n = m.cuts[i].n, v = (n[0] * dx + n[1] * dy + n[2] * dz) / Math.max(m.hatch[i], .01); if (v > 0) { t.push(v); if (v > most) most = v } }
  const x = m.c[0] + dx / most, y = m.c[1] + dy / most, z = m.c[2] + dz / most, p = (44 + 60 * smooth(.35, .75, noise3(x * .5 + 31, y * .5, z * .5))) * m.firm; let sum = 0; for (const v of t) { const q = v / most; if (q > .5) sum += Math.pow(q, p) }
  const r = Math.pow(sum, -1 / p); gone = 1 - r; const k = Math.min(m.s * .30, .62) / m.firm, f = clamp(1.7 / m.s, 1, 3.2), w = relief(x, y, z, f); dark = w.dark; rub = w.rim; let back = 0; const great = smooth(1.05, 1.6, m.s); if (great > 0) { back = ledge(x, y, z, m) * great; rub = Math.max(rub, lip * great) }
  return Math.max(.2 / most, r * 1.05 / most + w.out * k * (1 - .35 * great) + back)
}
/** Below 0 inside the stone: how far a place lies past the skin, seen from its middle. */
export function past(m: Mass, x: number, y: number, z: number) { const dx = x - m.c[0], dy = y - m.c[1], dz = z - m.c[2], l = Math.hypot(dx, dy, dz) || 1e-6; return l - reach(m, dx / l, dy / l, dz / l) }
/** Height of the upper side at a place, -Infinity beside the stone. */
export function crown(m: Mass, x: number, z: number) {
  const at = (i: number, j: number) => { const k = j * m.nx + i; let v = m.map[k]; if (v === v) return v
    const X = m.lo[0] + (i - 1) * m.step, Z = m.lo[2] + (j - 1) * m.step; let y = m.hi[1] + .45, low = Math.max(m.lo[1], m.c[1] - (m.hi[1] - m.lo[1]) * .3); const d = Math.max(.12, m.s * .12); while (y > low && past(m, X, y, Z) > 0) y -= d
    if (y <= low) v = -1e9; else { let a = y, b = y + d; for (let q = 0; q < 5; q++) { const h = (a + b) / 2; if (past(m, X, h, Z) > 0) b = h; else a = h } v = a } return m.map[k] = v }
  const u = (x - m.lo[0]) / m.step + 1, v = (z - m.lo[2]) / m.step + 1, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= m.nx - 1 || j >= m.nz - 1) return -Infinity
  let s = 0, w = 0, lo = 1e9, hi = -1e9; for (let k = 0; k < 4; k++) { const h = at(i + (k & 1), j + (k >> 1)), q = (k & 1 ? u - i : 1 - u + i) * (k >> 1 ? v - j : 1 - v + j); if (h > -1e8) { s += h * q; w += q; lo = Math.min(lo, h); hi = Math.max(hi, h) } } return w > .7 ? hi - lo > m.step * 3 ? lo : s / w : -Infinity // on a wall nobody stands half way up
}
/** Adds the skin of a stone to `m`, about `grid` metres between points. */
export function weather(m: Mesh, cuts: Cut[], q: { grid: number; tone: number; y0: number; y1: number; open?: (p: V3) => number; /** true where nobody will ever see it */ buried?: (p: V3) => boolean }) {
  const M = mass(cuts), L = [0, 1, 2].map(k => M.hi[k] - M.lo[k]), n = L.map(l => clamp(Math.round(l / q.grid), 2, 40)), id = new Map<number, number>(), first = m.P.length / 3, side: number[] = [], edge: number[] = [], span = Math.max(q.y1 - q.y0, .01), f0 = m.I.length
  const put = (i: number, j: number, k: number) => { const key = (i * 64 + j) * 64 + k; let v = id.get(key); if (v !== undefined) return v
    let dx = M.lo[0] + L[0] * i / n[0] - M.c[0], dy = M.lo[1] + L[1] * j / n[1] - M.c[1], dz = M.lo[2] + L[2] * k / n[2] - M.c[2]; let l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l
    // the two planes that meet nearest: a point close to their edge moves onto it, so that the edge is drawn where it is and not beside it
    let one = 0, two = 0, a = 0, b = 0; for (let e = 0; e < cuts.length; e++) { const u = cuts[e].n, w = (u[0] * dx + u[1] * dy + u[2] * dz) / Math.max(M.hatch[e], .01); if (w > one) { two = one; b = a; one = w; a = e } else if (w > two) { two = w; b = e } }
    const A = cuts[a].n, B = cuts[b].n, sharp = two > 0 && A[0] * B[0] + A[1] * B[1] + A[2] * B[2] < .90; let far = 9
    if (sharp) { const ha = 1 / Math.max(M.hatch[a], .01), hb = 1 / Math.max(M.hatch[b], .01), gx = A[0] * ha - B[0] * hb, gy = A[1] * ha - B[1] * hb, gz = A[2] * ha - B[2] * hb, g2 = gx * gx + gy * gy + gz * gz, s = (dx * gx + dy * gy + dz * gz) / g2; far = s * Math.sqrt(g2) / one / q.grid; if (far < .46) { dx -= gx * s; dy -= gy * s; dz -= gz * s; l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; far = 0 } }
    const r = reach(M, dx, dy, dz), p: V3 = [M.c[0] + dx * r, M.c[1] + dy * r, M.c[2] + dz * r], g = gone, d = dark, e = rub; id.set(key, v = m.P.length / 3); side.push(a); edge.push(far); m.P.push(...p); m.N.push(0, 0, 0); m.S.push(clamp(Math.max((g - .015) * 22, e), 0, 1), clamp((p[1] - q.y0) / span, 0, 1), q.tone, (q.open ? q.open(p) : 1) * (1 - .42 * d)); return v }
  const wide = (a: number, b: number) => (m.P[a * 3] - m.P[b * 3]) ** 2 + (m.P[a * 3 + 1] - m.P[b * 3 + 1]) ** 2 + (m.P[a * 3 + 2] - m.P[b * 3 + 2]) ** 2 // split along the shorter way, so a crease does not come out as a saw
  const sunk = new Map<number, boolean>(), off = (i: number, j: number, k: number) => { if (!q.buried) return false; const key = (i * 64 + j) * 64 + k; let v = sunk.get(key); if (v !== undefined) return v
    let dx = M.lo[0] + L[0] * i / n[0] - M.c[0], dy = M.lo[1] + L[1] * j / n[1] - M.c[1], dz = M.lo[2] + L[2] * k / n[2] - M.c[2], most = 0; for (let e = 0; e < cuts.length; e++) { const u = cuts[e].n; most = Math.max(most, (u[0] * dx + u[1] * dy + u[2] * dz) / Math.max(M.hatch[e], .01)) } sunk.set(key, v = q.buried([M.c[0] + dx / most, M.c[1] + dy / most, M.c[2] + dz / most])); return v }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => wide(a, d) < wide(b, c) ? flip ? m.I.push(a, d, b, a, c, d) : m.I.push(a, b, d, a, d, c) : flip ? m.I.push(a, c, b, b, c, d) : m.I.push(a, b, c, b, d, c)
  for (const e of [0, 1]) { const I = e * n[0], J = e * n[1], K = e * n[2]
    for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) { if (!(off(I, j, k) && off(I, j + 1, k) && off(I, j, k + 1) && off(I, j + 1, k + 1))) quad(put(I, j, k), put(I, j + 1, k), put(I, j, k + 1), put(I, j + 1, k + 1), !e) }
    for (let i = 0; i < n[0]; i++) for (let k = 0; k < n[2]; k++) { if (!(off(i, J, k) && off(i, J, k + 1) && off(i + 1, J, k) && off(i + 1, J, k + 1))) quad(put(i, J, k), put(i, J, k + 1), put(i + 1, J, k), put(i + 1, J, k + 1), !e) }
    for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) { if (!(off(i, j, K) && off(i + 1, j, K) && off(i, j + 1, K) && off(i + 1, j + 1, K))) quad(put(i, j, K), put(i + 1, j, K), put(i, j + 1, K), put(i + 1, j + 1, K), !e) } }
  if (q.grid < .5) { // a step finer than the mesh would come out as a saw: let every point give way a little to its neighbours
    for (let pass = 0; pass < 1; pass++) { const c = m.P.length / 3 - first, sum = new Float32Array(c * 3), num = new Float32Array(c); for (let t = f0; t < m.I.length; t += 3) for (let e = 0; e < 3; e++) { const a = m.I[t + e] - first, b = m.I[t + (e + 1) % 3] - first; for (let k = 0; k < 3; k++) { sum[a * 3 + k] += m.P[(b + first) * 3 + k]; sum[b * 3 + k] += m.P[(a + first) * 3 + k] } num[a]++; num[b]++ }
    for (let a = 0; a < c; a++) if (num[a] >= 8) for (let k = 0; k < 3; k++) m.P[(a + first) * 3 + k] += (sum[a * 3 + k] / num[a] - m.P[(a + first) * 3 + k]) * (edge[a] ? .42 : .12) } }
  const P = m.P, N = m.N; for (let t = f0; t < m.I.length; t += 3) { const a = m.I[t] * 3, b = m.I[t + 1] * 3, c = m.I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z } }
  for (let k = first * 3; k < N.length; k += 3) { const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1, i = k / 3 - first, w = .55 * smooth(0, 1, edge[i]), u = cuts[side[i]].n, x = N[k] / l * (1 - w) + u[0] * w, y = N[k + 1] / l * (1 - w) + u[1] * w, z = N[k + 2] / l * (1 - w) + u[2] * w, h = Math.hypot(x, y, z) || 1; N[k] = x / h; N[k + 1] = y / h; N[k + 2] = z / h } // a face shades as a face right up to its edge
}
