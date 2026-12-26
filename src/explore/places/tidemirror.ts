// The Tide Mirror, the Work of the Saltings: a silver dish as big as a house in a stone cradle, that once looked at the moon and told the sea about it.
import * as THREE from 'three'
import { soundAt } from '../../ui/audio/works.ts'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { clearGround } from '../../world/flora/api.ts'
import { openWheel } from '../../gather/wheel.ts'
import { buildPiece } from '../../shop/jewelry/model.ts'
import { decode, GEMS } from '../../shop/jewelry/spec.ts'
import { Batch, type P3, Place, rgb } from '../kit.ts'
import { uber, uberDouble } from '../material.ts'
import * as A from '../arch.ts'
import { annulus, bronze, carve, drum, GLASS, guard, living, PALE } from '../makers.ts'
import { burst, ease, forget, gaze, later, over, part } from '../mend.ts'
import { glows } from '../fx.ts'
import { found, state } from '../state.ts'
import { type Part, puzzle, use } from '../site.ts'
import { HEAD, MIRROR, RING, SALT, sea } from './saltings.ts'

const T = state.tally, TAU = 6.28318, NEED = 4, SAND = 3, HEAVE = 3
/** Stones that remember the sea. Until pearls are found on this shore, the two in the valley that are nearest to water. */
const SEA = new Set<string>(['pearl', 'seaglass', 'carnelian']), wet = (): Set<string> => GEMS.some(g => SEA.has(g)) ? SEA : new Set(['moonstone', 'aquamarine'])
const fits = (ctx: Ctx) => ctx.inventory.all().filter(i => i.id.startsWith('jw_') && !!decode(i.id)?.stones.some(s => wet().has(s)))
export const mirrorDone = () => found.has('work-tide')

