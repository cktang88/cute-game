/** Down the grass on a tea tray. Three slopes in the downs have gates and a bell at the bottom, two of them a turf step to hop off; there is no clock on any of them. After the first ride the tray is yours, for whatever hill you like.
 *  The lens never dips, rolls or bounces with it: it keeps to a slow point of its own, and turns only gently (settings.calmCamera). */
import * as THREE from 'three'
import type { Carry, Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { quiet } from '../core/interact.ts'
import { registerItemAction } from '../ui/registry.ts'
import { settings } from '../core/settings.ts'
import { Batch } from '../explore/kit.ts'
import { uber, uberDouble } from '../explore/material.ts'
import { burst } from '../explore/mend.ts'
import { tone } from '../explore/sound.ts'
import { clearGround } from '../world/flora/api.ts'
import { canGo } from '../world/layout.ts'
import { wideHeight, wideReady } from '../world/wide/ground.ts'
import { bar } from './bar.ts'

const V = () => new THREE.Vector3(), cl = THREE.MathUtils.clamp, sm = THREE.MathUtils.smoothstep, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), WHITE = [392, 440, 494, 587, 659, 784, 880, 988, 1175]
interface Run { id: string; name: string; sign: string; pts: [number, number][]; /** along the way, metres, and how far to the side (right is positive) */ gates: [number, number][]; /** turf steps to hop off, metres along */ steps: number[]; col: [string, string] }
const RUNS: Run[] = [
  { id: 'long', name: 'The Long Bank', sign: 'Long, and polite until the last third.', pts: [[196, 396], [182, 390], [168, 385], [155, 379], [142, 370], [128, 366], [115, 359], [101, 354], [91, 354]], gates: [[16, 1], [28, -2.2], [40, 2.2], [52, -2], [64, 1.8], [80, -1.4], [92, 0]], steps: [46], col: ['#d2453f', '#f2ead8'] },
  { id: 'short', name: 'The Drop', sign: 'Short. One is at the bottom before one has decided.', pts: [[106, 498], [103, 483], [92, 474], [78, 469], [67, 465]], gates: [[12, -0.6], [22, -1.6], [32, 1.5], [43, 0]], steps: [], col: ['#2f7f8c', '#f2ead8'] },
  { id: 'bend', name: 'The Elbow', sign: 'It goes round the hill. So should you.', pts: [[-130, 270], [-124, 280], [-122, 292], [-123, 304], [-121, 316], [-119, 328], [-116, 339], [-116, 351], [-120, 363]], gates: [[14, -1.6], [25, 1.8], [37, -2], [50, 2], [63, -1.6], [76, 0]], steps: [56], col: ['#e2a53c', '#f2ead8'] },
  { id: 'far', name: 'The Far Side', sign: 'The gentle one. Take somebody\'s aunt.', pts: [[316, 360], [342, 374], [371, 380], [397, 394], [411, 405]], gates: [[14, 1.5], [30, -2], [46, 2], [62, -2], [78, 1.5], [92, 0]], steps: [36], col: ['#7a5fa8', '#f2ead8'] },
]
interface Gate { x: number; z: number; s: number; c: number; flags: THREE.Mesh[]; hit: number; /** passed in this ride */ on: boolean; at: number }
interface Step { x: number; z: number; s: number; c: number }
interface Course { r: Run; line: { x: number; z: number; a: number; d: number }[]; len: number; gates: Gate[]; steps: Step[]; top: { x: number; z: number; a: number }; end: { x: number; z: number; a: number; hit: number }; trays: THREE.Object3D; bell: THREE.Mesh; on: boolean }
const SAVE = { have: false, best: {} as Record<string, number>, rides: 0 }
const S = { on: false, t: 9, v: 0, vy: 0, side: 0, air: 0, x: 0, y: 0, z: 0, yaw: 0, at: 0, done: false, still: 0, run: null as Course | null, through: 0, steer: 0 }
const courses: Course[] = []; let tray: THREE.Mesh | null = null, spare: THREE.BufferGeometry | null = null, painted = false
const BIG = 1.32, LEN = 3.4, HIGH = 0.5, WIDE = 1.9
/** A turf step: rises over LEN, then an edge. */
const stepH = (q: Step, x: number, z: number) => { const a = x - q.x, b = z - q.z, on = a * q.s + b * q.c, off = Math.abs(a * q.c - b * q.s); return on < -LEN || on > 0 || off > WIDE ? 0 : HIGH * sm(on, -LEN, -0.2) * sm(WIDE - off, 0, 0.35) }
const all = () => RUNS.every(r => !courses.some(c => c.r === r) || (SAVE.best[r.id] ?? 0) >= r.gates.length)

