/** What stands on the sand round the Long Jetty: the other half of Merrin's boat, stones with weed and pools between them, a row of old posts that ring, dune grass where the sand begins, stacks far out. Groups, with open sand between. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { Batch, n3, type P3, Place } from '../explore/kit.ts'
import { poolMat } from '../explore/material.ts'
import { tone } from '../explore/sound.ts'
import { rng } from '../world/layout.ts'
import { HUT, MOOR, T } from './strand.ts'

type RGB = [number, number, number]
const rgb = (c: string): RGB => { const k = new THREE.Color(c); return [k.r, k.g, k.b] }, mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], ss = (a: number, b: number, x: number) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const GRASS = [rgb('#7f9064'), rgb('#6d8a72'), rgb('#cdb77c'), rgb('#a98f58')], WEED = [rgb('#5d6a2c'), rgb('#7f7a34'), rgb('#3f5a34'), rgb('#94803a')], ROCK = ['#7d7870', '#8c857a', '#6d6c69', '#958b7b']
/** One blade or frond, seen from both sides: out from (x,y,z) towards a, up by `up` and over by `sag`. */
function strip(b: Batch, x: number, y: number, z: number, a: number, len: number, w: number, up: number, sag: number, c0: RGB, c1: RGB, n = 3, floor = -99) {
  const k = b.pos.length / 3, sx = -Math.sin(a), sz = Math.cos(a), cv = (b as unknown as { cv: RGB }); let X = x, Y = y, Z = z, e = up
  for (let i = 0; i <= n; i++) { const t = i / n, q = w * (1 - t ** 2.2 * 0.92), c = mix(c0, c1, t); cv.cv = c; for (const s of [-1, 1]) b.vert(X + sx * q * s, Y, Z + sz * q * s, Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35, t, s); X += Math.cos(a) * Math.cos(e) * len / n; Z += Math.sin(a) * Math.cos(e) * len / n; Y = Math.max(floor, Y + Math.sin(e) * len / n); e -= sag }
  for (let i = 0; i < n; i++) { const q = k + i * 2; b.idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2, q, q + 2, q + 1, q + 1, q + 2, q + 3) }
}
/** A tussock of dune grass, straw at the foot, blue green above. */
export function tuft(b: Batch, r: () => number, x: number, y: number, z: number, s = 1, n = 44) {
  b.use('plain', '#ffffff', { rough: 0.85, v: 0 }); const lean = r() * 6.28
  for (let i = 0; i < n; i++) { const u = Math.sqrt(i / n), a = i * 2.4 + r(), d = u * 0.2 * s, dead = r() < 0.25; strip(b, x + Math.cos(a) * d, y - 0.03, z + Math.sin(a) * d, a + Math.sin(lean - a) * 0.5, (0.62 + r() * 0.5) * s * (1.1 - u * 0.25), 0.021 * s, 1.5 - u * 0.55 - r() * 0.2, 0.1 + u * 0.22 + r() * 0.18, GRASS[3], mix(dead ? GRASS[2] : GRASS[r() < 0.5 ? 0 : 1], GRASS[2], r() * 0.4), 2) }
}
/** Sea oak lying on the sand or hanging from a stone. */
function weed(b: Batch, r: () => number, x: number, y: number, z: number, s: number, n: number, hang = 0) {
  b.use('plain', '#ffffff', { rough: 0.38, v: 0 }); for (let i = 0; i < n; i++) { const a = r() * 6.28, c = WEED[Math.floor(r() * 4)], f = hang ? -99 : y + 0.02 + r() * 0.035; strip(b, x + (r() - 0.5) * s * 0.5, y + 0.015 + r() * 0.03, z + (r() - 0.5) * s * 0.5, a, s * (0.4 + r() * 0.6), 0.03 + r() * 0.04, hang ? 0.1 : 0.7 * r(), hang || 0.3, mix(c, [0.05, 0.05, 0.02], 0.25), mix(c, [0.5, 0.42, 0.12], r() * 0.35), 3, f) }
}