export function tideMirror(ctx: Ctx) {
  const p = new Place(ctx, 'tidemirror', SALT.x + MIRROR.x, SALT.z + MIRROR.z, 8700, 900, 110), b = p.b, G = MIRROR.y, AX = 6.6, TOP = 1.05; p.fine = 2; b.push(0, G, 0)
  clearGround(p.ox, p.oz, 9.6)
  // ---- three round steps, the sea's sign in the middle one, a line of glass from the heart to the water
  for (const [i, r] of [9.4, 7.7, 6].entries()) { const y = .35 * (i + 1); drum(b, r, i ? y - 1.1 : -2.75, i ? 1.1 : 3.1, { depth: .8, course: .62, len: 1.7, moss: .3 }); annulus(b, i < 2 ? r - 2.3 : 0, r + .06, y, .32, { n: [40, 32, 18][i], moss: .32 }); p.disc(0, 0, r + .06, G + y) }
  // on the side of the drowned stair the ground lies low: steps up from the path, and round them no way in under the stones
  { const a = 3.83, r0 = 13.3, r1 = 9.35, y0 = p.h(Math.sin(a) * r0, Math.cos(a) * r0) - G, n = Math.max(4, Math.round((.35 - y0) / .19)), W = 1.9; b.push(0, 0, 0, a)
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = y0 + (.35 - y0) * (i + 1) / n; b.use('stone', PALE[(i * 5) % 6], { moss: .3 }); b.box(W * 2, 1.1, (r0 - r1) / n + .12, (b.r() - .5) * .04, y - .55, r0 + (r1 - r0) * t, (b.r() - .5) * .015, 0, 0, .05, .012) }
    p.deck(0, (r0 + r1) / 2, W, (r0 - r1) / 2 + .1, (_x, z) => G + y0 + (.35 - y0) * Math.min(1, Math.max(0, (r0 - z - (r0 + r1) / 2) / (r0 - r1))))
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = r0 - (i + .5) * (r0 - r1) / 3, y = y0 + (.35 - y0) * (i + 1) / 3 + .28; b.use('stone', PALE[(i * 3 + s + 1) % 6], { moss: .35 }); b.box(.5, 2, (r0 - r1) / 3 - .04, s * (W + .24), y - 1, z, 0, 0, 0, .07, .016); p.wall(s * (W + .24), z, .25, (r0 - r1) / 6, 0, -99, G + y) } b.pop()
    for (let i = 0; i < 64; i++) { const q = i / 64 * TAU, d = Math.abs(Math.atan2(Math.sin(q - a), Math.cos(q - a))); if (d < (W + .3) / 9.4 || p.h(Math.sin(q) * 9.8, Math.cos(q) * 9.8) > G - .2) continue; p.wall(Math.sin(q) * 9.15, Math.cos(q) * 9.15, .48, .3, q, -99, G + .3) } }
  // where the ground lies low: a rope along the lowest step, and one down either side of the stair
  { const a = 3.83, W = 1.9, r = 9.3, g = Math.asin((W - .02) / r), low = (q: number) => p.h(Math.sin(q) * 10, Math.cos(q) * 10) < G + .35 - .9; for (const s of [-1, 1]) { const run: P3[] = []; for (let q = g; q < 2.6; q += .09) { if (q > g + .3 && !low(a + s * q)) break; run.push([Math.sin(a + s * q) * r, G + .35, Math.cos(a + s * q) * r]) } const r0 = 13.3, y0 = p.h(Math.sin(a) * r0, Math.cos(a) * r0), foot: P3 = [Math.cos(a) * s * W + Math.sin(a) * r0, y0 + .1, Math.cos(a) * r0 - Math.sin(a) * s * W]; guard(p, [foot, ...run], { base: G }) } }
  annulus(b, 2.1, 3.1, TOP + .012, .1, { n: 24, cols: ['#8fa39a', '#9aaca2', '#86998f'], moss: .2 });
  const line = (q: Place, lit: boolean) => { q.b.use(lit ? 'glow' : 'plain', lit ? GLASS : '#2a565c', { em: lit ? 1 : 0, rough: .12, v: 0 }); const seg = (x: number, y: number, z: number, w: number, d: number) => q.b.box(w, .05, d, x, y, z, 0, 0, 0, .01); seg(0, TOP + .01, 4.35, .13, 3.2); seg(0, .7 + .01, 6.85, .13, 1.6); seg(0, .35 + .01, 8.55, .13, 1.6); seg(0, TOP + .01, 2.2, .13, 1.2); q.b.box(.13, .74, .05, 0, TOP + .3, 1.56, 0, 0, 0, .01); for (let i = 0; i < CN - 2; i++) { const c = crest(i); if (Math.abs(c.a) < .05) continue; q.b.push(c.x, c.y, c.d / 2 + .012, 0, 0, c.a); q.b.box(2 * CA / CN * CR - .07, .13, .05, 0, 0, 0, 0, 0, 0, .01); q.b.pop() } }
  // ---- the cradle: a crescent of stone, a moon lying on its back, with the mirror hung between its horns
  const CR = 5.05, CN = 25, CA = 2.32, crest = (i: number) => { const a = -CA + (i + .5) / CN * 2 * CA, k = Math.abs(a) / CA; return { a, th: 1.75 - 1.2 * Math.pow(k, 1.5), d: 2.3 - 1.35 * k, x: Math.sin(a) * CR, y: AX - Math.cos(a) * CR } }
  for (let i = 0; i < CN - 2; i++) { const q = crest(i); b.use('stone', PALE[(i * 5) % 6], { moss: .34 * (1 - Math.abs(q.a) / CA) + .07 }); b.push(q.x, q.y, 0, 0, 0, q.a); b.box(2 * CA / CN * (CR + q.th / 2) - .03, q.th, q.d, 0, 0, 0, (b.r() - .5) * .02, 0, 0, .07, .014); b.pop() }
  b.use('stone', '#cdbf9c', { moss: .4 }); b.box(4.6, .7, 3.1, 0, TOP + .3, 0, 0, 0, 0, .1, .02); b.box(3.2, .5, 2.7, 0, TOP + .82, 0, 0, 0, 0, .1, .02); p.wall(0, 0, 2.3, 1.55, 0, G, G + TOP + 1.05); for (const [x, w] of [[2.9, .8], [4.1, .6], [4.9, .6]]) for (const s of [-1, 1]) p.wall(s * x, 0, w, .95, 0, G + (x < 3 ? 1 : x < 4.5 ? 1.8 : 3.4), G + 9)
  for (const s of [-1, 1]) { b.push(s * 4.45, AX, 0, 0, 0, Math.PI / 2); bronze(b, .3); b.lathe([[0, -.3], [.62, -.3], [.68, -.2], [.68, .2], [.62, .3], [0, .3]], 0, 0, 0, 26); bronze(b, .8); b.lathe([[.2, -.36], [.34, -.36], [.34, .36], [.2, .36]], 0, 0, 0, 18); b.pop() }
  const dark = part(p, 8701, q => line(q, false)), lit = living(part(p, 8702, q => line(q, true)))
  // fallen things: the crown of one horn, a block, weed in the joints
   b.use('stone', '#cfc3a6', { moss: .5 }); b.box(1.05, .6, .95, 7.1, .98, -2.4, .7, .12, .1, .07, .02); b.box(.95, .5, .85, 8.6, .55, -1.1, 1.9, -.1, .16, .07, .02); p.solo(7.1, -2.4, .65, G, G + 1.25); p.solo(8.6, -1.1, .6, G, G + .8)
  b.pop()
  // ---- the arm: a dish of thirty-six silver panes in a bronze hoop, a stone moon behind it for a balance
  const DR = 4.02, dish = new THREE.Group(); dish.position.set(0, G + AX, 0); const Zp = (r: number) => r * r * .062, rings: [number, number, number][] = [[.75, 1.9, 8], [1.95, 2.95, 14], [3, 3.98, 14]]
  const pane = (q: Batch, r0: number, r1: number, a0: number, a1: number, flat = false) => { q.use('metal', '#eef4f2', { rough: .1, em: .07, v: .05 }); const n = 3, g = .02; const P = (r: number, a: number): P3 => [Math.sin(a) * r, Math.cos(a) * r, Zp(r)]; const cx = (r0 + r1) / 2, ca = (a0 + a1) / 2, o = flat ? P(cx, ca) : [0, 0, 0] as P3, V = (r: number, a: number, k = 0): P3 => { const v = P(r, a); return [v[0] - o[0], v[1] - o[1], v[2] - o[2] - k] }
    for (let i = 0; i < n; i++) { const t0 = a0 + g / cx + (a1 - a0 - 2 * g / cx) * i / n, t1 = a0 + g / cx + (a1 - a0 - 2 * g / cx) * (i + 1) / n; q.quad(V(r0 + g, t1), V(r0 + g, t0), V(r1 - g, t0), V(r1 - g, t1)); q.quad(V(r0 + g, t0, .05), V(r0 + g, t1, .05), V(r1 - g, t1, .05), V(r1 - g, t0, .05)) }
    bronze(q, .5); q.tube([V(r0 + g, a0 + g / cx), V(r1 - g, a0 + g / cx), V(r1 - g, ca), V(r1 - g, a1 - g / cx), V(r0 + g, a1 - g / cx), V(r0 + g, ca), V(r0 + g, a0 + g / cx)], .025, 5, false) }
  const gone = [[2, 3], [2, 4], [1, 9], [2, 11]] as const, isGone = (k: number, i: number) => gone.some(g => g[0] === k && g[1] === i), of = (k: number, i: number): [number, number, number, number] => { const [r0, r1, n] = rings[k]; return [r0, r1, i / n * TAU, (i + 1) / n * TAU] }
  const fb = new Batch(8703), circle = (q: Batch, r: number, z: number, w: number, n = 48) => q.tube(Array.from({ length: n + 1 }, (_, i) => [Math.sin(i / n * TAU) * r, Math.cos(i / n * TAU) * r, z] as P3), w, 7, false)
  bronze(fb, .1); circle(fb, DR + .06, Zp(DR), .13); circle(fb, 1.92, Zp(1.92) - .1, .06, 32); circle(fb, 2.98, Zp(2.98) - .1, .06, 40); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, P = (r: number, k: number): P3 => [Math.sin(a) * r, Math.cos(a) * r, Zp(r) - k]; bronze(fb, .1); fb.beam(P(.5, .16), P(2.3, .16), .08, .14); fb.beam(P(2.3, .16), P(DR, .1), .08, .12) }
  bronze(fb, .85); fb.push(0, 0, .02, 0, Math.PI / 2); fb.lathe([[0, -.3], [.5, -.3], [.78, -.1], [.78, .06], [.7, .12], [.3, .12], [.26, .3], [.12, .42], [0, .44]], 0, 0, 0, 30); fb.pop(); fb.push(0, 0, .46); carve(fb, 'water', .3, 'bronze', { w: .09 }); fb.pop(); for (const s of [-1, 1]) { bronze(fb, .3); fb.beam([s * 4.05, 0, .75], [s * 4.5, 0, 0], .3, .3); fb.beam([s * 4.05, 0, .9], [s * .5, 0, -.35], .16, .2) }
  // the balance: an arm behind, a moon at the end of it
  bronze(fb, .15); fb.beam([0, 0, -.2], [0, -.9, -2.9], .24, .3); fb.beam([-1.2, 0, 0], [0, -.75, -2.4], .12, .12); fb.beam([1.2, 0, 0], [0, -.75, -2.4], .12, .12); fb.use('stone', '#e4dfd0', { moss: .1, v: .02 }); fb.blob(.82, .82, .82, 0, -1.1, -3.5, { d: 10, amp: .03, f: 2 }); bronze(fb, .3); fb.push(0, -1.1, -3.5, 0, .3); circle(fb, .86, 0, .07, 32); fb.pop()
  const frame = fb.mesh(uber); dish.add(frame); const panes = new Batch(8704); rings.forEach(([, , n], k) => { for (let i = 0; i < n; i++) if (!isGone(k, i)) pane(panes, ...of(k, i)) }); dish.add(panes.mesh(uberDouble)); const back = gone.map(([k, i], j) => { const q = new Batch(8705 + j); pane(q, ...of(k, i)); const m = q.mesh(uberDouble); dish.add(m); return m }); p.attach(dish)
  // ---- the four that fell, each where the sea or somebody's good sense has put it
  const has = (i: number) => !!T['mi-p' + i], set = () => T['mi-set'] ?? 0, carried = () => [0, 1, 2, 3].filter(has).length - set()
  const lie: [x: number, y: number, z: number, yaw: number, tilt: number, where: string][] = [[-10.4, .25, 4.6, .5, -1.25, 'in the grass beside the round steps'], [RING.x - MIRROR.x + 13.4, RING.y - G + .2, RING.z - MIRROR.z - 3, 2, -1.1, 'in the sand outside the round wall'], [HEAD.x - MIRROR.x + 12.6, HEAD.y - G + .55, HEAD.z - MIRROR.z - 6.3, .9, -.25, 'up on the headland by the lighthouse, against the wall of the keeper\'s cottage'], SALT.x ? [-26, 0, -14, 1.2, -1.2, 'beside the path to the drowned stair'] : [-13.5, 0, -20.5, 1.2, -1.2, 'on the sand bar, where the sea put it down']]
  const land = lie.map(([x, y, z, yaw, tilt], i) => { const q = new Batch(8710 + i); pane(q, ...of(gone[i][0], gone[i][1]), true); const m = q.mesh(uberDouble), gy = i === 2 ? G + y : Math.max(p.h(x, z), G - 9) + .22; m.position.set(x, gy, z); m.rotation.set(tilt, yaw, .4 * i, 'YXZ'); p.attach(m)
    const pick = p.use(x, gy + .2, z, 1.7, () => has(i) ? null : 'Pick up the silver pane', () => { T['mi-p' + i] = 1; m.visible = false; ctx.audio.play('gem', { at: p.world(x, gy, z) }); ctx.ui.toast(`A pane of the great mirror. ${carried() + set()} of ${NEED}. The sky in it is a little ahead of the real one.`, { kind: 'good' }) }, 1.5); return { m, pick, x: p.ox + x, z: p.oz + z } })
  // ---- the hand: a golden wheel, up to its axle in blown sand
  b.push(0, G, 0); const HX = 3.35, HZ = 5.0; b.use('stone', '#cdbf9c', { moss: .2 }); b.box(.7, 1.5, .8, HX + .55, TOP + .72, HZ - .6, 0, 0, 0, .07, .015); p.wall(HX + .55, HZ - .6, .35, .4, 0, G, G + 2.6); b.pop()
  const wb = new Batch(8720); bronze(wb, .95); circle(wb, .86, 0, .06, 36); circle(wb, .3, 0, .05, 20); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; wb.beam([0, 0, 0], [Math.sin(a) * .86, Math.cos(a) * .86, 0], .06, .05); wb.beam([Math.sin(a) * .86, Math.cos(a) * .86, 0], [Math.sin(a) * 1.1, Math.cos(a) * 1.1, 0], .06, .06); wb.ball(.075, Math.sin(a) * 1.14, Math.cos(a) * 1.14, 0, 1, 2) } wb.push(0, 0, 0, 0, Math.PI / 2); wb.cyl(.13, .13, .5, 0, -.35, 0, 14); wb.pop()
  const wheel = wb.mesh(uber); wheel.position.set(HX + .55, G + TOP + 1.12, HZ - .1); p.attach(wheel)
  const sb = new Batch(8721); sb.use('plain', '#d9c79c', { rough: 1, v: .02 }); sb.blob(1.9, .95, 1.5, 0, 0, 0, { d: 12, amp: .05, f: 1.3, fn: v => { if (v.y < 0) v.y *= .1; v.y *= 1 - .3 * Math.abs(v.x) / 1.9 } }); const heap = sb.mesh(uber); heap.position.set(HX + .5, G + TOP - .04, HZ - .2); p.attach(heap)
  // ---- the heart: a stone bud before the dish, with a ring for a jewel
  b.push(0, G + TOP, 3.1); b.use('stone', '#d8cba9', { moss: .15 }); b.lathe([[0, 0], [.62, 0], [.66, .1], [.5, .2], [.34, .5], [.36, .78], [.56, .98], [.6, 1.06], [.52, 1.1], [0, 1.08]], 0, 0, 0, 28); p.solo(0, 0, .5, G + TOP - .1, G + TOP + 1.1); b.push(0, 1.13, 0, 0, -Math.PI / 2 + .5); bronze(b, .9); b.push(0, 0, 0); carve(b, 'water', .4, 'bronze', { w: .09 }); b.pop(); b.pop(); b.pop()
  const seat = new THREE.Group(); seat.position.set(0, G + TOP + 1.2, 3.1); p.attach(seat); let shown = ''
  const jewel = () => state.gems.tide ?? '', put = (id: string) => { state.gems.tide = id }
  const dress = () => { const id = jewel(); if (id === shown) return; shown = id; seat.clear(); if (!id) return; const s = decode(id); if (!s) return; const o = buildPiece(s), bx = new THREE.Box3().setFromObject(o), c = bx.getCenter(new THREE.Vector3()), k = .52 / Math.max(.01, bx.max.x - bx.min.x, bx.max.y - bx.min.y, bx.max.z - bx.min.z); o.position.sub(c); const w = new THREE.Group(); w.add(o); w.scale.setScalar(k); seat.add(w) }
  // ---- how far it has got
  const sand = () => T['mi-sand'] ?? 0, turned = () => T['mi-turn'] ?? 0, done = mirrorDone, ready = () => set() >= NEED && sand() >= SAND && !!jewel()
  const LOW = 1.28, UP = -.62 /* pitch of the dish: face down in shame, and up at the moon */; let pitch = done() ? UP : LOW + (UP - LOW) * turned() / HEAVE, busy = false, on = done() ? 1 : 0
  const show = () => { back.forEach((m, i) => { m.visible = i < set() }); land.forEach((l, i) => { l.m.visible = !has(i) }); const k = 1 - sand() / SAND; heap.visible = k > .02; heap.scale.set(.5 + .5 * k, Math.max(.01, k), .5 + .5 * k); dress() }
  show()
  const dishAt = (y = 0) => p.world(0, G + AX + y, 0), say = (s: string) => ctx.ui.toast(s)
  const panesUse = p.use(-.6, G + TOP + .6, 4, 3.4, () => carried() > 0 && !busy && !done() ? `Hand the mirror a pane, ${set() + 1} of ${NEED}` : null, () => { busy = true; const i = set(), m = back[i]; T['mi-set'] = i + 1; m.visible = true; const [r0, r1, a0, a1] = of(gone[i][0], gone[i][1]), r = (r0 + r1) / 2, a = (a0 + a1) / 2, from = new THREE.Vector3(-1.7, G + 2.4, 2.4), to = new THREE.Vector3(); ctx.audio.play('set', { at: dishAt(-2) })
    // it rises out of the paws by itself: the dish wants it back
    over(1.7, t => { const e = ease(t); dish.updateMatrix(); to.copy(from).sub(dish.position).applyQuaternion(dish.quaternion.clone().invert()).sub(new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, Zp(r))); m.position.copy(to).multiplyScalar(1 - e); m.rotation.z = (1 - e) * 2.2 }, () => { m.position.set(0, 0, 0); m.rotation.z = 0; busy = false; ctx.audio.play('gem', { at: dishAt(-1), pitch: .8 + i * .12 }); if (set() === NEED) say('Whole again. It shows the sand, being face down, and every shell in it twice.') }) }, 1)
  const dig = p.use(HX + .5, G + TOP + .5, HZ + .5, 1.8, () => sand() < SAND && !done() ? 'Dig the wheel out of the sand' : null, () => { T['mi-sand'] = sand() + 1; ctx.audio.play('dig', { at: p.world(HX, G + TOP, HZ) }); const v = p.world(HX + .5, G + TOP + .5, HZ); burst(ctx, v.x, v.y, v.z, { col: '#e2d2a6', n: 26, reach: 1.8, up: 1.4 }); const k0 = 1 - (sand() - 1) / SAND, k1 = 1 - sand() / SAND; over(.45, t => { const k = k0 + (k1 - k0) * t; heap.scale.set(.5 + .5 * k, Math.max(.01, k), .5 + .5 * k); heap.visible = k > .02 }) })
  const heart = p.use(0, G + TOP + .9, 3.7, 1.5, () => done() || busy ? null : jewel() ? 'Take the jewel back' : 'Look into the empty ring', () => {
    if (jewel()) { ctx.inventory.add(jewel(), 1, p.world(0, G + TOP + 1.2, 3.1)); put(''); dress(); return }
    const l = fits(ctx), names = [...wet()].filter(g => (GEMS as readonly string[]).includes(g)).map(g => g === 'seaglass' ? 'sea glass' : g).join(' or ')
    if (!l.length) { ctx.audio.play('ui-click'); say(`A ring for a jewel, and the sign of Water. It wants a jewel with ${names} in it, any form, any metal. You make one at a workbench: the box by your door, or your shop in the village.`); found.add('mi-asked'); return }
    openWheel(ctx, 'Into the heart of the mirror', l.map(i => ({ id: i.id, n: i.n, note: ctx.items.get(i.id).desc })), id => { if (!ctx.inventory.remove(id, 1)) return; put(id); dress(); ctx.audio.play('gem', { at: p.world(0, G + 2, 3.1) }); seat.scale.setScalar(.01); over(.5, t => seat.scale.setScalar(ease(t))); say('It sits as if the ring had been measured for it. Somewhere under the steps, something large takes a breath.') }) })
  const wake = () => { busy = true; found.add('work-tide'); ctx.audio.play('mirror-wake', { at: p.world(0, G + 5, 0) }); ctx.audio.quiet(9); const eye = p.world(-13, G + 7.5, 21), to = p.world(0, G + 5, 0); gaze(ctx, eye, to, 5.2, 50); lit.show(true); dark.show(false); over(3, t => { on = ease(t) }); later(5.4, () => { gaze(ctx, p.world(-16, G + 9, -9), new THREE.Vector3(SALT.x + RING.x + 8, 0, SALT.z + RING.z + 6), 6.4, 52, { after: true }); ctx.audio.play('sea-in', { at: p.world(0, 0, 30) }); sea.come(9) }); later(12, () => { busy = false; ctx.audio.play('discover'); say('The sea has remembered the way in. It will be going out again tonight, and that is the point of it.') }) }
  const turn = p.use(HX + .55, G + TOP + 1, HZ + .7, 1.7, () => busy || sand() < SAND ? null : done() ? sea.want === 'out' ? 'Call the sea in' : sea.want === 'in' ? 'Let the sea go as it likes' : 'Send the sea out' : 'Turn the great mirror', () => {
    const w0 = wheel.rotation.z; if (done()) { sea.want = sea.want === 'out' ? 'in' : sea.want === 'in' ? '' : 'out'; const g = sea.want === 'out' ? -.3 : sea.want === 'in' ? -.95 : UP, a = pitch; ctx.audio.play('set', { at: dishAt(-3), pitch: .5 }); over(2.6, t => { wheel.rotation.z = w0 + ease(t) * 2.4; pitch = a + (g - a) * ease(t) }); return }
    if (!ready()) { ctx.audio.play('set', { pitch: .5 }); over(.7, t => { wheel.rotation.z = w0 + Math.sin(t * Math.PI) * .16 }); say(set() < NEED ? `The wheel gives an inch and comes back. There are ${NEED - set()} black gaps in the mirror, and it knows.` : 'The wheel turns, and the mirror does not. The ring in the stone before it is empty.'); return }
    busy = true; const n = turned() + 1, a = pitch, z = LOW + (UP - LOW) * n / HEAVE; T['mi-turn'] = n; ctx.audio.play('set', { at: dishAt(-3), pitch: .4 }); over(2, t => { const e = ease(t); wheel.rotation.z = w0 + e * 2.7; pitch = a + (z - a) * e }, () => { busy = false; ctx.audio.play('set', { at: dishAt(-3) }); if (n >= HEAVE) wake() }) })
  // ---- light: a sheen that goes round the rim by day; at night a road of moonlight from the dish to the sea
  const M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 } }, vertexShader: 'varying float vL; varying vec3 vN2, vV; void main(){ vL = uv.y; vec4 e = modelViewMatrix*vec4(position,1.); vN2 = normalize(normalMatrix*normal); vV = normalize(-e.xyz); gl_Position = projectionMatrix*e; }', fragmentShader: 'varying float vL; varying vec3 vN2, vV; uniform float uK; void main(){ float f = pow(abs(dot(normalize(vN2), vV)), 1.5); gl_FragColor = vec4(vec3(.62,.86,1.)*f*(.12 + .88*vL*vL)*uK, 1.); }' })
  const LB = 78, road = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 10, LB, 28, 1, true).translate(0, -LB / 2, 0).rotateX(-Math.PI / 2), M); road.position.set(0, G + AX, 0); road.rotation.x = .1; road.castShadow = false; p.attach(road)
  const halo = glows(6), WINK = rgb('#fff6da'), C = rgb('#a9ecff'), D = rgb('#54d6d8'); p.attach(halo.mesh); halo.mesh.visible = true
  let was = done(); lit.show(was); dark.show(!was)
  p.movers.push((c, dt) => { dish.rotation.x = pitch + (done() ? Math.sin(c.time * .1) * .02 : 0); seat.rotation.y += dt * (jewel() ? .5 : 0); seat.position.y = G + TOP + 1.42 + Math.sin(c.time * 1.2) * .03 * (done() ? 1 : .2)
    if (was !== done()) { was = done(); if (!was) { on = 0; pitch = LOW } else if (!busy) { on = 1; pitch = UP } lit.show(was); dark.show(!was); show() } else if (jewel() !== shown) dress()
    M.uniforms.uK.value = on * (.05 + .3 * c.clock.night); road.visible = on > .01; halo.set(0, 0, G + AX, 0, 3.6, C, on * (.06 + .3 * c.clock.night)); halo.set(1, 0, G + TOP + 1.42, 3.1, 1, D, jewel() ? .2 + on * .35 : 0)
    // a pane that lies about catches the sun every few seconds, and can be seen from afar
    land.forEach((l, i) => { const k = has(i) ? 0 : Math.pow(Math.max(0, Math.sin(c.time * 1.1 + i * 1.7)), 14); halo.set(2 + i, l.m.position.x, l.m.position.y + .35, l.m.position.z, 1.2 + k * 1.8, WINK, k * (.75 - .45 * c.clock.night)) }); halo.flush() })
  // ---- what to do next, for whoever stands about
  const nearest = () => land.findIndex((_, i) => !has(i)), go = undefined
  const parts: Part[] = [
    use(panesUse, () => carried() > 0, () => `You carry ${carried() === 1 ? 'a pane' : carried() + ' panes'} of the mirror. Go up the steps to the front of the mirror and hand it up.`),
    use(dig, () => sand() < SAND, 'The golden wheel on the right is stuck in blown sand. Dig it out.'),
    ...land.map((l, i) => ({ ...use(l.pick, () => !has(i) && nearest() === i && carried() < 1, `The mirror has black gaps where panes fell out. One lies ${lie[i][5]}.`), go })),
    { ...use(heart, () => set() >= NEED && sand() >= SAND && !jewel(), () => fits(ctx).length ? 'The ring in the stone before the mirror is empty. You have a jewel that fits: set it in.' : `The ring in the stone before the mirror is empty. Make a jewel with ${[...wet()].join(' or ')} in it, at the box by your door or at the bench of your shop, and bring it here.`), go },
    use(turn, () => ready() && !done(), 'All is in place. Turn the golden wheel until the mirror looks at the sky.'),
  ]
  puzzle({ id: 'tidemirror', lead: 'p-tidemirror', x: p.ox, z: p.oz, r: 15, from: () => p.world(-7, G + 4.4, 17), to: () => dishAt(-.6), done, over: done, key: () => set() * 100 + carried() * 1000 + sand() * 10 + turned() + +!!jewel(), parts }, 'The Tide Mirror', () => {
    const i = nearest(); return [
      { text: 'Bring back the fallen panes', count: `${carried() + set()} of ${NEED}`, done: carried() + set() >= NEED, at: i < 0 ? null : { x: land[i].x, z: land[i].z, r: 9, look: { say: `A bright pane of mirror ${lie[i][5].split(',')[0]}` } } }, { text: 'Hand them up to the mirror', count: `${set()} of ${NEED}`, done: set() >= NEED, at: { x: p.ox, z: p.oz } },
      { text: 'Dig out the golden wheel', done: sand() >= SAND, at: { x: p.ox + HX, z: p.oz + HZ } }, { text: 'Set a jewel of your own in its heart', done: !!jewel(), at: { x: p.ox, z: p.oz + 3 } }, { text: 'Turn the mirror to the sky', done: done(), at: { x: p.ox + HX, z: p.oz + HZ } }] })
  dev({ group: 'Valley', label: 'The Tide Mirror', find: 'work saltings sea moon jewel pane', state: () => done() ? `Awake, sea ${sea.want || 'as it likes'}` : `${set()} panes set, ${carried()} carried, sand ${sand()} of ${SAND}, ${jewel() ? 'jewel in' : 'no jewel'}`, actions: { Go: c => c.player.teleport(p.ox - 5, p.oz + 12, Math.PI - .3), 'All panes in hand': () => { for (let i = 0; i < NEED; i++) T['mi-p' + i] = 1; show() }, 'Ready to turn': () => { for (let i = 0; i < NEED; i++) T['mi-p' + i] = 1; T['mi-set'] = NEED; T['mi-sand'] = SAND; put(`jw_brooch_silver_${[...wet()][0]}_wave_2`); show() }, Break: () => { forget('mi-'); found.delete('work-tide'); put(''); sea.reset(); pitch = LOW; on = 0; show() } } })
  soundAt('tide-mirror', [[p.ox, G + 5, p.oz]], () => found.has('work-tide') && on > .5)
  p.finish()
}
