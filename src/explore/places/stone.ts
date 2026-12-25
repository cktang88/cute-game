import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { pathDist } from '../../world/layout.ts'
import { Batch, type P3, Place, mix3, n3, rgb, spline } from '../kit.ts'
import * as A from '../arch.ts'
import { L, poolMat } from '../material.ts'
import { steams } from '../fx.ts'
import { removeShrubs } from '../../world/flora/scatter.ts'
import { tone } from '../sound.ts'
import { bench } from './home.ts'
import { found, reward } from '../state.ts'
export { found, reward }

/** A phrase to be played back. What is right so far stays lit; a repeat of the last note is forgiven; a wrong one lets the light go. */
export const phrase = (seq: number[]) => ({ n: 0, tap(i: number): 'right' | 'again' | 'wrong' | 'done' {
  if (this.n && i === seq[this.n - 1]) return 'again'
  if (i === seq[this.n]) { if (++this.n < seq.length) return 'right'; this.n = 0; return 'done' }
  this.n = i === seq[0] ? 1 : 0; return this.n ? 'right' : 'wrong' }, lit(i: number) { return seq.indexOf(i) >= 0 && seq.indexOf(i) < this.n } })
/** Faceted crystal, base at the point, leaning by tilt toward yaw. */
export function crystal(b: Batch, x: number, y: number, z: number, h: number, r: number, c: string, yaw = 0, tilt = 0, em = .75) {
  b.push(x, y, z, yaw, tilt); b.use('glow', c, { em, v: .12, rough: .12 }); const n = 6, tw = b.r(), off = (b.r() - .5) * r * .7, P = (i: number, Y: number, R: number): P3 => [Math.cos(tw + i / n * 6.2832) * R, Y, Math.sin(tw + i / n * 6.2832) * R]
  for (let i = 0; i < n; i++) { const k = .74 + ((i * 7) % 5) * .04; b.quad(P(i + 1, -.2, r * .7), P(i, -.2, r * .7), P(i, h * k, r), P(i + 1, h * (.74 + (((i + 1) % n * 7) % 5) * .04), r), undefined, .75 + ((i * 5) % 3) * .16); const a = P(i, h * k, r), c2 = P(i + 1, h * (.74 + (((i + 1) % n * 7) % 5) * .04), r); b.tri(c2, a, [off, h, off * .5]) }
  b.pop()
}
export function cluster(p: Place, x: number, y: number, z: number, s: number, cols: string[], light = 0) { const n = 7 + Math.floor(p.r() * 5); for (let i = 0; i < n; i++) { const a = i * 2.4 + p.r() * .5, k = i ? .25 + p.r() * .5 : 1, d = i ? s * (.18 + p.r() * .34) : 0; crystal(p.b, x + Math.sin(a) * d, y, z + Math.cos(a) * d, s * k * 1.5, s * .17 * (.5 + k * .6), cols[i % cols.length], a, i ? .25 + p.r() * .5 : p.r() * .1) } p.lamp(x, y + s * .7, z, cols[0], 2.4 * s, light, true) }

