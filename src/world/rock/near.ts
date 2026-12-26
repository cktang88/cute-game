/**
 * The mountains under one's paws. They are carved at a fifth of their size, so their faces are metres wide; round the hero, and only there, those faces are cut small
 * and broken the way the cliffs at the falls are: beds, joints, sharp shoulders, with grass on what lies flat and in the joints. Works in the worker that carved the mountains.
 * Nothing opens: an edge is halved or not by its own length and place alone, and at the rim of the patch the stone is what it was.
 */
import { ZONE, air, uv } from '../../through/way.ts'
import { clamp, smooth } from '../maths.ts'
import { type Packed, pack } from './detail.ts'
import { noise3 } from './noise.ts'
import { type Mesh, mesh } from './solid.ts'
import { type Turf, blades } from './stack.ts'
import { relief } from './weather.ts'

export interface Near { at: [number, number, number]; stone: Packed; tufts: Packed; /** what is left of each touched mountain without the patch: [which, its triangles] */ left: [number, Uint32Array][] }
export const REACH = 26
/** How far the broken skin stands before (+) or behind the carved one, in metres; afterwards `gap` says how deep the place lies, `rim` how rubbed. Where one stands it stays within a paw. */
let gap = 0, rim = 0
function skin(x: number, y: number, z: number, up: number, fade: number) {
  const r = relief(x, y, z, 1.15), wall = 1 - smooth(.70, .90, up); gap = r.dark * fade; rim = r.rim * fade
  return clamp(r.out * .58, -.55, .26) * (.16 + .84 * wall) * fade
}
const dice = (a: number, b: number) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }

