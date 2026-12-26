/** The Root Arch: where the pass road enters Elderwood, two roots have grown across the way and somebody hung a gate between them. It opens by itself and slowly, and only once the giants behind it stand (forestStands); after LIMIT seconds in any case. */
import * as THREE from 'three'
import type { Collider, Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { Batch, type P3 } from '../../explore/kit.ts'
import { uber } from '../../explore/material.ts'
import { OPEN } from '../lands.ts'
import { heightAt } from '../layout.ts'
import { clearGround, forestStands } from '../flora/api.ts'
import { noise } from '../maths.ts'
import { wideReady } from './ground.ts'

const AT = { x: -228.6, z: 3.5, yaw: Math.atan2(-0.936, -0.351) }, WIDTH = 3.3, LIMIT = 9, TAKES = 3.4
let leaves: THREE.Group[] = [], bar: Collider | null = null, k = 0, wait = 0, want = false, told = false, solid = true
const S = Math.sin(AT.yaw), C = Math.cos(AT.yaw), at = (u: number, v = 0): [number, number] => [AT.x + u * C + v * S, AT.z - u * S + v * C]
export const gateTest = { AT, at, LIMIT, get open() { return k }, get waited() { return wait }, shut() { k = wait = 0; want = false } }
export function createRootGate(ctx: Ctx) {
  if (!wideReady() || !OPEN.has('elderwood')) return; const W = ctx.spaces.world, y = heightAt(...at(0)), b = new Batch(9800), G = (u: number, v = 0) => heightAt(...at(u, v)) - y
  const all = new THREE.Group(); all.name = 'root gate'; all.position.set(AT.x, y, AT.z); all.rotation.y = AT.yaw; W.scene.add(all)
  const root = (pts: P3[], r0: number, r1: number, seed: number) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n = Math.ceil(c.getLength() / 0.45), q = Array.from({ length: n + 1 }, (_, i) => { const p = c.getPoint(i / n); return [p.x + (noise(i * 0.4, seed) - 0.5) * 0.3, p.y + (noise(i * 0.4, seed + 9) - 0.5) * 0.24, p.z + (noise(i * 0.4, seed + 21) - 0.5) * 0.3] as P3 }); b.tube(q, (t, a) => (r0 + (r1 - r0) * t) * (1 + 0.16 * Math.sin(a * 3 + t * 7 + seed) + 0.1 * Math.sin(a * 7 - t * 11)), 14) }
  b.use('bark', '#6d4a35', { moss: 0.45, v: 0.06 })
  root([[-8.6, G(-8.6) - 1, 0.6], [-6.2, 1.6, 0.2], [-4.9, 4.4, 0], [-2.2, 6.4, 0.1], [1.4, 6.7, 0.2], [4.6, 5.1, 0.3], [7.4, 3.9, 0.9], [11, G(11, 1.4) + 0.3, 1.4]], 1.05, 0.5, 3)
  root([[8.2, G(8.2) - 1, -0.7], [5.9, 1.3, -0.4], [4.9, 3.9, -0.2], [2.4, 5.8, -0.35], [-1.6, 6.0, -0.5], [-5.2, 5.0, -0.8], [-9, G(-9, -1.4) + 1.6, -1.2], [-11.5, G(-11.5, -1.6) - 0.5, -1.6]], 0.95, 0.4, 14)
  root([[-5.6, -0.8, 1.7], [-5.0, 1.4, 1.0], [-4.7, 3.4, 0.4], [-3.4, 5.4, 0.3], [-0.6, 6.5, -0.1], [2.6, 6.2, -0.4]], 0.5, 0.2, 31); root([[5.4, -0.8, 1.6], [4.9, 1.5, 0.9], [4.8, 3.6, 0.2], [3.2, 5.6, 0.1]], 0.45, 0.2, 40)
  // to both sides the smaller ones close the gap to the bank
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const u = s * (5.4 + i * 1.35), h = 2.7 - i * 0.25, l = s * (0.7 + b.r() * 0.9); root([[u - l, G(u - l) - 0.6, (b.r() - 0.5) * 1.6], [u, G(u) + h * 0.5, 0.15], [u + l, G(u + l) + h, (b.r() - 0.5) * 0.7], [u + l * 2.1, G(u + l * 2.1) + h * 0.35, 0.2], [u + l * 2.8, G(u + l * 2.8) - 0.5, 0.4]], 0.3, 0.13, 50 + i * 7 + s) }
  b.use('plain', '#5f7a35', { v: 0.09, rough: 1 }); for (let i = 0; i < 26; i++) { const u = (i / 25 * 2 - 1) * 5.4, e = 6.75 - (u / 5.2) ** 2 * 1.9 + 0.05; b.blob(0.3 + b.r() * 0.35, 0.16, 0.34, u, e + (b.r() - 0.5) * 0.3, (b.r() - 0.5) * 0.8, { d: 2, amp: 0.05 }) }
  for (let i = 0; i < 44; i++) { const u = (b.r() * 2 - 1) * 4.2, top = 5.6 + b.r() * 0.5 - (u / 5) ** 2 * 1.5, l = 0.4 + b.r() ** 2 * 1.3, z = (b.r() - 0.5) * 0.8; b.use('plain', ['#6f8f3d', '#5a7a34', '#86a04a'][i % 3], { v: 0.05, rough: 1 }); b.tube([[u, top, z], [u + 0.05, top - l * 0.5, z + 0.04], [u + 0.02, top - l, z]], 0.018, 4, false) } // moss that hangs
  all.add(b.mesh(uber))
  for (const s of [-1, 1]) { const q = new Batch(9805 + s); q.use('wood', '#7a5b40', { moss: 0.2, v: 0.06 }); const w = WIDTH - 0.08, X = (u: number) => -s * u, H = (u: number) => 2.5 + 0.9 * (u / w) ** 0.8; q.tube([[X(0), 0.05, 0], [X(0), 2.55, 0]], 0.11, 9); q.tube([[X(w), 0.2, 0], [X(w), 3.35, 0]], 0.075, 8); q.tube(Array.from({ length: 9 }, (_, i) => [X(w * i / 8), H(w * i / 8), 0] as P3), 0.075, 8); q.tube([[X(0), 0.4, 0], [X(w * 0.5), 0.32, 0.02], [X(w), 0.36, 0]], 0.07, 8)
    q.use('wood', '#9b7a55', { v: 0.08 }); for (let i = 1; i < 11; i++) { const u = w * i / 11; q.tube([[X(u), 0.35, 0.05 * (i % 2 ? 1 : -1)], [X(u + 0.06 * Math.sin(i * 3)), 1.4, 0], [X(u), H(u), 0.05 * (i % 2 ? -1 : 1)]], 0.032, 6) } for (const h of [0.95, 1.65]) q.tube(Array.from({ length: 12 }, (_, i) => [X(w * i / 11), h + 0.12 * Math.sin(i * 1.3 + h), 0.055 * (i % 2 ? 1 : -1)] as P3), 0.036, 6)
    q.use('metal', '#c08b3c', { rough: 0.4 }); q.ball(0.08, X(w - 0.16), 1.32, -0.09); const g = new THREE.Group(); g.add(q.mesh(uber)); g.position.set(s * WIDTH, 0, 0); all.add(g); leaves.push(g) }
  const box = (u: number, hx: number, hz: number, h: number): Collider => { const [x, z] = at(u); return { kind: 'box', x, z, hx, hz, yaw: AT.yaw, y0: y - 3, y1: y + h, noClimb: true } }
  for (const s of [-1, 1]) { W.colliders.add(box(s * 4.75, 1.15, 0.9, 5)); W.colliders.add(box(s * 8.6, 3, 0.45, 3.4)) } bar = box(0, WIDTH, 0.14, 3.4); W.colliders.add(bar); for (const u of [-7, 0, 7]) clearGround(...at(u), 3.6)
  dev({ group: 'Activities', label: 'The Root Arch', find: 'elderwood gate pass', state: () => `${Math.round(k * 100)} % open`, actions: { Go: c => { const [x, z] = at(0, -12); c.player.teleport(x, z, AT.yaw) }, Shut: () => gateTest.shut() } })
}
export function updateRootGate(ctx: Ctx, dt: number) {
  if (!bar) return; const P = ctx.player.position, dx = P.x - AT.x, dz = P.z - AT.z, d = Math.hypot(dx, dz), inside = dx * S + dz * C > 0.5
  if (d > 170 && !inside) { k = wait = 0; want = false } else if (d < 34 || inside) { wait += d < 14 ? dt : 0; if (!want && (inside || forestStands(-300, -30) || wait > LIMIT)) { want = true; if (d < 30) ctx.audio.play('rustle', { at: P }) } }
  if (!want && wait > 1.6 && !told) { told = true; ctx.ui.toast('It opens by itself, but slowly. It was a tree once, and sees no reason to hurry.', { title: 'The Root Arch', kind: 'info' }) }
  if (want && k < 1) k = Math.min(1, k + dt / TAKES); const e = k * k * (3 - 2 * k); leaves.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * -1.72 * e })
  const shut = k < 0.45; if (shut !== solid) { solid = shut; const s = ctx.spaces.world.colliders; if (shut) s.add(bar); else s.delete(bar) }
}
