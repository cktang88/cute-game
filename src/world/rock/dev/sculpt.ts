/** Three ways to sculpt one 8 m piece of wall as a distance field, for choosing between them: worn blocks, layered beds, rounded buttresses. */
import * as THREE from 'three'
import { clamp, rng, smooth } from '../../maths.ts'
import { geometry } from '../kit.ts'
import { stoneMaterial, turfMaterial } from '../material.ts'
import { type Mesh, mesh, type V3 } from '../solid.ts'
import { blades } from '../stack.ts'
import { noise3 as n3 } from '../weather.ts'

type F = (x: number, y: number, z: number) => number
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25 }, smax = (a: number, b: number, k: number) => -smin(-a, -b, k)
/** One mass of rock: leaning sides, broken corners, every edge worn round by its own amount and most at the top. */
function lump(r: () => number, [cx, cy, cz]: V3, [w, h, d]: V3, o: { yaw?: number; taper?: number; soft?: number; corners?: number; top?: number } = {}): F {
  const P: number[][] = [], yaw = o.yaw ?? (r() - .5) * .5, tp = o.taper ?? .10, add = (nx: number, ny: number, nz: number, e: number) => { const l = Math.hypot(nx, ny, nz); P.push([nx / l, ny / l, nz / l, e]) }
  for (let k = 0; k < 4; k++) { const a = yaw + k * Math.PI / 2 + (r() - .5) * .3; add(Math.cos(a), tp + (r() - .4) * .16, Math.sin(a), k % 2 ? d / 2 : w / 2) }
  add((r() - .5) * .3, 1, .08 + r() * (o.top ?? .22), h / 2); add((r() - .5) * .2, -1, (r() - .5) * .2, h / 2)
  for (let k = 0; k < (o.corners ?? 4); k++) { const a = yaw + (Math.floor(r() * 4) + .5) * Math.PI / 2 + (r() - .5) * .6, up = r() < .6 ? .35 + r() * .9 : (r() - .6) * .5, e = Math.abs(Math.cos(a - yaw)) * w / 2 + Math.abs(Math.sin(a - yaw)) * d / 2; add(Math.cos(a), up, Math.sin(a), (e + Math.max(up, 0) * h / 2) / Math.hypot(1, up) * (.70 + r() * .17)) }
  const s = o.soft ?? .42, R = Math.hypot(w, h, d) / 2 + 1.5
  return (x, y, z) => { x -= cx; y -= cy; z -= cz; const far = Math.hypot(x, y, z) - R; if (far > 1.5) return far; const k = s * (.45 + .9 * n3(x * .6 + cx * 3, y * .6 + 9, z * .6)) * (.8 + .5 * smooth(-h / 2, h / 2, y)); let v = -1e9; for (const p of P) v = smax(v, p[0] * x + p[1] * y + p[2] * z - p[3], k); return v }
}
const join = (l: F[], k: number): F => (x, y, z) => { let v = 1e9; for (const f of l) v = smin(v, f(x, y, z), k); return v }
/** Nothing stays straight: the whole bends slowly, and the skin has shallow dents. */
const worn = (f: F, much = 1): F => (x, y, z) => { const a = n3(x * .32 + 5, y * .32, z * .32) - .5, b = n3(x * .32 + 50, y * .32, z * .32) - .5, c = n3(x * .32, y * .32 + 80, z * .32) - .5, q = n3(x * 1.05 + 9, y * 1.05, z * 1.05) - .5
  return f(x + a * 1.1 * much + q * .22, y + b * .9 * much + q * .16, z + c * 1.1 * much) * .8 + (n3(x * .7, y * .85 + 30, z * .7) - .5) * .26 * much + (n3(x * 2.1, y * 2.4, z * 2.1) - .5) * .055 }
/** A crack that starts somewhere, wanders, thins and is gone. */
const crack = (f: F, x0: number, y0: number, y1: number, lean: number, w: number, deep = .3): F => (x, y, z) => { const v = f(x, y, z); if (v > .2 || v < -deep || y < y0 || y > y1) return v; const t = (y - y0) / (y1 - y0), u = Math.abs(x - x0 - lean * (y - y0) - (n3(y * .8 + x0 * 7, 3, z * .4) - .5) * 1.1 - (n3(y * 2.6, x0, 8) - .5) * .25), W = w * Math.sin(Math.PI * Math.pow(t, .7)); return smax(v, Math.min(W - u, v + deep * W / w), .12) }

const blocks: F = (() => { const r = rng(41), L: F[] = []
  for (const [x, y, z, w, h, d, yaw] of [[-2.7, 1.3, 0, 3.6, 4.2, 4, .12], [.9, 1.1, .5, 3.9, 3.7, 4.2, -.14], [3.7, .8, -.3, 2.4, 3.2, 3.6, .25], [-1.4, 4.3, -.7, 4.4, 3.0, 3.8, -.10], [2.3, 4.0, -.5, 3.4, 3.4, 3.8, .16], [-2.9, 5.9, -1.5, 2.3, 2.6, 3, .3], [.5, 6.6, -1.3, 3.5, 2.8, 3.4, .05], [2.9, 1.0, 2.3, 1.9, 1.8, 1.7, .5], [-.9, .3, 2.7, 1.5, 1.2, 1.3, .8], [-4.3, .4, 1.6, 1.5, 1.6, 1.6, .4]] as const) L.push(lump(r, [x, y, z], [w, h, d], { yaw, soft: Math.min(w, h) * .085, corners: 7 }))
  return crack(crack(worn(join(L, .16), .8), -2.6, .6, 4.4, .12, .075), 1.6, 2.9, 5.0, -.2, .08) })()
