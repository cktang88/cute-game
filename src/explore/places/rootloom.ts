// The Root Loom, the Work of Elderwood: a bronze hoop held by two living trees, strung with seven roots like a harp. It draws water out of the deep ground and hands it to every tree there is.
import * as THREE from 'three'
import { soundAt } from '../../ui/audio/works.ts'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { clearGround } from '../../world/flora/api.ts'
import { openWheel } from '../../gather/wheel.ts'
import { buildPiece } from '../../shop/jewelry/model.ts'
import { decode, GEMS } from '../../shop/jewelry/spec.ts'
import { Batch, type P3, Place, rgb } from '../kit.ts'
import { L, uber } from '../material.ts'
import * as A from '../arch.ts'
import { annulus, bronze, carve, drum, GLASS, living, PALE, studs } from '../makers.ts'
import { ease, forget, gaze, later, over, part } from '../mend.ts'
import { glows } from '../fx.ts'
import { found, state } from '../state.ts'
import { puzzle, use } from '../site.ts'
import { ELDER, LOOM } from './elderwood.ts'

const T = state.tally, TAU = 6.28318, N = 7, TURNS = 3, START = [2, 0, 4, 1, 6, 3, 5]
/** Stones that were alive once, or look it. */
const GREEN = new Set<string>(['amber', 'malachite', 'jade', 'emerald'])
const fits = (ctx: Ctx) => ctx.inventory.all().filter(i => i.id.startsWith('jw_') && !!decode(i.id)?.stones.some(s => GREEN.has(s)))
export const loomDone = () => found.has('work-loom')

