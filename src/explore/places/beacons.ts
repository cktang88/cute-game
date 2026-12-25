/**
 * Things to steer by. Each fills a part of the valley where tools/legible.mjs found nothing on the skyline:
 * a tethered balloon in the north, a belfry in the north-west wood, a boat in a treetop over Hushwood,
 * a waterfall down the western rim. Every one can be told from the others by outline alone, is lit at night, and most can be climbed.
 */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { heightAt, pathCurves, pathDist, POIS, rng, waterAt } from '../../world/layout.ts'
import { clearGround } from '../../world/flora/api.ts'
import { Batch, type P3, Place, mix3, n3, rgb, sag, spline } from '../kit.ts'
import * as A from '../arch.ts'
import { L, uber, uberDouble } from '../material.ts'
import { removeShrubs } from '../../world/flora/scatter.ts'
import { steams } from '../fx.ts'
import { uncover } from '../map.ts'
import { tone } from '../sound.ts'
import { state } from '../state.ts'

const TAU = 6.2832
// Sites are fixed: flora/place.ts keeps sightlines to them open and clears their feet.
const DIR = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
/** Stand here and the map fills in as far as you can see; the toast names what is out there. */
function lookout(p: Place, x: number, y: number, z: number, r = 2) {
  let k = 0
  p.use(x, y, z, r, 'Look out over the valley', () => {
    const c = p.world(x, y, z); uncover(c.x, c.z, 125); state.rev++
    const near = POIS.filter(q => Math.hypot(q.x - c.x, q.z - c.z) > 30).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z)).slice(0, 6), q = near[k++ % near.length]
    const d = DIR[Math.round((Math.atan2(q.x - c.x, -(q.z - c.z)) + TAU) / TAU * 8) % 8]; tone(p.ctx, 392, 1.6, .3); p.ctx.ui.toast(`To the ${d}: ${q.name}. ${k === 1 ? 'Your map fills in as far as you can see.' : q.blurb}`, { kind: 'info' })
  }, 1)
}
/** Outside stair winding round a shaft. One platform per turn, so the turns stack. Returns the angle it ends at. */
function stair(p: Place, R: number, w: number, y0: number, y1: number, a0: number, pitch: number, wall: (y: number) => number) {
  const b = p.b, T = (y1 - y0) / pitch, N = Math.round(T * 26), at = (t: number): P3 => { const a = a0 + t * T * TAU; return [Math.sin(a) * R, y0 + (y1 - y0) * t, Math.cos(a) * R] }
  for (let i = 0; i < N; i++) { const t = (i + .5) / N, a = a0 + t * T * TAU, y = y0 + (y1 - y0) * t; b.use('wood', ['#a08262', '#8c7052', '#b0906c'][i % 3], { moss: .14, v: .1 }); b.push(0, y, 0, a); b.box(TAU * R / 26 + .05, .09, w * 2, 0, -.05, R, 0, 0, (b.r() - .5) * .03, .02)
    if (i % 2 === 0) { b.use('wood', '#6b503a', { moss: .1 }); b.beam([0, -.95, wall(y) - .1], [0, -.1, R + w - .15], .09, .1) } if (i % 3 === 0) b.box(.07, 1, .07, 0, .45, R + w - .06); b.pop() }
  for (const h of [.55, .95]) { b.use('wood', '#8a6a48', { moss: .05 }); b.tube(Array.from({ length: N + 1 }, (_, i) => { const q = at(i / N), k = (R + w - .06) / R; return [q[0] * k, q[1] + h, q[2] * k] as P3 }), .035, 6) }
  const turns = Math.ceil(T * 1.0001); for (let k = 0; k < turns; k++) { const u0 = k / T, u1 = Math.min(1, (k + 1.04) / T), n = 26; p.trail(Array.from({ length: n + 1 }, (_, i) => at(u0 + (u1 - u0) * i / n)), w) }
  return a0 + T * TAU
}