/** Smooth line of a run, a point each half metre. */
function lineOf(p: [number, number][]) {
  const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal'), len = c.getLength(), n = Math.round(len * 2); return Array.from({ length: n + 1 }, (_, i) => { const a = c.getPointAt(i / n), t = c.getTangentAt(i / n); return { x: a.x, z: a.z, a: Math.atan2(t.x, t.z), d: i / n * len } })
}
/** An oval tin tray, nose along +z, with a rolled rim, two grips and a wreath; once every gate has been passed there is a hare on it. */
function trayMesh(hare: boolean) {
  const b = new Batch(9410), A = 0.35, L = 0.53, oval = (k: number, y: number, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 6.28318; return [Math.sin(a) * A * k, y, Math.cos(a) * L * (1 - (1 - k) * 0.7)] as [number, number, number] })
  b.use('metal', '#d8404a', { rough: 0.42, v: 0.02 }); const rings = [oval(0.02, 0.012), oval(0.5, 0.01), oval(0.86, 0.012), oval(0.97, 0.045), oval(1.04, 0.075)]; for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < 40; i++) { b.quad(rings[r][i], rings[r + 1][i], rings[r + 1][i + 1], rings[r][i + 1]); b.quad(rings[r][i + 1], rings[r + 1][i + 1], rings[r + 1][i], rings[r][i]) }
  b.use('metal', '#d9a94f', { rough: 0.3 }); b.tube(oval(1.05, 0.078), 0.013, 7, false); for (const s of [-1, 1]) b.tube(Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [s * (A * 1.02 + Math.sin(t * Math.PI) * 0.05), 0.085 + Math.sin(t * Math.PI) * 0.05, 0.16 - t * 0.24] as [number, number, number] }), 0.012, 6)
  b.use('plain', '#d9a94f', { v: 0 }); b.tube(oval(0.8, 0.02), 0.006, 5, false); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, x = Math.sin(a) * A * 0.68, z = Math.cos(a) * L * 0.77; b.use('plain', i % 2 ? '#f2e6cf' : '#7fa05c', { v: 0.04 }); b.blob(0.022, 0.005, i % 2 ? 0.022 : 0.034, x, 0.017, z, { d: 3 }) }
  if (hare) { b.use('plain', '#f6f0e0', { v: 0 }); for (const [x, z, rx, rz, a] of [[0, -0.02, 0.055, 0.15, 0.15], [0.02, 0.17, 0.04, 0.06, 0.3], [-0.01, 0.06, 0.018, 0.11, -0.35], [-0.045, 0.05, 0.016, 0.1, -0.6], [0.07, 0.1, 0.014, 0.11, 0.9], [-0.05, -0.2, 0.018, 0.12, 0.35], [0.05, -0.19, 0.016, 0.11, -0.1]]) { b.push(x, 0.017, z, a); b.blob(rx, 0.006, rz, 0, 0, 0, { d: 4 }); b.pop() } }
  return b.geometry()
}
function build(ctx: Ctx, r: Run) {
  const W = ctx.spaces.world, g = (x: number, z: number) => W.groundAt(x, z), line = lineOf(r.pts), len = line[line.length - 1].d, at = (d: number) => line[cl(Math.round(d / len * (line.length - 1)), 0, line.length - 1)], b = new Batch(9420 + RUNS.indexOf(r))
  const steps = r.steps.map(d => { const p = at(d); return { x: p.x, z: p.z, s: Math.sin(p.a), c: Math.cos(p.a) } }), gates: Gate[] = r.gates.map(([d, o]) => { const p = at(d), s = Math.sin(p.a), c = Math.cos(p.a); return { x: p.x - c * o, z: p.z + s * o, s, c, flags: [], hit: -9, on: false, at: d } })
  const fl = new Batch(9450); fl.use('cloth', '#ffffff', { v: 0 }); { const N = 7; for (let i = 0; i < N; i++) { const p = (t: number, e: number) => [0, e * 0.27 * (1 - t) + 0.03 * Math.sin(t * 7), t * 1.05] as [number, number, number], a = i / N, z = (i + 1) / N; fl.quad(p(a, -1), p(z, -1), p(z, 1), p(a, 1)) } }
  const fg = fl.geometry(), flag = (x: number, y: number, z: number, col: string) => { const G = fg.clone(), c = G.getAttribute('color') as THREE.BufferAttribute, k = new THREE.Color(col); for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k.r, c.getY(i) * k.g, c.getZ(i) * k.b); const m = new THREE.Mesh(G, uberDouble); m.position.set(x, y, z); m.castShadow = true; m.name = 'play:sledge flag'; W.scene.add(m); return m }
  for (const q of gates) for (const e of [-1, 1]) { const x = q.x + q.c * e * 1.55, z = q.z - q.s * e * 1.55, y = g(x, z); b.use('wood', '#efe7d4', { v: 0.05 }); b.beam([x, y - 0.3, z], [x + 0.02 * e, y + 2.2, z], 0.075, 0.05); b.use('wood', r.col[0]); b.cyl(0.048, 0.048, 0.2, x + 0.01 * e, y + 1.1, z, 8); b.blob(0.065, 0.065, 0.065, x + 0.02 * e, y + 2.24, z, { d: 5 }); q.flags.push(flag(x + 0.02 * e, y + 1.88, z, r.col[0])); clearGround(x, z, 0.3) }
  for (const q of steps) { const P = (on: number, off: number, top: boolean): [number, number, number] => { const x = q.x + q.s * on + q.c * off, z = q.z + q.c * on - q.s * off; return [x, g(x, z) + (top ? stepH(q, q.x + q.s * Math.min(on, -0.001) + q.c * off, q.z + q.c * Math.min(on, -0.001) - q.s * off) + 0.015 : -0.2), z] }
    b.use('thatch', '#8aa552', { v: 0.1 }); const N = 9, M = 6; for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = -LEN + i / N * LEN, z = -LEN + (i + 1) / N * LEN, u = -WIDE + k / M * WIDE * 2, w = -WIDE + (k + 1) / M * WIDE * 2; b.quad(P(a, w, true), P(z, w, true), P(z, u, true), P(a, u, true)) }
    b.use('wood', '#a98d66', { moss: 0.1, v: 0.08 }); for (let k = 0; k < 7; k++) { const u = -WIDE + 0.27 + k * 0.555, a = P(0.03, u, false), c = P(-0.02, u, true); b.beam([a[0], a[1], a[2]], [c[0], c[1] + 0.02, c[2]], 0.13, 0.12) } clearGround(q.x - q.s * LEN / 2, q.z - q.c * LEN / 2, 2.1) }
  for (let i = 0; i < line.length; i += 3) clearGround(line[i].x, line[i].z, r.id === 'long' ? 1.15 : 2.3) // a worn track, so that one sees where it goes
  // the rack at the top: a rail, three trays, a board
  const p0 = line[0], s0 = Math.sin(p0.a), c0 = Math.cos(p0.a), rx = p0.x + c0 * 1.9 - s0 * 0.4, rz = p0.z - s0 * 1.9 - c0 * 0.4, ry = g(rx, rz), trays = new THREE.Group(); b.use('wood', '#a5835a', { moss: 0.06, v: 0.07 }); for (const e of [-1, 1]) { const x = rx + s0 * e * 0.95, z = rz + c0 * e * 0.95; b.beam([x, g(x, z) - 0.3, z], [x, ry + 1.05, z], 0.08, 0.07) } b.beam([rx - s0 * 1.05, ry + 0.86, rz - c0 * 1.05], [rx + s0 * 1.05, ry + 0.86, rz + c0 * 1.05], 0.06, 0.06); b.beam([rx - s0 * 1.0, ry + 0.16, rz - c0 * 1.0], [rx + s0 * 1.0, ry + 0.16, rz + c0 * 1.0], 0.09, 0.05)
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(spare!, uber); m.castShadow = true; m.position.set(rx + s0 * (i - 1) * 0.6 - c0 * 0.16, ry + 0.66, rz + c0 * (i - 1) * 0.6 + s0 * 0.16); m.rotation.set(-1.36, p0.a + Math.PI / 2, 0, 'YXZ'); m.scale.setScalar(0.8); trays.add(m) } W.scene.add(trays); clearGround(rx, rz, 1.3); W.colliders.add({ kind: 'box', x: rx, z: rz, hx: 0.14, hz: 1, yaw: p0.a, y0: ry - 1, y1: ry + 1.05, noClimb: true })
  // the bell at the bottom
  const pe = line[line.length - 1], ex = pe.x + Math.cos(pe.a) * 2.1, ez = pe.z - Math.sin(pe.a) * 2.1, ey = g(ex, ez); b.use('wood', '#a5835a', { moss: 0.06 }); b.beam([ex, ey - 0.4, ez], [ex, ey + 2.1, ez], 0.12, 0.1); b.beam([ex, ey + 1.98, ez], [ex - Math.cos(pe.a) * 0.72, ey + 1.98, ez + Math.sin(pe.a) * 0.72], 0.07, 0.06); b.beam([ex, ey + 1.6, ez], [ex - Math.cos(pe.a) * 0.4, ey + 1.96, ez + Math.sin(pe.a) * 0.4], 0.05, 0.05); W.colliders.add({ kind: 'circle', x: ex, z: ez, r: 0.14, y0: ey - 1, y1: ey + 2.1, noClimb: true }); clearGround(ex, ez, 0.8)
  const bb = new Batch(9460); bb.use('metal', '#d9a94f', { rough: 0.28 }); bb.lathe([[0.2, -0.36], [0.17, -0.3], [0.125, -0.2], [0.11, -0.08], [0.06, -0.02], [0, 0]], 0, 0, 0, 20); bb.lathe([[0, -0.01], [0.1, -0.09], [0.15, -0.3], [0.2, -0.36]], 0, 0, 0, 20); bb.blob(0.04, 0.05, 0.04, 0, -0.37, 0, { d: 4 }); const bell = bb.mesh(uberDouble); bell.position.set(ex - Math.cos(pe.a) * 0.62, ey + 1.93, ez + Math.sin(pe.a) * 0.62); W.scene.add(bell)
  const m = b.mesh(uber); m.name = 'play:sledge run'; W.scene.add(m); for (const q of steps) W.platforms.add((x, z) => { const h = stepH(q, x, z); return h > 0.02 ? wideHeight(x, z) + h : -Infinity })
  const c: Course = { r, line, len, gates, steps, top: { x: p0.x, z: p0.z, a: p0.a }, end: { x: pe.x, z: pe.z, a: pe.a, hit: -9 }, trays, bell, on: true }; courses.push(c)
  ctx.interactables.add({ space: 'world', position: new THREE.Vector3(rx, ry + 0.8, rz), radius: 2.9, priority: 2, prompt: () => S.on || S.t < 0.6 ? null : `Go down ${r.name.replace('The', 'the')} on a tray`, interact: () => begin(ctx, c) })
  ctx.interactables.add({ space: 'world', position: new THREE.Vector3(ex, ey + 1, ez), radius: 2.6, priority: 2, prompt: () => S.on || S.t < 0.6 ? null : 'Back up to the trays', interact: () => { const free = ctx.input.lock('sledge'); void ctx.enter('world', p0.x - s0 * 0.6, p0.z - c0 * 0.6, p0.a).finally(free) } })
}
const n = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), mx = new THREE.Matrix4(), X = V(), Z = V(), fl = V(), hl = V(), hr = V(), eye = V(), ev = V(), want = V()
/** What the ride falls towards here: x and z of the slope, downhill. */
const fall = (g: (x: number, z: number) => number, x: number, z: number, e = 0.55) => fl.set((g(x - e, z) - g(x + e, z)) / (2 * e), 0, (g(x, z - e) - g(x, z + e)) / (2 * e))

