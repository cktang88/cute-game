/** The chalk downs round the lighthouse: hawthorns shorn by the sea wind, gorse in families, and the long flowery grass that sheep cannot reach under a wall. */
import { rng } from '../layout.ts'
import { WALLS } from '../wide/plan.ts'
import { Builder, MODE, hex, mix3, norm, type V } from './geo.ts'
import { blade as leaf, frame } from './hero.ts'
import { L } from './paint.ts'
import { across, close, lods, poppy, ribbon, seedgrass, stem, type Plant } from './plants.ts'
import { add, bow, shoot, taper, type Grown } from './shore.ts'
import { heads, rootsInto, trunk } from './trunk.ts'

/** Metres to the nearest field wall. */
export function wallDist(x: number, z: number) { let d = 99; for (const w of WALLS) for (let i = 1; i < w.length; i++) { const [ax, az] = w[i - 1], dx = w[i][0] - ax, dz = w[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), q = Math.hypot(x - ax - dx * t, z - az - dz * t); if (q < d) d = q } return d }

/** Local +x is the way the wind blows. The crown starts low on the windward side and streams out behind, flat as if it were clipped. */
export function hawthorn(): Grown { const r = rng(9101), A = new Builder(), B = new Builder(), S = new Builder(), T = 0.2, bark = { layer: L.barkOak, mode: MODE.bark, c: hex('#8b8478') }, sw = (y: number) => (Math.max(0, y) / 4) ** 1.7 * 0.22
  const roof = (x: number, z: number) => 1.75 + 1.95 * Math.min(1, Math.max(0, (x + 1.1) / 3.6)) ** 0.75 - 0.24 * z * z * (1 - 0.1 * x), N = 9, spine: V[] = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [t * t * 0.95 + 0.1 * Math.sin(t * 7), -0.3 + t * 2.15, 0.13 * Math.sin(t * 6 + 1)] as V }), thick = spine.map((_, i) => T * (1 - 0.5 * i / N))
  trunk(A, spine, thick, { layer: L.barkOak, col: bark.c, moss: 0.1, roots: 5, rootAt: 1, radius: T, ridge: 0.3, twist: 1.6, hollow: false, seed: 71, sides: 16, step: 0.15, sway: sw }); B.tube(spine.filter((_, i) => i % 3 === 0), thick.filter((_, i) => i % 3 === 0), 6, bark, { sway: p => sw(p[1]), uvScale: 0.32 }); S.tube([spine[0], spine[5], spine[N]], [T, T * 0.7, T * 0.5], 4, bark, { sway: p => sw(p[1]) })
  for (const b of [A, B]) rootsInto(b, heads(5, 1, 71), T, { layer: L.barkOak, col: bark.c, moss: 0.1, seed: 71, rows: b === A ? 6 : 3 })
  const haws: V[] = [], M = 26
  for (let k = 0; k < M; k++) { const u = (k + 0.5) / M, x = -0.95 + 3.7 * u ** 0.85, wide = 1.55 * Math.sin(Math.min(1, 0.2 + u * 1.0) * 2.6) + 0.25, z = Math.sin(k * 2.39996) * wide, y = roof(x, z) - 0.22 - 0.42 * r() * (k % 3 ? 1 : 1.8), from = spine[5 + Math.floor(r() * 4.99)], end: V = [x, y, z], P = bow(from, [from[0] + (x - from[0]) * 0.35, Math.max(from[1], y - 0.15), from[2] + (z - from[2]) * 0.55], end, 5), w = 0.03 + 0.035 * r()
    A.tube(P, taper(P, w, 0.01), 5, bark, { sway: p => sw(p[1]), uvScale: 0.32 }); if (k % 2 === 0) B.tube([P[0], P[2], P[5]], [w * 1.2, w, 0.014], 3, bark, { sway: p => sw(p[1]) }); if (k % 4 === 0) S.tube([P[0], P[5]], [w, 0.02], 3, bark, { sway: p => sw(p[1]) })
    for (let i = 0; i < 15; i++) { const a = i * 2.39996 + k, d = Math.sqrt((i + 0.4) / 15) * 0.62, qx = end[0] + Math.cos(a) * d * 1.25, qz = end[2] + Math.sin(a) * d, top = roof(qx, qz), low = i % 4 === 3, q: V = [qx, Math.min(top, end[1] + 0.3 * (1 - d) + 0.12 * r()) - (low ? 0.32 : 0), qz]
      const D = norm([0.75 + 0.45 * Math.cos(a), low ? -0.05 : 0.38 + 0.25 * r(), Math.sin(a) * 0.85]), hi = Math.min(1, Math.max(0, 1 - (top - q[1]) / 0.75)), to = norm([-0.35 + 0.3 * Math.cos(a), 0.45 + 0.75 * hi, q[2] * 0.35 + 0.2 * Math.sin(a)]), o = { layer: L.twigSloe, kind: 0, to, open: 0.18 + 0.66 * hi + 0.12 * r(), sway: sw(q[1]) + 0.012 }, root = add(q, D, -0.16)
      shoot(A, root, D, a, 0.5 + 0.14 * r(), 0.46, o); shoot(A, root, norm([D[0], D[1] + 0.25, D[2] * -0.4 + 0.3]), a + 1.4, 0.44, 0.42, o); if (i % 2 === 0) shoot(B, root, D, a, 0.8, 0.74, o); if (i % 5 === 1) shoot(S, root, D, a, 1.05, 1, o)
      if (i % 5 === 2) haws.push(add(q, [D[0], 0.05, D[2]], 0.12)) } }
  haws.forEach((p, k) => { const n = 3 + k % 3; for (let j = 0; j < n; j++) { const a = j * 2.2 + k, c: V = [p[0] + Math.cos(a) * 0.04, p[1] - 0.03 * (j % 3), p[2] + Math.sin(a) * 0.04], R = 0.021 + 0.005 * r(), col = mix3(hex('#b3261f'), hex('#df5a30'), r()), o = { c: col, mode: MODE.petal, layer: L.solid, sway: sw(p[1]) + 0.012 }; A.tube([add(c, [0, 1, 0], R), c, add(c, [0, -1, 0], R)], [R * 0.45, R, R * 0.4], 5, o); if (j === 0 && k % 2 === 0) B.tube([add(c, [0, 1, 0], 0.045), add(c, [0, -1, 0], 0.045)], [0.05, 0.03], 3, o) } })
  return { lods: [A.build(), B.build()], shadow: S.build() } }

