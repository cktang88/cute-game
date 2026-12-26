import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { BRIDGE, heightAt } from '../../world/layout.ts'
import { Batch, type P3, Place, lamp, lamps, places, rgb, sag, spline } from '../kit.ts'
import * as A from '../arch.ts'
import { L, uber } from '../material.ts'
import { dropLod } from '../lod.ts'
import { glows } from '../fx.ts'
import { rodSpots } from '../../fish/spots.ts'

/** The rowing boat's parts, for src/play/boat.ts: hull, two oars (blade along +z), the rope she is tied up with, her lantern, and where she lies. */
export const rowing = {} as { group: THREE.Group; oars: THREE.Mesh[]; rope: THREE.Mesh; lamp: import('../kit.ts').Lamp; x: number; z: number; r: number }
/** Humpbacked stone bridge with two arches, lanterns and a fisherman's stool. Built along local x, turned to follow the path. */
export function bridge(ctx: Ctx) {
  const p = new Place(ctx, 'bridge', BRIDGE.x, BRIDGE.z, 303, 360), b = p.b
  // The path crosses from (34,93.5) to (54,100.6): follow it.
  const yaw = -Math.atan2(100.4 - 92.6, 53.5 - 32.5), LEN = 25, HW = 1.75
  const c = Math.cos(yaw), s = Math.sin(yaw), end = (e: number) => heightAt(BRIDGE.x + c * e, BRIDGE.z - s * e)
  const y0 = Math.max(1.2, end(-LEN / 2)), y1 = Math.max(1.2, end(LEN / 2)), CR = 3.55
  const deck = (x: number) => { const t = Math.min(1, Math.max(0, x / LEN + .5)), base = y0 + (y1 - y0) * t; return base + (CR - (y0 + y1) / 2) * Math.pow(Math.sin(t * Math.PI), 1.35) + .06 }
  b.push(0, 0, 0, yaw)
  // arches: voussoirs, then spandrel blocks above them
  const arches: [number, number, number][] = [[0, 4.1, -.3], [-7.1, 1.55, .1], [7.1, 1.55, .1]] // centre x, radius, springing y
  const under = (x: number, y: number, pad = 0) => arches.some(([ax, r, sy]) => { const dx = x - ax, dy = Math.max(0, y - sy) * (r > 2 ? 1.42 : 1.1); return Math.abs(dx) < r + pad && (y < sy ? Math.abs(dx) < r + pad : dx * dx + dy * dy < (r + pad) ** 2) })
  for (const sd of [1, -1]) {
    b.push(0, 0, sd * HW, sd > 0 ? 0 : Math.PI)
    for (const [ax, r, sy] of arches) { const n = Math.round(r * 4.4) | 1, k = r > 2 ? 1 / 1.42 : 1 / 1.1; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI, X = (sd > 0 ? 1 : -1) * ax + Math.cos(a) * (r + .26), Y = sy + Math.sin(a) * (r + .26) * k; b.use('stone', A.STONE[Math.floor(b.r() * 6)], { moss: .22 }); b.push(X, Y, .05, 0, 0, Math.atan2(Math.sin(a), Math.cos(a) * k)); b.box(i === n >> 1 ? .78 : .56, Math.PI * r / n * (.92 + .15 * k), .5, 0, 0, -.12, 0, 0, 0, .04, .014); b.pop() } }
    for (let Y = -2.2; Y < 5;) { const h = .36 + b.r() * .1; for (let X = -LEN / 2; X < LEN / 2;) { const l = .5 + b.r() * .55, mx = X + l / 2, top = deck(sd > 0 ? mx : -mx) - .06; if (Y + h * .6 < top && !under(sd > 0 ? mx : -mx, Y + h / 2, .55) && Y + h > heightAt(BRIDGE.x + c * mx * sd, BRIDGE.z - s * mx * sd) - .6) { const hh = Math.min(h, top - Y); b.use('stone', A.STONE[Math.floor(b.r() * 6)], { moss: .28 + (Y < .6 ? .3 : 0) }); b.box(l - .025, hh - .02, .34, mx, Y + hh / 2, -.17 + (b.r() - .5) * .05, 0, 0, 0, .04, .01) } X += l } Y += h }
    b.pop()
  }
  // barrel vault undersides
  for (const [ax, r, sy] of arches) { const k = r > 2 ? 1 / 1.42 : 1 / 1.1; b.use('ashlar', '#9d917c', { moss: .1 }); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI, a2 = (i + 1) / 16 * Math.PI, P = (q: number, z: number): P3 => [ax + Math.cos(q) * r, sy + Math.sin(q) * r * k, z]; b.quad(P(a, -HW), P(a2, -HW), P(a2, HW), P(a, HW), [0, a * r, 0, a2 * r, HW * 2, a2 * r, HW * 2, a * r]) } for (const e of [-1, 1]) b.quad([ax + e * r, -2.4, e * HW], [ax + e * r, -2.4, -e * HW], [ax + e * r, sy, -e * HW], [ax + e * r, sy, e * HW]) }
  // cutwaters
  for (const x of [-4.9, 4.9]) for (const sd of [1, -1]) { b.use('stone', '#a99c84', { moss: .5 }); b.push(x, 0, sd * (HW + .3)); b.lathe([[0, -2.6], [.72, -2.6], [.7, 1.1], [.45, 1.5], [0, 1.75]], 0, 0, 0, 12, .07); b.pop() }
  // cobbled deck and parapets
  const N = 46; for (let i = 0; i < N; i++) { const x = (i + .5) / N * LEN - LEN / 2, sl = Math.atan2(deck(x + .3) - deck(x - .3), .6); let z = -HW + .3 + (i % 2) * .16; while (z < HW - .28) { const w = .3 + b.r() * .2; b.use('stone', ['#b8ab90', '#a89c86', '#c6b999', '#9c9384'][Math.floor(b.r() * 4)], { moss: Math.abs(z) > 1 ? .3 : .06 }); b.box(LEN / N - .03, .16, w - .03, x, deck(x) - .06 + b.r() * .02, z + w / 2, 0, 0, sl, .035, .012); z += w } }
  b.use('stone', '#6d6555', { moss: .4 }); for (let i = 0; i < 24; i++) { const x = i / 24 * LEN - LEN / 2, x2 = (i + 1) / 24 * LEN - LEN / 2; b.quad([x, deck(x) - .1, HW - .1], [x2, deck(x2) - .1, HW - .1], [x2, deck(x2) - .1, -HW + .1], [x, deck(x) - .1, -HW + .1]) }
  for (const sd of [1, -1]) { let x = -LEN / 2 + .2; while (x < LEN / 2 - .2) { const l = .55 + b.r() * .5, m = x + l / 2, sl = Math.atan2(deck(m + .3) - deck(m - .3), .6), cut = b.r() < .06; for (const [q, h] of [[.13, .3], [.4, .26]] as const) { if (cut && q > .3) continue; b.use('stone', A.STONE[Math.floor(b.r() * 6)], { moss: .2 }); b.box(l - .02, h, .36, m, deck(m) + q, sd * (HW - .02), 0, 0, sl, .035, .014) } if (!cut) { b.use('stone', '#c8bd9f', { moss: .5 }); b.box(l + .01, .13, .5, m, deck(m) + .6, sd * (HW - .02), 0, 0, sl, .03 + b.r() * .04, .022); for (let q = 0; q < 2; q++) if (b.r() < .62) A.cushion(b, x + b.r() * .06, deck(x) + .655, sd * (HW - .02) + (b.r() - .5) * .44, .04 + b.r() * .1, 1.57) } x += l } }
  for (const x of [-LEN / 2, -2.6, 2.6, LEN / 2]) for (const sd of [1, -1]) { b.use('stone', '#b9a886', { moss: .3 }); b.box(.62, 1.15, .62, x, deck(x) + .4, sd * HW, 0, 0, 0, .05, .01); b.box(.78, .14, .78, x, deck(x) + 1.02, sd * HW, 0, 0, 0, .05, .01); if (Math.abs(x) > 5 ? sd > 0 : sd < 0) A.lantern(p, x, deck(x) + 1.16, sd * HW, 1.15); else { A.pot(p, x, deck(x) + 1.08, sd * HW, .36, '#b5694a', x > 0 ? '#e8638c' : '#f3c04e') } }
  p.deck(0, 0, LEN / 2 + .2, HW, x => deck(x)); for (const sd of [1, -1]) for (let i = 0; i < 20; i++) { const x = ((i + .5) / 20 - .5) * LEN; p.wall(x, sd * HW, LEN / 40 + .02, .2, 0, deck(x) - .6) } // in short lengths, so that truth.ts finds the coping all along the curve: nobody walks off, but you can stand on it
  for (const sd of [1, -1]) { b.push(sd > 0 ? -LEN / 2 : LEN / 2, .2, sd * (HW + .02), sd > 0 ? 0 : Math.PI); A.climb(p, 0, 0, 7, 3.4, 16, (u, v) => (1 - u) * .9 * (.35 + v), {}); A.climb(p, 17, .5, 7, 3, 16, (u, v) => u * .9 * (.4 + v * .6), {}); b.pop() }
  // rod and stool someone left at the crown
  b.push(1.1, deck(1.1), -1.05); b.use('wood', '#8d6b4a'); b.lathe([[0, .3], [.2, .3], [.2, .35], [0, .355]], 0, 0, 0, 12); for (let k = 0; k < 3; k++) b.beam([Math.cos(k * 2.1) * .17, 0, Math.sin(k * 2.1) * .17], [Math.cos(k * 2.1) * .1, .31, Math.sin(k * 2.1) * .1], .035, .035); b.pop(); rodSpots.push({ id: 'bridge', at: 'the bridge', seat: p.world(.3, deck(.3) + .73, -HW - .02), from: p.world(.5, deck(.5), -.7), butt: p.world(.95, deck(.9) + .12, -.8), over: p.world(.62, deck(.6) + .74, -HW), float: p.world(-1.4, 0, -6.6), high: true })
  b.pop()
  for (let i = 0; i < 26; i++) { const a = p.r() * 6.28, r = 7 + p.r() * 5, x = Math.cos(a) * r, z = Math.sin(a) * r, h = p.h(x, z), lx = x * c - z * s, lz = x * s + z * c; if (Math.abs(lz) < 2.6 || h > 2.2 || h < -1.4) continue; if (p.r() < .5) A.rock(p, x, z, .4 + p.r() * .7, { moss: .5 }); else for (let k = 0; k < 5; k++) p.l.card(x + (p.r() - .5), Math.max(h, -.2), z + (p.r() - .5), 1.3 + p.r() * .5, 0, 1, 0, L.reed, [.32, .42, .16], .3, true); void lx }
  p.finish(); return p
}

