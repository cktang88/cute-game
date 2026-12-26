/**
 * "A row of lamps, by size", a thread of the Saltings (docs/refs/almanac.md, `floats`), and the Sea Cave it leads to.
 * After dark lantern crabs stand by the edge of the flats, dimmest light first. Give them one more and they find its place; then the row walks home, into the cave.
 * There is a black pool. In the dark the jellies come up, and on a ledge lie five of the six green floats that went off with the last of the ebb.
 * `found`: cf-seen, cf-put, cf-cave, cf-dark, cf-gift, cf-floats, cf-home. The crabs are the critters': src/critters/creatures/crabs.ts.
 */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { leads, type Step } from '../../core/leads.ts'
import { crabLamps, createCrabs, type CrabOptions } from '../../critters/creatures/crabs.ts'
import { wideReady } from '../../world/wide/ground.ts'
import { site as spotOf } from '../../world/wide/plan.ts'
import { clearGround } from '../../world/flora/api.ts'
import { removeShrubs } from '../../world/flora/scatter.ts'
import * as A from '../arch.ts'
import { glows } from '../fx.ts'
import { Batch, type Lamp, type P3, Place, n3, rgb, sag } from '../kit.ts'
import { uber } from '../material.ts'
import { forget, gaze, later } from '../mend.ts'
import { type Part, site, use } from '../site.ts'
import { tone } from '../sound.ts'
import { found, reward } from '../state.ts'
import { pool } from './stone.ts'

const TAU = Math.PI * 2, is = (k: string) => found.has('cf-' + k), cl = THREE.MathUtils.clamp
const SIZE = [.12, .145, .17, .195, .22, .25], GREEN = ['#2fa566', '#259a5c', '#38b072', '#2ca064', '#209355', '#33aa6a']
/** One glass float in its net, the middle at the origin. */
const float = (q: Batch, i: number, x: number, y: number, z: number, em = .12) => { const r = SIZE[i]; q.push(x, y, z, i * 1.3); q.use('glow', GREEN[i], { em, rough: .1, v: 0 }); q.ball(r, 0, 0, 0, 1, 3); q.use('cloth', '#8a7650')
  for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; q.tube(Array.from({ length: 25 }, (_, j) => { const t = j / 24 * TAU; return [Math.cos(a) * Math.sin(t) * r * 1.03, Math.cos(t) * r * 1.03, Math.sin(a) * Math.sin(t) * r * 1.03] as P3 }), .009, 5, false) } q.tube(Array.from({ length: 21 }, (_, j) => [Math.cos(j / 20 * TAU) * r * 1.03, 0, Math.sin(j / 20 * TAU) * r * 1.03] as P3), .009, 5, false); q.tube([[0, r, 0], [.01, r + .05, 0], [0, r + .1, 0]], .012, 5, false); q.pop() }