/** Gorse: a hummock of spines, darker inside, with the flowers crowded toward the light in clusters. */
export function gorse(v: number): Plant { const r = rng(9110 + v), H = new Builder(), A = new Builder(), B = new Builder(), S = new Builder(), RX = v ? 0.75 : 1.05, HY = v ? 0.85 : 1.3, deep = hex('#24482c'), lit = hex('#6d8f3c'), y0 = hex('#e59a10'), y1 = hex('#ffdf3a')
  // lobes, so that the outline is a family of cushions and not one ball
  const lobes = Array.from({ length: v ? 4 : 6 }, (_, k) => { const a = k * 2.39996 + 0.5, d = k ? RX * 0.55 : 0, s = k ? 0.52 + 0.22 * r() : 0.75; return { c: [Math.cos(a) * d, HY * (k ? 0.12 : 0.2), Math.sin(a) * d] as V, R: RX * s, h: HY * (k ? 0.45 + 0.35 * r() : 0.8) } })
  lobes.forEach((q, qi) => { const n = v ? 64 : 84
    for (let k = 0; k < n; k++) { const y = 1 - (k + 0.5) / n * 1.12, m = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996 + qi, D = norm([Math.cos(a) * m, y + 0.12, Math.sin(a) * m]), p: V = [q.c[0] + D[0] * q.R * 0.8, q.c[1] + D[1] * q.h * 0.82, q.c[2] + D[2] * q.R * 0.8]
      if (p[1] < -0.05 || lobes.some((e, ei) => ei !== qi && ((p[0] - e.c[0]) / e.R) ** 2 + ((p[1] - e.c[1]) / e.h) ** 2 + ((p[2] - e.c[2]) / e.R) ** 2 < 0.5)) continue
      const up = Math.max(0, D[1]), sw = p[1] * 0.05, [u, w] = frame(D), high = Math.min(1, p[1] / HY), g1 = mix3(mix3(deep, lit, 0.3 + 0.7 * high), hex('#8aa648'), r() * 0.4), ao0 = 0.35 + 0.5 * high
      // spines: a tuft of green needles, long ones in the middle
      for (let j = 0; j < 10; j++) { const g = j * 2.39996 + k, o = j ? 0.8 + 0.5 * (j % 3) : 0.1, O = norm([D[0] + (u[0] * Math.cos(g) + w[0] * Math.sin(g)) * o, D[1] + (u[1] * Math.cos(g) + w[1] * Math.sin(g)) * o + 0.15, D[2] + (u[2] * Math.cos(g) + w[2] * Math.sin(g)) * o]), len = (0.3 - 0.012 * j) * (0.75 + 0.5 * r()), N = norm([D[0], D[1] + 0.4, D[2]]), s = { c0: deep, c1: g1, sway: sw, ao0, mode: MODE.leaf, e0: 0, e1: 0, across: 1 }
        leaf(H, p, O, N, { ...s, len, wid: 0.05, seg: 2, prof: t => 1 - t * 0.95 }); if (j % 2 === 0) leaf(A, p, O, N, { ...s, len: len * 1.1, wid: 0.115, seg: 1, prof: t => 1 - t * 0.9 }) }
      leaf(H, [p[0] - D[0] * 0.05, p[1] - D[1] * 0.05, p[2] - D[2] * 0.05], u, D, { len: 0.2, wid: 0.26, e0: 0.3, e1: -0.3, seg: 1, across: 1, c0: deep, c1: mix3(deep, g1, 0.5), sway: sw, ao0: 0.3, prof: () => 1, mode: MODE.leaf })
      if (k % 5 === 0) leaf(B, add(p, u, -0.24), u, D, { len: 0.5, wid: 0.5, e0: 0.15, e1: -0.15, seg: 1, across: 1, c0: mix3(deep, g1, 0.45), c1: g1, sway: sw, ao0, prof: t => t < 0.1 || t > 0.9 ? 0.75 : 1, mode: MODE.leaf })
      // blossom: pea flowers in a short spike, thick on some boughs, none on others
      const bloom = 0.5 + 0.5 * Math.sin(p[0] * 5 + v) * Math.cos(p[2] * 4.3 + qi); if (up + 0.35 * high < 0.35 || bloom < 0.22) continue
      for (let j = 0; j < 9; j++) { const g = j * 2.39996, o = 0.12 * Math.sqrt((j + 0.3) / 9), c: V = [p[0] + D[0] * (0.2 - o * 0.5) + (u[0] * Math.cos(g) + w[0] * Math.sin(g)) * o, p[1] + D[1] * (0.2 - o * 0.5) + (u[1] * Math.cos(g) + w[1] * Math.sin(g)) * o, p[2] + D[2] * (0.2 - o * 0.5) + (u[2] * Math.cos(g) + w[2] * Math.sin(g)) * o], O = norm([u[0] * Math.cos(g) + w[0] * Math.sin(g) + D[0] * 0.6, u[1] * Math.cos(g) + w[1] * Math.sin(g) + D[1] * 0.6 + 0.35, u[2] * Math.cos(g) + w[2] * Math.sin(g) + D[2] * 0.6]), col = mix3(y0, y1, 0.35 + 0.65 * r()), f = { c0: mix3(y0, col, 0.4), c1: col, mode: MODE.petal, sway: sw, ao0: 0.75 }
        leaf(H, c, O, D, { ...f, len: 0.06, wid: 0.056, e0: 0.7, e1: 0.2, seg: 2, across: 2, cup: 0.4, prof: t => 0.5 + 0.5 * Math.sin(t * 2.8) }); leaf(H, c, norm([O[0], O[1] - 0.5, O[2]]), D, { ...f, len: 0.036, wid: 0.026, e0: 0.2, e1: 0, seg: 1, across: 1, prof: () => 0.8 }); if (j % 2 === 0) leaf(A, c, O, D, { ...f, len: 0.09, wid: 0.08, e0: 0.5, e1: 0.1, seg: 2, across: 1, prof: t => t > 0.9 ? 0.2 : t < 0.1 ? 0.4 : 1 }) }
      if (k % 2 === 0) leaf(B, add(add(p, D, 0.13), w, -0.11), norm([w[0] + u[0] * Math.sin(k * 3), w[1] + u[1] * Math.sin(k * 3), w[2] + u[2] * Math.sin(k * 3)]), D, { len: 0.2 + 0.1 * r(), wid: 0.24, e0: 0.1, e1: -0.2, seg: 1, across: 1, c0: y0, c1: y1, mode: MODE.petal, sway: sw, ao0: 0.8, prof: t => 0.55 + 0.4 * Math.sin(t * 3.1) }) } })
  for (const q of lobes) S.tube([[q.c[0], -0.1, q.c[2]], [q.c[0], q.c[1] + q.h * 0.45, q.c[2]], [q.c[0], q.c[1] + q.h * 0.9, q.c[2]]], [q.R * 0.85, q.R * 0.85, q.R * 0.3], 7, { c: deep, mode: MODE.leaf, layer: L.solid })
  // a dark heart, so no sky shows through the needles
  for (const q of lobes) B.tube([[q.c[0], -0.15, q.c[2]], [q.c[0], q.c[1] + q.h * 0.35, q.c[2]], [q.c[0], q.c[1] + q.h * 0.75, q.c[2]], [q.c[0], q.c[1] + q.h * 0.95, q.c[2]]], [q.R * 0.9, q.R * 0.92, q.R * 0.6, 0.03], 6, { c: mix3(deep, lit, 0.3), mode: MODE.leaf, layer: L.solid, ao: 0.7 })
  for (const b of [H, A]) for (const q of lobes) b.tube([[q.c[0], -0.1, q.c[2]], [q.c[0], q.c[1] + q.h * 0.4, q.c[2]], [q.c[0], q.c[1] + q.h * 0.72, q.c[2]]], [q.R * 0.62, q.R * 0.56, q.R * 0.15], 8, { c: mix3(deep, hex('#16301f'), 0.5), mode: MODE.leaf, layer: L.solid, ao: 0.45 })
  return close(H, 6, { lods: lods(A, B, 24, 235), radius: RX * 1.5, bend: 0.12, shadow: { geo: S.build(), far: 60 } }) }

