/** Small things along the roads of Elderwood, so that no walk there is only a walk: seven hollow trunks that each hold one note of the Root Loom, dead trunks with shelves of fungus to jump up by and a lamp on top, and great ferns that unroll and take you along. */
import * as THREE from 'three'
import type { Carry, Ctx } from '../../core/types.ts'
import { quiet } from '../../core/interact.ts'
import { dev } from '../../core/dev.ts'
import { Batch, type P3 } from '../../explore/kit.ts'
import { uber } from '../../explore/material.ts'
import { glows } from '../../explore/fx.ts'
import { OPEN } from '../lands.ts'
import { clearGround } from '../flora/api.ts'
import { heightAt, slopeAt, waterAt } from '../layout.ts'
import { curve, noise, rng } from '../maths.ts'
import { roadDist, wideReady } from './ground.ts'
import { rideAt } from './districts.ts'
import { ROADS, SITES } from './plan.ts'

type Kind = 'hollow' | 'shelves' | 'fern'
export interface Small { kind: Kind; x: number; z: number; y: number; yaw: number; n: number }
export const SMALL: Small[] = []
const S = { sung: [] as number[], lamps: [] as number[], ferns: 0, chorus: false }, PITCH = [0.5, 0.5625, 0.625, 0.75, 0.8333, 1, 1.125], ROOT = 220, STEPS = 6, RISE = 1.35, TOP = 8.7, TAU = Math.PI * 2
const WAYS = ['elder-map', 'elder-log', 'elder-well', 'elder-north', 'elder-last', 'elder-face', 'elder-city', 'elder-gorge', 'drown-elder'], GAP = 47
/** Where they stand: beside the roads in turn, off sites, water and steep ground, and never two of a kind next to one another. */
function places() {
  const r = rng(4711), order: Kind[] = ['fern', 'hollow', 'shelves', 'fern', 'shelves', 'hollow'], count = { hollow: 0, shelves: 0, fern: 0 }; let turn = 0
  for (const id of WAYS) { const c = curve(ROADS.find(q => q.id === id)!.pts); let run = GAP * 0.55
    for (let i = 1; i < c.length - 1; i++) { const dx = c[i + 1][0] - c[i - 1][0], dz = c[i + 1][1] - c[i - 1][1], l = Math.hypot(dx, dz) || 1; run += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); if (run < GAP || c[i][0] > -250 || c[i][1] > 250) continue
      let kind = order[turn % order.length]; if (kind === 'hollow' && count.hollow >= 7) kind = turn % 2 ? 'fern' : 'shelves'
      for (const s of r() < 0.5 ? [1, -1] : [-1, 1]) { const out = (kind === 'fern' ? 5.6 : 7) + r() * 1.6, x = c[i][0] - dz / l * s * out, z = c[i][1] + dx / l * s * out
        if (roadDist(x, z) < 4.6 || slopeAt(x, z) > 0.3 || slopeAt(x + 2, z) > 0.42 || slopeAt(x, z + 2) > 0.42 || waterAt(x, z) > heightAt(x, z) - 0.4 || rideAt(x, z) > 0.1 || SITES.some(q => Math.hypot(q.x - x, q.z - z) < q.flat + 7) || SMALL.some(q => Math.hypot(q.x - x, q.z - z) < 30)) continue
        if (kind === 'shelves') { const s0 = shelf(0), Y = Math.atan2(c[i][0] - x, c[i][1] - z), u = s0.x * 1.9, v = s0.z * 1.9; if (heightAt(x + u * Math.cos(Y) + v * Math.sin(Y), z - u * Math.sin(Y) + v * Math.cos(Y)) < heightAt(x, z) - 0.25) continue }
        SMALL.push({ kind, x, z, y: heightAt(x, z), yaw: Math.atan2(c[i][0] - x, c[i][1] - z), n: count[kind]++ }); turn++; run = 0; break } } }
}
const at = (q: Small, u: number, v: number): [number, number] => [q.x + u * Math.cos(q.yaw) + v * Math.sin(q.yaw), q.z - u * Math.sin(q.yaw) + v * Math.cos(q.yaw)]
/** A cedar that fire has hollowed: a shell two hand-widths thick, open to the road from the ground to above the head. */
function hollowMesh() {
  const b = new Batch(9900), R = (a: number, y: number) => (1.72 + 0.95 * Math.exp(-y * 1.1)) * (1 + 0.07 * Math.sin(a * 7 + y * 0.5) + 0.05 * Math.sin(a * 13 - y)), top = (a: number) => 5.4 + 1.5 * noise(Math.cos(a) * 1.6 + 4, Math.sin(a) * 1.6 + 9) + 0.9 * Math.sin(a * 9), gap = (y: number) => 0.52 * Math.sqrt(Math.max(0, 1 - Math.max(0, y - 0.4) / 2.9)) + 0.02, NA = 46, NY = 13
  const p = (i: number, j: number, inner: boolean): P3 => { const k = j / NY; let a = 0, y = 0; for (let n = 0; n < 2; n++) { const g = gap(y); a = g + i / NA * (TAU - 2 * g); y = -0.6 + k * (top(a) + 0.6) } const r = R(a, Math.max(0, y)) - (inner ? 0.34 + 0.3 * Math.exp(-Math.max(0, y)) : 0); return [Math.sin(a) * r, y, Math.cos(a) * r] }
  b.use('bark', '#6b4836', { moss: 0.5, v: 0.05 }); for (let i = 0; i < NA; i++) for (let j = 0; j < NY; j++) b.quad(p(i, j, false), p(i + 1, j, false), p(i + 1, j + 1, false), p(i, j + 1, false))
  b.use('wood', '#3a2d27', { v: 0.05, rough: 1 }); for (let i = 0; i < NA; i++) for (let j = 0; j < NY; j++) b.quad(p(i + 1, j, true), p(i, j, true), p(i, j + 1, true), p(i + 1, j + 1, true))
  b.use('wood', '#94694a', { v: 0.08 }); for (let i = 0; i < NA; i++) b.quad(p(i, NY, false), p(i + 1, NY, false), p(i + 1, NY, true), p(i, NY, true)); for (let j = 0; j < NY; j++) { b.quad(p(0, j, true), p(0, j, false), p(0, j + 1, false), p(0, j + 1, true)); b.quad(p(NA, j, false), p(NA, j, true), p(NA, j + 1, true), p(NA, j + 1, false)) }
  b.use('bark', '#6b4836', { moss: 0.6 }); for (const a of [1.0, 1.9, 2.9, 3.8, 4.7, 5.4]) b.tube([[Math.sin(a) * 1.8, 1, Math.cos(a) * 1.8], [Math.sin(a) * 2.6, 0.25, Math.cos(a) * 2.6], [Math.sin(a + 0.15) * 3.7, -0.35, Math.cos(a + 0.15) * 3.7]], t => 0.42 - t * 0.28, 8)
  return b.mesh(uber)
}
const shelf = (k: number) => { const a = 0.5 + k * 0.98; return { a, y: 0.95 + k * RISE, x: Math.sin(a) * 1.62, z: Math.cos(a) * 1.62, r: 1.02 - k * 0.035 } }
function shelvesMesh() {
  const b = new Batch(9901); b.use('bark', '#7d7468', { moss: 0.35, v: 0.05 }); b.lathe([[1.9, -0.7], [1.45, 0.3], [1.16, 1.4], [1.02, 4], [0.98, 7], [1.04, TOP - 0.05], [0.9, TOP], [0, TOP - 0.02]], 0, 0, 0, 26, 0.09)
  for (const [a, y, l] of [[2.4, 6.6, 1.9], [4.1, 7.6, 1.3], [5.6, 5.1, 1.1]]) b.tube([[Math.sin(a) * 0.8, y, Math.cos(a) * 0.8], [Math.sin(a) * (0.9 + l * 0.6), y + 0.35, Math.cos(a) * (0.9 + l * 0.6)], [Math.sin(a + 0.12) * (0.9 + l), y + 0.2, Math.cos(a + 0.12) * (0.9 + l)]], t => 0.17 - t * 0.11, 7)
  for (let k = 0; k < STEPS; k++) { const q = shelf(k); b.push(q.x * 0.86, q.y, q.z * 0.86, q.a); for (const [i, c] of ['#c98a45', '#e0b574', '#f2e4c4'].entries()) { b.use('fungus', c, { v: 0.05 }); const r = q.r * [0.74, 0.92, 1.03][i]; b.lathe([[0, -0.3 + i * 0.01], [r * 0.6, -0.24], [r * 0.95, -0.1 - i * 0.02], [r, -0.05 - i * 0.02], [r * 0.95, 0 - i * 0.02], [0, 0.0 - i * 0.02]], 0, 0, 0, 26, 0.05) } b.pop() }
  b.use('fungus', '#b9783a', { v: 0.08 }); for (let i = 0; i < 9; i++) { const a = b.r() * TAU, y = 0.6 + b.r() * 7, s = 0.16 + b.r() * 0.16; b.push(Math.sin(a) * 1.04, y, Math.cos(a) * 1.04); b.lathe([[0, -0.08], [s, -0.03], [s, 0.01], [0, 0.04]], 0, 0, 0, 12, 0.06); b.pop() }
  b.use('plain', '#e9dfc4', { v: 0.03 }); b.tube([[0, TOP - 0.05, -0.35], [0.03, TOP + 0.34, -0.36], [0, TOP + 0.62, -0.35]], 0.07, 9); b.use('fungus', '#e8a94c', { v: 0.03 }); b.lathe([[0.34, TOP + 0.56], [0.33, TOP + 0.64], [0.2, TOP + 0.8], [0, TOP + 0.85]], 0, 0, -0.35, 20); return b.mesh(uber)
}
// a fern: a stem that is a spiral as long as it sleeps. Sixteen pictures of it are made once, and one is blended into the next
const PICS = 16, SEG = 34, LONG = 8.4, SC = Math.PI
const stem = (u: number, out: THREE.Vector3[]) => { let y = -0.3, z = 0, a = 0.05; const roll = 15 * (1 - u) ** 1.4 + 0.85; for (let i = 0; i <= SEG; i++) { const s = i / SEG; (out[i] ??= new THREE.Vector3()).set(0, y, z); a += roll * 3 * s * s / SEG; y += Math.cos(a) * LONG / SEG; z += Math.sin(a) * LONG / SEG } return out }
function fernPics() {
  const pics: { p: Float32Array; n: Float32Array; tip: THREE.Vector3 }[] = []; let mesh: THREE.Mesh | null = null, pts: THREE.Vector3[] = []
  for (let k = 0; k <= PICS; k++) { const u = k / PICS, b = new Batch(9902); pts = stem(u, pts); b.use('plain', '#7f9a3e', { v: 0, rough: 0.8 }); b.tube(pts.map(q => [q.x, q.y, q.z] as P3), t => 0.2 - 0.15 * t, 8)
    for (let i = 7; i < SEG; i++) { const s = i / SEG, q = pts[i], e = pts[i + 1], ty = e.y - q.y, tz = e.z - q.z, l = Math.hypot(ty, tz), ny = tz / l, nz = -ty / l, w = 1.75 * Math.sin(SC * Math.min(1, (s - 0.14) * 1.12)) * (0.16 + 0.84 * Math.min(1, u * 1.5) * (1 - 0.35 * s)) + 0.05; b.use('plain', i % 2 ? '#5f8a34' : '#6f9a3c', { v: 0, rough: 0.85 })
      for (const d of [-1, 1]) { const h = 0.13, A: P3 = [0.04 * d, q.y - ty / l * h, q.z - tz / l * h], B: P3 = [0.04 * d, q.y + ty / l * h, q.z + tz / l * h], M: P3 = [d * w * 0.55, q.y + ny * 0.14 * w + ty / l * 0.24, q.z + nz * 0.14 * w + tz / l * 0.24], N: P3 = [d * w * 0.55, q.y + ny * 0.14 * w - ty / l * 0.04, q.z + nz * 0.14 * w - tz / l * 0.04], E: P3 = [d * w, q.y - ny * 0.1 * w + ty / l * 0.34, q.z - nz * 0.1 * w + tz / l * 0.34]; for (const f of [0, 1]) { if (f === (d > 0 ? 0 : 1)) { b.quad(A, N, M, B); b.quad(N, E, E, M) } else { b.quad(B, M, N, A); b.quad(M, E, E, N) } } } }
    const m = b.mesh(uber), P = m.geometry.attributes.position, N = m.geometry.attributes.normal; pics.push({ p: Float32Array.from({ length: P.count * 3 }, (_, i) => P.getComponent(i / 3 | 0, i % 3)), n: Float32Array.from({ length: N.count * 3 }, (_, i) => N.getComponent(i / 3 | 0, i % 3)), tip: pts[SEG - 1].clone() }); mesh ??= m }
  return { pics, mesh: mesh! }
}
let ferns: { q: Small; mesh: THREE.Mesh; geo: THREE.BufferGeometry | null; u: number; to: number; was: number }[] = [], pics: ReturnType<typeof fernPics>['pics'] = [], gl: ReturnType<typeof glows> | null = null, ring: number[] = [], song = -1, last = 0
const blend = (g: THREE.BufferGeometry, u: number) => { const f = u * PICS, i = Math.min(PICS - 1, f | 0), k = f - i, a = pics[i], b = pics[i + 1], p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute; for (let j = 0; j < p.count * 3; j++) { (p.array as Float32Array)[j] = a.p[j] + (b.p[j] - a.p[j]) * k; (n.array as Float32Array)[j] = a.n[j] + (b.n[j] - a.n[j]) * k } p.needsUpdate = n.needsUpdate = true }
const tip = (q: Small, u: number, o: THREE.Vector3) => { const f = Math.min(1, u) * PICS, i = Math.min(PICS - 1, f | 0), a = pics[i].tip, b = pics[i + 1].tip, k = f - i, z = a.z + (b.z - a.z) * k; return o.set(q.x + Math.sin(q.yaw) * z, q.y + a.y + (b.y - a.y) * k, q.z + Math.cos(q.yaw) * z) }
const E = (t: number) => t * t * (3 - 2 * t)
export function createOldWood(ctx: Ctx) {
  if (!wideReady() || !OPEN.has('elderwood')) return; if (!SMALL.length) places(); const W = ctx.spaces.world, of = (k: Kind) => SMALL.filter(q => q.kind === k)
  const stand = (m: THREE.Mesh, q: Small, name: string) => { const o = new THREE.Mesh(m.geometry, uber); o.position.set(q.x, q.y, q.z); o.rotation.y = q.yaw; o.castShadow = o.receiveShadow = true; o.name = name; o.updateMatrixWorld(true); W.scene.add(o); return o }
  const H = hollowMesh(), V = shelvesMesh(), F = fernPics(); pics = F.pics; gl = glows(of('hollow').length * 3 + of('shelves').length * 3); gl.mesh.name = 'old wood glow'; W.scene.add(gl.mesh); ring = of('hollow').map(() => 9)
  for (const q of of('hollow')) { stand(H, q, 'singing hollow'); clearGround(q.x, q.z, 4.2); for (let i = 0; i < 11; i++) { const a = 0.75 + i / 10 * (TAU - 1.5), [x, z] = at(q, Math.sin(a) * 1.85, Math.cos(a) * 1.85); W.colliders.add({ kind: 'circle', x, z, r: 0.5, y0: q.y - 2, y1: q.y + 5.6, noClimb: true }) }
    ctx.interactables.add({ space: 'world', position: new THREE.Vector3(q.x, q.y + 1, q.z), radius: 2.5, prompt: () => song >= 0 ? null : 'Hum into the hollow', interact: () => sing(ctx, q) }) }
  for (const q of of('shelves')) { stand(V, q, 'shelf trunk'); clearGround(q.x, q.z, 4); W.colliders.add({ kind: 'circle', x: q.x, z: q.z, r: 1.02, y0: q.y - 2, y1: q.y + TOP - 0.1, noClimb: true })
    for (let k = 0; k < STEPS; k++) { const s = shelf(k), [x, z] = at(q, s.x * 0.86, s.z * 0.86), r2 = (s.r * 0.98) ** 2, h = q.y + s.y; W.platforms.add((a, c) => (a - x) * (a - x) + (c - z) * (c - z) < r2 ? h : -Infinity) } W.platforms.add((a, c) => (a - q.x) * (a - q.x) + (c - q.z) * (c - q.z) < 1.0 ? q.y + TOP : -Infinity)
    ctx.interactables.add({ space: 'world', position: new THREE.Vector3(q.x, q.y + TOP + 0.6, q.z), radius: 1.8, prompt: () => S.lamps.includes(q.n) ? null : 'Tap the lamp', interact: () => lamp(ctx, q) }) }
  ferns = of('fern').map(q => { clearGround(q.x, q.z, 3.2); W.colliders.add({ kind: 'circle', x: q.x, z: q.z, r: 0.28, y0: q.y - 2, y1: q.y + 2.4, noClimb: true }); const f = { q, mesh: stand(F.mesh, q, 'rolled fern'), geo: null, u: 0, to: 0, was: 0 }; const [x, z] = at(q, 0, 1.1); ctx.interactables.add({ space: 'world', position: new THREE.Vector3(x, q.y + 1.2, z), radius: 2.4, prompt: () => f.u > 0.02 || ctx.player.carried ? null : 'Hold on to the fern', interact: () => lift(ctx, f) }); return f })
  ctx.save.slice<typeof S>('oldwood', { save: () => S, load: d => { Object.assign(S, { sung: [], lamps: [], ferns: 0, chorus: false }, d) } })
  dev({ group: 'Activities', label: 'Old wood: hollows, shelves, ferns', find: 'elderwood echo fern fungus', state: () => `${SMALL.length} in all; ${S.sung.length} of ${of('hollow').length} notes, ${S.lamps.length} of ${of('shelves').length} lamps`, actions: { Hollow: c => goTo(c, 'hollow'), Shelves: c => goTo(c, 'shelves'), Fern: c => goTo(c, 'fern') } })
}
let tour = 0; function goTo(c: Ctx, k: Kind) { const l = SMALL.filter(q => q.kind === k), q = l[tour++ % l.length], [x, z] = at(q, 0, 5); c.player.teleport(x, z, q.yaw + Math.PI) }
function sing(ctx: Ctx, q: Small) {
  const note = (n: number, v = 0.5) => { ring[n] = 0; ctx.audio.tone?.(ROOT * PITCH[n % 7], 2.6, v, 'hum') }; ctx.audio.quiet(6); note(q.n); if (S.sung.includes(q.n)) { if (S.chorus) song = 0; return }
  S.sung.push(q.n); const all = ring.length, k = S.sung.length
  if (k === all) { S.chorus = true; song = 0; ctx.ui.toast('That was the last of them. Now they go through it from the lowest up, and somewhere under the hill seven roots join in.', { kind: 'good', title: 'Seven hollows, one scale' }) } else ctx.ui.toast(k === 1 ? 'You hum, and the tree picks its own note out of it and keeps that one. There must be others with other notes.' : `Another note. ${k} of ${all}.`, { kind: 'info' })
}
function lamp(ctx: Ctx, q: Small) { S.lamps.push(q.n); ctx.audio.play('ting', { at: ctx.player.position }); const n = SMALL.filter(s => s.kind === 'shelves').length, k = S.lamps.length; ctx.ui.toast(k === n ? 'The last one. From up here all of them can be counted, which nobody could say of this wood before.' : k === 1 ? 'It was only asleep. It will burn from now on, and the way down is an umbrella.' : `${k} of ${n} are burning.`, { kind: k === n ? 'good' : 'info' }) }
function lift(ctx: Ctx, f: (typeof ferns)[number]) {
  if (ctx.player.carried) return; const P = ctx.player, from = P.position.clone(), eye = new THREE.Vector3(from.x, from.y + 1, from.z), hand = new THREE.Vector3(), feet = new THREE.Vector3(), dirX = Math.sin(f.q.yaw), dirZ = Math.cos(f.q.yaw), face = Math.atan2(f.q.x - from.x, f.q.z - from.z); let t = 0
  const c: Carry = { air: true, speed: 0, hands: [hand, hand], eye: { at: eye, dist: 9, pitch: 0.12, always: true }, off: () => { quiet.hides = null; f.to = 0 }, at(dt, p) {
    t += dt; const k = Math.min(1, t / 0.45); f.to = t < 0.45 ? 0 : Math.min(1, (t - 0.45) / 1.7); f.u = E(f.to); tip(f.q, f.u, hand); feet.copy(hand); feet.y = Math.max(heightAt(hand.x, hand.z), hand.y - 1.35); p.lerpVectors(from, feet, E(k)); eye.set(p.x, eye.y + (Math.max(from.y + 1, p.y + 0.4) - eye.y) * Math.min(1, dt * 2.4), p.z)
    if (f.to >= 1) { if (!S.ferns++) ctx.ui.toast('It has been rolled up since spring, waiting for somebody to pull. Now the umbrella.', { kind: 'info' }); P.carry(null, new THREE.Vector3(dirX * 4.5, 8.5, dirZ * 4.5)) } return face + (f.q.yaw - face) * E(Math.min(1, t / 1.2)) } }
  ctx.audio.play('rustle', { at: from }); P.carry(c); quiet.hides = () => true
}
export function updateOldWood(ctx: Ctx, dt: number) {
  if (!gl) return; const P = ctx.player.position, night = ctx.clock.night
  for (const f of ferns) { if (f.to < 0.001 && f.u > 0) f.u = Math.max(0, f.u - dt / 5); if (f.u === f.was) continue; f.was = f.u; if (Math.hypot(P.x - f.q.x, P.z - f.q.z) > 120) f.u = 0; if (!f.geo) { f.geo = f.mesh.geometry.clone(); f.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pics[0].p), 3)); f.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pics[0].n), 3)); f.mesh.geometry = f.geo; f.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, 0), 9) } blend(f.geo, f.u) }
  if (song >= 0) { last += dt; if (last > 0.62) { last = 0; const n = song++; if (n < ring.length) { ring[n] = 0; ctx.audio.tone?.(ROOT * PITCH[n], 2.2, 0.32, 'hum') } else song = -1 } }
  let i = 0; for (const q of SMALL) { if (q.kind === 'fern') continue; const near = Math.hypot(P.x - q.x, P.z - q.z) < 260, h = q.kind === 'hollow'; if (h) ring[q.n] += dt; const on = h ? Math.max(0, 1 - ring[q.n] / 3) + (S.sung.includes(q.n) ? 0.25 + 0.3 * night : 0) : S.lamps.includes(q.n) ? 0.35 + 0.65 * night : 0
    for (let k = 0; k < 3; k++) { if (h) gl.set(i++, q.x, q.y + 0.9 + k * 1.5 + (ring[q.n] < 3 ? ring[q.n] * 0.5 : 0), q.z, 2.2, [0.45, 0.85, 1], near ? on * 0.22 : 0); else { const [x, z] = at(q, 0, -0.35); gl.set(i++, x, q.y + TOP + 0.55, z, [0.7, 2, 4.6][k], [1, 0.78, 0.4], near ? on * [0.7, 0.3, 0.16][k] : 0) } } } gl.flush()
}
export const oldWoodTest = { S, SMALL, at, shelf, STEPS, TOP, tip, get ferns() { return ferns } }