let S: { posts: { x: number; z: number; y: number; f: number }[]; on: number; run: number; best: number } | null = null
export function buildFlats(ctx: Ctx) {
  const west = new Place(ctx, 'strand-flats', -320, 646, 9260, 420, 90), east = new Place(ctx, 'strand-flats2', -245, 646, 9264, 420, 90), r = rng(9261); let p = east, b = p.b; west.gestures = east.gestures = false
  /** the half of the shore that x lies in */ const half = (x: number) => { p = x < -295 ? west : east; b = p.b }, X = (x: number) => x - p.ox, Z = (z: number) => z - 646, H = (x: number, z: number) => p.h(X(x), Z(z))
  const say = (m: string) => ctx.ui.toast(m, { kind: 'info' })
  /** A stone that has stood in the tide: dark and green below, dry and pale on top. */
  const stone = (x: number, z: number, s: number, h: number, solid = s > 0.5) => { half(x); const y = H(x, z), k = b.pos.length / 3; b.use('stone', ROCK[Math.floor(r() * 4)], { v: 0.06, moss: 0 }); b.blob(s * (0.9 + r() * 0.4), h, s * (0.75 + r() * 0.3), X(x), y + h * 0.18, Z(z), { d: s > 1 ? 8 : s > 0.45 ? 5 : s > 0.2 ? 3 : 2, amp: 0.2, f: 1.4, cuts: s > 0.45 ? 13 : 5, ry: r() * 6.28 })
    for (let i = k; i < b.pos.length / 3; i++) { const u = b.pos[i * 3 + 1] - y, w = 1 - ss(0.1, (s < 0.4 ? 0.2 : 0.5) + 0.25 * n3(b.pos[i * 3] * 2, 0, b.pos[i * 3 + 2] * 2), u / Math.max(0.5, h)); b.col[i * 3] *= 1 - w * 0.5; b.col[i * 3 + 1] *= 1 - w * 0.4; b.col[i * 3 + 2] *= 1 - w * 0.56 }
    if (solid) p.solid(X(x), Z(z), s * 0.86, -99, y + h * 1.1); /* -99: the ground is to know of it, and is damp round its foot */ if (s > 0.6) for (let i = 0; i < 5 + s * 5; i++) { const a = r() * 6.28; weed(b, r, X(x + Math.cos(a) * s * 0.93), y + 0.05 + r() * 0.2, Z(z + Math.sin(a) * s * 0.8), 0.7, 5) } }
  // ---- three groups of stones, big ones together and small ones run out from them; a pool lies in the lee of each
  const water = new Batch(9262); water.use('plain', '#2f6f70', { v: 0 })
  const REEF: [number, number, number, number, string][] = [[-333, 650, 1.05, 0.4, 'Two orange starfish are holding hands. They have five each to choose from.'], [-247, 655, 1.25, 2.1, 'A small fish looks up, thinks it over, and goes on being a stone.'], [-216, 640, 0.9, 1.2, 'Your own face, and a cloud. An anemone the size of a button closes, and opens again when it has seen who it is.'], [-314, 655, 0.8, 2.6, 'Eleven small snails on their way somewhere. They were on their way there this morning too.']]
  REEF.forEach(([cx, cz, k, a0, text], g) => { half(cx); const dir = (a: number, d: number): [number, number] => [cx + Math.cos(a0 + a) * d * k, cz + Math.sin(a0 + a) * d * k]
    for (const [a, d, s, h] of [[0, 1.9, 1.5, 1.5], [0.75, 2.5, 1.05, 0.95], [-0.8, 2.3, 1.2, 0.8], [1.55, 2.4, 0.75, 0.6], [-1.6, 2.2, 0.7, 0.5], [0.3, 4, 0.85, 0.7], [2.5, 2.2, 0.45, 0.34], [-2.4, 2.3, 0.4, 0.3]]) { const [x, z] = dir(a, d); stone(x, z, s * k, h * k) }
    for (let i = 0; i < 34; i++) { const a = (r() - 0.5) * 3.4, d = 2.6 + r() ** 1.6 * 5.4, [x, z] = dir(a, d); stone(x, z, 0.09 + r() ** 2 * 0.3, 0.08 + r() * 0.16, false) }
    // the pool: an uneven sheet a hand above the lowest sand, a rim of small stones, something orange in it
    const R = 1.5 * k; let lo = 9, hi = -9; for (let i = 0; i < 12; i++) { const h = H(cx + Math.cos(i * 0.524) * R, cz + Math.sin(i * 0.524) * R); lo = Math.min(lo, h); hi = Math.max(hi, h) } const y = Math.max(hi, H(cx, cz)) + 0.035, N = 30, e0 = water.pos.length / 3, W = water as unknown as { cv: RGB }; W.cv = rgb('#1f5a5f'); water.vert(cx - east.ox, y, Z(cz), 0, 1, 0, 0, 0)
    const rim = (i: number) => R * (0.88 + 0.2 * n3(Math.cos(i / N * 6.283) * 1.6 + g * 9, 0.5, Math.sin(i / N * 6.283) * 1.6)); W.cv = rgb('#5a9a92'); for (let i = 0; i <= N; i++) { const a = i / N * 6.283; water.vert(cx + Math.cos(a) * rim(i % N) - east.ox, y, Z(cz + Math.sin(a) * rim(i % N)), 0, 1, 0, 0, 0) } for (let i = 0; i < N; i++) water.idx.push(e0, e0 + i + 2, e0 + i + 1)
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = rim(i / 26 * N) + 0.06; stone(cx + Math.cos(a) * q, cz + Math.sin(a) * q, 0.12 + r() * 0.16, 0.1 + r() * 0.1, false) } for (let i = 0; i < 7; i++) { const a = r() * 6.28; weed(b, r, X(cx + Math.cos(a) * R), y, Z(cz + Math.sin(a) * R), 0.6, 6) }
    for (let i = 0; i < 2; i++) { b.use('plain', i ? '#d9784a' : '#d99a4a', { rough: 0.7 }); b.push(X(cx + 0.45 * (i - 0.4)), y - 0.012, Z(cz + 0.3 * (i - 0.7)), r() * 6); for (let j = 0; j < 5; j++) { const a = j * 1.2566; b.tube([[0, 0, 0], [Math.cos(a) * 0.08, 0.004, Math.sin(a) * 0.08], [Math.cos(a + 0.12) * 0.17, -0.004, Math.sin(a + 0.12) * 0.17]], t => 0.036 * (1 - t * 0.7), 6) } b.pop() }
    const u = dir(Math.PI, R / k + 0.4); p.use(X(u[0]), H(...u) + 0.6, Z(u[1]), 1.6, 'Look into the pool', () => say(text)) })
  east.attach(Object.assign(water.mesh(poolMat), { renderOrder: 1 }))
  // ---- the bottom of the boat whose top is Merrin's roof: the keel, the ribs, a few strakes that hold on
  half(-281)
  { const wx = -281.5, wz = 653, y = H(wx, wz) - 0.42, L = 4.6, W = 1.9, sh = (t: number) => W * (1 - Math.abs(t) ** 2.4) ** 0.6; b.push(X(wx), y, Z(wz), 0.5, 0.05, 0.13); const old = ['#7c7060', '#6b6256', '#8b7e6a']
    const P = (t: number, a: number, o = 0): P3 => { const w = sh(t) + 0.12; return [t * L, 0.1 + Math.abs(t) ** 3 * 0.5 + (1 - Math.cos(a)) * 1.55, Math.sin(a) * (w + o)] }
    b.use('wood', old[1], { rough: 0.95 }); b.tube(Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return [t * L * 1.02, 0.05 + Math.abs(t) ** 5 * 1.7, 0] as P3 }), 0.13, 7)
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const t = -0.88 + i * 0.176, top = [1.5, 1.35, 1.52, 0.8, 1.5, 1.2, 1.48, 1.5, 0.6, 1.42, 1.5][(i * 3 + (s > 0 ? 4 : 0)) % 11] + (r() - 0.5) * 0.12; b.use('wood', old[i % 3], { rough: 0.95, v: 0.12 }); b.tube(Array.from({ length: 8 }, (_, j) => P(t, s * top * j / 7)), q => 0.085 - 0.03 * q, 6) }
    for (const [a, t0, t1, c] of [[0.3, -0.9, 0.9, 0], [0.5, -0.9, 0.62, 0], [0.72, -0.5, 0.88, 1], [0.95, -0.88, 0.1, 2], [1.18, 0.1, 0.86, 2], [-0.3, -0.9, 0.9, 0], [-0.52, -0.3, 0.9, 1], [-0.74, -0.86, 0.2, 2]]) { const n = 9; b.use('wood', ['#6b6256', '#5f7d7c', '#4b8186'][c], { rough: 0.92, v: 0.14, moss: 0.1 }); for (let i = 0; i < n; i++) { const u = t0 + (t1 - t0) * i / n, v = t0 + (t1 - t0) * (i + 1) / n, w = 0.105, q = [P(u, a - w, 0.09), P(v, a - w, 0.09), P(v, a + w, 0.09), P(u, a + w, 0.09)] as const, i2 = q.map(k => [k[0], k[1] + 0.01, k[2] - Math.sign(a) * 0.04] as P3); if (a > 0) { b.quad(q[0], q[1], q[2], q[3]); b.quad(i2[3], i2[2], i2[1], i2[0]); b.quad(q[3], q[2], i2[2], i2[3]) } else { b.quad(q[3], q[2], q[1], q[0]); b.quad(i2[0], i2[1], i2[2], i2[3]); b.quad(q[2], q[3], i2[3], i2[2]) } } }
    for (let i = 0; i < 9; i++) { const q = P(-0.8 + r() * 1.6, (r() < 0.5 ? -1 : 1) * (0.3 + r() * 0.4)); weed(b, r, q[0], q[1], q[2], 0.7, 7, 0.5) } for (const s of [-1, 1]) p.wall(0, s * 1.35, 3.9, 0.28, 0, y - 1, y + 1.5); b.pop()
    for (let i = 0; i < 16; i++) { const a = r() * 6.28; stone(wx + Math.cos(a) * (4 + r() * 1.6), wz + Math.sin(a) * (2.6 + r()), 0.1 + r() * 0.2, 0.1 + r() * 0.12, false) }
    p.use(X(wx + 0.6), y + 1, Z(wz - 3), 2.8, 'Look at the old boat', () => say(T.met ? 'The bottom half of Merrin\'s roof. The blue is the same blue. From inside the ribs one looks straight down the jetty.' : 'The bottom half of a boat. The top half cannot have gone far; somebody has kept the path to it swept.')) }
  // ---- posts of an old sea wall, sawn off flat: one can hop from one to the next, and each has its note
  { const posts: NonNullable<typeof S>['posts'] = [], scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784]; for (let i = 0; i < 9; i++) { const x = -231 - i * 0.72 + Math.sin(i * 1.1) * 0.35, z = 645 + i * 1.95, y0 = H(x, z), y = y0 + 0.42 + 0.16 * Math.sin(i * 1.7) + (i > 4 ? 0.12 : 0), R = 0.36 + r() * 0.07, k = b.pos.length / 3; b.use('wood', ['#9a8d78', '#8a7d6a', '#a89a82'][i % 3], { rough: 0.95, v: 0.1 }); b.lathe([[R * 1.06, -0.5], [R, y - y0 - 0.06], [R * 0.93, y - y0], ...[0.8, 0.66, 0.52, 0.38, 0.24, 0.1].map(q => [R * q, y - y0 + 0.012 * (1 - q)] as [number, number]), [0, y - y0 + 0.012]], X(x), y0, Z(z), 16, 0.22)
      // rings of the years on top, and a crack or two
      for (let j = k; j < b.pos.length / 3; j++) if (b.nor[j * 3 + 1] > 0.8) { const dx = b.pos[j * 3] - X(x), dz = b.pos[j * 3 + 2] - Z(z), q = Math.hypot(dx, dz) / R, a = Math.atan2(dz, dx), w = (Math.round(q / 0.14) % 2 ? 0.78 : 1.04) * (Math.abs(Math.sin(a * 0.5 + i)) < 0.14 && q > 0.2 ? 0.5 : 1); for (let c = 0; c < 3; c++) b.col[j * 3 + c] *= w }
      for (let j = k; j < b.pos.length / 3; j++) { const w = 1 - ss(0.12, 0.34, b.pos[j * 3 + 1] - y0); b.col[j * 3] *= 1 - w * 0.6; b.col[j * 3 + 1] *= 1 - w * 0.48; b.col[j * 3 + 2] *= 1 - w * 0.62 } b.use('metal', '#6a5a4c', { rough: 0.8 }); b.lathe([[R * 1.05, y - y0 - 0.16], [R * 1.05, y - y0 - 0.1]], X(x), y0, Z(z), 13, 0.12); p.disc(X(x), Z(z), R + 0.1, y); p.foot(X(x), Z(z), R * 1.1, R * 1.1); for (let j = 0; j < 3; j++) { const a = r() * 6.28; weed(b, r, X(x + Math.cos(a) * R), y0, Z(z + Math.sin(a) * R), 0.5, 5) }
      // its neighbour, gone to a stump
      if (i % 2) { const x2 = x - 1.25 - r() * 0.3, q = H(x2, z); b.use('wood', '#7a6e5e', { rough: 0.95 }); b.push(X(x2), q - 0.2, Z(z), 0, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3); b.cyl(0.16, 0.07, 0.35 + r() * 0.5, 0, 0, 0, 7); b.pop() } posts.push({ x, z, y, f: scale[i] }) }
    S = { posts, on: -1, run: 0, best: 0 } }
  // ---- what the last tides left: an uneven line of weed along the sand, thick here and gone there
  for (let i = 0; i < 330; i++) { const v = i % 2, x = -345 + (i >> 1) * 0.87 + r() * 0.5, k = n3(x * 0.11, 3 + v * 6, 1); if (k < -0.12 || Math.abs(x + 300) < 3) continue; half(x); const z = 640 - v * 12 + n3(x * 0.05, 8 + v * 5, 2) * 8 + (r() - 0.5) * 1.4, y = H(x, z); if (y < -1 || y > 0.8) continue; weed(b, r, X(x), y, Z(z), 0.5 + r() * 0.7, 5 + Math.floor((k + 0.12) * 12)); if (r() < 0.3) stone(x + r(), z + r(), 0.07 + r() * 0.12, 0.08, false) }
  // ---- dune grass in drifts where the sand begins, and along the walls of the hut
  for (const [cx, cz, n, R] of [[-289, 627, 9, 3.4], [-312, 625, 11, 4], [-262, 619, 8, 3], [-246, 624, 9, 3.6], [-226, 625, 8, 3.4], [-334, 636, 10, 4.2], [-207, 628, 6, 3], [-277, 634, 7, 3], [-216, 617.5, 7, 2.6], [-240, 612, 8, 3]]) { half(cx); for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), d = Math.sqrt(i / n) * R, x = cx + Math.cos(a) * d * 1.5, z = cz + Math.sin(a) * d * 0.7; tuft(b, r, X(x), H(x, z), Z(z), 0.9 + r() * 0.7, 40) } }
  half(HUT.x)
  { const y = [[-3.4, 0.4], [-3.05, 1.05], [-2.3, 1.55], [2.0, 1.7], [3.35, 0.7], [3.5, -0.3], [2.7, -1.4], [1.2, -1.7], [-0.4, -1.75], [-2, -1.6], [-3.2, -0.9], [5.9, 1.4], [4.4, 2.2]]; for (const [dx, dz] of y) { const x = HUT.x + dx + (r() - 0.5) * 0.2, z = HUT.z + dz; tuft(b, r, X(x), H(x, z), Z(z), 0.6 + r() * 0.4, 32) } }
  half(MOOR.x); for (const o of [-1.1, 0, 1.1]) p.solo(X(MOOR.x), Z(MOOR.z + o), 0.5, -3, 0.45) // the boat at her place is not to be walked through
  west.finish(); east.finish()
  // ---- far out: stacks, so that the sea has another side
  const q = new Place(ctx, 'strand-stacks', -330, 850, 9270, 900, 900), c = q.b; q.gestures = false
  for (const [x, z, w, h, d] of [[0, 0, 11, 25, 9], [-13, 5, 8, 15, 8], [15, 9, 6, 8.5, 6], [25, 3, 3.4, 3.4, 3], [-26, -3, 4, 4.4, 4], [96, 62, 8, 12, 7], [106, 66, 5, 6, 5]]) { const k = c.pos.length / 3; for (let i = 0; i < 3; i++) { c.use('stone', ['#8d8375', '#7f776c', '#998d7c'][i], { v: 0.05 }); c.blob(w * (1 - i * 0.2), h * (0.62 + i * 0.04), d * (1 - i * 0.2), x + (i - 1) * w * 0.28, -1.5 + h * (0.12 + i * 0.17), z + (i % 2) * d * 0.25, { d: w > 7 ? 8 : 5, amp: 0.2, f: 1.5, cuts: 14, ry: i * 1.3 + x }) }
    for (let i = k; i < c.pos.length / 3; i++) { const y = c.pos[i * 3 + 1] + 1.3, n = c.nor[i * 3 + 1], g = ss(0.5, 0.8, n) * ss(h * 0.4, h * 0.6, y), u = 1 - ss(0.6, 2.2, y); for (let j = 0; j < 3; j++) c.col[i * 3 + j] = (c.col[i * 3 + j] * (1 - g) + [0.2, 0.27, 0.1][j] * g) * (1 - u * 0.6) } }
  q.finish()
}
/** Hopping along the posts: a scale, and a small chord for whoever does not touch the sand. */
export function flatsTick(ctx: Ctx, dt: number) {
  if (!S) return; const P = ctx.player.position; if (Math.abs(P.x + 235) > 9 || Math.abs(P.z - 654) > 12) { S.on = -1; S.run = 0; return }
  // a paw finds the next post by itself: coming down near one, the jump bends towards its middle
  const J = ctx.player; if (J.state === 'jump' && J.velocity.y < 1.5) { let q = null as (typeof S.posts)[0] | null, d = 1.15; S.posts.forEach((k, i) => { const e = Math.hypot(k.x - P.x, k.z - P.z); if (i !== S!.on && P.y > k.y - 0.05 && e < d) { d = e; q = k } }); const k = q as (typeof S.posts)[0] | null; if (k) { const u = Math.min(1, dt * 11); J.velocity.x *= 1 - u; J.velocity.z *= 1 - u; P.x += (k.x - P.x) * u; P.z += (k.z - P.z) * u } }
  if (J.state === 'jump') return // not down yet
  let on = -1; S.posts.forEach((q, i) => { if (Math.hypot(q.x - P.x, q.z - P.z) < 0.5 && Math.abs(P.y - q.y) < 0.12) on = i }); if (on < 0) { if (S.run && P.y < ctx.spaces.world.groundAt(P.x, P.z) + 0.05 && !S.posts.some(q => Math.hypot(q.x - P.x, q.z - P.z) < 0.6)) S.run = 0; return }
  if (on === S.on && S.run) return; S.run = S.run && Math.abs(on - S.on) === 1 ? S.run + 1 : 1; S.on = on; J.velocity.x *= 0.15; J.velocity.z *= 0.15; tone(ctx, S.posts[on].f, 1.3, 0.22, 'stone'); tone(ctx, S.posts[on].f * 2, 0.9, 0.06, 'glass')
  if (S.run === 9) { S.run = 0; [0, 2, 4].forEach((d, i) => tone(ctx, [523.3, 659.3, 784][i], 2.4, 0.14, 'hum')); ctx.ui.toast(S.best++ ? 'All nine again, and the sand never noticed.' : 'Nine posts and not one foot on the sand. Something out by the jetty hums the last note back.', { kind: 'good' }) }
}
export const flatsTest = { get S() { return S } }