const beds: F = (() => { const r = rng(7), plan = join([lump(r, [-1.6, 3.4, -.4], [5.4, 9, 4.6], { yaw: .1, taper: .05, corners: 7, top: .05, soft: .3 }), lump(r, [2.2, 2.6, .1], [4.6, 7.4, 4.8], { yaw: -.2, taper: .04, corners: 7, top: .05, soft: .3 })], .3)
  const B = [[-1, 1.5, .30, .1], [1.5, 2.1, -.62, .5], [2.1, 4.1, .34, .2], [4.1, 4.5, -.42, .5], [4.5, 5.5, .12, .3], [5.5, 5.95, -.55, .5], [5.95, 7.4, .28, .2], [7.4, 9, -.75, .2]]
  const f: F = (x, y, z) => { const Y = y + x * .11 + z * .04 + (n3(x * .28, 4, z * .28) - .5) * 1.5; let off = 0; for (const [a, b, o] of B) { const m = smooth(a - .13, a + .13, Y) * (1 - smooth(b - .20, b + .20, Y)); if (m > 0) { const cell = Math.floor((x + (n3(x * .5, a, z * .5) - .5) * 1.4) / (1.5 + (Math.abs(a) * 7 % 1.9)) + a * 3.7); off += m * (o + (o > 0 ? (n3(cell * 5.3, a, 2) - .55) * 1.5 : 0)) } } return plan(x, y, z) - off * smooth(.0, .2, 1) }
  return join([crack(crack(worn(f, .6), -.9, 2.2, 4.2, .12, .08), 2.4, 5.9, 7.4, -.1, .08), worn(lump(r, [3.4, .5, 2.9], [2.2, 1.4, 1.7], { soft: .4 }), .5), worn(lump(r, [-3.2, .2, 2.7], [1.5, 1.0, 1.3], { soft: .35 }), .5)], .1) })()
const buttress: F = (() => { const r = rng(23), L: F[] = []
  for (const [x, y, z, w, h, d, yaw] of [[-3.4, 2.3, -.3, 2.7, 6.0, 3.2, .4], [-1.0, 3.7, -.2, 3.1, 8.8, 3.8, .2], [1.8, 3.0, .4, 2.9, 7.2, 3.6, -.2], [4.0, 1.7, -.2, 2.3, 4.6, 3.0, .5], [.5, 4.4, -1.7, 4.2, 9.2, 3.0, 0], [.4, .9, 1.9, 1.9, 3.0, 1.8, .6], [-2.4, .3, 2.0, 1.7, 1.7, 1.6, .2]] as const) L.push(lump(r, [x, y, z], [w, h, d], { yaw, soft: Math.min(w, d) * .12, corners: 8, taper: .13, top: .5 }))
  return crack(crack(worn(join(L, .20), .85), -1.2, 3.2, 7.4, .08, .08), 1.9, 1.4, 4.6, .14, .06) })()