/** Glimmer Grotto: a chamber of leaning rock, open to the sky, with a pool and a hoard of crystals. Mouth faces the path, south-east. */
export function grotto(ctx: Ctx) {
  const p = new Place(ctx, 'grotto', -150, -146, 808, 320), b = p.b, G = 14, mouth = Math.atan2(32, 16) // angle in xz of the way in
  const cols = ['#5fe0d6', '#8f7bf0', '#f08ac8', '#7ab8ff']
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 17; i++) { const a = (i + ring * .5) / 17 * 6.2832, d = Math.abs(Math.atan2(Math.sin(a - mouth), Math.cos(a - mouth))); if (d < [.42, .36, .3][ring]) continue
    const R = [11, 12.8, 16][ring] + (p.r() - .5) * 1.2, s = [2.5, 3.5, 4.6][ring] * (.85 + p.r() * .35), h = [5.2, 8.2, 8][ring] * (.8 + p.r() * .45) * (d < .75 ? .92 : 1), x = Math.cos(a) * R, z = Math.sin(a) * R; if (pathDist(p.ox + x, p.oz + z) < s * .8 + 2.2) continue
    const lean = ring === 2 ? 0 : .95 - ring * .3; b.use('stone', ['#5a606c', '#66686c', '#4f5866', '#6e6a68'][Math.floor(p.r() * 4)], { moss: ring ? .5 : .32 }); b.blob(s, h, s * .9, x, G + h * .32 + (p.h(x, z) - G) * .4, z, { d: 9 - ring, amp: .2, f: 1.5, cuts: 15, ry: p.r() * 6, fn: v => { const t = Math.max(0, v.y / h); v.x -= Math.cos(a) * lean * t * t * 1.7; v.z -= Math.sin(a) * lean * t * t * 1.7 } }); if (ring < 2) p.solid(x, z, s * .86) }
  // the mouth: two leaning slabs and a capstone, wide enough for the path
  b.push(Math.cos(mouth) * 12, G, Math.sin(mouth) * 12, Math.PI / 2 - mouth); for (const s of [-1, 1]) { b.use('stone', '#575d68', { moss: .5 }); b.blob(1.6, 4.6, 1.9, s * 4.4, 2.6, 0, { d: 9, amp: .16, cuts: 14, fn: v => { v.x -= s * Math.max(0, v.y) * .3 } }); p.solid(s * 4.2, 0, 1.35) } for (const s of [-1, 1]) for (const [x, z, k] of [[3.1, 1.9, .8], [4.3, 2.5, .55], [5.6, 2.2, .95], [6.8, 1.6, .6]]) { const q = A.tp(p, s * x, 0, z), y = p.h(q[0], q[2]) - G; if (pathDist(p.ox + q[0], p.oz + q[2]) < 2.3) continue; cluster(p, s * x, y - .08, z, k, s > 0 ? ['#8f7bf0', '#b79cff', '#5fe0d6'] : ['#5fe0d6', '#7ab8ff', '#8f7bf0'], x === 3.1 ? 1.1 : 0) } b.use('stone', '#5f636b', { moss: .8 }); b.blob(5, 1.35, 2.2, 0, 6.9, 0, { d: 10, amp: .16, cuts: 12 })
  for (const s of [-1, 1]) { A.lantern(p, s * 2.35, 4.5, .9, .8, { hang: true }).always = true; A.skirt(p, s * 5, 1.2, 1.9, 13, { fern: .7, flowers: ['#8f7bf0', '#f0e6f2'], size: 1.1, keep: x => Math.abs(x) > 2.6 }); b.use('cloth', '#3a332c'); b.tube([[s * 2.35, 5, .9], [s * 2.35, 6.2, .7]], .015, 4, false) }
  for (let i = 0; i < 190; i++) { const x = (p.r() - .5) * 9.4, q = A.tp(p, x, 6.3 - p.r() * .4, 1.7 - p.r() * .6), ln = p.r() * (.7 + Math.pow(Math.abs(x) / 3.4, 2) * 2.6); for (let k = 0; k < 7; k++) p.l.card(q[0], q[1] - k / 7 * ln, q[2], .55, Math.cos(mouth), .4, Math.sin(mouth), L.ivy, mix3([.08, .24, .08], [.3, .5, .14], p.r()), .12, false, .5) } b.pop()
  // crystals: a big one to walk towards, then families round the walls
  const back = mouth + Math.PI; cluster(p, Math.cos(back) * 7, G - .1, Math.sin(back) * 7, 2.5, ['#5fe0d6', '#7ff0e0', '#58c8e8'], 1.8); p.solid(Math.cos(back) * 7, Math.sin(back) * 7, 1.6)
  for (let i = 0; i < 17; i++) { const a = mouth + .65 + i / 16 * (6.2832 - 1.3), d = Math.abs(Math.atan2(Math.sin(a - back), Math.cos(a - back))); if (d < .32) continue; const R = 8.3 + p.r() * 1.2, s = .55 + p.r() * 1, c = cols[Math.floor(i / 17 * 4)]; cluster(p, Math.cos(a) * R, G - .05, Math.sin(a) * R, s, [c, c, cols[(i + 1) % 4]], i % 3 ? 0 : 1); p.solid(Math.cos(a) * R, Math.sin(a) * R, s * .5) }
  for (let i = 0; i < 24; i++) { const a = mouth + .6 + p.r() * 5.1, R = 9.4 + p.r() * .8, y = G + 1.6 + p.r() * 3.6; crystal(b, Math.cos(a) * R, y, Math.sin(a) * R, .4 + p.r() * .9, .08 + p.r() * .1, cols[i % 4], Math.PI / 2 - a + Math.PI, 1 + p.r() * .5) }
  // still pool on the left, rimmed with stones; stepping stones across
  { const px = Math.cos(back - 1.15) * 4.9, pz = Math.sin(back - 1.15) * 4.9; pool(p, px, G + .1, pz, 2.6, '#1f8f96', .0); for (let i = 0; i < 21; i++) { const a = i / 21 * 6.2832, r = 2.65 + (p.r() - .5) * .35; A.rock(p, px + Math.cos(a) * r, pz + Math.sin(a) * r, .34 + p.r() * .26, { moss: .5, y: G }) } p.solid(px, pz, 2.2); for (let i = 0; i < 3; i++) cluster(p, px + (i - 1) * .9, G - .25, pz + (i % 2) * .8 - .4, .4, [cols[i]], 0) }
  // glow-moss and little mushrooms on the floor
  for (let i = 0; i < 120; i++) { const a = p.r() * 6.283, r = 3 + p.r() * 6, x = Math.cos(a) * r, z = Math.sin(a) * r; if (pathDist(p.ox + x, p.oz + z) < 1.4) continue; if (i % 3) p.l.card(x, G - .03, z, .5 + p.r() * .6, 0, 1, 0, L.fern, mix3([.06, .3, .2], [.2, .55, .3], p.r()), .08, true); else { b.use('glow', cols[i % 4], { em: .5 }); b.blob(.09, .05, .09, x, G + .13, z, { d: 1, amp: 0 }); b.use('plain', '#e0e6dc'); b.cyl(.02, .018, .13, x, G, z, 5, .004) } }
  // five crystals that ring: a keepsake waits for anyone who plays them low to high
  const notes = [0, 3, 5, 7, 10], tune = phrase([0, 1, 2, 3, 4]), sung: { v: number; m: THREE.MeshStandardMaterial; l: { on: number }; c: number[] }[] = []; let play = -1, wait = 0
  const ring = (i: number, vol: number) => { sung[i].v = 1.5; tone(ctx, 330 * Math.pow(2, notes[i] / 12), 2.6, vol) }
  notes.forEach((_, i) => { const a = back + 1.05 + i * .3, x = Math.cos(a) * 6.4, z = Math.sin(a) * 6.4, h = 2.1 - i * .3, q = new Batch(880 + i), m = uberClone(); crystal(q, x, G - .05, z, h, .19, cols[i % 4], a, 0, .55); p.attach(q.mesh(m)); const l = p.lamp(x, G + h * .7, z, cols[i % 4], 1.5, 0, true); sung.push({ v: 0, m, l, c: rgb(cols[i % 4]) })
    p.use(x * .93, G + .6, z * .93, 1.9, 'Tap the crystal', () => { play = -1; ring(i, .6); const k = tune.tap(i)
      if (k === 'done') { sung.forEach(o => o.v = 3); if (!reward(ctx, 'grotto', 'ks-hum', p.world(x, G + 1, z), 'The chord hangs about for a while, pleased with itself.')) ctx.ui.toast('It remembers you.', { kind: 'info' }) }
      else if (k === 'wrong') { sung.forEach((o, n) => { if (n !== i) o.v = 0 }); setTimeout(() => tone(ctx, 165, 1.2, .25, 'stone'), 260); ctx.ui.toast('The others go dark. Perhaps from the deepest one up.', { kind: 'info' }) } }, .1) }) // level with a gem seam (one stands 1.1 m away), so the nearer one in front wins
  // the great crystal knows how it goes
  p.use(Math.cos(back) * 5, G + .8, Math.sin(back) * 5, 1.9, () => play < 0 ? 'Listen to the great crystal' : null, () => { play = 0; wait = .35; tune.n = 0; sung.forEach(o => o.v = 0) })
  p.movers.push((_, dt) => { if (play >= 0 && (wait -= dt) <= 0) { if (play < 5) { ring(play++, .4); wait = .8 } else play = -1 }
    sung.forEach((o, i) => { const hold = tune.lit(i) || found.has('grotto') ? .55 : 0; o.v = Math.max(hold, o.v - dt * 1.1); o.m.emissive.setRGB(o.c[0] * o.v * 1.3, o.c[1] * o.v * 1.3, o.c[2] * o.v * 1.3); o.l.on = .25 + o.v }) })
  p.use(0, G + 1, 0, .1, '', () => {}); steams.push([p.ox - 3, G, p.oz - 3, 5, 6])
  p.finish(); return p
}
export function pool(p: Place, x: number, y: number, z: number, r: number, c: string, foam = .5, wob = .1) { const w = p.w; w.push(x, y, z); w.fl = [0, 0]; w.use('plain', c, { v: 0 }); const m = w.vert(0, 0, 0, 0, 1, 0, 0, 0), n = 26; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, R = r * (1 + wob * n3(Math.cos(a) * 1.5 + x, 0, Math.sin(a) * 1.5 + z)); w.fl = [0, 0]; w.vert(Math.cos(a) * R * .8, 0, -Math.sin(a) * R * .8, 0, 1, 0, 0, 0); w.fl = [0, foam]; w.vert(Math.cos(a) * R, 0, -Math.sin(a) * R, 0, 1, 0, 0, 0); if (i) { const k = m + i * 2; w.idx.push(m, k - 1, k + 1, k - 1, k, k + 2, k - 1, k + 2, k + 1) } } w.pop(); w.fl = [0, 0] }

