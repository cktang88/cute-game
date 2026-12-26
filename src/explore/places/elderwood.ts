// Elderwood: the oldest ground, never cut. The Makers' city lies fallen under the trees, its doors open to shadows, and a stone face looks out over the crowns.
import * as THREE from 'three'
import type { Collider, Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { wideReady } from '../../world/wide/ground.ts'
import { site as place } from '../../world/wide/plan.ts'
import { clearGround } from '../../world/flora/api.ts'
import { bench } from '../bench.ts'
import { Batch, mix3, n3, type P3, Place, land, rgb } from '../kit.ts'
import { L, uber } from '../material.ts'
import * as A from '../arch.ts'
import { annulus, bronze, carve, drum, GLASS, horseshoe, living, PALE, SIGNS, studs } from '../makers.ts'
import { ease, forget, gaze, later, over, part } from '../mend.ts'
import { glows } from '../fx.ts'
import { found, reward, state } from '../state.ts'
import { type Part, puzzle, use } from '../site.ts'
import { rootLoom } from './rootloom.ts'
import { type ShadowDoor, shadowDoor, sunLamp } from '../shadowdoor.ts'

/** The middle of the land, in the world. The valley lies to the east. */
export const ELDER = { x: -409, z: -141 }
export const CITY = { x: 0, z: 0, y: 8 }, FACE = { x: -46, z: -58, y: 15 }, LOOM = { x: -44, z: 26, y: 10 }
const T = state.tally, TAU = 6.28318, cl = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a: number, b: number, v: number) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t) }, bump = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2)
/** The Makers' stone in the wood: greyer, greener. */
const OLD = ['#a9ab95', '#9ba08c', '#b6b49b', '#8f9684', '#a4a48e', '#878f80']

function ground(x: number, z: number) {
  let h = 8 + (n3(x * .03, 1, z * .03) - .1) * 5 + n3(x * .11, 4, z * .11) * .7 + sm(40, -110, x) * 5 + sm(0, -110, z) * 4
  for (const [c, r] of [[CITY, 24], [LOOM, 13], [FACE, 12]] as const) h += (c.y - h) * (1 - sm(r, r + 13, Math.hypot(x - c.x, z - c.z)))
  return h
}
export function elderwood(ctx: Ctx) {
  const wide = wideReady(); if (wide) { ELDER.x = ELDER.z = 0; for (const [at, id] of [[CITY, 'elder-city'], [FACE, 'elder-face'], [LOOM, 'elder-loom']] as const) { const q = place(id); Object.assign(at, { x: q.x, z: q.z, y: land.h(q.x, q.z) }) } }
  const lay = wide ? null : bench(ctx, { ...ELDER, r: 125, ground, sea: () => -9, col: (h, x, z, s) => s > .9 ? '#6d6a55' : n3(x * .2, 3, z * .2) > .15 ? '#4f6b3a' : n3(x * .09, 8, z * .09) > .1 ? '#5b5a3c' : '#5f7d41' })
  if (!wide) woods(ctx); else hollow(ctx); face(ctx); city(ctx); rootLoom(ctx)
  if (lay) { const p = new Place(ctx, 'elder-bench', ELDER.x, ELDER.z, 1); p.movers.push(lay); p.finish() }
}