/** Surface nets: one point in every cell the skin passes through. The point's normal comes from the field, so it is smooth where the stone is. */
function skin(f: F, lo: V3, hi: V3, e: number): Mesh {
  const n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / e) + 1), at = (i: number, j: number, k: number) => (i * n[1] + j) * n[2] + k, V = new Float32Array(n[0] * n[1] * n[2]), id = new Int32Array(V.length).fill(-1), m = mesh()
  for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) V[at(i, j, k)] = f(lo[0] + i * e, lo[1] + j * e, lo[2] + k * e)
  for (let i = 0; i < n[0] - 1; i++) for (let j = 0; j < n[1] - 1; j++) for (let k = 0; k < n[2] - 1; k++) { let c = 0, x = 0, y = 0, z = 0
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const v0 = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))], p = q | b, v1 = V[at(i + (p & 1), j + (p >> 1 & 1), k + (p >> 2))]; if (v0 < 0 !== v1 < 0) { const t = v0 / (v0 - v1); x += (q & 1) + (b === 1 ? t : 0); y += (q >> 1 & 1) + (b === 2 ? t : 0); z += (q >> 2) + (b === 4 ? t : 0); c++ } }
    if (c) { id[at(i, j, k)] = m.P.length / 3; const p: V3 = [lo[0] + (i + x / c) * e, lo[1] + (j + y / c) * e, lo[2] + (k + z / c) * e], g = .06, N = [f(p[0] + g, p[1], p[2]) - f(p[0] - g, p[1], p[2]), f(p[0], p[1] + g, p[2]) - f(p[0], p[1] - g, p[2]), f(p[0], p[1], p[2] + g) - f(p[0], p[1], p[2] - g)], l = Math.hypot(...N) || 1; m.P.push(...p); m.N.push(N[0] / l, N[1] / l, N[2] / l) } }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? m.I.push(a, c, b, b, c, d) : m.I.push(a, b, c, b, d, c) }
  for (let i = 1; i < n[0] - 1; i++) for (let j = 1; j < n[1] - 1; j++) for (let k = 1; k < n[2] - 1; k++) { const s = V[at(i, j, k)] < 0
    if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !s); if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k - 1)], id[at(i, j, k)], s === true ? false : true); if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !s) }
  // how far a point stands out from its neighbours, and how much sky it sees
  const c = m.P.length / 3; let bulge = new Float32Array(c); const num = new Float32Array(c), pairs: [number, number][] = []; for (let t = 0; t < m.I.length; t += 3) for (let q = 0; q < 3; q++) pairs.push([m.I[t + q], m.I[t + (q + 1) % 3]])
  for (const [a, b] of pairs) for (const [u, v] of [[a, b], [b, a]]) { let s = 0; for (let k = 0; k < 3; k++) s += (m.P[v * 3 + k] - m.P[u * 3 + k]) * m.N[u * 3 + k]; bulge[u] -= s / e; num[u]++ }
  for (let a = 0; a < c; a++) bulge[a] /= num[a] || 1; for (let pass = 0; pass < 2; pass++) { const nx = bulge.slice(); for (const [a, b] of pairs) { nx[a] += bulge[b]; nx[b] += bulge[a] } for (let a = 0; a < c; a++) nx[a] /= num[a] + 1; bulge = nx }
  for (let a = 0; a < c; a++) { const [x, y, z] = [0, 1, 2].map(k => m.P[a * 3 + k]), [u, v, w] = [0, 1, 2].map(k => m.N[a * 3 + k]); let o = 0; for (const [d, g] of [[.18, .5], [.45, .35], [1, .3], [2, .2]]) o += clamp(1 - f(x + u * d, y + v * d + d * .15, z + w * d) / d / .8, 0, 1) * g; m.S.push(clamp(bulge[a] * 5, 0, 1), clamp(y / 8, 0, 1), .5, clamp(1 - o * .80, .22, 1)) }
  return m
}
/** Grass on whatever lies open and level enough, thick in the middle and gone where the stone begins to fall away. */
function sod(m: Mesh, f: F) {
  const c = m.P.length / 3, T = new Float32Array(c), out = mesh(), id = new Int32Array(c).fill(-1), roots: [number, number, number, number, number][] = [], r = rng(5)
  for (let a = 0; a < c; a++) { const [x, y, z] = [0, 1, 2].map(k => m.P[a * 3 + k]), ny = m.N[a * 3 + 1]; if (ny < .6 || y < .9 || f(x, y + .6, z) < .32 || f(x, y + 1.6, z) < .5) continue; T[a] = smooth(.70, .92, ny + (n3(x * 1.3, 7, z * 1.3) - .5) * .30) }
  const put = (a: number) => { if (id[a] >= 0) return id[a]; id[a] = out.P.length / 3; const t = T[a]; for (let k = 0; k < 3; k++) { out.P.push(m.P[a * 3 + k] + (k === 1 ? 1 : m.N[a * 3 + k] * .5) * (t * .20 - .035)); out.N.push(k === 1 ? 1 : m.N[a * 3 + k] * 1.2) } out.S.push(t, .5, 1, 1); if (t > .35 && r() < .55) roots.push([m.P[a * 3], m.P[a * 3 + 1] + t * .16, m.P[a * 3 + 2], m.N[a * 3] * 2, m.N[a * 3 + 2] * 2]); return id[a] }
  for (let t = 0; t < m.I.length; t += 3) { const q = [m.I[t], m.I[t + 1], m.I[t + 2]]; if (q.some(a => T[a] > .02)) out.I.push(...q.map(put)) } return { out, roots }
}
export function proposals(only: number, e = .10) {
  const g = new THREE.Group(), stone = stoneMaterial(undefined, .45), grass = turfMaterial(), leaf = turfMaterial(true), info: string[] = []
  for (const [i, [name, f]] of ([['worn blocks', blocks], ['layered beds', beds], ['buttresses', buttress]] as [string, F][]).entries()) { if (i !== only) continue; const t0 = performance.now(), m = skin(f, [-6.2, -.8, -4], [6.2, 10, 5], e), s = sod(m, f), one = new THREE.Group(); one.position.x = 20
    for (const [mat, k] of [[stone, m], [grass, s.out], [leaf, blades(s.roots, 5, .30, 3)]] as [THREE.Material, Mesh][]) { const q = new THREE.Mesh(geometry(k), mat); q.castShadow = mat === stone; q.receiveShadow = true; q.name = 'proposal ' + name; q.userData.stone = mat === stone; one.add(q) } g.add(one); info.push(`${name}: ${m.I.length / 3} triangles, ${Math.round(performance.now() - t0)} ms`) }
  return { g, info }
}
