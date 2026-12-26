/** The white cliffs, up and down: two baskets on a winch, for whoever walked off the edge and for whoever only wants the beach; and an old fence with a notice where the hill looks as if it went on. */
import { quiet } from '../../core/interact.ts'
import * as THREE from 'three'
import type { Carry, Ctx, Held } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { Batch, type P3 } from '../../explore/kit.ts'
import { uber } from '../../explore/material.ts'
import { clearGround } from '../flora/api.ts'
import { wideHeight, wideReady } from './ground.ts'
import { CHALK } from './plan.ts'

const IN = 1.9, SPEED = 3.1, SIDE = 1.35
/** Where on the cliff's line, and how far out the basket hangs: past every bulge of the wall there (src/world/dev/lift.mjs measures it). */
const SPOTS = [['headland', 19, 6.1], ['cove', 149, 7.4]] as const
interface Lift { id: string; out: number; x: number; z: number; /** towards the land */ nx: number; nz: number; top: number; low: number; /** 0 at the bottom .. 1 standing on the turf */ s: number; want: number; basket: THREE.Group; rope: THREE.Mesh; stone: THREE.Group; line: THREE.Mesh; rides: boolean }
const lifts: Lift[] = [], SAVE = { at: {} as Record<string, number>, told: false, rides: 0 }
let creak: Held | null = null
const E = (t: number) => t * t * (3 - 2 * t), long = (L: Lift) => L.top - L.low + L.out + IN
/** Where the basket's floor is after a share s of its way: up the face first, then in over the edge. */
function where(L: Lift, s: number, o: THREE.Vector3) { const d = s * long(L), up = L.top - L.low; if (d < up) return o.set(L.x - L.nx * L.out, L.low + d, L.z - L.nz * L.out); const k = d - up - L.out; return o.set(L.x + L.nx * k, L.top, L.z + L.nz * k) }
/** the last points of the line and the corner between them, taken slowly */
const eased = (L: Lift, t: number, from: number, to: number) => { const T = Math.abs(to - from) * long(L) / SPEED + 1.4, k = Math.min(1, t / T); return { s: from + (to - from) * E(k), done: k >= 1 } }

