/** Teasel's room: round, carved out of the tree, and hers for a very long time. A bed much too big, one slipper, a calendar with only Tuesdays. Local metres, the lens on +z, the door on the right. */
import * as THREE from 'three'
import { Batch, type P3, spline } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import type { CritterRig } from '../core/types.ts'

/** It lies this far below the foot of the tree. */
export const H = -7
export const LAMP0: P3 = [0, 1.75, 0.35]
const R = 2.3, TABLE = 0.46
export interface Room {
  group: THREE.Group; yaw: number; pot: THREE.Group; potAt: THREE.Vector3; lamp: THREE.Group; cups: THREE.Vector3[]; nod: number; tap: number
  world(x: number, y: number, z: number, o: THREE.Vector3): THREE.Vector3
  fill(i: number, v: number): void; stream(i: number): void; lift(k: number): void; page(n: number): void; leaves(dt: number, speed: number): void; dim(k: number): void; dawn(k: number): void; tick(dt: number, r: CritterRig): void; drop(): void
}
const QUILT = ['#5d8fa3', '#7fb0b5', '#e9d9b0', '#c9745a', '#4d7391', '#d9a94e']
function cup(b: Batch, r: number, h: number, c: string, handle = true) { b.use('plain', c, { rough: 0.3, v: 0.04 }); b.lathe([[0, 0], [r * 0.6, 0], [r * 0.66, 0.012], [r, h], [r * 0.9, h], [r * 0.6, 0.03], [0, 0.025]], 0, 0, 0, 18); if (handle) b.tube(Array.from({ length: 9 }, (_, i) => { const a = -1.4 + i / 8 * 2.8; return [r * 0.8 + Math.cos(a) * h * 0.32, h * 0.52 + Math.sin(a) * h * 0.32, 0] as P3 }), 0.011, 6) }
const slipper = (b: Batch, x: number, z: number, a: number) => { b.push(x, 0.03, z, a); b.use('cloth', '#a8483f'); b.blob(0.085, 0.05, 0.16, 0, 0.02, 0, { amp: 0.04 }); b.use('cloth', '#e8d8b8'); b.blob(0.05, 0.03, 0.06, 0, 0.055, -0.07, { amp: 0.05 }); b.use('cloth', '#e6b750'); b.ball(0.03, 0, 0.075, 0.1); b.pop() }