/** Where a hill has slept: a bowl pressed into the ferns, its rim pushed up all round, warm, with four round footprints to each side of a way that leads off east. */
function hollow(ctx: Ctx) {
  const q = place('elder-backs'), p = new Place(ctx, 'hollow', q.x, q.z, 9150, 300, 90), b = p.b, RX = 6.2, RZ = 4.7, r = p.r; clearGround(q.x, q.z, 8.4)
  /** height over the ground at u = 1 on the crest of the rim */
  const lip = (u: number, a: number) => u > 1.45 ? -.1 : u > 1 ? (.62 + .14 * n3(Math.sin(a) * 2, 1, Math.cos(a) * 2)) * (1 - sm(1, 1.45, u)) - .1 * sm(1.2, 1.45, u) : .03 + (.59 + .14 * n3(Math.sin(a) * 2, 1, Math.cos(a) * 2)) * Math.pow(sm(.5, 1, u), 1.5)
  const dish = (cx: number, cz: number, rx: number, rz: number, k: number, NR: number, NA: number, u0 = 0, u1 = 1.45) => { const at = (u: number, a: number): P3 => { const x = cx + Math.cos(a) * rx * u, z = cz + Math.sin(a) * rz * u; return [x, p.h(x, z) + lip(u, a + cx) * k, z] }, i0 = b.pos.length / 3
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) { const u = u0 + i / NR * (u1 - u0) + (i === 0 && u0 || i === NR && u1 < 1.4 ? .07 * n3(j * .9 % (NA * .9), 5, 2) : 0), a = j / NA * TAU, P = at(u, a), U = at(u + .03, a), V = at(u, a + .03), X = [U[0] - P[0], U[1] - P[1], U[2] - P[2]], Y = [V[0] - P[0], V[1] - P[1], V[2] - P[2]], n = i || u0 ? [Y[1] * X[2] - Y[2] * X[1], Y[2] * X[0] - Y[0] * X[2], Y[0] * X[1] - Y[1] * X[0]] : [0, 1, 0]; b.vert(P[0], P[1], P[2], n[0], n[1], n[2], P[0], P[2], .62 + .38 * sm(.55, 1.05, u)) }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const v = i0 + i * (NA + 1) + j; b.idx.push(v, v + 1, v + NA + 1, v + 1, v + NA + 2, v + NA + 1) } }
  b.use('plain', '#7a5c38', { rough: .95, v: .1 }); dish(0, 0, RX, RZ, 1, 20, 60, 0, 1.02); b.use('stone', '#5d6b35', { moss: .75, rough: .95 }); dish(0, 0, RX, RZ, 1, 9, 60, .98); p.disc(0, 0, RX * 1.45, (x, z) => { const u = Math.hypot(x / RX, z / RZ); return u > 1.42 ? -Infinity : p.h(x, z) + lip(u, Math.atan2(z / RZ, x / RX)) })
  const step: [number, number][] = [[9.6, -1.5], [12.4, .7], [15.4, -2], [18.2, 0]]; for (const [x, z] of step) { clearGround(q.x + x, q.z + z, 1.4); b.use('plain', '#6c5030', { rough: .95, v: .1 }); dish(x, z, .85, .85, .32, 9, 22) }
  // pressed ferns: they lie as they were pushed, outwards, like the rays of a clumsy sun
  const frond = (a: number, u0: number, len: number, c: string) => { const N = 13, pt = (k: number): P3 => { const u = u0 + k * len / RX, x = Math.cos(a) * RX * u, z = Math.sin(a) * RZ * u; return [x, p.h(x, z) + lip(u, a) + .035 + .03 * Math.sin(k * 3), z] }; b.use('plain', c, { rough: .8, v: .12 }); for (let i = 0; i < N; i++) { const k = i / N, P = pt(k), Q = pt(k + 1.05 / N), w = .34 * Math.sin(Math.PI * Math.pow(k * .93 + .07, .7)) * len * .74, dx = Q[0] - P[0], dz = Q[2] - P[2], l = Math.hypot(dx, dz) || 1; for (const e of [1, -1]) { const T0: P3 = [P[0] - dz / l * w * e + dx * .8, P[1] - .012, P[2] + dx / l * w * e + dz * .8]; e > 0 ? b.tri(P, T0, Q) : b.tri(P, Q, T0) } } }
  for (let i = 0; i < 96; i++) frond(i * 2.39996, .12 + .78 * Math.sqrt((i + .5) / 96), 1.1 + r() * .7, ['#7c8a3c', '#94863f', '#a78b4a', '#66793a'][i % 4])
  for (let i = 0; i < 44; i++) { const a = i / 44 * TAU + r() * .1, u = 1.16 + r() * .3, x = Math.cos(a) * RX * u, z = Math.sin(a) * RZ * u; p.l.card(x, p.h(x, z) + lip(u, a) - .05, z, .85 + r() * .6, Math.cos(a), .4, Math.sin(a), L.fern, mix3([.1, .3, .09], [.34, .5, .14], r()), .3, true) }
  // it is still warm: breath over the bowl in the cool of the wood
  const mist = glows(9); p.attach(mist.mesh); p.movers.push(c => { for (let i = 0; i < 9; i++) { const k = (c.time * .055 + i / 9) % 1, a = i * 2.4; mist.set(i, Math.cos(a) * 3 * (i % 3) / 2 + .4 * Math.sin(c.time * .3 + i), p.h(0, 0) + .3 + k * 2.6, Math.sin(a) * 2.3 * (i % 3) / 2, 2 + 2.4 * k, [1, .86, .62], .085 * Math.sin(k * Math.PI)) } mist.flush() })
  p.use(0, p.h(0, 0) + .3, 0, 3.4, 'Feel the ground', () => { ctx.audio.play('rustle', { volume: .5 }); state.tally['el-warm'] = (state.tally['el-warm'] ?? 0) + 1; ctx.ui.toast(state.tally['el-warm'] % 2 ? 'Warm, and pressed quite flat. Something as big as a house has slept here, got up, and gone off towards the east.' : 'Under the ferns it is as warm as a loaf. Four round prints lead away, each as wide as a cartwheel.', { kind: 'info' }) }, .1); p.finish()
}

/** Bench only: trees as big as towers, to have the light and the scale. */
function woods(ctx: Ctx) {
  const p = new Place(ctx, 'elder-trees', ELDER.x, ELDER.z, 9000, 900, 300), b = p.b; let n = 0
  for (let i = 0; i < 400 && n < 34; i++) { const a = p.r() * TAU, d = 24 + Math.sqrt(p.r()) * 88, x = Math.sin(a) * d, z = Math.cos(a) * d, r = 1.5 + p.r() * 1.7
    if (Math.hypot(x - FACE.x, z - FACE.z) < 20 || Math.hypot(x - LOOM.x, z - LOOM.z) < 15 || (Math.abs(x) < 7 && z > 0) || (x > FACE.x && Math.abs((x - FACE.x) * .5 - (z - FACE.z) * .87) < 13)) continue; n++
    const y = p.h(x, z), H = 26 + p.r() * 12; b.use('wood', p.r() < .5 ? '#6b4a38' : '#75543e', { moss: .55 }); b.push(x, y, z, p.r() * 6)
    b.lathe([[r * 1.9, -.6], [r * 1.5, .5], [r * 1.15, 2], [r, 5], [r * .82, H * .5], [r * .45, H]], 0, 0, 0, 18, .12); for (let k = 0; k < 5; k++) { const q = k / 5 * TAU + p.r(); b.tube([[Math.sin(q) * r * .7, 2.4, Math.cos(q) * r * .7], [Math.sin(q) * r * 1.5, .8, Math.cos(q) * r * 1.5], [Math.sin(q + .15) * r * 2.6, -.2, Math.cos(q + .15) * r * 2.6]], t => r * (.42 - t * .28), 8) }
    for (let k = 0; k < 6; k++) { const q = k / 6 * TAU + p.r(), Y = H * (.62 + k * .07), R = r * 3 * (1.2 - k * .09); b.tube([[0, Y - 2, 0], [Math.sin(q) * R * .5, Y - .4, Math.cos(q) * R * .5], [Math.sin(q) * R, Y + .6, Math.cos(q) * R]], t => r * (.24 - t * .16), 6); A.clump(p, Math.sin(q) * R * .9, Y + 1.2, Math.cos(q) * R * .9, R * .75, 1.9, 34, 2.4, L.broad, '#234d36', '#6f9f4a') }
    b.pop(); p.solid(x, z, r * 1.25) }
  p.finish()
}

