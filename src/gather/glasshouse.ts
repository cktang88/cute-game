/** For cups: three coffee shrubs under glass beside the potting shed, and the honey the lavender bees can spare. Tea grows by itself on the Steaming Terraces (wild.ts). */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { heightAt, poi } from '../world/layout.ts'
import { at, C, GOLDEN, hash1, mix, mul, n3, palmLeaf, ring, Sculpt, ss, TAU, type P3, type Surf } from './geo.ts'
import { plantMat } from './materials.ts'
import { bakeShadows, fixed } from './lod.ts'
import { busy, burst, collect, contact, glint, note, ringPop, sound } from './fx.ts'
import { extraGlints } from './wild.ts'
import { trug } from './trug.ts'
const X = -25.2, Z = 58.75, W = 1.72, D = 0.72, FRONT = 1.62, BACK = 2.12, TUB = 0.42 // opens towards the lane, back to the garden fence
const GROW = 30, WET = 16, DRY_OK = 4 // game hours: a crop, a watering, and how long it may stand dry and still be perfect
interface Shrub { x: number; y: number; z: number; prog: number; wet: number; dry: number; sway: number; twigs: THREE.Object3D; tips: P3[] }
const shrubs: Shrub[] = []; let ctx: Ctx, cherries: THREE.InstancedMesh, dirty = true, clock = -1, tick = 0
const now = () => ctx.clock.day * 24 + ctx.clock.hour
// ---------------------------------------------------------------- models
/** Old glass: clear when you look through it, sky where it leans away, a streak where the light catches, and breath in the lower corners. No two panes quite the same. */
const pane = new THREE.MeshPhysicalMaterial({ color: '#a9d6cd', transparent: true, opacity: 0.1, roughness: 0.06, metalness: 0, side: THREE.DoubleSide, depthWrite: false, specularIntensity: 1 })
pane.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = aP;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <opaque_fragment>', `
    float h1 = fract(vP.z * 7.31), h2 = fract(vP.z * 13.7), h3 = fract(vP.z * 29.3), rimK = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2);
    vec2 q = vP.xy * vec2(1.6, 2.4) + vP.z * 40.0; float bl = 0.5 + 0.25 * sin(q.x * 3.1 + sin(q.y * 2.3) * 1.7) + 0.25 * sin(q.y * 4.3 + sin(q.x * 2.9 + 1.0) * 1.3); // soft blotches of old sky
    float sx = vP.x + vP.y * mix(0.3, 0.8, h2) - h1 * 0.9, w = mix(0.06, 0.34, h3), streak = step(0.62, h2) * smoothstep(0.0, 0.12, sx) * smoothstep(w + 0.12, w, sx) * (0.4 + 0.6 * bl);
    float mist = smoothstep(0.35 + 0.5 * h3, 0.0, vP.y + (bl - 0.5) * 0.3) * (0.25 + 0.75 * h1), frame = smoothstep(0.09, 0.0, min(min(vP.x, 1.0 - vP.x), min(vP.y, 1.0 - vP.y)) + (bl - 0.5) * 0.05);
    vec3 lit = outgoingLight / max(diffuseColor.rgb, vec3(0.2)); outgoingLight = mix(outgoingLight, lit * vec3(0.93, 0.98, 1.0), clamp(streak * 0.7 + mist * 0.6 + rimK * 0.6, 0.0, 1.0));
    diffuseColor.a = 0.05 + 0.1 * h2 + 0.1 * bl * h3 + 0.45 * rimK + 0.16 * streak + 0.26 * mist + 0.14 * frame;\n#include <opaque_fragment>`)
}
/** Where cherries sit along the branches; the same for the leaves and the fruit. */
function branches(k: number) { const out: { a: number; y: number; L: number }[] = []; for (let i = 0; i < 9; i++) { const t = i / 8; for (const q of [0, 1]) out.push({ a: i * 1.5708 + q * Math.PI + k + hash1(i + q * 9 + k * 5) * 0.5, y: 0.24 + t * 0.68, L: (0.4 - t * 0.26) * (0.85 + hash1(i * 3 + q + k) * 0.3) }) } return out }
const along = (b: { a: number; y: number; L: number }, t: number): P3 => [Math.sin(b.a) * b.L * t, b.y + 0.07 * t - 0.11 * t * t, Math.cos(b.a) * b.L * t]
function shrubModel(k: number) {
  const s = new Sculpt(0.9), far = s.d < 0.12, leaf: Surf = [0.42, 0.6, 0, 0], A = C('#1f5a2c'), B = C('#3f9440'), N = C('#9ad05a')
  s.tube([[0, -0.05, 0], [0.015, 0.4, -0.01], [-0.01, 0.95, 0.01]], t => 0.024 * (1.1 - t * 0.7), (_u, v) => mix(C('#7a6248'), C('#7f9a52'), v), { nu: 7, nv: 8, s: [0.1, 0, 0, 0] })
  branches(k).forEach((b, i) => { if (!far) s.tube([along(b, 0), along(b, 0.5), along(b, 1)], 0.008, C('#7a8a4a'), { nu: 4, nv: 5, s: leaf })
    for (const t of far ? [0.7] : [0.42, 0.72, 1]) for (const q of [-1, 1]) { const p = along(b, t), h = hash1(i * 7 + t * 10 + q); s.leaf({ m: at(p[0], p[1], p[2], 0, b.a + q * (t === 1 ? 0.35 : 0.95), 0).multiply(at(0, 0, 0, 1.25 + h * 0.25, 0, q * 0.15)), len: (far ? 0.34 : 0.235) * (0.85 + h * 0.35), w: far ? 0.1 : 0.058, bend: 0.75, fold: 0.22, ruffle: 0.012, rf: 9, belly: 0.95, tip: 0.35, c: mix(A, B, h * 0.4), c2: mix(B, N, t === 1 && h > 0.5 ? 0.6 : 0.1), vein: 0.35, veins: 6, nu: 6, nv: 12, s: leaf }) } })
  return s.geometry()
}
function houseModel() {
  const s = new Sculpt(0.9), g = new THREE.Group(), P = C('#d8e2d2'), Q = C('#b7cbb8'), y0 = 0.36, bar = (a: P3, b: P3, r: number) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), m = new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); s.surface({ nu: s.crude ? 4 : 8, nv: s.crude ? 1 : 3, close: true, m, s: [0.3, 0, 0, 0], p: (u, v) => { const k = Math.round(u * 8) & 7, e = [[1, -0.72], [1, 0.72], [0.72, 1], [-0.72, 1], [-1, 0.72], [-1, -0.72], [-0.72, -1], [0.72, -1]][s.crude ? k & 6 : k]; return [e[0] * r, (v - 0.5) * L, e[1] * r] }, c: (_u, _v, p) => mix(mix(Q, P, n3(p[0] * 2.5, p[1] * 2.5 + a[0], p[2] * 2.5)), C('#8d7a5e'), ss(0.7, 0.8, n3(p[0] * 3 + a[0] * 3, p[1] * 3, p[2] * 3 + a[2])) * 0.35) }) }
  // brick footing on three sides, moss in the joints
  const wall = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0), n = Math.round(L / 0.24); if (s.crude) { s.surface({ nu: 4, nv: 3, close: true, m: at((x0 + x1) / 2, 0.17, (z0 + z1) / 2, 0, yaw, 0), s: [0.08, 0, 0, 0], p: (u, v) => { const q = (u + 0.125) * TAU; return [Math.sign(Math.cos(q)) * L / 2, (v - 0.5) * 0.36, Math.sign(Math.sin(q)) * 0.062] }, c: () => C('#a9603f') }); return } for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) { const t = (i + 0.5 + (r % 2) * 0.5) / n; if (t > 1) continue; const h = hash1(i * 3 + r * 31 + x0 * 7); s.surface({ nu: 12, nv: 4, close: true, m: at(x0 + (x1 - x0) * t, r * 0.09 + 0.02, z0 + (z1 - z0) * t, 0, yaw + (h - 0.5) * 0.04, 0), s: [0.08, 0, 0, 0], p: (u, v) => { const q = (u + 0.125) * TAU, c = Math.cos(q), d = Math.sin(q), e = (Math.abs(c) ** 7 + Math.abs(d) ** 7) ** (-1 / 7), k = v < 0.1 || v > 0.9 ? 0.05 : 1; return [c * e * 0.114 * k, (v - 0.5) * 0.082, d * e * 0.062 * k] }, c: (_u, _v, p) => mix(mix(C('#8f4a32'), C('#c97e58'), h * 0.7 + n3(p[0] * 20, p[1] * 20 + i, p[2] * 20) * 0.4), C('#6f8f42'), ss(0.66, 0.82, n3(p[0] * 7 + i * 0.3, r, p[2] * 7 + x0)) * 0.7) }) } }
  wall(-W, D, W, D); wall(-W, -D, -W, D); wall(W, -D, W, D)
  const E = FRONT, T = BACK + 0.2, xs = [-W, -W / 2, 0, W / 2, W], roof = (z: number) => T - (T - E) * Math.abs(z) / D
  // stout frame: corner posts, sills, eaves, ridge; then slim bars that hold the glass
  for (const x of [-W, W]) { for (const z of [-D, D]) bar([x, z < 0 ? 0 : y0, z], [x, E, z], 0.042); bar([x, E, -D], [x, T, 0], 0.036); bar([x, E, D], [x, T, 0], 0.036); bar([x, y0, -D], [x, y0, D], 0.036); bar([x, E, -D], [x, E, D], 0.024); bar([x, y0, 0], [x, T, 0], 0.016); bar([x, 1.0, -D], [x, 1.0, D], 0.013) }
  bar([-W, y0, D], [W, y0, D], 0.038); for (const z of [-D, D]) bar([-W - 0.05, E, z], [W + 0.05, E, z], 0.044); bar([-W - 0.09, T, 0], [W + 0.09, T, 0], 0.048)
  for (let i = 1; i < 8; i++) { const x = -W + i * W / 4, r = i % 2 ? 0.012 : 0.022; bar([x, y0, D], [x, E, D], r); for (const z of [-D, D]) bar([x, E, z], [x, T, 0], r) } bar([-W, 1.0, D], [W, 1.0, D], 0.013); for (const z of [-D, D]) bar([-W, roof(z / 2), z / 2], [W, roof(z / 2), z / 2], 0.012)
  // one light in the roof propped open, and curled brackets at the open side
  const vent = (x: number, t: number): P3 => [x, T + 0.02 - Math.sin(0.12) * t, -t * 0.62]; for (const x of [W / 4, W * 3 / 4]) bar(vent(x, 0), vent(x, 0.66), 0.018); bar(vent(W / 4, 0.66), vent(W * 3 / 4, 0.66), 0.018); bar([W / 2, roof(-0.38), -0.38], vent(W / 2, 0.62), 0.008)
  if (!s.crude) { for (let i = 0; i < 22; i++) { const x = -W + (i + 0.5) / 22 * 2 * W; s.leaf({ m: at(x, T + 0.04, 0), len: i % 2 ? 0.07 : 0.115, w: 0.022, bend: 0.01, tip: 0.35, c: P, c2: P, veins: 0, nu: 2, nv: 5, s: [0.3, 0, 0, 0] }) } for (const q of [-1, 1]) { s.ball(0.05, P, { m: at(q * (W + 0.09), T + 0.09, 0, 0, 0, 0, [1, 1.35, 1]), s: [0.3, 0, 0, 0] }); s.tube([[q * W, E - 0.42, -D], [q * (W - 0.1), E - 0.2, -D], [q * (W - 0.32), E - 0.05, -D]], 0.016, P, { nu: 6, nv: 9, s: [0.3, 0, 0, 0] }) } }
  // a vine that has found the way out: up the corner, through the open light and along the ridge
  const way: P3[] = [[W - 0.12, 0.4, D - 0.14], [W - 0.2, 1.2, D - 0.2], [W * 0.72, T - 0.32, 0.1], [W * 0.55, T + 0.08, -0.12], [W * 0.2, T + 0.1, -0.1], [-W * 0.25, T + 0.06, -0.16], [-W * 0.42, T - 0.12, -0.34]]; if (!s.crude) { s.tube(way, t => 0.014 * (1.2 - t), C('#7a8a4a'), { nu: 5, nv: 40, s: [0.1, 0.2, 0, 0] })
    const cv = new THREE.CatmullRomCurve3(way.map(p => new THREE.Vector3(...p))); for (let i = 0; i < 30; i++) { const p = cv.getPoint((i + 0.5) / 30), h = hash1(i * 7 + 3); palmLeaf(s, at(p.x, p.y, p.z, 0, i * 2.4, 0).multiply(at(0, 0, 0.02, 0.8 + h * 0.6, 0, 0)), 0.1 + h * 0.06, { seed: i, c: C('#3a7038'), mid: C('#74a843'), tip: C('#b9d066') }) } }
  // tubs, staves and hoops, a thermometer that has given up, a can
  for (let k = 0; k < 3; k++) s.with(at((k - 1) * 1.1, 0, 0.08), () => { s.lathe([[0, 0.02], [0.27, 0.02], [0.33, TUB], [0.35, TUB + 0.01], [0.31, TUB + 0.01], [0.3, TUB - 0.05], [0, TUB - 0.04]], (u, v, p) => v > 0.86 ? mix(C('#3e2a1e'), C('#6a4a32'), n3(p[0] * 20, k, p[2] * 20)) : mix(mix(C('#8a6440'), C('#c49a68'), n3(Math.floor(u * 16) * 3.1, p[1] * 5, k)), C('#5a3d28'), ss(0.42, 0.5, Math.abs(u * 16 % 1 - 0.5))), { nu: 48, nv: 16, s: [0.12, 0, 0, 0] }); for (const [y, r] of [[0.12, 0.292], [0.32, 0.32]]) s.tube(Array.from({ length: 17 }, (_, i): P3 => [Math.sin(i / 16 * TAU) * r, y, Math.cos(i / 16 * TAU) * r]), 0.012, C('#55565c'), { nu: 5, nv: 30, s: [0.6, 0, 0, 0.6] }) })
  // ivy at one corner, clover round the foot
  for (let i = 0; i < 46; i += s.crude ? 4 : 1) { const h = hash1(i * 5 + 1), t = Math.sqrt(hash1(i * 7)), y = t * 1.5; s.leaf({ m: at(W + 0.045, y, D - 0.1 - hash1(i * 11) * 0.6 * (1 - t * 0.6), 0, 1.57, 0).multiply(at(0, 0, 0, 0.35, 0, h * 6)), len: 0.1 + h * 0.06, w: 0.05, bend: 0.4, tip: 0.5, belly: 1.3, c: C('#2c6136'), c2: C('#74ad4c'), vein: 0.4, veins: 3, nu: 4, nv: 6, s: [0.4, 0.5, 0, 0] }) }
  g.add(new THREE.Mesh(s.geometry(), plantMat))
  const V: number[] = [], A: number[] = []; let id = 0
  const quad = (a: P3, b: P3, c: P3, d: P3) => { const h = hash1(++id * 3); for (const [p, u, v] of [[a, 0, 0], [b, 1, 0], [c, 1, 1], [a, 0, 0], [c, 1, 1], [d, 0, 1]] as [P3, number, number][]) { V.push(...p); A.push(u, v, h) } }
  for (let i = 0; i < 8; i++) { const x0 = -W + i * W / 4, x1 = x0 + W / 4; quad([x0, y0, D], [x1, y0, D], [x1, 1, D], [x0, 1, D]); quad([x0, 1, D], [x1, 1, D], [x1, E, D], [x0, E, D]); for (const z of [-D, D]) { if (z < 0 && (i === 5 || i === 6)) { quad(vent(x0, 0.66), vent(x1, 0.66), vent(x1, 0), vent(x0, 0)); continue } quad([x0, E, z], [x1, E, z], [x1, roof(z / 2), z / 2], [x0, roof(z / 2), z / 2]); quad([x0, roof(z / 2), z / 2], [x1, roof(z / 2), z / 2], [x1, T, 0], [x0, T, 0]) } }
  for (const x of [-W, W]) for (const z of [-D, 0]) { quad([x, y0, z], [x, y0, z + D], [x, 1, z + D], [x, 1, z]); quad([x, 1, z], [x, 1, z + D], [x, E, z + D], [x, E, z]); quad([x, E, z], [x, E, z + D], [x, roof(z + D), z + D], [x, roof(z), z]) }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); gg.setAttribute('aP', new THREE.Float32BufferAttribute(A, 3)); gg.computeVertexNormals(); const m = new THREE.Mesh(gg, pane); m.renderOrder = 3; g.add(m); return g
}
// ---------------------------------------------------------------- coffee
const ripe = (s: Shrub) => s.prog >= 1, PER = 26
const RED = new THREE.Color('#d3202a'), GREEN = new THREE.Color('#8fb04a'), GOLD = new THREE.Color('#f0a236'), col = new THREE.Color(), M = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3()
function draw() {
  shrubs.forEach((s, k) => { const w = s.sway < 1.2 ? Math.sin(s.sway * 21) * Math.exp(-s.sway * 4) * 0.12 : 0, thirst = s.wet <= 0 ? 0.05 : 0; s.twigs.rotation.set(thirst, 0, w); s.twigs.scale.set(1 + thirst * 0.6, 1 - thirst * 1.4, 1 + thirst * 0.6); s.twigs.updateMatrixWorld(true)
    for (let i = 0; i < PER; i++) { const p = s.tips[i], t = Math.max(0, Math.min(1, s.prog * 1.25 - hash1(i + k * 40) * 0.25)), r = 0.026 * ss(0.12, 0.75, t); V.set(p[0], p[1] - 0.02, p[2]).applyMatrix4(s.twigs.matrixWorld); cherries.setMatrixAt(k * PER + i, M.compose(V, Q0, S.set(r, r * 1.12, r))); col.copy(GREEN).lerp(GOLD, ss(0.7, 0.88, t)).lerp(RED, ss(0.85, 1, t)); cherries.setColorAt(k * PER + i, col) } })
  cherries.instanceMatrix.needsUpdate = true; cherries.instanceColor!.needsUpdate = true; dirty = false
}
function grow() { const t = now(), dh = clock < 0 ? 0 : t - clock; clock = t; if (dh <= 0) return; for (const s of shrubs) { const on = Math.min(dh, Math.max(0, s.wet)), was = s.wet > 0; s.wet = Math.max(0, s.wet - dh); if (ripe(s)) { if (was !== s.wet > 0) dirty = true; continue } s.dry += dh - on; s.prog = Math.min(1, s.prog + on / GROW); dirty = true; if (ripe(s) && Math.hypot(s.x - ctx.player.position.x, s.z - ctx.player.position.z) < 12) { sound('grow', V.set(s.x, s.y + 0.5, s.z), 1.2, 0.5); burst('spark', V, { n: 6, speed: 0.8, up: 1, size: 0.1, colors: ['#ffd2a0', '#ff8a70'] }) } } }
function pour(s: Shrub) {
  const p = new THREE.Vector3(s.x, s.y + 0.1, s.z); contact('water', p, () => { s.wet = WET; s.sway = 0; dirty = true; sound('water', p, 1.1, 0.9); burst('drop', p.clone().setY(p.y + 0.5), { n: 16, speed: 0.9, up: 0.8, size: 0.08, life: 0.5, gravity: 7, radius: 0.2, colors: ['#e6fbff', '#a4e2f7'] }) })
}
let picks = 0, pickAt = 0
function pick(s: Shrub) {
  const p = new THREE.Vector3(s.x, s.y + 0.6, s.z), best = s.dry <= DRY_OK; contact('pluck', p, () => {
    picks = ctx.time < pickAt ? picks + 1 : 0; pickAt = ctx.time + 6; s.prog = 0; s.dry = 0; s.sway = 0; dirty = true; sound('pluck', p, note(picks * 2), 0.8); burst('leaf', p, { n: 7, speed: 1, up: 1, size: 0.1, colors: ['#3f8a43', '#8fc65a'] }); if (best) ringPop(p, '#ffe08a', 1.2)
    const q = new THREE.Vector3(); for (let i = 0; i < 4; i++) { const t = s.tips[i * 6]; trug.drop(best ? 'perfect-coffee-cherry' : 'coffee-cherry', q.set(s.x + t[0], s.y + t[1], s.z + t[2]), { delay: i * 0.09, size: 0.24, up: 0.7 }) }
  })
}
const nearShrub = () => { const P = ctx.player.position; return shrubs.reduce((a, b) => Math.hypot(b.x - P.x, b.z - P.z) < Math.hypot(a.x - P.x, a.z - P.z) ? b : a) }
// ---------------------------------------------------------------- honey
const HIVE = { x: poi('lavender').x + 8.5, z: poi('lavender').z - 9 }, EVERY = 2
let hiveBack = 0
function honey() {
  const late = ctx.clock.hour >= 15 && ctx.clock.hour < 19, y = heightAt(HIVE.x, HIVE.z) + 0.95, P = ctx.player.position, d = Math.hypot(P.x - HIVE.x, P.z - HIVE.z) || 1, p = new THREE.Vector3(HIVE.x + (P.x - HIVE.x) / d * 0.5, y, HIVE.z + (P.z - HIVE.z) / d * 0.5)
  contact('pluck', p, () => { hiveBack = ctx.clock.day + EVERY; sound('gem', p, 0.7, 0.4); burst('spark', p, { n: 12, speed: 0.7, up: 1, size: 0.1, life: 0.9, colors: ['#ffd25a', '#fff0b8'] }); for (let i = 0; i < 2; i++) collect(late ? 'perfect-honey' : 'honey', p, { delay: 0.15 + i * 0.16, size: 0.4 }); ctx.ui.toast(late ? 'They have been at the lavender all day. You can tell' : 'They let you have two jars. You say thank you. It matters', { icon: ctx.items.icon('honey'), kind: 'good' }) })
}
export const cupSystem: System = {
  name: 'gather-cups',
  setup(c) {
    ctx = c; const y = heightAt(X, Z), home = new THREE.Group(); home.name = 'gather:glasshouse'; home.position.set(X, y, Z); c.spaces.world.scene.add(home); fixed(c, home, houseModel, {})
    for (let k = 0; k < 3; k++) { const h = new THREE.Group(); h.name = 'gather:coffee'; h.position.set(X + (k - 1) * 1.1, y + TUB - 0.02, Z + 0.08); c.spaces.world.scene.add(h); fixed(c, h, () => shrubModel(k), { k: 1.3 }); const bs = branches(k), tips = Array.from({ length: PER }, (_, i): P3 => { const b = bs[(i * 5 + 1) % bs.length], p = along(b, [0.36, 0.62, 0.86][i % 3]), a = i * GOLDEN; return [p[0] + Math.sin(a) * 0.026, p[1], p[2] + Math.cos(a) * 0.026] }); shrubs.push({ x: h.position.x, y: h.position.y, z: h.position.z, prog: k < 2 ? 1 : 0.6, wet: k < 2 ? 0 : 6, dry: k < 2 ? 9 : 0, sway: 9, twigs: h, tips }) }
    bakeShadows(c.spaces.world.scene, 'gather:glasshouse shadow')
    cherries = new THREE.InstancedMesh(new THREE.SphereGeometry(1, c.quality === 'low' ? 5 : 9, c.quality === 'low' ? 4 : 7), new THREE.MeshStandardMaterial({ roughness: 0.28 }), 3 * PER); cherries.name = 'gather:cherries'; cherries.receiveShadow = true; cherries.frustumCulled = false; cherries.userData.noReflect = true; c.spaces.world.scene.add(cherries); draw()
    const cols = c.spaces.world.colliders, y1 = y + 2; cols.add({ kind: 'box', x: X, z: Z + D, hx: W + 0.05, hz: 0.07, y0: y - 1, y1 }); for (const q of [-1, 1]) cols.add({ kind: 'box', x: X + q * W, z: Z, hx: 0.07, hz: D, y0: y - 1, y1 }); for (const s of shrubs) cols.add({ kind: 'circle', x: s.x, z: s.z, r: 0.34, y0: y - 1, y1: y + 1.3 })
    for (const s of shrubs) c.interactables.add({ space: 'world', position: new THREE.Vector3(s.x, s.y + 0.2, s.z - 0.1), radius: 1.7, prompt: () => nearShrub() !== s ? null : ripe(s) ? 'Pick coffee cherries' : s.wet <= 0 ? 'Water the coffee' : null, interact: () => { if (!busy()) ripe(s) ? pick(s) : pour(s) } })
    c.interactables.add({ space: 'world', position: new THREE.Vector3(HIVE.x, heightAt(HIVE.x, HIVE.z) + 0.8, HIVE.z), radius: 3, priority: 0.3, prompt: () => c.clock.day >= hiveBack ? 'Ask for some honey' : null, interact: () => { if (!busy()) honey() } })
    extraGlints.add(() => { for (const s of shrubs) if (ripe(s)) glint.add(s.x, s.y + 0.6, s.z, hash1(s.x), 1) })
    c.save.slice<{ t: number; s: number[][]; hive: number }>('cups', { save: () => ({ t: clock, s: shrubs.map(s => [+s.prog.toFixed(3), +s.wet.toFixed(2), +s.dry.toFixed(1)]), hive: hiveBack }), load: d => { clock = d.t; hiveBack = d.hive ?? 0; d.s.forEach((q, i) => { if (shrubs[i]) [shrubs[i].prog, shrubs[i].wet, shrubs[i].dry] = q }); dirty = true } })
  },
  update(c, dt) {
    tick -= dt; if (tick < 0) { tick = 0.3; grow() } const d = Math.hypot(c.player.position.x - X, c.player.position.z - Z); cherries.visible = c.space.id === 'world' && d < (c.quality === 'low' ? 12 : 45); if (!cherries.visible) return
    let anim = false; for (const s of shrubs) if (s.sway < 1.2) { s.sway += dt; anim = true } if (dirty || anim) draw()
  },
}
export const cupDev = { at: { x: X, z: Z - 1.5 }, hive: HIVE, state: () => `${shrubs.filter(ripe).length} of 3 shrubs ripe`, ripen(best = true) { for (const s of shrubs) { s.prog = 1; s.dry = best ? 0 : 9 } dirty = true }, bees() { hiveBack = 0 }, shrubs }