/** Lantern Pier. Shore at (44,-22); the lake lies north-east, so the pier runs that way. */
/** The ninth lantern on the pier. Shop's story calls this on load, and when the piece has been hung in it. */
export const NINTH = new THREE.Vector3()
let ninth = false
export const ninthLantern = (on: boolean) => { ninth = on }
/** Somebody on the pier lifts it and lets it down again: `times` slow lifts, seconds each. */
const lift = { t: 1e9, n: 0, secs: 2.4 }
export const ninthAnswer = (times = 2, secs = 2.4) => { lift.t = 0; lift.n = times; lift.secs = secs }
/** 0..1, how high it is held */
export const ninthUp = () => lift.t >= lift.n * lift.secs ? 0 : Math.pow(Math.sin(lift.t / lift.secs * Math.PI), 2)
export function pier(ctx: Ctx) {
  const p = new Place(ctx, 'pier', 44, -22, 404, 360), b = p.b
  const dir = Math.atan2(-24, 27), yaw = -dir, W = 1.35, Y = 1.05
  b.push(0, 0, 0, yaw) // local +x runs out over the water
  const planks = (x0: number, x1: number, z0: number, hw: number, along = true) => { const n = Math.round((x1 - x0) / .27); for (let i = 0; i < n; i++) { if (b.r() < .012) continue; const x = x0 + (i + .5) * (x1 - x0) / n; b.use('wood', ['#a8957a', '#96846b', '#b5a283', '#8b7c68'][Math.floor(b.r() * 4)], { moss: .1, v: .1 }); b.box((x1 - x0) / n - .02, .085, hw * 2 + (b.r() - .5) * .16, x, Y + (b.r() - .5) * .025, z0 + (b.r() - .5) * .05, (b.r() - .5) * .02, 0, (b.r() - .5) * .015, .018) } void along }
  planks(-3.4, 24, 0, W); planks(18.6, 26, 0, 3.4); planks(26, 28.2, 0, 1.2)
  for (const z of [-W + .25, W - .25]) { b.use('wood', '#6f5e4b', { moss: .2 }); b.beam([-3.4, Y - .16, z], [24, Y - .16, z], .14, .2) } for (const z of [-3.1, 0, 3.1]) b.beam([18.6, Y - .16, z], [26, Y - .16, z], .14, .2)
  const post = (x: number, z: number, top: number, r = .13) => { b.use('bark', '#6a5a48', { moss: .22 }); const t = (b.r() - .5) * .16; b.tube(spline([[x + t, -4.6, z], [x, -1, z], [x - t * .3, Y + top, z + t * .2]], 6), r * 1.05, 9); b.use('cloth', '#c4b48e'); for (let i = 0; i < 3; i++) b.tube(Array.from({ length: 9 }, (_, k) => [x + Math.cos(k / 8 * 6.283) * (r + .02), Y + top - .24 + i * .045, z + Math.sin(k / 8 * 6.283) * (r + .02)] as P3), .022, 4, false) }
  const hangs: P3[] = []
  for (let x = -2.6, i = 0; x < 18; x += 3.4, i++) for (const s of [-1, 1]) { const tall = (i + (s > 0 ? 1 : 0)) % 2 === 0; post(x, s * (W + .1), tall ? 2.35 : .55); if (tall) { b.use('wood', '#6f5e4b'); b.beam([x, Y + 2.2, s * (W + .1)], [x, Y + 2.3, s * (W - .55)], .07, .08); A.lantern(p, x, Y + 1.62, s * (W - .5), 1, { hang: true, col: i % 3 ? '#ffb04a' : '#ff9a52' }); hangs.push([x, Y + 2.3, s * (W + .1)]) } }
  for (const [x, z] of [[18.8, 3.4], [18.8, -3.4], [22.4, 3.5], [22.4, -3.5], [26, 3.4], [26, -3.4]] as const) { post(x, z, 2.5, .15); hangs.push([x, Y + 2.45, z]); if (x === 18.8 && z < 0) continue; b.push(x, 0, z); A.lantern(p, 0, Y + 2.52, 0, 1.05); b.pop() }
  // the ninth one as you walk out: damp, and a little dim. ninthLantern(true) hangs a moonstone in it for good
  { const at = p.world(18.8, Y + 2.52, -3.4), make = (col: string) => { const q = new Place(ctx, 'k', 0, 0, 9); places.pop(); A.lantern(q, 0, 0, 0, 1.05, { col }); lamps.pop(); const m = q.b.mesh(uber); m.position.set(at.x - p.ox, at.y, at.z - p.oz); p.attach(m, true); return m }, old = make('#8f6a34'), moon = make('#dfe9ff'), real = lamp(at.x, at.y + .2, at.z, '#cfdcff', .001, 1.5), gl = glows(1), COOL = rgb('#c9dbff'), WARM = rgb('#c98a3a'); p.attach(gl.mesh, true); real.on = 0; NINTH.set(at.x, at.y, at.z)
    // its reflection: a broken streak lying on the water, always pointing at whoever is looking
    const su = { uC: { value: new THREE.Color() }, uT: { value: 0 } }, streak = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: su, vertexShader: 'varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform vec3 uC; uniform float uT; void main(){ float y = v.y*11., x = v.x + .16*sin(y*2.1+uT*1.7) + .08*sin(y*5.3-uT*2.3), r = .55 + .45*sin(y*3.1 + sin(v.x*4.)*1.2 + uT*1.4)*(.35+.65*abs(v.y)); float a = exp(-x*x*9.)*pow(max(0.,1.-v.y*v.y),1.5)*r; gl_FragColor = vec4(uC*a*.75, 1.); }' })); streak.renderOrder = 6; streak.name = 'ninth light'; p.attach(streak, true)
    let v = -1
    p.movers.push((c, dt) => { lift.t += dt; at.y = old.position.y = moon.position.y = NINTH.y + ninthUp() * 1.5; const want = ninth ? 1 : 0; v = v < 0 ? want : v + (want - v) * Math.min(1, dt * .8); old.scale.setScalar(v > .5 ? 1e-4 : 1); moon.scale.setScalar(v > .5 ? 1 : 1e-4); real.on = v; const n = c.clock.night, T = c.time, sh = .86 + .1 * Math.sin(T * 1.3) + .06 * Math.sin(T * 3.1 + 1), col = v > .5 ? COOL : WARM, pw = n * (v > .5 ? 1.25 * sh * (v * 2 - 1) : .34 * (1 - v * 2)); gl.mesh.visible = streak.visible = n > .02; if (n <= .02) return
      gl.set(0, at.x - p.ox, at.y + .2, at.z - p.oz, v > .5 ? 2.1 : 1, col, pw); const e = c.cam.camera.position, w = .05, h = at.y + .2 - w, k = h / (h + Math.max(.5, e.y - w)), dx = e.x - at.x, dz = e.z - at.z, d = Math.hypot(dx, dz); streak.position.set(at.x + dx * k - p.ox, w, at.z + dz * k - p.oz); streak.rotation.y = Math.atan2(dx, dz); streak.scale.set(v > .5 ? 1.5 : .7, 1, Math.min(9, 2.4 + d * .16)); su.uC.value.setRGB(col[0] * pw, col[1] * pw, col[2] * pw); su.uT.value = T; gl.flush() }) }
  { // strung round the edge on thin masts, well over the head: across the middle they hung between the camera and whoever stood there
    const h = hangs.slice(-6).map(([x, y, z]) => { const s = Math.sign(z), Z = z + s * .2; b.use('wood', '#6f5e4b', { moss: .1 }); b.tube([[x, Y - .3, Z], [x, y + .6, Z], [x, y + 1.55, Z + s * .05]], .045, 7); return [x, y + 1.5, Z + s * .05] as P3 }); for (const [a, c] of [[0, 2], [2, 4], [1, 3], [3, 5], [4, 5]]) A.bulbs(p, h[a], h[c], .3, .5) }
  // rope rail
  for (const s of [-1, 1]) for (let x = -2.6; x < 14.3; x += 3.4) { b.use('cloth', '#c4b48e'); b.tube(sag([x, Y + .5, s * (W + .1)], [x + 3.4, Y + .5, s * (W + .1)], .2, 8), .028, 5, false) }
  // end of the pier: a little open-sided pavilion corner, bench, telescope of bottles, crates
  b.push(24.6, Y + .05, -2.1, -1.2); benchSimple(); b.pop(); p.seat(24.6, Y + .52, -2.1, Math.PI - 1.2, 'Sit at the end of the pier')
  function benchSimple() { b.use('wood', '#8fa79a', { moss: .05 }); b.box(1.9, .07, .5, 0, .42, 0, 0, 0, 0, .02); for (const s of [-1, 1]) b.box(.1, .42, .42, s * .75, .21, 0) }
  A.crate(b, 19.7, Y + .04, 2.7, .62, .3, '#7fa3b0'); A.crate(b, 20.5, Y + .04, 2.85, .5, -.2); A.barrel(b, 19.6, Y + .04, -2.8, .85); A.pot(p, 25.4, Y + .04, 2.8, .5, '#5f8f95', '#f0a04a'); b.use('cloth', '#d8cfb8'); for (let i = 0; i < 5; i++) b.tube(Array.from({ length: 13 }, (_, k) => [21.6 + Math.cos(k / 12 * 6.283) * (.32 - i * .03), Y + .07 + i * .04, -2.9 + Math.sin(k / 12 * 6.283) * (.32 - i * .03)] as P3), .03, 5, false)
  // ladder down to the water
  for (const s of [-.3, .3]) { b.use('wood', '#7f6d56', { moss: .3 }); b.beam([28.15, Y + .5, s], [28.4, -1.6, s], .07, .07) } for (let i = 0; i < 6; i++) b.beam([28.17 + i * .035, Y + .15 - i * .34, -.3], [28.17 + i * .035, Y + .15 - i * .34, .3], .05, .06)
  p.deck(10.3, 0, 13.7, W + .02, Y + .045); p.deck(22.3, 0, 3.7, 3.4, Y + .045); p.deck(27.1, 0, 1.1, 1.2, Y + .045)
  p.deck(-3.9, 0, .6, W, Y - .25)
  p.wall(24.6, -2.1, .95, .25, -1.2, 0, 2); p.solid(19.6, -2.8, .4); p.wall(20, 2.8, .8, .4)
  // the rowing boat, tied up and bobbing
  const boat = new Place(ctx, 'boat', 0, 0, 405, 200); const q = boat.b
  { const n = 14, sec: P3[][] = []; for (let i = 0; i <= n; i++) { const t = i / n, x = -1.75 + t * 3.5, w = .72 * Math.pow(Math.sin(Math.min(1, t * .86 + .2) * Math.PI), .7) * (t < .02 ? .8 : 1), k = .08 + .35 * Math.pow(Math.abs(t - .45) * 1.9, 2.6), g = .55 + .3 * Math.pow(Math.abs(t - .4) * 1.7, 2.2), r: P3[] = []; for (let j = 0; j <= 8; j++) { const a = j / 8 * Math.PI - Math.PI / 2; r.push([x, k + (g - k) * Math.pow(Math.abs(Math.sin(a)), 1.7), Math.sin(a) * w * (1 - .12 * (1 - Math.abs(Math.sin(a))))]) } sec.push(r) }
    for (const [side, col] of [[1, '#c9e0d8'], [-1, '#a87f55']] as const) for (let j = 0; j < 8; j++) for (let i = 0; i < n; i++) { if (!i || side) { q.use('wood', side > 0 && (j < 1 || j > 6) ? '#c0483f' : col, { v: .05, rough: .5, moss: side > 0 ? .08 : 0 }) } const a = sec[i][j], c = sec[i + 1][j], d = sec[i + 1][j + 1], e = sec[i][j + 1]; if (side > 0) q.quad(a, e, d, c); else q.quad(a, c, d, e) }
    q.use('wood', '#8a6240'); q.tube(sec.map(r => r[0]), .045, 6); q.tube(sec.map(r => r[8]), .045, 6); for (const x of [-.9, .1, 1]) q.box(.26, .05, 1.25 - Math.abs(x) * .28, x, .42, 0); q.use('cloth', '#d9a23c'); q.blob(.24, .09, .2, -.9, .5, .05, { amp: .1 }); const ln = A.lantern(boat, 1.5, .62, 0, .6); ln.on = 0; rowing.lamp = Object.assign(ln, { moves: true }); for (const s of [-1, 1]) { q.use('metal', '#6d6a60'); q.box(.05, .12, .04, -.32, .62, s * .67); q.use('wood', '#8a6240'); q.box(.3, .05, .06, -.32, .58, s * .67) } }
  boat.finish(); const bp = p.world(12.4, 0, 2.75), by = yaw + .25; for (const o of boat.big.concat(boat.small)) o.removeFromParent(); const g = boat.group; boat.big.concat(boat.small).forEach(o => g.add(o)); g.position.copy(bp); g.rotation.order = 'YXZ'; boat.ox = bp.x; boat.oz = bp.z
  dropLod(g); places.splice(places.indexOf(boat), 1) // she gets about: always whole, wherever she is
  // the oars and the mooring rope are parts of their own; src/play/boat.ts rows her
  const oar = () => { const o = new Batch(406); o.use('wood', '#c49a62'); o.beam([0, 0, -.62], [0, 0, 1.55], .045, .045); o.box(.17, .03, .52, 0, 0, 1.78, 0, 0, 0, .012); const m = o.mesh(uber); g.add(m); return m }
  const mr = new Batch(407); mr.use('cloth', '#c4b48e'); mr.tube(sag([11, Y + .5, W + .1], [10.9, .55, 2.6], .25, 8).map(v => { const w = p.world(v[0], v[1], v[2]); return [w.x, w.y, w.z] as P3 }), .02, 5, false); const rope = mr.mesh(uber); ctx.spaces.world.scene.add(rope); Object.assign(rowing, { group: g, oars: [oar(), oar()], rope, x: bp.x, z: bp.z, r: by })
  b.pop()
  // shore: reeds, boulders, path flags, a beached net
  for (let i = 0; i < 110; i++) { const a = p.r() * 6.28, r = 3 + Math.sqrt(p.r()) * 17, x = Math.cos(a) * r, z = Math.sin(a) * r, h = p.h(x, z); const lx = x * Math.cos(yaw) - z * Math.sin(yaw), lz = x * Math.sin(yaw) + z * Math.cos(yaw); if (Math.abs(lz) < 2.4 && lx > -8) continue; if (h > -.7 && h < .35) for (let k = 0; k < 4; k++) p.l.card(x + (p.r() - .5) * 1.1, Math.max(h, -.4) - .05, z + (p.r() - .5) * 1.1, 1.2 + p.r() * .7, 0, 1, 0, L.reed, [.3 + p.r() * .1, .42, .15], .3, true); else if (h > .2 && h < 1.6 && p.r() < .24) A.rock(p, x, z, .35 + p.r() * .8, { moss: .4 }) }
  for (const [x, z] of [[9, -5], [12, -4.2], [10.5, -7], [14, -8], [16, 2], [18, 3.5], [21, -1]]) for (let k = 0; k < 7; k++) { const X = x + (p.r() - .5) * 2.6, Z = z + (p.r() - .5) * 2.6; if (p.h(X, Z) > -.4) continue; b.use('plain', ['#4f8f52', '#66a35a', '#3f7d52'][k % 3], { rough: .35 }); const R = .2 + p.r() * .22, a0 = p.r() * 6; b.push(X, .025, Z, a0); b.lathe([[0, .012], [R, .004], [R, -.012]], 0, 0, 0, 12, 0, 5.7); b.pop(); if (k < 2) { b.push(X, .03, Z); for (let r = 0; r < 2; r++) for (let j = 0; j < 7; j++) { const a = (j + r * .5) / 7 * 6.283; b.use('plain', r ? '#fbe9f0' : '#f3b9cd', { rough: .5, v: .04 }); b.push(0, .03, 0, -a); b.blob(.1, .025, .045, .1 - r * .035, .03 + r * .045, 0, { d: 1, amp: 0 }); b.pop() } b.use('plain', '#f0c04a'); b.ball(.035, 0, .1, 0, 1, 1); b.pop() } }
  p.finish(); return p
}
