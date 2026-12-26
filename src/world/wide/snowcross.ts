/** Snow Cross: the chairlift up the Long Slide, and the poles that show the three runs. The runs themselves are ground (plan.ts RUNS, tools/wide.mjs); whoever skis there asks runAt and tarnAt. */
import * as THREE from 'three'
import type { Carry, Ctx, Held } from '../../core/types.ts'
import { quiet } from '../../core/interact.ts'
import { dev } from '../../core/dev.ts'
import { Batch, type P3 } from '../../explore/kit.ts'
import { uber } from '../../explore/material.ts'
import { canGo, heightAt } from '../layout.ts'
import { clamp, lerp, smooth } from '../maths.ts'
import { wideReady } from './ground.ts'
import { CHAIR, RUNS, runAt, runCurves } from './plan.ts'

const HALF = 1.7, HANG = 2.5, SLOW = 0.6, FAST = 3, COUNT = 22, N = 900
const [LX, LZ] = CHAIR.low, L = Math.hypot(CHAIR.top[0] - LX, CHAIR.top[1] - LZ), UX = (CHAIR.top[0] - LX) / L, UZ = (CHAIR.top[1] - LZ) / L, ARC = Math.PI * HALF, ROUND = 2 * (L + ARC)
const YAW = Math.atan2(UX, UZ), TOWERS = [0.1, 0.27, 0.44, 0.6, 0.76, 0.91]
let props: { u: number; y: number }[] = [], way = new Float32Array(N + 1), round = 1, tau = 0, chairs: THREE.InstancedMesh | null = null, hum: Held | null = null
const SAVE = { rides: 0 }
const spot = (d: number, side: number): [number, number] => [LX + UX * d - UZ * side, LZ + UZ * d + UX * side]
/** Height of the rope `d` metres from the lower station: straight from tower to tower, sagging a little. */
function rope(d: number) { const u = clamp(d / L, 0, 1); let i = 1; while (i < props.length - 1 && props[i].u < u) i++; const a = props[i - 1], b = props[i], t = (u - a.u) / (b.u - a.u); return lerp(a.y, b.y, t) - 4 * t * (1 - t) * 0.013 * (b.u - a.u) * L }
/** The point of the rope s metres round: up on one side, about the wheel, down on the other. Returns the way it runs. */
function at(s: number, o: THREE.Vector3) {
  s = ((s % ROUND) + ROUND) % ROUND; let d: number, side: number, yaw = YAW
  if (s < L) { d = s; side = HALF } else if (s < L + ARC) { const a = (s - L) / HALF; d = L + Math.sin(a) * HALF; side = Math.cos(a) * HALF; yaw = YAW + a } else if (s < 2 * L + ARC) { d = 2 * L + ARC - s; side = -HALF; yaw = YAW + Math.PI } else { const a = (s - 2 * L - ARC) / HALF; d = -Math.sin(a) * HALF; side = -Math.cos(a) * HALF; yaw = YAW + Math.PI + a }
  const [x, z] = spot(d, side); o.set(x, rope(d), z); return yaw
}
/** metres round after a share 0..1 of the time it takes */
const metres = (t: number) => { t = ((t % 1) + 1) % 1 * N; const i = t | 0; return lerp(way[i], way[i + 1], t - i) }
const chairAt = (k: number) => metres(tau + k / COUNT)
function chairMesh() {
  const b = new Batch(9700); b.use('metal', '#3f4650', { rough: 0.5 }); b.tube([[0, 0, 0], [0, -0.5, 0.02], [0, -1.15, -0.2], [0, -1.5, -0.32]], 0.03, 7, false); b.box(0.12, 0.1, 0.34, 0, 0.02, 0)
  for (const x of [-0.72, 0.72]) b.tube([[0, -1.5, -0.32], [x * 0.8, -1.52, -0.32], [x, -1.68, -0.32], [x, -2.45, -0.3], [x, -2.52, -0.1], [x, -2.52, 0.24]], 0.026, 7, false)
  b.use('wood', '#b5382c', { v: 0.05 }); for (let i = 0; i < 4; i++) b.box(1.5, 0.035, 0.115, 0, -2.5, -0.2 + i * 0.13, 0, 0, 0, 0.01); for (let i = 0; i < 3; i++) b.box(1.5, 0.12, 0.035, 0, -2.3 + i * 0.16, -0.33 - i * 0.012, 0, 0, 0, 0.01)
  b.use('cloth', '#ead9b4'); b.box(1.36, 0.05, 0.4, 0, -2.46, -0.02, 0, 0, 0, 0.02); return b.mesh(uber)
}
export function createSnowCross(ctx: Ctx) {
  if (!wideReady() || !canGo(-60, -450)) return; const W = ctx.spaces.world, b = new Batch(9701), g = (d: number, s = 0) => { const [x, z] = spot(d, s); return heightAt(x, z) }, solid = (d: number, s: number, r: number, h: number) => { const [x, z] = spot(d, s), y = heightAt(x, z); W.colliders.add({ kind: 'circle', x, z, r, y0: y - 2, y1: y + h, noClimb: true }) }
  const P = (d: number, s: number, y: number): P3 => { const [x, z] = spot(d, s); return [x, y, z] }, end = (d: number) => Math.max(g(d), g(d, HALF), g(d, -HALF), g(d + (d ? -5 : 5), HALF), g(d + (d ? -5 : 5), -HALF)) + HANG + 0.42
  props = [{ u: 0, y: end(0) }, { u: 5 / L, y: end(0) + 0.1 }, ...TOWERS.map(u => ({ u, y: Math.max(g(u * L), g(u * L, 3), g(u * L, -3)) + 7.6 })), { u: 1 - 5 / L, y: end(L) + 0.1 }, { u: 1, y: end(L) }]
  // a hill between two towers lifts both of them
  for (let it = 0; it < 24; it++) for (let d = 12; d < L - 12; d += 1.5) { const need = Math.max(g(d, HALF), g(d, -HALF)) + HANG + 2.9 - rope(d); if (need > 0) { const i = props.findIndex(q => q.u * L > d); for (const q of [props[i - 1], props[i]]) if (q.u * L > 8 && q.u * L < L - 8) q.y += need * 0.6 + 0.02 } }
  for (const q of props.slice(2, -2)) { const d = q.u * L, y = g(d); b.use('wood', '#6f5a45', { v: 0.06 }); for (const s of [-1, 1]) b.beam(P(d, s * 0.95, y - 0.6), P(d, s * 0.16, q.y + 0.35), 0.24, 0.24); b.beam(P(d, -HALF - 0.45, q.y + 0.22), P(d, HALF + 0.45, q.y + 0.22), 0.2, 0.2); b.beam(P(d, -0.62, y + (q.y - y) * 0.42), P(d, 0.62, y + (q.y - y) * 0.42), 0.12, 0.14); solid(d, 0, 1.05, q.y - y)
    b.use('metal', '#39404a', { rough: 0.5 }); for (const s of [-HALF, HALF]) b.beam(P(d - 0.55, s, q.y + 0.07), P(d + 0.55, s, q.y + 0.07), 0.08, 0.1); b.use('plain', '#f1efe9', { v: 0.02 }); { const m = P(d, 0, q.y + 0.42); b.box(HALF * 2 + 1, 0.1, 0.3, m[0], m[1], m[2], YAW, 0, 0, 0.04) } }
  // the two stations: a wheel under a small roof
  for (const e of [0, L]) { const y0 = g(e), y = rope(e), out = e ? 1 : -1; b.use('wood', '#6f5a45', { v: 0.06 }); for (const s of [-2.9, 2.9]) for (const d of [e + out * 3, e - out * 1.4]) { b.beam(P(d, s, g(d, s) - 0.5), P(d, s, y + 1.35), 0.22, 0.22); solid(d, s, 0.2, y + 1 - y0) }
    for (const s of [-2.9, 2.9]) b.beam(P(e + out * 3.5, s, y + 1.35), P(e - out * 1.9, s, y + 1.35), 0.18, 0.2); b.use('wood', '#a5402f', { v: 0.07 }); const ridge = y + 2.65; for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const t0 = k / 7, t1 = (k + 1.15) / 7; b.beam(P(e + out * 3.8, s * lerp(3.5, 0, (t0 + t1) / 2), lerp(y + 1.35, ridge, (t0 + t1) / 2)), P(e - out * 2.2, s * lerp(3.5, 0, (t0 + t1) / 2), lerp(y + 1.35, ridge, (t0 + t1) / 2)), 0.62, 0.05, 0.01, -s * 0.36) }
    b.use('plain', '#f3f2ee', { v: 0.02, rough: 0.9 }); for (const s of [-1, 1]) b.beam(P(e + out * 3.7, s * 1.35, y + 2.28), P(e - out * 2.1, s * 1.35, y + 2.28), 2.5, 0.2, 0.08, -s * 0.36)
    b.use('metal', '#39404a', { rough: 0.45 }); { const m = P(e, 0, y); b.push(m[0], m[1], m[2], YAW); b.tube(Array.from({ length: 33 }, (_, i) => [Math.cos(i / 16 * Math.PI) * HALF, 0, Math.sin(i / 16 * Math.PI) * HALF] as P3), 0.06, 7, false); for (let i = 0; i < 6; i++) b.beam([0, 0, 0], [Math.cos(i * 1.047) * HALF, 0, Math.sin(i * 1.047) * HALF], 0.05, 0.05); b.cyl(0.14, 0.14, 1.5, 0, -0.1, 0, 12); b.pop() }
    // a board to stand on and a red line: wait here
    b.use('wood', '#c9b48c', { v: 0.06 }); for (let k = 0; k < 5; k++) for (const s of [-HALF, HALF]) { const m = P(e - out * (1.2 + k * 0.36), s, 0); b.box(1.7, 0.08, 0.32, m[0], heightAt(m[0], m[2]) + 0.03, m[2], YAW, 0, 0, 0.012) } }
  // the rope, both ways
  b.use('metal', '#2f343b', { v: 0 }); for (const s of [-HALF, HALF]) b.tube(Array.from({ length: Math.ceil(L / 3) + 1 }, (_, i, ) => { const d = Math.min(L, i * 3); return P(d, s, rope(d) + 0.03) }), 0.022, 5, false)
  const m = b.mesh(uber); m.name = 'chairlift'; W.scene.add(m)
  // poles along the runs, in the colour of each: one can always see where the next one stands
  const COLOUR = { blue: '#2f6cae', red: '#c03a2e', black: '#23242b' } as const
  runCurves.forEach((c, r) => { const q = new Batch(9710 + r), R = RUNS[r]; let s = 0; for (let i = 1; i < c.length - 1; i++) { s += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); if (s < 11) continue; s = 0; const a = c[i - 1], e = c[i + 1], l = Math.hypot(e[0] - a[0], e[1] - a[1]), nx = -(e[1] - a[1]) / l, nz = (e[0] - a[0]) / l
      for (const k of [-1, 1]) { const x = c[i][0] + nx * k * (R.half + 0.6), z = c[i][1] + nz * k * (R.half + 0.6), v = (x - LX) * UX + (z - LZ) * UZ, w = Math.abs((x - LX) * -UZ + (z - LZ) * UX); if (runAt(x, z) > 0.2 || v > -4 && v < L + 4 && w < 3.4) continue; const y = heightAt(x, z), lean = (q.r() - 0.5) * 0.12; q.use('wood', COLOUR[R.id], { v: 0.03 }); q.beam([x, y - 0.4, z], [x + lean, y + 2.1, z + lean * 0.5], 0.1, 0.1); q.use('cloth', COLOUR[R.id], { v: 0.04 }); { const px = nx * k * 0.8 + 0.25, pz = nz * k * 0.8, X = x + lean, Z = z + lean * 0.5, W0 = 0.07 * Math.sin(i * 2.1), a: P3 = [X, y + 1.52, Z], e: P3 = [X, y + 2.06, Z], m1: P3 = [X + px * 0.55, y + 1.68 + W0, Z + pz * 0.55 + 0.05], m2: P3 = [X + px * 0.55, y + 1.98 + W0, Z + pz * 0.55 + 0.05], t: P3 = [X + px, y + 1.8, Z + pz]; q.quad(a, m1, m2, e); q.quad(e, m2, m1, a); q.tri(m1, t, m2); q.tri(m2, t, m1) } q.use('plain', R.id === 'black' ? '#f08a2c' : '#f4f1e8', { v: 0 }); q.beam([x + lean * 0.86, y + 1.2, z + lean * 0.43], [x + lean, y + 1.46, z + lean * 0.5], 0.09, 0.09); W.colliders.add({ kind: 'circle', x, z, r: 0.07, y0: y - 1, y1: y + 2 }) } }
    const o = q.mesh(uber); o.name = 'run poles ' + R.id; W.scene.add(o) })
  // how long each metre takes: slowly past the boards, briskly between
  { const n = 4000, t = new Float32Array(n + 1); for (let i = 0; i < n; i++) { const s = (i + 0.5) / n * ROUND, d = s < L ? Math.min(s, L - s) : s < L + ARC || s > 2 * L + ARC ? 0 : Math.min(s - L - ARC, 2 * L + ARC - s); t[i + 1] = t[i] + ROUND / n / lerp(SLOW, FAST, smooth(4, 20, d)) } round = t[n]; let i = 0; for (let k = 0; k <= N; k++) { const T = k / N * round; while (i < n - 1 && t[i + 1] < T) i++; way[k] = (i + clamp((T - t[i]) / (t[i + 1] - t[i]), 0, 1)) / n * ROUND } }
  chairs = new THREE.InstancedMesh(chairMesh().geometry, uber, COUNT); chairs.name = 'chairs'; chairs.instanceMatrix.setUsage(THREE.DynamicDrawUsage); chairs.castShadow = chairs.receiveShadow = true; chairs.frustumCulled = false; W.scene.add(chairs); pose()
  for (const top of [false, true]) { const [x, z] = top ? spot(L - 2, -HALF) : spot(2, HALF); ctx.interactables.add({ space: 'world', position: new THREE.Vector3(x, heightAt(x, z) + 0.8, z), radius: 3.6, priority: 1, prompt: () => ctx.player.carried ? null : top ? 'Ride the chair down' : 'Take the chair up', interact: () => ride(ctx, top) }) }
  ctx.save.slice<typeof SAVE>('chairlift', { save: () => SAVE, load: d => { Object.assign(SAVE, { rides: 0 }, d) } })
  dev({ group: 'Activities', label: 'Snow Cross', find: 'whitecap ski snowboard skate chairlift chair tarn run piste', state: () => `${SAVE.rides} rides, once round in ${round.toFixed(0)} s`, actions: { 'Lower station': c => { const [x, z] = spot(-5, HALF); c.player.teleport(x, z, YAW) }, 'Top of the runs': c => c.player.teleport(CHAIR.top[0] + 6, CHAIR.top[1] - 9, 0.35), 'The tarn': c => c.player.teleport(4, -440, 2.6) } })
}
const o3 = new THREE.Object3D(), v3 = new THREE.Vector3()
function pose() { if (!chairs) return; for (let k = 0; k < COUNT; k++) { o3.rotation.set(0, at(chairAt(k), o3.position), 0); o3.updateMatrix(); chairs.setMatrixAt(k, o3.matrix) } chairs.instanceMatrix.needsUpdate = true }
const E = (t: number) => t * t * (3 - 2 * t)
/** The lens looks past the rope, not along it: a metre and a half to the outer side. */
const beside = (o: THREE.Vector3, yaw: number, k: number) => { o.x -= Math.cos(yaw) * 1.5 * k; o.z += Math.sin(yaw) * 1.5 * k }
/** `worn`: they come on skis or a board and keep them on; landed() is called where they are set down, or where they step back before the chair comes, and has to carry them on or let them go. */
export interface Worn { gear: 'ski' | 'board'; paint: [string, string]; landed(yaw: number): void }
export function ride(ctx: Ctx, down: boolean, worn?: Worn) {
  if (ctx.player.carried && !worn) return; const from = down ? L + ARC + 1.8 : 1.8, to = down ? 2 * L + ARC - 2.6 : L - 2.6, yaw = down ? YAW + Math.PI : YAW, start = ctx.player.position.clone(), wait = new THREE.Vector3(), seat = new THREE.Vector3(), eye = new THREE.Vector3(), land = new THREE.Vector3()
  { const [x, z] = down ? spot(L - 2.2, -HALF) : spot(2.2, HALF); wait.set(x, heightAt(x, z) + 0.08, z); const [a, c] = down ? spot(-1.2, -HALF - 1.9) : spot(L + 0.5, HALF + 2.1); land.set(a, heightAt(a, c), c) }
  let mine = -1, t = 0, on = -1, off = -1; const rows = (s: number) => ((s - from) % ROUND + ROUND) % ROUND
  // the next one that comes round and is not past the board yet
  { let best = 1e9; for (let k = 0; k < COUNT; k++) { const gone = ROUND - rows(chairAt(k)); if (gone > 0.5 && gone < best) { best = gone; mine = k } } }
  const place = () => { at(chairAt(mine), seat); seat.y -= HANG - 0.06 }
  const free_ = (y: number) => { if (worn) worn.landed(y); else ctx.player.carry(null) }
  const c: Carry = { ...(worn ? { sport: { kind: 'lift' as const, gear: worn.gear, paint: worn.paint } } : {}), air: true, sit: false, speed: 0, eye: { at: eye, dist: 7, pitch: 0.16, always: true }, off: () => { quiet.hides = null; hum?.stop(); hum = null }, at(dt, p) {
    t += dt; const I = ctx.input, free = !I.locked && !ctx.ui.openPanel
    if (on < 0) { const k = Math.min(1, t / 0.7); p.lerpVectors(start, wait, E(k)); eye.copy(p); eye.y += 0.7; c.speed = k < 1 ? 2 : 0; if (t > 0.8 && free && (Math.hypot(I.move.x, I.move.y) > 0.6 || I.pressed('jump'))) { free_(yaw); return yaw } if (rows(chairAt(mine)) < 3 && k >= 1) { on = 0; start.copy(p); c.speed = 0; c.sit = true; ctx.audio.play('place', { at: p }); hum ??= ctx.audio.held('reel'); hum.set(0.12, 0.35) } return yaw }
    place(); if (off < 0) { on += dt; p.lerpVectors(start, seat, E(Math.min(1, on / 0.5))); eye.copy(p); eye.y += 0.5; beside(eye, yaw, E(Math.min(1, on / 2.5)))
      if (free && on > 1.2 && I.pressed('jump') && p.y - heightAt(p.x, p.z) > 1.6) { ctx.player.carry(null, v3.set(-Math.cos(yaw) * 1.6, 2.4, Math.sin(yaw) * 1.6)); return yaw }
      if (rows(chairAt(mine)) >= to - from) { off = 0; start.copy(p); c.sit = false } return yaw }
    off += dt; const k = Math.min(1, off / 0.7); p.lerpVectors(start, land, E(k)); p.y += Math.sin(k * Math.PI) * 0.35; eye.copy(p); eye.y += 0.6; beside(eye, yaw, 1 - E(k)); if (k >= 1) { if (!SAVE.rides++) ctx.ui.toast(down ? 'Down again, sitting. Nobody will ask.' : 'Three ways down: blue, red and black. The chair takes no sides.', { kind: 'info' }); free_(yaw) } return yaw
  } }
  if (!SAVE.rides) ctx.ui.toast('The next one is yours. On the way, a jump lets go of it, and the umbrella does the rest.', { kind: 'info' }); ctx.player.carry(c); quiet.hides = () => true
}
export function updateChairs(ctx: Ctx, dt: number) { if (!chairs) return; tau = (tau + dt / round) % 1; const P = ctx.player.position, far = Math.hypot(P.x + 99, P.z + 509) > 420; chairs.visible = !far; if (!far) pose() }
export const chairTest = { spot, rope, L, HANG, HALF, at, get round() { return round }, props: () => props }
