// The waterwheel by the big bridge. It lifts the river 5 m into a flume, and the water runs down to the green in a stone channel.
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { valley } from '../../core/valley.ts'
import { clearGround } from '../../world/flora/api.ts'
import { Batch, type P3, Place, rgb, spline } from '../kit.ts'
import { L, poolMat, uber } from '../material.ts'
import { found, state } from '../state.ts'
import * as A from '../arch.ts'
import { cascade, splashes } from '../cascade.ts'
import { bearing, burst, countSteps, ease, forget, gaze, job, later, mending, over, part } from '../mend.ts'

const OLD = ['#8b7a62', '#7c6b54', '#97866c', '#716049']
/** Where the channel ends, on the green. */
export const TROUGH = { x: 89.1, z: 112.7 }
export function waterwheel(ctx: Ctx) {
  const p = new Place(ctx, 'wheel', 48.6, 87, 8201, 330, 150), b = p.b, T = state.tally, AX = 2.85, R = 2.75
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => b.box(w, h, d, x, y, z, ry, rx, rz)
  // ---- the race: a plank wall out in the river, a stone pier on this side
  for (let i = 0; i < 26; i++) { const z = -3.7 + i * .29; b.use('wood', OLD[i % 4], { moss: .35, v: .12 }); box(.09, 3.3 + b.r() * .2, .27, -1.18, -.95, z, 0, (b.r() - .5) * .02) }
  for (const z of [-3.6, -1.6, 0, 1.6, 3.5]) { b.use('bark', '#5f5040', { moss: .4 }); b.tube([[-1.34, -3, z], [-1.33, 1.05, z]], .13, 9) } b.use('wood', '#6f5e4b', { moss: .3 }); b.beam([-1.3, .62, -3.8], [-1.3, .62, 3.7], .1, .16)
  for (const [x, z, y, yaw, w] of [[1.0, -1.25, -1.6, -Math.PI / 2, 2.5], [1.95, -1.25, -1.6, Math.PI, .95], [1.0, 1.25, -1.6, 0, .95], [1.95, 1.25, -1.6, Math.PI / 2, 2.5]] as const) { b.push(x, y, z, yaw); A.blocks(b, w, 3.85, { cols: A.GREYSTONE, moss: .4, depth: .3 }); b.pop() }
  b.use('stone', '#8f8a7c', { moss: .25 }); box(.8, 3.8, 2.3, 1.47, .3, 0); b.use('stone', '#a7a08f', { moss: .3 }); box(1.15, .16, 2.75, 1.47, 2.3, 0, 0, 0, 0)
  p.wall(1.47, 0, .5, 1.3, 0, -9, 2.3); p.wall(-1.2, 0, .1, 3.8, 0, -9, .6); p.deck(1.47, 0, .6, 1.4, 2.38)
  // up from the bank on a plank ramp
  const RY = (x: number) => 2.38 - .2 * (x - 2) ; for (let i = 0; i < 13; i++) { b.use('wood', OLD[Math.floor(b.r() * 4)], { moss: .15 }); box(.29, .07, 1.05 + b.r() * .1, 2.15 + i * .31, RY(2.15 + i * .31), 0, (b.r() - .5) * .04, 0, -.2) } for (const z of [-.42, .42]) { b.use('wood', '#6f5e4b'); b.beam([1.95, 2.24, z], [6, 1.45, z], .1, .14); b.use('bark', '#6a5a48'); b.tube([[4, -.2, z], [4, RY(4) - .1, z]], .08, 7) } p.deck(4.05, 0, 2.05, .6, x => RY(x + 4.05) + .04)
  // bearing stands
  for (const z of [-.75, .75]) { b.use('wood', '#6b5945', { moss: .3 }); b.beam([-1.05, -2.4, z * 1.7], [-1.02, AX - .1, z * .16], .17, .17) } box(.24, .22, .62, -1.02, AX - .22, 0); b.use('wood', '#6b5945', { moss: .1 }); box(.34, .34, .66, 1.3, AX - .3, 0); b.use('metal', '#5b5f63'); box(.3, .05, .5, 1.3, AX - .12, 0)
  // the gate across the mouth of the race, and its windlass on the pier
  for (const x of [-1.05, .92]) { b.use('wood', '#5d4b3a', { moss: .25 }); box(.17, 4.2, .17, x, .1, -3.75) } b.use('wood', '#5d4b3a', { moss: .2 }); box(2.3, .18, .22, -.06, 2.2, -3.75); b.use('metal', '#4a4d52'); b.tube([[-.06, 2.3, -3.75], [.6, 2.75, -2.4], [1.45, 2.95, -.98]], .014, 5); b.use('wood', '#6f5e4b'); for (const x of [1.15, 1.75]) box(.08, .7, .1, x, 2.7, -.98); b.tube([[1.1, 2.97, -.98], [1.8, 2.97, -.98]], .06, 8); b.use('metal', '#a8452f'); b.tube([[1.8, 2.97, -.98], [1.86, 2.97, -.98], [1.86, 2.72, -.98], [2, 2.72, -.98]], .02, 6)
  const lift = part(p, 8202, k => { const b = k.b; for (let i = 0; i < 5; i++) { b.use('wood', i % 2 ? '#a8392d' : '#b84436', { moss: .15, v: .12 }); b.box(.355, 2.1, .07, -.78 + i * .36, 0, 0) } b.use('wood', '#e6dcc2'); b.box(1.8, .13, .1, -.06, .7, .01); b.box(1.8, .13, .1, -.06, -.5, .01) }, new THREE.Vector3(0, -.55, -3.72))

  // ---- the wheel itself, turning about local x
  const wheel = new THREE.Group(), turn = new THREE.Group(); wheel.position.set(0, AX, 0); wheel.add(turn)
  { const g = new Batch(8203), N = 16, at = (i: number, r: number, x: number): P3 => { const a = i / N * 6.28318; return [x, Math.cos(a) * r, Math.sin(a) * r] }
    g.use('wood', '#6a5540', { moss: .05 }); g.tube([[-1.1, 0, 0], [1.38, 0, 0]], .13, 12); g.use('metal', '#55585c'); for (const x of [-.98, 1.24]) g.tube([[x, 0, 0], [x + .1, 0, 0]], .145, 12); g.use('wood', '#7a6349'); g.tube([[-.5, 0, 0], [.5, 0, 0]], .34, 14)
    for (const x of [-.44, .44]) for (let i = 0; i < N; i++) { g.use('wood', OLD[i % 4], { moss: .12 }); g.beam(at(i, R, x), at(i + 1, R, x), .09, .24); g.beam(at(i + .02, R - .55, x), at(i + 1, R - .55, x), .08, .13); if (i % 2 === 0) { g.use('wood', '#7b684f', { moss: .06 }); g.beam([x, 0, 0], at(i, R, x), .1, .15) } }
    for (let i = 0; i < N; i++) { const a = i / N * 6.28318; g.push(0, 0, 0, 0, a); g.use('wood', OLD[(i + 1) % 4], { moss: .2, v: .14 }); g.box(.96, .62, .05, 0, R - .02, 0); g.box(.96, .05, .3, 0, R - .33, -.13) // a paddle, and the board behind it
      // a wooden bucket on the village side, mouth forward so that it fills at the bottom and empties past the top
      g.push(.68, R - .06, .1, 0, -1.2, -.18); g.use('wood', ['#a87f52', '#9a7248', '#b58b5c'][i % 3]); g.lathe([[0, -.2], [.13, -.2], [.18, .2], [.155, .2], [.115, -.16], [0, -.16]], 0, 0, 0, 12); g.use('metal', '#4a4d52'); for (const y of [-.12, .1]) g.lathe([[.15 + y * .12, y - .02], [.162 + y * .12, y - .02], [.165 + y * .12, y + .02], [.15 + y * .12, y + .02]], 0, 0, 0, 12); g.pop(); g.pop() }
    turn.add(g.mesh(uber)); p.attach(wheel) }
  // seven years of ivy, and a wren's nest
  const ivy = part(p, 8204, k => { for (let i = 0; i < 190; i++) { const a = -1.9 + k.l.r() * 2.3 + (k.l.r() - .5), r = R - k.l.r() * k.l.r() * 1.9, x = (k.l.r() - .5) * 1.1; k.l.card(x, Math.cos(a) * r, Math.sin(a) * r, .26 + k.l.r() * .24, x * 1.4, .5, Math.sin(a) * .4, L.ivy, rgb(['#3a7040', '#5c8f45', '#94bd58', '#2f6338'][i % 4]), .1) } k.b.use('thatch', '#a8895a'); k.b.blob(.2, .12, .2, 0, R * .55, -.5, { amp: .15 }) }, new THREE.Vector3()); turn.add(ivy.grp)
  const stone = part(p, 8205, k => { k.b.use('metal', '#e0b24a'); k.b.tube([[0, 0, 0], [.035, 0, 0]], .085, 16) }, new THREE.Vector3(1.4, AX, 0)), gem = new THREE.Mesh(new THREE.IcosahedronGeometry(.062, 1), new THREE.MeshStandardMaterial({ roughness: .12, metalness: .1, flatShading: true })); gem.position.x = .05; gem.scale.x = .8; stone.grp.add(gem)

  // ---- driftwood across the mouth
  const logs = [0, 1].map(i => { const m = part(p, 8210 + i, k => { const b = k.b; b.use('bark', i ? '#7d705d' : '#6b5f50', { moss: .35 }); const l = i ? 1.35 : 1.7; b.tube(spline([[-l, 0, 0], [-.4, .09, .1], [.5, -.05, -.06], [l, .1, .05]], 12), t => .2 - .08 * t, 11); b.tube([[.2, .05, 0], [.5, .35, .15], [.62, .62, .1]], t => .07 - .04 * t, 7); b.use('wood', '#c5a878'); b.lathe([[.19, -l - .001], [0, -l - .004]], 0, 0, 0, 3); for (let j = 0; j < 14; j++) k.l.card((b.r() - .5) * 2.4, .14, (b.r() - .5) * .4, .28, 0, 1, .2, j % 3 ? L.reed : L.broad, rgb('#6f8f42'), .1) }, new THREE.Vector3()); return { ...m, busy: false } }), LOG: [P3, P3][] = [[[-.1, .12, -4.35], [.03, .3, .1]], [[.35, .28, -5], [-.1, -.55, -.14]]]
  const setLog = (i: number) => { const [q, r] = LOG[i]; logs[i].grp.position.set(...q); logs[i].grp.rotation.set(...r); logs[i].show(!valley.has('wheel') && !found.has('wh-log' + i)) }

  // ---- the flume, on trestles
  const FL: P3[] = [[1.12, 5.42, -2], [1.12, 5.4, .2], [2.6, 5.37, 1.6], [6, 5.3, 3.35], [9.4, 5.24, 5], [13.8, 5.17, 6.9], [18.4, 5.1, 8.8]]
  for (let i = 0; i < FL.length - 1; i++) { const a = FL[i], c = FL[i + 1], l = Math.hypot(c[0] - a[0], c[2] - a[2]), nx = -(c[2] - a[2]) / l * .25, nz = (c[0] - a[0]) / l * .25; for (const s of [-1, 1]) { b.use('wood', OLD[(i + s + 4) % 4], { moss: .3, v: .12 }); b.beam([a[0] + nx * s, a[1] + .1, a[2] + nz * s], [c[0] + nx * s, c[1] + .1, c[2] + nz * s], .05, .27) } b.use('wood', '#6d5c47', { moss: .3 }); b.beam([a[0], a[1] - .03, a[2]], [c[0], c[1] - .03, c[2]], .5, .05); b.use('metal', '#5b5148'); b.beam([a[0] + nx * 1.15, a[1] + .06, a[2] + nz * 1.15], [a[0] - nx * 1.15, a[1] + .06, a[2] - nz * 1.15], .04, .3) }
  { let run = 1.6; for (let i = 1; i < FL.length - 1; i++) { const a = FL[i], c = FL[i + 1], l = Math.hypot(c[0] - a[0], c[2] - a[2]), ux = (c[0] - a[0]) / l, uz = (c[2] - a[2]) / l; for (; run < l; run += 2.7) { const x = a[0] + ux * run, z = a[2] + uz * run, y = a[1] + (c[1] - a[1]) * run / l - .07, nx = -uz, nz = ux; for (const s of [-1, 1]) { const w = .26 + (y - 1) * .09, X = x + nx * s * w, Z = z + nz * s * w, g = p.h(X, Z) - .3; b.use('bark', '#6a5a48', { moss: .25 }); b.tube([[X, g, Z], [x + nx * s * .27, y, z + nz * s * .27]], .085, 8); if (y - g > .9) p.solid(X, Z, .14) } b.use('wood', '#6f5e4b', { moss: .2 }); b.beam([x - nx * .42, y - .05, z - nz * .42], [x + nx * .42, y - .05, z + nz * .42], .12, .12); if (y - p.h(x, z) > 2) b.beam([x - nx * .42, y - 1.3, z - nz * .42], [x + nx * .42, y - 1.3, z + nz * .42], .07, .1) } run -= l } }
  for (const [z, y] of [[-1.9, 5.34], [.1, 5.33]] as const) { b.use('wood', '#6f5e4b', { moss: .2 }); b.beam([1.62, 2.3, z * .55], [1.3, y, z], .12, .12) }

  // ---- the channel over the grass and into the green
  const way = spline(([[19.2, 9.2], [21, 10.7], [23.6, 13], [28, 13.9], [32.4, 14.5], [35.4, 15.7], [36.9, 18.3], [37.1, 21.5], [38.6, 24.2], [TROUGH.x - p.ox - .5, TROUGH.z - p.oz - .35]] as const).map(([x, z]) => [x, 0, z] as P3), 92), lvl = way.map(([x, , z]) => p.h(x, z) + .02), sm = lvl.map((_, i) => { let s = 0, n = 0; for (let k = -4; k <= 4; k++) if (lvl[i + k] !== undefined) { s += lvl[i + k]; n++ } return s / n })
  for (let i = 0; i < way.length; i++) { const [x, , z] = way[i]; if (i % 3 === 0) clearGround(x + p.ox, z + p.oz, .42); if (!i) continue; const [X, , Z] = way[i - 1], l = Math.hypot(x - X, z - Z), nx = -(z - Z) / l, nz = (x - X) / l, a = Math.atan2(x - X, z - Z), y = (sm[i] + sm[i - 1]) / 2; b.use('stone', '#6d6656', { moss: .2 }); b.push((x + X) / 2, y - .02, (z + Z) / 2, a); b.box(.4, .06, l + .02); b.pop()
    for (const s of [-1, 1]) { b.use('stone', A.STONE[Math.floor(b.r() * 6)], { moss: .3 }); b.push((x + X) / 2 + nx * s * .25, y, (z + Z) / 2 + nz * s * .25, a + (b.r() - .5) * .08); b.box(.14 + b.r() * .03, .2 + b.r() * .03, l - .02, 0, .02, 0, 0, 0, 0, .03, .012); b.pop() } }
  { const [x, , z] = way[0], y = sm[0]; b.push(x - .35, y, z - .18); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; b.use('stone', A.STONE[k % 6], { moss: .4 }); b.push(0, 0, 0, -a); b.box(.2, .3, .36, .47, .05, 0, 0, 0, 0, .04, .012); b.pop() } b.pop() }
  // the trough where it ends: worn smooth on one side
  b.push(TROUGH.x - p.ox, p.h(TROUGH.x - p.ox, TROUGH.z - p.oz), TROUGH.z - p.oz, -.6); b.use('stone', '#b0a48f', { moss: .3 }); for (const [w, d, x, z] of [[1.5, .16, 0, -.34], [1.5, .16, 0, .34], [.16, .56, -.67, 0], [.16, .56, .67, 0]]) b.box(w, .5, d, x, .2, z, 0, 0, 0, .04, .012); b.box(1.36, .1, .6, 0, .05, 0); p.wall(0, 0, .74, .42, 0, -9, 5.5); b.pop()

  // ---- water: one ribbon in running order, so that it can arrive
  const w = new Batch(8206); w.water = true; w.use('plain', '#4fa9ae', { v: 0 }); const line: [number, number, number, number][] = [...spline(FL, 40).map(q => [q[0], q[1] + .1, q[2], .22] as [number, number, number, number]), ...way.map((q, i) => [q[0], sm[i] + .07, q[2], .185] as [number, number, number, number])], cut = 41
  { let s = 0; line.forEach(([x, y, z, hw], i) => { const [a, , c] = line[Math.max(0, i - 1)], [d, , e] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(d - a, e - c) || 1, nx = -(e - c) / l * hw, nz = (d - a) / l * hw; if (i) s += Math.hypot(x - line[i - 1][0], z - line[i - 1][2]); w.fl = [.8, i < 5 || Math.abs(i - cut) < 3 ? .5 : .06]; w.vert(x + nx, y, z + nz, 0, 1, 0, hw, s); w.vert(x - nx, y, z - nz, 0, 1, 0, -hw, s); if (i && i !== cut) { const k = i * 2; w.idx.push(k - 2, k, k - 1, k - 1, k, k + 1) } }) }
  const ribbon = w.mesh(poolMat, false), QUADS = ribbon.geometry.index!.count / 6; p.attach(ribbon)
  const t2 = new Batch(8207); t2.water = true; t2.use('plain', '#3f979e', { v: 0 }); t2.push(TROUGH.x - p.ox, p.h(TROUGH.x - p.ox, TROUGH.z - p.oz) + .36, TROUGH.z - p.oz, -.6); t2.fl = [.15, .05]; t2.quad([-.6, 0, .27], [.6, 0, .27], [.6, 0, -.27], [-.6, 0, -.27]); t2.pop(); const still = t2.mesh(poolMat, false); p.attach(still)
  const W = (x: number, y: number, z: number) => new THREE.Vector3(x + p.ox, y, z + p.oz), drop = (z0: number, x0: number, y0: number, y1: number) => cascade(p, Array.from({ length: 9 }, (_, i) => { const t = i / 8; return { x: x0 + p.ox + t * .2, y: y0 - t * t * (y0 - y1), z: z0 + p.oz, w: .1 + .05 * t, dr: Math.min(1, t * 3), burst: .5 * t } }), [0, 1], [1, 0], { seed: z0 * 3, layers: 1, slow: 2, wide: 5, open: -.3, fray: .1 })
  const spill = [drop(-.55, .82, 5.72, 5.5), drop(-1.2, .8, 5.55, 5.48)], [e0, e1] = [FL[6], way[0]], fall = cascade(p, Array.from({ length: 9 }, (_, i) => { const t = i / 8; return { x: e0[0] + p.ox - .1 + t * .62, y: e0[1] + .1 - t * t * (e0[1] + .02 - sm[0]), z: e0[2] + p.oz - .04 + t * .26, w: .2, dr: Math.min(1, t * 2.5), burst: .2 + .6 * t } }), [-.4, .92], [.92, .4], { seed: 5, slow: 2, wide: 5, open: -.3, fray: .1 }); void e1
  const drops = splashes(p, [[0, .1, 1.9, .9, 40], [0, .1, -2, .5, 18], [.95, 5.45, -.8, .3, 16], [way[0][0] - .2, sm[0] + .1, way[0][2] - .1, .35, 16]])

  // ---- state
  let on = false, fill = 0, speed = 0, push = 0, was = false, creak = 0, waiting = false
  const jewel = () => valley.has('wheel') || found.has('wh-jewel'), clear = () => found.has('wh-log0') && found.has('wh-log1'), pose = (k: number) => { wheel.position.y = AX - .1 * (1 - k); wheel.rotation.z = .055 * (1 - k) }
  const paint = () => { gem.material.color.set(['#e99a2c', '#9a63d6', '#79d0dc', '#2fa56e', '#f0a9bd', '#dfe8f7', '#ffb27a'][T['wh-hue'] ?? 0]) }
  const lay = () => { const ok = valley.has('wheel'); logs.forEach((l, i) => { if (!l.busy) setLog(i) }); ivy.show(!ok && !found.has('wh-push')); stone.show(jewel()); paint(); pose(jewel() ? 1 : 0) }
  const water = (k: number) => { fill = k; const n = Math.round(k * QUADS); ribbon.visible = n > 0; ribbon.geometry.setDrawRange(0, n * 6); fall.grow(k * QUADS > 41 ? 1 : 0); drops.on[3] = k * QUADS > 41 ? 1 : 0; still.visible = k >= 1 }
  p.movers.push((c, dt, d) => { const go = on && !waiting; speed += ((go ? -.42 : 0) - speed) * Math.min(1, dt * (go ? .55 : 1.5)); turn.rotation.x += speed * dt + push * dt; const wet = Math.min(1, Math.abs(speed) / .3); spill.forEach(s => s.grow(wet > .8 ? 1 : 0)); drops.on[0] = wet; drops.on[1] = wet * .6; drops.on[2] = wet > .8 ? 1 : 0; drops.mesh.visible = wet > .05 && d < 90; if (drops.mesh.visible) drops.night(c.clock.night)
    if (wet > .3 && d < 40 && (creak -= dt) < 0) { creak = 2.6 + Math.random() * 1.6; const at = W(0, AX, 0); c.audio.play('step-wood', { at, pitch: .42 + Math.random() * .08, volume: .22 }); c.audio.play('water', { at: W(0, .2, 1.5), pitch: .7, volume: .16 }) } })

  // ---- by hand
  logs.forEach((l, i) => p.use(1.7, .6, -4.3 - i * .8, 2.3, () => valley.has('wheel') || found.has('wh-log' + i) || l.busy || (i === 0 && !found.has('wh-log1')) ? null : i ? 'Heave the driftwood out of the race' : 'Heave out the last of it', () => { l.busy = true; const q0 = l.grp.position.clone(), r0 = l.grp.rotation.y, v = W(q0.x, .2, q0.z); void ctx.player.act('mine'); ctx.audio.play('step-wood', { at: v, pitch: .5 }); later(.45, () => { ctx.audio.play('splash', { at: v, pitch: .8 }); burst(ctx, v.x, .15, v.z, { col: '#bfe0e2', up: 2, n: 26 }) })
    over(7, k => { const u = ease(Math.min(1, k * 5)), f = Math.max(0, k - .16) / .84; l.grp.position.set(q0.x - 2.6 * u - f * 1.4, q0.y + Math.sin(Math.min(1, k * 5) * Math.PI) * .7 + Math.sin(k * 30) * .03 - .06 * u, q0.z - .3 * u + f * 13); l.grp.rotation.y = r0 + u * 1.1 + f * .8 }, () => { l.busy = false; lay() }); found.add('wh-log' + i)
    ctx.ui.toast(i ? 'It rolls over once, thinks about it, and goes off down the river.' : 'The race runs clear. You can hear it, under the wheel.', { kind: 'good' }) }, 1, .7))
  p.use(1.5, 2.9, .2, 1.9, () => { if (valley.has('wheel')) return null; if (!clear()) return 'Look the wheel over'; if (!found.has('wh-push')) return 'Put your shoulder to the wheel'; if (!jewel()) { const g = bearing.has(ctx); return g ? `Set your ${g.name} in the bearing` : 'Look into the bearing' } return null }, () => {
    if (!clear()) { ctx.ui.toast('Ivy, seven years of it, and a heap of driftwood jammed in the mouth of the race. That first.', { kind: 'info' }); return }
    const at = W(0, AX, 0)
    if (!found.has('wh-push')) { void ctx.player.act('mine'); ctx.audio.play('step-wood', { at, pitch: .35 }); later(.5, () => { ctx.audio.play('rustle', { at }); burst(ctx, at.x, AX + 1.5, at.z, { col: '#7fa04a', n: 40, reach: 2, up: 1.4 }); ivy.show(false) }); over(2.6, k => { push = k < .45 ? -.75 * Math.sin(k / .45 * Math.PI) : .32 * Math.sin((k - .45) / .55 * Math.PI) }, () => { push = 0; found.add('wh-push'); lay(); ctx.audio.play('amiss', { at }); ctx.ui.toast('It gives a quarter turn, groans, and leans back again. The axle has nothing to turn on: where the bearing was, there is an empty socket.', { kind: 'info' }) }); return }
    const g = bearing.has(ctx); if (!g) { ctx.ui.toast(bearing.none, { kind: 'info' }); return }
    const hue = ['#e99a2c', '#9a63d6', '#79d0dc', '#2fa56e', '#f0a9bd', '#dfe8f7', '#ffb27a'].indexOf(g.colour); T['wh-hue'] = Math.max(0, hue); bearing.take(ctx); found.add('wh-jewel'); void ctx.player.act('place'); stone.show(true); paint(); gaze(ctx, W(2.35, 3.75, -.85), W(1.38, AX, .02), 2.8, 40); over(1.5, k => pose(ease(k)), () => { pose(1); ctx.audio.play('set', { at, pitch: .6 }); burst(ctx, at.x + 1.3, AX, at.z, { n: 12 }); ctx.ui.toast('It fits. The whole wheel lifts its chin a finger\'s breadth, and hangs true. Now the gate.', { kind: 'good' }) }); ctx.audio.play('gem', { at }) }, 2, .5)
  p.use(1.5, 2.95, -.98, 1.6, () => valley.has('wheel') || !jewel() ? null : mending.wait.wheel?.() ?? 'Wind up the gate', () => { if (!mending.wait.wheel?.()) valley.mend('wheel') }, 3, 1)
  p.use(1.5, 2.9, .3, 1.5, () => valley.has('wheel') ? 'Watch the stone turn' : null, () => ctx.ui.toast('It turns on a thing no bigger than a hazelnut, and does not make a sound.', { kind: 'info' }), -1)
  p.use(TROUGH.x - p.ox, 5.5, TROUGH.z - p.oz, 1.5, () => valley.has('wheel') ? 'Drink from the trough' : 'Look in the trough', () => { if (valley.has('wheel')) { void ctx.player.act('eat'); ctx.audio.play('splash', { pitch: 1.4, volume: .4 }); ctx.ui.toast('Cold, and tastes faintly of river and of moss.', { kind: 'info' }) } else ctx.ui.toast('Dry leaves, and a snail who has the place to himself. A stone channel leads away towards the river.', { kind: 'info' }) })

  valley.watch('wheel', (now, fresh) => {
    if (was && !now) forget('wh-'); was = on = now; waiting = now && fresh; lay(); lift.grp.position.y = now && !fresh ? 1.15 : -.55; water(now && !fresh ? 1 : 0); if (!fresh) return
    const at = W(0, AX, 0); gaze(ctx, W(-10.5, 4.6, 5.5), W(.8, 2.7, .3), 6.4, 44); ctx.audio.play('step-wood', { at, pitch: .5 })
    over(1.8, k => { lift.grp.position.y = -.55 + 1.7 * ease(k); if (k > .3) drops.on[1] = 1 }, () => { waiting = false; ctx.audio.play('splash', { at, pitch: .6 }); ctx.audio.play('land', { at, pitch: .5 }); burst(ctx, at.x, .2, at.z + 1.8, { col: '#cfe8ea', n: 40, up: 2.4, reach: 1.6 }) })
    later(4.6, () => over(17, k => { if (valley.has('wheel')) water(k) }, () => { if (!valley.has('wheel')) return; ctx.audio.play('solved'); ctx.ui.toast('The channel is running, all the way to the green.', { kind: 'good' }) }))
    later(6.5, () => { if (Math.hypot(ctx.player.position.x - p.ox, ctx.player.position.z - p.oz) < 25) gaze(ctx, W(7.5, 9.6, -3.2), W(17, 4.6, 8.5), 5.4, 48); ctx.ui.toast('Round it goes. Up comes the river, a bucket at a time.', { kind: 'good' }) })
  })
  let sig = ''; job(() => { const s = ['wh-log0', 'wh-log1', 'wh-push', 'wh-jewel'].map(k => found.has(k) ? 1 : 0).join('') + (T['wh-hue'] ?? 0); if (s !== sig && !logs.some(l => l.busy) && !push && !waiting) { sig = s; lay() } return false })
  countSteps('wheel', () => valley.has('wheel') ? 5 : ['wh-log0', 'wh-log1', 'wh-push', 'wh-jewel'].filter(k => found.has(k)).length)
  dev({ group: 'Valley', label: 'Waterwheel, by hand', find: 'bearing race flume channel', state: () => valley.has('wheel') ? 'turning' : `step ${mending.step('wheel')} of 5`, actions: { Go: c => c.player.teleport(p.ox + 6.6, p.oz, -Math.PI / 2), 'To the bearing': () => { valley.undo('wheel'); forget('wh-'); for (const k of ['wh-log0', 'wh-log1', 'wh-push']) found.add(k); if (!bearing.has(ctx)) ctx.inventory.add('amethyst', 1) }, Reset: () => { valley.undo('wheel'); forget('wh-') } } })
  A.lantern(p, .92, 2.2, -3.75, .85); A.lantern(p, -1.33, 1.05, 3.5, .85)
  A.lampPost(p, 5.6, p.h(5.6, -1.3), -1.3, 2.6, Math.PI); b.push(5.4, p.h(5.4, 2.1), 2.1); A.barrel(b, 0, 0, 0, .8); b.pop(); p.solid(5.4, 2.1, .35); A.skirt(p, 6.2, .9, .5, 9, { fern: .4, flowers: ['#8f6fd0', '#f3c04e'], size: .8 })
  p.finish()
}