/** Eight stones and a fallen ninth. They glow and hum from dusk; the wind plays them in an order, and will take a hint back. */
export function stones(ctx: Ctx) {
  const p = new Place(ctx, 'stones', -36, -182, 909, 420), b = p.b, G = 13, N = 9, R = 9.4, glyph: [number, number, number][] = [], freq = [0, 2, 4, 7, 9, 12, 14, 16].map(n => 110 * Math.pow(2, n / 12))
  let k = 0; const pulses: { mesh: THREE.Mesh; v: number; x: number; z: number }[] = []
  for (let i = 0; i < N; i++) { const a = i / N * 6.2832 + .18, x = Math.cos(a) * R, z = Math.sin(a) * R; if (pathDist(p.ox + x, p.oz + z) < 3) continue
    const h = 3.1 + ((i * .618) % 1) * 2, w = .72 + p.r() * .25, fallen = i === 6, yaw = -a - Math.PI / 2
    b.push(x, G - .1, z, yaw + Math.PI, fallen ? 1.38 : (p.r() - .5) * .16, (p.r() - .5) * .14); b.use('stone', A.GREYSTONE[i % 5], { moss: .34 }); b.blob(w, h * .56, .42, 0, h * .46, fallen ? -.35 : 0, { d: 8, amp: .1, f: 1.6, cuts: 11, fn: v => { v.x *= 1 - .16 * v.y / h; if (Math.abs(v.z) > .34) v.z = Math.sign(v.z) * .34 } })
    // spiral and tally marks cut into the inner face
    if (!fallen) { const g = new Place(ctx, 'rune' + i, 0, 0, 1, 1); places_pop(); const q = g.b, sp: P3[] = [], cy = h * .62; q.m.copy(b.m); for (let s = 0; s <= 42; s++) { const t = s / 42, an = t * 15 + i, r = .06 + t * .3; sp.push([Math.cos(an) * r, cy + Math.sin(an) * r, .375]) } q.use('glow', '#8fe8e0', { em: -.9, v: 0 }); q.tube(sp, .017, 4, false); for (let s = 0; s < 2 + i % 4; s++) q.box(.03, .2, .02, -.2 + s * .12, h * .32, .37, 0, 0, .1); q.tube([[-.3, h * .24, .37], [.3, h * .25, .37]], .012, 4, false); const mat = (uberClone()), m = new THREE.Mesh(q.geometry(), mat); p.attach(m); pulses.push({ mesh: m, v: 0, x: p.ox + x, z: p.oz + z }); glyph.push([x, z, k]); const id = k++; p.lamp(0, cy, .6, '#8fe8e0', 1.6, id % 2 ? 0 : .7)
      p.use(0, 1, .7, 1.9, 'Strike the stone', () => strike(id, true)) }
    b.pop(); p.solid(x, z, .8, G - 1, fallen ? G + 1 : 99); A.skirt(p, x, z, .95, 7, { size: .55, flowers: ['#b8a6e8', '#f0e6f2'] }) }
  // low altar, off the path, with a dish for offerings
  { const x = -3.6, z = -4; b.use('stone', '#9da09a', { moss: .45 }); b.blob(1.25, .42, .85, x, G + .3, z, { d: 6, cuts: 9, amp: .08 }); b.use('stone', '#7f8685', { moss: .2 }); b.lathe([[0, .02], [.26, .02], [.34, .12], [.3, .13], [.22, .06], [0, .06]], x, G + .6, z, 14); p.solid(x, z, .95) }
  const seq = [2, 0, 4, 1, 5].map(q => q % Math.max(1, k)); let t = 4, at = -1; const tune = phrase(seq); const near = () => Math.hypot(ctx.player.position.x - p.ox, ctx.player.position.z - p.oz)
  function strike(i: number, byHand: boolean) { pulses[i].v = 1; tone(ctx, freq[i], 4.5, byHand ? .55 : .22 * Math.max(0, 1 - near() / 45), 'stone'); if (byHand) { t = 14; at = -1; const k = tune.tap(i); if (k === 'wrong') { pulses.forEach((q, n) => { if (n !== i) q.v = 0 }); setTimeout(() => tone(ctx, 73, 2, .3, 'stone'), 350) } if (k === 'done' && !found.has('stones')) { pulses.forEach(q => q.v = 1.6); reward(ctx, 'stones', 'ks-pebble', p.world(-3.6, G + .9, -4), 'All of them at once, and then the wind, sounding surprised.'); ctx.inventory.add('moonstone', 1, p.world(-3.6, G + .9, -4)) } } }
  p.movers.push((_, dt, d) => { if (d < 60) { t -= dt; if (t <= 0) { at++; if (at >= seq.length) { at = -1; t = 11 } else { if (!at) tune.n = 0; strike(seq[at], false); t = 1.15 } } } for (let i = 0; i < pulses.length; i++) { const q = pulses[i]; q.v = Math.max(tune.lit(i) ? .5 : 0, q.v - dt * .55); (q.mesh.material as THREE.MeshStandardMaterial).emissive.setRGB(.25 * q.v, .95 * q.v, .9 * q.v) } })
  for (let i = 0; i < 60; i++) { const a = p.r() * 6.283, r = 10 + p.r() * 7, x = Math.cos(a) * r, z = Math.sin(a) * r; if (pathDist(p.ox + x, p.oz + z) < 2) continue; if (i % 5 === 0) A.rock(p, x, z, .35 + p.r() * .5, { moss: .5 }); else p.l.card(x, p.h(x, z) - .04, z, .7 + p.r() * .5, 0, 1, 0, i % 3 ? L.grass : L.lavender, i % 3 ? [.2, .34, .08] : [.62, .5, .85], .2, true) }
  p.finish(); return p
}
import { places, } from '../kit.ts'
import { uber } from '../material.ts'
const places_pop = () => { places.pop() }
const uberClone = () => { const m = uber.clone(); m.onBeforeCompile = uber.onBeforeCompile; m.customProgramCacheKey = uber.customProgramCacheKey; m.emissive = new THREE.Color(0, 0, 0); return m }