export function rootLoom(ctx: Ctx) {
  const p = new Place(ctx, 'rootloom', ELDER.x + LOOM.x, ELDER.z + LOOM.z, 9400, 900, 120), b = p.b, G = LOOM.y, CY = 5.6, HB = -.42, R = 4.5, TOP = .7; p.fine = 1.8; b.push(0, G, 0)
  clearGround(p.ox, p.oz, 8.8)
  // ---- two round steps, and a pool behind that never quite dries
  for (const [i, r] of [8.6, 6.8].entries()) { const y = .35 * (i + 1); drum(b, r, y - 1.1, 1.1, { depth: .8, course: .6, len: 1.6, moss: .5 }); annulus(b, i ? 0 : 6.2, r + .06, y, .32, { n: i ? 22 : 36, moss: .5 }); p.disc(0, 0, r + .06, G + y) }
  drum(b, 2, TOP - .1, .62, { depth: .4, course: .3, len: .8, moss: .5, tide: .35 }); b.pop(); b.push(0, G, 0)
  // ---- the posts: two trees that were asked to stand here, and grew round what they hold
  for (const s of [-1, 1]) { const X = s * 6.1; b.use('wood', s > 0 ? '#6f4d3a' : '#69493a', { moss: .5 }); b.push(X, 0, 0, s); b.lathe([[2.5, -1], [1.95, .5], [1.5, 2], [1.36, 5], [1.3, 9], [1.05, 17], [.55, 27]], 0, 0, 0, 22, .1); b.pop(); p.solid(X, 0, 1.7, G - 3, G + 30)
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + s * .3, r = 3.4 + (k * 37 % 10) * .16; if (Math.abs(Math.cos(a)) < .5 && Math.sin(a) * s < 0) continue; b.tube([[X + Math.sin(a) * 1, 2.6, Math.cos(a) * 1], [X + Math.sin(a) * 1.9, 1.05, Math.cos(a) * 1.9], [X + Math.sin(a + .2) * r, .62, Math.cos(a + .2) * r], [X + Math.sin(a + .35) * (r + 1.6), -.3, Math.cos(a + .35) * (r + 1.6)]], t => .55 * (1 - t * .75), 8) }
    // fingers of wood round the hoop
    for (const [y, l] of [[CY + 1.6, 1], [CY - 1.2, 1.1], [CY + .2, .8]] as const) { const hx = s * Math.sqrt(R * R - (y - CY) ** 2); b.tube([[X, y - .7, .5], [X - s * .9, y - .1, .62 * l], [hx - s * .1, y + .15, .1], [hx - s * .36, y + .1, -.2], [hx, y - .15, -.86], [X - s * .4, y - .5, -.9]], t => .34 - Math.abs(t - .5) * .12 - t * .1, 8) }
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + .4, Y = 17 + k * 1.3, r = 6.4 * (1.25 - k * .1); b.tube([[X, Y - 3, 0], [X + Math.sin(a) * r * .5, Y - .6, Math.cos(a) * r * .5], [X + Math.sin(a) * r, Y + .8, Math.cos(a) * r]], t => .42 - t * .3, 7); A.clump(p, X + Math.sin(a) * r * .9, Y + 1.6, Math.cos(a) * r * .9, r * .62, 2, 34, 2.3, L.broad, '#234d36', '#7aa84e') } }
  // ---- the hoop, with glass let into it, and the sign at its height
  const hoop = (r: number, w: number, z: number, a0 = 0, a1 = TAU): P3[] => { void w; return Array.from({ length: 57 }, (_, i) => { const a = a0 + (a1 - a0) * i / 56; return [Math.sin(a) * r, CY + Math.cos(a) * r, z] as P3 }) }
  bronze(b, .15); b.tube(hoop(R, .24, HB), .24, 10, false); bronze(b, .8); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; b.push(Math.sin(a) * R, CY + Math.cos(a) * R, HB, 0, 0, -a); b.box(.1, .54, .54, 0, 0, 0, 0, 0, 0, .02); b.pop() }
  b.push(0, CY + R + .62, HB); bronze(b, .3); b.push(0, 0, 0, 0, Math.PI / 2); b.lathe([[0, -.14], [.78, -.14], [.84, -.08], [.84, .08], [.78, .14], [0, .14]], 0, 0, 0, 32); b.pop(); b.push(0, 0, .16); carve(b, 'seed', .62, 'bronze', { w: .085 }); b.pop(); b.pop()
  const glass = (q: Batch, lit: boolean) => { q.use(lit ? 'glow' : 'plain', lit ? GLASS : '#2a565c', { em: lit ? 1 : 0, rough: .12, v: 0 }); q.push(); q.tube(hoop(R, 0, HB + .235, .22, TAU - .22), .05, 6, false); for (const s of [-1, 1]) for (let k = 0; k < 2; k++) q.tube(Array.from({ length: 41 }, (_, i) => { const t = i / 40, a = k * Math.PI + t * 7.5, r = 1.4 - t * .32; return [s * 6.1 + Math.sin(a) * r * 1.02, .9 + t * 16, Math.cos(a) * r * 1.02] as P3 }), .06, 5); q.pop() }
  const dark = part(p, 9401, q => glass(q.b, false)), lit = living(part(p, 9402, q => glass(q.b, true)))
  // ---- the bar the roots are tied to, a bronze peg each, one to seven studs
  const px = (i: number) => (i - 3) * 1, BY = 1.55, tx = (i: number) => (i - 3) * 1.12, ty = (i: number) => CY + Math.sqrt(R * R - tx(i) ** 2) - .2
  b.use('stone', PALE[2], { moss: .25 }); b.box(7.3, .42, .72, 0, BY - .3, 0, 0, 0, 0, .1, .012); for (const s of [-1, 0, 1]) { b.use('stone', PALE[(s + 4) % 6], { moss: .4 }); b.box(.8, .7, .9, s * 2.9, TOP + .28, 0, 0, 0, 0, .08, .02) } p.wall(0, 0, 3.65, .4, 0, G - 1, G + BY - .05)
  for (let i = 0; i < N; i++) { b.push(px(i), BY - .09, 0); bronze(b, .9); b.lathe([[0, 0], [.17, 0], [.17, .05], [.09, .1], [.08, .3], [.15, .36], [.15, .42], [0, .46]], 0, 0, 0, 16); b.push(0, -.16, .365); studs(b, i + 1, .085, .026); b.pop(); b.pop() }
  // ---- the hand
  const HX = 4.6, HZ = 3.9; b.use('stone', '#cdbf9c', { moss: .3 }); b.box(.7, 1.45, .8, HX, TOP + .7, HZ - .55, 0, 0, 0, .07, .015); p.wall(HX, HZ - .55, .35, .4, 0, G, G + 2.2)
  const wb = new Batch(9410); bronze(wb, .95); wb.tube(Array.from({ length: 37 }, (_, i) => [Math.sin(i / 36 * TAU) * .8, Math.cos(i / 36 * TAU) * .8, 0] as P3), .06, 7, false); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; wb.beam([0, 0, 0], [Math.sin(a) * 1.02, Math.cos(a) * 1.02, 0], .06, .055); wb.ball(.075, Math.sin(a) * 1.06, Math.cos(a) * 1.06, 0, 1, 2) } wb.push(0, 0, 0, 0, Math.PI / 2); wb.cyl(.14, .14, .45, 0, -.35, 0, 14); wb.pop(); const wheel = wb.mesh(uber); wheel.position.set(HX, G + TOP + 1.05, HZ); p.attach(wheel)
  // ---- the heart rides in the shuttle, a little bronze boat on a stand
  const SX = -4.6, SZ = 3.9, rest = new THREE.Vector3(SX, G + TOP + 1.12, SZ); b.use('stone', '#d8cba9', { moss: .2 }); b.lathe([[0, 0], [.6, 0], [.64, .1], [.46, .2], [.3, .5], [.34, .74], [.5, .86], [0, .88]], SX, TOP, SZ, 26); p.solo(SX, SZ, .5, G + TOP - .1, G + TOP + .95); b.pop()
  const sb = new Batch(9420); bronze(sb, .7); sb.blob(1.15, .24, .36, 0, 0, 0, { d: 12, amp: 0, fn: v => { const k = Math.abs(v.x) / 1.15; v.z *= 1 - .75 * k * k; v.y = v.y * (1 - .5 * k) + .34 * k ** 3; if (v.y > .02 && k < .5) v.y = .02 } }); bronze(sb, .95); sb.push(0, .1, 0, 0, -Math.PI / 2 + .6); carve(sb, 'seed', .26, 'bronze', { w: .1 }); sb.pop(); for (const s of [-1, 1]) sb.ball(.07, s * 1.14, .33, 0, 1, 2)
  const shuttle = new THREE.Group(); shuttle.add(sb.mesh(uber)); shuttle.position.copy(rest); p.attach(shuttle); const seat = new THREE.Group(); seat.position.y = .42; shuttle.add(seat); let shown = ''
  const jewel = () => state.gems.root ?? '', dress = () => { const id = jewel(); if (id === shown) return; shown = id; seat.clear(); const s = id && decode(id); if (!s) return; const o = buildPiece(s), bx = new THREE.Box3().setFromObject(o), c = bx.getCenter(new THREE.Vector3()), k = .46 / Math.max(.01, bx.max.x - bx.min.x, bx.max.y - bx.min.y, bx.max.z - bx.min.z), w = new THREE.Group(); o.position.sub(c); w.add(o); w.scale.setScalar(k); seat.add(w) }
  // ---- the seven roots. perm[k]: which root is tied to peg k
  const perm = () => { const v = T['lo-perm']; if (v === undefined) return START.slice(); const o: number[] = []; for (let i = 0, q = v; i < N; i++) { o.push(q % 7); q = Math.floor(q / 7) } return o }, keep = (o: number[]) => { let v = 0; for (let i = N; i--;) v = v * 7 + o[i]; T['lo-perm'] = v }, straight = () => perm().every((r, k) => r === k), home = (r: number) => perm()[r] === r
  const SEG = 22, RAD = 7, at = Array.from({ length: N }, (_, r) => perm().indexOf(r)) as number[], glow = new Float32Array(N), pluck = new Float32Array(N).fill(9)
  const roots = Array.from({ length: N }, (_, r) => { const g = new THREE.BufferGeometry(), I: number[] = []; for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) { const a = i * RAD + j, c = i * RAD + (j + 1) % RAD; I.push(a, a + RAD, c, c, a + RAD, c + RAD) } g.setIndex(I); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * RAD * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((SEG + 1) * RAD * 3), 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: ['#8a674a', '#7a5a42', '#94704e'][r % 3], roughness: .8, emissive: GLASS, emissiveIntensity: 0 })); m.castShadow = true; m.frustumCulled = false; p.attach(m); return m })
  const lie = (r: number, t: number, wob: number): [number, number, number] => { const k = at[r], off = Math.min(1, Math.abs(k - r)), x0 = tx(r), x1 = px(k), s = t * t * (3 - 2 * t), y = ty(r) + (BY + .1 - ty(r)) * t, belly = Math.sin(t * Math.PI); return [x0 + (x1 - x0) * (off > .001 ? s : t) + belly * (off * .22 * Math.sin(t * 9 + r * 2) + wob), G + y, (HB + .1) * (1 - s) + belly * ((r % 2 ? .2 : -.2) * (r % 3 + 1) * .5 * off + off * .12 * Math.cos(t * 8 + r))] }
  const draw = (r: number, wob = 0) => { const g = roots[r].geometry, P = g.attributes.position.array as Float32Array, Q = g.attributes.normal.array as Float32Array; for (let i = 0; i <= SEG; i++) { const t = i / SEG, a = lie(r, t, wob * Math.sin(t * Math.PI * 2 + .5)), c = lie(r, Math.min(1, t + .02), wob), d = lie(r, Math.max(0, t - .02), wob), X = c[0] - d[0], Y = c[1] - d[1], l = Math.hypot(X, Y) || 1, w = .12 - .045 * t + .02 * Math.sin(t * 21 + r * 3); for (let j = 0; j < RAD; j++) { const q = j / RAD * TAU, n = Math.cos(q), z = Math.sin(q), k = (i * RAD + j) * 3; Q[k] = -Y / l * n; Q[k + 1] = X / l * n; Q[k + 2] = z; P[k] = a[0] + Q[k] * w; P[k + 1] = a[1] + Q[k + 1] * w; P[k + 2] = a[2] + z * w } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true }
  for (let r = 0; r < N; r++) draw(r)
  const note = (r: number, loud = 1) => { pluck[r] = 0; ctx.audio.play('pluck', { at: p.world(tx(r), G + 4, 0), pitch: [.5, .5625, .625, .75, .8333, 1, 1.125][r], volume: loud }) }
  let busy = false; const turned = () => T['lo-turn'] ?? 0, done = loomDone
  const swaps = Array.from({ length: N - 1 }, (_, k) => p.use(px(k) + .5, G + BY, .5, 1.35, () => busy || done() || straight() ? null : 'Let these two roots change places', () => {
    busy = true; const o = perm(), [u, v] = [o[k], o[k + 1]]; o[k] = v; o[k + 1] = u; keep(o); ctx.audio.play('set', { at: p.world(px(k) + .5, G + BY, 0), pitch: 1.1 })
    over(.62, t => { const e = ease(t); at[u] = k + e; at[v] = k + 1 - e; draw(u); draw(v) }, () => { busy = false; at[u] = k + 1; at[v] = k; draw(u); draw(v); for (const [r, h] of [[u, k + 1], [v, k]]) if (r === h) note(r); if (straight()) { later(.5, () => { for (let r = 0; r < N; r++) later(r * .16, () => note(r)) }); ctx.ui.toast('Seven roots, side by side. The whole hoop hums, too low to hear, and your feet notice.', { kind: 'good' }) } }) }))
  const heart = p.use(SX, G + TOP + 1, SZ + .3, 1.6, () => done() || busy || turned() > 0 ? null : jewel() ? 'Take the jewel back' : 'Look into the little boat', () => {
    if (jewel()) { ctx.inventory.add(jewel(), 1, p.world(SX, G + TOP + 1.4, SZ)); delete state.gems.root; dress(); return }
    const l = fits(ctx), names = [...GREEN].filter(g => (GEMS as readonly string[]).includes(g)).join(', ').replace(/, ([^,]*)$/, ' or $1')
    if (!l.length) { ctx.audio.play('ui-click'); ctx.ui.toast(`A shuttle in the shape of a boat, and a ring in it with the sign of Seed. It wants a piece from your own bench with ${names} in it: any form, any metal.`); return }
    openWheel(ctx, 'Into the shuttle', l.map(i => ({ id: i.id, n: i.n, note: ctx.items.get(i.id).desc })), id => { if (!ctx.inventory.remove(id, 1)) return; state.gems.root = id; dress(); ctx.audio.play('gem', { at: p.world(SX, G + 2, SZ) }); over(.5, t => seat.scale.setScalar(Math.max(.01, ease(t)))); ctx.ui.toast('The little boat lifts a finger\'s width off the stone, and stays there.') }) })
  // the shuttle's way: up from its stand, then across before the threads and back
  const railY = G + 3.5, side = (n: number) => n % 2 ? 1 : -1, way = (n: number, t: number) => { const x0 = n === 0 ? SX : side(n - 1 + 1) * -3.6, v = new THREE.Vector3(); if (n === 0) { const e = ease(Math.min(1, t * 2)); v.set(SX + (-3.6 - SX) * e, rest.y + (railY - rest.y) * e, SZ + (.75 - SZ) * e); if (t > .5) v.x = -3.6 + 7.2 * ease((t - .5) * 2) } else v.set((n % 2 ? 1 : -1) * (3.6 - 7.2 * ease(t)), railY + n * .55 * 0, .75); void x0; return v }
  const wake = () => { busy = true; found.add('work-loom'); ctx.audio.play('solved'); lit.show(true); dark.show(false); gaze(ctx, p.world(-4, G + 3.4, 19), p.world(0, G + 8, 0), 6, 56); for (let r = 0; r < N; r++) later(.3 + r * .3, () => note(r)); over(4, t => { on = ease(t) }); later(7, () => { busy = false; ctx.audio.play('discover'); ctx.ui.toast('Water goes up. You can hear it, in every trunk, like rain the wrong way round. Somewhere to the east a very old tree has noticed.') }) }
  const turn = p.use(HX, G + TOP + 1, HZ + .5, 1.7, () => busy ? null : done() ? 'Play the loom' : 'Turn the golden wheel', () => { const w0 = wheel.rotation.z
    if (done()) { busy = true; over(1.6, t => { wheel.rotation.z = w0 + ease(t) * 1.8 }, () => { busy = false }); const o = [0, 2, 4, 5, 4, 2, 1, 0]; o.forEach((r, i) => later(i * .2, () => note(r))); return }
    if (!straight() || !jewel()) { ctx.audio.play('set', { pitch: .5 }); over(.7, t => { wheel.rotation.z = w0 + Math.sin(t * Math.PI) * .16 }); ctx.ui.toast(!straight() ? 'It gives an inch and springs back. A shuttle cannot cross a knot.' : 'The wheel turns and the little boat rocks on its stand. The ring in it is empty.'); return }
    busy = true; const n = turned(); T['lo-turn'] = n + 1; ctx.audio.play('set', { at: p.world(HX, G + 1, HZ), pitch: .45 }); let last = -1
    over(n ? 2 : 2.8, t => { wheel.rotation.z = w0 + ease(t) * 2.7; shuttle.position.copy(way(n, t)); if (n || t > .5) { const r = Math.round(shuttle.position.x / 1.12 + 3); if (r !== last && r >= 0 && r < N) { last = r; glow[r] = Math.max(glow[r], (n + 1) / TURNS); note(r, .8) } } }, () => { busy = false; if (n + 1 >= TURNS) wake() }) })
  // ---- light
  let on = done() ? 1 : 0, was = done(); lit.show(was); dark.show(!was); const DROPS = 36, halo = glows(DROPS + 2), C = rgb('#8ff0ee'), W = rgb('#ffe2a0'); p.attach(halo.mesh); halo.mesh.visible = true
  const settle = () => { const o = perm(); for (let r = 0; r < N; r++) { at[r] = o.indexOf(r); draw(r); glow[r] = done() ? 1 : home(r) ? 0 : 0 } shuttle.position.copy(turned() ? way(Math.min(TURNS, turned()) - 1, 1) : rest); dress() }; settle()
  let sig = ''; const mark = () => `${T['lo-perm']}|${turned()}|${jewel()}|${done()}`
  p.movers.push((c, dt) => { const m = mark(); if (m !== sig && !busy) { sig = m; settle(); if (was !== done()) { was = done(); lit.show(was); dark.show(!was); on = was ? 1 : 0 } }
    if (c.quality !== 'low' || on) for (let r = 0; r < N; r++) if (pluck[r] < 1.6) { pluck[r] += dt; draw(r, pluck[r] < 1.6 ? .07 * Math.exp(-pluck[r] * 2.6) * Math.sin(pluck[r] * 42) : 0) }
    for (let r = 0; r < N; r++) (roots[r].material as THREE.MeshStandardMaterial).emissiveIntensity = glow[r] * (.35 + .5 * c.clock.night) + (pluck[r] < 1.6 ? .5 * Math.exp(-pluck[r] * 2) : 0)
    seat.rotation.y += dt * .5; if (jewel()) shuttle.position.y += Math.sin(c.time * 1.3) * .0006
    for (let i = 0; i < DROPS; i++) { const t = (c.time * .11 + i * .618) % 1; if (i < 14) { const r = i % N, q = lie(r, 1 - t, 0); halo.set(i, q[0], q[1], q[2] + .1, .34, C, on * .8 * Math.sin(t * Math.PI)) } else { const s = i % 2 ? 1 : -1, a = (i % 4 > 1 ? Math.PI : 0) + t * 7.5, rr = 1.5 - t * .32; halo.set(i, s * 6.1 + Math.sin(a) * rr, G + .9 + t * 16, Math.cos(a) * rr, .5, C, on * .75 * Math.sin(t * Math.PI)) } }
    halo.set(DROPS, 0, G + TOP + .4, 0, 3.4, C, on * (.05 + .22 * c.clock.night)); halo.set(DROPS + 1, shuttle.position.x, shuttle.position.y + .4, shuttle.position.z, .9, W, jewel() ? .22 + on * .2 : 0); halo.flush() })
  // ---- what to do next
  const worst = () => { const o = perm(); for (let k = 0; k < N - 1; k++) if (o[k] > o[k + 1]) return k; return -1 }
  puzzle({ id: 'rootloom', lead: 'p-rootloom', x: p.ox, z: p.oz, r: 14, from: () => p.world(3, G + 3.2, 14), to: () => p.world(0, G + 5.4, 0), done, over: done, key: () => (T['lo-perm'] ?? -1) * 10 + turned() + (jewel() ? .5 : 0), parts: [
    ...swaps.map((s, k) => use(s, () => !straight() && worst() === k, 'Seven roots come down from the hoop, and some cross. Let two neighbours change places wherever they cross, until all seven hang straight.')),
    { ...use(heart, () => straight() && !jewel(), () => fits(ctx).length ? 'The little boat on the stand has an empty ring. You have a jewel that fits: set it in.' : 'The little boat on the stand has an empty ring. Make a piece at your workbench with amber, jade or emerald in it, and bring it here.'), go: undefined },
    use(turn, () => straight() && !!jewel() && !done(), 'All is in place. Turn the golden wheel, and the boat crosses the roots. Three times.')] }, 'The Root Loom', () => [
    { text: 'Untangle the seven roots', count: `${perm().filter((r, k) => r === k).length} of ${N}`, done: straight(), at: { x: p.ox, z: p.oz } }, { text: 'Set a jewel of your own in the little boat', done: !!jewel(), at: { x: p.ox + SX, z: p.oz + SZ } }, { text: 'Turn the golden wheel', count: `${turned()} of ${TURNS}`, done: done(), at: { x: p.ox + HX, z: p.oz + HZ } }])
  dev({ group: 'Valley', label: 'The Root Loom', find: 'work elderwood harp jewel untangle', state: () => done() ? 'Awake' : `${perm().filter((r, k) => r === k).length} of 7 straight, ${jewel() ? 'jewel in' : 'no jewel'}, ${turned()} turns`, actions: { Go: c => c.player.teleport(p.ox, p.oz + 11, Math.PI), Untangle: () => keep([0, 1, 2, 3, 4, 5, 6]), 'Ready to turn': () => { keep([0, 1, 2, 3, 4, 5, 6]); state.gems.root = 'jw_brooch_gold_amber_leaf_2' }, Break: () => { forget('lo-'); found.delete('work-loom'); delete state.gems.root; glow.fill(0) } } })
  soundAt('root-loom', [[p.ox, G + 5, p.oz]], () => found.has('work-loom'))
  p.finish()
}
