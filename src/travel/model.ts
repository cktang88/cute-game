/**
 * The wagon, after the painted living-wagons of the English roads: crimson panels with gilded carving, an arched roof on ribs, cream running gear, back wheels
 * larger than the front. Open at the front half so that whoever rides is seen. +z is forward, origin on the ground under the front axle.
 */
import * as THREE from 'three'
import { barrel, crate } from '../explore/arch.ts'
import { Batch, n3, sag, spline, type P3 } from '../explore/kit.ts'
import { uber, uberDouble } from '../explore/material.ts'

export const FRONT = 0.44, REAR = 0.62, BASE = 2.15, /** half the track */ TRACK = 0.84, /** where one sits: x, y, z */ SEAT: P3 = [0.27, 1.235, 0.36], HITCH = 2.35
const RED = '#8c3230', DEEP = '#56201f', GOLD = '#b98d43', CREAM = '#d3bf92', GREEN = '#3d5f4c', WOOD = '#7d5739'
/** The kit's own material after some years on the road: paint worn through where edges catch, sun-bleached on top, mud thrown up from below, and lamps with a flame in them. */
function aged(base: THREE.MeshStandardMaterial, kind: 'body' | 'wheel') {
  const m = base.clone(), own = base.onBeforeCompile; m.name = 'wagon ' + kind + (base.side === THREE.DoubleSide ? ' cloth' : ''); m.customProgramCacheKey = () => m.name
  m.onBeforeCompile = (s, r) => { own.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `
    { int k_ = int(vMt.x + .5); vec3 P_ = vOp; vec3 fc_ = diffuseColor.rgb; float px2_ = length(fwidth(vOp)), near_ = 1. - smoothstep(.004, .03, px2_);
      if (k_ == 1 || k_ == 5) { float a_ = xf(P_ * vec3(8., 8., 3.4) + 3.), b_ = mix(.5, xn(P_ * vec3(46., 46., 13.)), near_), up_ = max(vWn.y, 0.), lum_ = dot(fc_, vec3(.3, .6, .1));
        if (k_ == 1) { fc_ *= .80 + .42 * xf(P_ * vec3(2.1, 1.3, 2.1) + 9.); fc_ = mix(fc_, vec3(lum_) * vec3(1.45, 1.36, 1.18) + .012, .16 + .26 * up_);
          float ch_ = smoothstep(.665, .70, a_ * .78 + b_ * .22); vec3 bare_ = vec3(.27, .185, .115) * (.65 + .7 * b_); fc_ = mix(fc_, fc_ * .45, smoothstep(.63, .665, a_ * .78 + b_ * .22) * (1. - ch_) * near_); fc_ = mix(fc_, bare_, ch_ * .92); }
        else fc_ = mix(fc_ * mix(.62, 1.25, smoothstep(.30, .58, a_ * .6 + b_ * .4)), fc_ * 1.35, .12);
        ${kind === 'wheel' ? 'float rr_ = length(P_.yz), mud_ = smoothstep(.40, .66, xf(P_ * vec3(2.6, 2.2, 2.2)) * .7 + rr_ * .42 + .06) * .7;' : 'float mud_ = smoothstep(1.16, .62, P_.y + (xf(P_ * vec3(4., 5., 4.)) - .5) * 1.1) * .85;'}
        fc_ = mix(fc_, vec3(.215, .150, .092) * (.7 + .6 * b_), mud_); gR = mix(gR, .93, mud_); }
      if (k_ == 8) { vec3 V_ = normalize(vViewPosition); float nv_ = abs(dot(normalize(vNormal), V_)), y_ = P_.y + .325, core_ = exp(-y_ * y_ / .0042) * pow(nv_, 5.); fc_ = mix(vec3(.30, .115, .025), vec3(1., .74, .36), smoothstep(.05, .9, core_ + .25 * nv_)) * (.82 + .3 * xf(P_ * 14.)); gEm = gEm * mix(.30, 2.1, core_) + vec3(1., .55, .18) * core_ * .55; }
      diffuseColor.rgb = fc_; }
    #include <alphatest_fragment>`) }
  return m
}
let OLD: THREE.Material | null = null, ROAD: THREE.Material | null = null, CLOTH: THREE.Material | null = null
/** Years of standing about: the ridge has sunk a little, nothing is quite straight. */
function settle(g: THREE.BufferGeometry) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = Math.max(0, y - 1) / 1.7, k = 1 - ((z + 1.06) / 1.95) ** 2; p.setXYZ(i, x + u * (0.030 * Math.sin(z * 1.35 + 0.6) + 0.012 * n3(z * 3, y * 2, 4)), y - u * (0.075 * k + 0.012 * n3(x * 2.4, 7, z * 2.4)), z + u * 0.02 * Math.sin(x * 2)) } p.needsUpdate = true; return g }
/** A rope pulled tight over things: straight between the corners it bites on, and only a little round there. */
function drape(p: P3[]) { let o: P3[] = []; for (let i = 1; i < p.length; i++) for (let k = 0; k < 7; k++) { const t = k / 7; o.push([0, 1, 2].map(c => p[i - 1][c] + (p[i][c] - p[i - 1][c]) * t) as any) } o.push(p[p.length - 1]); for (let n = 0; n < 2; n++) o = o.map((q, i) => i && i < o.length - 1 ? [0, 1, 2].map(c => (o[i - 1][c] + q[c] * 2 + o[i + 1][c]) / 4) as any : q); return o }
/** Soft dark under wheels, body and paws, so that all of it stands on the road and not in front of it. `at`: x, z, half width, half length, how dark. */
export function footing(at: readonly (readonly [number, number, number, number, number])[]) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.62)'); gr.addColorStop(0.8, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64)
  const P: number[] = [], U: number[] = [], C: number[] = [], I: number[] = []; for (const [X, Z, a, b, d] of at) { const k = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.push(X + u * a, 0.028, Z + v * b); U.push((u + 1) / 2, (v + 1) / 2); C.push(0.055, 0.04, 0.05, d) } I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.name = 'wagon footing'; m.renderOrder = 1; m.userData.noReflect = true; return m
}
function wheel(r: number, n: number) {
  const b = new Batch(77 + n), T = 0.075, N = 36
  const ring = (R: number, w: number, col: string, surf: 'wood' | 'metal') => { b.use(surf, col, { v: 0.03 }); b.push(0, 0, 0, 0, 0, Math.PI / 2); b.lathe([[R - w, -T / 2], [R, -T / 2], [R + 0.004, 0], [R, T / 2], [R - w, T / 2], [R - w, -T / 2]], 0, 0, 0, N); b.pop() }
  ring(r - 0.016, 0.075, CREAM, 'wood'); ring(r, 0.018, '#55504b', 'metal')
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), P = (q: number): P3 => [0, c * q, s * q]; b.use('plain', '#bfa778', { v: 0.10, rough: 0.8 }); b.tube([P(0.08), P(r * 0.35), P(r * 0.62), P(r - 0.08)], t => 0.027 - 0.010 * Math.sin(t * Math.PI), 6, false); b.use('plain', RED, { rough: 0.5 }); b.tube([P(r * 0.42), P(r * 0.5), P(r * 0.58)], t => 0.022 + 0.012 * Math.sin(t * Math.PI), 7, false) }
  b.use('wood', RED, { v: 0 }); b.push(0, 0, 0, 0, 0, Math.PI / 2); b.lathe([[0, -0.13], [0.06, -0.13], [0.085, -0.05], [0.098, 0], [0.085, 0.05], [0.06, 0.13], [0, 0.13]], 0, 0, 0, 18); b.use('metal', GOLD, { rough: 0.35 }); for (const y of [-0.10, 0.10]) b.lathe([[0.066, y - 0.018], [0.082, y - 0.012], [0.082, y + 0.012], [0.066, y + 0.018]], 0, 0, 0, 18); b.pop()
  return b.mesh(ROAD ??= aged(uber as THREE.MeshStandardMaterial, 'wheel'))
}
/** A gilded curl with leaves, flat against a panel that faces +x. */
function scroll(b: Batch, z: number, y: number, s: number, dir: number, x: number) {
  b.use('plain', '#c99c4b', { rough: 0.45, v: 0.05 }); const p: P3[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = t * 5.4, r = s * (1 - t * 0.78) * 0.5; p.push([x, y + Math.sin(a) * r, z + dir * (Math.cos(a) * r - s * 0.5)]) } b.tube(p, t => (0.024 - 0.011 * t) * (0.6 + s * 1.2), 6)
  for (const [q, k] of [[0.55, 1], [1.5, 0.8], [2.6, 0.6]] as const) { const r = s * (0.5 - q * 0.05); b.blob(0.012, 0.022 * k + 0.012, 0.05 * k * (0.5 + s), x, y + Math.sin(q) * r * 1.12, z + dir * (Math.cos(q) * r * 1.12 - s * 0.5), { amp: 0, d: 1 }) }
}
export interface Wagon { root: THREE.Group; /** turns with the front axle; shafts and whoever pulls hang on it */ pole: THREE.Group; wheels: THREE.Object3D[]; lamps: THREE.Object3D[]; swing: THREE.Object3D[] }
export function makeWagon(low: boolean): Wagon {
  OLD ??= aged(uber as THREE.MeshStandardMaterial, 'body'); CLOTH ??= aged(uberDouble as THREE.MeshStandardMaterial, 'body')
  const root = new THREE.Group(), pole = new THREE.Group(), swing: THREE.Object3D[] = []; root.name = 'Wagon'; const b = new Batch(4207), c = new Batch(4208)
  const Z0 = -2.75, Z1 = 0.62, FL = 0.86, HW = 0.70, TOP = 2.36, RISE = 0.40, OUT = 0.88 // back, front, floor, half width at the floor, eaves, crown of the roof, half width at the eaves
  // running gear
  b.use('wood', CREAM, { v: 0.05 }); b.beam([-TRACK, REAR, -BASE], [TRACK, REAR, -BASE], 0.10, 0.10); for (const x of [-0.42, 0.42]) { b.beam([x, 0.76, Z0 + 0.1], [x, 0.76, 0.35], 0.08, 0.10); for (const z of [-BASE]) { b.use('metal', '#4a4642'); for (const q of [0, 1, 2]) b.tube(sag([x * 1.42, 0.735 - q * 0.028, z - 0.40 + q * 0.09], [x * 1.42, 0.735 - q * 0.028, z + 0.40 - q * 0.09], 0.07, 8), 0.016, 5); b.use('wood', CREAM, { v: 0.05 }) } }
  b.beam([0, 0.66, -BASE], [0, 0.60, 0], 0.07, 0.07)
  // floor and ledge
  for (let i = 0; i < 9; i++) { b.use('wood', WOOD, { v: 0.12 }); const w = HW * 2 / 9; b.box(w - 0.008, 0.045, Z1 - Z0, -HW + w * (i + 0.5), FL, (Z0 + Z1) / 2) } b.use('wood', DEEP); for (const s of [1, -1]) b.box(0.06, 0.13, Z1 - Z0 + 0.06, s * (HW + 0.02), FL - 0.02, (Z0 + Z1) / 2); for (const z of [Z0, Z1]) b.box(HW * 2 + 0.1, 0.13, 0.06, 0, FL - 0.02, z)
  // sides: the back two thirds are panelled, with an open window; the front is open over a low rail
  const at = (y: number) => HW + (OUT - HW) * Math.max(0, (y - FL) / (TOP - FL)), BACK = -0.95, SILL = 1.42
  for (const s of [1, -1]) {
    const slab = (z0: number, z1: number, y0: number, y1: number, col: string, th = 0.03) => { b.use('wood', col, { v: 0.05 }); b.beam([s * at((y0 + y1) / 2), (y0 + y1) / 2, z0], [s * at((y0 + y1) / 2), (y0 + y1) / 2, z1], th, y1 - y0, 0.008) }
    for (let z = Z0; z < BACK - 0.05; z += 0.15) { slab(z + 0.004, Math.min(BACK, z + 0.146), FL + 0.05, SILL, RED); if (z < Z0 + 0.42 || z > BACK - 0.44) slab(z + 0.004, Math.min(BACK, z + 0.146), SILL, TOP - 0.03, RED) }
    for (let z = BACK; z < Z1 - 0.08; z += 0.15) slab(z + 0.004, Math.min(Z1, z + 0.146), FL + 0.05, 1.16, RED)
    for (const [z0, z1, y] of [[Z0, BACK, SILL], [BACK, Z1, 1.17], [Z0, Z1, FL + 0.07], [Z0, Z1, TOP - 0.02]] as const) { b.use('wood', GREEN); b.beam([s * at(y), y, z0 - 0.02], [s * at(y), y, z1 + 0.02], 0.055, 0.055, 0.014); b.use('metal', GOLD, { rough: 0.4 }); b.beam([s * (at(y) + 0.026), y, z0], [s * (at(y) + 0.026), y, z1], 0.012, 0.016, 0.004) }
    for (const z of [Z0, -1.62, BACK, Z1]) { b.use('wood', z === -1.62 ? RED : GREEN); if (z !== -1.62) b.beam([s * HW, FL, z], [s * OUT, TOP, z], 0.065, 0.065, 0.016); else b.beam([s * at(FL), FL, z], [s * at(SILL), SILL, z], 0.05, 0.03) }
    const X = (y: number) => s * (at(y) + 0.024); b.push(0, 0, 0); if (s < 0) { b.scale(1, 1, 1) }
    for (const [z, y, k] of [[-2.36, 1.17, 0.36], [-1.98, 1.17, 0.36], [-1.36, 1.17, 0.36], [-1.0, 1.17, 0.30], [-0.40, 1.04, 0.2], [0.28, 1.04, 0.2]] as const) { scroll(b, z, y, k, 1, X(y)); scroll(b, z, y, k, -1, X(y)) } for (const z of [-2.55, -1.14]) for (const y of [1.62, 1.9, 2.16]) { scroll(b, z, y, 0.17, 1, X(y)); scroll(b, z, y, 0.17, -1, X(y)) } b.pop()
    // carved brackets under the eaves at the open front
    b.use('wood', GOLD, { v: 0.05 }); for (const z of [Z1 - 0.03, BACK + 0.03]) b.tube(spline([[s * at(1.9), 1.9, z], [s * (at(2.1) - 0.10), 2.10, z], [s * (OUT - 0.20), 2.26, z], [s * (OUT - 0.42), 2.36, z]], 10), t => 0.026 - 0.012 * t, 6)
    // a curtain tied back in the window, and one at the front post
    for (const [z, h] of [[-2.28, 0.86], [-1.44, 0.86], [BACK + 0.10, 0.82]] as const) { c.use('cloth', '#d8b25e', { v: 0.02, em: 0.10 }); const y1 = TOP - 0.06, P: P3[][] = []; for (let i = 0; i <= 7; i++) { const t = i / 7, y = y1 - t * h, w = 0.13 * (1 - 0.72 * Math.sin(Math.min(1, t * 1.35) * Math.PI) ** 2) + 0.02; P.push(Array.from({ length: 11 }, (_, k) => [s * (at(y) - 0.055 - 0.034 * Math.sin(k * 2.1 + z) * (0.5 + t)), y, z + (k / 10 - 0.5) * 2 * w])) } for (let i = 0; i < 7; i++) for (let k = 0; k < 10; k++) c.quad(P[i][k], P[i][k + 1], P[i + 1][k + 1], P[i + 1][k], undefined, 0.72 + 0.28 * Math.cos((k + 0.5) * 2.1 + z)) }
  }
  // back wall, a half door, a round window above it
  for (let i = 0; i < 9; i++) { const x = -HW + (i + 0.5) * HW * 2 / 9; b.use('wood', i > 2 && i < 6 ? GREEN : RED, { v: 0.05 }); b.beam([x, FL + 0.03, Z0], [x * OUT / HW, TOP + 0.06, Z0], HW * 2 / 9 * 1.12, 0.03, 0.006, Math.PI / 2) } b.use('metal', GOLD, { rough: 0.4 }); b.push(0, 1.86, Z0 - 0.03, 0, Math.PI / 2); b.lathe([[0.20, 0], [0.235, 0], [0.235, 0.03], [0.20, 0.03]], 0, 0, 0, 24); b.use('cloth', '#d9ac58', { v: 0.02, em: -0.5 }); b.lathe([[0, 0.004], [0.2, 0.004]], 0, 0, 0, 24); b.use('wood', CREAM); b.beam([-0.2, 0.016, 0], [0.2, 0.016, 0], 0.022, 0.02); b.beam([0, 0.016, -0.2], [0, 0.016, 0.2], 0.022, 0.02); b.pop()
  // roof: ribs, boards, a gilded edge; longer than the body at the front, for shade
  const arc = (x: number) => TOP + RISE * (1 - (x / (OUT + 0.10)) ** 2), RF = Z1 + 0.16, RB = Z0 - 0.16, NR = low ? 10 : 14
  for (let i = 0; i < NR; i++) { const x0 = (-1 + i / NR * 2) * (OUT + 0.10), x1 = (-1 + (i + 1) / NR * 2) * (OUT + 0.10), m = (x0 + x1) / 2, a = Math.atan2(arc(x1) - arc(x0), x1 - x0); b.use('wood', i % 2 ? '#3a7563' : GREEN, { v: 0.05 }); b.box(Math.hypot(x1 - x0, arc(x1) - arc(x0)) + 0.012, 0.03, RF - RB, m, arc(m), (RF + RB) / 2, 0, 0, a) }
  const hoop = (z: number, r: number, dy: number, col: string, surf: 'wood' | 'metal') => { b.use(surf, col, { v: 0.04 }); b.tube(Array.from({ length: 19 }, (_, i) => { const x = (-1 + i / 9) * (OUT + 0.10); return [x, arc(x) + dy, z] as P3 }), r, 6) }
  for (const z of [Z0 + 0.05, -1.95, -0.98, -0.18, Z1]) hoop(z, 0.024, -0.035, CREAM, 'wood'); for (const z of [RF, RB]) { hoop(z, 0.034, 0, RED, 'wood'); hoop(z + Math.sign(z + 1) * 0.034, 0.012, 0, GOLD, 'metal'); for (const f of [1, -1]) { let q0: P3[] | null = null; const N = 66; for (let i = 0; i <= N; i++) { const t = i / N, x = (-1 + 2 * t) * (OUT + 0.085), w = t * 11, d = 0.045 + (0.075 + 0.014 * n3(Math.floor(w) * 3.7, z, 2)) * Math.sqrt(Math.max(0, 1 - ((w % 1) * 2 - 1) ** 2)), y = arc(x) - 0.015, q: P3[] = [[x, y, z + f * 0.011], [x * (1 - d * 0.10), y - d, z + f * 0.011]]; b.use('wood', i % 6 < 3 ? '#b98d43' : '#a87e3a', { v: 0.03 }); if (q0) f > 0 ? b.quad(q0[1], q[1], q[0], q0[0], undefined, 0.9) : b.quad(q[1], q0[1], q0[0], q[0], undefined, 0.9); q0 = q } } }
  for (const s of [1, -1]) { b.use('wood', RED); b.beam([s * (OUT + 0.10), TOP, RB], [s * (OUT + 0.10), TOP, RF], 0.05, 0.05) }
  // luggage of half the village, tied down
  const T = (x: number) => arc(x) + 0.02; crate(b, -0.22, T(0.4), -2.2, 0.46, 0.2, '#c8492f'); barrel(b, 0.36, T(0.55), -2.3, 0.44, '#7a5638'); b.use('wood', '#7c4a35', { v: 0.06 }); b.box(0.62, 0.26, 0.40, 0.05, T(0.3) + 0.13, -1.55, 0.12); b.use('metal', GOLD, { rough: 0.4 }); for (const x of [-0.14, 0.24]) b.box(0.05, 0.275, 0.415, x, T(0.3) + 0.13, -1.55, 0.12)
  b.use('cloth', '#4f7fa3', { v: 0.05 }); b.push(-0.36, T(0.5) + 0.145, -1.42, 0.12); b.tube([[0, 0, -0.5], [0, 0.01, -0.2], [0, 0.0, 0.2], [0, 0, 0.5]], (_, a) => 0.10 + 0.007 * Math.sin(a * 5), 14); b.use('cloth', '#f0d58c'); for (const z of [-0.28, 0.28]) b.tube([[0, 0, z - 0.02], [0, 0, z + 0.02]], 0.110, 14); b.pop()
  b.use('wood', '#c39a5c', { v: 0.1 }); b.lathe([[0, 0], [0.19, 0], [0.235, 0.17], [0.215, 0.18], [0.18, 0.03], [0, 0.03]], 0.40, T(0.5) + 0.035, -1.10, 16, 0.03); for (let i = 0; i < 9; i++) { b.use('plain', ['#e8b33d', '#d9573a', '#8fb04a'][i % 3], { rough: 0.45 }); b.ball(0.065, 0.40 + Math.cos(i * 2.4) * 0.10, T(0.5) + 0.225 + 0.02 * (i % 2), -1.10 + Math.sin(i * 2.4) * 0.10, 1, 1) }
  // a low rail holds it all in, and each piece is corded by itself
  for (const s of [1, -1]) { const x = s * 0.68, y = T(0.68); b.use('wood', CREAM, { v: 0.05 }); b.beam([x, y + 0.13, -2.72], [x, y + 0.13, -0.80], 0.035, 0.04); for (const z of [-2.68, -2.06, -1.44, -0.84]) b.beam([x, y - 0.03, z], [x, y + 0.13, z], 0.03, 0.03) } b.use('wood', CREAM); b.beam([-0.68, T(0.68) + 0.13, -2.72], [0.68, T(0.68) + 0.13, -2.72], 0.035, 0.04)
  const cord = (x: number, y: number, z: number, w: number, h: number, d: number) => { b.use('cloth', '#b39a6c', { v: 0.04 }); for (const o of [-0.22, 0.22]) b.tube(drape([[x + w * o, y, z - d / 2 - 0.012], [x + w * o, y + h + 0.008, z - d / 2 - 0.012], [x + w * o, y + h + 0.010, z + d / 2 + 0.012], [x + w * o, y, z + d / 2 + 0.012]]), 0.011, 6, false); b.tube(drape([[x - w / 2 - 0.012, y, z], [x - w / 2 - 0.012, y + h + 0.016, z], [x + w / 2 + 0.012, y + h + 0.016, z], [x + w / 2 + 0.012, y, z]]), 0.011, 6, false); b.blob(0.026, 0.02, 0.026, x + w * 0.22, y + h + 0.02, z, { amp: 0, d: 1 }) }
  cord(-0.22, T(0.4), -2.2, 0.47, 0.44, 0.47); cord(0.05, T(0.3), -1.55, 0.62, 0.265, 0.41)
  // bench at the front, cushions and rugs behind it
  b.use('wood', WOOD); b.box(HW * 2 - 0.02, 0.05, 0.44, 0, 1.17, SEAT[2] - 0.04); for (const x of [-0.5, 0.5]) b.box(0.06, 0.26, 0.36, x, 1.02, SEAT[2] - 0.04); b.use('wood', GREEN); b.beam([-HW, 1.58, SEAT[2] - 0.32], [HW, 1.58, SEAT[2] - 0.32], 0.05, 0.09); for (let i = 0; i < 9; i++) b.tube([[-0.56 + i * 0.14, 1.18, SEAT[2] - 0.27], [-0.56 + i * 0.14, 1.38, SEAT[2] - 0.30], [-0.56 + i * 0.14, 1.56, SEAT[2] - 0.32]], t => 0.014 + 0.008 * Math.sin(t * 3.14), 6, false)
  const pillow = (x: number, y: number, z: number, w: number, h: number, d: number, col: string, ry = 0, rx = 0) => { b.use('cloth', col, { v: 0.05 }); b.push(x, y, z, ry, rx); b.blob(w, h, d, 0, 0, 0, { d: 3, amp: 0.03, fn: p => { const k = Math.max(Math.abs(p.x) / w, Math.abs(p.z) / d); p.x *= 1 + 0.16 * (Math.abs(p.z) / d) ** 2; p.z *= 1 + 0.16 * (Math.abs(p.x) / w) ** 2; p.y *= 1 - 0.35 * k * k } }); b.pop() }
  pillow(0.30, 1.225, SEAT[2] - 0.02, 0.30, 0.075, 0.23, '#c65b4a'); pillow(-0.32, 1.225, SEAT[2] - 0.02, 0.30, 0.075, 0.23, '#e0a93f')
  b.use('cloth', '#7a3f52', { v: 0.03 }); b.box(1.2, 0.03, 1.5, 0, FL + 0.035, -1.9); for (const [x, y, z, col, r] of [[-0.42, 1.03, -2.42, '#d98c3f', 0.3], [0.05, 1.05, -2.48, '#4f7fa3', -0.1], [0.45, 1.02, -2.35, '#c65b4a', -0.5], [-0.46, 1.02, -1.85, '#7f9a4a', 1.3], [0.48, 1.0, -1.7, '#e6cf9a', 1.5]] as const) pillow(x, y, z, 0.25, 0.12, 0.20, col, r, -0.25)
  // step at the side, between the wheels
  for (const s of [1, -1]) { b.use('metal', '#4a4642'); for (const z of [-0.98, -0.66]) b.tube([[s * 0.68, 0.84, z], [s * 0.82, 0.62, z], [s * 0.86, 0.42, z]], 0.014, 5); b.use('wood', CREAM); b.box(0.2, 0.03, 0.40, s * 0.87, 0.42, -0.82); b.box(0.17, 0.03, 0.40, s * 0.79, 0.64, -0.82) }
  const body = b.mesh(OLD); settle(body.geometry); body.name = 'wagon body'; root.add(body); const cloth = c.mesh(CLOTH); settle(cloth.geometry); cloth.name = 'wagon curtains'; root.add(cloth)
  // front axle and shafts
  const p = new Batch(4209); p.use('wood', CREAM, { v: 0.05 }); p.beam([-TRACK, FRONT, 0], [TRACK, FRONT, 0], 0.10, 0.10); p.box(0.9, 0.09, 0.14, 0, 0.60, 0); p.use('metal', '#4a4642'); p.lathe([[0.30, 0.655], [0.33, 0.655], [0.33, 0.69], [0.30, 0.69]], 0, 0, 0, 24)
  for (const s of [1, -1]) { p.use('wood', RED, { v: 0.04 }); p.tube(spline([[s * 0.36, 0.52, -0.1], [s * 0.42, 0.56, 0.5], [s * 0.58, 0.72, 1.2], [s * 0.60, 0.84, 2.2], [s * 0.55, 0.88, 3.05], [s * 0.60, 0.90, 3.2]], 22), t => 0.036 - 0.012 * t, 8); p.use('metal', GOLD, { rough: 0.4 }); for (const z of [1.3, 2.35, 3.0]) p.tube([[s * 0.595 - s * (z > 2.9 ? 0.04 : 0), z > 2.9 ? 0.88 : z > 2 ? 0.85 : 0.74, z - 0.03], [s * 0.595 - s * (z > 2.9 ? 0.04 : 0), z > 2.9 ? 0.88 : z > 2 ? 0.85 : 0.74, z + 0.03]], 0.042, 8) }
  root.add(footing([[0, -1.1, 1.25, 2.3, 0.62], ...[1, -1].flatMap(s => [[s * (TRACK + 0.04), 0, 0.15, 0.36, 0.9], [s * (TRACK + 0.04), -BASE, 0.17, 0.44, 0.9]] as const)])); pole.add(footing([[0, HITCH - 0.1, 0.62, 1.15, 0.6], [0.235, HITCH + 0.5, 0.17, 0.2, 0.75], [-0.235, HITCH + 0.5, 0.17, 0.2, 0.75], [0.265, HITCH - 0.6, 0.17, 0.2, 0.75], [-0.265, HITCH - 0.6, 0.17, 0.2, 0.75]]))
  const front = p.mesh(OLD); front.name = 'wagon shafts'; pole.add(front); root.add(pole)
  const wheels: THREE.Object3D[] = []; for (const [r, n, z, g] of [[FRONT, 10, 0, pole], [REAR, 12, -BASE, root]] as const) { const w = wheel(r, n); for (const s of [1, -1]) { const m = s > 0 ? w : new THREE.Mesh(w.geometry, w.material); m.castShadow = m.receiveShadow = true; m.position.set(s * (TRACK + 0.04), r, z); m.userData.r = r; g.add(m); wheels.push(m) } }
  // lanterns that swing: two at the front, one behind
  const L = new Batch(4210); L.use('metal', '#b98b45', { rough: 0.4 }); L.tube([[0, 0, 0], [0, -0.10, 0]], 0.008, 4); L.lathe([[0.02, -0.10], [0.05, -0.12], [0.115, -0.17], [0.115, -0.185]], 0, 0, 0, 8); L.lathe([[0.10, -0.42], [0.105, -0.44], [0.05, -0.47], [0, -0.47]], 0, 0, 0, 8); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; L.beam([Math.cos(a) * 0.10, -0.18, Math.sin(a) * 0.10], [Math.cos(a) * 0.085, -0.42, Math.sin(a) * 0.085], 0.012, 0.012) } L.use('glow', '#ffb04a', { em: -1.7, v: 0 }); L.lathe([[0, -0.41], [0.07, -0.41], [0.09, -0.19], [0, -0.185]], 0, 0, 0, 8)
  const lg = L.mesh(OLD), lamps: THREE.Object3D[] = []; for (const [x, y, z] of [[OUT + 0.02, TOP - 0.03, RF - 0.02], [-(OUT + 0.02), TOP - 0.03, RF - 0.02], [0.5, TOP + 0.20, RB - 0.02]]) { const m = lamps.length ? new THREE.Mesh(lg.geometry, lg.material) : lg; m.castShadow = true; m.position.set(x, y, z); root.add(m); lamps.push(m); swing.push(m) }
  return { root, pole, wheels, lamps, swing }
}