/** The sight: one of the Makers, asleep, thirty metres of them, in courses of stone. */
function face(ctx: Ctx) {
  const p = new Place(ctx, 'elderface', ELDER.x + FACE.x, ELDER.z + FACE.z, 9100, 1400, 400), b = p.b, G = FACE.y, Y = .4 /* looks down the ride through the trees, to the bend of the pass road at (-316, -42) */, BIG = 1.6; p.fine = 2.5
  const H = 22, RX = 12.4, RZ = 10; b.push(0, G - 3, 0, Y); b.scale(BIG, BIG, BIG)
  const hash = (a: number, c: number) => { const s = Math.sin(a * 127.1 + c * 311.7) * 43758.5; return s - Math.floor(s) }
  const wide = (y: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y - .4) / .605, 2.5)), .5) * (1 + .07 * bump(0, y, 0, .36, 1, .14)) * (1 - .3 * sm(.24, .0, y))
  const lid = (e: number) => .47 - .04 * (1 - (e / .17) ** 2), brow = (e: number) => .6 + .035 * (1 - (e / .19) ** 2), smile = (x: number) => .225 + .075 * Math.pow(Math.abs(x) / .27, 1.7)
  /** The skin of the face: angle round, height 0 to 1, and how far to stand off it. */
  const skin = (a: number, y: number, off = 0, laid = true): P3 => {
    const f = Math.cos(a), x = Math.sin(a), front = sm(-.05, .4, f), X = Math.abs(x), w = wide(y); let d = 0
    d += 1.5 * bump(X, y, .58, .33, .2, .13) - 2 * bump(X, y, .4, .52, .17, .075) + 1.75 * bump(X, y, .4, .495, .145, .056) + 1.1 * sm(.25, .15, Math.abs(X - .4)) * Math.exp(-(((y - brow(X - .4)) / .026) ** 2))
    d += 3.9 * sm(1.35, .45, Math.hypot(x / .36, (y - .3) / .15)) + 1.2 * bump(x, y, 0, .33, .2, .08) + 1.3 * bump(x, y, 0, .43, .13, .12) + 1.3 * bump(x, y, 0, .375, .1, .034) - .8 * bump(x, y, 0, .24, .3, .012) + .9 * bump(x, y, 0, .165, .24, .05)
    d *= front
    if (laid) { const row = Math.floor(y * 15), n = Math.max(6, Math.round(w * 26)), u = (a / TAU + .5) * n + row % 2 * .5, k = Math.floor(u), e = Math.min((y * 15) % 1, 1 - (y * 15) % 1) * H / 15, g = Math.min(u - k, 1 - (u - k)) * TAU * RX * w / n
      d += (hash(row, k) - .5) * .3 - (hash(row, k + 40) > .97 && f < .4 ? .8 : 0) - .17 * Math.exp(-((Math.min(e, g) / .12) ** 2)) - .4 * Math.max(0, n3(x * 3, y * 7, f * 3)) }
    d += off; return [x * (RX * w + d * .5 * X + off * (1 - front)), y * H, f * RZ * w + (f > 0 ? d : f * d * .4)]
  }
  b.use('stone', '#aaaa94', { moss: .3, v: 0 }); b.blob(1, 1, 1, 0, 0, 0, { d: 62, amp: 0, fn: v => { const q = skin(Math.atan2(v.x, v.z), v.y * .5 + .5); v.set(q[0], q[1], q[2]) } })
  // what is meant to be seen from the valley: two closed eyes, a nose, and a mouth that is pleased
  b.use('stone', '#4d5247', { moss: .1, v: 0 }); const drawn = (n: number, at: (t: number) => [number, number], w: number, off = .02) => b.tube(Array.from({ length: n + 1 }, (_, i) => { const [x, y] = at(i / n); return skin(Math.asin(x), y, off, false) }), t => w * (.35 + .65 * Math.sin(Math.PI * cl(t * .94 + .03))), 8)
  for (const s of [-1, 1]) { drawn(18, t => { const e = (t - .5) * .33; return [s * (.4 + e), lid(e)] }, .3); drawn(12, t => [s * t * .26, smile(t * .26)], .24) }
  { const q = skin(0, .392, .15, false); b.blob(1.75, 1.05, .95, q[0], q[1], q[2], { d: 9, amp: .03 }) }
  // two round ears; the years have had a bite of one
  for (const s of [-1, 1]) { b.push(s * 8.9, H * .9, -.6, s * .25, -.05, -s * .5); b.use('stone', '#a6a792', { moss: .3, v: .02 }); b.blob(3.9, 4.1, 1.9, 0, 0, 0, { d: 20, amp: .04, f: 1.2, fn: v => { if (v.z > 0) v.z -= 1.7 * sm(.8, .5, Math.hypot(v.x / 3.9, v.y / 4.1)); const k = v.x * .5 + v.y * .87 - 2.6 - .3 * n3(v.x, v.y, v.z); if (s < 0 && k > 0) { v.x -= k * .5; v.y -= k * .87 } } }); b.pop() }
  // the chin rests on two paws, which are as long as a cart
  for (const s of [-1, 1]) { b.push(s * 5.6, 2.3, 10.6, s * -.16, .06); b.use('stone', '#a3a48f', { moss: .45, v: .02 }); b.blob(3.5, 2.5, 5.4, 0, 0, 0, { d: 26, amp: .025, f: 1.5, fn: v => { if (v.y < 0) v.y *= .8; const t = sm(1.2, 3.6, v.z); for (const c of [-1.15, 1.15]) v.y -= .55 * t * Math.exp(-(((v.x - c) / .3) ** 2)), v.z -= .7 * t * Math.exp(-(((v.x - c) / .34) ** 2)) } }); b.pop() }
  // the seed on the brow, in bronze
  { const q = skin(0, .755, .12, false), q2 = skin(0, .8, .12, false); b.push(q[0], q[1], q[2], 0, Math.atan2(q2[2] - q[2], q2[1] - q[1])); carve(b, 'seed', 1.5, 'bronze', { w: .075 }); b.pop() }
  // what has grown on them since
  for (let i = 0; i < 30; i++) { const a = p.r() * TAU, y = .9 + p.r() * .09, q = skin(a, y); if (Math.cos(a) > .5 && y < .93) continue; A.clump(p, q[0], q[1], q[2], 1.7, .8, 20, 2, L.broad, '#2b5a38', '#86ad4e') }
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + p.r() * .3; if (Math.cos(a) > .62) continue; const len = .2 + p.r() * .42; b.use('wood', '#5d4a38', { moss: .5 }); const pts: P3[] = []; for (let k = 0; k <= 8; k++) pts.push(skin(a + Math.sin(k * 1.3 + i) * .05, .93 - k / 8 * len, .12)); b.tube(pts, t => .26 - t * .17, 6); for (const q of pts) A.clump(p, q[0], q[1], q[2], .8, .8, 7, 1.3, L.broad, '#2f6040', '#7fa84c') }
  b.pop(); p.solid(0, 0, 9.6 * BIG); for (const s of [-1, 1]) for (const z of [9, 12, 14.4]) { const X = (s * 5.6 - s * .16 * (z - 10.6)) * BIG, Z = z * BIG; p.solid(X * Math.cos(Y) + Z * Math.sin(Y), -X * Math.sin(Y) + Z * Math.cos(Y), (z > 14 ? 2.3 : 3) * BIG, G - 4, G - 3 + 4.4 * BIG) }
  for (let i = 0; i < 9; i++) { const a = p.r() * 3 - 1.1, r = (11.4 + p.r() * 5) * BIG; if (Math.abs(a - Y) < .62) continue; A.rock(p, Math.sin(a) * r, Math.cos(a) * r, .8 + p.r() * 1.5, { moss: .6, cols: OLD }) }
  p.finish()
}

