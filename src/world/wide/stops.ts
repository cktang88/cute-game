/** Two small things to do beside the lighthouse road: a gap in a flint wall that somebody meant to mend, and a walkers' cairn where the roads part, with a tin in it. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { Batch, type P3 } from '../../explore/kit.ts'
import { uber } from '../../explore/material.ts'
import { clearGround, wideMask } from '../flora/api.ts'
import { WIDE_HALF, WIDE_SIZE } from '../lands.ts'
import { wideHeight, wideReady } from './ground.ts'

const GAP = { x: 136.4, z: 508.7, yaw: 2.21 }, CAIRN = { x: 221, z: 546 }, MOST = 14, NEED = 9, BIG = 2
const SAVE = { set: 0, stones: 0, day: -1, read: 0 }
const FLINT = ['#5b5f66', '#74767a', '#8d8c88', '#4b4e55', '#c9c4b4', '#a59f90'], CHALKY = ['#d9d3c2', '#bdb8ab', '#9a978f', '#cdc6b3', '#aaa79e']
interface Fly { m: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; turn: number; yaw: number; t: number; done(): void }
const laid: { m: THREE.Mesh; at: THREE.Vector3; yaw: number }[] = [], heap: THREE.Mesh[] = [], pile: { m: THREE.Mesh; at: THREE.Vector3; yaw: number }[] = []
let fly: Fly | null = null, toad: THREE.Group | null = null, asked = 0, finished: THREE.Object3D | null = null, waiting: THREE.Object3D | null = null

/** What the tin's book says, one entry for every stone. The last one stays. */
const BOOK = [
  'First page: "Please add a stone and one true sentence." Second page: "It is a stone."',
  '"Walked up from the marsh to clear my head. It is clear. There was less in it than I thought."',
  '"To whoever took the biggest stone from the bottom: we noticed. Everything noticed."',
  '"I come here to be alone. So does Harold. We have agreed on Tuesdays and Thursdays."',
  '"My wife says I never finish anyth"',
  '"The view is excellent. I have written to nobody about it, so as to keep it that way."',
  '"Seven years since the lamp went out. I still look up at dusk. One gets into the way of it."',
  '"This is not Harold. Harold does not own a pen. Please disregard Harold."',
  '"I asked her here. She said she would think about it. She is adding a stone while she thinks. It is a large stone."',
  '"She said yes. The large stone is the one with the flat top. Kindly do not sit on it."',
  'The last page: "The book is full. The hill is not. Carry on."',
]
const TOAD = [
  'It thinks the third stone from the left is a compromise.', 'It thinks the last man had better shoulders and worse judgement.', 'It thinks a wall should be damp behind and quiet in front. On both counts it is satisfied, and would not put it more strongly than that.',
  'It thinks you ought to have a look at your own chimney.', 'It thinks nothing. It is a fly it is looking at.',
]
const stone = (seed: number, w: number, h: number, d: number, cols: string[]) => { const b = new Batch(seed); b.use('stone', cols[seed % cols.length], { v: 0.08, moss: seed % 4 ? 0.02 : 0.12 }); b.blob(w / 2, h / 2, d / 2, 0, 0, 0, { d: 3, cuts: 6, amp: 0.09 }); return b.mesh(uber) }
/** Squared with a hammer: flat enough above and below to carry the next one. */
const block = (seed: number, w: number) => { const b = new Batch(seed); b.use('stone', (seed % 2 ? FLINT : CHALKY)[seed % 5], { v: 0.08 }); b.box(w, 0.33, 0.44, 0, 0, 0, 0, 0, 0, 0.07, 0.05); return b.mesh(uber) }
const hop = (f: Omit<Fly, 't'>) => { fly = { ...f, t: 0 }; f.m.visible = true; f.m.position.copy(f.from) }

