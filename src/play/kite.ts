/**
 * A kite on a string. It lives on the round of its line, downwind of you: the wind pushes it to the top of the sky and holds it there,
 * steering turns its nose, and where the nose points it flies, so holding one side makes a loop. Hoops of light wait for it, one at a time.
 */
import * as THREE from 'three'
import type { Carry, Collider, Ctx, Held } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { settings } from '../core/settings.ts'
import { quiet } from '../core/interact.ts'
import { Batch, sag, type P3 } from '../explore/kit.ts'
import { uberDouble } from '../explore/material.ts'
import { burst } from '../explore/mend.ts'
import { flown } from '../explore/places/farm.ts'
import { tone } from '../explore/sound.ts'
import { btn, el } from '../ui/dom.ts'
import { registerItemAction } from '../ui/registry.ts'
import { WEEK } from '../core/week.ts'
import { treeList } from '../world/flora/api.ts'
import { heightAt, waterAt } from '../world/layout.ts'
import { bar } from './bar.ts'
import { feather, plumes, PLUMES } from './feathers.ts'
import { carve, type SignId, SIGN_IDS, SIGNS } from '../explore/makers.ts'

interface Cloth { a: string; b: string; p: string; /** whose feather it wears */ f?: string }
const COLS = ['#d9443f', '#e8743f', '#e0a83a', '#f0cf6a', '#7fa65a', '#3f8f8a', '#2f6f8a', '#7a5fb0', '#f3b8c6', '#f4ead6', '#33343f']
/** Which of the two cloths is at u (-1..1 across), v (-1 at the tail .. 1 at the nose). */
const PATS: { id: string; n: string; f: (u: number, v: number) => boolean }[] = [
  { id: 'quarters', n: 'Quarters', f: (u, v) => u * (v - 0.2) > 0 }, { id: 'stripes', n: 'Stripes', f: (_u, v) => Math.floor((v + 1) * 3.5) % 2 === 0 }, { id: 'heart', n: 'Heart', f: (u, v) => { const x = u * 2.3, y = (v - 0.12) * 2.3; return (x * x + y * y - 1) ** 3 - x * x * y ** 3 < 0 } },
  { id: 'moon', n: 'Moon', f: (u, v) => Math.hypot(u, v - 0.15) < 0.42 && Math.hypot(u - 0.2, v - 0.25) > 0.36 }, { id: 'rays', n: 'Sunrise', f: (u, v) => { const r = Math.hypot(u, v + 0.35); return r < 0.24 || r > 0.32 && Math.floor((Math.atan2(u, v + 0.35) + 9) * 3.2) % 2 === 0 } },
  { id: 'eyes', n: 'Two eyes', f: (u, v) => { const r = Math.hypot(Math.abs(u) - 0.26, v - 0.25); return r < 0.19 && !(Math.hypot(Math.abs(u) - 0.23, v - 0.21) < 0.09) || Math.abs(v + 0.12 + 0.1 * Math.cos(u * 6)) < 0.035 && Math.abs(u) < 0.3 } },
  { id: 'fish', n: 'Fish', f: (u, v) => Math.hypot(u * 1.9, v - 0.22) < 0.46 && Math.hypot(u - 0.1, v - 0.42) > 0.06 || v < -0.18 && v > -0.55 && Math.abs(u) < (-0.1 - v) * 0.6 },
]
export const KITE = { mine: null as Cloth | null, pats: 3, high: 0, long: 0, rounds: 0, /** the one you made has been up */ flew: false, /** when it was made, in words */ day: '', /** lights of the six lands, seen from up there */ signs: [] as string[] }, sm = THREE.MathUtils.smoothstep, cl = THREE.MathUtils.clamp, SEG = 20, DOTS = 26
type Kite = { g: THREE.Group; tail: THREE.Mesh; from: Float32Array; seg: Uint8Array; node: THREE.Vector3[]; was: THREE.Vector3[] }
const S = { on: false, t: 0, R: 9, az: 0, el: 0.3, h: 0, w: 0, wind: 1, face: 0, down: 0, tug: 0, coming: false, top: 0, hoop: 0, high: 0, speed: 0, /** looking out from up there: which way, or null */ view: null as null | number, night: false, /** the very first time: nothing but the kite and the wind */ first: false, own: false }
let k: Kite | null = null, line: THREE.Line, reel: THREE.Mesh, hoop: THREE.Mesh, snd: Held | null = null, after: (() => void) | null = null, cool = 9
const hand = new THREE.Vector3(), at = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(), rt = new THREE.Vector3(), X = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), hl = new THREE.Vector3(), hr = new THREE.Vector3(), f = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 66, soft: 0 }, look = { az: 0, el: 0.2 }
/** Seven hoops to a round: to the side (radians, right is positive), and up. */
const HOOPS = [[0.4, 0.55], [-0.35, 0.66], [-0.75, 0.36], [0, 0.24], [0.7, 0.42], [0.25, 0.8], [-0.5, 0.52]] as const, NOTES = [392, 440, 523, 587, 659, 784, 1047]
export const kiteTest = { S, KITE, at, HOOPS, start: (c: Ctx, a = '#d9443f', b = '#f4ead6', p = 'quarters') => start(c, { a, b, p }) }

