/**
 * Kite Down: five bells on tall poles, downwind of a peg with a kite on it. Lay the string against a bell and it rings. The big one only clanks: somebody has hung a key in it
 * for a clapper, and it is the key of the red door by the road (reddoor.ts). The kite itself is src/play/kite.ts; it flies from any peg in `flown.pegs`.
 */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { Batch, type P3 } from '../../explore/kit.ts'
import { uber, uberDouble } from '../../explore/material.ts'
import { flown } from '../../explore/places/farm.ts'
import { tone } from '../../explore/sound.ts'
import { clearGround } from '../flora/api.ts'
import { wideHeight, wideReady } from './ground.ts'

declare module '../../core/events.ts' { interface GameEvents { /** world: a bell on Kite Down has been rung, 0 the biggest .. 4; `all` when it was the fifth of one flight */ 'down-bell': { bell: number; all: boolean } } }
export const PEG = { x: 206, z: 445.5 }
/** Which of the farm's pegs come before this one. */
const MINE = 5, KNOCKS = 3
/** to the right of the wind (radians), how far off, how high, how big, its note */
const BELLS = [[0, 20, 9.2, 0.82, 196], [0.27, 18.5, 7.3, 0.64, 262], [-0.27, 18.5, 7.9, 0.56, 330], [0.56, 19.5, 6.2, 0.49, 392], [-0.56, 19.5, 6.8, 0.43, 440]] as const
/** where the key is: 0 in the bell, 1 in the grass, 2 in your bag, 3 in the door */
export const DOWN = { key: 0, knocks: 0, rung: 0, full: 0 }
interface Bell { g: THREE.Group; at: THREE.Vector3; foot: THREE.Vector3; swing: number; touching: boolean }
const bells: Bell[] = [], V = new THREE.Vector3(), D = new THREE.Vector3(), key = { mesh: null as THREE.Mesh | null, fall: 0 }
let kiteMesh: THREE.Mesh | null = null, line: THREE.Line | null = null, all: THREE.Group | null = null, flight = new Set<number>(), kite: typeof import('../../play/kite.ts') | null = null, told = false