/** Scabious: pincushions of lilac on thin wires, a frill of larger florets round the rim. */
export function scabious(): Plant { const r = rng(9120), H = new Builder(), A = new Builder(), B = new Builder(), g = hex('#7f9a58')
  for (let k = 0; k < 7; k++) { const a = k * 2.39996 + r(), d = 0.06 + 0.2 * r(), h = 0.3 + 0.38 * r(), t: V = [Math.cos(a) * d * 1.4, h, Math.sin(a) * d * 1.4], n = norm([Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5]), [u, w] = frame(n), sw = h * 0.6, R = 0.036 + 0.012 * r(), bud = k % 4 === 3, foot: V = [Math.cos(a) * d * 0.4, -0.02, Math.sin(a) * d * 0.4], c = mix3(hex('#7f74cf'), hex('#b3a2e6'), r()), dark = hex('#5a4c9c')
    for (const b of [H, A]) stem(b, foot, t, 0.0035, g); if (k % 2 === 0) stem(B, foot, t, 0.004, g)
    if (bud) { for (const b of [H, A]) b.tube([t, add(t, n, 0.012), add(t, n, 0.026)], [0.008, 0.017, 0.006], 6, { c: hex('#93a870'), mode: MODE.leaf, layer: L.solid, sway: sw }); continue }
    const dir = (q: number, out: number): V => norm([(u[0] * Math.cos(q) + w[0] * Math.sin(q)) * out + n[0] * (1 - out), (u[1] * Math.cos(q) + w[1] * Math.sin(q)) * out + n[1] * (1 - out), (u[2] * Math.cos(q) + w[2] * Math.sin(q)) * out + n[2] * (1 - out)])
    H.tube([add(t, n, -0.008), t, add(t, n, 0.012)], [0.004, R * 0.7, R * 0.3], 7, { c: mix3(c, dark, 0.5), mode: MODE.petal, layer: L.solid, sway: sw })
    for (let j = 0; j < 11; j++) for (let e = -1; e < 2; e++) leaf(H, add(t, dir(j * 0.571, 1), R * 0.5), dir(j * 0.571 + e * 0.2, 0.96), n, { len: R * (e ? 0.85 : 1.1), wid: R * 0.42, e0: 0.25, e1: -0.25, seg: 2, across: 1, c0: mix3(c, dark, 0.3), c1: c, mode: MODE.petal, sway: sw, ao0: 0.75, prof: q => 0.45 + 0.55 * Math.sin(Math.min(1, q + 0.15) * 2.6) })
    for (let j = 0; j < 20; j++) { const m = Math.sqrt((j + 0.3) / 20), q = j * 2.39996, o = dir(q, m * 0.62); leaf(H, add(add(t, dir(q, 1), R * 0.55 * m), n, 0.011 * (1 - m)), o, frame(o)[0], { len: 0.014, wid: 0.01, e0: 0, e1: 0, seg: 1, across: 1, c0: mix3(c, dark, 0.35), c1: mix3(c, hex('#f0e8ff'), 0.45), mode: MODE.petal, sway: sw, ao0: 0.8, prof: q2 => 0.4 + 0.6 * q2 }) }
    for (let j = 0; j < 7; j++) leaf(A, add(t, n, 0.004), dir(j * 0.898, 0.95), n, { len: R * 1.5, wid: R * 1.1, e0: 0.35, e1: -0.2, seg: 1, across: 1, c0: mix3(c, dark, 0.25), c1: c, mode: MODE.petal, sway: sw, ao0: 0.8, prof: q => 0.35 + 0.65 * q })
    leaf(B, add(t, u, -R * 1.5), u, n, { len: R * 3, wid: R * 2.8, e0: 0.1, e1: -0.2, seg: 1, across: 1, c0: c, c1: c, mode: MODE.petal, sway: sw, prof: () => 0.8 }) }
  for (let k = 0; k < 12; k++) { const y = k * 2.39996, len = 0.12 + 0.1 * r(), o = { layer: L.solid, mode: MODE.leaf, c0: hex('#4f7640'), c1: hex('#92ab62') }; ribbon(H, [0, 0, 0], y, len, 0.02, 0.7, 0.8, 3, o, t => 1 - t * 0.8); if (k % 2) ribbon(A, [0, 0, 0], y, len, 0.035, 0.7, 0.8, 2, o, t => 1 - t * 0.8) }
  return close(H, 5, across({ lods: lods(A, B, 14, 60), radius: 0.6, bend: 1 }, '#a596e0', 0.7, 0.35)) }
export const downPlants = (): Record<string, Plant> => ({ gorse0: gorse(0), gorse1: gorse(1), scabious: scabious(), downPoppy: across(poppy(), '#ee4a26'), longGrass: seedgrass('#d9dcb8') })
