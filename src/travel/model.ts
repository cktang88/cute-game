/**
 * The wagon, after the painted living-wagons of the English roads: crimson panels with gilded carving, an arched roof on ribs, cream running gear, back wheels
 * larger than the front. Open at the front half so that whoever rides is seen. +z is forward, origin on the ground under the front axle.
 */
import * as THREE from 'three'
import { barrel, crate } from '../explore/arch.ts'
import { Batch, sag, spline, type P3 } from '../explore/kit.ts'
import { uber, uberDouble } from '../explore/material.ts'

export const FRONT = 0.44, REAR = 0.62, BASE = 2.15, /** half the track */ TRACK = 0.84, /** where one sits: x, y, z */ SEAT: P3 = [0.27, 1.27, 0.33], HITCH = 2.35
const RED = '#8f2532', DEEP = '#6d1a28', GOLD = '#d9a94a', CREAM = '#ecd9ab', GREEN = '#2f6656', WOOD = '#8a5f3e'
function wheel(r: number, n: number) {
  const b = new Batch(77 + n), T = 0.075, N = 36
  const ring = (R: number, w: number, col: string, surf: 'wood' | 'metal') => { b.use(surf, col, { v: 0.03 }); b.push(0, 0, 0, 0, 0, Math.PI / 2); b.lathe([[R - w, -T / 2], [R, -T / 2], [R + 0.004, 0], [R, T / 2], [R - w, T / 2], [R - w, -T / 2]], 0, 0, 0, N); b.pop() }
  ring(r - 0.016, 0.075, CREAM, 'wood'); ring(r, 0.018, '#55504b', 'metal')
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), P = (q: number): P3 => [0, c * q, s * q]; b.use('wood', CREAM, { v: 0.04 }); b.tube([P(0.08), P(r * 0.35), P(r * 0.62), P(r - 0.08)], t => 0.027 - 0.010 * Math.sin(t * Math.PI), 6, false); b.use('plain', RED, { rough: 0.5 }); b.tube([P(r * 0.42), P(r * 0.5), P(r * 0.58)], t => 0.022 + 0.012 * Math.sin(t * Math.PI), 7, false) }
  b.use('wood', RED, { v: 0 }); b.push(0, 0, 0, 0, 0, Math.PI / 2); b.lathe([[0, -0.13], [0.06, -0.13], [0.085, -0.05], [0.098, 0], [0.085, 0.05], [0.06, 0.13], [0, 0.13]], 0, 0, 0, 18); b.use('metal', GOLD, { rough: 0.35 }); for (const y of [-0.10, 0.10]) b.lathe([[0.066, y - 0.018], [0.082, y - 0.012], [0.082, y + 0.012], [0.066, y + 0.018]], 0, 0, 0, 18); b.pop()
  return b.mesh(uber)
}
/** A gilded curl with leaves, flat against a panel that faces +x. */
function scroll(b: Batch, z: number, y: number, s: number, dir: number, x: number) {
  b.use('metal', GOLD, { rough: 0.42, v: 0.05 }); const p: P3[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = t * 5.4, r = s * (1 - t * 0.78) * 0.5; p.push([x, y + Math.sin(a) * r, z + dir * (Math.cos(a) * r - s * 0.5)]) } b.tube(p, t => (0.017 - 0.008 * t) * (0.6 + s * 1.2), 6)
  for (const [q, k] of [[0.55, 1], [1.5, 0.8], [2.6, 0.6]] as const) { const r = s * (0.5 - q * 0.05); b.blob(0.012, 0.022 * k + 0.012, 0.05 * k * (0.5 + s), x, y + Math.sin(q) * r * 1.12, z + dir * (Math.cos(q) * r * 1.12 - s * 0.5), { amp: 0, d: 1 }) }
}
export interface Wagon { root: THREE.Group; /** turns with the front axle; shafts and whoever pulls hang on it */ pole: THREE.Group; wheels: THREE.Object3D[]; lamps: THREE.Object3D[]; swing: THREE.Object3D[]; bells: THREE.Object3D }
export function makeWagon(low: boolean): Wagon {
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
    for (const [z, h] of [[-2.28, 0.86], [-1.44, 0.86], [BACK + 0.10, 0.82]] as const) { c.use('cloth', '#e9c46a', { v: 0.06 }); const y1 = TOP - 0.06, P: P3[][] = []; for (let i = 0; i <= 7; i++) { const t = i / 7, y = y1 - t * h, w = 0.13 * (1 - 0.72 * Math.sin(Math.min(1, t * 1.35) * Math.PI) ** 2) + 0.02; P.push(Array.from({ length: 7 }, (_, k) => [s * (at(y) - 0.05 - 0.018 * Math.sin(k * 2.4)), y, z + (k / 6 - 0.5) * 2 * w])) } for (let i = 0; i < 7; i++) for (let k = 0; k < 6; k++) c.quad(P[i][k], P[i][k + 1], P[i + 1][k + 1], P[i + 1][k]) }
  }
  // back wall, a half door, a round window above it
  for (let i = 0; i < 9; i++) { const x = -HW + (i + 0.5) * HW * 2 / 9; b.use('wood', i > 2 && i < 6 ? GREEN : RED, { v: 0.05 }); b.beam([x, FL + 0.03, Z0], [x * OUT / HW, TOP + 0.06, Z0], HW * 2 / 9 * 1.12, 0.03, 0.006, Math.PI / 2) } b.use('metal', GOLD, { rough: 0.4 }); b.push(0, 1.86, Z0 - 0.03, 0, Math.PI / 2); b.lathe([[0.20, 0], [0.235, 0], [0.235, 0.03], [0.20, 0.03]], 0, 0, 0, 24); b.use('window', '#ffcf80'); b.lathe([[0, 0.012], [0.2, 0.012]], 0, 0, 0, 24); b.pop()
  // roof: ribs, boards, a gilded edge; longer than the body at the front, for shade
  const arc = (x: number) => TOP + RISE * (1 - (x / (OUT + 0.10)) ** 2), RF = Z1 + 0.16, RB = Z0 - 0.16, NR = low ? 10 : 14
  for (let i = 0; i < NR; i++) { const x0 = (-1 + i / NR * 2) * (OUT + 0.10), x1 = (-1 + (i + 1) / NR * 2) * (OUT + 0.10), m = (x0 + x1) / 2, a = Math.atan2(arc(x1) - arc(x0), x1 - x0); b.use('wood', i % 2 ? '#3a7563' : GREEN, { v: 0.05 }); b.box(Math.hypot(x1 - x0, arc(x1) - arc(x0)) + 0.012, 0.03, RF - RB, m, arc(m), (RF + RB) / 2, 0, 0, a) }
  const hoop = (z: number, r: number, dy: number, col: string, surf: 'wood' | 'metal') => { b.use(surf, col, { v: 0.04 }); b.tube(Array.from({ length: 19 }, (_, i) => { const x = (-1 + i / 9) * (OUT + 0.10); return [x, arc(x) + dy, z] as P3 }), r, 6) }
  for (const z of [Z0 + 0.05, -1.95, -0.98, -0.18, Z1]) hoop(z, 0.024, -0.035, CREAM, 'wood'); for (const z of [RF, RB]) { hoop(z, 0.034, 0, RED, 'wood'); hoop(z + Math.sign(z + 1) * 0.034, 0.012, 0, GOLD, 'metal'); for (let i = 0; i < 9; i++) { const x = (-0.88 + i * 0.22) * (OUT + 0.06); b.use('wood', GOLD); b.blob(0.075, 0.075, 0.02, x, arc(x) - 0.055, z, { amp: 0, d: 1 }) } }
  for (const s of [1, -1]) { b.use('wood', RED); b.beam([s * (OUT + 0.10), TOP, RB], [s * (OUT + 0.10), TOP, RF], 0.05, 0.05) }
  // luggage of half the village, tied down
  const T = (x: number) => arc(x) + 0.02; crate(b, -0.22, T(0.4), -2.2, 0.46, 0.2, '#c8492f'); barrel(b, 0.36, T(0.55), -2.3, 0.44, '#7a5638'); b.use('wood', '#7c4a35', { v: 0.06 }); b.box(0.62, 0.26, 0.40, 0.05, T(0.3) + 0.13, -1.55, 0.12); b.use('metal', GOLD, { rough: 0.4 }); for (const x of [-0.14, 0.24]) b.box(0.05, 0.275, 0.415, x, T(0.3) + 0.13, -1.55, 0.12)
  b.use('cloth', '#4f7fa3', { v: 0.05 }); b.push(-0.38, T(0.5) + 0.10, -1.42, 0.25); b.tube([[0, 0, -0.5], [0, 0.01, -0.2], [0, 0.0, 0.2], [0, 0, 0.5]], (_, a) => 0.10 + 0.007 * Math.sin(a * 5), 14); b.use('cloth', '#f0d58c'); for (const z of [-0.28, 0.28]) b.tube([[0, 0, z - 0.02], [0, 0, z + 0.02]], 0.110, 14); b.pop()
  b.use('wood', '#c39a5c', { v: 0.1 }); b.lathe([[0, 0], [0.19, 0], [0.235, 0.17], [0.215, 0.18], [0.18, 0.03], [0, 0.03]], 0.40, T(0.5), -1.10, 16, 0.03); for (let i = 0; i < 9; i++) { b.use('plain', ['#e8b33d', '#d9573a', '#8fb04a'][i % 3], { rough: 0.45 }); b.ball(0.065, 0.40 + Math.cos(i * 2.4) * 0.10, T(0.5) + 0.19 + 0.02 * (i % 2), -1.10 + Math.sin(i * 2.4) * 0.10, 1, 1) }
  b.use('cloth', '#b9a27a'); for (const [z, h, k] of [[-2.2, 0.47, 0.47], [-1.58, 0.21, 0.27]] as const) b.tube([[-(OUT + 0.10), TOP + 0.02, z], [-0.62, T(0.62) + h * 0.55, z], [-0.46, T(0.4) + h, z], [0, T(0.2) + k, z], [0.34, T(0.3) + k, z], [0.60, T(0.6) + k * 0.8, z], [OUT + 0.10, TOP + 0.02, z]], 0.013, 5, false)
  // bench at the front, cushions and rugs behind it
  b.use('wood', WOOD); b.box(HW * 2 - 0.02, 0.05, 0.44, 0, 1.17, SEAT[2] - 0.04); for (const x of [-0.5, 0.5]) b.box(0.06, 0.26, 0.36, x, 1.02, SEAT[2] - 0.04); b.use('wood', GREEN); b.beam([-HW, 1.58, SEAT[2] - 0.32], [HW, 1.58, SEAT[2] - 0.32], 0.05, 0.09); for (let i = 0; i < 9; i++) b.tube([[-0.56 + i * 0.14, 1.18, SEAT[2] - 0.27], [-0.56 + i * 0.14, 1.38, SEAT[2] - 0.30], [-0.56 + i * 0.14, 1.56, SEAT[2] - 0.32]], t => 0.014 + 0.008 * Math.sin(t * 3.14), 6, false)
  const pillow = (x: number, y: number, z: number, w: number, h: number, d: number, col: string, ry = 0, rx = 0) => { b.use('cloth', col, { v: 0.05 }); b.push(x, y, z, ry, rx); b.blob(w, h, d, 0, 0, 0, { d: 3, amp: 0.03, fn: p => { const k = Math.max(Math.abs(p.x) / w, Math.abs(p.z) / d); p.x *= 1 + 0.16 * (Math.abs(p.z) / d) ** 2; p.z *= 1 + 0.16 * (Math.abs(p.x) / w) ** 2; p.y *= 1 - 0.35 * k * k } }); b.pop() }
  pillow(0.30, 1.225, SEAT[2] - 0.02, 0.30, 0.075, 0.23, '#c65b4a'); pillow(-0.32, 1.225, SEAT[2] - 0.02, 0.30, 0.075, 0.23, '#e0a93f')
  b.use('cloth', '#7a3f52', { v: 0.03 }); b.box(1.2, 0.03, 1.5, 0, FL + 0.035, -1.9); for (const [x, y, z, col, r] of [[-0.42, 1.03, -2.42, '#d98c3f', 0.3], [0.05, 1.05, -2.48, '#4f7fa3', -0.1], [0.45, 1.02, -2.35, '#c65b4a', -0.5], [-0.46, 1.02, -1.85, '#7f9a4a', 1.3], [0.48, 1.0, -1.7, '#e6cf9a', 1.5]] as const) pillow(x, y, z, 0.25, 0.12, 0.20, col, r, -0.25)
  // step at the side, between the wheels
  for (const s of [1, -1]) { b.use('metal', '#4a4642'); for (const z of [-0.98, -0.66]) b.tube([[s * 0.68, 0.84, z], [s * 0.82, 0.62, z], [s * 0.86, 0.42, z]], 0.014, 5); b.use('wood', CREAM); b.box(0.2, 0.03, 0.40, s * 0.87, 0.42, -0.82); b.box(0.17, 0.03, 0.40, s * 0.79, 0.64, -0.82) }
  const body = b.mesh(uber); body.name = 'wagon body'; root.add(body); const cloth = c.mesh(uberDouble); cloth.name = 'wagon curtains'; root.add(cloth)
  // front axle and shafts
  const p = new Batch(4209); p.use('wood', CREAM, { v: 0.05 }); p.beam([-TRACK, FRONT, 0], [TRACK, FRONT, 0], 0.10, 0.10); p.box(0.9, 0.09, 0.14, 0, 0.60, 0); p.use('metal', '#4a4642'); p.lathe([[0.30, 0.655], [0.33, 0.655], [0.33, 0.69], [0.30, 0.69]], 0, 0, 0, 24)
  for (const s of [1, -1]) { p.use('wood', RED, { v: 0.04 }); p.tube(spline([[s * 0.36, 0.52, -0.1], [s * 0.42, 0.56, 0.5], [s * 0.58, 0.72, 1.2], [s * 0.60, 0.84, 2.2], [s * 0.55, 0.88, 3.05], [s * 0.60, 0.90, 3.2]], 22), t => 0.036 - 0.012 * t, 8); p.use('metal', GOLD, { rough: 0.4 }); for (const z of [1.3, 2.35, 3.0]) p.tube([[s * 0.595 - s * (z > 2.9 ? 0.04 : 0), z > 2.9 ? 0.88 : z > 2 ? 0.85 : 0.74, z - 0.03], [s * 0.595 - s * (z > 2.9 ? 0.04 : 0), z > 2.9 ? 0.88 : z > 2 ? 0.85 : 0.74, z + 0.03]], 0.042, 8) }
  const front = p.mesh(uber); front.name = 'wagon shafts'; pole.add(front); root.add(pole)
  const wheels: THREE.Object3D[] = []; for (const [r, n, z, g] of [[FRONT, 10, 0, pole], [REAR, 12, -BASE, root]] as const) { const w = wheel(r, n); for (const s of [1, -1]) { const m = s > 0 ? w : new THREE.Mesh(w.geometry, w.material); m.castShadow = m.receiveShadow = true; m.position.set(s * (TRACK + 0.04), r, z); m.userData.r = r; g.add(m); wheels.push(m) } }
  // lanterns that swing: two at the front, one behind
  const L = new Batch(4210); L.use('metal', '#b98b45', { rough: 0.4 }); L.tube([[0, 0, 0], [0, -0.10, 0]], 0.008, 4); L.lathe([[0.02, -0.10], [0.05, -0.12], [0.115, -0.17], [0.115, -0.185]], 0, 0, 0, 8); L.lathe([[0.10, -0.42], [0.105, -0.44], [0.05, -0.47], [0, -0.47]], 0, 0, 0, 8); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; L.beam([Math.cos(a) * 0.10, -0.18, Math.sin(a) * 0.10], [Math.cos(a) * 0.085, -0.42, Math.sin(a) * 0.085], 0.012, 0.012) } L.use('glow', '#ffb04a', { em: -1.7, v: 0 }); L.lathe([[0, -0.41], [0.07, -0.41], [0.09, -0.19], [0, -0.185]], 0, 0, 0, 8)
  const lg = L.mesh(uber), lamps: THREE.Object3D[] = []; for (const [x, y, z] of [[OUT + 0.02, TOP - 0.03, RF - 0.02], [-(OUT + 0.02), TOP - 0.03, RF - 0.02], [0.5, TOP + 0.20, RB - 0.02]]) { const m = lamps.length ? new THREE.Mesh(lg.geometry, lg.material) : lg; m.castShadow = true; m.position.set(x, y, z); root.add(m); lamps.push(m); swing.push(m) }
  const B = new Batch(4211); B.use('cloth', '#6b3a2a', { v: 0 }); B.tube([[-0.36, 0, 0], [-0.2, 0.10, 0.02], [0, 0.13, 0.03], [0.2, 0.10, 0.02], [0.36, 0, 0]], 0.03, 6); for (let i = 0; i < 7; i++) { const t = i / 6, x = -0.33 + 0.66 * t, y = 0.12 * (1 - (t * 2 - 1) ** 2) - 0.03; B.use('metal', GOLD, { rough: 0.3 }); B.ball(0.043, x, y - 0.02, 0.05, 1, 2); B.use('plain', '#2b1b12'); B.box(0.05, 0.007, 0.012, x, y - 0.045, 0.085) }
  const bells = B.mesh(uber); bells.name = 'harness bells'; return { root, pole, wheels, lamps, swing, bells }
}

