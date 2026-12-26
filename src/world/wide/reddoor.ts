/**
 * The Red Door: a cheese cellar cut into the bank above the junction, and locked for seven years. The key is in the biggest bell of Kite Down (kitedown.ts), where the sheep cannot reach it.
 * Inside: a ledger, and nine wheels of cheese that want turning once a day. Whoever turns them may have one.
 */
import * as THREE from 'three'
import type { Collider, Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { leads, type Step } from '../../core/leads.ts'
import { lamp, type Lamp, Batch, type P3 } from '../../explore/kit.ts'
import { blocks } from '../../explore/arch.ts'
import { lampsChanged } from '../../explore/lanes.ts'
import { uber } from '../../explore/material.ts'
import { btn, el } from '../../ui/dom.ts'
import { clearGround } from '../flora/api.ts'
import { wideHeight, wideReady } from './ground.ts'
import { CELLAR } from './plan.ts'
import { DOWN, keyShape, kiteDownTest, PEG } from './kitedown.ts'

const DEEP = 2.9, HALF = 1.45, SPRING = 1.25, R = HALF, DW = 0.98, DH = 1.72, WALL = 0.42
const SAVE = { turned: -1, had: -1, days: 0, tried: false }
/** Every line of the ledger in its order; the last is written when you have been in. */
const LEDGER = ['Spring. Nine cheeses. Turn them every day, or they go flat on one side and tell everybody.', 'Summer. The sheep have learned the handle. I have had a lock put on.', 'Summer, later. The sheep have learned about the key under the stone.', 'Autumn. I have hung the key in the big bell, where no sheep will ever reach it.', 'Autumn, the next day. I have thought about that some more.']
let leaf: THREE.Group | null = null, inKey: THREE.Mesh | null = null, light: Lamp | null = null, open = 0, turning = 0, all: THREE.Group | null = null; const wheels: THREE.Group[] = []
/** The turf over the cellar, in its own frame: it runs so far back that it ends inside the bank. One can walk on it; the ground below is the cellar's floor. */
const BACK = 7.3, roofAt = (u: number, v: number) => { const e = Math.max(0, Math.abs(u) - 1.7) / 2.7, f = Math.min(1, (0.04 - v) / 1.2); return 2.86 + 0.34 * f - 1.5 * e * e * (3 - 2 * e) * (0.1 + 0.9 * f) }
export const cellarTest = { SAVE, get open() { return open }, set open(v: number) { open = v } }
export function createRedDoor(ctx: Ctx) {
  if (!wideReady()) return
  const W = ctx.spaces.world, { x, z, yaw, floor: y } = CELLAR, C = Math.cos(yaw), S = Math.sin(yaw), at = (u: number, v: number, h = 0) => new THREE.Vector3(x + u * C + v * S, y + h, z - u * S + v * C)
  all = new THREE.Group(); all.name = 'red door'; all.position.set(x, y, z); all.rotation.y = yaw; W.scene.add(all)
  const b = new Batch(9500) // local frame: u to the right, h up, v out of the bank; the front stands at v = 0
  // the front: knapped chalk with a doorway, a flat coping of turf on top, and two wings that hold the bank back
  b.push(-2.3, 0, -WALL / 2); blocks(b, 4.6, 2.9, { cols: ['#e6e1d2', '#dcd6c4', '#eeeade', '#cfc9b8', '#b9b6aa'], course: 0.24, len: 0.42, depth: WALL, moss: 0, both: true, keep: (u, h) => Math.abs(u - 2.3) > DW / 2 + 0.09 || h > DH + 0.12 }); b.pop()
  b.use('wood', '#7c6247', { moss: 0.05 }); b.box(DW + 0.55, 0.2, WALL + 0.1, 0, DH + 0.15, -WALL / 2, 0, 0, 0.012, 0.02, 0.012); for (const s of [-1, 1]) b.box(0.1, DH + 0.05, 0.16, s * (DW / 2 + 0.05), (DH + 0.05) / 2, -0.12, 0, 0, 0, 0.015)
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const h = 2.5 - k * 0.5; b.push(s * (2.3 + 0.1 + k * 0.42), 0, 0.12 + k * 0.4, -s * 0.76); b.push(-0.31); blocks(b, 0.62, Math.max(0.5, h), { cols: ['#e6e1d2', '#dcd6c4', '#cfc9b8'], course: 0.24, len: 0.34, depth: 0.36, moss: 0, both: true }); b.pop(); b.pop() }
  b.use('stone', '#d5cfbe', { moss: 0.1 }); b.box(DW + 0.5, 0.14, 0.7, 0, 0.03, 0.12, 0, 0, 0, 0.04); for (let i = 0; i < 9; i++) b.box(0.5, 0.1, 0.42, (i % 3 - 1) * 0.55 + (b.r() - 0.5) * 0.14, 0.0, 0.75 + Math.floor(i / 3) * 0.5, b.r() * 0.3, 0, 0, 0.05, 0.03)
  b.use('plaster', '#d9d3c2'); b.box(DW + 1, 0.62, 0.1, 0, DH + 0.45, -WALL + 0.02); for (const s of [-1, 1]) b.box(0.4, DH + 0.2, 0.1, s * (DW / 2 + 0.24), DH / 2, -WALL + 0.02)
  // inside: a white vault, a floor, a shelf along each side and across the end
  const N = 12, ring = (i: number): P3 => { const a = i / N * Math.PI; return [Math.cos(a) * R, SPRING + Math.sin(a) * R * 0.8, 0] }; b.use('plaster', '#efebdd', { v: 0.02 })
  for (let j = 0; j < 6; j++) { const v0 = -WALL - j * DEEP / 6, v1 = v0 - DEEP / 6; for (let i = 0; i < N; i++) { const p = ring(i), q = ring(i + 1); b.quad([p[0], p[1], v0], [p[0], p[1], v1], [q[0], q[1], v1], [q[0], q[1], v0]) } for (const s of [-1, 1]) { const A: P3 = [s * R, -0.05, v0], B: P3 = [s * R, -0.05, v1], D: P3 = [s * R, SPRING, v1], E: P3 = [s * R, SPRING, v0]; if (s > 0) b.quad(A, B, D, E); else b.quad(B, A, E, D) } }
  { const v = -WALL - DEEP, pts: P3[] = [[-R, -0.05, v], [R, -0.05, v], ...Array.from({ length: N + 1 }, (_, i) => { const p = ring(i); return [p[0], p[1], v] as P3 })]; for (let i = 1; i < pts.length - 1; i++) b.tri(pts[0], pts[i], pts[i + 1]) }
  b.use('stone', '#cfc9b8', { v: 0.04 }); b.box(R * 2, 0.1, DEEP + 0.5, 0, 0, -WALL - DEEP / 2)
  b.use('wood', '#a9825a', { v: 0.06 }); for (const h of [0.62, 1.12]) { for (const s of [-1, 1]) { b.box(0.46, 0.05, DEEP - 0.5, s * (R - 0.25), h, -WALL - DEEP / 2 - 0.1, 0, 0, 0, 0.012, 0.006); for (const v of [-0.75, -2.7]) b.box(0.06, h === 1.12 ? 1.1 : 0.3, 0.06, s * (R - 0.46), h === 1.12 ? 0.6 : 0.4, v) } b.box(R * 2 - 1, 0.05, 0.42, 0, h, -WALL - DEEP + 0.24, 0, 0, 0, 0.012, 0.006) }
  b.use('wood', '#8a6240'); b.box(0.42, 0.04, 0.34, 0.12, 1.17, -WALL - DEEP + 0.3, 0.1, 0.18); b.use('plain', '#f3ead2', { v: 0 }); b.box(0.34, 0.03, 0.26, 0.12, 1.21, -WALL - DEEP + 0.3, 0.1, 0.18)
  // turf over the whole of it, as far as the bank behind does not reach
  { const G = 14, J = 12, V = (i: number, j: number): P3 => { const u = (i / G * 2 - 1) * (j ? 4.4 : 2.45), v = 0.04 - j / J * BACK; return [u, roofAt(u, v) + 0.05 * Math.sin(u * 5 + j), v] }; b.use('plain', '#64813a', { v: 0, rough: 1 }); for (let j = 0; j < J; j++) for (let i = 0; i < G; i++) b.quad(V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1))
    for (let i = 0; i < 1500; i++) { const q = V(b.r() * G, b.r() ** 1.15 * J), l = 0.1 + b.r() ** 2 * 0.24, a = b.r() * 6.28; b.use('plain', ['#6f8f43', '#7d9a4a', '#87a552', '#648238', '#a3a85a'][i % 5], { v: 0.06, rough: 1 }); const w = 0.02, tx = Math.cos(a) * l * 0.5, tz = Math.abs(Math.sin(a)) * l * 0.5; b.tri([q[0] - w, q[1] - 0.03, q[2]], [q[0] + w, q[1] - 0.03, q[2]], [q[0] + tx, q[1] + l, q[2] + tz]); b.tri([q[0] + w, q[1] - 0.03, q[2]], [q[0] - w, q[1] - 0.03, q[2]], [q[0] + tx, q[1] + l, q[2] + tz]) } }
  // a low fence along the edge above the door: one may come up over the bank and look, and not run on into the air
  { const q: P3[] = [-5.6, -4.3, -3.3, -2.35, -1.2, 0, 1.2, 2.35, 3.3, 4.3, 5.6].map(u => { const a = Math.abs(u), v = -0.16 - Math.max(0, a - 2.35) * 0.1 - Math.max(0, a - 4.3) * 0.7, g = at(u, v), l = wideHeight(g.x, g.z) - y; return [u, a < 4.4 ? Math.max(l, roofAt(u, v)) : l, v] })
    b.use('wood', '#7d6248', { v: 0.06 }); for (const p of q) b.cyl(0.05, 0.042, 1.02, p[0], p[1] - 0.2, p[2], 7, 0.01); b.use('wood', '#977757', { v: 0.06 }); for (const h of [0.4, 0.72]) b.tube(q.map((p, i) => [p[0], p[1] + h + (i % 2) * 0.03, p[2]] as P3), 0.032, 6)
    for (let i = 1; i < q.length; i++) { const [u0, h0, v0] = q[i - 1], [u1, h1, v1] = q[i], m = at((u0 + u1) / 2, (v0 + v1) / 2), top = y + Math.max(h0, h1); W.colliders.add({ kind: 'box', x: m.x, z: m.z, hx: Math.hypot(u1 - u0, v1 - v0) / 2 + 0.04, hz: 0.06, yaw: yaw - Math.atan2(v1 - v0, u1 - u0), y0: y + Math.min(h0, h1) - 0.35, y1: top + 2.6, rail: true, noClimb: true, hop: top + 0.8 }) } }
  all.add(b.mesh(uber))
  { // the leaf, hung on its left side
    const q = new Batch(9501); for (let i = 0; i < 5; i++) { q.use('wood', '#b5382c', { v: 0.05 }); q.box(DW / 5 - 0.006, DH, 0.055, (i + 0.5) * DW / 5, DH / 2 + 0.08, 0, 0, 0, 0, 0.008) } q.use('wood', '#9e2f25'); for (const h of [0.4, 1.42]) q.box(DW - 0.08, 0.13, 0.035, DW / 2, h, 0.04, 0, 0, 0, 0.01)
    q.use('metal', '#3c3b3a', { rough: 0.5 }); for (const h of [0.4, 1.42]) { q.box(0.62, 0.05, 0.016, 0.32, h, 0.066); q.ball(0.035, 0.02, h, 0.05) } q.box(0.12, 0.2, 0.02, DW - 0.14, 0.92, 0.04); q.tube(Array.from({ length: 13 }, (_, i) => [DW - 0.14 + Math.cos(i / 6 * Math.PI) * 0.055, 1.02 + Math.sin(i / 6 * Math.PI) * 0.055, 0.075] as P3), 0.011, 6, false)
    leaf = new THREE.Group(); leaf.add(q.mesh(uber)); leaf.position.set(-DW / 2, 0, -0.12); all.add(leaf); const k = new Batch(9502); keyShape(k); inKey = k.mesh(uber); inKey.rotation.set(Math.PI / 2, 0, Math.PI / 2, 'YXZ'); inKey.position.set(DW - 0.14, 0.88, 0.2); inKey.visible = false; leaf.add(inKey) }
  for (let i = 0; i < 9; i++) { // three a side, three on the end wall
    const q = new Batch(9510 + i), r = 0.17 + 0.02 * (i % 3), h = 0.13; q.use('plain', ['#e2c67c', '#d9b566', '#ead49a'][i % 3], { v: 0.03, rough: 0.6 }); q.lathe([[0, -h / 2], [r * 0.93, -h / 2], [r, -h / 2 + 0.03], [r * 1.015, 0], [r, h / 2 - 0.03], [r * 0.93, h / 2], [0, h / 2]], 0, 0, 0, 24, 0.008); q.use('plain', '#b5382c', { v: 0 }); q.lathe([[r * 0.34, h / 2 + 0.002], [r * 0.42, h / 2 + 0.004], [r * 0.42, h / 2 - 0.002]], 0, 0, 0, 18)
    const g = new THREE.Group(); g.add(q.mesh(uber)); const s = Math.floor(i / 3), k = i % 3, up = (i * 2 % 3) ? 1.145 : 0.645; if (s < 2) g.position.set((s ? 1 : -1) * (R - 0.25), up + h / 2, -WALL - 0.75 - k * 0.66); else g.position.set((k - 1) * 0.52, 0.645 + h / 2, -WALL - DEEP + 0.24); g.userData.y = g.position.y; all.add(g); wheels.push(g) }
  light = lamp(at(0, -1.9, 1.95).x, y + 1.95, at(0, -1.9).z, '#ffcf8a', 2.6, 1.1, true); light.on = 0
  const box = (u: number, v: number, hx: number, hz: number, y1 = 2.6, y0 = -1) => { const p = at(u, v), c = { kind: 'box' as const, x: p.x, z: p.z, hx, hz, yaw, y0: y + y0, y1: y + y1 }; W.colliders.add(c); return c }
  for (const s of [-1, 1]) { box(s * (DW / 2 + 0.92), -WALL / 2, 0.9, WALL / 2); box(s * (R + 0.12), -WALL - DEEP / 2, 0.14, DEEP / 2 + 0.2); box(s * (R - 0.25), -WALL - DEEP / 2 - 0.1, 0.24, DEEP / 2 - 0.25, 1.2); for (let k = 0; k < 4; k++) { const p = at(s * (2.4 + k * 0.42), 0.12 + k * 0.4); W.colliders.add({ kind: 'circle', x: p.x, z: p.z, r: 0.3, y0: y - 1, y1: y + 2.4 - k * 0.5 }) } } box(0, -WALL - DEEP + 0.15, R, 0.25)
  W.platforms.add((X, Z) => { const dx = X - x, dz = Z - z; if (dx * dx + dz * dz > 80) return -Infinity; const u = dx * C - dz * S, v = dx * S + dz * C; return v > 0.04 || v < 0.04 - BACK || Math.abs(u) > 4.4 ? -Infinity : y + roofAt(u, v) })
  shut = box(0, -0.12, DW / 2, 0.08, 2); clearGround(x, z, 3.4)
  ctx.items.register([{ id: 'down-cheese', name: 'Seven-year cheese', category: 'baked', desc: 'Pale, hard and very sure of itself. It tastes of thyme, and a little of being right.', value: 34, rarity: 2, color: '#e2c67c', tags: ['kitchen', 'cheese'], build: () => { const q = new Batch(9520), g = new THREE.Group(); q.use('plain', '#e2c67c', { rough: 0.6 }); q.lathe([[0, 0], [0.2, 0], [0.22, 0.03], [0.22, 0.13], [0.2, 0.16], [0, 0.16]], 0, 0, 0, 24, 0.01, 5.2); g.add(q.mesh(uber)); return g } }])
  const I = ctx.interactables, mid = at(0, 0.3, 0.9)
  I.add({ space: 'world', position: mid, radius: 1.9, priority: 1, prompt: () => DOWN.key >= 3 ? null : DOWN.key === 2 ? 'Try the red key' : 'Try the red door', interact: () => {
    if (DOWN.key < 2) { SAVE.tried = true; ctx.audio.play('amiss'); ctx.ui.toast('Locked. Pinned to it: "The key is on Kite Down, where the sheep cannot reach it." The sheep nearby look as if they have read it.', { title: 'The red door', kind: 'info' }); return }
    DOWN.key = 3; ctx.inventory.remove('red-key'); ctx.audio.play('solved'); void ctx.player.act('place', mid); ctx.ui.toast('It turns as if it had been used yesterday. Out comes seven years of very good cheese.', { kind: 'good' }); ctx.save.write() } })
  I.add({ space: 'world', position: at(0.12, -WALL - DEEP + 0.75, 1), radius: 1.05, priority: 2, prompt: () => open < 0.9 ? null : 'Read the ledger', interact: () => { const e = el('div'); for (const t of LEDGER) e.append(el('p', '', t)); e.append(el('p', 'soft', SAVE.days ? `In your own hand: Turned, ${SAVE.days === 1 ? 'once' : SAVE.days + ' times'}. No complaints from the cheese.` : 'The rest of the pages are empty. A pencil hangs beside it.'), btn('Close it', () => ctx.ui.close('ledger'), 'primary')); ctx.ui.open({ id: 'ledger', title: 'The cheese ledger', element: e, width: 'narrow' }) } })
  I.add({ space: 'world', position: at(0, -1.35, 0.9), radius: 1.0, priority: 1, prompt: () => open < 0.9 || turning ? null : SAVE.turned !== ctx.clock.day ? 'Turn the cheeses' : SAVE.had !== ctx.clock.day ? 'Take a cheese, you have earned it' : null, interact: () => {
    if (SAVE.turned !== ctx.clock.day) { SAVE.turned = ctx.clock.day; SAVE.days++; turning = 0.001; return }
    SAVE.had = ctx.clock.day; ctx.inventory.add('down-cheese', 1, at(0, -1.6, 1)); ctx.audio.play('pick'); ctx.ui.toast(SAVE.days === 1 ? 'One wheel, seven years old. Tomorrow there is another in its place. You decide not to ask.' : 'Another. The shelf is full again by morning, and the ledger says nothing about it.', { icon: 'down-cheese' }) } })
  ctx.save.slice<typeof SAVE>('red-door', { save: () => SAVE, load: d => { Object.assign(SAVE, { turned: -1, had: -1, days: 0, tried: false }, d); open = -1 } })
  const here = { x: at(0, 1.2).x, z: at(0, 1.2).z }; leads.add({ id: 'red-door', title: 'Where the sheep cannot reach', status: () => SAVE.days ? 'done' : SAVE.tried || DOWN.knocks || DOWN.key ? 'open' : 'hidden', at: () => here, steps: (): Step[] => [
    { text: 'Fly the kite on Kite Down', done: DOWN.rung > 0 || DOWN.key > 0, at: PEG }, { text: 'Lay the string on the big bell until it gives up what is in it', done: DOWN.key > 0, at: PEG }, { text: 'Pick up the key under the big bell', done: DOWN.key > 1, at: { x: kiteDownTest.bells[0].foot.x, z: kiteDownTest.bells[0].foot.z } },
    { text: 'Open the red door', done: DOWN.key > 2, at: here }, { text: 'Turn the nine cheeses', done: SAVE.days > 0, at: here }] })
  dev({ group: 'Activities', label: 'The red door', find: 'saltings cheese cellar red key ledger', state: () => DOWN.key >= 3 ? `open, turned ${SAVE.days}` : 'locked', actions: { Go: c => { const p = at(0, 3); c.player.teleport(p.x, p.z, yaw + Math.PI) }, 'Have the key': c => { DOWN.key = 2; c.inventory.add('red-key', 1) }, Reset: () => { DOWN.key = 0; Object.assign(SAVE, { turned: -1, had: -1, days: 0, tried: false }) } } })
}
let shut: Collider | null = null, on = true
const E = (t: number) => t * t * (3 - 2 * t)
export function updateRedDoor(ctx: Ctx, dt: number) {
  if (!all || !leaf || !inKey || !light) return; const P = ctx.player.position, far = Math.hypot(P.x - CELLAR.x, P.z - CELLAR.z); all.visible = far < 380; const want = DOWN.key >= 3
  if (open < 0 || !want) open = want ? 1 : 0; else open = Math.min(1, open + dt / 1.6)
  const solid = open < 0.5; if (solid !== on) { on = solid; const s = ctx.spaces.world.colliders; if (shut) { if (solid) s.add(shut); else s.delete(shut) } }
  if (!all.visible) return; leaf.rotation.y = -1.95 * E(open); inKey.visible = want; for (const w of wheels) w.visible = open > 0.02
  const l = want ? 1 : 0; if (light.on !== l) { light.on = l; lampsChanged() }
  if (turning) { const was = turning; turning += dt; wheels.forEach((w, i) => { const t0 = i * 0.32, k = Math.max(0, Math.min(1, (turning - t0) / 0.6)); w.rotation.x = Math.PI * E(k); w.position.y = (w.userData.y as number) + Math.sin(k * Math.PI) * 0.2; if (was < t0 + 0.6 && turning >= t0 + 0.6) ctx.audio.play('place', { at: P, volume: 0.5, pitch: 0.9 + i * 0.03 }) })
    if (turning > 3.4) { turning = 0; for (const w of wheels) { w.rotation.x = 0; w.position.y = w.userData.y as number } ctx.ui.toast(SAVE.days === 1 ? 'Nine cheeses, turned. For the first time in years somebody did it, and it happened to be you.' : 'Turned. They look exactly the same. That is the idea.', { kind: 'good' }); ctx.save.write() } }
}