function belfry(ctx: Ctx) {
  const [X, Z] = [-54, -93], p = new Place(ctx, 'belfry', X, Z, 9101, 620), b = p.b, G = heightAt(X, Z), H = 25, r = (y: number) => 2.45 - y * .02 + .35 * Math.exp(-Math.max(0, y) * 1.3)
  clearGround(X, Z, 5); removeShrubs(X, Z, 5); b.push(0, G, 0)
  // shaft: coursed stone, missing teeth where the ivy got in
  b.use('ashlar', '#8f8266', { moss: .3 }); b.lathe(Array.from({ length: 12 }, (_, i) => [r(i / 11 * H) - .16, i / 11 * H - (i ? 0 : 1)] as const), 0, 0, 0, 32)
  for (let y = -.5, i = 0; y < H - .2; i++) { const c = .5 + b.r() * .08, n = Math.round(TAU * r(y) / .95); for (let k = 0; k < n; k++) { const a = (k + i % 2 * .5) / n * TAU; if (n3(Math.cos(a) * 1.6, y * .35, Math.sin(a) * 1.6) > .52 && y > 1.5) continue; b.use('stone', A.STONE[Math.floor(b.r() * A.STONE.length)], { moss: .2 + .25 * Math.exp(-y * .4) }); b.push(0, y + c / 2, 0, a); b.box(TAU * r(y) / n - .02, c - .02, .42, 0, 0, r(y) - .16 + b.r() * .05, 0, 0, 0, .045, .012); b.pop() } y += c }
  for (const [y, a] of [[5.2, 1.3], [9.6, 3.4], [13.4, 5.2], [3.4, 4.4], [17.6, 2.2], [21.4, .6]]) { b.push(Math.sin(a) * (r(y) + .06), y, Math.cos(a) * (r(y) + .06), a); A.win(p, 0, 0, .62, 1.5, { arch: true, cols: 1 }); b.pop() }
  stair(p, 3.05, .62, .1, H + .02, .6, 4.1, r)
  // belfry floor, eight posts, a roof with a bite out of it
  const D = 3.75; for (let i = 0; i < 17; i++) { const x = (i - 8) * .44, l = Math.sqrt(Math.max(.2, D * D - x * x)) * 2; b.use('wood', ['#a08262', '#8c7052'][i % 2], { moss: .15, v: .1 }); b.box(.42, .12, l, x, H - .06, 0, 0, 0, 0, .02) }
  p.disc(0, 0, D, G + H); p.solid(0, 0, 2.3, -99, G + H - 1)
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, x = Math.sin(a) * 2.7, z = Math.cos(a) * 2.7, h = i === 3 ? 1.5 : 3.1; for (let y = 0; y < h - .1; y += .5) { b.use('stone', A.STONE[(i + (y * 2 | 0)) % A.STONE.length], { moss: .25 }); b.box(.46, .49, .46, x, H + y + .25, z, a, 0, 0, .05, .015) } p.solid(x, z, .26, G + H - .5, G + H + 3) }
  for (let i = 0; i < 8; i++) { if (i === 2 || i === 3) continue; const a = (i + 1) / 8 * TAU; b.use('stone', '#cdbb93', { moss: .5 }); b.push(0, H + 3.25, 0, a); b.box(2.35, .32, .6, 0, 0, 2.52, 0, 0, 0, .06, .015); b.pop() }
  { const n = 40, m = 15, prof = (t: number) => 3.35 * (1 - t) * (1 - .3 * Math.sin(t * Math.PI)) + .04, V = (t: number, a: number): P3 => [Math.sin(a) * prof(t), H + 3.35 + t * 5.6, Math.cos(a) * prof(t)]
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const t = j / m, a = (i + j % 2 * .5) / n * TAU, da = Math.abs(((a - 2.2 + Math.PI + TAU) % TAU) - Math.PI); if (da < .95 - t * 1.1 + n3(i * .7, j, 2) * .3) continue; const q = V(t, a), q2 = V(t + 1.3 / m, a), tilt = Math.atan2(Math.hypot(q[0], q[2]) - Math.hypot(q2[0], q2[2]), q2[1] - q[1]); b.use('stone', ['#4f7d78', '#5c8c82', '#46706f', '#6b9a86'][Math.floor(b.r() * 4)], { moss: .22, v: .12 }); b.push((q[0] + q2[0]) / 2, (q[1] + q2[1]) / 2, (q[2] + q2[2]) / 2, a, -tilt); b.box(TAU * prof(t) / n * .98, Math.hypot(q2[1] - q[1], prof(t) - prof(Math.min(1, t + 1.3 / m))), .06, 0, 0, .03, 0, 0, (b.r() - .5) * .06, .015); b.pop() }
    b.use('wood', '#5a4434', { moss: .1 }); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; b.beam([Math.sin(a) * 3, H + 3.4, Math.cos(a) * 3], [0, H + 8.8, 0], .13, .15) } b.use('metal', '#d2a24a'); b.ball(.2, 0, H + 9.1, 0, 1, 3); b.cyl(.03, .02, 1.3, 0, H + 9.1, 0, 6) }
  // the bell, which moves
  { const q = new Batch(71); q.use('metal', '#b98a3e', { rough: .35 }); q.lathe([[0, 0], [.2, -.02], [.34, -.16], [.4, -.6], [.5, -.98], [.68, -1.2], [.7, -1.28], [.6, -1.26], [.46, -1], [.34, -.5]], 0, 0, 0, 32); q.use('metal', '#34363c'); q.cyl(.03, .03, -1.15, 0, -.1, 0, 6); q.ball(.11, 0, -1.28, 0, 1, 2); q.use('wood', '#5a4434'); q.beam([-1.1, .1, 0], [1.1, .1, 0], .2, .22, .03); const g = new THREE.Group(); g.add(q.mesh(uber)); g.position.set(0, G + H + 3, 0); p.attach(g); let sw = 0, t0 = 0
    p.movers.push((c, dt) => { sw *= Math.exp(-dt * .45); t0 += dt; g.rotation.x = Math.sin(t0 * 2.6) * sw }); p.use(0, H + 1.4, 0, 1.6, 'Ring the bell', () => { sw = .55; t0 = 0; for (const [f, v] of [[196, .8], [392, .35], [466, .25], [588, .18]]) tone(ctx, f, 5, v); ctx.player.act?.('interact' as never)?.catch?.(() => {}) }, 2) }
  lookout(p, 2.2, H + 1.2, 2.2, 1.7); A.lantern(p, 0, H + 3.4, 0, 2.2, { col: '#ffcf7a', power: 3 }).size = 16
  for (const [a, y] of [[.2, 2], [2.4, 6], [4.1, 10], [5.6, 14], [1.2, 18], [3.2, 22]]) { b.push(Math.sin(a) * r(y), y, Math.cos(a) * r(y), a); A.lantern(p, 0, 0, .42, .7, { hang: true }); b.pop() }
  for (let i = 0; i < 420; i++) { const a = p.r() * TAU, y = Math.pow(p.r(), 1.6) * H, k = n3(Math.cos(a) * 1.2, y * .16, Math.sin(a) * 1.2 + 4); if (k < -.12 - (y < 3 ? .3 : 0)) continue; p.l.card(Math.sin(a) * (r(y) + .1), G + y, Math.cos(a) * (r(y) + .1), .55 + p.r() * .3, Math.sin(a) * .8, .4, Math.cos(a) * .8, L.ivy, mix3([.1, .28, .1], [.34, .54, .16], p.r()), .12) }
  b.pop(); A.skirt(p, 0, 0, 3.6, 30, { fern: .6, flowers: ['#7a63c8', '#f0e6f2'], size: 1 }); for (let i = 0; i < 14; i++) { const a = p.r() * TAU, d = 3.9 + p.r() * 2.4, x = Math.sin(a) * d, z = Math.cos(a) * d, s = .35 + p.r() * .5; b.use('stone', A.STONE[i % A.STONE.length], { moss: .5 }); b.box(s * 1.4, s * .8, s, x, p.h(x, z) + s * .2, z, p.r() * 6, (p.r() - .5) * .7, (p.r() - .5) * .7, .06, .03) }
  p.finish()
}