/** Broken Aqueduct: the arcade strides across the path, loses two bays, and picks itself up again. Three sluices, one dry fountain. */
export function aqueduct(ctx: Ctx) {
  const p = new Place(ctx, 'arches', 26, -128, 1010, 420), b = p.b, H = 10.2, BAY = 7.6, cx = -9.5, cz = -7.3, yaw = Math.atan2(-.8, -.6) // runs square to the path from the stones
  const cols = ['#c2ad82', '#cdb98e', '#b39f78', '#b9aa88', '#a89a7c', '#c7b58f']
  b.push(cx, 0, cz, yaw); const g0 = p.h(cx, cz), bays: [number, number][] = [[-3, 1], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, .55], [4, .45]] // index, completeness
  const ground = (x: number, z: number) => { const v = A.tp(p, x, 0, z); return p.h(v[0], v[2]) }
  const T = g0 + H, D = 1.5, pierW = 1.9
  const has = new Set<number>(); for (const [i, f] of bays) { has.add(i); if (f > .6) has.add(i + 1) }
  // piers sit at bay edges; bay 0 straddles the path
  for (const i of has) { const x = (i - .5) * BAY, gy = ground(x, 0) - .6, top = i === 2 || i === 4 ? T - (i === 2 ? 1.2 : 4.6) : T - 3.1, cut = (X: number, Y: number) => i === 4 ? Y < top - gy - 1.2 * Math.abs(n3(X * 1.3, 5, 1)) - Math.max(0, X - .8) * 1.2 : true
    for (const s of [1, -1]) { b.push(s > 0 ? x - pierW / 2 : x + pierW / 2, gy, s * D, s > 0 ? 0 : Math.PI); A.blocks(b, pierW, top - gy, { cols, course: .52, len: .95, depth: .5, moss: .28, keep: (X, Y) => cut(s > 0 ? X : pierW - X, Y) }); b.pop() } for (const s of [1, -1]) { b.push(x + s * pierW / 2, gy, s * D, s * Math.PI / 2); A.blocks(b, D * 2, top - gy, { cols, course: .52, len: 1, depth: .5, moss: .3, keep: (X, Y) => cut(s > 0 ? 1.6 : 0, Y) && X > 0 }); b.pop() }
    b.use('ashlar', '#8f8266', { moss: .3 }); b.box(pierW - .7, top - gy - (i === 4 ? 2 : .1), D * 2 - .7, x, gy + (top - gy - (i === 4 ? 2 : .1)) / 2, 0); if (i !== 4) { b.use('stone', '#cdbb93', { moss: .5 }); b.box(pierW + .4, .3, D * 2 + .4, x, T - 3.15, 0, 0, 0, 0, .06, .015) } b.use('stone', '#b3a27d', { moss: .5 }); b.box(pierW + .55, .7, D * 2 + .5, x, gy + .75, 0, 0, 0, 0, .08, .02); p.wall(x, 0, pierW / 2 + .1, D + .1) }
  // arches
  const r = (BAY - pierW) / 2, sy = T - 3
  for (const [i, f] of bays) { const x = i * BAY, n = 15; for (const s of [1, -1]) { b.push(x, sy, s * D, s > 0 ? 0 : Math.PI)
      for (let k = 0; k < n; k++) { const t = (k + .5) / n, a = t * Math.PI, tt = s > 0 ? 1 - t : t; if (tt > f && tt > .16) continue; b.use('stone', cols[k % 6], { moss: .2 }); b.push(Math.cos(a) * (r + .32), Math.sin(a) * (r + .32) * .92, -.3, 0, 0, a); b.box(k === n >> 1 ? .86 : .68, Math.PI * r / n * .99, .72, 0, 0, 0, 0, 0, 0, .045, .014); b.pop() }
      b.push(-BAY / 2, 0, 0); A.blocks(b, BAY, 3.4, { cols, course: .46, len: .9, depth: .45, moss: .26, keep: (X, Y) => { const q = X - BAY / 2, wx = s > 0 ? X / BAY : 1 - X / BAY; if (wx > f + .1 * n3(Y * 2, i, 3) - (f < 1 ? Y * .07 : 0)) return false; return q * q + (Y / .92) ** 2 > (r + .72) ** 2 } }); b.pop(); b.pop() }
    b.use('ashlar', '#a2936f', { moss: .1 }); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI, a2 = (k + 1) / 14 * Math.PI, P = (q: number, z: number): P3 => [x - Math.cos(q) * r, sy + Math.sin(q) * r * .92, z]; if (1 && (k + 1) / 14 > f && k > 1) break; b.quad(P(a, D - .1), P(a, -D + .1), P(a2, -D + .1), P(a2, D - .1), [0, a * r, D * 2, a * r, D * 2, a2 * r, 0, a2 * r]) }
    if (f === 1) { b.use('stone', '#cdbb93', { moss: .55 }); for (let q = 0; q < 8; q++) { const X = x - BAY / 2 + (q + .5) * BAY / 8; for (const s of [1, -1]) { b.box(BAY / 8 - .02, .28, .62, X, T + .5, s * (D + .02), 0, 0, 0, .05, .015); if (n3(X * .9, 7, s * 3) > -.35) b.box(BAY / 8 - .02, .62, .42, X, T + .94, s * (D - .15), 0, 0, 0, .05, .02) } } b.use('stone', '#9c8e6e', { moss: .6 }); b.box(BAY, .3, D * 2 - .4, x, T + .42, 0) } }
  // what fell
  for (let i = 0; i < 46; i++) { const x = BAY * 2.4 + (p.r() - .3) * 11, z = (p.r() - .5) * 9, s = .4 + p.r() * .75, v = A.tp(p, x, 0, z); if (pathDist(p.ox + v[0], p.oz + v[2]) < 2.7) continue; b.use('stone', cols[i % 6], { moss: .5 }); b.box(s * 1.3, s * .8, s, x, ground(x, z) + s * .2, z, p.r() * 6, (p.r() - .5) * .8, (p.r() - .5) * .8, .06, .03); if (s > .75) p.solid(x, z, s * .6, -99, ground(x, z) + s * .6) }
  // ivy: thick at the break, trailing from the channel
  for (const s of [1, -1]) { b.push(s > 0 ? -3.5 * BAY : 2 * BAY, g0 - .5, s * D, s > 0 ? 0 : Math.PI); const W = 5.5 * BAY; A.climb(p, 0, 0, W, H + 1.6, 13, (u, v) => { const X = (s > 0 ? u : 1 - u) * W / BAY, f = X - Math.floor(X), pier = f < .14 || f > .86 ? 1 : 0, high = v > .74 ? 1 : 0; return Math.max(0, (pier * (1.05 - v * .8) + high * (.75 - (1 - v) * 1.4)) * (.35 + n3(X * 1.7, v * 4, s * 5) * 1.3)) }, { size: .62 }); b.pop() }
  for (let i = 0; i < 70; i++) { const x = -3.4 * BAY + p.r() * 5.2 * BAY, s = p.r() < .5 ? 1 : -1, ln = .8 + p.r() * 3.4, q = A.tp(p, x, T + .4, s * (D + .3)); for (let k = 0; k < 7; k++) p.l.card(q[0], q[1] - k / 7 * ln, q[2], .5, 0, .4, 0, L.ivy, mix3([.06, .2, .07], [.28, .48, .13], p.r()), .14) }
  // water still runs in the good half, and slips out of the crack
  { const w = p.w; w.push(cx, 0, cz, yaw); w.use('plain', '#4fa9a8', { v: 0 }); w.fl = [0, .2]; w.quad([-3.5 * BAY, T + .72, D - .4], [1.5 * BAY, T + .72, D - .4], [1.5 * BAY, T + .72, -D + .4], [-3.5 * BAY, T + .72, -D + .4]); const fx = 1.62 * BAY, gy = ground(fx, D + .6); for (let i = 0; i < 9; i++) { const t = i / 9, t2 = (i + 1) / 9, Y = (q: number) => T + .72 - q * q * (T + .7 - gy), Z = (q: number) => D + .1 + q * .9, wd = (q: number) => .34 + q * .3; w.fl = [1, t * .5]; const a = w.vert(fx - wd(t), Y(t), Z(t), 0, .2, 1, 0, Y(t)), b1 = w.vert(fx + wd(t), Y(t), Z(t), 0, .2, 1, 1, Y(t)), c = w.vert(fx + wd(t2), Y(t2), Z(t2), 0, .2, 1, 1, Y(t2)), d = w.vert(fx - wd(t2), Y(t2), Z(t2), 0, .2, 1, 0, Y(t2)); w.idx.push(a, b1, c, a, c, d) } w.pop(); w.fl = [0, 0]; const q = A.tp(p, fx, gy + .12, D + 1.1); pool(p, q[0], q[1], q[2], 1.5, '#4fb0aa', 1); steams.push([p.ox + q[0], q[1], p.oz + q[2], .6, 3]); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; A.rock(p, q[0] + Math.cos(a) * 1.6, q[2] + Math.sin(a) * 1.6, .35 + p.r() * .3, { solid: false, moss: .7 }) } p.solid(fx, D + 1.1, 1.2) }
  b.pop()
  // the fountain and its three sluice wheels
  const fx = 6.2, fz = 7.2, fy = p.h(fx, fz); b.push(fx, fy, fz); for (let q = 0; q < 2; q++) for (let k = 0; k < 14; k++) { const a = (k + q * .5) / 14 * 6.2832; b.use('stone', cols[(k + q) % 6], { moss: .4 }); b.push(0, .14 + q * .3, 0, -a); b.box(.36, .29, .94, 2.05, 0, 0, 0, 0, 0, .045, .014); b.pop() } b.use('stone', '#b9aa88', { moss: .3 }); b.lathe([[0, 0], [1.95, 0], [1.95, .1], [0, .1]], 0, 0, 0, 24); b.lathe([[.42, 0], [.32, .3], [.2, .9], [.22, 1.2], [.9, 1.45], [1, 1.62], [.92, 1.64], [.6, 1.5], [.16, 1.5], [.13, 2], [.4, 2.16], [.44, 2.28], [.1, 2.24], [0, 2.4]], 0, 0, 0, 20, .02); b.pop(); p.solid(fx, fz, 2.25)
  const water = new Place(ctx, 'fountainwater', p.ox, p.oz, 1, 200), ww = water.w; pool(water, fx, fy + .48, fz, 1.9, '#4fb0b4', .35, 0); pool(water, fx, fy + 1.6, fz, .9, '#6cc4c4', .5, 0); ww.push(fx, fy, fz); for (const [r0, y0, r1, y1] of [[.95, 1.62, 1.35, .5], [.42, 2.27, .7, 1.62]]) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, a2 = (i + 1) / 26 * 6.2832, P = (q: number, t: number): P3 => { const R = r0 + (r1 - r0) * Math.sqrt(t); return [Math.cos(q) * R, y0 + (y1 - y0) * t, Math.sin(q) * R] }; for (let j = 0; j < 4; j++) { const t = j / 4, t2 = t + .25; ww.fl = [1, .25 * t2]; const k = ww.pos.length / 3; for (const [q, u] of [[a, t], [a2, t], [a2, t2], [a, t2]] as const) { const v = P(q, u); ww.vert(v[0], v[1], v[2], Math.cos(q), .2, Math.sin(q), q * r0, v[1]) } ww.idx.push(k, k + 1, k + 2, k, k + 2, k + 3) } } ww.pop(); water.finish(); water.group.visible = false; water.far = 0
  // each a tall painted gate in a frame: up, and water leaps out into its trough; down, and it is shut and dry. Readable from the path.
  const want = [1, 0, 1], gates = [0, 1, 1], name = ['left', 'middle', 'right'], SY = .4636, lifts: { gate: THREE.Group; wheel: THREE.Group; jet: THREE.Mesh; y: number; k: number }[] = []
  gates.forEach((_, i) => { const x = fx - 5.6 + i * 1.62, z = fz + 2.8 - i * .81, y = p.h(x, z); b.push(x, y, z, SY)
    for (const e of [-1, 1]) for (let k = 0; k < 4; k++) { b.use('stone', cols[(i * 3 + k + (e > 0 ? 1 : 0)) % 6], { moss: .28 }); b.box(.3 - k * .012, .31, .66, e * .52, -.05 + k * .3, 0, (b.r() - .5) * .08, 0, 0, .05, .02) }
    b.use('stone', '#a89a7c', { moss: .4 }); b.box(1.3, 1.1, .22, 0, .42, -.4, 0, 0, 0, .05, .02); b.box(.8, .3, .6, 0, .05, 0, 0, 0, 0, .03, .01); b.use('plain', '#2b2f2c', { v: 0 }); b.box(.74, .72, .02, 0, .58, -.27)
    for (const e of [-1, 1]) { b.use('wood', '#6b503a', { moss: .12 }); b.box(.13, 1.75, .16, e * .47, 1.75, .06, 0, 0, 0, .015) } b.box(1.3, .16, .24, 0, 2.62, .06, 0, 0, 0, .02); b.use('plain', '#f1e6cc', { rough: .6 }); for (let k = 0; k <= i; k++) b.box(.05, .24, .02, -.52 - i * .045 + k * .09, .72, .345)
    b.use('stone', '#b9aa88', { moss: .35 }); b.box(1.02, .8, 1.36, 0, -.31, 1.02, 0, 0, 0, .03, .01); for (const e of [-1, 1]) b.box(.16, .3, 1.36, e * .47, .1, 1, 0, 0, 0, .04, .015); b.box(1.1, .3, .16, 0, .1, 1.68, 0, 0, 0, .04, .015)
    const g = new Batch(1040 + i); g.use('wood', '#c4472f', { v: .05, rough: .5 }); for (let k = 0; k < 4; k++) g.box(.195, .84, .07, -.3 + k * .2, .42, 0, 0, 0, 0, .012); g.use('plain', '#f1e6cc', { rough: .55 }); g.box(.8, .12, .09, 0, .16, 0, 0, 0, 0, .012); g.box(.8, .12, .09, 0, .68, 0, 0, 0, 0, .012); g.use('metal', '#34363c'); g.beam([0, .8, 0], [0, 1.75, 0], .05, .05)
    const h = new Batch(1050 + i); h.use('metal', '#a85a3a'); h.tube(Array.from({ length: 25 }, (_, k) => [Math.cos(k / 24 * 6.2832) * .27, Math.sin(k / 24 * 6.2832) * .27, 0] as P3), .032, 6, false); for (let k = 0; k < 2; k++) h.beam([Math.cos(k * 1.571) * .27, Math.sin(k * 1.571) * .27, 0], [-Math.cos(k * 1.571) * .27, -Math.sin(k * 1.571) * .27, 0], .035, .035); h.use('wood', '#f1e6cc'); h.cyl(.03, .03, .13, .27, 0, .02, 8)
    const j = new Batch(1060 + i); j.water = true; j.use('plain', '#8fd0d4', { v: 0 }); const n = 12; for (let k = 0; k <= n; k++) for (let c = 0; c <= 4; c++) { const t = k / n, u = c / 2 - 1; j.fl = [1, .25 + .7 * t * t]; j.vert(u * (.35 + .06 * t), .52 + .03 * (1 - u * u) - t * t * .36, -.2 + t * 1.15, 0, 1, .4, u * .4, t * 1.3) } for (let k = 0; k < n; k++) for (let c = 0; c < 4; c++) { const a = k * 5 + c; j.idx.push(a, a + 5, a + 1, a + 1, a + 5, a + 6) } j.fl = [0, .8]; j.quad([-.39, .19, 1.6], [.39, .19, 1.6], [.39, .19, .4], [-.39, .19, .4])
    const at = (m: THREE.Mesh, X: number, Y: number, Z: number) => { const q = new THREE.Group(), v = A.tp(p, X, Y, Z); q.add(m); q.position.set(v[0], v[1], v[2]); q.rotation.order = 'YXZ'; q.rotation.y = SY; p.attach(q); return q }
    const gate = at(g.mesh(uber), 0, .2, .08), wheel = at(h.mesh(uber), .72, 1.05, .4), jm = j.mesh(poolMat, false); at(jm, 0, 0, 0); lifts.push({ gate, wheel, jet: jm, y: gate.position.y, k: gates[i] }); b.use('metal', '#34363c'); b.beam([.72, 1.05, .1], [.72, 1.05, .4], .05, .05)
    b.pop(); p.solid(x, z, .62)
    p.use(x + Math.sin(SY) * .5, y + 1, z + Math.cos(SY) * .5, 1.5, () => found.has('fountain') ? null : `${gates[i] ? 'Lower' : 'Raise'} the ${name[i]} sluice gate`, () => { gates[i] ^= 1; ctx.audio.play('ui-click', { pitch: .5 }); if (gates[i]) ctx.audio.play('water'); tone(ctx, 90 + i * 20, .8, .25, 'stone'); const good = gates.every((v, k) => v === want[k]); if (good) { water.far = 200; reward(ctx, 'fountain', 'ks-spout', p.world(fx, fy + 2, fz), 'Something gurgles, coughs up a leaf, and remembers how.') } else ctx.ui.toast(gates[i] ? `The ${name[i]} gate goes up and the water comes through.` : `The ${name[i]} gate drops. The water stops.`, { kind: 'info' }) }) })
  removeShrubs(p.ox + fx - 1, p.oz + fz + 4, 7); removeShrubs(p.ox + fx + 1, p.oz + fz + 11, 5.5)
  // the clue, scratched where you would sit to have lunch
  b.push(fx + 1.6, p.h(fx + 1.6, fz + 4.6), fz + 4.6, Math.PI - .2); bench(p, '#8a8468'); b.pop(); p.use(fx + 1.6, fy + .6, fz + 4.6, 1.9, 'Read the scratches on the bench', () => ctx.ui.toast('"Outer two open, middle one shut. HOW is this hard. - T."', { kind: 'info' })); p.seat(fx + 1.6, fy + .5, fz + 4.6, Math.PI - .2)
  p.movers.push((_, dt) => { if (found.has('fountain')) { want.forEach((v, i) => gates[i] = v); if (!water.far) water.far = 200 }
    lifts.forEach((g, i) => { g.k += (gates[i] - g.k) * Math.min(1, dt * 3); g.gate.position.y = g.y + g.k * .98; g.wheel.rotation.z = g.k * 5; g.jet.visible = g.k > .3; g.jet.scale.set(1, 1, Math.min(1, g.k * 1.05)) }) })
  for (const [x, z] of [[-5.6, -1.4], [3.6, -5.2]] as const) if (pathDist(p.ox + x, p.oz + z) > 1.9) A.lampPost(p, x, p.h(x, z), z, 2.9)
  A.skirt(p, fx, fz, 2.9, 26, { flowers: ['#f0e6f2', '#d86aa0', '#7a63c8'], size: .6 })
  p.finish(); return p
}