/** One sheet of cloth on two sticks, nose up, facing +z. */
function sheet(q: Batch, c: Cloth, s: number) {
  const pat = PATS.find(p => p.id === c.p) ?? PATS[0], N = c.p === 'quarters' ? 10 : 44, W = 0.75 * s, T = 0.8 * s, B = 1.2 * s, wide = (v: number) => v > 0.2 ? (1 - v) / 0.8 : (v + 1) / 1.2, pt = (i: number, j: number): P3 => { const v = j / N * 2 - 1, w = wide(v), u = (i / N * 2 - 1) * w; return [u * W, v > 0.2 ? (v - 0.2) / 0.8 * T : (v - 0.2) / 1.2 * B, (0.07 - 0.23 * Math.abs(u) - 0.05 * Math.sin(Math.abs(u) * 3.14) * w) * s] }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = (j + 0.5) / N * 2 - 1, u = ((i + 0.5) / N * 2 - 1) * wide(v); q.use('cloth', pat.f(u, v) ? c.b : c.a, { v: 0 }); const a = pt(i, j), b = pt(i + 1, j), d = pt(i + 1, j + 1), e = pt(i, j + 1); if (j === 0) q.tri(a, d, e); else if (j === N - 1) q.tri(a, b, d); else q.quad(a, b, d, e) }
  q.use('wood', '#8a6240'); q.beam([0, T, 0.05 * s - 0.03], [0, -B, 0.05 * s - 0.03], 0.025, 0.025); q.beam([-W, 0, -0.17 * s - 0.03], [W, 0, -0.17 * s - 0.03], 0.025, 0.025)
}
function make(ctx: Ctx, c: Cloth): Kite {
  const q = new Batch(77); sheet(q, c, 1.55); if (c.f) for (const e of [-1, 0, 1]) { q.push(e * 0.05, 1.2, 0.05, 0, 0, -e * 0.42); feather(q, c.f, e ? 0.75 : 1, c.f === 'owl' ? 0.5 : 0); q.pop() } const g = new THREE.Group(); g.add(q.mesh(uberDouble, true, false)); const t = new Batch(78), seg: number[] = [], D = 0.34, mark = (n: number) => { while (seg.length < t.pos.length / 3) seg.push(n) }
  for (let i = 0; i < SEG; i++) { const y = -i * D, w = 0.055; t.use('cloth', c.a, { v: 0 }); t.quad([-w, y - D, 0], [w, y - D, 0], [w, y, 0], [-w, y, 0]); mark(i); if (i % 4 === 3) { t.use('cloth', c.b, { v: 0 }); t.tri([0, y, 0.01], [-0.3, y + 0.14, 0.01], [-0.3, y - 0.14, 0.01]); t.tri([0, y, 0.01], [0.3, y - 0.14, 0.01], [0.3, y + 0.14, 0.01]); mark(i) } }
  const from = new Float32Array(t.pos), tail = t.mesh(uberDouble, true, false); tail.frustumCulled = false; ctx.spaces.world.scene.add(g, tail)
  return { g, tail, from, seg: new Uint8Array(seg), node: Array.from({ length: SEG + 1 }, () => new THREE.Vector3()), was: Array.from({ length: SEG + 1 }, () => new THREE.Vector3()) }
}
/** Hand, kite, and the way things lie on the round of the line. Right is as you see it, looking along the wind. */
function place() {
  const a = S.w - S.az, c = Math.cos(S.el); dir.set(Math.sin(a) * c, Math.sin(S.el), Math.cos(a) * c); at.copy(hand).addScaledVector(dir, S.R); rt.set(-Math.cos(a), 0, Math.sin(a)); up.set(-Math.sin(a) * Math.sin(S.el), c, -Math.cos(a) * Math.sin(S.el))
}
function start(ctx: Ctx, cloth: Cloth, done: (() => void) | null = null, chosen = false) {
  if (S.on || ctx.player.carried) return; if (!chosen) bend = 0; const P0 = ctx.player.position.clone(), P = chosen ? stand.clone() : P0.clone(), walk = P0.distanceTo(P) / 2.4, w = ctx.uniforms.uWind.value, G = P.y; after = done; k = make(ctx, cloth); const wa = Math.atan2(w.x, w.y) + bend
  Object.assign(S, { on: true, t: 0, R: 2.4, az: 0, el: 0.5, h: 0, w: wa, face: ctx.player.yaw, down: 0, tug: 0, coming: false, top: 0, hoop: 0, view: null, night: cloth.f === 'owl', first: !KITE.long && !KITE.flew, own: chosen }); look.az = wa; look.el = 0.2; hand.set(P.x, G + 0.66, P.z); place(); for (let i = 0; i <= SEG; i++) k.was[i].copy(k.node[i].copy(at).addScaledVector(up, -0.6 - i * 0.1))
  line.visible = reel.visible = true; quiet.hides = () => true; cam(ctx, 0); ctx.cam.focus(f); if (settings.calmCamera || settings.reducedMotion) (ctx.cam as unknown as { snap?(): void }).snap?.(); ctx.audio.play('rustle', { at: P }); if (S.night && ctx.clock.night > 0.6 && KITE.signs.length < 6) ctx.ui.toast('It makes no sound at all. Give it line: from high enough, you could see what an owl sees.', { kind: 'info' })
  const c: Carry = { off: () => stop(ctx), hands: [hl, hr], tilt: 0, at(dt, p) {
    if (walk > 0.1 && S.t < walk) { p.lerpVectors(P0, P, S.t / walk); p.y = ctx.spaces.world.groundAt(p.x, p.z); c.speed = 2.4 } else { p.set(P.x, G, P.z); c.speed = 0 } const I = ctx.input, free = !I.locked && !ctx.ui.openPanel; fly(ctx, dt, free && S.view === null ? I.move.x : 0, free && S.view === null ? I.move.y : 0); if (!S.on) return S.face; if (S.view !== null) { owlsight(ctx, dt, free); return S.face } if (free && S.t > 0.5 && !S.coming && I.pressed('jump')) pull(ctx); if (free && S.t > 0.5 && I.pressed('interact')) S.coming = true; const owl = S.night && !S.coming && !S.down && ctx.clock.night > 0.6; if (owl && S.high > 22 && free && I.pressed('rotate')) { rise(ctx); return S.face }
    bar(ctx, S.coming ? [] : [{ a: 'jump', label: S.down ? 'Tug it up again' : 'Tug' }, ...(owl && S.high > 22 ? [{ a: 'rotate' as const, label: 'See what an owl sees' }] : []), { a: 'interact', label: 'Bring it in' }], S.coming ? '' : 'steer left and right, line out and in')
    const a = S.w - S.az; S.face += Math.atan2(Math.sin(a - S.face), Math.cos(a - S.face)) * (1 - Math.exp(-dt * 4)); const s = Math.sin(S.face), q = Math.cos(S.face), lift = 0.1 * sm(S.el, 0.3, 1.1) + 0.05 * S.tug; c.tilt = 0.05 + 0.1 * S.speed
    hand.set(P.x + s * 0.4, G + 0.62 + lift, P.z + q * 0.4); const side = I.move.x * 0.05; hl.set(hand.x + q * 0.15, hand.y - side, hand.z - s * 0.15); hr.set(hand.x - q * 0.15, hand.y + side, hand.z + s * 0.15); reel.position.copy(hand); reel.rotation.set(0, S.face, side * -2, 'YXZ'); reel.rotateX(S.R * 5); return S.face
  } }
  ctx.player.carry(c)
}
function pull(ctx: Ctx) { S.tug = 1; if (S.down) { S.down = 0; S.el = Math.max(S.el, 0.16); S.h = 0 } ctx.audio.play('glide', { at: hand, volume: 0.35, pitch: 1.2 }) }
function stop(ctx: Ctx) {
  if (!S.on) return; S.on = false; settle(); cool = 0; snd?.stop(); snd = null; bar(ctx, null); quiet.hides = null; ctx.cam.focus(null); ctx.cam.yaw = look.az + Math.PI; if (settings.calmCamera || settings.reducedMotion) (ctx.cam as unknown as { snap?(): void }).snap?.() /* the view stays the way it was with the kite */; line.visible = reel.visible = hoop.visible = false
  if (k) { for (const o of [k.g, k.tail]) { o.removeFromParent(); o.traverse(q => (q as THREE.Mesh).geometry?.dispose()) } k = null } const h = Math.round(S.top), n = h > KITE.high && h > 12; if (n) KITE.high = h; KITE.long = Math.max(KITE.long, S.t); if (S.own && S.t > 6) KITE.flew = true; if (S.t > 6) ctx.ui.toast(S.first ? 'Down again, and in one piece.' : n ? `${h} metres up. No kite of yours has been higher.` : `Down again, and in one piece. It was ${h} metres up.`, { kind: 'info' }); const a = after; after = null; a?.()
}
function fly(ctx: Ctx, dt: number, sx: number, sy: number) {
  dt = Math.min(dt, 0.1); S.t += dt; const w = ctx.uniforms.uWind.value, T = ctx.time, wa = Math.atan2(w.x, w.y) + bend + Math.sin(T * 0.13) * 0.12; S.w += Math.atan2(Math.sin(wa - S.w), Math.cos(wa - S.w)) * dt * 0.3; S.wind = cl(0.85 + 0.15 * w.length() + 0.14 * Math.sin(T * 0.61) + 0.08 * Math.sin(T * 1.7), 0.7, 1.3); S.tug = Math.max(0, S.tug - dt * 0.9)
  const R0 = S.R; if (S.coming) { S.R -= dt * Math.max(7, S.R * 0.55); if (S.R < 2.2) { ctx.player.carry(null); return } } else if (S.t < 3.4) S.R += dt * 4.4; else S.R = cl(S.R + sy * dt * (sy > 0 ? 6 : 7), 8, 90)
  snd ??= ctx.audio.held('reel'); snd.set(Math.min(1, Math.abs(S.R - R0) / dt / 9), S.R < R0 ? 0.7 : 0.4)
  for (let left = dt; left > 0; left -= 1 / 60) { const h = Math.min(left, 1 / 60)
    // the wind is strongest straight ahead and low; at the top and at the sides there is none left
    const power = Math.max(0, Math.cos(S.az * 1.25)) * Math.max(0, Math.cos(S.el * 1.6)) * S.wind + S.tug * 0.35, v = (9.5 * power + 3.5 * Math.max(0, -Math.cos(S.h))) * Math.sqrt(S.R / 16) / S.R; S.speed = Math.min(1, v * S.R / 16)
    if (S.down) { S.down += h; if (S.down > 3.2) pull(ctx); break }
    S.h += sx * 2.7 * h; if (Math.abs(sx) < 0.15) { S.h = Math.atan2(Math.sin(S.h), Math.cos(S.h)); S.h -= S.h * h * 1.7 + Math.sin(T * 2.1) * 0.12 * h } S.el += (Math.cos(S.h) * v - 0.05 - 0.1 * (1 - Math.min(1, power * 3))) * h; S.az += (Math.sin(S.h) * v / Math.max(0.35, Math.cos(S.el)) - S.az * 0.16) * h; S.az = cl(S.az, -1.2, 1.2); S.el = Math.min(S.el, 0.98)
    const g = Math.max(heightAt(hand.x + Math.sin(S.w - S.az) * Math.cos(S.el) * S.R, hand.z + Math.cos(S.w - S.az) * Math.cos(S.el) * S.R), -1), y = hand.y + Math.sin(S.el) * S.R
    if (y < g + 1.1) { if (S.t < 5 || S.coming) S.el += h * 1.2; else { S.down = 0.01; ctx.audio.play('rustle', { at }) } } }
  place(); const D = Math.sin(S.h), C = Math.cos(S.h); X.copy(up).multiplyScalar(C).addScaledVector(rt, D) // where the nose points
  if (S.down) X.copy(rt).multiplyScalar(0.9).addScaledVector(up, 0.2).normalize(); S.high = at.y - hand.y + 0.6; S.top = Math.max(S.top, S.high)
  if (!k) return; const z = dir.clone().negate(), nose = X.clone(); z.addScaledVector(nose, -0.3).normalize(); const x = new THREE.Vector3().crossVectors(nose, z).normalize(); nose.crossVectors(z, x); M.makeBasis(x, nose, z); const big = 1 + S.R / 110; k.g.quaternion.slerp(Q.setFromRotationMatrix(M), 1 - Math.exp(-dt * 14)); k.g.position.copy(at); k.g.rotateY(Math.sin(T * 9) * 0.04); k.g.scale.setScalar(big)
  tails(dt, big, w, nose); cord(); if (S.view === null) { hoops(ctx, dt); cam(ctx, dt) } else hoop.visible = false
}
const E = new THREE.Vector3(), O = new THREE.Vector3()
function tails(dt: number, big: number, w: THREE.Vector2, nose: THREE.Vector3) {
  const t = k!, D = 0.34 * big, n = Math.ceil(dt * 60), h = dt / n; E.copy(at).addScaledVector(nose, -1.86 * big)
  for (let s = 0; s < n; s++) { for (let i = 1; i <= SEG; i++) { const p = t.node[i], q = t.was[i]; O.copy(p).sub(q).multiplyScalar(0.94); if (O.length() > 1) O.setLength(1); q.copy(p); p.add(O); p.x += (w.x * 5 + Math.sin(S.t * 5 + i * 0.7) * 2.4) * h * h * 3; p.z += (w.y * 5 + Math.cos(S.t * 4.3 + i * 0.6) * 2.4) * h * h * 3; p.y -= 5 * h * h } t.node[0].lerpVectors(t.node[0], E, (s + 1) / n); for (let r = 0; r < 4; r++) for (let i = 1; i <= SEG; i++) { const a = t.node[i - 1], b = t.node[i]; O.subVectors(b, a); const l = O.length() || 1; b.copy(a).addScaledVector(O, D / l) } }
  const P = t.tail.geometry.attributes.position as THREE.BufferAttribute, A = P.array as Float32Array; for (let i = 0; i < t.seg.length; i++) { const n = t.seg[i], a = t.node[n], b = t.node[n + 1], u = -t.from[i * 3 + 1] / 0.34 - n, sx = t.from[i * 3] * big; A[i * 3] = a.x + (b.x - a.x) * u + rt.x * sx; A[i * 3 + 1] = a.y + (b.y - a.y) * u; A[i * 3 + 2] = a.z + (b.z - a.z) * u + rt.z * sx } P.needsUpdate = true
}
function cord() { const P = line.geometry.attributes.position as THREE.BufferAttribute, s = S.R * (S.down ? 0.002 : 0.022 + 0.05 * (1 - S.speed)); for (let i = 0; i < DOTS; i++) { const t = i / (DOTS - 1); P.setXYZ(i, hand.x + (at.x - hand.x) * t, hand.y + (at.y - hand.y) * t - Math.sin(t * Math.PI) * s, hand.z + (at.z - hand.z) * t) } P.needsUpdate = true }
function hoops(ctx: Ctx, dt: number) {
  const on = flown.i !== 5 /* the bells on the downs ask for something else */ && !S.first && S.t > 7 && !S.down && !S.coming, i = S.hoop % 7, side = Math.floor(S.hoop / 7) % 2 ? -1 : 1, [x, y] = HOOPS[i], a = S.w - x * side, c = Math.cos(y); if (on && !hoop.visible) hoop.scale.setScalar(0.01) /* they hang there and ask for nothing */; hoop.visible = on; if (!on) return
  hoop.position.set(hand.x + Math.sin(a) * c * S.R, hand.y + Math.sin(y) * S.R, hand.z + Math.cos(a) * c * S.R); hoop.lookAt(hand); hoop.scale.lerp(O.setScalar((1.1 + S.R * 0.045) * (1 + 0.04 * Math.sin(S.t * 2.4))), 1 - Math.exp(-dt * 3))
  if (Math.hypot((S.az - x * side) * c, S.el - y) > (1.1 + S.R * 0.045) / S.R * 0.9) return
  tone(ctx, NOTES[i], 2.2, 0.35); burst(ctx, hoop.position.x, hoop.position.y, hoop.position.z, { n: 14, reach: 3, up: 0.4 }); S.hoop++; hoop.scale.setScalar(0.01)
  if (S.hoop % 7 === 0) { KITE.rounds++; [523, 659, 784, 1047].forEach((q, n) => setTimeout(() => tone(ctx, q, 2.6, 0.3), 260 + n * 170)); if (KITE.pats < PATS.length) { KITE.pats++; ctx.ui.toast(`Seven hoops, and the wind lets you have a pattern: ${PATS[KITE.pats - 1].n}. The cloth is in the crate at Kite Overlook.`, { kind: 'good' }) } else ctx.ui.toast('Seven hoops, one after another, and nobody saw but you.', { kind: 'good' }) }
}
// ---------------------------------------------------------------- by night, with the owl's feather
let lamps: { id: SignId; g: THREE.Mesh; a: number; m: THREE.MeshBasicMaterial }[] | null = null, sky: THREE.Group | null = null, gaze = 0, spin = 0; const eyeAt = new THREE.Vector3(), FAR = 190
const NAMED: Record<SignId, string> = { star: 'North: one cold light, high up. That is Whitecap.', wind: 'A light that will not keep still, over Harrow Heath.', sun: 'Low and red, like a stove with the door open: the Amberlands.', water: 'South, a light and its reflection. The Saltings.', stone: 'Something green, under water or under trees. The Drowned Wood.', seed: 'Between the trunks of the Elderwood, a light the size of a seed.' }
/** A soft round light. */
function soft() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, '#ffffff66'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) }
/** Up to where the kite is, and look out. A cut, not a flight; then the lens only turns, and slowly, by your own hand. */
function rise(ctx: Ctx) {
  if (!sky) { sky = new THREE.Group(); lamps = SIGN_IDS.map((id, i) => { const b = new Batch(8900 + i), h = SIGNS[id].gap / 57.2958; carve(b, id, 8, 'glass', { w: 0.085 }); const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 2.4, 2.3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false }), g = new THREE.Mesh(b.geometry(), m), a = Math.atan2(Math.sin(h), -Math.cos(h)); g.renderOrder = 9; g.frustumCulled = false; g.position.set(Math.sin(a) * FAR, 11, Math.cos(a) * FAR); g.rotation.y = a + Math.PI; { const h = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), new THREE.MeshBasicMaterial({ map: soft(), color: '#4fb9c4', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false })); h.renderOrder = 8; g.add(h) } sky!.add(g); return { id, g, a, m } }); ctx.spaces.world.scene.add(sky) }
  eyeAt.copy(at).setY(at.y + 1); sky.position.copy(eyeAt); sky.visible = true; S.view = S.w - S.az; gaze = 0; spin = 0; line.visible = false; if (k) k.g.visible = k.tail.visible = false
  lens(); (ctx.cam as unknown as { snap?(): void }).snap?.(); ctx.audio.play('glide', { volume: 0.3, pitch: 0.7 }); if (!KITE.signs.length) ctx.ui.toast('The whole valley, asleep. And past the rim of it, all round, something is alight.', { kind: 'info' })
}
function lens() { const a = S.view ?? 0; f.position.copy(eyeAt); f.target.set(eyeAt.x + Math.sin(a) * 40, eyeAt.y - 1.5, eyeAt.z + Math.cos(a) * 40); f.fov = 58 }
/** Everything as it was: the string, the kite, and the lens behind you. */
function settle() { if (sky) sky.visible = false; f.fov = 66; if (S.view === null) return; S.view = null; if (k) k.g.visible = k.tail.visible = true; line.visible = S.on }
function owlsight(ctx: Ctx, dt: number, free: boolean) {
  const I = ctx.input; if (free && (I.pressed('rotate') || I.pressed('interact')) || ctx.clock.night < 0.4) { settle(); cam(ctx, 0); (ctx.cam as unknown as { snap?(): void }).snap?.(); return }
  spin += ((free ? -I.move.x * 0.42 : 0) - spin) * (1 - Math.exp(-dt * 3)); S.view! += spin * dt; lens(); let best: SignId | null = null, off = 0.2
  for (const l of lamps!) { const d = Math.abs(Math.atan2(Math.sin(l.a - S.view!), Math.cos(l.a - S.view!))); if (d < off) { off = d; best = l.id } const known = KITE.signs.includes(l.id); l.m.opacity += ((known ? 0.75 : 0.34) + (d < 0.2 ? 0.25 : 0) + 0.08 * Math.sin(ctx.time * 1.1 + l.a * 5) - l.m.opacity) * (1 - Math.exp(-dt * 1.6)); ((l.g.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = l.m.opacity * 0.3 }
  gaze = best && !KITE.signs.includes(best) ? gaze + dt : 0
  if (best && gaze > 0.9) { gaze = 0; KITE.signs.push(best); tone(ctx, NOTES[KITE.signs.length - 1], 3, 0.3); ctx.ui.toast(NAMED[best], { kind: 'info' }); if (KITE.signs.length === 6) { ctx.audio.play('done'); ctx.ui.toast('Six lights, all the way round, and this valley in the middle. An owl has known about it for years. It did not think that you would ask.', { kind: 'good' }) } ctx.save.write() }
  bar(ctx, [{ a: 'rotate', label: 'Back to your paws' }], 'turn left or right')
}
const still = new THREE.Vector3()
/** Behind you, looking up to where both you and the kite are in the picture. */
function cam(ctx: Ctx, dt: number) {
  const p = ctx.player.position, steady = settings.calmCamera || settings.reducedMotion, from = steady ? still.set(p.x + Math.sin(look.az) * 0.4, p.y + 0.66, p.z + Math.cos(look.az) * 0.4) : hand // the paws turn and lift, the lens need not
  const calm = settings.calmCamera || settings.reducedMotion, e = dt ? 1 - Math.exp(-dt * (calm ? 0.5 : 1.6)) : 1, a = S.w - S.az * (calm ? 0.35 : 0.6), cl0 = Math.max(0.1, S.el * 0.42); look.az += Math.atan2(Math.sin(a - look.az), Math.cos(a - look.az)) * e; look.el += (cl0 - look.el) * e; const s = Math.sin(look.az), q = Math.cos(look.az), tall = innerWidth < innerHeight; let d = tall ? 7 : 5.6
  const C = ctx.spaces.world.colliders; for (const o of C) if (o.kind === 'circle' && (o.y1 ?? 99) > from.y + 0.3 && (o.y0 ?? -99) < from.y + 1) { const lx = from.x - o.x, lz = from.z - o.z, along = lx * s + lz * q, off = Math.abs(lx * q - lz * s); if (along > 0.6 && along < d + 0.6 && off < o.r + 0.4) d = Math.max(2.4, along - o.r - 0.5) }
  f.position.set(from.x - s * d - q * 0.8, from.y + 0.45 - look.el * 0.5, from.z - q * d + s * 0.8); f.position.y = Math.max(f.position.y, ctx.space.groundAt(f.position.x, f.position.z, from.y + 1) + 0.35); const c = Math.cos(look.el); const F = d + S.R; f.target.set(f.position.x + s * c * F, f.position.y + Math.sin(look.el) * F, f.position.z + q * c * F)
}
/** Is there sky enough here, the way the wind blows? */
/** How much is in the way from here, that way: 0 for open sky; hills, walls and the crowns of trees up to where the kite hangs. */
function shut(px: number, py: number, pz: number, a: number, solid: Collider[]) {
  const s = Math.sin(a), q = Math.cos(a); let n = 0; for (let d = 4; d < 26; d += 3) n += Math.max(0, heightAt(px + s * d, pz + q * d) - py - 1 - d * 0.3)
  const block = (x: number, z: number, top: number, wide: number) => { const on = x * s + z * q, off = Math.abs(x * q - z * s); if (on < -1 || on > 25) return; const over = top - py - 1.2 - Math.max(0, on) * 0.34, side = wide + 0.8 + Math.max(0, on) * 0.2 - off; if (over > 0 && side > 0) n += Math.min(1, side) * Math.min(3, over) }
  for (const t of treeList()) if (Math.abs(t.x - px) < 30 && Math.abs(t.z - pz) < 30) block(t.x - px, t.z - pz, t.y + t.height, t.height * (t.kind === 'pine' ? 0.2 : 0.32)); for (const c of solid) block(c.x - px, c.z - pz, c.y1!, c.kind === 'circle' ? c.r : Math.max(c.hx, c.hz)); return n
}
/** Where to stand and which way to send it: here and down the wind if that is open; else a little across the wind; near the crate also a few steps aside. */
let bend = 0; const stand = new THREE.Vector3()
function open(ctx: Ctx, about: boolean) {
  const P = ctx.player.position, w = ctx.uniforms.uWind.value, a = Math.atan2(w.x, w.y), W = ctx.spaces.world; if (ctx.space.id !== 'world' || waterAt(P.x, P.z) > P.y + 0.05) return false
  const near = [...W.colliders].filter(c => Math.abs(c.x - P.x) < 42 && Math.abs(c.z - P.z) < 42), solid = near.filter(c => (c.y1 ?? 999) > P.y + 2.5 && (c.y1 ?? 999) < P.y + 40); let best = 1e9
  for (const r of about ? [0, 3, 6, 9, 12] : [0]) for (let i = 0; i < (r ? 12 : 1); i++) { const x = P.x + Math.sin(i * 0.5236) * r, z = P.z + Math.cos(i * 0.5236) * r, y = W.groundAt(x, z); if (r) { let ok = Math.abs(y - P.y) < 1.5 && waterAt(x, z) < y; for (let k = 1; ok && k <= r; k++) { const u = P.x + (x - P.x) * k / r, v = P.z + (z - P.z) * k / r; if (Math.abs(W.groundAt(u, v) - P.y) > 1.5 || near.some(c => (c.y1 ?? 999) > P.y - 0.3 && Math.hypot(c.x - u, c.z - v) < (c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz)) + 0.45)) ok = false } if (!ok) continue }
    for (const b of about ? [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2] : [0, 0.25, -0.25, 0.5, -0.5]) { const n = shut(x, y, z, a + b, solid), cost = n * 3 + Math.abs(b) * 0.8 + r * 0.12; if (cost < best && (about || n < 0.4)) { best = cost; bend = b; stand.set(x, y, z) } } }
  return best < 1e9
}
const NAMES = ['Red', 'Orange', 'Honey', 'Straw', 'Moss', 'Teal', 'Blue', 'Violet', 'Pink', 'Cream', 'Ink'], daysOf = (ctx: Ctx) => { const d = Math.max(1, Math.floor(ctx.clock.day)); return `${WEEK[(d - 1) % 7]}, day ${d}, at Kite Overlook` }
/** The picture of it and the words about it in the bag are of this one. */
function words(ctx: Ctx) {
  const c = KITE.mine; if (!c) return; const n = (h: string) => NAMES[COLS.indexOf(h)] ?? '', a = n(c.a), b = n(c.b).toLowerCase(), pat = PATS.find(p => p.id === c.p)?.n.toLowerCase(), pl = PLUMES.find(p => p.id === c.f)
  ctx.items.register([{ ...ctx.items.get('kite'), desc: `${a === n(c.b) ? `${a} cloth all over` : `${a} and ${b} cloth, ${c.p === 'quarters' ? 'in quarters' : c.p === 'stripes' ? 'in stripes' : `with ${c.p === 'eyes' ? '' : 'a '}${pat}`}`}, two sticks and a good deal of string.${pl ? ` ${pl.name} at the nose.` : ''} It wants open sky.`, color: c.a, made: KITE.day || 'At Kite Overlook' }]); ctx.items.redraw('kite')
}
function out(ctx: Ctx) { if (!KITE.mine) return; const P = ctx.player.position; if (open(ctx, flown.pegs.some(g => Math.hypot(g.at.x - P.x, g.at.z - P.z) < 16) /* by the crate one is shown to the open side */)) start(ctx, KITE.mine, null, true); else ctx.ui.toast('The branches would have it here. It wants open sky, on the side the wind blows to.', { kind: 'info' }) }
function workshop(ctx: Ctx) {
  const c: Cloth = { ...(KITE.mine ?? { a: COLS[5], b: COLS[3], p: 'quarters' }) }, e = el('div', 'pl-kite'), cv = el('canvas'); cv.width = cv.height = 380; cv.style.cssText = 'display:block;width:190px;height:190px;margin:0 auto 6px'
  const draw = () => { const g = cv.getContext('2d')!, pat = PATS.find(p => p.id === c.p)!; g.clearRect(0, 0, 380, 380); const I = g.createImageData(380, 380), rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = rgb(c.a), B = rgb(c.b); for (let y = 0; y < 380; y++) for (let x = 0; x < 380; x++) { const v = 1 - y / 190, u = (x - 190) / 140, w = v > 0.2 ? (1 - v) / 0.8 : (v + 1) / 1.2; if (Math.abs(u) > w) continue; const q = pat.f(u, v) ? B : A, l = u * (v - 0.2) > 0 ? 1 : 0.93, o = (y * 380 + x) * 4; I.data[o] = q[0] * l; I.data[o + 1] = q[1] * l; I.data[o + 2] = q[2] * l; I.data[o + 3] = 255 } g.putImageData(I, 0, 0); const w = c.f ? PLUMES.find(q => q.id === c.f) : null; if (w) for (const e of [-1, 1, 0]) { g.save(); g.translate(190 + e * 5, 42); g.scale(1.3, 1.3); g.rotate(e * 0.55); g.beginPath(); g.moveTo(0, 10); g.quadraticCurveTo(-13, -8, 0, -32); g.quadraticCurveTo(13, -8, 0, 10); g.fillStyle = w.c[0]; g.fill(); g.beginPath(); g.moveTo(-6, -17); g.quadraticCurveTo(0, -20, 6, -17); g.lineTo(0, -32); g.fillStyle = w.c[2]; g.fill(); g.restore() } }
  const row = (name: string, items: { v: string; l: string; c?: string }[], key: 'a' | 'b' | 'p' | 'f') => { const r = el('div', 'pl-row'); r.append(el('b', '', name)); for (const it of items) { const b = el('button', it.c ? 'sw' : 'pt', it.c ? '' : it.l); b.type = 'button'; b.setAttribute('aria-label', it.l); if (it.c) b.style.background = it.c; const mark = () => b.setAttribute('aria-pressed', String((c[key] ?? '') === it.v)); mark(); b.onclick = () => { c[key] = it.v; ctx.audio.play('ui-click'); for (const o of r.querySelectorAll('button')) o.setAttribute('aria-pressed', 'false'); mark(); draw() }; r.append(b) } return r }
  const cols = COLS.map((q, i) => ({ v: q, l: NAMES[i], c: q })), keep = () => { const first = !KITE.mine; KITE.mine = c; KITE.day = daysOf(ctx); words(ctx); if (!ctx.inventory.count('kite')) ctx.inventory.add('kite', 1); if (first) ctx.ui.toast('Your own kite. It is in your bag: fly it wherever there is open sky.', { kind: 'good' }) }
  const st = el('style'); st.textContent = '.pl-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}.pl-row b{width:100%;font-weight:600}.pl-row button{min-width:44px;height:44px;border:0;border-radius:4px;cursor:pointer;font:inherit;background:#0002;color:inherit;padding:0 10px}.pl-row button.sw{padding:0}.pl-row button[aria-pressed=true]{outline:3px solid var(--plum,#b5215a);outline-offset:1px}.pl-two{display:flex;gap:8px;margin-top:12px}.pl-two button{flex:1}'
  const two = el('div', 'pl-two'); two.append(btn('Fly it', () => { keep(); ctx.ui.close('kite'); setTimeout(() => out(ctx), 60) }, 'btn main'), btn('Take it along', () => { keep(); ctx.ui.close('kite') })); e.append(st, cv, row('Cloth', cols, 'a'), row('And cloth', cols, 'b'), row('Pattern', PATS.slice(0, KITE.pats).map(p => ({ v: p.id, l: p.n })), 'p')); if (plumes.have.length) e.append(row('Feather', [{ v: '', l: 'None' }, ...PLUMES.filter(p => plumes.have.includes(p.id)).map(p => ({ v: p.id, l: p.name }))], 'f')); if (KITE.high) e.append(el('p', '', `Highest so far: ${KITE.high} metres.`)); e.append(two); draw(); ctx.ui.open({ id: 'kite', title: 'Make a kite', element: e, width: 'narrow' })
}
export function kite(ctx: Ctx) {
  ctx.save.slice<typeof KITE>('kite', { save: () => KITE, load: d => { Object.assign(KITE, d); KITE.signs ??= [] } })
  ctx.items.register([{ id: 'kite', name: 'Your kite', category: 'keepsake', desc: 'Two sticks, some cloth and a good deal of string. It wants open sky.', value: 0, rarity: 1, color: '#3f8f8a', build: () => { const q = new Batch(79), g = new THREE.Group(); sheet(q, KITE.mine ?? { a: COLS[5], b: COLS[3], p: 'quarters' }, 0.5); q.use('cloth', '#e0a83a'); q.tube(sag([0, -0.6, 0], [0.3, -0.5, 0.05], 0.1, 8), 0.02, 5, false); const m = q.mesh(uberDouble); m.position.y = 0.62; g.add(m); return g } }]); words(ctx)
  registerItemAction({ id: 'fly-kite', label: 'Fly it', icon: 'star', main: true, when: d => d.id === 'kite', run: () => { ctx.ui.close(); setTimeout(() => out(ctx), 60) } })
  line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(DOTS * 3), 3)), new THREE.LineBasicMaterial({ color: '#efe2c0', transparent: true, opacity: 0.9 })); line.frustumCulled = false; line.visible = false
  const q = new Batch(80); q.use('wood', '#9a6b41'); q.push(0, 0, 0, 0, 0, Math.PI / 2); q.cyl(0.035, 0.035, 0.4, 0, -0.2, 0, 8); q.use('cloth', '#efe2c0'); q.cyl(0.085, 0.085, 0.15, 0, -0.075, 0, 12); q.use('wood', '#b98a58'); q.cyl(0.12, 0.12, 0.025, 0, 0.075, 0, 14); q.cyl(0.12, 0.12, 0.025, 0, -0.1, 0, 14); q.pop(); reel = q.mesh(uberDouble); reel.visible = false
  hoop = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 10, 56), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 0.9), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); hoop.visible = false; hoop.renderOrder = 4; ctx.spaces.world.scene.add(line, reel, hoop)
  flown.pegs.forEach((g, i) => ctx.interactables.add({ space: 'world', position: g.at, radius: 2, priority: 1, prompt: () => S.on || cool < 0.6 ? null : 'Take the string', interact: () => { flown.i = i; start(ctx, { a: g.cols[0], b: g.cols[1], p: 'quarters' }, () => { flown.i = -1 }) } }))
  if (flown.crate) ctx.interactables.add({ space: 'world', position: flown.crate, radius: 2, priority: 1, prompt: () => S.on || cool < 0.6 ? null : KITE.mine ? 'New cloth for your kite' : 'Make a kite of your own', interact: () => workshop(ctx) })
  const go = (c: Ctx) => { const p = flown.pegs[2].at; c.player.teleport(p.x - 0.8, p.z - 0.8, 0.6) }; dev({ group: 'Activities', label: 'Kites', find: 'kite overlook string wind', state: () => S.on ? `${Math.round(S.high)} m` : 'on their pegs', actions: { Go: go, Fly: c => { go(c); start(c, KITE.mine ?? { a: COLS[0], b: COLS[9], p: 'quarters' }) }, 'All patterns': () => { KITE.pats = PATS.length }, Workshop: c => { go(c); workshop(c) }, 'By night, with the owl': c => { go(c); c.clock.hour = 23; if (!plumes.have.includes('owl')) plumes.have.push('owl'); KITE.mine = { a: COLS[6], b: COLS[9], p: 'moon', f: 'owl' }; start(c, KITE.mine) } } })
}
export function kiteTick(_ctx: Ctx, dt: number) { cool += dt }