export function crabCave(ctx: Ctx) {
  if (!wideReady()) return
  const q0 = spotOf('salt-cave'), CX = q0.x + 1.5, CZ = q0.z + .2, p = new Place(ctx, 'seacave', CX, CZ, 8900, 420, 90), b = p.b, G = 1.55, R = 7.8, H = 6.3, M = 1.0, MW = .43, MH = 3.7
  const at = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r], turn = (a: number, c: number) => Math.atan2(Math.sin(a - c), Math.cos(a - c)), inside = (x: number, z: number) => Math.hypot(x - CX, z - CZ) < R - .4
  // ---- the vault: chalk, worn round by the sea when there was one, with beds of flint in it. An inner and an outer skin, and a lip at the mouth
  const skin = (a: number, t: number, out: boolean): P3 => {
    const d = Math.abs(turn(a, M)), HH = H + (out ? 2.6 : 0), arch = d < MW ? -1.5 + (MH + 1.5 + (out ? .35 : 0) + .55 * n3(a * 6, 1, 2) + .25 * n3(a * 15, 3, 1)) * Math.pow(1 - (d / MW) ** 2, .2) : -1.5, e0 = Math.asin(cl((arch + 1.5) / (HH + 1.5), 0, .98)), e = e0 + (Math.PI / 2 - e0) * t
    const c = Math.pow(Math.max(0, Math.cos(e)), .5), y = Math.sin(e) * (HH + 1.5) - 1.5, x = Math.sin(a), z = Math.cos(a), sill = y * 1.15 + .5 * n3(x * 2, y * .2, z * 2), bed = (out ? .3 : .16) * (Math.abs((sill % 1 + 1) % 1 - .5) * 2 - .5), n = (out ? 1.25 : .5) * n3(x * 2.1 + 3, y * .3, z * 2.1) + (out ? .5 : .24) * n3(x * 5.5, y * .7 + 7, z * 5.5) + bed, lean = out ? 1.1 * Math.pow(cl(1 - (y + .5) / 5, 0, 1), 2) : 0, r = ((out ? R + 2.1 : R) + lean + n * Math.min(1, c * 1.6)) * c
    return [x * r, G + y + (1 - c) * .35 * n3(x * r * .5, 4, z * r * .5), z * r] }
  const NU = 96, NV = 20; for (const out of [false, true]) { b.use('stone', out ? '#c8c0b0' : '#b4b3b0', { moss: out ? .06 : .02, v: 0 }); const k = b.pos.length / 3
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const a = i / NU * TAU, t = Math.pow(j / NV, .85), P = skin(a, t, out), u = skin(a + .02, t, out), v = j < NV ? skin(a, t + .02, out) : skin(a, t - .02, out), s = (j < NV ? 1 : -1) * (out ? 1 : -1), X = [u[0] - P[0], u[1] - P[1], u[2] - P[2]], Y = [v[0] - P[0], v[1] - P[1], v[2] - P[2]]; let n = [(X[1] * Y[2] - X[2] * Y[1]) * s, (X[2] * Y[0] - X[0] * Y[2]) * s, (X[0] * Y[1] - X[1] * Y[0]) * s]; if (j > NV - 2) n = [0, out ? 1 : -1, 0]
      const day = Math.max(0, Math.cos(a - M)), y = P[1] - G; b.vert(P[0], P[1], P[2], n[0], n[1], n[2], a * R * .9, y + (out ? 9 : 0), out ? 1 - .25 * cl(1 - y / 1.2, 0, 1) : (.34 + .3 * day) * (1 - .35 * cl(y / H, 0, 1)) * (y < .5 ? .75 : 1)) }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const w = k + j * (NU + 1) + i, x = w + 1, y = w + NU + 1, z = y + 1; out ? b.idx.push(w, x, y, x, z, y) : b.idx.push(w, y, x, x, y, z) } }
  { b.use('stone', '#bdb6a8', { v: 0, moss: .05 }); const n = 30; for (let i = 0; i < n; i++) { const a0 = M - MW + i / n * 2 * MW, a1 = a0 + 2 * MW / n; b.quad(skin(a0, 0, true), skin(a1, 0, true), skin(a1, 0, false), skin(a0, 0, false)) } }
  // it holds: rock all round but at the mouth. Up on the roof one stands as on any rock
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; if (Math.abs(turn(a, M)) < MW + .11) continue; const q = at(a, R + 1.05); p.solid(q[0], q[1], 1.15, -99, G + 5.4) } for (const s of [-1, 1]) { const q = at(M + s * (MW + .1), R + .9); p.solid(q[0], q[1], .62, -99, G + 3) }
  let aloft = false /* the roof is there for whoever comes from above; set down in the cave, by a loaded save or the map, one stands on its floor */; p.disc(0, 0, R + 1.7, (dx, dz) => { if (!aloft) return -Infinity; const r = Math.hypot(dx, dz) / (R + 2.3); return G + (H + 2.6) * Math.pow(Math.max(0, 1 - Math.pow(r, 3.4)), .5) - .1 })
  clearGround(CX, CZ, R + 1.2); removeShrubs(CX, CZ, R + 2.5); { const q = at(M, R + 3); clearGround(CX + q[0], CZ + q[1], 3); removeShrubs(CX + q[0], CZ + q[1], 4) }
  for (let i = 0; i < 26; i++) { const a = M + MW + .25 + p.r() * (TAU - 2 * MW - .5), q = at(a, R - .5 - p.r() * .7); A.rock(p, q[0], q[1], .18 + p.r() * .38, { cols: ['#cdc3ad', '#a79d8c', '#4c4a4a'], moss: .08, solid: p.r() > .5 }) }
  for (const s of [-1, 1]) { const q = at(M + Math.PI + s * .8, R - .7); A.rock(p, q[0], q[1], .62, { cols: ['#c4b9a4', '#a79d8c'], moss: .1 }) }
  // what has come down from it: big pieces on both sides of the way in
  for (const [da, r, s, h] of [[-.7, 2.3, 1.9, 2.3], [.71, 2.2, 1.7, 2.7], [-1.25, 2.6, 1.3, 1], [1.3, 2.5, 1.9, 1.3], [2, 2.6, 1.6, 1.1], [-1.9, 2.6, 1.8, 1.2]] as const) { const q = at(M + da, R + r), y = p.h(q[0], q[1]); b.use('stone', ['#c4bcab', '#bab2a1'][da > 0 ? 1 : 0], { moss: .06 }); b.blob(s, h, s * .85, q[0], y + h * .35, q[1], { d: 12, amp: .18, f: 1.3, cuts: 12, ry: da * 3 }); p.solid(q[0], q[1], s * .8, -99, y + h * 1.1) }
  for (const [s, k] of [[-1, .8], [1, .62], [-1.45, .5], [1.5, .42]]) { const q = at(M + s * (MW + .22), R + 2.6); A.rock(p, q[0], q[1], k, { cols: ['#d9cfba', '#c6bba6'], moss: .1 }) }
  // stones let down from the roof by a long patience
  for (let i = 0; i < 15; i++) { const a = p.r() * TAU, r = 1.6 + p.r() * 4.4, q = at(a, r), y = G + H * Math.pow(Math.max(0, 1 - Math.pow(r / R, 3.6)), .5) - .25, l = .35 + p.r() * .9; b.use('stone', '#b3a894', { moss: .04 }); b.cyl(.03, .1 + p.r() * .08, l, q[0], y - l + .25, q[1], 7) }
  // ---- the pool, black
  const PO = at(M + Math.PI + .1, 3.1), PR = 2.35, WY = G + .3; pool(p, PO[0], WY, PO[1], PR, '#0a1c26', 0); for (let i = 0; i < 23; i++) { const a = i / 23 * TAU, r = PR + .12 + (p.r() - .5) * .25; A.rock(p, PO[0] + Math.sin(a) * r, PO[1] + Math.cos(a) * r, .3 + p.r() * .2, { cols: ['#c2b7a2', '#aca18e', '#8f8778'], moss: .12, y: Math.min(G - .02, p.h(PO[0] + Math.sin(a) * r, PO[1] + Math.cos(a) * r)), solid: false }) } p.solo(PO[0], PO[1], PR + .1, -99, G + .7)
  // ---- jellies: a bell, a frill, long threads. They come up when it is dark, and some do not notice where the water stops
  const jb = new Batch(8901); jb.use('glow', '#ffffff', { em: .75, rough: .15, v: 0 }); jb.lathe([[0, .3], [.12, .28], [.23, .2], [.3, .06], [.31, -.03], [.27, -.05], [.2, .06], [.1, .13], [0, .15]], 0, 0, 0, 22); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; jb.tube(Array.from({ length: 8 }, (_, j) => [Math.sin(a) * (.22 + .03 * Math.sin(j * 1.7 + i)), -.02 - j * .1, Math.cos(a) * (.22 + .03 * Math.cos(j * 1.4 + i * 2))] as P3), t => .012 * (1 - t * .8), 5) }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; jb.tube(Array.from({ length: 6 }, (_, j) => [Math.sin(a + j * .5) * .07, .08 - j * .09, Math.cos(a + j * .5) * .07] as P3), t => .035 * (1 - t * .7), 6) }
  const N = 13, jelly = new THREE.InstancedMesh(jb.mesh(uber).geometry, uber, N), HUE = ['#8f7bf0', '#ff9ad0', '#74e0b8', '#9ab4ff', '#a98cff', '#6fe3cf', '#c79bff', '#7fd0ff', '#8ff0c8', '#b8a0ff', '#6fd8e8', '#d3a4f5', '#86e8d8'].map(h => new THREE.Color(h)); jelly.castShadow = false; jelly.frustumCulled = false; HUE.forEach((c, i) => jelly.setColorAt(i, c)); p.group.add(jelly) /* not among what is thinned out by distance: the threads would go first */
  const drift = Array.from({ length: N }, (_, i) => ({ a: i * 2.4, r: i < 7 ? .5 + (i % 3) * .6 : 1 + (i % 4) * .36, y: i < 7 ? .02 + (i % 2) * .06 : .9 + (i - 7) * .55, s: 1.15 + (i * .618 % 1) * .8 })), jl = [0, 1, 2].map(i => p.lamp(PO[0], G + 1.5, PO[1], ['#9a86ff', '#5fe0c8', '#7fc4ff'][i], 1.2, .75, true) as Lamp); jl.forEach(l => { l.moves = true; l.on = 0 })
  // ---- sea glass in the walls: dull until there is something for it to be bright with
  const chips: [P3, number[]][] = []; for (let i = 0; i < 46; i++) { const a = M + MW + .3 + (i * .618 % 1) * (TAU - 2 * MW - .6), t = .08 + (i * .382 % 1) * .62, P = skin(a, t, false), c = ['#7fe0c4', '#8fd0f0', '#b9a4ff', '#a8efb8', '#f0f4e8'][i % 5], k = 1 - .012; b.use('plain', c, { rough: .12, v: .08 }); b.push(P[0] * k, P[1], P[2] * k, a, 0, i); b.blob(.1 + .05 * (i % 3), .07 + .03 * (i % 2), .06, 0, 0, 0, { d: 2, amp: .1, cuts: 2 }); b.pop(); chips.push([[P[0] * .97, P[1], P[2] * .97], rgb(c) as unknown as number[]]) }
  const halo = glows(chips.length + 6); p.attach(halo.mesh)
  // ---- the ledge, and what is kept on it in the warm
  const LA = M + 1.75, lq = at(LA, R - 1.05), LY = G + 1.0; b.push(lq[0], 0, lq[1], LA + Math.PI); b.use('stone', '#c4b9a4', { moss: .05 }); b.blob(1.5, .62, .75, 0, LY - .55, -.25, { d: 9, amp: .12, cuts: 9 }); for (const [x, h] of [[-.95, .5], [1, .56]]) b.blob(.55, h, .5, x, LY - .62, .05, { d: 7, amp: .14, cuts: 7, ry: x }); b.box(2.5, .16, .8, 0, LY - .08, 0, 0, 0, 0, .06, .03); p.wall(0, -.1, 1.25, .5, 0, -99, LY); b.pop()
  const fb = new Batch(8902); for (let i = 0; i < 5; i++) float(fb, i, -.92 + i * .45, SIZE[i], .05 * (i % 2)); const floats = fb.mesh(uber); floats.position.set(lq[0], LY, lq[1]); floats.rotation.y = LA + Math.PI; p.attach(floats)
  // ---- a jar with a candle, on a piece of driftwood by the way
  const JX = 332.4 - CX, JZ = 598.6 - CZ, jy = p.h(JX, JZ); b.push(JX, jy, JZ, .5); b.use('wood', '#a59a86', { moss: .04 }); b.tube([[-1.1, .1, .1], [-.4, .22, 0], [.4, .24, .05], [1.2, .12, -.1]], t => .17 - .07 * t, 9); b.beam([.2, .2, 0], [.55, .62, .25], .07, .07); b.pop(); p.solo(JX, JZ, .3, jy - 1, jy + .4)
  const jq = new Batch(8903); jq.use('plain', '#cfe6dc', { rough: .1 }); jq.lathe([[0, 0], [.085, 0], [.09, .03], [.09, .15], [.065, .19], [.07, .21]], 0, 0, 0, 16); jq.use('glow', '#ffc46a', { em: 1.1 }); jq.ball(.045, 0, .09, 0, 1.4, 2); jq.use('metal', '#8d8a80'); jq.tube([[-.075, .2, 0], [-.05, .3, 0], [.05, .3, 0], [.075, .2, 0]], .006, 5); const jar = jq.mesh(uber); jar.position.set(JX, jy + .39, JZ); jar.scale.setScalar(1.25); p.attach(jar); const jlamp = p.lamp(JX, jy + .55, JZ, '#ffb45c', .8, 1, true)
  // ---- the crabs, and the way their row walks: its bright end last
  crabLamps(10); const LEN = 5.4, WAY: [number, number][] = [[343.6, 599.4], [337.2, 600.6], [331.6, 601.6], [326.8, 601], [322, 601.5], [CX - 4.6, CZ + 3.5]], seg = WAY.slice(1).map((q, i) => Math.hypot(q[0] - WAY[i][0], q[1] - WAY[i][1])), LONG = seg.reduce((s, v) => s + v, 0), along = (s: number): [number, number] => { let i = 0; while (i < seg.length - 1 && s > seg[i]) s -= seg[i++]; const k = cl(s / seg[i], 0, 1); return [WAY[i][0] + (WAY[i + 1][0] - WAY[i][0]) * k, WAY[i][1] + (WAY[i + 1][1] - WAY[i][1]) * k] }
  let head = is('cave') ? LONG : seg[0], dim = 1, quiet = 0, jk = is('dark') ? 1 : 0, lined = false, had = false, put = 0, told = false
  const row = { x0: 0, z0: 0, x1: 0, z1: 0 }, lay = () => { const q = along(head), t = along(Math.max(0, head - LEN)); row.x0 = q[0]; row.z0 = q[1]; row.x1 = t[0]; row.z1 = t[1] }; lay()
  const o: CrabOptions = is('cave') ? { x: CX - .5, z: CZ + 3, r: 4, count: 8, row, dim: () => dim } : { x: 338, z: 601, r: 7, count: 8, row, dim: () => dim }, c = createCrabs(ctx, o); p.group.add(c.group); c.group.position.set(-p.ox, 0, -p.oz)
  const start: [number, 'candle' | 'jar' | 'glass'][] = [[1, 'candle'], [2, 'candle'], [4, 'jar'], [5, 'glass'], [6, 'glass']]; if (is('put')) start.splice(2, 0, [3, 'jar']); start.forEach(([k, kind], i) => { const t = i / (start.length - 1); c.light(row.x0 + (row.x1 - row.x0) * t, row.z0 + (row.z1 - row.z0) * t, k, kind) })
  ctx.events.on('crabs-lined', e => { if ((e as { crabs: unknown }).crabs === c) lined = true })
  const night = () => c.crabs.some(k => k.out > .6), say = (m: string, good = false) => ctx.ui.toast(m, { kind: good ? 'good' : 'info' }), here = () => ctx.space.id === 'world' && inside(ctx.player.position.x, ctx.player.position.z) && ctx.player.position.y < G + 4
  const jarUse = p.use(JX, jy + .5, JZ, 1.9, () => is('put') || c.held || !jar.visible ? null : 'Take the jar with the candle', () => { const P = ctx.player.position, l = c.light(P.x, P.z, 3, 'jar'); l.use.interact(); jar.visible = false; ctx.audio.play('ui-click') }, .5)
  const rim = at(M + Math.PI, .15), poolUse = p.use(rim[0], G + .5, rim[1], 2.2, () => quiet > 0 ? null : !is('cave') || !night() ? 'Look into the black pool' : is('dark') ? null : c.held ? 'Blow out your light' : 'Ask for a little dark', () => {
    if (!is('cave') || !night()) { say(night() ? 'Black, and quite still. As long as anything shines on it, it is only water.' : 'Black, and quite still. By day there is too much light from the door for whoever lives in it.'); return }
    quiet = 16; tone(ctx, 196, 1.8, .16); say(c.held ? 'You blow it out. One after another, the crabs put a claw before theirs.' : 'You hold a paw before your eyes. One after another, the crabs put a claw before their lights.')
    later(3, () => { found.add('cf-dark'); ctx.audio.play('discover'); gaze(ctx, p.world(...((q => [q[0], G + 2.5, q[1]]) (at(M - .12, 4.6)) as P3)), p.world(PO[0], G + 1.7, PO[1]), 6, 58) }); later(6.2, () => say('Up they come, violet and sea green. Some of them have not noticed where the water stops.', true)) }, .4)
  const ledge = p.use(lq[0] - Math.sin(LA) * .5, LY + .1, lq[1] - Math.cos(LA) * .5, 1.9, () => is('floats') ? null : is('gift') ? 'Take the five green floats' : 'Look at the green floats', () => {
    if (!is('gift')) { found.add('cf-ledge'); say(night() ? 'Five glass floats, dusted. When you reach for one, every crab in the cave looks at you. They would need something better to look at: a light.' : 'Five green glass floats in a row, by size, dusted. There are small tracks all round them. Better to ask whoever dusts them, after dark.'); return }
    found.add('cf-floats'); leads.propose('floats', true); ctx.audio.play('gem'); ctx.audio.play('discover'); say('Five green glass floats, on a net with six knots in it. Marlow has a line with six empty hooks, on the bank by the bridge.', true) }, .3)
  p.seat(at(M + 1.1, 5.6)[0], G + .42, at(M + 1.1, 5.6)[1], M + 1.1 + Math.PI, 'Sit by the wall'); { const q = at(M + 1.1, 5.75); b.use('stone', '#c4b9a4', { moss: .05 }); b.blob(.75, .34, .5, q[0], G + .1, q[1], { d: 6, amp: .1, cuts: 8, ry: M + 1.1 }) }
  // ---- by Marlow's place on the bank: a line between two posts, with six hooks
  const mp = new Place(ctx, 'floatline', 53.4, 107.4, 8904, 260), m = mp.b, ends: P3[] = [[-.2, 0, -2.1], [.3, 0, 2.1]].map(([x, , z]) => [x, mp.h(x, z), z]); for (const e of ends) { m.use('wood', '#8d7a60', { moss: .2 }); m.cyl(.075, .06, 1.9, e[0], e[1] - .25, e[2], 8); m.use('cloth', '#c9b78d'); m.tube(Array.from({ length: 19 }, (_, i) => [e[0] + Math.sin(i * 1.1) * .075, e[1] + 1.42 + i * .008, e[2] + Math.cos(i * 1.1) * .075] as P3), .016, 5, false); mp.solo(e[0], e[2], .12) }
  const line = sag([ends[0][0], ends[0][1] + 1.5, ends[0][2]], [ends[1][0], ends[1][1] + 1.5, ends[1][2]], .16, 14); m.use('cloth', '#c9b78d'); m.tube(line, .018, 6, false); const hook = (i: number) => { const u = (i + 1) / 7 * 14, k = Math.floor(u), f = u - k, a = line[k], e = line[Math.min(14, k + 1)]; return [a[0] + (e[0] - a[0]) * f, a[1] + (e[1] - a[1]) * f, a[2] + (e[2] - a[2]) * f] as P3 }
  const hb = new Batch(8905); for (let i = 0; i < 6; i++) { const h = hook(i); float(hb, i, h[0], h[1] - SIZE[i] - .1, h[2], .7) } const hung = hb.mesh(uber); mp.attach(hung); const green = [0, 2, 4, 5].map(i => { const h = hook(i); return mp.lamp(h[0], h[1] - .3, h[2], '#5fd69a', .6 + SIZE[i] * 2, i === 4 ? .8 : 0) })
  const hang = mp.use(.05, ends[0][1] + 1, 0, 2.2, () => is('floats') && !is('home') ? 'Hang up the five floats' : is('home') ? 'Look at the six floats' : 'Look at the empty hooks', () => {
    if (!is('floats')) { say('A line with six hooks, and nothing on it. The rope is worn bright where something round used to hang.'); return }
    if (is('home')) { say('Six green floats, smallest to largest. On the board underneath there are some very small wet tracks.'); return }
    hung.visible = true; ctx.audio.play('place'); reward(ctx, 'cf-home', 'ks-float', mp.world(0, ends[0][1] + 1.6, 0), 'Five. And on the last hook a sixth, with a note in Marlow\'s hand: "Had it in the window. So they\'d know the house."', true) }, .6); mp.finish()
  // ---- on somebody's back, from the cave to the river
  const nb = new Batch(8906); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; float(nb, i, Math.cos(a) * .19, Math.sin(a) * .17, -.05 * (i % 2)) } const net = nb.mesh(uber), all = new Place(ctx, 'floats carried', 0, 0, 8907, 1e9, 1e9); all.attach(net); net.scale.setScalar(.72); net.visible = false
  all.movers.push(k => { hung.visible = is('home'); for (const l of green) l.on = is('home') ? 1 : 0; const P = k.player, on = is('floats') && !is('home') && k.space.id === 'world' && P.object.visible && !k.cam.framed; net.visible = on; if (!on) return; const a = P.object.rotation.y || P.yaw, s = P.look.size; net.position.set(P.position.x - Math.sin(a) * .36 * s, P.position.y + .5 * s, P.position.z - Math.cos(a) * .36 * s); net.rotation.y = a }); all.finish()

  const D = new THREE.Object3D()
  p.movers.push((k, dt) => {
    c.update(dt); const P = k.player.position; aloft = k.space.id === 'world' && Math.hypot(P.x - CX, P.z - CZ) < 24 && P.y > G + 5.2; const dark = night(), near = Math.hypot(P.x - row.x1, P.z - row.z1), held = !!c.held
    if (dark && !is('seen') && k.space.id === 'world' && near < 24) { found.add('cf-seen'); say('Crabs with lamps, in a row, the dimmest first. They look at your paws, as if you ought to have brought one.') }
    if (had && !held && k.space.id === 'world') { // a light has been put down
      if (!is('put') && Math.hypot(P.x - 338, P.z - 600) < 16) { found.add('cf-put'); leads.propose('floats', true); lined = false; put = 0; say('They look at it, and at each other, and begin to make room.') }
      else if (is('dark') && !is('gift') && here()) { found.add('cf-gift'); ctx.audio.play('nearer'); say('All the crabs turn round to look at it. Nobody is minding the ledge.', true) } }
    had = held; if (is('put')) jar.visible = false; else if (!held && !jar.visible && !c.lights.size) jar.visible = true; jlamp.on = jar.visible ? 1 : 0
    // the row goes home when everybody has a place, and waits for whoever comes along
    if (!is('cave')) { if (!dark) { if (head !== seg[0]) { head = seg[0]; lay() } } else if (is('put')) { put += dt; const mid = along(Math.max(0, head - LEN / 2)); if ((lined || put > 14) && Math.min(near, Math.hypot(P.x - mid[0], P.z - mid[1])) < 7) { if (!told) { told = true; say(`The row sets off, the dimmest in front${lined ? ', and somebody carries your light' : ''}. See where they go.`) } head = Math.min(LONG, head + dt * .62); lay() }
      if (head >= LONG && here()) { found.add('cf-cave'); o.x = CX - .5; o.z = CZ + 3; k.audio.play('discover'); say('A cave under the white cliff. It is warm in here, and very tidy.', true) } } }
    // ---- dark, for a while
    quiet = Math.max(0, quiet - dt); const want = quiet > 0 ? .035 : 1; dim += (want - dim) * (1 - Math.exp(-dt * (want < 1 ? 2.2 : .8))); const up = is('dark') ? .55 + .45 * k.clock.night : 0; jk += (up - jk) * (1 - Math.exp(-dt * .55))
    for (let i = 0; i < N; i++) { const d = drift[i], a = d.a + k.time * (.05 + .02 * (i % 3)), beat = Math.sin(k.time * 1.5 + i * 1.9), e = cl(jk * 1.7 - i * .05, 0, 1), s = d.s * (.35 + .65 * e); D.position.set(PO[0] + Math.sin(a) * d.r, WY - 1 + (1 + d.y + .1 * beat) * e, PO[1] + Math.cos(a) * d.r); D.rotation.set(.12 * Math.sin(k.time * .4 + i), a, .12 * Math.cos(k.time * .5 + i)); D.scale.set(s * (1 + .09 * beat), s * (1 - .1 * beat), s * (1 + .09 * beat)); D.updateMatrix(); jelly.setMatrixAt(i, D.matrix) } jelly.instanceMatrix.needsUpdate = true; jelly.visible = jk > .02
    jl.forEach((l, i) => { l.x = p.ox + PO[0] + Math.sin(k.time * .06 + i * 2.1) * 1.6; l.z = p.oz + PO[1] + Math.cos(k.time * .06 + i * 2.1) * 1.6; l.y = G + 1.3 + i * .7; l.on = jk })
    chips.forEach(([q, v], i) => { const w = .5 + .5 * Math.sin(k.time * .8 + i * 2.3); halo.set(i, q[0], q[1], q[2], .5 + .35 * w, v, jk * (.25 + .4 * w)) }); for (let i = 0; i < 5; i++) { const x = -.92 + i * .45, a = LA + Math.PI; halo.set(chips.length + i, lq[0] + Math.cos(a) * x, LY + SIZE[i], lq[1] - Math.sin(a) * x, .55, [.3, .9, .6], floats.visible ? .16 + jk * .25 : 0) } halo.set(chips.length + 5, JX, jy + .52, JZ, .8, [1, .66, .3], jar.visible ? .22 : 0); halo.mesh.visible = true; halo.flush()
    floats.visible = !is('floats')
  })
  p.finish()

  // ---- what to do, in words
  leads.add({ id: 'floats', title: 'A row of lamps, by size', status: () => is('home') ? 'done' : is('seen') || is('put') || is('floats') || is('ledge') ? 'open' : 'hidden', at: () => ({ x: 340, z: 600 }), steps: (): Step[] => { const M0 = { x: 53.4, z: 107.4 }, IN = { x: CX, z: CZ }, OUT = { x: row.x1, z: row.z1 }; return [
    { text: 'Put a light down by the crabs', done: is('put') || is('cave'), at: c.held ? OUT : { x: CX + JX, z: CZ + JZ } }, { text: 'Follow the row after dark', done: is('cave'), at: OUT }, { text: 'Let the cave go dark', done: is('dark'), at: IN },
    { text: 'Give the crabs a light to look at', done: is('gift'), at: IN }, { text: 'Take the five floats', done: is('floats'), at: IN }, { text: 'Hang the floats on Marlow\'s line', done: is('home'), at: M0 }].filter((s, i, all) => s.done || all.findIndex(q => !q.done) === i) /* what comes later is told later */ } })
  const from = () => p.world(...((q => [q[0], G + 3, q[1]]) (at(M, 6.5)) as P3)), parts: Part[] = [
    use(poolUse, () => is('cave') && !is('dark') && night(), 'There is a black pool at the back of the cave. As long as anything shines on it, it is only water. Let it be dark for a while.'),
    { ...use(ledge, () => is('dark') && !is('gift'), () => c.held ? 'Put your light down somewhere in the cave, away from the ledge. The crabs will all look at it.' : 'Five green floats lie on the ledge, and the crabs watch them. Ask a crab for its light, and put it down again for them to look at.'), go: undefined }, use(ledge, () => is('gift') && !is('floats'), 'Nobody is minding the ledge now. Take the five green floats.')]
  site({ id: 'seacave', lead: 'floats', x: CX, z: CZ, r: 8.5, from, to: () => p.world(PO[0], G + 1.2, PO[1]), done: () => is('floats') || !is('cave'), key: () => ['dark', 'gift', 'floats'].filter(is).length, parts, wait: () => night() ? null : 'The crabs are asleep in the sand. After dark there is more to see here.' })
  site({ id: 'crabrow', lead: 'floats', x: 337, z: 593, r: 11, from: () => new THREE.Vector3(333.5, 3.8, 599.5), to: () => new THREE.Vector3(338, .8, 590.8), done: () => is('put') || !night(), key: () => +!!c.held, parts: [use(jarUse, () => !c.held, 'The lights stand in a row, the dimmest first. There is a jar with a candle on the driftwood: see where they would put it.'), { at: () => new THREE.Vector3(row.x0, .9, row.z0), when: () => !!c.held, say: 'Put your light down near the crabs. One of them will know where it belongs.' }] })
  dev({ group: 'Puzzles', label: 'A row of lamps, by size', find: 'saltings crabs sea cave jellies floats marlow lantern', state: () => `${['put', 'cave', 'dark', 'gift', 'floats', 'home'].filter(is).length} of 6`, actions: {
    'To the row': k => { k.clock.hour = 20.5; k.player.teleport(337, 597, Math.PI) }, 'To the cave': k => k.player.teleport(...((q => [CX + q[0], CZ + q[1]]) (at(M, 10)) as [number, number]), M + Math.PI), 'Row is home': () => { found.add('cf-put'); found.add('cf-cave'); head = LONG; o.x = CX - .5; o.z = CZ + 3; lay() }, 'Have the floats': () => { for (const k of ['put', 'cave', 'dark', 'gift', 'floats']) found.add('cf-' + k) }, 'To Marlow': k => k.player.teleport(51.5, 105, .8), Reset: () => { forget('cf-'); head = seg[0]; o.x = 334; o.z = 593; told = lined = false; jk = 0; lay() } } })
}