function landlocked(ctx: Ctx) {
  const [X, Z] = [-121, 44], p = new Place(ctx, 'landlocked', X, Z, 9202, 620), b = p.b, G = heightAt(X, Z), H = 24.4, r = (y: number) => 1.12 - y * .018 + .9 * Math.exp(-Math.max(0, y) * .9)
  clearGround(X, Z, 4.5); removeShrubs(X, Z, 4.5); b.push(0, G, 0)
  b.use('bark', '#a8998a', { v: 0, moss: .22 }); b.tube([[0, -.9, 0], [0, .4, 0], [.02, 2, 0], [.05, 5, .04], [0, 10, .05], [-.03, 17, 0], [0, H - .3, 0]], (t, a) => r(t * (H + .6) - .9) * (1 + .07 * Math.sin(a * 5 + t * 3) + (1 - t) ** 6 * .28 * Math.sin(a * 6)), 26)
  for (let i = 0; i < 13; i++) { const a = i * 2.3 + .4, y = 4.2 + i * 1.45; b.use('bark', '#a8998a', { moss: .15 }); b.tube(spline([[0, y, 0], [Math.sin(a) * (r(y) + .1), y + .15, Math.cos(a) * (r(y) + .1)], [Math.sin(a) * (r(y) + 1), y - 1, Math.cos(a) * (r(y) + 1)]], 5), t => .15 * (1 - t * .8), 7) }
  const aEnd = stair(p, 2.15, .6, .1, H - .1, 2.2, 4, r)
  // forked crown that caught the boat
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; b.use('bark', '#a8998a', { moss: .1 }); b.tube(spline([[0, H - 2.4, 0], [Math.sin(a) * 1.1, H - 1.3, Math.cos(a) * 1.1], [Math.sin(a) * 1.75, H - .2, Math.cos(a) * 2.4], [Math.sin(a) * 2, H + 1.1, Math.cos(a) * 3.3]], 12), t => .26 * (1 - t * .75), 9) }
  // landing, then the hull: clinker planks on ribs, bow to the south-east
  b.push(0, 0, 0, .75); const LN = 4.8, wd = (t: number) => 1.75 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.4)), .62) * (t < 0 ? 1 : .96), ky = (t: number) => .55 * t * t * t * t, top = (t: number) => 1.35 + .75 * t * t, hull = (t: number, v: number, o = 0): P3 => { const s = Math.sin(v * 1.5), c = 1 - Math.cos(v * 1.5); return [s * (wd(t) + o), H - .25 + ky(t) + c * (top(t) - ky(t)) / .93, t * LN] }
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) for (let i = 0; i < 22; i++) { const t0 = -1 + i / 11, t1 = t0 + 1 / 11, v0 = k / 9, v1 = (k + 1.18) / 9, f = (t: number, v: number, o: number): P3 => { const q = hull(t, Math.min(1, v), o); return [q[0] * s, q[1], q[2]] }; b.use('wood', k > 7 ? '#c0584a' : k > 5 ? '#ece0c6' : ['#4c8088', '#447680', '#548a90'][(k + (i / 5 | 0)) % 3], { moss: k < 3 ? .3 : .08, v: .05 }); const a = f(t0, v0, .05), c = f(t1, v0, .05), d = f(t1, v1, .02), e = f(t0, v1, .02); s > 0 ? b.quad(a, c, d, e) : b.quad(c, a, e, d); b.use('wood', '#9a7a58', { v: .08 }); const g = f(t0, v0, -.03), h = f(t1, v0, -.03), m = f(t1, v1, -.03), n = f(t0, v1, -.03); s > 0 ? b.quad(h, g, n, m) : b.quad(g, h, m, n) }
  for (const s of [-1, 1]) { b.use('wood', '#8a5a3a', { moss: 0 }); b.tube(Array.from({ length: 23 }, (_, i) => { const q = hull(-1 + i / 11, 1); return [q[0] * s, q[1] + .03, q[2]] as P3 }), .07, 7) }
  for (let i = 0; i < 15; i++) { const t = (i - 7) / 8, w = wd(t) * .93; b.use('wood', ['#b29472', '#a08262'][i % 2], { v: .1 }); b.box(w * 2, .07, .53, 0, H + .18, t * LN, 0, 0, 0, .015) }
  p.deck(0, 0, 1.55, 3.3, G + H + .22); p.deck(0, 0, .95, 4.2, G + H + .22)
  for (const s of [-1, 1]) for (const z of [-2.6, 0, 2.6]) if (!(s > 0 && z === 0)) p.wall(s * 1.78, z, .08, 1.3, 0, G + H - .5, G + H + 1.6)
  b.pop()
  { const a = aEnd, x = Math.sin(a) * 2.3, z = Math.cos(a) * 2.3; for (let i = 0; i < 7; i++) { b.use('wood', ['#a08262', '#8c7052'][i % 2], { moss: .1 }); b.push(x * .92, H - .04, z * .92, a); b.box(1.9, .1, .26, 0, 0, (i - 3) * .27, 0, 0, 0, .02); b.pop() } p.disc(x * .92, z * .92, 1.15, G + H + .02) }
  // mast and a patched, striped sail that breathes
  b.push(0, 0, 0, .75); b.use('wood', '#8a6a48'); b.cyl(.13, .07, 8.6, 0, H + .1, .5, 10); b.beam([0, H + 1.9, .5], [0, H + 2.05, -3.5], .1, .1, .02); b.beam([0, H + 7.8, .5], [0, H + 7.2, -1.2], .08, .08, .02); b.use('cloth', '#d8cfb8'); for (const [q, w] of [[[0, H + 8.6, .5], [0, H + 1.5, 4.5]], [[0, H + 8.6, .5], [1.6, H + 1.4, .3]], [[0, H + 8.6, .5], [-1.6, H + 1.4, .3]]] as [P3, P3][]) b.tube(sag(q, w, .05, 5), .018, 4, false)
  { const q = new Batch(72), n = 14, m = 18, P = (u: number, v: number): P3 => { const y = v * 5.6, l = -.1 - (3.7 - 2.1 * v) * u, bow = Math.sin(u * Math.PI * .9) * Math.sin(Math.min(1, v * 1.1) * Math.PI) * .85; return [bow, H + 2.05 + y - u * v * .35, .5 + l] }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { q.use('cloth', (j / 3 | 0) % 2 ? '#c9503f' : '#f2e6cc', { v: .03 }); if (i > 8 && i < 12 && j > 3 && j < 7) q.use('cloth', '#5f8f8f', { v: .02 }); q.quad(P(i / n, j / m), P((i + 1) / n, j / m), P((i + 1) / n, (j + 1) / m), P(i / n, (j + 1) / m)) } const s = q.mesh(uberDouble), g = new THREE.Group(); g.add(s); g.position.set(0, G, 0); g.rotation.y = .75; p.attach(g); p.movers.push(c => { g.scale.x = .8 + .28 * Math.sin(c.time * .7) + .06 * Math.sin(c.time * 2.3) }) }
  { const f = new Batch(73); f.use('cloth', '#e2b34c'); for (let i = 0; i < 6; i++) f.quad([0, .5 - i * .035, -i * .28], [0, -.05 + i * .035, -i * .28], [0, i * .035 - .015, -(i + 1) * .28], [0, .465 - i * .035, -(i + 1) * .28]); const g = f.mesh(uberDouble), h = new THREE.Group(); h.add(g); h.position.set(...A.tp(p, 0, H + 8.3, .5)); p.attach(h); p.movers.push(c => { h.rotation.y = .75 + Math.sin(c.time * 1.9) * .25 }) }
  A.lantern(p, 0, H + 1.9, 4.45, 1.5, { hang: true, col: '#ffb35a', power: 2.6 }).size = 13; A.barrel(b, -.7, H + .22, -3, .55); A.crate(b, .6, H + .22, -3.1, .5, .3, '#e8c26a'); b.use('cloth', '#caa24a'); b.tube(Array.from({ length: 40 }, (_, i) => [.7 + Math.cos(i * .5) * (.32 - i * .002), H + .27 + i * .004, 2.6 + Math.sin(i * .5) * (.32 - i * .002)] as P3), .03, 5)
  p.solid(0, .5, .16, G + H, G + H + 3); lookout(p, 0, H + 1.2, 2.6, 1.6); p.seat(0, H + .55, -2.1, 0, 'Sit in the stern', 1.2); b.pop()
  p.solid(0, 0, 1.3, -99, G + H - 1.6)
  for (let i = 0; i < 90; i++) { const a = p.r() * TAU, y = Math.pow(p.r(), 1.5) * 12; p.l.card(Math.sin(a) * (r(y) + .08), G + y, Math.cos(a) * (r(y) + .08), .45, Math.sin(a), .4, Math.cos(a), L.ivy, mix3([.1, .28, .1], [.34, .54, .16], p.r()), .12) }
  b.pop(); A.skirt(p, 0, 0, 2.9, 24, { fern: .7, flowers: ['#7a8fe0', '#f0e6f2'], size: 1 }); p.finish()
}