function basketMesh() {
  const b = new Batch(9600), R = 0.56, N = 26; b.use('wood', '#a9825a', { v: 0.05 }); b.cyl(R - 0.02, R - 0.02, 0.05, 0, 0, 0, 22)
  for (let k = 0; k < 11; k++) { const y = 0.05 + k * 0.055, r = R + 0.06 * Math.sin(k / 10 * 2.4); b.use('thatch', k % 2 ? '#c09a5e' : '#b08a50', { v: 0.06 }); b.tube(Array.from({ length: N + 1 }, (_, i) => { const a = i / N * 6.28318, w = r + 0.014 * Math.cos(i * Math.PI + k * Math.PI); return [Math.cos(a) * w, y, Math.sin(a) * w] as P3 }), 0.03, 5, false) }
  b.use('wood', '#8a6240'); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; b.beam([Math.cos(a) * R, 0.02, Math.sin(a) * R], [Math.cos(a) * (R + 0.04), 0.66, Math.sin(a) * (R + 0.04)], 0.035, 0.03) } b.use('cloth', '#b5382c', { v: 0.03 }); b.tube(Array.from({ length: N + 1 }, (_, i) => [Math.cos(i / N * 6.28318) * (R + 0.045), 0.68, Math.sin(i / N * 6.28318) * (R + 0.045)] as P3), 0.045, 7, false)
  b.use('cloth', '#e2d3ae'); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.tube([[x * 0.42, 0.66, z * 0.42], [x * 0.22, 1.5, z * 0.22], [0, 2.25, 0]], 0.016, 5, false); b.use('metal', '#4b4a48'); b.tube(Array.from({ length: 11 }, (_, i) => [Math.cos(i / 5 * Math.PI) * 0.06, 2.31 + Math.sin(i / 5 * Math.PI) * 0.06, 0] as P3), 0.014, 6, false)
  return b.mesh(uber)
}
const ropeMesh = () => { const b = new Batch(9601); b.use('cloth', '#e2d3ae', { v: 0.02 }); b.cyl(0.02, 0.02, 1, 0, 0, 0, 6, 0); return b.mesh(uber, false) }
function fence(ctx: Ctx, b: Batch) {
  // along the brow above the headland's beach: the first place, going seaward, where the turf gives way
  const pts: [number, number][] = []; for (let x = 86; x <= 109; x += 2.3) { const h = wideHeight(x, 498); let z = 498; while (z < 526 && wideHeight(x, z + 1) > h - 1.1) z += 0.5; if (z < 526) pts.push([x, z - 1.4]) }
  for (let i = 5; i < 27; i += 2) { const q = CHALK[i], a = CHALK[i - 1], c = CHALK[i + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]); pts.push([q[0] + (c[1] - a[1]) / l * 2.6, q[1] - (c[0] - a[0]) / l * 2.6]) }
  const gantry = CHALK[SPOTS[0][1]], keep = pts.filter((p, i) => Math.hypot(p[0] - gantry[0], p[1] - gantry[1]) > 5.2 && (!i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1.1)), foot = (p: [number, number], h: number, dx = 0, dz = 0): P3 => [p[0] + dx, wideHeight(p[0], p[1]) + h, p[1] + dz]
  keep.forEach((p, i) => {
    const lean = (b.r() - 0.5) * 0.22, tall = i % 6 === 4 ? 0.62 : 1.12 + b.r() * 0.12; b.use('wood', ['#a89a82', '#978a74', '#b5a78d'][i % 3], { v: 0.07, moss: 0.06 }); b.beam(foot(p, -0.35), foot(p, tall, lean, lean * 0.6), 0.12, 0.11); clearGround(p[0], p[1], 0.4)
    const q = keep[i + 1]; if (!q) return; const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > 6) return; const gone = i % 6 === 4
    b.beam(foot(p, 0.92), foot(q, gone ? 0.06 : 0.94, gone ? 0.4 : 0), 0.05, 0.12); if (i % 6 !== 1) b.beam(foot(p, 0.48), foot(q, 0.5), 0.045, 0.11)
    if (!gone) ctx.spaces.world.colliders.add({ kind: 'box', x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, hx: L / 2, hz: 0.07, yaw: Math.atan2(-(q[1] - p[1]), q[0] - p[0]), y0: wideHeight(p[0], p[1]) - 1, y1: wideHeight(p[0], p[1]) + 1, noClimb: true })
  })
  const n = keep.reduce((m, p, i) => Math.hypot(p[0] - 104, p[1] - 506) < Math.hypot(keep[m][0] - 104, keep[m][1] - 506) ? i : m, 0), at = keep[n], y = wideHeight(at[0], at[1]); b.push(at[0], y, at[1] - 0.12, Math.PI - 0.15); b.use('wood', '#d8c8a2', { v: 0.04 }); b.box(1.15, 0.5, 0.045, 0, 1.12, 0, 0, 0.05, 0.03, 0.015); b.use('plain', '#b5382c', { v: 0 }); b.box(0.66, 0.05, 0.008, -0.1, 1.2, 0.026, 0, 0.05, 0.03, 0.003); b.box(0.42, 0.035, 0.008, -0.1, 1.06, 0.032, 0, 0.05, 0.03, 0.003); b.pop()
  ctx.interactables.add({ space: 'world', position: new THREE.Vector3(at[0], y + 1, at[1] - 0.5), radius: 2, prompt: () => 'Read the notice', interact: () => ctx.ui.toast('We know it does not look like it. There is a basket by the red flag, for afterwards.', { title: 'The hill stops here', kind: 'info' }) })
}
export function createLifts(ctx: Ctx) {
  if (!wideReady()) return
  const W = ctx.spaces.world, b = new Batch(9602)
  for (const [id, i, OUT] of SPOTS) {
    const q = CHALK[i], a = CHALK[i - 2], c = CHALK[i + 2], l = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = (c[1] - a[1]) / l, nz = -(c[0] - a[0]) / l, at = (d: number, s = 0): [number, number] => [q[0] + nx * d - nz * s, q[1] + nz * d + nx * s], H = (d: number, s = 0) => wideHeight(...at(d, s)), P = (d: number, s: number, y: number): P3 => { const p = at(d, s); return [p[0], y, p[1]] }
    const top = Math.max(H(IN), H(IN + 0.8), H(1.2)) + 0.06, low = Math.max(H(-OUT), H(-OUT - 0.5), H(-OUT, 0.5), H(-OUT, -0.5)) + 0.04, beam = top + 3.5
    b.use('wood', '#8f7a5e', { v: 0.06, moss: 0.03 }); for (const s of [-SIDE, SIDE]) { b.beam(P(1.0, s * 1.15, H(1.0, s * 1.15) - 0.5), P(2.3, s * 0.82, beam + 0.12), 0.16, 0.16); b.beam(P(4.2, s * 1.15, H(4.2, s * 1.15) - 0.5), P(2.5, s * 0.82, beam), 0.14, 0.14); b.beam(P(1.7, s, top + 1.6), P(3.35, s, top + 1.6), 0.09, 0.09); for (const d of [1.0, 4.2]) { const p = at(d, s * 1.15); W.colliders.add({ kind: 'circle', x: p[0], z: p[1], r: 0.16, y0: top - 2, y1: top + 3 }) } }
    b.beam(P(2.4, -SIDE, beam + 0.08), P(2.4, SIDE, beam + 0.08), 0.18, 0.18); b.beam(P(4.4, 0, beam + 0.22), P(-OUT - 0.5, 0, beam + 0.22), 0.17, 0.2); b.beam(P(4.3, 0, beam + 0.1), P(4.3, 0, H(4.3) - 0.3), 0.12, 0.12); b.beam(P(-OUT + 0.4, 0, beam + 0.3), P(1.4, 0, beam + 1.2), 0.03, 0.03); b.beam(P(2.4, 0, beam), P(2.4, 0, beam + 1.35), 0.12, 0.12); b.beam(P(1.4, 0, beam + 1.2), P(4.2, 0, beam + 0.3), 0.03, 0.03)
    // the drum with its crank, and the flag that can be seen from the sand
    b.use('wood', '#a9825a'); { const p = P(3.6, 0, top + 1.05); b.push(p[0], p[1], p[2], Math.atan2(nx, nz), 0, Math.PI / 2); b.cyl(0.17, 0.17, 0.9, 0, -0.45, 0, 14); b.use('metal', '#4b4a48'); b.cyl(0.02, 0.02, 2.6, 0, -1.3, 0, 7); b.pop() } b.use('cloth', '#b5382c', { v: 0 }); for (const y of [0, 1]) { const f = P(-OUT - 0.45, 0, beam + 0.36), w: P3 = [f[0] + 1.25, f[1] + 0.75, f[2] + 0.5]; if (y) b.quad([f[0], f[1] + 0.45, f[2]], w, [w[0], w[1] + 0.08, w[2]], [f[0], f[1] + 1.15, f[2]]); else b.quad([f[0], f[1] + 1.15, f[2]], [w[0], w[1] + 0.08, w[2]], w, [f[0], f[1] + 0.45, f[2]]) } b.use('wood', '#8f7a5e'); b.beam(P(-OUT - 0.45, 0, beam + 0.2), P(-OUT - 0.45, 0, beam + 1.6), 0.05, 0.05)
    b.use('stone', '#d5cfbe'); for (let k = 0; k < 7; k++) { const p = at(-OUT - 1.4 - k * 0.55, (k % 2 - 0.5) * 0.5); b.box(0.6, 0.12, 0.46, p[0], wideHeight(p[0], p[1]) + 0.02, p[1], b.r() * 2, 0, 0, 0.05, 0.03) }
    { // and one below, for whoever is down there without having meant to be
      const p = at(-OUT - 1.2, 1.7), y = wideHeight(p[0], p[1]); b.use('wood', '#cdbb95', { v: 0.05 }); b.beam([p[0], y - 0.5, p[1]], [p[0], y + 3.6, p[1]], 0.09, 0.09); W.colliders.add({ kind: 'circle', x: p[0], z: p[1], r: 0.12 }); b.use('cloth', '#c4473a', { v: 0 }); const tip = (h: number): P3 => [p[0] + 1.35, y + h, p[1] + 0.55], A: P3 = [p[0], y + 2.6, p[1]], D: P3 = [p[0], y + 3.5, p[1]]; b.quad(A, tip(3.02), tip(3.14), D); b.quad(D, tip(3.14), tip(3.02), A); clearGround(...at(-OUT - 1.5), 2.4) }
    clearGround(...at(IN + 0.6), 2.6); const basket = new THREE.Group(), stone = new THREE.Group(), rope = ropeMesh(), line = ropeMesh(); basket.add(basketMesh()); { const s = new Batch(9603); s.use('stone', '#e4dfd0', { v: 0.04 }); s.blob(0.42, 0.5, 0.4, 0, 0, 0, { d: 4, cuts: 7, amp: 0.05 }); s.use('cloth', '#e2d3ae'); s.tube([[0, -0.52, 0.02], [0.43, 0, 0.02], [0, 0.56, 0], [-0.43, 0, -0.02], [0, -0.52, 0.02]], 0.03, 5, false); stone.add(s.mesh(uber)) }
    basket.rotation.y = Math.atan2(nx, nz); for (const o of [basket, stone, rope, line]) W.scene.add(o)
    const L: Lift = { id, out: OUT, x: q[0], z: q[1], nx, nz, top, low, s: 1, want: 1, basket, rope, stone, line, rides: false }; lifts.push(L); pose(L)
    const mk = (up: boolean) => { const p = up ? at(IN + 1.0) : at(-OUT - 1.1); return { space: 'world' as const, position: new THREE.Vector3(p[0], (up ? top : low) + 0.7, p[1]), radius: 2.4, prompt: () => L.rides || L.s !== L.want ? null : L.s === (up ? 1 : 0) ? up ? 'Ride the basket down to the beach' : 'Ride the basket up' : 'Pull the rope for the basket', interact: () => { if (L.s === (up ? 1 : 0)) ride(ctx, L); else { L.want = up ? 1 : 0; ctx.audio.play('ting', { at: L.basket.position }) } } } }
    ctx.interactables.add(mk(true)); ctx.interactables.add(mk(false))
  }
  fence(ctx, b); const m = b.mesh(uber); m.name = 'cliff baskets'; W.scene.add(m)
  ctx.save.slice<typeof SAVE>('cliff-lift', { save: () => { for (const L of lifts) SAVE.at[L.id] = L.want; return SAVE }, load: d => { Object.assign(SAVE, { at: {}, told: false, rides: 0 }, d); for (const L of lifts) if (!L.rides) { L.s = L.want = SAVE.at[L.id] ?? 1; pose(L) } } })
  dev({ group: 'Activities', label: 'The cliff baskets', find: 'saltings lift winch beach cove fall edge fence', state: () => `${SAVE.rides} rides`, actions: Object.fromEntries(lifts.flatMap(L => [[`Top, ${L.id}`, (c: Ctx) => c.player.teleport(L.x + L.nx * (IN + 1.6), L.z + L.nz * (IN + 1.6), Math.atan2(-L.nx, -L.nz))], [`Beach, ${L.id}`, (c: Ctx) => c.player.teleport(L.x - L.nx * (L.out + 2.4), L.z - L.nz * (L.out + 2.4), Math.atan2(L.nx, L.nz))]])) })
}
export const liftTest = { lifts, SAVE }
/** Basket, both ropes and the stone that weighs as much as one passenger. */
function pose(L: Lift) {
  const p = where(L, L.s, L.basket.position), beam = L.top + 3.6, hook = p.y + 2.3; L.rope.position.set(p.x, hook, p.z); L.rope.scale.set(1, Math.max(0.02, beam - hook), 1)
  const up = Math.min(1, L.s * long(L) / (L.top - L.low)), y = L.low + 0.7 + (1 - up) * (L.top - L.low - 0.6), sx = L.x - L.nx * (L.out + 0.3) - L.nz * 1.25, sz = L.z - L.nz * (L.out + 0.3) + L.nx * 1.25; L.stone.position.set(sx, y, sz); L.line.position.set(sx, y + 0.5, sz); L.line.scale.set(1, Math.max(0.02, beam - y - 0.5), 1)
}
function ride(ctx: Ctx, L: Lift) {
  if (ctx.player.carried) return; const from = L.s, to = from ? 0 : 1, P = ctx.player.position.clone(), p1 = new THREE.Vector3(), B = L.basket.position, hl = new THREE.Vector3(), hr = new THREE.Vector3(), eye = new THREE.Vector3(), face = to ? Math.atan2(L.nx, L.nz) : Math.atan2(-L.nx, -L.nz)
  const land = new THREE.Vector3(L.x + L.nx * (to ? IN + 1.5 : -L.out - 1.5), 0, L.z + L.nz * (to ? IN + 1.5 : -L.out - 1.5)); land.y = wideHeight(land.x, land.z); let t = 0, out = -1; L.rides = SAVE.told = true; ctx.audio.play('rustle', { at: B })
  const c: Carry = { air: true, hands: [hl, hr], eye: { at: eye, dist: 6.5, pitch: 0.12 }, off: () => { quiet.hides = null; L.rides = false; L.s = L.want = to; pose(L); creak?.stop(); creak = null }, at(dt, p) {
    t += Math.min(dt, 0.1); if (t < 0.55) { const k = t / 0.55; p1.copy(B).setY(B.y + 0.07); p.lerpVectors(P, p1, E(k)); p.y += Math.sin(k * Math.PI) * 0.75; c.hands = null; eye.copy(p1); return face }
    if (out < 0) { const m = eased(L, t - 0.55, from, to); L.s = L.want = m.s; pose(L); p.copy(B); p.y += 0.07; eye.copy(p); creak ??= ctx.audio.held('reel'); creak.set(0.25, 0.5); const a = L.basket.rotation.y, s = Math.sin(a) * 0.26, q = Math.cos(a) * 0.26; hl.set(p.x + q, p.y + 0.56, p.z - s); hr.set(p.x - q, p.y + 0.56, p.z + s); c.hands = [hl, hr]; if (m.done) { out = 0; creak.stop(); creak = null; ctx.audio.play('place', { at: B }) } return face }
    out += dt; const k = Math.min(1, out / 0.55); c.hands = null; p.lerpVectors(p1.copy(B).setY(B.y + 0.07), land, E(k)); p.y += Math.sin(k * Math.PI) * 0.75; eye.copy(p)
    if (k >= 1) { if (!SAVE.rides++) ctx.ui.toast(to ? 'The stone goes down, you come up. It weighs exactly as much as one passenger and no questions.' : 'Down, at the speed of a good excuse. The basket waits.', { kind: 'info' }); ctx.player.carry(null) } return face
  } }
  ctx.player.carry(c); quiet.hides = () => true // nothing is offered to somebody hanging on a rope
}
export function updateLifts(ctx: Ctx, dt: number) {
  const P = ctx.player.position; for (const L of lifts) {
    const far = Math.hypot(P.x - L.x, P.z - L.z) > 260; L.basket.visible = L.stone.visible = L.rope.visible = L.line.visible = !far
    if (!L.rides && L.s !== L.want) { const d = dt * SPEED * 1.9 / long(L); L.s = Math.abs(L.want - L.s) <= d ? L.want : L.s + Math.sign(L.want - L.s) * d; pose(L) }
    if (!SAVE.told && P.y < L.low + 3 && P.y > 0 && Math.hypot(P.x - L.x, P.z - L.z) < 34 && ctx.player.state !== 'swim') { SAVE.told = true; ctx.ui.toast('That was the edge. By the red flag a basket goes up again.', { kind: 'info' }) }
  }
}
