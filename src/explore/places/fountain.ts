// The fountain on the green. Dry since somebody was asked to turn the water off for one evening, and never told to turn it back.
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { valley } from '../../core/valley.ts'
import { soundAt } from '../../ui/audio/works.ts'
import { Batch, type P3, Place, rgb } from '../kit.ts'
import { L, uber } from '../material.ts'
import * as A from '../arch.ts'
import { cascade, type Drop, splashes } from '../cascade.ts'
import { found } from '../state.ts'
import { burst, ease, gaze, later, over, part } from '../mend.ts'
import { pool } from './stone.ts'

export const FOUNTAIN = { x: 91, z: 116.2, r: 1.3 }
/** The river runs along its shelf again, and so does this. An older save may know only that the sluices were solved. */
export const running = () => valley.has('fountain') || found.has('fountain')
export function villageFountain(ctx: Ctx) {
  const p = new Place(ctx, 'fountain', FOUNTAIN.x, FOUNTAIN.z, 8301, 260, 120), b = p.b, G = p.h(0, 0), COLS = ['#c9bb99', '#bcae8d', '#d4c7a6', '#b3a88c']
  // eight-sided basin with a worn lip, on a step
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832; b.use('stone', COLS[k % 4], { moss: .22 }); b.push(0, G, 0, -a); b.box(.42, .13, .68, 1.62, .04, 0, 0, 0, 0, .03, .012); b.pop() }
  for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * 6.2832; b.push(0, G, 0, -a); b.use('stone', COLS[(k + 1) % 4], { moss: .2 }); b.box(.2, .52, 1, 1.18, .3, 0, 0, 0, 0, .03, .01); b.use('stone', COLS[(k * 3) % 4], { moss: .08 }); b.box(.34, .1, 1.1, 1.2, .6, 0, 0, 0, 0, .035, .012); b.use('stone', '#a99b7d'); b.box(.03, .22, .34, 1.285, .32, 0, 0, 0, 0, .012); b.pop() }
  b.use('stone', '#8f9a86', { moss: .15 }); b.lathe([[0, .1], [1.15, .1], [1.15, .16], [0, .16]], 0, G, 0, 24)
  b.use('stone', '#cbbd9b', { moss: .12 }); b.lathe([[0, .1], [.36, .12], [.36, .24], [.2, .34], [.14, .6], [.17, .92], [.24, 1.0], [.62, 1.16], [.72, 1.27], [.69, 1.3], [.6, 1.27], [.2, 1.16], [.17, 1.2], [.2, 1.34], [.26, 1.38], [.25, 1.42], [0, 1.43]], 0, G, 0, 28, .008)
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + .3; b.push(0, G, 0, -a); b.use('stone', '#bfb08e'); b.box(.16, .045, .13, .72, 1.265, 0, 0, 0, -.16, .012); b.pop() }
  // the frog, who has been waiting with his mouth open
  { const b = new Batch(8304); /* a mesh of its own: thinned out for the distance he came apart */ b.push(0, G + 1.43, 0, Math.PI); b.use('stone', '#a9b39a', { moss: .3 }); b.blob(.17, .13, .2, 0, .13, -.02, { d: 4, amp: .03 }); b.blob(.145, .1, .13, 0, .245, .11, { d: 4, amp: .02 }); for (const s of [-1, 1]) { b.ball(.048, s * .082, .335, .1, 1, 3); b.blob(.07, .06, .13, s * .16, .07, -.06, { d: 3, amp: .02, ry: s * .5 }); b.tube([[s * .1, .14, .1], [s * .15, .06, .16], [s * .13, .005, .2]], .034, 7); b.blob(.055, .014, .06, s * .13, .008, .23, { d: 2, amp: 0 }) } b.use('plain', '#2c3028', { v: 0 }); b.blob(.085, .018, .03, 0, .235, .222, { d: 2, amp: 0 }); for (const s of [-1, 1]) b.ball(.018, s * .1, .345, .137, 1, 2); b.pop(); p.attach(b.mesh(uber)) }
  p.solid(0, 0, 1.38); p.solid(0, 0, 1.7, -9, G + .02)

  const dry = part(p, 8302, q => { const r = q.l.r; for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 1; q.b.use('plain', ['#b0702f', '#8f5a2a', '#c8923e', '#7d5a34'][i % 4], { rough: .95, v: .1 }); q.b.box(.1, .008, .065, Math.cos(a) * d, G + .18 + r() * .05, Math.sin(a) * d, r() * 6, (r() - .5) * .7) } for (let i = 0; i < 22; i++) { const a = r() * 6.283; q.l.card(Math.cos(a) * 1.02, G + .16, Math.sin(a) * 1.02, .22 + r() * .2, 0, 1, 0, L.grass, rgb('#8d9a4c'), .1, true) }
    q.b.push(.62, G + .23, .5, .7, 0, 2.6); toyBoat(q.b, '#b8483c'); q.b.pop() })
  // ---- the water, and what it brings
  const wet = new Place(ctx, 'fountain water', FOUNTAIN.x, FOUNTAIN.z, 8303, 200); wet.w.push(0, 0, 0); pool(wet, 0, G + .5, 0, 1.12, '#4fb0b4', .25, 0); pool(wet, 0, G + 1.285, 0, .62, '#6cc4c4', .3, 0); wet.w.pop(); wet.finish()
  const arc = (a: number, r0: number, y0: number, r1: number, y1: number, w: number, up: number, seed: number) => { const c = Math.cos(a), s = Math.sin(a), way: Drop[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14, r = r0 + (r1 - r0) * t; way.push({ x: FOUNTAIN.x + c * r, y: G + y0 + up * t - (y0 + up - y1) * t * t, z: FOUNTAIN.z + s * r, w: w * (1 + t * .35), dr: Math.min(1, t * 2), burst: .1 + .7 * t ** 4 }) } return cascade(p, way, [-s, c], [c, s], { seed, layers: 1, slow: 2, wide: 5, open: -.32, fray: .1 }) }
  const falls = Array.from({ length: 5 }, (_, k) => arc(k / 5 * 6.2832 + .3, .7, 1.285, 1, .5, .065, .02, k * 3.1)), spout = arc(-Math.PI / 2, .23, 1.665, .98, .5, .036, .42, 21), lands: [number, number, number, number, number][] = falls.map((_, k) => { const a = k / 5 * 6.2832 + .3; return [Math.cos(a), G + .52, Math.sin(a), .28, 7] }); lands.push([0, G + .52, -.98, .4, 14]); const drops = splashes(p, lands)
  const boats = ['#c4463a', '#3f7f86', '#e2a53c'].map((c, i) => { const k = new Batch(8310 + i); toyBoat(k, c); const m = k.mesh(uber); p.attach(m, true); return { m, a: i * 2.1, v: .16 + i * .03 } })
  const lilies = part(p, 8304, q => { for (const [a, s] of [[2.4, .15], [2.75, .1], [5.6, .13]] as const) { q.b.use('plain', '#4f8f4a', { rough: .45, v: .08 }); q.b.lathe([[s, 0], [s * .96, .012], [0, .006]], Math.cos(a) * .9, G + .512, Math.sin(a) * .9, 12) } q.b.use('plain', '#f6c3d6', { rough: .6 }); for (let e = 0; e < 10; e++) { q.b.push(Math.cos(2.4) * .9, G + .53, Math.sin(2.4) * .9, e * .628, -.7); q.b.blob(.02, .009, .05, 0, .02, .045, { d: 1, amp: 0 }); q.b.pop() }
    for (const [x, z] of [[1.75, .9], [-1.6, 1.15], [-1.75, -.7]] as const) A.pot(q, x, p.h(x, z), z, .42, '#5f8f95', ['#e8638c', '#f3c04e', '#8f6fd0'][Math.abs(Math.round(x * 2)) % 3]) })
  for (const s of [-1, 1]) A.lantern(p, s * 1.2 * Math.cos(.39), G + .65, 1.2 * Math.sin(.39) * 1, .62)

  let k = -1, to = 0
  const set = (v: number) => { k = v; wet.far = v > .05 ? 200 : 0; for (const f of falls) f.grow(Math.max(0, v * 2 - 1)); spout.grow(Math.min(1, v * 2)); drops.on.fill(v > .97 ? 1 : 0, 0, 5); drops.on[5] = v > .5 ? 1 : 0; dry.show(v < .3); lilies.show(v > .9); boats.forEach(q => q.m.scale.setScalar(v > .9 ? 1 : 1e-4)) }
  set(running() ? 1 : 0)
  p.movers.push((c, dt) => { const on = running() ? 1 : 0; if (on !== to) { to = on; if (!on || k < 0 || !waking) set(on) } drops.night(c.clock.night); if (k > .9) boats.forEach((q, i) => { q.a += dt * q.v * (1 + .5 * Math.sin(c.time * .7 + i * 2)); const r = .84 + .07 * Math.sin(c.time * .4 + i); q.m.position.set(Math.cos(q.a) * r, G + .51 + .012 * Math.sin(c.time * 2.2 + i), Math.sin(q.a) * r); q.m.rotation.set(.08 * Math.sin(c.time * 1.9 + i), -q.a, .08 * Math.sin(c.time * 1.6 + i * 2)) }) })
  let waking = false
  valley.watch('fountain', (on, fresh) => { if (!fresh) { if (!on) waking = false; return } waking = true; to = 1; set(0); const near = Math.hypot(ctx.player.position.x - FOUNTAIN.x, ctx.player.position.z - FOUNTAIN.z) < 60, at = new THREE.Vector3(FOUNTAIN.x, G + 1, FOUNTAIN.z)
    if (near) gaze(ctx, new THREE.Vector3(FOUNTAIN.x - 3.4, G + 2.4, FOUNTAIN.z - 4.4), at, 6, 44)
    // the frog coughs first
    later(1.2, () => { if (near) { ctx.audio.play('kettle', { at, pitch: .5, volume: .3 }); burst(ctx, at.x, G + 1.68, at.z - .3, { col: '#a8804a', n: 14, up: 1.2 }) } })
    later(2.1, () => { if (near) ctx.audio.play('splash', { at, pitch: 1.2 }); over(3.2, u => { if (running()) set(ease(u)) }, () => { waking = false; set(running() ? 1 : 0); if (near) ctx.ui.toast('The frog coughs up a leaf, and then the river.', { kind: 'good' }) }) }) })
  soundAt('fountain', [[FOUNTAIN.x, G + 1, FOUNTAIN.z]], () => k > .5)
  p.use(0, G + .7, 0, 2.3, () => running() ? 'Trail a paw in the fountain' : 'Look the frog in the mouth', () => { if (running()) { void ctx.player.act('water'); ctx.audio.play('splash', { pitch: 1.5, volume: .35 }); ctx.ui.toast(['A little red boat comes alongside, and bumps your paw, and goes on.', 'Cold, all the way from the north.', 'Somebody has dropped a petal in. Somebody else has put it back on the rim, to dry.'][Math.floor(ctx.time) % 3], { kind: 'info' }) } else ctx.ui.toast('Dry leaves, a toy boat upside down, and a stone frog with his mouth open. Nobody has told him.', { kind: 'info' }) }, -.5)
  p.finish()
}
function toyBoat(b: Batch, c: string) { b.use('wood', c, { v: .05 }); const w = .05, H = .045, P: P3[] = [[-.09, H, -w], [.05, H, -w], [.12, H + .012, 0], [.05, H, w], [-.09, H, w]]; b.prism([[0, 0], [0, 0], [0, 0]], 0); for (let i = 0; i < 5; i++) { const a = P[i], q = P[(i + 1) % 5]; b.quad([q[0] * .7, 0, q[2] * .6], [a[0] * .7, 0, a[2] * .6], a, q) } b.use('wood', '#c9a878'); b.tri(P[0], P[4], P[2]); b.tri(P[0], P[2], P[1]); b.tri(P[4], P[3], P[2]); b.tube([[0, H, 0], [0, .24, 0]], .006, 5); b.use('cloth', '#f4ecd8'); b.prism([[.01, .07], [.085, .08], [.01, .22]], .006) }