/** In the mouths of the way through the mountains (src/through) nothing hangs in the air. */
const inWay = (x: number, y: number, z: number) => { const [u, v] = uv(x, z); return u > ZONE.u0 && u < ZONE.u1 && Math.abs(v) < ZONE.v && air(u, y, v) < 1.6 }
/** 1 where the mountains stand in the snow of Whitecap; the paint says the same (material.ts). */
const snowLand = (x: number, z: number) => z > 0 ? 0 : smooth(262, 300, Math.hypot(x, z)) * (1 - smooth(.56, .72, Math.abs(x + 15) / Math.max(1, -z)))
export function nearby(tiles: { near: Packed }[], X: number, Y: number, Z: number, low = false): Near {
  const R = low ? 17 : REACH, m = mesh(), left: [number, Uint32Array][] = [], roots: Turf['roots'] = []
  const away = (x: number, y: number, z: number) => Math.hypot(x - X, y - Y, z - Z), long = (d: number) => d > R ? 1e9 : Math.max(low ? .6 : .32, d * (low ? .09 : .060)), fade = (d: number) => 1 - smooth(R * .55, R * .92, d)
  tiles.forEach(({ near: t }, ti) => {
    const s = t.sphere; if (away(s.center.x, s.center.y, s.center.z) > s.radius + R) return
    const keep: number[] = [], to = new Map<number, number>(), P = t.P; let I: number[] = []
    const take = (v: number) => { let w = to.get(v); if (w === undefined) { to.set(v, w = m.P.length / 3); for (let k = 0; k < 3; k++) { m.P.push(P[v * 3 + k]); m.N.push(t.N[v * 3 + k]) } for (let k = 0; k < 4; k++) m.S.push(t.S[v * 4 + k]) } return w }
    for (let i = 0; i < t.I.length; i += 3) { const a = t.I[i] * 3, b = t.I[i + 1] * 3, c = t.I[i + 2] * 3, x = (P[a] + P[b] + P[c]) / 3, y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3, r = Math.max(Math.hypot(P[a] - x, P[a + 1] - y, P[a + 2] - z), Math.hypot(P[b] - x, P[b + 1] - y, P[b + 2] - z), Math.hypot(P[c] - x, P[c + 1] - y, P[c + 2] - z)), d = away(x, y, z)
      if (d - r > R) { keep.push(t.I[i], t.I[i + 1], t.I[i + 2]); continue }
      I.push(take(t.I[i]), take(t.I[i + 1]), take(t.I[i + 2]))
      // what grows: every triangle has its own dice, so nothing jumps when the patch moves on
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, up = ny / l, flat = up > .76
      if (up < -.1 || y > 96) continue; const want = l / 2 * (flat ? 7 : 2) * (low ? .5 : 1), n = Math.floor(want + dice(i, ti))
      for (let k = 0; k < n && k < 200; k++) { let e = dice(i + k * 31, ti + 11), f = dice(i + k * 17, ti + 23); if (e + f > 1) { e = 1 - e; f = 1 - f } const px = P[a] + ux * e + vx * f, py = P[a + 1] + uy * e + vy * f, pz = P[a + 2] + uz * e + vz * f, D = away(px, py, pz); if (D > R * .82 || dice(k, i) < smooth(R * .5, R * .82, D)) continue
        if (inWay(px, py, pz) || snowLand(px, pz) > .35) continue; const g = noise3(px * .55, py * .55, pz * .55); if (flat && g < .40) continue; const o = skin(px, py, pz, up, fade(D)); if (!flat && gap < .36) continue
        const h = flat ? 0 : 1 / (Math.hypot(nx, nz) || 1); const at = (s: number) => roots.push([px + nx / l * (o - .03) + ux * s, py + ny / l * (o - .03) + uy * s, pz + nz / l * (o - .03) + uz * s, nx * h, nz * h]); at(0); if (!flat) { const w = 1 / (Math.hypot(ux, uy, uz) || 1); at(.13 * w); at(-.12 * w); at(.24 * w) } /* never a single blade on a wall */ } }
    if (!I.length) return; left.push([ti, new Uint32Array(keep)])
    // a face is halved where it is long, and again where the broken skin steps between its ends: a joint is drawn by its own edge, not by a saw
    const off: number[] = [], out = (v: number) => off[v] ??= (() => { const x = m.P[v * 3], y = m.P[v * 3 + 1], z = m.P[v * 3 + 2], l = Math.hypot(m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]) || 1, f = fade(away(x, y, z)); return f > 0 ? skin(x, y, z, m.N[v * 3 + 1] / l, f) : 0 })()
    for (let round = 0; round < 7; round++) { const J: number[] = [], id = new Map<number, number>(), split = (a: number, b: number) => { const p = m.P, x = p[a * 3], y = p[a * 3 + 1], z = p[a * 3 + 2], u = p[b * 3], v = p[b * 3 + 1], w = p[b * 3 + 2]; const L = Math.hypot(x - u, y - v, z - w), d = away((x + u) / 2, (y + v) / 2, (z + w) / 2); return L > long(d) || !low && d < 13 && L > .15 + d * .012 && Math.abs(out(a) - out(b)) > .10 + d * .005 }
      const half = (a: number, b: number) => { const key = Math.min(a, b) * 4194304 + Math.max(a, b); let v = id.get(key); if (v === undefined) { v = m.P.length / 3; id.set(key, v); for (const [A, s] of [[m.P, 3], [m.N, 3], [m.S, 4]] as const) for (let i = 0; i < s; i++) A.push((A[a * s + i] + A[b * s + i]) / 2) } return v }
      for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], x = split(a, b), y = split(b, c), z = split(c, a), n = +x + +y + +z
        if (!n) J.push(a, b, c); else if (n === 3) { const p = half(a, b), s = half(b, c), t = half(c, a); J.push(a, p, t, p, b, s, t, s, c, p, s, t) } else { const [A, B, C, two] = x && (y || n === 1) ? [a, b, c, y] : y && (z || n === 1) ? [b, c, a, z] : [c, a, b, x], p = half(A, B); if (two) { const s = half(B, C); J.push(p, B, s, A, p, s, A, s, C) } else J.push(A, p, C, p, B, C) } }
      const done = J.length === I.length; I = J; if (done) break }
    for (const v of I) m.I.push(v)
  })
  // the broken skin; a face shades by how it was turned from the carved one
  const c = m.P.length, was = faceNormals(m)
  for (let v = 0; v < c; v += 3) { const x = m.P[v], y = m.P[v + 1], z = m.P[v + 2], l = Math.hypot(m.N[v], m.N[v + 1], m.N[v + 2]) || 1, n = [m.N[v] / l, m.N[v + 1] / l, m.N[v + 2] / l], f = fade(away(x, y, z)); m.N[v] = n[0]; m.N[v + 1] = n[1]; m.N[v + 2] = n[2]; if (f <= 0) continue
    const o = skin(x, y, z, n[1], f); m.P[v] += n[0] * o; m.P[v + 1] += n[1] * o; m.P[v + 2] += n[2] * o; const s = v / 3 * 4; m.S[s] = Math.max(m.S[s] * (1 - .6 * f), rim); m.S[s + 3] *= 1 - .55 * gap }
  { const sum = new Float32Array(c), num = new Float32Array(c / 3); for (let t = 0; t < m.I.length; t += 3) for (let e = 0; e < 3; e++) { const a = m.I[t + e], b = m.I[t + (e + 1) % 3]; for (let k = 0; k < 3; k++) { sum[a * 3 + k] += m.P[b * 3 + k]; sum[b * 3 + k] += m.P[a * 3 + k] } num[a]++; num[b]++ }
    for (let v = 0; v < c / 3; v++) { const f = .34 * fade(away(m.P[v * 3], m.P[v * 3 + 1], m.P[v * 3 + 2])); if (f > 0 && num[v] >= 8) for (let k = 0; k < 3; k++) m.P[v * 3 + k] += (sum[v * 3 + k] / num[v] - m.P[v * 3 + k]) * f } }
  const now = faceNormals(m); for (let v = 0; v < c; v += 3) { const x = m.N[v] + now[v] - was[v], y = m.N[v + 1] + now[v + 1] - was[v + 1], z = m.N[v + 2] + now[v + 2] - was[v + 2], l = Math.hypot(x, y, z) || 1; m.N[v] = x / l; m.N[v + 1] = y / l; m.N[v + 2] = z / l }
  return { at: [X, Y, Z], stone: pack([m]), tufts: pack([blades(roots, low ? 4 : 6, .30, 5)]), left }
}
function faceNormals(m: Mesh) { const P = m.P, N = new Float32Array(P.length); for (let t = 0; t < m.I.length; t += 3) { const a = m.I[t] * 3, b = m.I[t + 1] * 3, c = m.I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z } } for (let k = 0; k < N.length; k += 3) { const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1; N[k] /= l; N[k + 1] /= l; N[k + 2] /= l } return N }