export function build(n: number): Room {
  const g = new THREE.Group(), b = new Batch(901), group = g; g.name = 'play:tuesday room'
  // floor, rug
  for (let i = 0; i < 17; i++) { const x = -R + (i + 0.5) * R * 2 / 17, l = 2 * Math.sqrt(R * R - x * x); b.use('wood', ['#8d6844', '#9a7450', '#7f5c3c'][i % 3], { v: 0.12 }); b.box(R * 2 / 17 - 0.008, 0.06, l + 0.1, x, -0.03, 0, 0, 0, 0, 0.008) }
  b.use('plain', '#2b1d14', { v: 0 }); b.lathe([[4.5, -0.07], [0, -0.07]], 0, 0, 0, 24)
  for (const [r, c, y] of [[1.35, '#8a4a3f', 0.012], [1.22, '#e3cfa0', 0.016], [1.12, '#5f7f72', 0.02], [0.72, '#e3cfa0', 0.024], [0.66, '#8a4a3f', 0.028]] as const) { b.use('cloth', c, { v: 0.03 }); b.lathe([[r, 0], [r, y], [0, y]], 0, 0, 0.15, 40) }
  // the wall: the tree itself, scooped out by hand. Its inside faces only, so the lens may stand behind it
  b.use('wood', '#a97c52', { v: 0, rough: 0.8 }); { const k = b.pos.length / 3, seg = 64, pr: [number, number][] = [[R + 0.03, -0.05], [R, 0.4], [R - 0.02, 0.9], [R - 0.1, 1.4], [R - 0.34, 1.85], [R - 0.8, 2.2], [R - 1.5, 2.42], [0.01, 2.5]]
    pr.forEach(([r, y], i) => { const q = pr[Math.min(pr.length - 1, i + 1)], o = pr[Math.max(0, i - 1)], dy = q[1] - o[1], dr = q[0] - o[0], l = Math.hypot(dy, dr); for (let j = 0; j <= seg; j++) { const a = j / seg * 6.28318, w = 1 + 0.02 * Math.sin(a * 9 + y * 3) + 0.012 * Math.sin(a * 23 - y * 5), c = Math.cos(a), s = Math.sin(a); b.vert(c * r * w, y, s * r * w, -c * dy / l, dr / l, -s * dy / l, y * 1.4, a * 2.2, 0.72 + 0.28 * Math.min(1, y / 0.5) - Math.max(0, y - 1.3) * 0.22) } })
    for (let i = 0; i < pr.length - 1; i++) for (let j = 0; j < seg; j++) { const a = k + i * (seg + 1) + j; b.idx.push(a, a + 1, a + seg + 1, a + 1, a + seg + 2, a + seg + 1) } }
  // roots that come down through it
  for (const [a, w, r] of [[-2.75, 0.5, 0.13], [-1.98, -0.35, 0.1], [-1.2, 0.3, 0.12], [-0.42, -0.3, 0.14], [3.05, 0.2, 0.1]] as const) { const f = (d: number, y: number, t: number): P3 => [Math.cos(a + t) * d, y, Math.sin(a + t) * d]; b.use('bark', '#6d4f38', { v: 0.06 }); b.tube(spline([f(0.75, 2.46, w), f(1.5, 2.22, w * 0.6), f(2.05, 1.6, w * 0.2), f(R - 0.02, 0.8, 0), f(R - 0.02, -0.05, w * -0.3)], 22), (t, q) => r * (0.75 + 0.5 * t) * (1 + 0.1 * Math.sin(q * 3 + t * 8)), 12) }
  // the door, seen from inside
  b.push(R - 0.1, 0, 0.28, -Math.PI / 2 - 0.12); b.use('wood', '#6b4a33'); b.box(1.02, 1.42, 0.1, 0, 0.66, -0.03, 0, 0, 0, 0.05); for (let i = 0; i < 5; i++) { b.use('wood', '#4f8570', { v: 0.09 }); b.box(0.158, 1.22, 0.06, -0.32 + i * 0.16, 0.61, 0.04, 0, 0, 0, 0.014) } b.use('metal', '#3c3a3c'); for (const y of [0.28, 0.95]) b.box(0.74, 0.05, 0.02, 0, y, 0.08); b.use('metal', '#d0a14a'); b.ball(0.04, 0.27, 0.6, 0.11); b.use('window', '#fff', { v: 0 }); b.lathe([[0.12, 0], [0.11, 0.02], [0, 0.02]], 0, 0, 0, 4); b.pop()
  // the bed, for somebody four times as long
  b.push(-1.12, 0, -1.18, 0.5); const bw = 1.95, bd = 1.12; b.use('wood', '#6f4a31', { v: 0.06 }); for (const x of [-bw / 2, bw / 2]) for (const z of [-bd / 2, bd / 2]) { const h = x < 0 ? 1.18 : 0.72; b.lathe([[0.05, 0], [0.05, h - 0.1], [0.075, h - 0.06], [0.05, h], [0, h + 0.03]], x, 0, z, 10) } b.box(0.07, 0.62, bd, -bw / 2, 0.75, 0, 0, 0, 0, 0.03); b.box(0.06, 0.3, bd, bw / 2, 0.45, 0, 0, 0, 0, 0.03); b.box(bw, 0.16, 0.06, 0, 0.32, bd / 2); b.use('cloth', '#efe5cf'); b.box(bw - 0.1, 0.2, bd - 0.06, 0, 0.46, 0, 0, 0, 0, 0.07)
  for (const [x, z, a] of [[-0.68, -0.22, 0.2], [-0.62, 0.26, -0.15], [-0.42, 0.02, 0.5]] as const) { b.use('cloth', x < -0.5 ? '#f6eedb' : '#d9b46a'); b.blob(0.2, 0.09, 0.27, x, 0.66, z, { amp: 0.06, ry: a }) }
  { const NX = 11, NZ = 14, f = (i: number, j: number): P3 => { const u = i / NX, w0 = j / NZ, w = Math.min(1, w0 / 0.74), x = -0.28 + u * (bw * 0.5 + 0.24), z = -bd / 2 - 0.02 + w * (bd + 0.12), hang = Math.max(0, w0 - 0.72) * 1.55; return [x, 0.62 + 0.07 * Math.sin(u * 7 + w * 3) * (1 - Math.abs(w - 0.5)) + 0.05 * Math.sin(w * 9) + (u < 0.12 ? 0.05 : 0) - hang, z + Math.sin(u * 14) * 0.06 * hang] }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { b.use('cloth', QUILT[(i * 2 + j * 3 + (i * j) % 3) % 6], { v: 0.08 }); b.quad(f(i, j + 1), f(i + 1, j + 1), f(i + 1, j), f(i, j)) } }
  b.pop()
  // the stove, its pipe, and a shelf of cups
  b.push(1.42, 0, -1.28, -0.7); b.use('metal', '#3a3d42', { rough: 0.6 }); b.lathe([[0, 0.1], [0.23, 0.1], [0.26, 0.16], [0.26, 0.55], [0.3, 0.58], [0.3, 0.62], [0, 0.62]], 0, 0, 0, 20); for (let i = 0; i < 3; i++) b.lathe([[0.02, 0], [0.03, 0.12]], Math.cos(i * 2.09 + 0.5) * 0.19, 0, Math.sin(i * 2.09 + 0.5) * 0.19, 8); b.tube([[0, 0.6, -0.16], [0, 1.5, -0.18], [0, 2.3, -0.12]], 0.055, 12); b.use('glow', '#ff9238', { em: 1.7, v: 0 }); b.box(0.2, 0.13, 0.02, 0, 0.33, 0.255, 0, 0, 0, 0.02); b.use('metal', '#26282c'); for (const x of [-0.06, 0, 0.06]) b.box(0.014, 0.15, 0.03, x, 0.33, 0.262); b.pop()
  b.push(0.62, 1.12, -2.02, -0.3); b.use('wood', '#86603f'); b.box(0.95, 0.045, 0.2, 0, 0, 0.02); for (const x of [-0.36, 0.36]) b.box(0.04, 0.14, 0.14, x, -0.09, 0); [['#d98a5b', 0.05, 0.085], ['#6f9aa8', 0.06, 0.07], ['#efe3c4', 0.045, 0.1], ['#8f6aa0', 0.05, 0.075], ['#c4554a', 0.062, 0.08]].forEach(([c, r, h], i) => { b.push(-0.36 + i * 0.18, 0.023, 0.02, i * 1.7); cup(b, r as number, h as number, c as string); b.pop() }); b.pop()
  // the calendar: nothing on it but Tuesdays
  const pad = new THREE.Group(); pad.position.set(-0.12, 1.3, -1.99); pad.rotation.y = 0.05; b.push(-0.12, 1.3, -2.01, 0.05); b.use('wood', '#5f4028'); b.box(0.46, 0.58, 0.03, 0, -0.01, 0); b.use('metal', '#d0a14a'); b.ball(0.018, 0, 0.32, 0.01); b.pop()
  // table, stools, a hanging lamp, slippers, a pile of what she has knitted
  b.use('wood', '#7a5236'); b.lathe([[0.2, 0], [0.18, 0.04], [0.05, 0.09], [0.045, 0.38], [0.12, TABLE - 0.04]], 0, 0, 0.2, 16); b.use('wood', '#a0724a'); b.lathe([[0, TABLE - 0.045], [0.4, TABLE - 0.045], [0.44, TABLE - 0.02], [0.43, TABLE], [0, TABLE]], 0, 0, 0.2, 36)
  for (const x of [-0.86, 0.86]) { b.use('wood', '#7a5236'); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.4; b.beam([x + Math.cos(a) * 0.2, 0, 0.12 + Math.sin(a) * 0.2], [x + Math.cos(a) * 0.12, 0.28, 0.12 + Math.sin(a) * 0.12], 0.045, 0.045) } b.use('wood', '#9a6d46'); b.lathe([[0, 0.27], [0.21, 0.27], [0.23, 0.3], [0, 0.31]], x, 0, 0.12, 20); b.use('cloth', x < 0 ? '#c9745a' : '#5d8fa3'); b.lathe([[0.2, 0.31], [0.22, 0.335], [0.17, 0.36], [0, 0.362]], x, 0, 0.12, 20) }
  b.use('metal', '#3a332c'); b.tube([[0, 2.5, 0.35], [0, 1.92, 0.35]], 0.008, 5, false); slipper(b, -1.3, 0.72, 1.25); if (n > 1) slipper(b, -1.2, 0.95, 1.5)
  b.use('cloth', '#b9694f'); b.box(0.42, 0.07, 0.3, 1.62, 0.04, 0.98, 0.6, 0, 0, 0.03); b.use('cloth', '#e7cf9c'); b.box(0.38, 0.06, 0.28, 1.62, 0.1, 0.98, 0.7, 0, 0, 0.025); b.use('cloth', '#5f7f72'); b.ball(0.1, 1.64, 0.2, 0.96)
  const still = b.mesh(uber); g.add(still)
  // the things that move
  const part = (f: (b: Batch) => void) => { const q = new Batch(905); f(q); const o = new THREE.Group(); o.add(q.mesh(uber)); g.add(o); return o }
  const hang = part(q => { q.use('glow', '#ffcf86', { em: 1.5, v: 0 }); q.ball(0.13, 0, 0, 0, 1.15, 3); q.use('metal', '#d0a14a'); q.lathe([[0.06, 0.13], [0.07, 0.15], [0, 0.18]], 0, 0, 0, 14); q.lathe([[0, -0.17], [0.05, -0.155], [0.05, -0.14]], 0, 0, 0, 14) }); hang.position.set(...LAMP0)
  const lampG = part(q => { q.use('glow', '#ffc673', { em: 2.6, v: 0 }); q.ball(0.075, 0, 0, 0, 1.2, 3); q.use('metal', '#c9963f'); q.lathe([[0.1, -0.12], [0.1, -0.1], [0, -0.1]], 0, 0, 0, 16); q.lathe([[0.08, 0.1], [0.03, 0.15], [0, 0.16]], 0, 0, 0, 16); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; q.tube([[Math.cos(a) * 0.085, -0.1, Math.sin(a) * 0.085], [Math.cos(a) * 0.085, 0.1, Math.sin(a) * 0.085]], 0.007, 5) } q.tube(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [Math.cos(a) * 0.07, 0.13 + Math.sin(a) * 0.07, 0] as P3 }), 0.006, 5) }); lampG.visible = false
  const potAt = new THREE.Vector3(0.02, TABLE, 0.0), pot = part(q => { q.use('plain', '#5b8a8c', { rough: 0.28, v: 0.04 }); q.lathe([[0, 0], [0.07, 0], [0.11, 0.05], [0.115, 0.09], [0.08, 0.14], [0.05, 0.15]], 0, 0, 0, 22); q.lathe([[0.055, 0.148], [0.03, 0.168], [0, 0.172]], 0, 0, 0, 18); q.ball(0.016, 0, 0.183, 0); q.tube([[0.1, 0.06, 0], [0.155, 0.09, 0], [0.18, 0.15, 0]], t => 0.024 - t * 0.012, 10); q.tube(Array.from({ length: 9 }, (_, i) => { const a = 1.7 + i / 8 * 2.9; return [-0.1 + Math.cos(a) * 0.055, 0.09 + Math.sin(a) * 0.055, 0] as P3 }), 0.012, 7) }); pot.position.copy(potAt)
  const cups = [new THREE.Vector3(-0.24, TABLE, 0.27), new THREE.Vector3(0.24, TABLE, 0.27)], size = [[0.055, 0.075], n > 0 ? [0.07, 0.095] : [0.034, 0.07]], home = cups.map(c => c.clone())
  const mugs = cups.map((c, i) => { const o = part(q => { cup(q, size[i][0], size[i][1], i ? n > 0 ? '#c4554a' : '#e8dcc0' : '#d9a94e', !i || n > 0) }); o.position.copy(c); return o })
  { const q = new Batch(906); for (const c of cups) { q.use('plain', '#efe6d2', { rough: 0.35 }); q.lathe([[0, 0.002], [0.07, 0.004], [0.1, 0.016], [0.095, 0.02], [0.06, 0.008], [0, 0.008]], c.x, c.y, c.z, 24) } g.add(q.mesh(uber)) }
  const teaM = new THREE.MeshStandardMaterial({ color: '#a9581c', roughness: 0.12, emissive: '#5e2a08', emissiveIntensity: 0.55 }), spill = cups.map(c => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.088, 24).rotateX(-Math.PI / 2), teaM); m.position.set(c.x, c.y + 0.0145, c.z); m.visible = false; g.add(m); return m }), teas = mugs.map((m, i) => { const t = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), teaM); t.visible = false; m.add(t); void i; return t }), stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.016, 1, 10).translate(0, -0.5, 0), teaM); stream.visible = false; g.add(stream)
  // steam over whatever has tea in it, and drops where it lands
  const sc = document.createElement('canvas'); sc.width = sc.height = 64; { const q = sc.getContext('2d')!, f = q.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,246,230,1)'); f.addColorStop(0.5, 'rgba(255,246,230,.35)'); f.addColorStop(1, 'rgba(255,246,230,0)'); q.fillStyle = f; q.fillRect(0, 0, 64, 64) } const steamT = new THREE.CanvasTexture(sc); steamT.colorSpace = THREE.SRGBColorSpace
  const steam = cups.flatMap((_, i) => Array.from({ length: 5 }, (_, k) => { const m = new THREE.SpriteMaterial({ map: steamT, transparent: true, depthWrite: false, opacity: 0, fog: false }), o = new THREE.Sprite(m); o.visible = false; g.add(o); return { o, m, i, k } })), drops = Array.from({ length: 7 }, (_, k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 6), teaM); m.visible = false; g.add(m); return { m, k } }); let run = -1, clock = 0; const got = [0, 0]
  // the calendar's page is drawn; its leaves fall
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 320; const X = cv.getContext('2d')!, tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const paper = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.475), paper); sheet.position.z = 0.012; pad.add(sheet); g.add(pad)
  let shown = -1; const page = (k: number) => { if (k === shown) return; shown = k; X.fillStyle = '#d3c5a2'; X.fillRect(0, 0, 256, 320); X.fillStyle = '#a8483f'; X.fillRect(0, 0, 256, 74); X.fillStyle = '#f3ead6'; X.textAlign = 'center'; X.font = '700 46px "Alegreya Sans", sans-serif'; X.fillText('Tuesday', 128, 53); X.fillStyle = '#3b2d25'; X.font = '800 118px "Alegreya Sans", sans-serif'; X.fillText(k ? String(k) : '1', 128, 216); X.font = '500 30px "Alegreya Sans", sans-serif'; X.fillText(k >= 365 ? 'one year' : 'and the next', 128, 284); tex.needsUpdate = true }; page(0)
  const leafM = new THREE.MeshStandardMaterial({ color: '#c4b793', roughness: 0.9, side: THREE.DoubleSide }), leafG = new THREE.PlaneGeometry(0.3, 0.37), fall = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(leafG, leafM); m.visible = false; g.add(m); return { m, t: -1, a: 0, x: 0, z: 0, y0: 0 } }); let next = 0, due = 0, heap = 0
  // with her lamp turned down the room is dark but for yours: a dark sheet before the lens, with a soft hole where the light is
  const dk = document.createElement('canvas'); dk.width = dk.height = 256; { const q = dk.getContext('2d')!, f = q.createRadialGradient(128, 128, 0, 128, 128, 128); f.addColorStop(0, 'rgba(14,9,22,0)'); f.addColorStop(0.12, 'rgba(14,9,22,.12)'); f.addColorStop(0.32, 'rgba(14,9,22,.62)'); f.addColorStop(0.6, 'rgba(14,9,22,.95)'); f.addColorStop(1, 'rgba(14,9,22,1)'); q.fillStyle = f; q.fillRect(0, 0, 256, 256) }
  const dkT = new THREE.CanvasTexture(dk), darkM = new THREE.MeshBasicMaterial({ map: dkT, transparent: true, depthTest: false, depthWrite: false, opacity: 0, fog: false }), dark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), darkM); dark.renderOrder = 90; dark.visible = false; g.add(dark)
  let dim = 0, dimK = 0, dawn = 0, held = 0, nodK = 0
  const room: Room = {
    group, yaw: 0, pot, potAt, lamp: lampG, cups, nod: 0, tap: 0,
    world(x, y, z, o) { return o.set(x, y, z).applyMatrix4(group.matrixWorld) },
    fill(i, v) { const t = teas[i], [r, h] = size[i], k = Math.min(1, v); t.visible = v > 0.03; t.position.y = 0.02 + k * (h - 0.03); t.scale.setScalar(r * (0.58 + 0.31 * k)); got[i] = k; const s = Math.min(1, Math.max(0, (v - 1.02) / 0.16)); spill[i].visible = s > 0; spill[i].scale.setScalar(0.62 + 0.38 * s) },
    stream(i) { run = i; stream.visible = i >= 0; if (i < 0) return; const c = cups[i]; stream.position.set(0.19, 0.13, 0).applyEuler(pot.rotation).add(pot.position); stream.position.x += (c.x - stream.position.x) * 0.6; stream.scale.y = stream.position.y - c.y - teas[i].position.y + 0.004 },
    lift(k) { held = k }, page,
    leaves(dt, speed) { due += speed * dt * 0.14; while (due > 1) { due--; const f = fall[next++ % fall.length]; f.t = 0; f.a = Math.random() * 6; f.x = -0.12 + (Math.random() - 0.5) * 0.9; f.z = -1.2 + Math.random() * 0.8; heap++; f.y0 = 0.03 + (heap % 26) * 0.004 }
      for (const f of fall) if (f.t >= 0) { f.t = Math.min(1, f.t + dt * 0.55); const t = f.t, s = 1 - t; f.m.visible = true; f.m.position.set(-0.12 + (f.x + 0.12) * t + Math.sin(t * 9 + f.a) * 0.16 * s, 1.3 * s * (1 + s * 0.12) + f.y0, -1.94 + (f.z + 1.94) * Math.sqrt(t)); f.m.rotation.set(-Math.PI / 2 * t + Math.sin(t * 11) * 0.5 * s, f.a * t, 0, 'YXZ') } },
    dim(k) { dim = k }, dawn(k) { dawn = k },
    tick(dt, r) {
      clock += dt; for (const s of steam) { const v = got[s.i], t = (clock * 0.34 + s.k / 5 + s.i * 0.37) % 1, c = mugs[s.i].position; s.o.visible = v > 0.15 && dimK < 0.5; if (!s.o.visible) continue; s.o.position.set(c.x + Math.sin(t * 5 + s.k * 2.1) * 0.03 * t, c.y + size[s.i][1] + t * 0.34, c.z); s.o.scale.setScalar(0.05 + 0.13 * t); s.m.opacity = 0.34 * v * Math.sin(Math.PI * Math.pow(t, 0.7)) }
      for (const d of drops) { d.m.visible = run >= 0; if (run < 0) continue; const t = (clock * 2.6 + d.k / 7) % 1, a = d.k * 2.4, c = cups[run], q = size[run][0] * 0.75 * t; d.m.position.set(c.x + Math.cos(a) * q, c.y + teas[run].position.y + 0.055 * 4 * t * (1 - t), c.z + Math.sin(a) * q) }
      dimK += (dim - dimK) * (1 - Math.exp(-dt * 2)); room.low = dimK * (1 - dawn * 0.4); dark.visible = dimK > 0.02; darkM.opacity = dimK * (0.95 - 0.6 * dawn); dark.position.copy(room.lens).lerp(lampG.position, 0.35); dark.scale.setScalar(4.6 + dawn * 6); hang.visible = dimK < 0.6
      const e = 1 - Math.exp(-dt * 5); nodK += (room.nod - nodK) * e; r.root.rotation.x = nodK * 0.42; r.root.rotation.z = Math.sin(nodK * 2) * 0.05
      mugs.forEach((m, i) => { const h = home[i], s = i ? 1 : -1; m.position.set(h.x + s * (i ? 0.2 : 0.29) * held, h.y + (i ? 0.31 : 0.15) * held + (i ? room.tap * 0.012 : 0), h.z + (i ? 0.06 : 0) * held); m.rotation.z = s * -0.5 * Math.max(0, held - 0.5) * 2 })
      const hold = (i: number) => held > 0.02 ? [-1, 1].map((q, k) => room.world(mugs[i].position.x, mugs[i].position.y + 0.04, mugs[i].position.z + (i ? q : -q) * size[i][0], HANDS[i * 2 + k])) as [THREE.Vector3, THREE.Vector3] : null; (r as unknown as { hold: unknown }).hold = held > 0.02 ? { hands: hold(0) } : null; room.hands = hold(1)
    },
    low: 0, lens: new THREE.Vector3(0.1, 1.42, 3.35),
    drop() { g.removeFromParent(); g.traverse(o => { (o as THREE.Mesh).geometry?.dispose() }); tex.dispose(); dkT.dispose(); darkM.dispose(); paper.dispose(); teaM.dispose(); steamT.dispose(); for (const s of steam) s.m.dispose(); leafM.dispose() },
  }
  return room
}
const HANDS = Array.from({ length: 4 }, () => new THREE.Vector3())
export interface Room { /** how far the hanging lamp is turned down */ low: number; lens: THREE.Vector3; /** where the guest holds the cup */ hands?: [THREE.Vector3, THREE.Vector3] | null }
