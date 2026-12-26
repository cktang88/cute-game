/** The Chalk Hare on the downs. A turf plough stands by its hind foot: walk with it, and the turf comes up in one long roll ahead of you and leaves the chalk white behind. Full rolls go down the hill by themselves.
 *  Nothing counts, nothing runs out, and it stays as you leave it. When the hare is bare, a flint lies by its forepaw that would do for an eye. The figure itself, and its saving: src/world/wide/giant.ts */
import * as THREE from 'three'
import type { Carry, Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { quiet } from '../core/interact.ts'
import { leads } from '../core/leads.ts'
import { settings } from '../core/settings.ts'
import { Batch, spline } from '../explore/kit.ts'
import { uber, uberDouble } from '../explore/material.ts'
import { burst } from '../explore/mend.ts'
import { tone } from '../explore/sound.ts'
import { clearGround } from '../world/flora/api.ts'
import { clearGiant, EYE, eyeIn, giantAt, giantCleared, giantDone, giantParts, giantPlace, setEye } from '../world/wide/giant.ts'
import { wideHeight, wideReady } from '../world/wide/ground.ts'
import { bar } from './bar.ts'
import { still } from './still.ts'
import { bird } from './hush.ts'

const V = () => new THREE.Vector3(), sm = THREE.MathUtils.smoothstep, cl = THREE.MathUtils.clamp, UP = new THREE.Vector3(0, 1, 0)
const [PX, PZ] = giantPlace(-19.5, -18), [FX, FZ] = giantPlace(30, -6.5)
/** where the plough stands, what has been said, how far one has got with the end */
const SAVE = { x: PX, z: PZ, yaw: 0, said: [] as string[], met: false }
const S = { on: false, t: 9, what: '' as '' | 'plough' | 'stone', v: 0, r: 0, work: 0, sweep: -1, view: 0, cut: 0, /** seconds since the blade last found turf */ dry: 0 }
const CUT = 0.95, FULL = 0.4, WIDE = 1.35
interface Roll { g: THREE.Group; r: number; v: THREE.Vector3; spin: number; t: number; dir: number }
let plough: THREE.Mesh | null = null, turf: THREE.Mesh, stone: THREE.Mesh | null = null, rim: THREE.Mesh | null = null, flag: THREE.Group | null = null, ready = false; const rolls: Roll[] = [], sp = V(), hl = V(), hr = V(), eye = V(), q = V(), at = V().set(0, -99, 0), stoneAt = V().set(0, -99, 0)
const g = (x: number, z: number) => wideHeight(x, z)
/** The fall of the ground here: downhill, and how steep. */
function fall(x: number, z: number, o: THREE.Vector3) { const e = 0.8; return o.set(g(x - e, z) - g(x + e, z), 0, g(x, z - e) - g(x, z + e)).multiplyScalar(1 / (2 * e)) }
const bareEnough = () => giantDone() > 0.995 || SAVE.said.includes('all')

/** A roll of turf, one metre across the unit: green outside, a snail of earth at each end. */
function rollGeo() {
  const b = new Batch(9300), N = 26; for (let i = 0; i < N; i++) { const a = i / N * 6.283, z = (i + 1) / N * 6.283, k = (t: number) => 1 + 0.05 * Math.sin(t * 5) + 0.04 * Math.sin(t * 9 + 1), p = (t: number, x: number) => [x, Math.cos(t) * k(t), Math.sin(t) * k(t)] as [number, number, number]; b.use('thatch', ['#7f9a4c', '#8fa857', '#6f8a44'][i % 3], { v: 0.08 }); b.quad(p(a, -1), p(a, 1), p(z, 1), p(z, -1)); b.quad(p(a, 1), p(a, -1), p(z, -1), p(z, 1)) }
  for (const s of [-1, 1]) { b.use('plain', '#6a5138', { v: 0.06 }); b.push(s * 0.985, 0, 0, 0, 0, -s * Math.PI / 2); b.lathe([[0.99, 0], [0, 0.004]], 0, 0, 0, 24); b.pop(); b.use('plain', '#93a860', { v: 0.05 }); b.tube(Array.from({ length: 46 }, (_, i) => { const t = i / 45, a = t * 14; return [s * 1.0, Math.cos(a) * (0.12 + t * 0.82), Math.sin(a) * (0.12 + t * 0.82)] as [number, number, number] }), 0.03, 5, false) }
  for (let i = 0; i < 60; i++) { const a = b.r() * 6.283, x = b.r() * 1.9 - 0.95; b.use('thatch', i % 4 ? '#94ad58' : '#b9b56a', { v: 0.1 }); b.beam([x, Math.cos(a) * 0.98, Math.sin(a) * 0.98], [x + 0.06 * (b.r() - 0.5), Math.cos(a + 0.12) * 1.17, Math.sin(a + 0.12) * 1.17], 0.02, 0.006) }
  return b.geometry()
}
/** Blade at the origin, handle back and up along -z, a bar across the end of it for both paws. */
function ploughMesh() {
  const b = new Batch(9301); b.use('wood', '#ecd6a4', { v: 0.05 }); b.tube(spline([[0, 0.05, -0.06], [0, 0.24, -0.34], [0, 0.52, -0.72], [0, 0.7, -0.98]], 14), t => 0.052 - 0.01 * t, 9); b.push(0, 0.71, -0.99, 0, 0, Math.PI / 2); b.cyl(0.04, 0.04, 0.62, 0, -0.31, 0, 10); b.pop(); for (const s of [-1, 1]) { b.use('cloth', '#b5485a', { v: 0.02 }); b.push(s * 0.21, 0.71, -0.99, 0, 0, Math.PI / 2); b.cyl(0.05, 0.05, 0.16, 0, -0.08, 0, 10); b.pop() }
  b.use('metal', '#8f979c', { rough: 0.35 }); b.prism([[-0.4, -0.1], [0.4, -0.1], [0.34, 0.12], [0, 0.3], [-0.34, 0.12]], 0.018); b.use('metal', '#d9dee0', { rough: 0.2 }); return b
}
function release(ctx: Ctx, dir: number) {
  if (S.r < 0.14) { S.r = 0; return } const G = new THREE.Group(), m = new THREE.Mesh(turf.geometry, uber); m.castShadow = true; m.scale.set(WIDE / 2, S.r, S.r); G.add(m); G.position.copy(turf.position); G.rotation.y = turf.rotation.y; ctx.spaces.world.scene.add(G); fall(G.position.x, G.position.z, q)
  rolls.push({ g: G, r: S.r, v: V().set(Math.sin(dir) * 1.2 + q.x * 2, 1.4, Math.cos(dir) * 1.2 + q.z * 2), spin: turf.rotation.x, t: 0, dir }); if (rolls.length > 9) drop(rolls.shift()!); S.r = 0; ctx.audio.play('turf', { at: G.position, pitch: 0.9, volume: 0.6 })
}
const drop = (r: Roll) => r.g.removeFromParent()
function tumble(ctx: Ctx, dt: number) {
  for (const r of [...rolls]) { r.t += dt; const p = r.g.position; for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 60) { const h = Math.min(left, 1 / 60); fall(p.x, p.z, q); r.v.y -= 11 * h; const y = g(p.x, p.z) + r.r * 0.94; if (p.y <= y + 0.02) { r.v.x += q.x * 7 * h; r.v.z += q.z * 7 * h; const k = Math.exp(-h * 0.75); r.v.x *= k; r.v.z *= k } p.addScaledVector(r.v, h); const y2 = g(p.x, p.z) + r.r * 0.94; if (p.y < y2) { const hit = -r.v.y; p.y = y2; r.v.y = hit > 1.6 ? hit * 0.34 : 0; if (hit > 2.2) ctx.audio.play('turf-land', { at: p, volume: Math.min(0.4, hit * 0.06), pitch: 0.7 }) } }
    const v = Math.hypot(r.v.x, r.v.z), want = Math.atan2(r.v.x, r.v.z); if (v > 0.4) r.g.rotation.y += Math.atan2(Math.sin(want - r.g.rotation.y), Math.cos(want - r.g.rotation.y)) * (1 - Math.exp(-dt * 3)); r.spin += v / r.r * dt; r.g.children[0].rotation.x = r.spin; const out = r.t > 26 ? 1 - (r.t - 26) / 4 : 1; if (out <= 0) { rolls.splice(rolls.indexOf(r), 1); drop(r) } else if (out < 1) r.g.scale.setScalar(out) }
}
const LINES: Record<string, string> = {
  first: 'White. Under all that grass it is as white as a plate.', tail: 'A tail. So it is an animal, and going the other way.', hind: 'Two long hind legs, thrown right back. It has been leaping since before there was a village.',
  ears: 'Ears. It is a hare.', fore: 'The forepaws have not come down yet.', head: 'A nose, a cheek, and a round of turf where the eye ought to be.', body: 'The whole long back of it, from end to end.',
}
/** A skylark, out of the grass a little way ahead whenever a limb is bare: round and up, singing, until it is too small to see. */
let lark: { b: ReturnType<typeof bird>; t: number; x: number; z: number; next: number } | null = null
function rise(ctx: Ctx) {
  const a = ctx.cam.yaw + Math.PI + 0.95; if (!lark) { const b = bird({ id: 'lark', at: 0, back: '#9a7a52', front: '#eadfc6', cap: '#a9875c', wing: '#75593a', bill: '#4a3d30', s: 1.7, tail: 1, crest: '#8a6b45', r: 0, a: 0, say: '' }); ctx.spaces.world.scene.add(b.g); lark = { b, t: 0, x: 0, z: 0, next: 0 } } Object.assign(lark, { t: 0.001, next: 0.3, x: sp.x + Math.sin(a) * 2.3, z: sp.z + Math.cos(a) * 2.3 }); ctx.audio.play('rustle', { pitch: 1.8, volume: 0.35 })
}
function sing(ctx: Ctx, dt: number) {
  if (!lark || !lark.t) return; const L = lark, t = L.t += dt, k = sm(t, 0, 2.5), r = 0.25 + 0.85 * k, w = t * 1.7, o = L.b.g; o.visible = true; o.position.set(L.x + Math.sin(w) * r, g(L.x, L.z) + 0.15 + t * 0.34 + 0.09 * t * t, L.z + Math.cos(w) * r); o.rotation.set(-0.35, w + Math.PI / 2, 0, 'YXZ'); const f = Math.sin(t * 46); L.b.L.rotation.z = 1.25 + f * 0.75; L.b.R.rotation.z = -1.25 - f * 0.75
  if ((L.next -= dt) < 0 && t < 9) { L.next = 0.07 + Math.random() * 0.06 + (Math.random() < 0.12 ? 0.25 : 0); tone(ctx, 2300 + 1500 * Math.random(), 0.12, 0.035 * (1 - t / 10)) } if (t > 13) { L.t = 0; o.visible = false }
}
/** What to say when a limb is bare, each once. */
function notice(ctx: Ctx) {
  const say = (k: string) => { if (SAVE.said.includes(k)) return false; SAVE.said.push(k); ctx.ui.toast(LINES[k], { kind: 'info' }); return true }; if (giantDone() > 0.012 && say('first')) return
  const P = giantParts(); for (const k of Object.keys(P)) if (P[k] > 0.88 && say(k)) { [392, 494, 587].forEach((n, i) => setTimeout(() => tone(ctx, n, 2, 0.22), i * 140)); rise(ctx); ctx.save.write(); return }
  if (giantDone() > 0.9 && S.sweep < 0 && !SAVE.said.includes('all')) { S.sweep = 0; ctx.ui.toast('There is so little left to hold it that the rest lets go.', { kind: 'info' }); ctx.audio.play('turf', { volume: 0.7, pitch: 0.75 }) }
}
/** The last tenth goes by itself, in a ring outwards from the plough. */
function sweep(ctx: Ctx, dt: number) {
  const r0 = S.sweep; S.sweep += dt * 11; for (let u = -31; u <= 31; u += 1.1) for (let v = -21; v <= 21; v += 1.1) { const [x, z] = giantPlace(u, v), d = Math.hypot(x - sp.x, z - sp.z); if (d >= r0 && d < S.sweep && giantAt(x, z) < 0.6 && clearGiant(x, z, 1.5) > 0.5) burst(ctx, x, g(x, z) + 0.1, z, { n: 3, reach: 0.8, up: 0.7, col: '#e9e4d2' }) }
  if (S.sweep > 66) { S.sweep = -1; if (!SAVE.said.includes('all')) SAVE.said.push('all'); ctx.audio.play('done'); ctx.ui.toast('All of it, nose to tail. It only wants an eye. By the forepaw, where the grass was, lies a round black flint.', { kind: 'good' }); ctx.save.write() }
}
function begin(ctx: Ctx, what: 'plough' | 'stone') {
  const P = ctx.player.position, p0 = P.clone(); Object.assign(S, { on: true, t: 0, what, v: 0, r: 0, work: 0 }); quiet.hides = () => true; let yaw = ctx.player.yaw, step = 0, rip = 0, spin = 0, told = 0; eye.copy(P); eye.y += 0.9; SAVE.met = true
  if (what === 'plough') ctx.audio.play('set', { at: P }); else ctx.audio.play('step-stone', { at: P, pitch: 0.6 })
  const c: Carry = { speed: 0, hands: [hl, hr], eye: settings.calmCamera || settings.reducedMotion ? { at: eye, dist: what === 'plough' ? 7 : 7.5, pitch: 0.52 } : undefined, off() { leave(ctx, yaw) }, at(dt, p) {
    S.t += dt; const I = ctx.input, free = !I.locked && !ctx.ui.openPanel && S.view <= 0, m = free ? I.move : { x: 0, y: 0 }, co = Math.cos(ctx.cam.yaw), si = Math.sin(ctx.cam.yaw), mx = m.x * co - m.y * si, mz = -m.x * si - m.y * co, go = Math.min(1, Math.hypot(mx, mz))
    let ahead = 1; if (go > 0.15) { const w = Math.atan2(mx, mz), d = Math.atan2(Math.sin(w - yaw), Math.cos(w - yaw)), k = S.work > 0.3 ? 3 : 5; yaw += cl(d * 6, -k, k) * dt; ahead = Math.max(0.06, Math.cos(d)) /* it turns nearly on the spot */ } const s = Math.sin(yaw), n = Math.cos(yaw); let top = 3
    const bx = p0.x + s * 0.95, bz = p0.z + n * 0.95
    if (what === 'plough') { const deep = giantAt(bx, bz) < 0.4 && giantCleared(bx, bz) < 0.55; S.work += ((deep && go > 0.15 ? 1 : 0) - S.work) * (1 - Math.exp(-dt * (deep ? 12 : 5))); top = 3 - 1.35 * S.work } else { fall(p0.x, p0.z, q); top = 1.9 - 1.2 * cl(-(q.x * s + q.z * n), -0.4, 0.7) }
    S.v += (go * top * ahead - S.v) * (1 - Math.exp(-dt * 6)); let nx = p0.x + s * S.v * dt, nz = p0.z + n * S.v * dt; if (giantAt(nx, nz) > 60 && giantAt(p0.x, p0.z) <= 60) { nx = p0.x; nz = p0.z; S.v = 0; if ((told -= dt) < 0) { told = 12; ctx.ui.toast(what === 'plough' ? 'That is plain grass, as far as one can see. The hare is behind you.' : 'The eye is the other way.', { kind: 'info' }) } } const rock = (x: number, z: number) => ctx.spaces.world.groundAt(x, z, p0.y + 4) > g(x, z) + 0.45; if (rock(nx + s * 0.4, nz + n * 0.4) && !rock(p0.x, p0.z)) { nx = p0.x; nz = p0.z; S.v = 0 } /* up to the crag, and not into it */ const moved = Math.hypot(nx - p0.x, nz - p0.z); p0.x = nx; p0.z = nz; p0.y = ctx.spaces.world.groundAt(nx, nz, p0.y + 1); p.copy(p0); c.speed = S.v
    { const e = 1 - Math.exp(-dt * 1.8); eye.x += (p.x + s * 0.5 - eye.x) * e; eye.z += (p.z + n * 0.5 - eye.z) * e; eye.y += (g(p.x, p.z) + 0.9 - eye.y) * e }
    if ((step += moved) > 0.6) { step = 0; ctx.audio.play('step-grass', { at: p, volume: 0.5 }) }
    if (what === 'plough') {
      const X = p.x + s * 0.95, Z = p.z + n * 0.95, Y = g(X, Z), got = moved > 0 ? clearGiant(X, Z, CUT) + clearGiant(p.x, p.z, 0.6) /* and what is under one's own feet */ : 0; S.cut += got; plough!.position.set(X, Y + 0.03 + 0.1 * (1 - S.work), Z); fall(X, Z, q); const pitch = Math.atan(q.x * s + q.z * n); plough!.rotation.set(pitch + 0.02, yaw, 0, 'YXZ')
      for (const [h, e] of [[hl, 1], [hr, -1]] as const) h.set(e * 0.21, 0.71, -0.99).applyEuler(plough!.rotation).add(plough!.position)
      S.dry = got > 0 ? 0 : S.dry + (S.work < 0.05 ? dt : 0); if (got > 0) { S.r = Math.min(FULL + 0.02, Math.sqrt(S.r * S.r + got * 0.012)); if ((rip -= moved) < 0) { rip = 0.55; ctx.audio.play('turf', { at: plough!.position, pitch: 0.92 + Math.random() * 0.16, volume: 0.55 }); burst(ctx, X, Y + 0.1, Z, { n: 5, reach: 0.7, up: 0.8, col: '#f1ecdc' }) } notice(ctx) }
      const on = S.r > 0.03; turf.visible = on; if (on) { const R = Math.max(0.07, S.r), a = 0.32 + R; spin += moved / R; turf.scale.set(WIDE / 2, R, R); turf.position.set(X + s * a, 0, Z + n * a); turf.position.y = g(turf.position.x, turf.position.z) + R * 0.94; turf.rotation.set(0, yaw, 0); turf.rotateX(spin) }
      if (S.r >= FULL || S.r > 0.22 && S.dry > 1.6) release(ctx, yaw); if (free && S.t > 0.5 && I.pressed('jump')) release(ctx, yaw)
      sp.copy(p); bar(ctx, [...(S.r > 0.14 ? [{ a: 'jump' as const, label: 'Let the roll go' }] : []), { a: 'interact', label: 'Leave it here' }], S.sweep >= 0 ? '' : 'walk with it')
      if (S.sweep >= 0) sweep(ctx, dt)
    } else {
      const R = 0.62, a = 0.42 + R, X = p.x + s * a, Z = p.z + n * a; spin = moved / R; stone!.position.set(X, g(X, Z) + R * 0.9, Z); if (spin) stone!.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(q.set(n, 0, -s), spin)); if ((rip -= moved) < 0) { rip = 0.9; ctx.audio.play('step-stone', { at: stone!.position, pitch: 0.5, volume: 0.35 }) }
      hl.set(X - s * 0.5 + n * 0.2, stone!.position.y + 0.12, Z - n * 0.5 - s * 0.2); hr.set(X - s * 0.5 - n * 0.2, stone!.position.y + 0.12, Z - n * 0.5 + s * 0.2); bar(ctx, [{ a: 'interact', label: 'Leave it here' }], 'roll it up to the round of turf in the head')
      if (Math.hypot(X - EYE.x, Z - EYE.z) < 0.75) { setEye(true); ctx.player.carry(null); opened(ctx); return yaw }
    }
    if (free && S.t > 0.5 && I.pressed('interact')) { ctx.player.carry(null); return yaw } return yaw
  } }
  ctx.player.carry(c)
}
function leave(ctx: Ctx, yaw: number) {
  const was = S.what; if (was === 'plough') { release(ctx, yaw); turf.visible = false; SAVE.x = plough!.position.x; SAVE.z = plough!.position.z; SAVE.yaw = yaw; stand() } S.on = false; S.t = 0; S.what = ''; bar(ctx, null); quiet.hides = null; if (S.sweep >= 0) { while (S.sweep >= 0) sweep(ctx, 0.3) } ctx.save.write()
}
/** The plough by itself: stuck in the turf, handle up. */
function stand() { if (!plough) return; plough.position.set(SAVE.x, g(SAVE.x, SAVE.z) + 0.12, SAVE.z); plough.rotation.set(0.62, SAVE.yaw, 0, 'YXZ'); at.set(SAVE.x, plough.position.y + 0.4, SAVE.z); if (flag) flag.position.set(SAVE.x + 0.55, g(SAVE.x + 0.55, SAVE.z + 0.2), SAVE.z + 0.2) }
/** It lies in its place: from the road, as everybody will see it from now on. One still picture. */
function opened(ctx: Ctx) {
  stone!.position.set(EYE.x, g(EYE.x, EYE.z) + 0.1, EYE.z); stone!.quaternion.identity(); lay(); ctx.audio.play('done'); [294, 392, 494, 587, 784].forEach((n, i) => setTimeout(() => tone(ctx, n, 3, 0.3), i * 200)); look(ctx, 'It can see. From the road, from the lighthouse and from up in the balloon: a hare, going over the hill, and no longer lost in it.'); ctx.save.write()
}
/** The whole of it, as everybody will see it from the road from now on. */
function look(ctx: Ctx, say?: string) { const x = 62, z = 366; still(ctx, { from: V().set(x, Math.max(g(x, z) + 16, 26), z), to: V().set(122, g(122, 313) - 1, 313), fov: 40, secs: 7, say, kind: 'good', then: () => { S.view = 0 } }); S.view = 1 }
/** Left at the foot of the slope for the first day of summer, by everybody: a scraper, a bucket the grass has grown through, a folded cloth. */
function waiting(ctx: Ctx) {
  const b = new Batch(9303), X = 90, Z = 341, y = (x: number, z: number) => g(X + x, Z + z) - g(X, Z), r = b.r
  b.use('wood', '#a98a62', { moss: 0.12, v: 0.08 }); b.beam([-0.95, y(-0.95, 0.35) + 0.04, 0.35], [0.05, y(0.05, 0.62) + 0.05, 0.62], 0.045, 0.04); b.push(0.1, y(0.1, 0.63) + 0.04, 0.63, 1.3); b.box(0.42, 0.03, 0.16, 0, 0, 0, 0, 0.12, 0, 0.008); b.use('metal', '#9aa1a2', { rough: 0.5 }); b.box(0.42, 0.014, 0.04, 0, 0, 0.09, 0, 0.12, 0, 0.003); b.pop()
  b.use('metal', '#8c9a9c', { rough: 0.5, v: 0.05 }); b.push(0.55, y(0.55, -0.1) - 0.02, -0.1, 0, 0.09); b.lathe([[0.15, 0], [0.2, 0.32], [0.212, 0.33], [0.212, 0.345], [0.19, 0.34], [0.145, 0.02]], 0, 0, 0, 22); b.use('metal', '#6d7577'); b.tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return [Math.cos(a) * 0.2, 0.31 - Math.sin(a) * 0.13, Math.sin(a) * 0.17] as [number, number, number] }), 0.008, 6); b.pop()
  for (let i = 0; i < 30; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.13, h = 0.42 + r() * 0.3, l = r() * 6.28; b.use('thatch', i % 3 ? '#8fae55' : '#c3b965', { v: 0.1 }); const x = 0.55 + Math.cos(a) * q, z = -0.1 + Math.sin(a) * q; b.tube([[x, y(0.55, -0.1) + 0.02, z], [x + Math.cos(l) * 0.03, h * 0.6, z + Math.sin(l) * 0.03], [x + Math.cos(l) * 0.13, h, z + Math.sin(l) * 0.13]], t => 0.007 * (1 - t * 0.85), 4) }
  b.use('cloth', '#e9e2d2', { v: 0.03 }); for (let i = 0; i < 4; i++) b.box(0.34 - i * 0.008, 0.022, 0.26 - i * 0.006, -0.3, y(-0.3, -0.2) + 0.025 + i * 0.023, -0.2, 0.35 + i * 0.03, 0, 0, 0.01); b.use('cloth', '#b5485a'); for (const e of [-0.09, 0.09]) b.box(0.335, 0.003, 0.012, -0.3 + e * 0.34, y(-0.3, -0.2) + 0.106, -0.2 + e * 0.94, 0.44)
  const m = b.mesh(uber); m.position.set(X, g(X, Z), Z); m.name = 'play:left for summer'; ctx.spaces.world.scene.add(m); clearGround(X, Z, 1.7)
  ctx.interactables.add({ space: 'world', position: V().set(X, g(X, Z) + 0.3, Z), radius: 1.8, prompt: () => S.on ? null : 'Look at the bucket', interact: () => ctx.ui.toast(eyeIn() ? 'A scraper, a cloth, and a bucket full of grass. They were not needed this time. They stay for next summer.' : 'A scraper, a folded cloth, and a bucket with the grass grown through it. Somebody meant to begin. Further up the slope stands a turf plough.', { kind: 'info' }) })
}
export function hare(ctx: Ctx) {
  if (!wideReady()) return; ready = true; const w = ctx.spaces.world.scene
  plough = ploughMesh().mesh(uber); plough.name = 'play:turf plough'; turf = new THREE.Mesh(rollGeo(), uber); turf.castShadow = true; turf.visible = false; turf.name = 'play:turf roll'; { const b = new Batch(9302); b.use('stone', '#e4dfd0', { rough: 0.8, v: 0.05 }); b.blob(0.6, 0.56, 0.62, 0, 0, 0, { d: 14, amp: 0.16 }); b.use('stone', '#3a4048', { rough: 0.2, v: 0.07 }); for (const [x, y, z, r] of [[0, 0.15, 0, 0.58], [0.2, -0.1, -0.2, 0.44], [-0.1, -0.08, 0.26, 0.4]]) b.blob(r, r * 0.9, r, x, y, z, { d: 8, amp: 0.13 }); stone = b.mesh(uber) } stone.name = 'play:hare eye'; w.add(plough, turf, stone); { const b = new Batch(9304); b.use('stone', '#fbf8ee', { rough: 0.9, v: 0.02 }); b.lathe([[1.05, 0.02], [1.2, 0.12], [1.75, 0.1], [1.95, -0.12]], 0, 0, 0, 34); rim = b.mesh(uberDouble); rim.name = 'play:hare eye rim'; w.add(rim) }
  { const b = new Batch(9305), f = new Batch(9306); b.use('wood', '#d9c08a', { v: 0.06 }); b.tube([[0, -0.2, 0], [0.02, 1.3, 0], [0.05, 2.7, 0.02]], t => 0.024 - 0.008 * t, 7); for (let i = 0; i < 8; i++) { const a = i / 8, z = (i + 1) / 8, H = (t: number) => 0.27 * (1 - t), X = (t: number) => 0.05 + t * 0.95, B = (t: number) => 0.09 * Math.sin(t * 6) * t; f.use('cloth', i % 4 < 2 ? '#d8433f' : '#fff3d6', { v: 0.02 }); f.quad([X(a), 2.42 - H(a) + a * -0.12, B(a)], [X(z), 2.42 - H(z) + z * -0.12, B(z)], [X(z), 2.42 + H(z) + z * -0.12, B(z)], [X(a), 2.42 + H(a) + a * -0.12, B(a)]) } flag = new THREE.Group(); flag.scale.setScalar(1.6); flag.name = 'play:plough flag'; flag.add(b.mesh(uber), f.mesh(uberDouble)); w.add(flag) } clearGround(PX, PZ, 1)
  ctx.interactables.add({ space: 'world', position: at, radius: 1.9, priority: 2, prompt: () => S.on || S.t < 0.6 || S.view > 0 ? null : bareEnough() ? 'Look at the turf plough' : 'Take the turf plough', interact: () => { if (bareEnough()) ctx.ui.toast(eyeIn() ? 'It has done its work. The hare will want it again in a hundred years.' : 'Not a blade left to cut. Only the eye is missing: the black flint by its forepaw.', { kind: 'info' }); else begin(ctx, 'plough') } })
  ctx.interactables.add({ space: 'world', position: stoneAt, radius: 1.9, priority: 2, prompt: () => S.on || S.t < 0.6 || eyeIn() || !bareEnough() ? null : 'Roll the flint', interact: () => begin(ctx, 'stone') })
  ctx.save.slice('hare', { save: () => ({ ...SAVE }), load: (d: Partial<typeof SAVE>) => { Object.assign(SAVE, { x: PX, z: PZ, yaw: 0, said: [], met: false }, Object.fromEntries(Object.entries(d).filter(e => e[1] != null))); if (!S.on) stand(); lay() } }); stand(); lay(); waiting(ctx)
  leads.add({ id: 'hare', title: 'Something under the grass', at: () => ({ x: SAVE.x, z: SAVE.z }), status: () => eyeIn() ? 'done' : SAVE.met ? 'open' : 'hidden', steps: () => { const n = Object.values(giantParts()).filter(v => v > 0.88).length; return [{ text: SAVE.said.includes('ears') ? 'Take the turf off the hare' : 'Take the turf off, and see what it is', done: bareEnough(), count: n ? `${n} of 6 parts` : '', at: { x: SAVE.x, z: SAVE.z } }, ...(bareEnough() ? [{ text: 'Roll the flint up to the eye', done: eyeIn(), at: { x: FX, z: FZ } }] : [])] } })
  dev({ group: 'Activities', label: 'The Chalk Hare', find: 'giant hare chalk turf spade plough downs', state: () => `${Math.round(giantDone() * 100)} %${eyeIn() ? ', with an eye' : ''}`, actions: { Go: c => { c.player.teleport(SAVE.x - 0.9, SAVE.z + 0.6, 2) }, 'Nearly bare': () => { for (let u = -31; u < 31; u++) for (let v = -21; v < 21; v++) { if (giantDone() > 0.89) return; const [x, z] = giantPlace(u, v); if (giantAt(x, z) < 0.6) clearGiant(x, z, 1.2) } }, 'All bare': () => { for (let u = -31; u < 31; u++) for (let v = -21; v < 21; v++) { const [x, z] = giantPlace(u, v); if (giantAt(x, z) < 0.6) clearGiant(x, z, 1.5) } if (!SAVE.said.includes('all')) SAVE.said.push('all') }, 'See it from the road': c => look(c) } })
}
function lay() { if (!stone) return; if (rim) { rim.visible = eyeIn(); rim.position.set(EYE.x, g(EYE.x, EYE.z) + 0.03, EYE.z); rim.rotation.set(Math.atan(g(EYE.x, EYE.z + 0.5) - g(EYE.x, EYE.z - 0.5)) * -1, 0, Math.atan(g(EYE.x + 0.5, EYE.z) - g(EYE.x - 0.5, EYE.z))) } const x = eyeIn() ? EYE.x : FX, z = eyeIn() ? EYE.z : FZ; stone.position.set(x, g(x, z) + (eyeIn() ? 0.1 : 0.42), z); stone.scale.set(eyeIn() ? 1.9 : 1, eyeIn() ? 0.8 : 1, eyeIn() ? 1.9 : 1) }
export function hareTick(ctx: Ctx, dt: number) {
  if (!ready) return; sing(ctx, dt); if (!S.on) S.t += dt; if (rolls.length) tumble(ctx, dt)
  if (flag) { flag.visible = !S.on && !eyeIn(); flag.rotation.y = 0.5 + 0.16 * Math.sin(ctx.time * 1.7) + 0.07 * Math.sin(ctx.time * 4.1) } if (stone) { stone.visible = bareEnough() || eyeIn(); if (!S.on && !eyeIn()) stoneAt.copy(stone.position) }
  if (!SAVE.met && ctx.space.id === 'world') { const P = ctx.player.position; if (giantAt(P.x, P.z) < 20) { SAVE.met = true; ctx.ui.toast('Up there the grass is another green, and there is chalk in it. It has an edge, and the edge goes on. Somebody has left a turf plough standing, with a flag on a cane beside it.', { kind: 'info' }) } }
}
export const hareTest = { S, SAVE, get on() { return ready }, FX, FZ, EYE, done: giantDone, parts: giantParts, at: giantAt, cleared: giantCleared, place: giantPlace, get rolls() { return rolls.length } }