export interface Puller { root: THREE.Object3D; update(dt: number, s: { speed: number; turn: number }, cam?: THREE.Vector3): void; talk(on: boolean): void; lookAt(p: THREE.Vector3 | null): void; height: number }
/** One post by the road: a turned post, an iron arm, a brass bell with a rope, a painted wheel for a sign. The bell is a mesh of its own, so that it can swing. */
export function makePost() {
  const b = new Batch(71), k = new Batch(72); b.use('stone', '#a99c84', { moss: 0.45 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; b.blob(0.12, 0.09, 0.10, Math.cos(a) * 0.17, 0.03, Math.sin(a) * 0.17, { cuts: 4 }) }
  b.use('wood', '#8a6a4a', { moss: 0.12, v: 0.05 }); b.box(0.13, 2.2, 0.13, 0, 1.05, 0, 0, 0, 0, 0.03); b.use('wood', RED); b.box(0.17, 0.05, 0.17, 0, 2.16, 0); for (const s of [1, -1]) b.box(0.30, 0.03, 0.42, s * 0.11, 2.27, 0, 0, 0, -s * 0.62); b.use('metal', '#3a3733'); b.tube(spline([[0, 1.72, 0], [0.18, 1.98, 0], [0.42, 2.02, 0], [0.56, 1.92, 0]], 12), 0.017, 6); b.tube(spline([[0, 1.45, 0], [0.20, 1.55, 0], [0.30, 1.80, 0], [0.24, 1.98, 0]], 12), 0.011, 5)
  b.use('wood', CREAM); b.push(0, 1.22, 0.085, 0, Math.PI / 2); b.lathe([[0.16, 0], [0.20, 0], [0.20, 0.03], [0.16, 0.03], [0.16, 0]], 0, 0, 0, 22); b.use('wood', RED); b.lathe([[0, 0], [0.045, 0], [0.04, 0.045], [0, 0.05]], 0, 0, 0, 12); b.use('wood', CREAM); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; b.beam([Math.cos(a) * 0.03, 0.015, Math.sin(a) * 0.03], [Math.cos(a) * 0.17, 0.015, Math.sin(a) * 0.17], 0.02, 0.02) } b.pop()
  k.use('metal', '#e0ae4c', { rough: 0.28 }); k.lathe([[0.125, -0.24], [0.135, -0.235], [0.115, -0.19], [0.085, -0.13], [0.075, -0.07], [0.045, -0.03], [0, -0.022]], 0, 0, 0, 20); k.lathe([[0, -0.03], [0.07, -0.08], [0.108, -0.19], [0.123, -0.24]], 0, 0, 0, 20); k.tube([[0, 0, 0], [0, -0.03, 0]], 0.014, 6); k.use('metal', '#3a3733'); k.ball(0.03, 0, -0.245, 0, 1, 1); k.use('cloth', '#c9b48a'); k.tube(sag([0, -0.27, 0], [0, -0.52, 0.02], 0.0, 6), 0.012, 5); k.use('cloth', '#b8402f'); k.blob(0.032, 0.055, 0.032, 0, -0.55, 0.02, { amp: 0, d: 1 })
  return { post: b.geometry(), bell: k.geometry(), arm: [0.56, 1.92, 0] as P3 }
}