function begin(ctx: Ctx, run: Course | null, face?: number) {
  const W = ctx.spaces.world, P = ctx.player.position, g = (x: number, z: number) => W.groundAt(x, z, S.y + 0.5), yaw0 = run ? run.top.a : face ?? ctx.player.yaw, x0 = run ? run.top.x : P.x, z0 = run ? run.top.z : P.z
  Object.assign(S, { on: true, t: 0, v: 0, vy: 0, side: 0, air: 0, x: x0, z: z0, y: P.y, yaw: yaw0, at: 0, done: false, still: 0, run, through: 0, steer: 0 }); last = 0; S.y = g(x0, z0); for (const q of run?.gates ?? []) q.on = false; quiet.hides = () => true; paint(); tray!.visible = true
  const snd = ctx.audio.held('tray'), calm = settings.calmCamera || settings.reducedMotion; let kick = 1.1, dust = 0, looked = 0, mine = yaw0 + Math.PI, turn = 0, tilt = 0, gone = 0; eye.set(x0, S.y + 0.7, z0); ev.set(0, 0, 0); ctx.audio.play('set', { at: P }); lay(1, g, 1)
  const c: Carry = { sit: true, speed: 0, hands: [hl, hr], kick: 0.7, eye: calm ? { at: eye, dist: 8, pitch: 0.47, yaw: yaw0 + Math.PI } : undefined, off() { snd.stop(); S.on = false; S.t = 0; bar(ctx, null); quiet.hides = null; tray!.visible = false; end(ctx) }, at(dt, p) {
    S.t += dt; const I = ctx.input, free = !I.locked && !ctx.ui.openPanel, m = free ? I.move : { x: 0, y: 0 }; let hop = free && S.t > 0.6 && I.pressed('jump')
    for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 90) { const h = Math.min(left, 1 / 90), s = Math.sin(S.yaw), k = Math.cos(S.yaw); fall(g, S.x, S.z); const down = fl.x * s + fl.z * k, over = fl.x * k - fl.z * s, brake = m.y < -0.3
      if (S.air <= 0) { kick = Math.max(0, kick - h); const push = (kick > 0 || m.y > 0.3 || run && !S.done && !brake) && S.v < 2.8 ? 2.6 : 0; S.v += (down * 9.8 + push) * h; S.v -= Math.sign(S.v) * Math.min(Math.abs(S.v), (0.42 + (Math.abs(down) < 0.07 ? 0.9 : 0) + S.v * S.v * 0.05 + (brake ? 4.2 : 0) + (S.done ? 1.6 : 0)) * h); if (S.v < 0) S.v = Math.max(S.v, -0.6); S.side += (over * 6 - S.side * 3.6) * h }
      // steering: the hand first; left alone it finds its own way down
      S.steer += (-m.x * 1.35 - S.steer) * (1 - Math.exp(-h * 6)); let own = 0; if (Math.abs(m.x) < 0.2 && S.v > 0.6) { const L = run && !S.done ? ahead(run) : null, w = L ? Math.atan2(L.x - S.x, L.z - S.z) : Math.hypot(fl.x, fl.z) > 0.08 ? Math.atan2(fl.x, fl.z) : S.yaw; own = cl(wrap(w - S.yaw) * 1.4, -0.7, 0.7) } S.yaw += (S.steer * Math.min(1, 0.35 + Math.abs(S.v) / 3) + own) * h * (S.air > 0 ? 0.35 : 1)
      const ox = S.x, oz = S.z; S.x += (s * S.v + k * S.side) * h; S.z += (k * S.v - s * S.side) * h; if (bump(ctx)) { if (S.v > 1.4) { ctx.audio.play('land', { at: P, volume: 0.35, pitch: 1.2 }); burst(ctx, S.x, S.y + 0.1, S.z, { n: 8, reach: 0.7, col: '#9fb868' }) } S.v = Math.min(S.v, 1.1) }
      if (!canGo(S.x, S.z) || W.waterAt(S.x, S.z) > g(S.x, S.z) + 0.02) { S.x = ox; S.z = oz; S.v = 0; S.side = 0 }
      const gy = g(S.x, S.z); if (hop && S.air <= 0) { hop = false; S.vy = Math.max(S.vy, 0) + 2.7; S.air = 1e-3; S.y = gy + 0.01; ctx.audio.play('jump', { at: P, volume: 0.4 }) }
      if (S.air > 0) { S.air += h; S.vy -= 8.6 * h; S.y += S.vy * h; if (S.y <= gy) { if (S.air > 0.22) { ctx.audio.play('land', { at: P, volume: 0.3 }); burst(ctx, S.x, gy + 0.05, S.z, { n: 9, reach: 0.8, col: '#a9bf6c' }) } S.y = gy; S.air = 0; S.vy = -Math.hypot(fl.x, fl.z) * S.v } }
      else { const vy = (gy - S.y) / h, free2 = S.y + (S.vy - 8.6 * h) * h; if (S.v > 3 && gy < S.y - 0.12) { S.air = h; S.vy = Math.max(0, S.vy); S.y = free2 } else { S.vy = cl(vy, -8, 5); S.y = gy } }
      if (run) pass(ctx, run, ox, oz) }
    const v = Math.abs(S.v); snd.set(S.air > 0 ? 0 : cl(v / 14, 0, 1), cl(Math.abs(S.side) / 3, 0, 1)); if (S.air <= 0) { if ((dust -= v * dt) < 0) { dust = 1.3; if (v > 3) burst(ctx, S.x - Math.sin(S.yaw) * 0.5, S.y + 0.06, S.z - Math.cos(S.yaw) * 0.5, { n: 3, reach: 0.5, up: 0.6, col: '#a9bf6c' }) } }
    lay(dt, g); tilt += ((S.air > 0 ? 0.1 : cl(-n.x * Math.sin(S.yaw) - n.z * Math.cos(S.yaw), -0.35, 0.35) * 0.4 + (m.y < -0.3 ? 0.2 : 0)) - tilt) * (1 - Math.exp(-dt * 4)); c.tilt = tilt; c.kick = m.y < -0.3 ? -0.2 : 0.75;
    p.set(S.x, S.y + 0.05, S.z)
    // the slow point the lens keeps to: heavy, a little ahead, and blind to hops
    { const w = 1.9, gy = W.groundAt(S.x, S.z, S.y + 0.5); want.set(S.x + Math.sin(S.yaw) * S.v * 0.9, gy + 0.7, S.z + Math.cos(S.yaw) * S.v * 0.9); const ax = (want.x - eye.x) * w * w - ev.x * 2 * w, ay = (want.y - eye.y) * w * w - ev.y * 2 * w, az = (want.z - eye.z) * w * w - ev.z * 2 * w, l = Math.hypot(ax, ay, az), lim = l > 5 ? 5 / l : 1; ev.x += ax * lim * dt; ev.y += ay * lim * dt; ev.z += az * lim * dt; eye.addScaledVector(ev, dt) }
    if (calm) { if (Math.abs(ctx.cam.yaw - mine) > 0.004) looked = 2.5; else looked -= dt; const d = wrap(S.yaw + Math.PI - ctx.cam.yaw), w = looked < 0 && S.v > 1 ? Math.sign(d) * cl((Math.abs(d) - 0.3) * 0.5, 0, 0.3) : 0; turn += cl(w - turn, -0.3 * dt, 0.3 * dt); ctx.cam.yaw += turn * dt; mine = ctx.cam.yaw }
    bar(ctx, [{ a: 'jump', label: 'Hop' }, { a: 'interact', label: 'Get off' }], S.v < 2 && S.t > 2 ? 'push, steer, or brake with your feet' : 'steer, brake with your feet', run ? S.through > 0 || S.v > 7 ? 'gone' : 'edge' : 'edge')
    if (v < 0.35 && S.air <= 0 && kick <= 0 && !(m.y > 0.3)) S.still += dt; else S.still = 0; if (free && S.t > 0.5 && S.air <= 0 && I.pressed('interact') || S.still > (S.done ? 0.7 : 2.6) || (gone += dt) > 240) ctx.player.carry(null); return S.yaw
  } }
  ctx.player.carry(c)
}
const ahead = (c: Course) => { const i = Math.min(c.line.length - 1, near(c) + 14); return c.line[i] }
let last = 0
function near(c: Course) { let b = last, d = 1e9; for (let i = Math.max(0, last - 12); i < Math.min(c.line.length, last + 40); i++) { const q = Math.hypot(c.line[i].x - S.x, c.line[i].z - S.z); if (q < d) { d = q; b = i } } last = b; S.at = c.line[b].d; return b }
/** Gates and the bell. */
function pass(ctx: Ctx, c: Course, ox: number, oz: number) {
  near(c); for (const q of c.gates) { if (q.on) continue; const a = (ox - q.x) * q.s + (oz - q.z) * q.c, b = (S.x - q.x) * q.s + (S.z - q.z) * q.c; if (a < 0 && b >= 0 && Math.abs((S.x - q.x) * q.c - (S.z - q.z) * q.s) < 1.7) { q.on = true; q.hit = ctx.time; tone(ctx, WHITE[S.through++], 1.6, 0.3) } }
  const e = c.end, a = (ox - e.x) * Math.sin(e.a) + (oz - e.z) * Math.cos(e.a), b = (S.x - e.x) * Math.sin(e.a) + (S.z - e.z) * Math.cos(e.a); if (!S.done && a < 0 && b >= 0 && Math.hypot(S.x - e.x, S.z - e.z) < 9) { S.done = true; e.hit = ctx.time; ctx.audio.play('wagon-bell', { at: c.bell.position }) }
}
const NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
/** The ride is over: what it was, and what is kept of it. */
function end(ctx: Ctx) {
  const c = S.run; S.run = null; if (!SAVE.have && (S.done || !c)) { SAVE.have = true; if (!ctx.inventory.count('tray')) ctx.inventory.add('tray', 1); setTimeout(() => ctx.ui.toast('Nobody has asked for the tray back. It is in your bag, and it goes down any steep grass.', { kind: 'good' }), 2600) }
  if (!c || !S.done) { ctx.save.write(); return } SAVE.rides++; const N = c.gates.length, was = SAVE.best[c.r.id] ?? 0, before = all(); SAVE.best[c.r.id] = Math.max(was, S.through)
  ctx.ui.toast(S.through === N ? was === N ? `All ${NUM[N]} again, and the bell.` : `All ${NUM[N]} gates of ${c.r.name}, and the bell. Its flags stay up for you.` : S.through ? `${NUM[S.through][0].toUpperCase()}${NUM[S.through].slice(1)} of ${NUM[N]} gates, and the bell.` : 'Down, and the bell. The gates were a suggestion.', { kind: S.through === N ? 'good' : 'info' })
  if (!before && all()) { ctx.audio.play('done'); setTimeout(() => ctx.ui.toast('Every gate on the downs. When you turn your tray over, somebody has painted a hare on it.', { kind: 'good' }), 5200); paint() } ctx.save.write()
}
function paint() { const w = all() && courses.length > 0 && SAVE.rides > 0; if (tray && w !== painted) { painted = w; tray.geometry = trayMesh(w) } }
/** The tray flat on the hill, or as it left it. */
function lay(dt: number, g: (x: number, z: number) => number, k = 1 - Math.exp(-dt * (S.air > 0 ? 2 : 14))) {
  fall(g, S.x, S.z, 0.45); if (S.air > 0) n.set(0, 1, 0); else n.set(fl.x, 1, fl.z).normalize(); Z.set(Math.sin(S.yaw), 0, Math.cos(S.yaw)); X.crossVectors(n, Z).normalize(); Z.crossVectors(X, n); q1.setFromRotationMatrix(mx.makeBasis(X, n, Z)); q2.copy(tray!.quaternion).slerp(q1, k); tray!.quaternion.copy(q2); tray!.position.set(S.x, S.y + 0.02, S.z)
  hl.set(0.37 * BIG, 0.13 * BIG, 0.12).applyQuaternion(q2).add(tray!.position); hr.set(-0.37 * BIG, 0.13 * BIG, 0.12).applyQuaternion(q2).add(tray!.position)
}
/** Trees, walls, posts: set beside them, softly. */
function bump(ctx: Ctx) {
  let hit = false; for (const c of ctx.spaces.world.colliders) { const a = S.x - c.x, b = S.z - c.z; if (Math.abs(a) > 9 || Math.abs(b) > 9 && c.kind === 'circle' || (c.y1 ?? 99) < S.y + 0.25 || (c.y0 ?? -99) > S.y + 0.9) continue
    if (c.kind === 'circle') { const d = Math.hypot(a, b), r = c.r + 0.42; if (d < r && d > 1e-4) { S.x = c.x + a / d * r; S.z = c.z + b / d * r; hit = true } } else { const y = c.yaw ?? 0, s = Math.sin(y), k = Math.cos(y), u = a * k - b * s, w = a * s + b * k, hx = c.hx + 0.4, hz = c.hz + 0.4; if (Math.abs(u) < hx && Math.abs(w) < hz) { let U = u, Q = w; if (hx - Math.abs(u) < hz - Math.abs(w)) U = Math.sign(u) * hx; else Q = Math.sign(w) * hz; S.x = c.x + U * k + Q * s; S.z = c.z - U * s + Q * k; hit = true } } } return hit
}
/** Out of the bag, wherever it is steep enough. */
function out(ctx: Ctx) {
  const P = ctx.player.position, W = ctx.spaces.world, g = (x: number, z: number) => W.groundAt(x, z, P.y + 0.5); if (ctx.space.id !== 'world') { ctx.ui.toast('Indoors it is for tea.', { kind: 'info' }); return } if (W.waterAt(P.x, P.z) > P.y + 0.05) { ctx.ui.toast('It floats. You do not want to know how briefly.', { kind: 'info' }); return }
  fall(g, P.x, P.z, 1.2); if (Math.hypot(fl.x, fl.z) < 0.13) { ctx.ui.toast('It wants a slope. Here it is only a tray.', { kind: 'info' }); return } begin(ctx, null, Math.atan2(fl.x, fl.z))
}
export function sledge(ctx: Ctx) {
  const W = ctx.spaces.world
  spare = trayMesh(false); tray = new THREE.Mesh(spare, uber); tray.castShadow = true; tray.visible = false; tray.scale.setScalar(BIG); tray.name = 'play:tray'; W.scene.add(tray); if (wideReady()) for (const r of RUNS) if (r.pts.every(p => canGo(p[0], p[1]))) build(ctx, r)
  ctx.items.register([{ id: 'tray', name: 'Tea tray', category: 'keepsake', desc: 'Tin, with a wreath. It has carried a great many cups, none of them this fast.', value: 0, rarity: 1, color: '#b8323e', build: () => { const g = new THREE.Group(), m = new THREE.Mesh(trayMesh(painted), uber); m.position.y = 0.5; m.rotation.x = -1.2; g.add(m); return g } }]); registerItemAction({ id: 'sledge', label: 'Sit down on it', icon: 'star', main: true, when: d => d.id === 'tray', run: () => { ctx.ui.close(); setTimeout(() => out(ctx), 60) } })
  ctx.save.slice('sledge', { save: () => ({ ...SAVE }), load: (d: Partial<typeof SAVE>) => { Object.assign(SAVE, { have: false, best: {}, rides: 0 }, Object.fromEntries(Object.entries(d).filter(e => e[1] != null))); paint() } })
  dev({ group: 'Activities', label: 'Down the grass on a tray', find: 'sledge sled tray slope gates run', state: () => courses.map(c => `${c.r.name} ${SAVE.best[c.r.id] ?? 0} of ${c.gates.length}`).join(', '), actions: { ...Object.fromEntries(RUNS.map(r => [r.name, (c: Ctx) => { const q = courses.find(q => q.r === r); if (!q) throw new Error('that land is still closed'); c.player.teleport(q.top.x - Math.sin(q.top.a) * 0.6, q.top.z - Math.cos(q.top.a) * 0.6, q.top.a) }])), 'Tray in the bag': c => { c.inventory.add('tray', 1) }, 'Sit down here': out, 'All gates passed': () => { for (const c of courses) SAVE.best[c.r.id] = c.gates.length; SAVE.rides = 1; paint() } } })
}
export function sledgeTick(ctx: Ctx, dt: number) {
  if (!S.on) S.t += dt; const P = ctx.player.position, w = ctx.uniforms.uWind.value, a = Math.atan2(w.x, w.y), T = ctx.time
  for (const c of courses) { if (Math.hypot(P.x - c.end.x, P.z - c.end.z) > 260) continue; const full = (SAVE.best[c.r.id] ?? 0) >= c.gates.length; for (const q of c.gates) q.flags.forEach((f, i) => { const k = Math.exp(-(T - q.hit) * 1.3), u = T * 1.7 + i * 2 + q.at; f.rotation.set((full || S.on && q.on ? 0 : 0.75) + 0.05 * Math.sin(u * 1.3), a + 0.16 * Math.sin(u) + k * 1.1 * Math.sin((T - q.hit) * 15), 0, 'YXZ') }); const k = Math.exp(-(T - c.end.hit) * 0.7); c.bell.rotation.set(k * 0.7 * Math.sin((T - c.end.hit) * 7), 0, 0) }
}
export const sledgeTest = { S, SAVE, courses, begin, out }