// ---------------------------------------------------------------- the city
const R1 = 1.5, L1 = 12, STAND = { t: .36, h: .93 }, R2 = 2, L2 = 13, SR = 1.72, NOTCH = 8
/** The first door asks for a somebody: the outline of whoever stands at the right distance, as the lamp draws them. Traced from the player's own shadow by tools/doorshadow.mjs, without the tail. */
const WHO: [number, number][] = [[0.46,0.5],[0.57,0.7],[0.6,0.84],[0.84,1.01],[0.91,1.1],[0.98,1.25],[1,1.35],[0.99,1.51],[0.93,1.75],[0.89,1.9],[0.93,2.0],[1.01,2.12],[1.03,2.35],[0.98,2.47],[0.89,2.5],[0.68,2.46],[0.6,2.38],[0.53,2.3],[0.37,2.29],[0,2.33],[-0.37,2.29],[-0.53,2.3],[-0.6,2.38],[-0.68,2.46],[-0.89,2.5],[-0.98,2.47],[-1.03,2.35],[-1.01,2.12],[-0.93,2.0],[-0.89,1.9],[-0.93,1.75],[-0.99,1.51],[-1,1.35],[-0.98,1.25],[-0.91,1.1],[-0.84,1.01],[-0.6,0.84],[-0.57,0.7],[-0.46,0.5]]
const lines = () => SIGNS.seed.lines.map(l => l.map(q => [q[0] * SR, q[1] * SR] as [number, number]))
function city(ctx: Ctx) {
  const p = new Place(ctx, 'eldercity', ELDER.x + CITY.x, ELDER.z + CITY.z, 9200, 800, 130), b = p.b, G = CITY.y; p.fine = 2; b.push(0, G, 0)
  clearGround(p.ox, p.oz, 17.6); for (let i = 0; i < 8; i++) clearGround(p.ox, p.oz + 18.9 + i * 1.33, 1)
  // ---- the round wall, tumbled, with the first door in the south
  const high = (a: number) => Math.max(3.1, 2.4 + 2.8 * (n3(a * 1.7, 2, 3) + .55)) /* too high for a jump and paws, everywhere */, broken = (a: number, y: number) => y < high(a) + (Math.abs(a - Math.PI) > 2.75 ? 2 : 0) && !(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .2)
  drum(b, 17.4, -.5, 6.2, { depth: 1, course: .62, len: 1.5, moss: .55, cols: OLD, keep: broken }); for (let i = 0; i < 40; i++) { const a = (i + .5) / 40 * TAU; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .2) continue; if (broken(a, 1.2)) p.wall(Math.sin(a) * 16.9, Math.cos(a) * 16.9, 1.4, .55, a, G - 1, G + high(a)) }
  const gate = (w: number, h: number, dw: number, dh: number) => { const r = dw / 2; b.push(0, 0, -.45); A.blocks(b, w, h, { cols: OLD, course: .6, len: 1.25, depth: .9, moss: .45, both: true, keep: (x, y) => { const ax = Math.abs(x); return !(ax < r + .05 && y < dh - r || Math.hypot(ax, Math.max(0, y - (dh - r))) < r + .05) && y < h - .5 * Math.abs(n3(x * .9, 5, h)) * 3 } }); b.pop() }
  b.push(0, 0, 17); gate(7.4, 4.6, 2.2, 2.75); b.push(0, 0, -.45); horseshoe(b, 2.2, 2.75, { depth: 1.1, th: .5, moss: .4 }); b.pop(); for (const s of [-1, 1]) p.wall(s * 2.45, -.45, 1.3, .55, 0, G - 1, G + 4.4)
  const face1 = (q: Batch, how: 'cut' | 'glass') => { const pts = WHO.map(v => [v[0], v[1] - R1 - .12, 0] as P3); if (pts.length < 3) return; if (how === 'cut') q.use('stone', '#5b5f4e', { moss: .1 }); else q.use('glow', GLASS, { em: 1 }); q.push(); q.scale(1, 1, .14); q.tube(pts, .055, 6); q.pop() }
  const d1 = shadowDoor(p, 9210, R1, [0, .22, L1], q => face1(q, 'cut'), q => face1(q, 'glass'), -1); const c1: Collider = { kind: 'box', x: p.ox, z: p.oz + 17.27, hx: 1.5, hz: .3, yaw: 0, y0: G - 1, y1: G + 3 }; p.add(c1)
  b.push(0, .22, L1); sunLamp(b); b.pop(); b.pop()
  // the way to it: seven round stones in the light, one to seven studs
  annulus(b, 0, 1.2, .03, .3, { n: 5, cols: OLD, moss: .5 })
  for (let i = 0; i < 7; i++) { const z = 17 + 1.9 + i * 1.33 + .0; b.use('stone', OLD[i % 6], { moss: .35 }); b.lathe([[0, -.2], [.56, -.2], [.56, .02], [.5, .05], [0, .05]], 0, 0, z, 26); b.push(0, .05, z + .36, 0, -Math.PI / 2); bronze(b, .9); studs(b, i + 1, .1, .03); b.pop() }
  // ---- the court: rings of paving, roots through it
  annulus(b, 9.6, 12.8, .05, .3, { n: 34, cols: OLD, moss: .6, keep: a => n3(a * 3, 1, 1) > -.35 }); annulus(b, 12.9, 16, .03, .3, { n: 46, cols: OLD, moss: .7, keep: a => n3(a * 3, 4, 1) > -.2 }); annulus(b, 5.4, 9.5, .06, .3, { n: 26, cols: OLD, moss: .5 }); annulus(b, 0, 5.3, .055, .3, { n: 13, cols: OLD, moss: .45 })
  p.disc(0, 0, 16, G + .05)
  // ---- the round house in the north, and the second door
  const HZ = -10.2; b.push(0, 0, HZ); drum(b, 5.4, -.3, 6.4, { depth: .9, course: .6, len: 1.3, moss: .5, cols: OLD, keep: (a, y) => !(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .36) && y < 4.4 + 2.4 * (n3(a * 1.4, 7, 2) + .4) }); for (let i = 0; i < 18; i++) { const a = (i + .5) / 18 * TAU; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .4) continue; p.wall(Math.sin(a) * 4.95, Math.cos(a) * 4.95, .98, .5, a, G - 1, G + 5.5) }
  annulus(b, 0, 4.5, .07, .3, { n: 9, cols: PALE, moss: .3 }); b.pop()
  const DZ = -5; b.push(0, 0, DZ); gate(8.6, 5.7, 3, 3.6); b.push(0, 0, -.45); horseshoe(b, 3, 3.6, { depth: 1.1, th: .55, sign: 'seed', moss: .35 }); b.pop(); for (const s of [-1, 1]) p.wall(s * 2.9, -.45, 1.4, .55, 0, G - 1, G + 5.4)
  const d2 = shadowDoor(p, 9220, R2, [0, 1, L2], q => carve(q, 'seed', SR, 'cut', { w: .05, col: '#5b5f4e' }), q => carve(q, 'seed', SR, 'glass', { em: 1, w: .05 }), 1); const c2: Collider = { kind: 'box', x: p.ox, z: p.oz + DZ + .27, hx: 2, hz: .3, yaw: 0, y0: G - 1, y1: G + 4 }; p.add(c2)
  // the lamp's rail, bent round the court
  const ST = [-3.6, -1.8, 0, 1.8, 3.6], railZ = L2; b.use('stone', OLD[2], { moss: .3 }); b.box(8.6, .3, 1, 0, .1, railZ, 0, 0, 0, .08, .015); bronze(b, .2); for (const s of [-1, 1]) b.box(8.3, .06, .07, 0, .28, railZ + s * .26, 0, 0, 0, .01); bronze(b, .9); for (const x of ST) b.ball(.06, x, .27, railZ + .42, 1, 1)
  p.deck(0, railZ, 4.3, .5, G + .25); b.pop()
  const lb = new Batch(9230); lb.push(0, 0, 0); sunLamp(lb); lb.pop(); bronze(lb, .2); lb.box(.8, .12, .74, 0, -.62, 0, 0, 0, 0, .03); lb.cyl(.13, .1, .3, 0, -.6, 0, 12); bronze(lb, .95); for (const s of [-1, 1]) { lb.tube([[s * .4, -.56, 0], [s * .62, -.3, 0], [s * .62, .1, 0]], .035, 6); lb.ball(.07, s * .62, .14, 0, 1, 2) } const lamp = lb.mesh(uber); p.attach(lamp)
  // ---- three turning stones with a bronze branch on each. From one side, and from the lamp, they make the sign of Seed
  const SEED = lines(), t0 = [.38, .58, .78], own = [[SEED[0]], [SEED[1]], [SEED[2], SEED[3], SEED[4]]], cy = R2 + .12, lampY = 1, face2 = .5
  const tz = t0.map(t => L2 - t * (L2 - face2)), pts3 = own.map((ls, k) => ls.map((l, j) => l.map((q, i) => { const s = i / (l.length - 1), t = t0[k] + (k < 2 ? (k ? -.085 : .07) * Math.sin(s * TAU) : j ? .06 * s * (j > 1 ? -1 : 1) : 0); return [q[0] * t, lampY + (cy + q[1] - lampY) * t, L2 - t * (L2 - face2) - tz[k]] as P3 })))
  const tables = pts3.map((ls, k) => { const g = new THREE.Group(), q = new Batch(9240 + k); g.position.set(0, G, DZ + tz[k]); q.use('stone', '#cbbd99', { moss: .12 }); q.lathe([[0, -.1], [.92, -.1], [.92, .1], [.86, .14], [0, .14]], 0, 0, 0, 36); bronze(q, .95); q.push(0, .13, 0); q.lathe([[.76, 0], [.84, 0], [.84, .03], [.76, .03]], 0, 0, 0, 36); q.pop(); for (let i = 0; i < NOTCH; i++) q.ball(.035, Math.sin(i / NOTCH * TAU) * .7, .15, Math.cos(i / NOTCH * TAU) * .7, 1, 1)
    const c = new Batch(9250 + k); bronze(c, .12); const w = .05 * SR; const lo = ls[0][k < 2 ? (ls[0][0][1] < ls[0][ls[0].length - 1][1] ? 0 : ls[0].length - 1) : 0]; c.tube([[0, .1, 0], [0, lo[1] * .5, 0], lo], x => w * t0[k] * (1.5 - x * .5), 8); for (const l of ls) c.tube(l, w * t0[k], 8); bronze(c, .8); for (const [i, l] of ls.entries()) if (i || k < 2) { const e = l[l.length - 1]; c.ball(w * t0[k] * 1.25, e[0], e[1], e[2], 1, 2) }
    const base = q.mesh(uber), arm = c.mesh(uber); g.add(base, arm); p.attach(g); p.solid(0, DZ + tz[k], .32, G - 1, G + 2.4); p.disc(0, DZ + tz[k], .92, G + .14); return { g, arm } })
  d2.casters.push(...tables.map(t => t.arm)); b.pop()
  // ---- what stands and lies about: towers, arches, roots
  b.push(0, G, 0); for (const [x, z, r, h, s] of [[-13.5, -8, 2.6, 13, 1], [12.6, -11, 3, 9.5, 2], [21, 9, 2.4, 7.5, 3], [-21, 14, 2.8, 10.5, 4]] as const) { const gy = p.h(x, z) - G; b.push(x, gy, z, s); drum(b, r, -.8, h, { depth: .7, course: .58, len: 1.05, moss: .55, cols: OLD, keep: (a, y) => y < h * (.55 + .5 * (n3(a * .9, s, 1) + .4)) && !(Math.abs(Math.atan2(Math.sin(a - 1.4), Math.cos(a - 1.4))) < .24 && y > 3.4 && y < 5.2) && !(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .3 && y < 2.4) }); b.pop(); p.solid(x, z, r - .1, G - 3, G + h * .5) }
  for (const [x, z, a, w, h] of [[8.6, 14.2, .5, 2.4, 3.6], [-9.8, 6.5, 1.9, 2.6, 4]] as const) { b.push(x, 0, z, a); horseshoe(b, w, h, { depth: .8, th: .55, moss: .6 }); b.pop(); for (const s of [-1, 1]) p.solid(x + Math.cos(a) * s * (w / 2 + .28), z - Math.sin(a) * s * (w / 2 + .28), .42, G - 1, G + h) }
  for (let i = 0; i < 22; i++) { const a = p.r() * TAU, r = 11.5 + p.r() * 11, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 3 && z > 0 || r > 15.4 && r < 18) continue; const s = .5 + p.r() * .5; b.use('stone', OLD[i % 6], { moss: .6 }); b.box(s * 1.5, s, s, x, p.h(x, z) - G + s * .3, z, p.r() * 6, (p.r() - .5) * .5, (p.r() - .5) * .5, .06, .03); p.solo(x, z, s * .62, G - 2, G + s) }
  for (const [x0, z0, x1, z1, k] of [[-19, -4, -7.6, -1.5, .5], [-18, 1.5, -9, 4.6, .38], [16, -20, 6.8, -11, .5], [19, 2, 10, -1, .42]] as const) { const pts: P3[] = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([x0 + (x1 - x0) * t + Math.sin(t * 7 + x0) * .9, (t < .35 ? 5.2 * Math.sin(Math.min(1, t / .35) * Math.PI * .5) * 0 + 4.6 * (1 - Math.abs(t - .17) / .19 > 0 ? 1 - ((t - .17) / .19) ** 2 : 0) : 0) + k * .2 * (1 - t), z0 + (z1 - z0) * t + Math.cos(t * 6 + z0) * .7]) } b.use('wood', '#6b4d3a', { moss: .6 }); b.tube(pts, t => k * (1.15 - t * .85), 10) }
  b.pop(); for (let i = 0; i < 5; i++) A.skirt(p, 0, 0, 15.6 + i * 1.1, 16, { fern: .7, size: .6, keep: (x, z) => !(Math.abs(x) < 3.4 && z > 4) })
  // ---- the seed room: a round stone in a ring of light
  b.push(0, G, HZ); b.use('stone', '#ddd0b0', { moss: .2 }); b.lathe([[0, 0], [1.3, 0], [1.34, .1], [1.1, .2], [.72, .62], [.7, .8], [.9, .92], [.94, 1], [0, 1.02]], 0, 0, -1, 36); p.solo(0, -1, 1, G - 1, G + 1); b.pop()
  const seed = living(part(p, 9260, q => { q.b.push(0, G + 1.05, HZ - 1, 0, -Math.PI / 2 + .35); carve(q.b, 'seed', .74, 'glass', { em: 1, w: .06 }); q.b.pop() })), unlit = part(p, 9261, q => { q.b.push(0, G + 1.05, HZ - 1, 0, -Math.PI / 2 + .35); carve(q.b, 'seed', .74, 'bronze', { w: .06 }); q.b.pop() })
  const halo = glows(3), W = rgb('#ffcf86'), C = rgb('#54d6d8'); p.attach(halo.mesh); halo.mesh.visible = true

  // ---- the first door
  let still = 0, busy = false; const open1 = () => found.has('el-d1'), open2 = () => found.has('el-d2')
  const rot = (k: number) => T['el-t' + k] ?? [3, 6, 2][k], st = () => T['el-lamp'] ?? 3, ang = tables.map((_, k) => rot(k) * TAU / NOTCH); let lx = ST[st()]
  const settle = () => { tables.forEach((t, k) => { t.g.rotation.y = ang[k] }); lamp.position.set(lx, G + 1, DZ + L2); d2.lamp.set(lx, 1, L2); d2.dirty() }; settle()
  if (open1()) d1.open(true); if (open2()) d2.open(true); c1.y1 = open1() ? -99 : G + 3; c2.y1 = open2() ? -99 : G + 4
  const unlock = (d: ShadowDoor, c: Collider, key: string, z: number, done: () => void) => { busy = true; found.add(key); d.lit(1); ctx.audio.play('solved'); later(.9, () => { ctx.audio.play('set', { at: p.world(0, G + 1, z), pitch: .4 }); d.open(); later(1.6, () => { c.y1 = -99; ctx.audio.play('set', { at: p.world(2, G + 1, z), pitch: .32 }); busy = false; done() }) }) }
  /** How well the shadow lies in the carving: its worst line, 0 to 1. */
  const dense = (l: P3[]) => { const o: P3[] = []; for (let i = 1; i < l.length; i++) for (let k = 0, n = l.length > 3 ? 1 : 10; k < n; k++) o.push(l[i - 1].map((v, c) => v + (l[i][c] - v) * k / n) as unknown as P3); return [...o, l[l.length - 1]] }
  const want = own.map(ls => ls.map(l => dense(l.map(q => [q[0], q[1], 0] as P3)))), have = pts3.map(ls => ls.map(dense)), TOL = .085
  const match = () => { let worst = 1; have.forEach((ls, k) => { const a = rot(k) * TAU / NOTCH, s = Math.sin(a), c = Math.cos(a); ls.forEach((l, j) => { const f = l.map(q => { const [u, v] = d2.fall(q[0] * c + q[2] * s, q[1], tz[k] - q[0] * s + q[2] * c); return [u, v - cy] }), near = (a: readonly (readonly number[])[], b: readonly (readonly number[])[]) => a.filter(q => b.some(w => Math.hypot(q[0] - w[0], q[1] - w[1]) < TOL)).length / a.length; worst = Math.min(worst, near(f, want[k][j]), near(want[k][j], f)) }) }); return worst }
  const check2 = () => { if (!open2() && match() > .97) unlock(d2, c2, 'el-d2', DZ, () => gaze(ctx, p.world(3.4, G + 2.6, DZ + 6), p.world(0, G + 1.4, HZ), 3.4, 46)) }
  const uses = tables.map((_, k) => p.use(0, G + 1, DZ + tz[k], 1.75, () => busy || open2() ? null : 'Turn the bronze branch', () => { busy = true; const a = ang[k], n = (rot(k) + 1) % NOTCH; T['el-t' + k] = n; ctx.audio.play('set', { at: p.world(0, G, DZ + tz[k]), pitch: .8 + k * .1 }); over(.55, t => { ang[k] = a + ease(t) * TAU / NOTCH; settle() }, () => { busy = false; check2() }) }))
  /** pushed away from whoever stands beside it, and back from the end of the rail */
  const ways = () => { const side = ctx.player.position.x - p.ox < lx ? 1 : -1, n = st() + side; return n < 0 || n >= ST.length ? { n: st() - side, back: true } : { n, back: false } }
  const past = () => tz.filter(z => Math.abs(d2.fall(0, 1, z)[0]) > R2 * .9).length
  const push = p.use(0, G + 1, DZ + L2, 3.3, () => busy || open2() ? null : ways().back ? 'Pull the lamp back along its rail' : 'Push the lamp along its rail', () => { const { n } = ways(); busy = true; const a = lx; T['el-lamp'] = n; ctx.audio.play('set', { at: p.world(lx, G + 1, DZ + L2), pitch: .6 }); over(.9, t => { lx = a + (ST[n] - a) * ease(t); settle() }, () => { busy = false; const o = past(); if (o) ctx.ui.toast(`From here the lamp throws ${o === 3 ? 'the shadows' : o === 2 ? 'two of the shadows' : 'one of the shadows'} past the door. They fall where the lamp sends them.`, { kind: 'info' }); check2() }) })
  const take = p.use(0, G + 1.2, HZ - 1, 1.9, () => open2() && !found.has('sign-seed') ? 'Lay a paw on the stone' : null, () => { reward(ctx, 'sign-seed', 'ks-seed', p.world(0, G + 1.6, HZ - 1), 'It is warm, and it beats, slowly, like something asleep. The sign of Seed.', true); seed.show(true); unlit.show(false) })
  seed.show(found.has('sign-seed')); unlit.show(!found.has('sign-seed'))
  let sig = -1; p.movers.push((c, dt) => { const now = rot(0) + rot(1) * 10 + rot(2) * 100 + st() * 1000; if (now !== sig && !busy) { sig = now; tables.forEach((_, k) => { ang[k] = rot(k) * TAU / NOTCH }); lx = ST[st()]; settle() } d1.tick(c, dt); d2.tick(c, dt); push.position.copy(p.world(lx, G + 1, DZ + L2))
    if (!open1() && !busy) { const P = c.player.position, x = P.x - p.ox, z = P.z - p.oz - 17, t = (L1 - z) / (L1 - .5); still = Math.abs(t - STAND.t) < .035 && Math.abs(x) / t < .36 && Math.hypot(c.player.velocity.x, c.player.velocity.z) < .4 && P.y < G + .4 ? still + dt : 0; if (still > .55) { still = 0; const at = p.world(x > 0 ? x - 2.6 : x + 2.6, G + 2.5, 17 + z + 3.4); gaze(ctx, at, p.world(0, G + 1.3, 17), 4.2, 50, { turn: true }); ctx.ui.toast('Your shadow fills the outline from the ears to the feet. The door was waiting for exactly that.', { kind: 'good' }); unlock(d1, c1, 'el-d1', 17, () => {}) } }
    const nt = c.clock.night; halo.set(0, 0, G + .3, 17 + L1, 1.5, W, open1() ? 0 : .28 + nt * .25); halo.set(1, lx, G + 1.05, DZ + L2, 1.7, W, open2() ? .12 : .3 + nt * .25); halo.set(2, 0, G + 1.3, HZ - 1, 1.9, C, found.has('sign-seed') ? .2 + nt * .25 : 0); halo.flush() })
  // ---- hints
  const w1 = p.world(0, G + .1, 17 + L1 - STAND.t * (L1 - .5)), go1: Part = { at: () => w1, when: () => !open1(), say: 'Somebody is drawn on the door, and the lamp draws you on it as well. Walk along the seven stones until the two are the same size, and stand still.' }
  puzzle({ id: 'shadow1', lead: 'p-shadow1', x: p.ox, z: p.oz + 25, r: 9, from: () => p.world(3.4, G + 3, 31), to: () => p.world(0, G + 1.6, 17.4), done: open1, over: open1, key: () => +open1(), parts: [go1] }, 'The door that wants somebody', () => [{ text: 'Fill the outline with a shadow', done: open1(), at: { x: p.ox, z: p.oz + 26 } }])
  const bad = (k: number) => { const keep = T['el-t' + k]; void keep; return rot(k) !== 0 }
  puzzle({ id: 'shadow2', lead: 'p-shadow2', x: p.ox, z: p.oz + 2, r: 10, from: () => p.world(3.6, G + 4.2, 12.6), to: () => p.world(0, G + 1.9, DZ), done: open2, over: open2, key: () => rot(0) + rot(1) * 10 + rot(2) * 100 + st() * 1000, parts: [
    use(push, () => !open2() && st() !== 2, 'Each branch stands on the middle line, but its shadow does not. Push the lamp along the rail until the three stems fall into one.'),
    ...tables.map((_, k) => use(uses[k], () => !open2() && bad(k), ['The nearest branch to the lamp: turn it until its shadow is the left side of the seed.', 'The middle branch: turn it until its shadow is the right side of the seed.', 'The branch before the door: turn it until it gives the seed a stem and two leaves.'][k])),
    use(take, () => open2(), 'The door is open. Lay a paw on the stone inside.')] }, 'The door that wants a seed', () => [{ text: 'Bring the three stems into one line', done: open2() || st() === 2 }, { text: 'Turn the branches until their shadow fills the sign', done: open2(), at: { x: p.ox, z: p.oz + 2 } }, { text: 'Look inside', done: found.has('sign-seed'), at: { x: p.ox, z: p.oz + HZ } }])
  dev({ group: 'Valley', label: 'The shadow doors', find: 'elderwood city seed puzzle lamp', state: () => `first ${open1() ? 'open' : 'shut'}, second ${open2() ? 'open' : `shut, shadow ${Math.round(match() * 100)}%`}`, actions: { 'To the first': c => c.player.teleport(p.ox, p.oz + 30.5, Math.PI), 'To the second': c => c.player.teleport(p.ox + 3, p.oz + 11, Math.PI), 'Open the first': () => { if (!open1()) unlock(d1, c1, 'el-d1', 17, () => {}) }, 'Solve the second': () => { for (let k = 0; k < 3; k++) { T['el-t' + k] = 0; ang[k] = 0 } T['el-lamp'] = 2; lx = 0; settle(); check2() }, Shut: () => { forget('el-'); found.delete('sign-seed'); d1.shut(); d2.shut(); c1.y1 = G + 3; c2.y1 = G + 4; tables.forEach((_, k) => { ang[k] = rot(k) * TAU / NOTCH }); lx = ST[st()]; settle(); seed.show(false); unlit.show(true) } } })
  ;(globalThis as { __shadow?: unknown }).__shadow = { look: () => { tables.forEach((_, k) => { ang[k] = rot(k) * TAU / NOTCH }); lx = ST[st()]; settle() }, match, d1, d2, rot, tables: ang.length, w: p.world.bind(p), uses, push, take, open1, open2, stand: { x: p.ox, z: w1.z, W: R1 * 1.35, cy: R1 + .12 } }; void mix3; p.finish()
}