function balloon(ctx: Ctx) {
  const [X, Z] = [6, -174], p = new Place(ctx, 'balloon', X, Z, 9303, 640), b = p.b, G = heightAt(X, Z); clearGround(X, Z, 5.5); removeShrubs(X, Z, 6)
  // mooring: a deck of planks, a windlass, sandbags
  b.push(0, G, 0); for (let i = 0; i < 13; i++) { const x = (i - 6) * .36, l = Math.sqrt(2.5 * 2.5 - x * x) * 2; b.use('wood', ['#a08262', '#8c7052', '#b0906c'][i % 3], { moss: .15, v: .1 }); b.box(.34, .14, l, x, .12, 0, 0, 0, 0, .02) } b.use('stone', '#a59c88', { moss: .45 }); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; b.box(.8, .5, .42, Math.sin(a) * 2.62, -.08, Math.cos(a) * 2.62, a, 0, 0, .06, .03) } p.disc(0, 0, 2.7, G + .19)
  { b.push(3.5, 0, -.8, .5); for (const s of [-1, 1]) { b.use('wood', '#6b503a', { moss: .15 }); b.beam([s * .6, 0, -.5], [s * .6, 1.1, 0], .12, .12); b.beam([s * .6, 0, .5], [s * .6, 1.1, 0], .12, .12) } b.use('wood', '#a08262'); b.push(0, 1, 0, 0, 0, Math.PI / 2); b.lathe([[.2, -.55], [.2, .55]], 0, 0, 0, 14); b.use('cloth', '#d3bd8c'); for (let i = 0; i < 11; i++) b.tube(Array.from({ length: 17 }, (_, k) => [Math.cos(k / 16 * TAU) * .24, -.45 + i * .09, Math.sin(k / 16 * TAU) * .24] as P3), .045, 5, false); b.pop(); b.pop(); p.solid(3.5, -.8, .7) }
  for (let i = 0; i < 7; i++) { const a = 2 + i * .42; b.use('cloth', ['#c9b48a', '#b89f72'][i % 2]); b.blob(.32, .24, .24, Math.sin(a) * 3.2, .18 + (i === 3 ? .1 : 0), Math.cos(a) * 3.2, { d: 4, amp: .14, ry: a }) } A.lampPost(p, -3.4, 0, 1.6, 2.6, .8); b.pop(); A.skirt(p, 0, 0, 4.4, 26, { flowers: ['#d86aa0', '#f0e6f2', '#f3c04e'], keep: (x, z) => z < 3 || Math.abs(x) > 1.2 })
  // the balloon itself: patchwork gores, a scalloped skirt, wicker
  const q = new Batch(9304), d = new Batch(9305), RB = 5.2, CY = 9.4, gores = 16, cols = ['#d2543f', '#f0dcae', '#e2a53c', '#f0dcae', '#3f8a88', '#f0dcae', '#8a5f9a', '#f0dcae'], prof = (t: number): [number, number] => { const a = t * Math.PI; return [Math.sin(a) * RB * (t < .5 ? 1 - .32 * Math.pow(1 - t * 2, 1.6) * 1.2 : 1), CY - Math.cos(a) * RB * (t < .5 ? 1.32 : 1)] }
  for (let g = 0; g < gores; g++) for (let j = 1; j < 26; j++) for (let k = 0; k < 4; k++) { const V = (u: number, t: number): { p: P3; n: P3 } => { const a = (g + u) / gores * TAU, [r, y] = prof(t), R = r * (1 + .035 * Math.sin(u * Math.PI)), e = prof(Math.min(1, t + .01)), f = prof(t - .01), nr = e[1] - f[1], ny = f[0] - e[0], tw = .16 * Math.cos(u * Math.PI); return { p: [Math.sin(a) * R, y, Math.cos(a) * R], n: [Math.sin(a - tw) * nr, ny, Math.cos(a - tw) * nr] } }
    const patch = xhash(g, j >> 2) , c = j > 22 ? '#d2543f' : j > 11 && j < 16 ? (g + (j >> 1)) % 2 ? '#3f8a88' : '#e2a53c' : patch > .93 ? '#a9c79a' : cols[g % 8]; if (k === 0) d.use('cloth', c, { v: .05, em: -.5 }); const t0 = j / 26, t1 = (j + 1) / 26, id = [V(k / 4, t0), V((k + 1) / 4, t0), V((k + 1) / 4, t1), V(k / 4, t1)].map((v, i) => d.vert(...v.p, ...v.n, [k, k + 1, k + 1, k][i] * .4, [j, j, j + 1, j + 1][i] * .5, .72 + .3 * Math.min(1, t0 * 1.5))); d.idx.push(id[0], id[1], id[2], id[0], id[2], id[3]) }
  q.use('cloth', '#b9945a'); for (let g = 0; g < 8; g++) { const a = (g + .5) / 8 * TAU, e = prof(1.6 / 26); q.tube([[Math.sin(a) * .82, 1.15, Math.cos(a) * .82], [Math.sin(a) * e[0], e[1], Math.cos(a) * e[0]]], .022, 5) }
  for (let y = 0; y < 13; y++) { q.use('wood', ['#b98d5c', '#a2753f'][y % 2]); q.tube(Array.from({ length: 73 }, (_, k) => { const a = k / 72 * TAU, w = .012 * Math.sin(a * 18 + y * Math.PI); return [Math.sin(a) * (.92 + y * .009 + w), .12 + y * .075, Math.cos(a) * (.92 + y * .009 + w)] as P3 }), .046, 5, false) } q.use('wood', '#7a4a2e'); q.tube(Array.from({ length: 37 }, (_, k) => [Math.sin(k / 36 * TAU) * 1.05, 1.12, Math.cos(k / 36 * TAU) * 1.05] as P3), .075, 8, false); q.use('wood', '#a08262'); q.cyl(.95, .95, .1, 0, .03, 0, 24)
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; q.use('cloth', i % 2 ? '#c9b48a' : '#c9503f'); q.blob(.15, .22, .13, Math.sin(a) * 1.14, .72, Math.cos(a) * 1.14, { d: 3, amp: .1 }) } q.use('metal', '#b98a3e'); q.cyl(.16, .2, .3, 0, 2.5, 0, 12); q.use('glow', '#ffb648', { em: -2.4 }); q.blob(.16, .5, .16, 0, 3.1, 0, { d: 4, amp: .15 }); q.use('metal', '#34363c'); for (const s of [-1, 1]) q.beam([s * .78, 1.15, 0], [s * .16, 2.55, 0], .03, .03)
  const g = new THREE.Group(); g.add(q.mesh(uber), d.mesh(uberDouble)); p.attach(g); const rope = new Batch(9306); rope.use('cloth', '#d3bd8c'); rope.cyl(.035, .035, 1, 0, 0, 0, 6, 0); const rm = rope.mesh(uber); p.attach(rm)
  const lp = p.lamp(0, 0, 0, '#ffc070', 17, 3); let y = 27, mode: 'wait' | 'call' | 'ride' | 'down' = 'wait', up = 0; const base = G + .19, HI = 38, floor = () => g.position.y + .13
  ctx.spaces.world.platforms.add((x, z) => (x - X) ** 2 + (z - Z) ** 2 < .92 ? floor() : -Infinity)
  p.movers.push((c, dt) => { const pp = c.player.position, dd = Math.hypot(pp.x - X, pp.z - Z), aboard = dd < 1.1 && pp.y > g.position.y - .5 && pp.y < g.position.y + 2.5
    if (mode === 'wait' && dd < 30) mode = 'call'; if (mode === 'call' && dd > 48) mode = 'wait'; if (mode === 'ride') { up += dt; if (!aboard && up > 2 || up > 90) mode = 'down' } if (mode === 'down' && y < .05) mode = 'call'
    const to = mode === 'wait' ? 27 : mode === 'ride' ? HI : 0, v = Math.max(-4.6, Math.min(mode === 'ride' ? 2.8 : 5, (to - y) * .6 + .02)); y = Math.max(0, y + (Math.abs(to - y) < .02 ? 0 : v * dt)); const bob = Math.min(1, y * .2); g.position.set(0, base + y + Math.sin(c.time * .8) * .1 * bob, 0); g.rotation.set(Math.sin(c.time * .5) * .012 * bob, Math.sin(c.time * .11) * .4 * bob, Math.cos(c.time * .43) * .012 * bob); rm.position.set(0, G + .2, 0); rm.scale.y = Math.max(.01, g.position.y - G - .1); lp.y = g.position.y + 3 })
  // the prompt rides with the basket
  const cast = p.use(0, G + 1, 0, 1.5, () => mode === 'ride' ? y > HI - 1 ? 'Look out over the valley' : null : y < .3 ? 'Cast off' : null, () => { if (mode !== 'ride') { mode = 'ride'; up = 0; ctx.audio.play('glide'); ctx.ui.toast('The rope pays out. Step off whenever you like; hold jump to glide.', { kind: 'info' }) } else see.interact() }, 2); const see = { interact: () => {} }
  { const v = p.use(0, -500, 0, .01, 'x', () => {}); ctx.interactables.delete(v); let k = 0; see.interact = () => { uncover(X, Z, 135); state.rev++; const o = POIS.filter(o => Math.hypot(o.x - X, o.z - Z) > 40).sort((a, c) => Math.hypot(a.x - X, a.z - Z) - Math.hypot(c.x - X, c.z - Z)).slice(0, 7), t = o[k++ % 7], w = DIR[Math.round((Math.atan2(t.x - X, -(t.z - Z)) + TAU) / TAU * 8) % 8]; ctx.ui.toast(`To the ${w}: ${t.name}. ${t.blurb}`, { kind: 'info' }) } }
  p.movers.push(() => { cast.position.y = g.position.y + .9 }); p.finish()
}
const xhash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }

/** Silver Thread: a tall fall down the western rim, seen from half the valley. */
function thread(ctx: Ctx) {
  const ang = 196 / 57.2958, cx = Math.cos(ang), cz = Math.sin(ang), X = cx * 206, Z = cz * 206, p = new Place(ctx, 'thread', X, Z, 9404, 900), b = p.b, w = p.w, r = rng(61), N = 120
  const line = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, R = 249 - t * 60, o = Math.sin(t * 5.2) * 2.4 + Math.sin(t * 13) * .7; return [cx * R - cz * o - X, 0, cz * R + cx * o - Z] as [number, number, number] }); let y = p.h(line[0][0], line[0][2]) + 1; for (const q of line) { y = Math.min(y - .02, p.h(q[0], q[2]) + .5); q[1] = y }
  // it comes down in long drops with a ledge between, so hold back each ledge's water and let it go
  const wd = (t: number) => 2.1 + 2.6 * t + .5 * Math.sin(t * 17); w.use('plain', '#b9dfe6', { v: 0 }); const M = 8, k0 = w.pos.length / 3; let run = 0
  line.forEach((q, i) => { if (i) run += Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1], q[2] - line[i - 1][2]); const a = line[Math.max(0, i - 1)], c = line[Math.min(N, i + 1)], dy = (a[1] - c[1]) / Math.max(.2, Math.hypot(c[0] - a[0], c[2] - a[2])); w.fl = [Math.min(1, .45 + dy * .4), Math.min(1, .4 + (i > N - 6 ? .3 : 0) + (dy < .7 ? .15 : 0))]; for (let j = 0; j <= M; j++) { const u = j / M * 2 - 1, ww = wd(i / N) * (1 + .16 * n3(i * .22, u * 2, 3)); const vx = q[0] - cz * u * ww, vz = q[2] + cx * u * ww; w.vert(vx, Math.max(q[1] + .5 * (1 - u * u), p.h(vx, vz) + .3 - .5 * u * u) + .14 * n3(u * 4, i * .3, 1), vz, -cx, .8, -cz, u * ww, -run) } })
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = k0 + i * (M + 1) + j; w.idx.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2) }
  // wet rock shouldering it on both sides, ferns in the spray
  for (let i = 1; i < N; i++) for (const s of [-1, 1]) { if (r() < .42) continue; const q = line[i], t = i / N, o = wd(t) + .5 + r() * r() * 5, x = q[0] - cz * s * o, z = q[2] + cx * s * o, sz = .5 + r() * r() * 2.9; b.use('stone', ['#5d6670', '#6f7478', '#555f69', '#7a7a76'][Math.floor(r() * 4)], { moss: .16 }); b.blob(sz, sz * (.9 + r() * .7), sz * .9, x, Math.min(p.h(x, z), q[1]) + sz * .3, z, { d: sz > 1.4 ? 12 : 8, amp: .2, cuts: 14, ry: r() * 6 }); if (r() < .7) for (let k = 0; k < 4; k++) p.l.card(x + (r() - .5) * 2, p.h(x, z) + sz * .7, z + (r() - .5) * 2, 1 + r() * .9, 0, 1, 0, k % 3 ? L.fern : L.grass, mix3([.1, .3, .12], [.32, .52, .18], r()), .2) }
  for (let i = 40; i <= N; i += 4) { const q = line[i]; removeShrubs(X + q[0], Z + q[2], 5); clearGround(X + q[0], Z + q[2], 3.4) } removeShrubs(X + line[N][0] - cx * 3, Z + line[N][2] - cz * 3, 7); clearGround(X + line[N][0] - cx * 3, Z + line[N][2] - cz * 3, 6.6)
  // pool and mist
  const e = line[N], px = e[0] - cx * 2.9, pz = e[2] - cz * 2.9, py = Math.max(p.h(px, pz) + .8, p.h(e[0], e[2]) + .22); w.use('plain', '#5fb0b2', { v: 0 }); w.fl = [0, 0]; const m0 = w.vert(px, py, pz, 0, 1, 0, 0, 0); for (let j = 0; j <= 32; j++) { const a = j / 32 * TAU, R = 4.6 + .5 * Math.sin(a * 3); w.fl = [0, .55]; w.vert(px + Math.cos(a) * R, py, pz + Math.sin(a) * R, 0, 1, 0, 0, 0); if (j) w.idx.push(m0, m0 + j + 1, m0 + j) }
  for (let j = 0; j < 24; j++) { const a = j / 24 * TAU, R = 4.9 + r() * .7, x = px + Math.cos(a) * R, z = pz + Math.sin(a) * R; if (Math.hypot(x - e[0], z - e[2]) < 2.4) continue; const g = p.h(x, z), s = .8 + r() * .7; // stacked where the ground falls away, so the rim holds the water
    for (let y = Math.max(g, py - .25), k = 0; k < 3 && (k === 0 || y > g - .3); k++, y -= s * 1.15) { b.use('stone', ['#6b747c', '#7f8482', '#5f6973'][(j + k) % 3], { moss: k ? .3 : .2 }); b.blob(s * (1 + k * .15), s * .85, s * (1 + k * .15), x + Math.cos(a) * k * .35, y + (k ? 0 : .05), z + Math.sin(a) * k * .35, { d: 8, amp: .18, cuts: 12, ry: r() * 6 }) } if (j % 2) for (let k = 0; k < 3; k++) { const X1 = x + Math.cos(a) * 1.2 + r() - .5, Z1 = z + Math.sin(a) * 1.2 + r() - .5; p.l.card(X1, p.h(X1, Z1) - .05, Z1, .9 + r() * .6, 0, 1, 0, k ? L.fern : L.lavender, k ? mix3([.1, .3, .12], [.32, .52, .18], r()) : rgb('#7a63c8'), .16, true) } }
  for (const [t, s, n] of [[1, 2.6, 9], [.72, 1.6, 4], [.4, 1.5, 4]]) { const q = line[Math.round(t * N)]; steams.push([X + q[0], q[1] + .4, Z + q[2], s, n]) }
  p.use(px - cx * 5, py + .6, pz - cz * 5, 2.6, 'Stand in the spray', () => { ctx.audio.play('water'); ctx.ui.toast('Silver Thread. Anywhere in the west, look for the white line and you know which way you are facing.', { kind: 'info' }) }); p.finish()
}