/** Veil Falls: the water itself belongs to the world stream. A viewing deck, a wet staircase of stones, and a bench that is always damp. */
export function falls(ctx: Ctx) {
  const p = new Place(ctx, 'falls', 128, -112, 1111, 380), b = p.b
  // deck on the near shore, reached from the path's end at (146,-92)
  const dx = 15, dz = 14.5, y = Math.max(1.6, p.h(dx, dz) + .5); b.push(dx, 0, dz, .72); for (let i = 0; i < 22; i++) { b.use('wood', ['#9d8b70', '#8b7c66', '#ab9a7c'][i % 3], { moss: .3, v: .1 }); b.box(5.6, .09, .25, 0, y, -2.8 + i * .265, (b.r() - .5) * .02, 0, 0, .02) } for (const x of [-2.6, 0, 2.6]) for (const z of [-2.5, 2.7]) { b.use('bark', '#6a5a48', { moss: .4 }); const g = A.tp(p, x, 0, z), gy = p.h(g[0], g[2]); b.cyl(.15, .14, y - gy + .9, x, gy - .9, z, 8) } for (const [x0, z0, x1, z1] of [[-2.7, -2.7, 2.7, -2.7], [-2.7, -2.7, -2.7, 2.6], [2.7, -2.7, 2.7, .6]]) { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / .9); for (let i = 0; i <= n; i++) { b.use('wood', '#7f6d56', { moss: .3 }); b.box(.09, .95, .09, x0 + (x1 - x0) * i / n, y + .5, z0 + (z1 - z0) * i / n, 0, 0, 0, .02) } for (const q of [.55, .95]) b.beam([x0, y + q, z0], [x1, y + q, z1], .07, .09); p.wall((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2 + .06, Math.abs(z1 - z0) / 2 + .06, 0, y - .3, y + 2) }
  p.deck(0, 0, 2.8, 2.95, y + .05); b.push(1.4, y + .05, -1.4, .2); b.pop(); b.use('wood', '#8fa79a', { moss: .2 }); b.box(1.8, .07, .5, -.6, y + .5, -.4, 0, 0, 0, .02); for (const s of [-1, 1]) b.box(.1, .45, .4, -.6 + s * .7, y + .26, -.4); p.seat(-.6, y + .56, -.4, Math.PI, 'Sit and listen'); A.lantern(p, -2.7, y + 1, 2.6, .9); A.lantern(p, 2.7, y + 1, .6, .9); for (const s of [-.9, .9]) { b.use('wood', '#8b7c66', { moss: .3 }); } for (let i = 0; i < 4; i++) b.box(1.9, .12, .42, .4, y - .1 - i * .17, 3.1 + i * .4, 0, 0, 0, .03); p.deck(.4, 3.7, .95, .85, (_, z) => y - (z + .85) * .4); b.pop()
  for (let i = 0; i < 44; i++) { const a = p.r() * 6.283, r = 6 + p.r() * 17, x = Math.cos(a) * r, z = Math.sin(a) * r, h = p.h(x, z); if (h > 9 || pathDist(p.ox + x, p.oz + z) < 3 || Math.hypot(x - dx, z - dz) < 5) continue; A.rock(p, x, z, .7 + p.r() * 1.9, { moss: .6 }) }
  for (let i = 0; i < 130; i++) { const a = p.r() * 6.283, r = 6 + p.r() * 18, x = Math.cos(a) * r, z = Math.sin(a) * r, h = p.h(x, z); if (h < .7 || h > 10 || pathDist(p.ox + x, p.oz + z) < 2 || Math.hypot(x - dx, z - dz) < 4) continue; for (let k = 0; k < 3; k++) p.l.card(x, h - .05, z, 1 + p.r() * .9, 0, 1, 0, L.fern, mix3([.03, .2, .09], [.2, .46, .13], p.r()), .2, true) }
  void rgb; void spline; p.finish(); return p
}