function wall(ctx: Ctx) {
  const W = ctx.spaces.world, { x, z, yaw } = GAP, C = Math.cos(yaw), S = Math.sin(yaw), at = (u: number, v: number): [number, number] => [x + u * C + v * S, z - u * S + v * C], P = (u: number, h: number, v = 0) => { const p = at(u, v); return new THREE.Vector3(p[0], wideHeight(...at(u, 0)) + h, p[1]) }
  const b = new Batch(9640), G = 0.78
  // two stumps of old wall, stepped down towards the gap between them
  for (const s of [-1, 1]) for (let c = 0; c < 5; c++) for (const side of [-1, 1]) { const from = G + c * 0.2; let u = from + b.r() * 0.08; const end = 2.5 - c * 0.16
    while (u < end) { const w = 0.24 + b.r() * 0.18, p = P(s * (u + w / 2), 0.06 + c * 0.185, side * (0.17 - c * 0.012)); b.use('stone', FLINT[Math.floor(b.r() * FLINT.length)], { v: 0.1, moss: c > 3 ? 0.2 : 0.05 }); b.blob(w / 2 + 0.015, 0.115, 0.19, p.x, p.y, p.z, { d: 2, cuts: 5, amp: 0.08, ry: yaw + b.r() * 0.3 }); u += w } }
  for (const s of [-1, 1]) for (let u = G + 0.95; u < 2.35; u += 0.19) { const p = P(s * u, 1.03, 0); b.use('stone', CHALKY[Math.floor(b.r() * 5)], { v: 0.08, moss: 0.18 }); b.push(p.x, p.y, p.z, yaw + (b.r() - 0.5) * 0.3); b.box(0.15, 0.24, 0.42, 0, 0, 0, 0, (b.r() - 0.5) * 0.1, (b.r() - 0.5) * 0.24, 0.035, 0.03); b.pop() }
  for (const s of [-1, 1]) W.colliders.add({ kind: 'box', x: at(s * 1.65, 0)[0], z: at(s * 1.65, 0)[1], hx: 0.9, hz: 0.3, yaw, y0: P(s * 1.65, 0).y - 1, y1: P(s * 1.65, 0).y + 1 })
  // nine places in three courses, and the nine stones waiting on the grass in front
  for (let i = 0; i < NEED; i++) { const c = Math.floor(i / 3), n = i % 3, wide = (G * 2 + c * 0.4) / 3, m = block(9650 + i, wide + 0.02), to = P((n - 1) * wide, 0.14 + c * 0.31, 0); W.scene.add(m); laid.push({ m, at: to, yaw })
    const h = block(9650 + i, wide + 0.02), q = i < 5 ? P(1.7 + (i % 3) * 0.5, 0, 1.0 + Math.floor(i / 3) * 0.48) : P(1.9 + (i - 5) % 2 * 0.5, 0, 1.2 + Math.floor((i - 5) / 2) * 0.35); h.position.set(q.x, wideHeight(q.x, q.z) + (i < 5 ? 0.13 : 0.43), q.z); h.rotation.y = i * 1.3; W.scene.add(h); heap.push(h) }
  // his things: a hammer, a jacket on a post, a mug, and the card
  { const p = P(-1.6, 0, 0.95), y = wideHeight(p.x, p.z); b.push(p.x, y, p.z, yaw + 0.5); b.use('wood', '#a9825a'); b.beam([-0.28, 0.06, 0], [0.28, 0.09, 0.05], 0.04, 0.035); b.use('metal', '#5a5c60'); b.box(0.09, 0.09, 0.24, 0.3, 0.09, 0.05, 0.1, 0, 0, 0.015); b.use('plain', '#e8e0c8'); b.lathe([[0, 0], [0.05, 0], [0.055, 0.1], [0.046, 0.1], [0.042, 0.02], [0, 0.02]], -0.55, 0.02, 0.2, 16); b.pop() }
  { const p = P(2.75, 0, 0.55), y = wideHeight(p.x, p.z); b.push(p.x, y, p.z, yaw); b.use('wood', '#8f7a5e', { v: 0.06 }); b.beam([0, -0.4, 0], [0.03, 1.25, 0], 0.09, 0.09); b.use('cloth', '#3f6a78', { v: 0.03 }); b.push(0.02, 0, 0.02); b.scale(1, 1, 0.55); b.lathe([[0.05, 1.3], [0.12, 1.27], [0.23, 1.2], [0.235, 1.0], [0.21, 0.8], [0.225, 0.62], [0.215, 0.62], [0.19, 0.8]], 0, 0, 0, 20, 0.02); b.pop(); for (const q of [-1, 1]) b.tube([[q * 0.2, 1.2, 0.02], [q * 0.29, 1.02, 0.03], [q * 0.31, 0.78, 0.07]], t => 0.075 - t * 0.02, 9); b.use('cloth', '#2f525d'); b.tube([[-0.1, 1.27, 0.06], [0, 1.18, 0.13], [0.12, 1.27, 0.06]], 0.028, 7); b.use('metal', '#d9b765', { v: 0 }); for (const h of [1.1, 0.76]) b.ball(0.014, 0.05, h, 0.14, 1, 1); b.use('plain', '#f4ecd8', { v: 0 }); b.box(0.26, 0.19, 0.012, 0.02, 0.93, 0.165, 0, -0.12, 0.05, 0.004); b.use('plain', '#5b5348', { v: 0 }); for (const h of [0.96, 0.92, 0.88]) b.box(h < 0.9 ? 0.11 : 0.18, 0.012, 0.006, 0.02, h + 0.01, 0.176, 0, -0.12, 0.05, 0.001); b.pop()
    ctx.interactables.add({ space: 'world', position: new THREE.Vector3(p.x, y + 0.9, p.z), radius: 1.5, priority: 1, prompt: () => 'Read the card', interact: () => ctx.ui.toast(SAVE.set >= NEED ? 'Back in ten minutes. T. Somebody has added: He was not. It is done.' : 'Back in ten minutes. T. The card is seven years old. Moss has grown on the T.', { title: 'Pinned to a jacket', kind: 'info' }) }) }
  const m = b.mesh(uber); m.name = 'half a wall'; W.scene.add(m); for (const u of [-2.2, -1.1, 0, 1.1, 2.2]) clearGround(...at(u, 0), 0.7); clearGround(...at(2.2, 1.2), 0.8); clearGround(...at(-1.6, 0.95), 0.5); const h = P(1.9, 0.3, 1.1)
  finished = new THREE.Group(); { const c = new Batch(9641); for (let k = 0; k < 9; k++) { const p = P(-0.8 + k * 0.2, 1.06, 0); c.use('stone', CHALKY[k % 5], { v: 0.08 }); c.push(p.x, p.y, p.z, yaw + (c.r() - 0.5) * 0.3); c.box(0.16, 0.24, 0.42, 0, 0, 0, 0, 0, (c.r() - 0.5) * 0.24, 0.035, 0.03); c.pop() } finished.add(c.mesh(uber)) } W.scene.add(finished)
  toad = new THREE.Group(); { const c = new Batch(9642), skin = ['#7a6b3f', '#8a7a48']; c.use('fungus', skin[0], { v: 0.05 }); c.push(0, 0.062, -0.01, 0, -0.42); c.blob(0.082, 0.056, 0.105, 0, 0, 0, { amp: 0.02, d: 4 }); c.pop(); c.blob(0.064, 0.042, 0.052, 0, 0.1, 0.075, { amp: 0.01, d: 4 }); c.use('fungus', '#cfc08c', { v: 0.03 }); c.blob(0.054, 0.034, 0.045, 0, 0.066, 0.07, { amp: 0, d: 3 })
    for (const q of [-1, 1]) { c.use('fungus', skin[1], { v: 0.05 }); c.ball(0.021, q * 0.04, 0.134, 0.075); c.blob(0.03, 0.026, 0.062, q * 0.08, 0.028, -0.045, { amp: 0.02, d: 3, ry: q * 0.4 }); c.tube([[q * 0.055, 0.06, 0.05], [q * 0.082, 0.032, 0.068], [q * 0.07, 0.006, 0.105]], t => 0.017 - t * 0.006, 7); for (const k of [-1, 0, 1]) c.beam([q * 0.07, 0.006, 0.1], [q * 0.07 + k * 0.016, 0.004, 0.13], 0.007, 0.006); c.use('metal', '#d49a2e', { v: 0 }); c.ball(0.0145, q * 0.049, 0.137, 0.086); c.use('plain', '#15110d', { v: 0 }); c.box(0.014, 0.005, 0.006, q * 0.0535, 0.138, 0.0985, q * 0.4) }
    c.use('fungus', '#5e5130', { v: 0.04 }); for (let k = 0; k < 16; k++) { const a = c.r() * 6.28, r = c.r() * 0.055; c.ball(0.006 + c.r() * 0.005, Math.cos(a) * r, 0.108 - r * 0.3 + Math.sin(a) * -0.012, -0.02 + Math.sin(a) * r, 0.7, 1) } toad.add(c.mesh(uber)) } toad.position.copy(P(0.2, 1.19, 0.05)); toad.scale.setScalar(BIG); toad.rotation.y = yaw + 0.35; W.scene.add(toad)
  { const p = P(0.2, 1.1); ctx.interactables.add({ space: 'world', position: p, radius: 1.9, prompt: () => SAVE.set >= NEED && !fly ? 'Ask the toad' : null, interact: () => ctx.ui.toast(TOAD[asked++ % TOAD.length], { title: 'The toad', kind: 'info' }) }) }
  ctx.interactables.add({ space: 'world', position: h, radius: 2.3, prompt: () => SAVE.set >= NEED || fly ? null : SAVE.set ? 'Set another stone' : 'Set a stone in the gap', interact: () => {
    if (fly || SAVE.set >= NEED) return; const i = SAVE.set, from = heap[NEED - 1 - i], L = laid[i]; void ctx.player.act('place'); from.visible = false; ctx.audio.play('pick', { at: from.position })
    hop({ m: L.m, from: from.position.clone(), to: L.at, turn: from.rotation.y, yaw: L.yaw, done: () => { SAVE.set++; if (SAVE.set < NEED) { if (SAVE.set === 3) ctx.ui.toast('One row. It holds. You try not to look surprised.'); if (SAVE.set === 6) ctx.ui.toast('Two rows. A toad has come to inspect them. It has seen worse. It does not say where.'); show(); return }
      ctx.inventory.add('amber', 1, L.at.clone()); ctx.ui.toast('No gap. The toad walks the length of it once and sits down, which from a toad is praise. Behind the last stone lay something somebody was keeping for later.', { title: 'The wall is a wall', kind: 'good', icon: 'amber' }); show(); ctx.save.write() } }) } })
}
function cairn(ctx: Ctx) {
  const W = ctx.spaces.world, { x, z } = CAIRN, y = wideHeight(x, z), b = new Batch(9660); let h = -0.05
  // rings of stones that lean inwards, larger ones below
  for (let c = 0; c < 6; c++) { const r = 0.62 - c * 0.095, n = Math.max(4, 11 - c), th = 0.24 - c * 0.012; for (let i = 0; i < n; i++) { const a = (i + (c % 2) * 0.5 + b.r() * 0.2) / n * 6.283, w = 6.283 * r / n; b.use('stone', (b.r() < 0.3 ? FLINT : CHALKY)[Math.floor(b.r() * 5)], { v: 0.08, moss: c < 2 ? 0.16 : 0.05 }); b.blob(w * 0.62, th * 0.62, 0.2, x + Math.cos(a) * (r - 0.08), y + h + th / 2, z + Math.sin(a) * (r - 0.08), { d: 2, cuts: 5, amp: 0.07, ry: -a + Math.PI / 2 }) } h += th * 0.86 }
  b.use('stone', '#8d8c88'); b.blob(0.3, 0.55, 0.3, x, y + 0.5, z, { d: 2, cuts: 4, amp: 0.05 })
  // the tin sits in a hollow on the side of the road
  { const a = 0.35; b.push(x + Math.sin(a) * 0.5, y + 0.5, z + Math.cos(a) * 0.5, a); b.use('stone', '#4b4e55', { v: 0 }); b.box(0.34, 0.26, 0.16, 0, 0, -0.03, 0, 0, 0, 0.02); b.use('metal', '#b5382c', { v: 0 }); b.box(0.23, 0.14, 0.13, 0, -0.04, 0.05, 0, 0, 0, 0.018); b.use('metal', '#d9b765', { v: 0 }); b.box(0.235, 0.012, 0.135, 0, 0.0, 0.05, 0, 0, 0, 0.003); b.pop() }
  const m = b.mesh(uber); m.name = 'cairn'; W.scene.add(m); W.colliders.add({ kind: 'circle', x, z, r: 0.72, y0: y - 1, y1: y + 1.4, noClimb: true }); clearGround(x, z, 1.5); const top = y + h
  // the walker's own: round the shoulder first, then up, the last one flat
  for (let i = 0; i < MOST; i++) { const s = i < 7 ? 0 : i < 11 ? 1 : 2, k = i - [0, 7, 11][s], n = [7, 4, 3][s], a = (k + s * 0.5) / n * 6.283, r = s === 2 ? 0 : [0.3, 0.16][s], w = 0.27 - s * 0.03, m = stone(9670 + i, w, s === 2 ? 0.13 : 0.18, w * 0.8, CHALKY); m.castShadow = true; W.scene.add(m); pile.push({ m, at: new THREE.Vector3(x + Math.cos(a) * r, top + (s === 2 ? 0.28 + k * 0.11 : s * 0.14 - 0.04), z + Math.sin(a) * r), yaw: a }) }
  const loose = new Batch(9661); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.5, X = x + Math.cos(a) * (0.95 + loose.r() * 0.2), Z = z + Math.sin(a) * (0.95 + loose.r() * 0.2); loose.use('stone', CHALKY[i % 5], { v: 0.08, moss: 0.08 }); loose.blob(0.13, 0.08, 0.11, X, wideHeight(X, Z) + 0.03, Z, { d: 2, cuts: 5, amp: 0.08, ry: a }) } waiting = loose.mesh(uber); W.scene.add(waiting)
  ctx.interactables.add({ space: 'world', position: new THREE.Vector3(x, y + 0.7, z), radius: 2.4, prompt: () => fly ? null : SAVE.day !== ctx.clock.day ? 'Add a stone to the cairn' : 'Read the book in the tin', interact: () => {
    const say = (i: number) => ctx.ui.toast(BOOK[Math.min(i, BOOK.length - 1)], { title: 'The book in the tin', kind: 'info' })
    if (fly) return; if (SAVE.day === ctx.clock.day) { say(Math.max(0, SAVE.read - 1)); ctx.audio.play('rustle', { at: pile[0].at }); return }
    SAVE.day = ctx.clock.day; const i = Math.min(SAVE.stones, MOST - 1), L = pile[i]; void ctx.player.act('place'); const p = ctx.player.position
    hop({ m: L.m, from: new THREE.Vector3(p.x, p.y + 0.5, p.z), to: L.at, turn: L.yaw + 2, yaw: L.yaw, done: () => { SAVE.stones++; show(); say(SAVE.read++); ctx.save.write() } }) } })
}
/** Everything as the save has it. */
function show() {
  laid.forEach((l, i) => { l.m.visible = i < SAVE.set; l.m.position.copy(l.at); l.m.rotation.set(0, l.yaw, 0) }); heap.forEach((h, i) => { h.visible = i < NEED - SAVE.set }); pile.forEach((l, i) => { l.m.visible = i < SAVE.stones; l.m.position.copy(l.at); l.m.rotation.set(0, l.yaw, 0) })
  if (finished) finished.visible = SAVE.set >= NEED; if (toad) toad.visible = SAVE.set >= 6
}
export function createStops(ctx: Ctx) {
  if (!wideReady()) return; wall(ctx); cairn(ctx); show()
  // the end of the edge road: nothing taller than one's knees between the bench and the white bay
  // 199 in the map of cleared ground: just under what the bushes ask for (200), far above what the grass asks for, so the turf stays
  for (const [x, z, r] of [[227, 569, 5.5], [231, 564, 4.5], [230, 575, 4.5], [232, 570, 4], [227, 581, 3.5], [222, 573, 2.5]]) for (let j = Math.floor(z - r); j <= z + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (Math.hypot(i + 0.5 - x, j + 0.5 - z) < r) wideMask[(j + WIDE_HALF) * WIDE_SIZE + i + WIDE_HALF] = 199
  ctx.save.slice<typeof SAVE>('wide-stops', { save: () => SAVE, load: d => { fly = null; Object.assign(SAVE, { set: 0, stones: 0, day: -1, read: 0 }, d); show() } })
  dev({ group: 'Activities', label: 'The gap in the wall, the cairn', find: 'saltings downs stones waller toad tin book', state: () => `${SAVE.set} of ${NEED} set, ${SAVE.stones} on the cairn`, actions: { 'To the wall': (c: Ctx) => c.player.teleport(GAP.x + 3.2, GAP.z - 2.4, GAP.yaw + Math.PI), 'To the cairn': (c: Ctx) => c.player.teleport(CAIRN.x + 2.4, CAIRN.z - 1.6, -0.98), 'A new day at the cairn': () => { SAVE.day = -1 } } })
}
/** The stone on its way, and the toad's breath. */
export function updateStops(ctx: Ctx, dt: number) {
  if (toad?.visible) { const t = ctx.uniforms.uTime.value, breath = Math.sin(t * 2.3); toad.scale.set(BIG + breath * 0.03, BIG + breath * 0.06, BIG) }
  if (!fly) return; const f = fly, k = Math.min(1, (f.t += dt) / 0.75), e = k * k * (3 - 2 * k); f.m.position.lerpVectors(f.from, f.to, e); f.m.position.y += Math.sin(k * Math.PI) * 0.55; f.m.rotation.set(0, f.turn + (f.yaw - f.turn) * e, 0)
  if (k >= 1) { fly = null; ctx.audio.play('place', { at: f.to, pitch: 0.75 }); f.done() }
}
export const stopsTest = { SAVE, GAP, CAIRN, get busy() { return !!fly } }