/** Breadcrumbs: a low stone every few strides along each path, its band painted for the place ahead, its cap alight after dark. */
const TINT: Record<string, string> = { home: '#c0265a', village: '#e2a53c', pier: '#3f8a9a', greattree: '#4f8a4a', grove: '#5f6fb8', grotto: '#4fc0c0', stones: '#8a8f98', arches: '#b98a5a', overlook: '#d2543f', lavender: '#8f6fd0', springs: '#e88f7a', windmill: '#f0dcae', mushrooms: '#b5533c', blossom: '#ee9fc0', log: '#7d9a4a', falls: '#8fc8dc' }
function waymarks(ctx: Ctx) {
  const p = new Place(ctx, 'waymarks', 0, 0, 9505, 1e9, 1e9), b = p.b, put: [number, number][] = []
  for (const c of pathCurves) { const end = c[c.length - 1], dest = [...POIS].sort((a, q) => Math.hypot(a.x - end[0], a.z - end[1]) - Math.hypot(q.x - end[0], q.z - end[1]))[0], from = [...POIS].sort((a, q) => Math.hypot(a.x - c[0][0], a.z - c[0][1]) - Math.hypot(q.x - c[0][0], q.z - c[0][1]))[0]; let s = 12, side = 1
    for (let i = 1; i < c.length - 1; i++) { const dx = c[i + 1][0] - c[i - 1][0], dz = c[i + 1][1] - c[i - 1][1], l = Math.hypot(dx, dz); s += l / 2; if (s < 26) continue; const x = c[i][0] - dz / l * 2.5 * side, z = c[i][1] + dx / l * 2.5 * side
      if (waterAt(x, z) > -9 || heightAt(x, z) < .8 || pathDist(x, z) < 2.25 || POIS.some(q => Math.hypot(q.x - x, q.z - z) < (q.flatR ?? 12) * .8) || put.some(q => Math.hypot(q[0] - x, q[1] - z) < 17) || [...ctx.spaces.world.colliders].some(k => Math.hypot(k.x - x, k.z - z) < (k.kind === 'circle' ? k.r : Math.max(k.hx, k.hz)) + .7)) continue
      s = 0; side = -side; put.push([x, z]); const y = heightAt(x, z), face = Math.atan2(c[i][0] - x, c[i][1] - z), h = 1.2 + b.r() * .2; clearGround(x, z, 1.15); clearGround(x + (c[i][0] - x) * .45, z + (c[i][1] - z) * .45, .9); b.push(x, y, z, face, (b.r() - .5) * .12, (b.r() - .5) * .12); b.use('stone', ['#b8ad96', '#a8a18e', '#c3b79c'][put.length % 3], { moss: .1 }); b.box(.4, h + .4, .3, 0, h / 2 - .2, 0, 0, 0, 0, .06, .02, .84)
      for (const [e, q] of [[1, dest], [-1, from]] as const) { b.use('plain', TINT[q.id] ?? '#c0265a', { rough: .6 }); b.push(e * .07, h * (e > 0 ? .8 : .62), .15, 0, 0, 0); b.prism(e > 0 ? [[-.2, -.08], [.06, -.08], [.17, 0], [.06, .08], [-.2, .08]] : [[-.06, -.08], [.2, -.08], [.2, .08], [-.06, .08], [-.17, 0]], .035); b.pop() }
      b.use('glow', '#ffd08a', { em: -1.5, v: 0 }); b.blob(.12, .09, .1, 0, h + .02, 0, { d: 3, amp: .05 }); p.lamp(0, h + .12, 0, '#ffc070', .55, put.length % 2 ? .35 : 0); b.pop(); p.add({ kind: 'circle', x, z, r: .2 }); for (let k = 0; k < 4; k++) { const a = k * 1.6 + b.r(), X = x + Math.cos(a) * .28, Z = z + Math.sin(a) * .28; p.l.card(X, heightAt(X, Z) - .03, Z, .34 + b.r() * .22, 0, 1, 0, k % 2 ? L.grass : L.fern, mix3([.14, .34, .1], [.36, .54, .14], b.r()), .14, true) } } }
  p.finish()
}
export function beacons(ctx: Ctx) { belfry(ctx); landlocked(ctx); balloon(ctx); thread(ctx); waymarks(ctx) }