export interface Puller { root: THREE.Object3D; update(dt: number, s: { speed: number; turn: number }): void; talk(on: boolean): void; lookAt(p: THREE.Vector3 | null): void; height: number }
/** A plain stand-in until the critters stream's own animal is there: large, brown and in no hurry. */
export function standIn(): Puller {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), b = new Batch(61), h = new Batch(62), l = new Batch(63), FUR = '#93643f', DARK = '#6b452c'; root.add(body); body.add(head)
  b.use('bark', FUR, { rough: 1, v: 0 }); b.use('plain', FUR, { rough: 1, v: 0 }); b.blob(0.50, 0.50, 0.98, 0, 0.88, -0.05, { d: 4, amp: 0.02, fn: p => { p.y += 0.05 * Math.cos(p.z * 2.4); const k = p.z > 0.4 ? 1 - (p.z - 0.4) * 0.35 : 1; p.x *= k } }); b.blob(0.34, 0.40, 0.42, 0, 1.12, 0.72, { d: 3, amp: 0.02 })
  h.use('plain', FUR, { rough: 1, v: 0 }); h.blob(0.27, 0.28, 0.46, 0, 0, 0.24, { d: 4, amp: 0.015, fn: p => { if (p.z > 0.2) { p.x *= 0.92; p.y *= 0.95 } } }); h.use('plain', DARK, { rough: 0.9, v: 0 }); h.blob(0.215, 0.20, 0.12, 0, -0.02, 0.63, { d: 3, amp: 0.01 }); h.use('plain', '#2a1a12', { rough: 0.4, v: 0 }); for (const s of [1, -1]) { h.ball(0.03, s * 0.07, 0.04, 0.735, 0.7, 2); h.ball(0.042, s * 0.235, 0.12, 0.22, 0.6, 2) } h.use('plain', DARK, { rough: 1, v: 0 }); for (const s of [1, -1]) h.blob(0.075, 0.075, 0.04, s * 0.19, 0.27, -0.04, { d: 2, amp: 0 })
  h.use('cloth', '#d9b566', { v: 0.04 }); h.push(0, 0.27, 0.06, 0, 0.12); h.lathe([[0.36, 0], [0.37, 0.02], [0.17, 0.05], [0.15, 0.17], [0.09, 0.20], [0, 0.205]], 0, 0, 0, 22, 0.02); h.use('cloth', '#b8402f'); h.lathe([[0.172, 0.05], [0.178, 0.055], [0.165, 0.095], [0.155, 0.095]], 0, 0, 0, 22); h.pop()
  body.add(b.mesh(uber)); head.add(h.mesh(uber)); head.position.set(0, 1.30, 0.88); l.use('plain', DARK, { rough: 1, v: 0 }); l.tube([[0, 0, 0], [0, -0.22, 0.01], [0, -0.44, 0], [0, -0.55, 0.03]], t => 0.13 - 0.045 * t, 12); l.blob(0.095, 0.05, 0.13, 0, -0.56, 0.05, { d: 2, amp: 0 }); const lm = l.mesh(uber), legs: THREE.Object3D[] = []
  for (const [x, z] of [[0.27, 0.62], [-0.27, 0.62], [0.27, -0.66], [-0.27, -0.66]]) { const m = legs.length ? new THREE.Mesh(lm.geometry, lm.material) : lm; m.castShadow = true; m.position.set(x, 0.60, z); root.add(m); legs.push(m) }
  let ph = 0, go = 0, t = 0, say = false; return { root, height: 1.75, talk(on) { say = on }, lookAt() { /* the stand-in looks where it is going */ }, update(dt, s) {
    t += dt; go += (Math.min(1, s.speed / 1.2) - go) * Math.min(1, dt * 6); ph += s.speed * dt * 3.3; legs.forEach((m, i) => { const a = ph + [0, Math.PI, Math.PI * 1.25, Math.PI * 0.25][i]; m.rotation.x = Math.sin(a) * 0.42 * go; m.position.y = 0.60 + Math.max(0, Math.cos(a)) * 0.05 * go })
    body.position.y = Math.abs(Math.sin(ph)) * 0.025 * go + Math.sin(t * 1.4) * 0.006; body.rotation.z = Math.sin(ph) * 0.018 * go; head.rotation.x = 0.05 + Math.sin(ph * 2) * 0.03 * go + Math.sin(t * 0.7) * 0.03 + (say ? Math.sin(t * 9) * 0.05 : 0); head.rotation.y = s.turn * 0.5 } }
}
/** One post by the road: a turned post, an iron arm, a brass bell with a rope, a painted wheel for a sign. The bell is a mesh of its own, so that it can swing. */
export function makePost() {
  const b = new Batch(71), k = new Batch(72); b.use('stone', '#a99c84', { moss: 0.45 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; b.blob(0.12, 0.09, 0.10, Math.cos(a) * 0.17, 0.03, Math.sin(a) * 0.17, { cuts: 4 }) }
  b.use('wood', '#8a6a4a', { moss: 0.12, v: 0.05 }); b.box(0.13, 2.2, 0.13, 0, 1.05, 0, 0, 0, 0, 0.03); b.use('wood', RED); b.box(0.17, 0.05, 0.17, 0, 2.16, 0); for (const s of [1, -1]) b.box(0.30, 0.03, 0.42, s * 0.11, 2.27, 0, 0, 0, -s * 0.62); b.use('metal', '#3a3733'); b.tube(spline([[0, 1.72, 0], [0.18, 1.98, 0], [0.42, 2.02, 0], [0.56, 1.92, 0]], 12), 0.017, 6); b.tube(spline([[0, 1.45, 0], [0.20, 1.55, 0], [0.30, 1.80, 0], [0.24, 1.98, 0]], 12), 0.011, 5)
  b.use('wood', CREAM); b.push(0, 1.22, 0.085, 0, Math.PI / 2); b.lathe([[0.16, 0], [0.20, 0], [0.20, 0.03], [0.16, 0.03], [0.16, 0]], 0, 0, 0, 22); b.use('wood', RED); b.lathe([[0, 0], [0.045, 0], [0.04, 0.045], [0, 0.05]], 0, 0, 0, 12); b.use('wood', CREAM); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; b.beam([Math.cos(a) * 0.03, 0.015, Math.sin(a) * 0.03], [Math.cos(a) * 0.17, 0.015, Math.sin(a) * 0.17], 0.02, 0.02) } b.pop()
  k.use('metal', '#e0ae4c', { rough: 0.28 }); k.lathe([[0.125, -0.24], [0.135, -0.235], [0.115, -0.19], [0.085, -0.13], [0.075, -0.07], [0.045, -0.03], [0, -0.022]], 0, 0, 0, 20); k.lathe([[0, -0.03], [0.07, -0.08], [0.108, -0.19], [0.123, -0.24]], 0, 0, 0, 20); k.tube([[0, 0, 0], [0, -0.03, 0]], 0.014, 6); k.use('metal', '#3a3733'); k.ball(0.03, 0, -0.245, 0, 1, 1); k.use('cloth', '#c9b48a'); k.tube(sag([0, -0.27, 0], [0, -0.92, 0.02], 0.0, 6), 0.012, 5); k.use('cloth', '#b8402f'); k.blob(0.032, 0.055, 0.032, 0, -0.95, 0.02, { amp: 0, d: 1 })
  return { post: b.geometry(), bell: k.geometry(), arm: [0.56, 1.92, 0] as P3 }
}
