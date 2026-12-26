/** Rare finds whose everyday shape was not enough: each has one outline you can name from ten metres. All stand on y = 0, one unit on their longest side. */
import { at, C, hash1, mix, n3, ring, Sculpt, ss, TAU, type P3, type RGB } from './geo.ts'

/** Lying where its own weight put it, still on its stalk, with every seed in a dimple. */
export function berryOnItsSide(d: number) {
  const s = new Sculpt(d), prof = (t: number) => { const a = t * Math.PI; return [0.5 * Math.pow(Math.sin(a), 0.8) * (0.62 + 0.5 * ss(0, 0.72, t)), -0.62 * Math.cos(a) * (t < 0.5 ? 1.05 : 0.72)] }
  const seeds: [number, number, number, number, number][] = []; for (let j = 1; j < 10; j++) { const t = 0.08 + j * 0.079, r = prof(t)[0], n = Math.max(4, Math.round(r * 29)); for (let i = 0; i < n; i++) { const k = j * 31 + i, a = (i + (j & 1) * 0.5 + (hash1(k) - 0.5) * 0.4) / n * TAU, u = t + (hash1(k + 7) - 0.5) * 0.032, q = prof(u); seeds.push([Math.sin(a) * q[0], q[1], Math.cos(a) * q[0], a, u]) } }
  const near = (x: number, y: number, z: number) => { let b = 9; for (const q of seeds) { if (Math.abs(q[1] - y) > 0.09) continue; const e = Math.hypot(q[0] - x, q[1] - y, q[2] - z); if (e < b) b = e } return b }
  s.with(at(0, 0.44, 0, 0.1, 0.5, 1.2), () => {
    const fine = s.d > 0.4
    s.surface({ nu: s.seg(108, 12), nv: s.seg(76, 9), close: true,
      p: (u, v) => { const a = u * TAU, q = prof(v), r = q[0] * (1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 5)), x = Math.sin(a) * r, z = Math.cos(a) * r, k = fine ? 1 - 0.034 * ss(0.05, 0.012, near(Math.sin(a) * q[0], q[1], Math.cos(a) * q[0])) + 0.016 * ss(0.04, 0.085, near(Math.sin(a) * q[0], q[1], Math.cos(a) * q[0])) : 1; return [x * k, q[1] - 0.06 * ss(0.85, 1, v), z * k] },
      c: (u, v, p) => { const a = u * TAU, m = n3(p[0] * 4 + 5, p[1] * 4, p[2] * 4), st = n3(Math.sin(a) * 7 + 9, v * 1.5, Math.cos(a) * 7); let c = mix(C('#7a0c1a'), C('#b8181f'), 0.1 + m * 0.9); c = mix(c, C('#d8442c'), ss(0.45, 0.8, st) * 0.4); c = mix(c, C('#f1bd8c'), ss(0.9, 0.985, v + (st - 0.5) * 0.05)); return fine ? mix(c, C('#6d0a18'), ss(0.052, 0.022, near(p[0], p[1], p[2])) * 0.75) : c },
      s: (u, v) => [0.28 + 0.3 * n3(u * 34, v * 24, 3), 0.3, 0, 0] })
    for (let i = 0; i < seeds.length; i += s.d > 0.4 ? 1 : 3) { const [x0, y, z0, a, t] = seeds[i], lob = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 5), x = x0 * lob, z = z0 * lob, k = 0.8 + hash1(i) * 0.5; s.ball(0.017 * k * (s.d > 0.4 ? 1 : 1.5), (_u, v) => mix(C('#a8701e'), C('#f0cf74'), v), { nu: 7, nv: 5, s: [0.55, 0, 0, 0], m: at(x * 0.982, y - 0.06 * ss(0.85, 1, t), z * 0.982, (t - 0.6) * -1.5, a, 0, [0.7, 1.5, 0.6]) }) }
    // the cap: a ruff of leaves, each with its own mind, and a stalk with a bend in it
    for (let i = 0; i < 13; i++) { const k = hash1(i + 3), a = i / 13 * TAU + k * 0.3; s.leaf({ m: ring(a, 0.04, 0.4, 1.35 + k * 0.4), len: 0.32 + k * 0.16, w: 0.075 + k * 0.02, bend: 0.7 - k * 1.7, fold: 0.35, belly: 0.75, tip: 0.8, c: C('#2f6a2c'), c2: C('#93bd4c'), veins: 5, nu: 6, nv: 9, s: [0.2, 0.7, 0, 0] }) }
    s.tube([[0, 0.38, 0], [0.02, 0.5, 0.02], [0.13, 0.64, 0.02], [0.32, 0.66, -0.06], [0.44, 0.55, -0.12]], t => 0.034 - t * 0.014 + 0.012 * ss(0.12, 0, t), (_u, v) => mix(C('#7ba03f'), C('#8a5a3a'), v), { nu: 9, nv: 18, s: [0.15, 0.4, 0, 0] })
  })
  return done(s)
}
/** Stuck in the ground by its quill: down at the foot, a vane that has come apart in places, an eye at the tip. */
export function firebird(d: number) {
  const s = new Sculpt(d), ax = (v: number): P3 => [0.16 * Math.sin(v * 2.4) - 0.1 * v, v, 0.12 * v * v], splits = [[0.42, 1], [0.6, -1], [0.71, 1], [0.86, -1]]
  for (const q of [-1, 1]) s.surface({ nu: s.seg(14, 4), nv: s.seg(150, 26), s: (u, v) => [0.5, 0.75, 0.16 + 0.34 * v * (1 - u * 0.5), 0],
    p: (u, v) => { const t = 0.2 + v * 0.8, a = ax(t); let w = (q > 0 ? 0.19 : 0.14) * Math.pow(Math.sin(Math.PI * Math.pow(v * 0.97 + 0.02, 1.25)), 0.55), up = 0; for (const [y, side] of splits) if (side === q) { const g = v - y; if (g > -0.055 && g < 0.012) w *= 1 - u * 0.75 * ss(-0.055, 0.012, g); else if (g >= 0.012 && g < 0.05) up = 0.03 * u * ss(0.05, 0.012, g) } const barb = 0.006 * Math.sin(v * 260) * u; return [a[0] + q * u * w, a[1] + u * w * 0.75 + barb + up, a[2] + u * u * 0.04 + 0.012 * Math.sin(v * 9 + q)] },
    c: (u, v) => { const e = Math.hypot((v - 0.82) * 5.5, u * 0.95), barb = 0.5 + 0.5 * Math.sin((v * 42 - u * 2.6) * TAU); let c: RGB = v < 0.35 ? mix(C('#ffe7a6'), C('#ff9a22'), v / 0.35) : mix(C('#ff8a1c'), C('#b3121c'), ss(0.35, 0.95, v)); c = mix(c, C('#6e0a1c'), barb * 0.28 * u); if (e < 0.95) c = mix(c, e < 0.34 ? C('#2b1240') : e < 0.6 ? C('#19a0a8') : C('#ffd44a'), ss(0.95, 0.82, e)); return c } })
  // down
  for (let i = 0; i < 30; i++) { const k = hash1(i), v = 0.1 + i / 30 * 0.17, a = ax(v), l = 0.09 + k * 0.07; s.leaf({ m: at(a[0], a[1], a[2], 0.5 - k, i * 2.4, (i & 1 ? 1 : -1) * (0.9 + k * 0.5)), len: l, w: 0.011, bend: 1.6 * (k - 0.3), c: C('#ffd9a0'), c2: C('#fffaf0'), veins: 0, nu: 2, nv: 5, s: [0.05, 0.9, 0.06, 0] }) }
  s.tube([ax(0), ax(0.25), ax(0.5), ax(0.75), ax(0.98)], t => 0.017 * (1.1 - t), (_u, v) => mix(C('#fff4da'), C('#a8381c'), v), { nu: 9, nv: 24, s: [0.75, 0.3, 0.05, 0] })
  return done(s)
}
/** Seven fronds from one crown, and one that has not made up its mind. */
export function silverFern(d: number) {
  const s = new Sculpt(d), n = s.d > 0.4 ? 16 : s.d > 0.2 ? 12 : 8, dark = C('#24504f'), pale = C('#a9cfdc'), rim = C('#ffffff')
  for (let f = 0; f < 7; f++) { const k = hash1(f * 3 + 1), a = f / 7 * TAU + k * 0.5, L = 0.62 + k * 0.3, at1 = (t: number): P3 => [0, L * (Math.sin(t * 2.05) * 0.8), L * (0.12 * t + 0.72 * t * t)]
    s.with(at(0, 0, 0, 0, a, 0), () => {
      s.tube([at1(0), at1(0.33), at1(0.66), at1(1)], t => 0.011 * (1.1 - t), (_u, v) => mix(C('#6d5040'), C('#dceaf0'), ss(0, 0.4, v)), { nu: 6, nv: 12, s: [0.4, 0.2, 0, 0] })
      for (let i = 1; i <= n; i++) { const t = 0.14 + i / n * 0.85, p = at1(t), q = at1(Math.max(0, t - 0.03)), pitch = Math.atan2(p[2] - q[2], p[1] - q[1]), l = 0.25 * L * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.84)), 0.8) + 0.012
        for (const side of [-1, 1]) s.leaf({ m: at(p[0], p[1], p[2], pitch, 0, 0).multiply(at(0, 0, 0, 0, 0, side * -1.12)), len: l, w: Math.max(0.011, l * 0.12) * (16 / n) ** 0.6, bend: 0.5, fold: 0.3, serr: s.d > 0.4 ? 0.22 : 0, belly: 0.72, nu: 4, nv: s.d > 0.4 ? 12 : 4, s: [0.6, 0.55, 0.03, 0], col: (u, v) => mix(mix(dark, pale, v * 0.75 + 0.15 * k + t * 0.25), rim, Math.max(ss(0.7, 1, Math.abs(u)) * 0.8, ss(0.12, 0, Math.abs(u)) * 0.5)) }) }
    }) }
  // the crozier
  s.tube(Array.from({ length: 13 }, (_, i): P3 => { const t = i / 12; if (t < 0.5) return [0.03 * t, t * 0.86, 0.06 * t]; const u = (t - 0.5) * 2, a = u * 7.4, r = 0.085 * (1 - u * 0.78); return [0.015, 0.43 + Math.sin(a) * r, 0.03 + 0.085 - Math.cos(a) * r] }), t => 0.019 * (1.15 - t * 0.6), (_u, v) => mix(C('#5a4a3c'), C('#c9e4ea'), ss(0.3, 0.8, v)), { nu: 8, nv: 46, s: [0.6, 0.2, 0.06, 0.2] })
  return done(s)
}
/** One stone, one ring, no gap. */
export function wishStone(d: number) {
  const s = new Sculpt(d), pl = (p: P3) => p[1] * 0.78 - p[0] * 0.62 + 0.02 * Math.sin(p[2] * 9) // the plane the ring lies in
  s.surface({ nu: s.seg(84, 12), nv: s.seg(56, 8), close: true,
    p: (u, v) => { const a = u * TAU, b = (v - 0.5) * Math.PI, x = Math.sin(a) * Math.cos(b), y = Math.sin(b), z = Math.cos(a) * Math.cos(b), k = 0.5 * (1 + 0.09 * Math.sin(x * 2.1 + 1) * z + 0.05 * Math.sin(y * 3 + x * 2.3) + 0.022 * (n3(x * 5, y * 5, z * 5) - 0.5) - 0.035 * ss(0.7, 0.86, n3(x * 3.2 + 4, y * 3.2, z * 3.2))), q: P3 = [x * k, y * k * 0.82, z * k * 0.86], w = ss(0.05, 0.02, Math.abs(pl(q) - 0.08)); return [q[0] * (1 + w * 0.018), q[1] * (1 + w * 0.018), q[2] * (1 + w * 0.018)] },
    c: (_u, _v, p) => { const g = n3(p[0] * 60, p[1] * 60, p[2] * 60), m = n3(p[0] * 5, p[1] * 5, p[2] * 5), f = n3(p[0] * 22, p[1] * 22, p[2] * 22); let c = mix(C('#4a5a68'), C('#8296a0'), m); c = mix(c, g > 0.62 ? C('#b9c6c8') : C('#2c3742'), Math.min(1, Math.abs(g - 0.5) * 2.2) * 0.42); c = mix(c, C('#253240'), ss(-0.1, -0.34, p[1]) * 0.6); const e = Math.abs(pl(p) - 0.08); return mix(c, mix(C('#e9e2d2'), C('#ffffff'), f), ss(0.052, 0.034 + f * 0.01, e)) },
    s: (u, v) => [0.22 + 0.5 * ss(0.45, 0.1, v) + 0.2 * n3(u * 24, v * 18, 1), 0, 0, 0] })
  return done(s)
}
/** Four hearts turned to whoever comes by, over a mat of the usual three. */
export function clover4(d: number) {
  const s = new Sculpt(d), G = C('#1f7434'), g2 = C('#6fc04a'), hearts = (n: number, x: number, y: number, z: number, L: number, lean: number, yaw: number) => {
    s.tube([[x * 0.3, 0, z * 0.3], [x * 0.8 + 0.03, y * 0.55, z * 0.7 - 0.04], [x, y, z]], t => (L * 0.05 + 0.004) * (1.25 - t * 0.5), (_u, t) => mix(C('#7a5a3a'), C('#a9cf5a'), ss(0, 0.4, t)), { nu: 7, nv: 9, s: [0.2, 0.75, 0, 0] })
    s.with(at(x, y, z, lean, yaw, 0), () => { for (let i = 0; i < n; i++) s.surface({ nu: s.d > 0.3 ? s.seg(18, 6) : 4, nv: s.d > 0.3 ? s.seg(14, 5) : 3, s: [0.3, 0.75, 0, 0], m: at(0, 0, 0, 0, (i + 0.5) / n * TAU, 0),
      // a heart: two round lobes with a notch between them
      p: (u, v) => { const a = (u * 2 - 1), w = 0.92 * TAU / n * 0.5 * (n === 4 ? 1 : 0.88), r = L * v * (1 - 0.24 * Math.pow(1 - Math.min(1, Math.abs(a) * 1.7), 2) * v - 0.3 * Math.pow(Math.abs(a), 5)), t = a * w * (0.75 + 0.35 * v); return [Math.sin(t) * r, L * (0.3 * v * v * (0.6 + Math.abs(a)) - 0.02), Math.cos(t) * r] },
      c: (u, v) => { const a = Math.abs(u * 2 - 1), ch = v + a * 0.22, side = Math.max(0, Math.sin((v * 7 - a * 2.6) * TAU) - 0.5); return mix(mix(mix(mix(G, g2, v * 0.75), C('#d6efa8'), side * 0.25), C('#e6f6cc'), ss(0.5, 0.6, ch) * ss(0.76, 0.66, ch) * 0.6), C('#c9e88a'), ss(0.08, 0, a) * 0.5) } }) })
  }
  hearts(4, 0, 0.66, 0.05, 0.34, 0.8, 0); for (let i = 0; i < 9; i++) { const k = hash1(i + 11), a = i * 2.4, r = 0.2 + 0.24 * hash1(i + 5); hearts(3, Math.sin(a) * r, 0.13 + k * 0.14, Math.cos(a) * r, 0.1 + k * 0.045, 0.25, k * 6) }
  return done(s)
}
const done = (s: Sculpt) => s.fit(1).geometry()