/** A key a hand long: ring, stem, two teeth. */
export function keyShape(q: Batch) { q.use('metal', '#b8442f', { rough: 0.45 }); q.tube(Array.from({ length: 17 }, (_, i) => [Math.cos(i / 8 * Math.PI) * 0.075, 0.1 + Math.sin(i / 8 * Math.PI) * 0.075, 0] as P3), 0.017, 7, false); q.cyl(0.018, 0.018, 0.3, 0, -0.27, 0, 9); q.box(0.075, 0.032, 0.02, 0.045, -0.25, 0); q.box(0.055, 0.03, 0.02, 0.036, -0.195, 0) }
export function createKiteDown(ctx: Ctx) {
  if (!wideReady()) return
  const W = ctx.spaces.world, w = ctx.uniforms.uWind.value, wind = Math.atan2(w.x, w.y), y0 = wideHeight(PEG.x, PEG.z), b = new Batch(9400); all = new THREE.Group(); all.name = 'kite down'; W.scene.add(all)
  // the peg, a coil of string, and the board
  b.use('wood', '#8a6240', { v: 0.06 }); b.cyl(0.075, 0.055, 0.75, PEG.x, y0 - 0.2, PEG.z, 9); b.use('cloth', '#e8dcc0'); for (let i = 0; i < 4; i++) b.tube(Array.from({ length: 13 }, (_, k) => [PEG.x + Math.cos(k / 6 * Math.PI) * 0.085, y0 + 0.3 + i * 0.03, PEG.z + Math.sin(k / 6 * Math.PI) * 0.085] as P3), 0.016, 5, false)
  const bx = PEG.x - 1.9, bz = PEG.z - 2.4, by = wideHeight(bx, bz), face = Math.atan2(206 - bx, 440 - bz)
  b.push(bx, by, bz, face); b.use('wood', '#8d7a62', { moss: 0.12 }); b.box(0.1, 1.45, 0.09, 0, 0.5, 0, 0, 0, 0, 0.02, 0.01); b.use('wood', '#c9b48c', { v: 0.05 }); b.box(0.92, 0.52, 0.045, 0, 1.12, 0.07, 0, -0.08, 0.02, 0.015); b.use('metal', '#4b4a48'); b.lathe([[0, 0.09], [0.03, 0.09], [0.05, 0.05], [0.1, 0.03], [0.135, -0.06], [0.12, -0.065], [0, -0.03]], 0, 1.13, 0.13, 16); /* whoever comes from the west reads the other side */ b.push(0, 0, 0, Math.PI); b.use('wood', '#c9b48c', { v: 0.05 }); b.box(0.92, 0.52, 0.03, 0, 1.12, 0.055, 0, 0.08, -0.02, 0.012); b.use('metal', '#4b4a48'); b.lathe([[0, 0.09], [0.03, 0.09], [0.05, 0.05], [0.1, 0.03], [0.135, -0.06], [0.12, -0.065], [0, -0.03]], 0, 1.13, 0.1, 16); b.pop(); b.pop()
  W.colliders.add({ kind: 'circle', x: bx, z: bz, r: 0.14 })
  BELLS.forEach(([az, dist, h, r], i) => {
    const a = wind - az, x = PEG.x + Math.sin(a) * dist, z = PEG.z + Math.cos(a) * dist, y = wideHeight(x, z), top = y0 + h + r * 2.3, side = az > 0 ? -1 : 1, ux = Math.cos(a) * side, uz = -Math.sin(a) * side, arm = 0.75 + r
    // the pole stands beside its bell, so the string comes to the bell first
    const px = x + ux * arm, pz = z + uz * arm, py = wideHeight(px, pz)
    b.use('wood', '#8f7a5e', { v: 0.05, moss: 0.04 }); b.tube([[px, py - 0.6, pz], [px, py + (top - py) * 0.35, pz], [px, py + (top - py) * 0.7, pz], [px, top + 0.35, pz]], t => 0.13 - 0.055 * t, 10); b.beam([px + ux * 0.25, top, pz + uz * 0.25], [x - ux * 0.2, top + 0.04, z - uz * 0.2], 0.1, 0.12); b.beam([px, top - 0.75, pz], [px - ux * 0.68, top, pz - uz * 0.68], 0.07, 0.07)
    b.use('stone', '#cfc8b6', { moss: 0.12 }); for (let k = 0; k < 6; k++) { const q = k * 1.05 + i; b.blob(0.2, 0.13, 0.17, px + Math.cos(q) * 0.25, py + 0.04, pz + Math.sin(q) * 0.25, { d: 3, cuts: 5, ry: q }) }
    // guy ropes with pegs, and a rag on each pole that shows the wind
    b.use('cloth', '#cdbf9c'); for (const s of [2.2, 4.2]) { const gx = px + Math.cos(s + i) * 2, gz = pz + Math.sin(s + i) * 2, gy = wideHeight(gx, gz); b.tube([[px, py + (top - py) * 0.62, pz], [(px + gx) / 2, (py + (top - py) * 0.62 + gy) / 2 - 0.1, (pz + gz) / 2], [gx, gy + 0.08, gz]], 0.012, 4, false) }
    b.use('cloth', ['#c4473a', '#e0a83a', '#3f8f8a', '#7a5fb0', '#e8743f'][i], { v: 0 }); const fx = Math.sin(wind), fz = Math.cos(wind); b.quad([px, top + 0.02, pz], [px + fx * 0.95, top + 0.1, pz + fz * 0.95], [px + fx * 0.95, top + 0.16, pz + fz * 0.95], [px, top + 0.34, pz]); b.quad([px, top + 0.34, pz], [px + fx * 0.95, top + 0.16, pz + fz * 0.95], [px + fx * 0.95, top + 0.1, pz + fz * 0.95], [px, top + 0.02, pz])
    W.colliders.add({ kind: 'circle', x: px, z: pz, r: 0.2 })
    const q = new Batch(9410 + i); q.use('wood', '#6f5136'); q.cyl(0.03, 0.03, 0.2, 0, -0.16, 0, 6); q.use('metal', i ? '#c79a4a' : '#9c8250', { rough: 0.32, v: 0.03 })
    q.lathe([[0, -0.1], [r * 0.28, -0.1], [r * 0.5, -0.1 - r * 0.12], [r * 0.6, -0.1 - r * 0.45], [r * 0.68, -0.1 - r * 1.1], [r * 0.84, -0.1 - r * 1.5], [r, -0.1 - r * 1.75], [r * 0.93, -0.1 - r * 1.79], [r * 0.6, -0.1 - r * 1.1], [r * 0.5, -0.1 - r * 0.3], [0, -0.1 - r * 0.2]], 0, 0, 0, 28)
    if (i) { q.use('metal', '#4b4a48'); q.cyl(0.014, 0.014, r * 1.5, 0, -0.1 - r * 1.72, 0, 6); q.ball(r * 0.17, 0, -0.1 - r * 1.75, 0) }
    const g = new THREE.Group(); g.add(q.mesh(uber)); g.position.set(x, top - 0.04, z); g.rotation.y = a; all!.add(g); bells.push({ g, at: new THREE.Vector3(x, top - 0.1 - r, z), foot: new THREE.Vector3(x, y, z), swing: 0, touching: false })
  })
  all.add(b.mesh(uber)); { const q = new Batch(9420); keyShape(q); key.mesh = q.mesh(uber); key.mesh.scale.setScalar(2.2); all.add(key.mesh) }
  { // the kite of the place, up there by itself until somebody takes the string
    const q = new Batch(9421), [T, B, R, L, M]: P3[] = [[0, 1.2, 0], [0, -1.8, 0], [1.1, 0, -0.2], [-1.1, 0, -0.2], [0, 0, 0.08]]; q.use('cloth', '#f4ead6', { v: 0 }); q.tri(T, L, M); q.tri(M, R, B); q.use('cloth', '#c4473a', { v: 0 }); q.tri(T, M, R); q.tri(M, L, B); q.use('wood', '#8a6240'); q.beam(T, B, 0.03, 0.03); q.beam(L, R, 0.03, 0.03); q.use('cloth', '#c4473a', { v: 0 }); for (let k = 0; k < 16; k++) { const y = -1.8 - k * 0.22, x = Math.sin(k * 0.5) * 0.12 * k / 8, x2 = Math.sin((k + 1) * 0.5) * 0.12 * (k + 1) / 8; q.quad([x - 0.05, y, 0], [x + 0.05, y, 0], [x2 + 0.05, y - 0.22, 0], [x2 - 0.05, y - 0.22, 0]); if (k % 4 === 3) { q.tri([x, y, 0], [x - 0.28, y + 0.12, 0], [x - 0.28, y - 0.12, 0]); q.tri([x, y, 0], [x + 0.28, y - 0.12, 0], [x + 0.28, y + 0.12, 0]) } }
    kiteMesh = q.mesh(uberDouble, true, false); line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(39), 3)), new THREE.LineBasicMaterial({ color: '#efe2c0', transparent: true, opacity: 0.75 })); line.frustumCulled = false; all.add(kiteMesh, line) }
  flown.pegs[MINE] = { at: new THREE.Vector3(PEG.x, y0 + 0.45, PEG.z), cols: ['#c4473a', '#f4ead6'] }; clearGround(PEG.x, PEG.z, 1.1); clearGround(bells[0].foot.x, bells[0].foot.z, 1.8)
  ctx.items.register([{ id: 'red-key', name: 'The red key', category: 'keepsake', desc: 'It has been a clapper for seven years. There is a dent in it, and a very small note, B flat.', value: 0, rarity: 2, color: '#b8442f', build: () => { const q = new Batch(9422), g = new THREE.Group(); keyShape(q); const m = q.mesh(uber); m.position.y = 0.3; g.add(m); return g } }])
  ctx.interactables.add({ space: 'world', position: new THREE.Vector3(bx, by + 1, bz), radius: 1.7, prompt: () => 'Read the board', interact: () => ctx.ui.toast(DOWN.key ? 'Let out line until the kite is past the bells. Then lean the string on one.' : 'Let out line until the kite is past the bells. Then lean the string on one. Under it, in pencil: "The big one is out of order. Do not ask me what is in it."', { title: 'Kite Down', kind: 'info' }) })
  ctx.interactables.add({ space: 'world', position: bells[0].foot.clone(), radius: 2, priority: 2, prompt: () => DOWN.key === 1 && !key.fall ? 'Pick up the key' : null, interact: () => { DOWN.key = 2; ctx.inventory.add('red-key', 1, bells[0].foot.clone().setY(bells[0].foot.y + 0.4)); ctx.audio.play('pick'); ctx.ui.toast('A key, painted red. There is one red door on this road, and it was locked.', { kind: 'good', icon: 'red-key' }); ctx.save.write() } })
  ctx.save.slice<typeof DOWN>('kite-bells', { save: () => DOWN, load: d => { Object.assign(DOWN, { key: 0, knocks: 0, rung: 0, full: 0 }, d); key.fall = 0 } })
  dev({ group: 'Activities', label: 'Kite Down, the five bells', find: 'saltings kite bells key red door wind', state: () => ['key in the bell', 'key in the grass', 'key in the bag', 'door open'][DOWN.key], actions: { Go: c => c.player.teleport(PEG.x - 1.5, PEG.z - 1.2, wind), 'Drop the key': () => { DOWN.key = 1 }, Reset: () => { Object.assign(DOWN, { key: 0, knocks: 0, rung: 0, full: 0 }) } } })
}
export function ringBell(ctx: Ctx, i: number) {
  const B = bells[i], [, , , , note] = BELLS[i]; B.swing = 1; DOWN.rung++; flight.add(i); const full = flight.size === BELLS.length
  if (!i && !DOWN.key) { // the key against the bronze
    DOWN.knocks++; tone(ctx, 233, 0.25, 0.3, 'stone'); setTimeout(() => tone(ctx, 247, 0.2, 0.2, 'stone'), 130)
    if (DOWN.knocks >= KNOCKS) { DOWN.key = 1; key.fall = 0.001; setTimeout(() => tone(ctx, note, 5, 0.5), 700); ctx.ui.toast('Something red comes loose and drops into the grass. And then, for the first time in seven years, the big bell.', { kind: 'good' }); ctx.save.write() }
    else ctx.ui.toast(DOWN.knocks === 1 ? 'Clank. Four of them are bells. This one has something in it.' : 'Clank. Whatever it is, it has moved.', { kind: 'info' })
  } else tone(ctx, note, i ? 3.2 : 5, i ? 0.4 : 0.5)
  if (full) { flight = new Set(); DOWN.full++; setTimeout(() => ctx.ui.toast(DOWN.full === 1 ? 'All five on one string. Down at the fold, every sheep has lifted its head.' : 'All five again. The sheep have stopped looking up.', { kind: 'good' }), 1200) }
  ctx.events.emit('down-bell', { bell: i, all: full })
}
export const kiteDownTest = { bells, BELLS }
export function updateKiteDown(ctx: Ctx, dt: number) {
  if (!all || !kiteMesh || !line || !key.mesh) return; const P = ctx.player.position, far = Math.hypot(P.x - PEG.x, P.z - PEG.z); all.visible = far < 420; if (!all.visible) return
  if (!kite && far < 60) { kite = {} as never; void import('../../play/kite.ts').then(m => { kite = m }) }
  const S = kite?.kiteTest?.S, T = ctx.time, w = ctx.uniforms.uWind.value, l = w.length() || 1, flying = !!S?.on && far < 14
  kiteMesh.visible = flown.i !== MINE; line.visible = kiteMesh.visible && far < 90
  if (kiteMesh.visible) { const t = T * 0.55, R = 26, side = Math.sin(t) * 5, y = wideHeight(PEG.x, PEG.z) + 0.4; kiteMesh.position.set(PEG.x + w.x / l * R * 0.75 - w.y / l * side, y + R * 0.72 + Math.sin(t * 1.7) * 1.3, PEG.z + w.y / l * R * 0.75 + w.x / l * side); V.set(PEG.x, y - 6, PEG.z); kiteMesh.lookAt(V); kiteMesh.rotateZ(Math.cos(t) * 0.45)
    if (line.visible) { const A = line.geometry.attributes.position as THREE.BufferAttribute, k = kiteMesh.position; for (let q = 0; q < 13; q++) { const s = q / 12; A.setXYZ(q, PEG.x + (k.x - PEG.x) * s, y + (k.y - y) * s - Math.sin(s * Math.PI) * 1.4, PEG.z + (k.z - PEG.z) * s) } A.needsUpdate = true } }
  if (!flying) { if (flight.size) flight.clear(); told = false } else if (!told && S!.t > 5) { told = true; if (DOWN.rung < 3) ctx.ui.toast('More line, until the kite is past the bells. Then lay the string against one.', { kind: 'info' }) }
  bells.forEach((B, i) => {
    B.swing *= Math.exp(-dt * 0.55); const idle = 0.035 * Math.sin(T * (1.1 + i * 0.17) + i * 2); B.g.rotation.x = idle + 0.42 * B.swing * Math.sin(T * (3.4 + i * 0.35))
    if (!flying || !S || S.down || !kite) { B.touching = false; return }
    // the string is a straight line from the paws to the kite; how near does it pass?
    const hx = P.x, hy = P.y + 0.65, hz = P.z; D.set(kite.kiteTest.at.x - hx, kite.kiteTest.at.y - hy, kite.kiteTest.at.z - hz); const L = D.length() || 1; D.divideScalar(L); V.set(B.at.x - hx, B.at.y - hy, B.at.z - hz); const along = V.dot(D), off = V.addScaledVector(D, -along).length(), hit = along < L + 1 && off < 0.6 + BELLS[i][3]
    if (hit && !B.touching) { B.touching = true; ringBell(ctx, i) } else if (!hit && off > 1.4 + BELLS[i][3]) B.touching = false
  })
  const K = key.mesh, B = bells[0], r = BELLS[0][3]; K.visible = DOWN.key < 2; if (!K.visible) return; const low = B.foot.y + 0.1
  if (!DOWN.key) { K.position.set(0, -0.1 - r * 1.5, 0).applyEuler(B.g.rotation).add(B.g.position); K.rotation.set(-B.g.rotation.x * 1.6, B.g.rotation.y, 0) }
  else if (key.fall) { key.fall += dt; K.position.set(B.at.x, Math.max(low, B.at.y - 4.9 * key.fall ** 2), B.at.z); K.rotation.set(key.fall * 7, 1, 0); if (K.position.y <= low) { key.fall = 0; ctx.audio.play('ting', { at: K.position }) } }
  else { K.position.set(B.foot.x, low, B.foot.z); K.rotation.set(1.45, 0.8, 0) }
}
