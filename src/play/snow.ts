/** Skis, a snowboard and skates. One lean is the whole of it: the edge bites, the line bends, and what the line does to the slope is the speed.
 *  Across the hill it goes slowly, down it goes fast, and nobody is ever told to brake. Skis answer at once, the board draws long arcs, skates glide on for ever.
 *  What is drawn in the snow and the ice stays until it snows. A fall is a seat in the powder.
 *  The lens stands behind, level, and turns only slowly (settings.calmCamera): speed is in the snow, the sound and the tracks, never in the picture's edges. */
import * as THREE from 'three'
import type { Carry, Ctx, Sport } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { quiet } from '../core/interact.ts'
import { settings } from '../core/settings.ts'
import { Batch } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { padActive } from '../ui/hud.ts'
import { registerItemAction } from '../ui/registry.ts'
import { onIce, skate } from '../world/ice.ts'
import { canGo } from '../world/layout.ts'
import { falling, press } from '../world/prints.ts'
import { chairTest, ride } from '../world/wide/snowcross.ts'
import { spray as powder, track } from '../world/snowplay.ts'
import { wideReady } from '../world/wide/ground.ts'
import { runAt } from '../world/wide/plan.ts'
import { soil, soilAt } from '../world/wide/soil.ts'
import { bar } from './bar.ts'
import { sledgeTest } from './sledge.ts'

const V = () => new THREE.Vector3(), cl = THREE.MathUtils.clamp, sm = THREE.MathUtils.smoothstep, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export type Kind = 'skis' | 'board' | 'skates'
interface Feel { name: string; /** how long until a lean has come */ lean: number; /** fastest turn, rad/s */ turn: number; /** what the edge holds sideways, m/s2 */ hold: number; /** thickness of the air */ drag: number; rub: number; /** pushing along on the flat: up to, how hard */ push: [number, number]; pop: number }
export const FEEL: Record<Kind, Feel> = {
  skis: { name: 'Skis', lean: 0.13, turn: 1.85, hold: 12, drag: 0.0165, rub: 0.32, push: [3.4, 3.2], pop: 2.6 },
  board: { name: 'Snowboard', lean: 0.27, turn: 1.15, hold: 7.4, drag: 0.018, rub: 0.36, push: [2.6, 2.6], pop: 3.1 },
  skates: { name: 'Skates', lean: 0.2, turn: 1.5, hold: 8.4, drag: 0.016, rub: 0.05, push: [7.2, 2.5], pop: 2.3 },
}
const ID: Record<Kind, string> = { skis: 'skis', board: 'snowboard', skates: 'skates' }, KINDS = Object.keys(ID) as Kind[]
const PAINT: Record<Kind, [string, string] | null> = { skis: null, board: ['#2f6f7c', '#f0e4c8'], skates: null }
export const SNOW = { last: 'skis' as Kind, /** half the speed, for whoever likes it so */ calm: false, metres: 0 }
export const S = { on: false, kind: 'skis' as Kind, t: 9, x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, yaw: 0, edge: 0, side: 0, air: 0, load: 0, brake: 0, across: 0, grab: 0, spin: 0, turned: 0, stroke: -1, down: 0, still: 0, speed: 0, powder: 0, /** 0 lying before them .. 1 on */ don: 1, leaving: false }
const o1 = soil(), snowAt = (x: number, z: number) => wideReady() ? soilAt(x, z, o1).snow : 0
const slides = (kind: Kind, x: number, z: number) => kind === 'skates' ? onIce(x, z) : onIce(x, z) || snowAt(x, z) > 0.35

// ---------------------------------------------------------------- what they leave: near by the snow itself (world/prints.ts), further off a line one can still read from the lift
const KEEP = 3600, trail = new Float32Array(KEEP * 5) /* x, y, z, half width, begins */; let nT = 0, headT = 0, snowed = 0, ribbon: THREE.Mesh | null = null, dirty = 0
const RV = /* glsl */`attribute float aW; varying float vD; varying vec3 vN; varying float vS; void main(){ vS = aW; vec4 w = modelMatrix * vec4(position, 1.); float d = distance(w.xyz, cameraPosition); vD = d; w.y += .02 + d * .0035; gl_Position = projectionMatrix * viewMatrix * w; }`
const RF = /* glsl */`varying float vD; varying float vS; uniform vec3 uCol; void main(){ float a = smoothstep(17., 30., vD) * (1. - smoothstep(170., 330., vD)) * .62 * (1. - smoothstep(.72, 1., abs(vS))); if (a < .01) discard; gl_FragColor = vec4(uCol, a); }`
export function model(k: Kind) { const b = new Batch(9700), g = new THREE.Group(), one = (x: number, w: number, len: number, a: string, c: string) => { for (let i = 0; i < 12; i++) { const t = i / 11, z = (t - 0.5) * len, y = 0.05 * sm(t, 0.75, 1) ** 2 + (k === 'board' ? 0.05 * sm(1 - t, 0.8, 1) ** 2 : 0); b.use('wood', i > 7 && i < 10 ? c : a, { v: 0.02 }); b.box(w * (i === 0 || i === 11 ? 0.7 : 1), 0.025, len / 9.6, x, y + 0.02, z, 0, 0, 0, 0.008) } }; if (k === 'skis') for (const e of [-1, 1]) one(e * 0.09, 0.09, 1.25, '#c8402f', '#f3e6c9'); else if (k === 'board') one(0, 0.27, 1.25, '#2f6f7c', '#f0e4c8'); else for (const e of [-1, 1]) { b.use('cloth', '#f1e7d2', { v: 0.03 }); b.blob(0.085, 0.075, 0.14, e * 0.12, 0.12, 0.02, { d: 4, amp: 0.02 }); b.lathe([[0.072, 0.12], [0.078, 0.26], [0.09, 0.3], [0, 0.3]], e * 0.12, 0, -0.03, 16); b.use('cloth', '#c8402f'); b.cyl(0.092, 0.092, 0.05, e * 0.12, 0.27, -0.03, 16); b.use('metal', '#cfd8dc', { rough: 0.2 }); b.box(0.014, 0.05, 0.3, e * 0.12, 0.025, 0.01) } const m = b.mesh(uber); if (k !== 'skates') { m.rotation.x = -1.2; m.position.y = 0.6 } g.add(m); return g }
function layTrail(x: number, y: number, z: number, w: number, begins: boolean) { const i = headT * 5; trail[i] = x; trail[i + 1] = y; trail[i + 2] = z; trail[i + 3] = w; trail[i + 4] = begins ? 1 : 0; headT = (headT + 1) % KEEP; nT = Math.min(KEEP, nT + 1); dirty++ }
function drawTrail() {
  if (!ribbon || !dirty) return; dirty = 0; const p = ribbon.geometry.getAttribute('position') as THREE.BufferAttribute, w = ribbon.geometry.getAttribute('aW') as THREE.BufferAttribute; let k = 0
  for (let q = 1; q < nT; q++) { const i = ((headT - nT + q + KEEP) % KEEP) * 5, j = ((headT - nT + q - 1 + KEEP) % KEEP) * 5; if (trail[i + 4]) continue; const dx = trail[i] - trail[j], dz = trail[i + 2] - trail[j + 2], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, a = trail[j + 3], b = trail[i + 3], v = [[j, a, 1], [i, b, 1], [i, b, -1], [j, a, 1], [i, b, -1], [j, a, -1]] as const; for (const [o, h, s] of v) { p.setXYZ(k, trail[o] + nx * h * s, trail[o + 1], trail[o + 2] + nz * h * s); w.setX(k, s); k++ } }
  ribbon.geometry.setDrawRange(0, k); p.needsUpdate = w.needsUpdate = true
}
/** A cloud of it, all round: a landing, a seat in the snow. */
const cloud = (x: number, y: number, z: number, n: number, v: number) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(); powder(x, y, z, Math.sin(a) * v, Math.cos(a) * v, 0.6) } }

// ---------------------------------------------------------------- firs: the snow under them slides one out again, and the lens keeps out of them
interface Fir { x: number; y: number; z: number; height: number; /** size, 1 for a middling one */ s: number }
let firs: Fir[] = [], firAt = { x: 1e9, z: 1e9, n: 0 }
/** Whitecap's firs are only known by their trunks (world/flora/lands.ts: 0.4 m thick for a middling one, and no top to it). */
const firsBy = (ctx: Ctx, x: number, z: number) => { const C = ctx.spaces.world.colliders, W = ctx.spaces.world; if (Math.hypot(x - firAt.x, z - firAt.z) > 5 || C.size !== firAt.n) { firAt = { x, z, n: C.size }; firs = []; for (const c of C) if (c.kind === 'circle' && c.y1 === undefined && c.r > 0.25 && c.r < 0.62 && Math.abs(c.x - x) < 16 && Math.abs(c.z - z) < 16) firs.push({ x: c.x, z: c.z, y: W.groundAt(c.x, c.z), s: c.r / 0.4, height: c.r / 0.4 * 9 }) } return firs }
/** How far back the lens can stand along yaw and pitch from here before a wall or the branches of a fir. */
function room(ctx: Ctx, x: number, y: number, z: number, yaw: number, pitch: number, most: number) {
  const q = Math.cos(pitch), dx = Math.sin(yaw) * q, dy = Math.sin(pitch), dz = Math.cos(yaw) * q; let lim = most
  for (const t of firsBy(ctx, x, z)) { const w = 2.4 * t.s, away = Math.hypot(t.x - x, t.z - z); if (away > most + w || away < w * 0.6 /* right under it: the opening does the rest */) continue; for (let s = 1.2; s < lim; s += 0.3) { const h = y + dy * s - t.y; if (h > t.height || h < 0) continue; if (Math.hypot(x + dx * s - t.x, z + dz * s - t.z) < w * (1 - h / t.height) + 0.25) { lim = s - 0.3; break } } }
  for (const c of ctx.spaces.world.colliders) { if (c.rail || Math.abs(c.x - x) > 14 || Math.abs(c.z - z) > 14 || (c.kind === 'circle' ? c.r < 0.7 : Math.max(c.hx, c.hz) < 1)) continue; const a = c.kind === 'circle' ? 0 : c.yaw ?? 0, u = Math.cos(a), w = Math.sin(a), eaves = c.kind === 'circle' ? 0.2 : Math.min(c.hx, c.hz) > 1.2 ? 0.55 : 0.25
    for (let s = 0.5; s < lim; s += 0.25) { const X = x + dx * s - c.x, Z = z + dz * s - c.z, Y = y + dy * s; if (Y > (c.y1 ?? 999) + 0.6 || Y < (c.y0 ?? -999)) continue; if (c.kind === 'circle' ? Math.hypot(X, Z) < c.r + eaves : Math.abs(X * u - Z * w) < c.hx + eaves && Math.abs(X * w + Z * u) < c.hz + eaves) { lim = s - 0.25; break } } }
  return Math.max(1.9, lim)
}

// ---------------------------------------------------------------- the ride
const eye = V(), ev = V(), want = V(), fl = { x: 0, z: 0 }
const G = 9.4
/** Something wants to be told how the ride goes (gates, figures): called for every small step. */
export const riders = new Set<{ step?(ctx: Ctx, ox: number, oz: number): void; end?(ctx: Ctx): void; hint?(): string | null; /** something to do with E just here, instead of taking them off */ near?(): { label: string; go(): void } | null }>()
/** `on`: they are on already, as after the chair. */
export function begin(ctx: Ctx, kind: Kind, face?: number, on = false) {
  if (S.on && !on || ctx.player.carried && !on) return false
  const W = ctx.spaces.world, P = ctx.player.position, f = FEEL[kind], g = (x: number, z: number) => W.groundAt(x, z, S.y + 0.6), yaw0 = face ?? ctx.player.yaw, calm = settings.calmCamera || settings.reducedMotion
  Object.assign(S, { on: true, kind, t: 0, x: P.x, y: P.y, z: P.z, vx: 0, vz: 0, vy: 0, yaw: yaw0, edge: 0, side: 0, air: 0, load: 0, brake: 0, across: 0, grab: 0, spin: 0, turned: 0, stroke: -1, down: 0, still: 0, speed: 0, powder: 0, don: on ? 1 : 0, leaving: false }); SNOW.last = kind; quiet.hides = () => true
  const snd = ctx.audio.held(kind === 'skis' ? 'ski' : kind === 'board' ? 'board' : 'skate'), rush = ctx.audio.held('rush'), deep = ctx.audio.held('powder'); ctx.audio.scene('slopes')
  let mine = yaw0 + Math.PI, looked = 0, turn = 0, course = yaw0, mark = 0, foot = 1, begins = true, sliced = 0, tilt = 0, nod = 0, clicked = 0, sprayed = 0, aloft = 0, pushing = 0; const lp = { x: P.x, z: P.z }; eye.set(P.x, P.y + 0.8, P.z); ev.set(0, 0, 0)
  const sport: Sport = { kind: kind === 'skis' ? 'ski' : kind === 'board' ? 'board' : 'skate', lean: 0, pace: 0, air: 0, ...(PAINT[kind] ? { paint: PAINT[kind] } : {}) }
  const sit = () => { S.down = 2.6; S.air = 0; S.vx *= 0.15; S.vz *= 0.15; cloud(S.x, S.y, S.z, 12, 2.6); ctx.audio.play('snow-land', { at: P }); if (kind !== 'skates') press('body', S.x, S.z, S.yaw, 0.9, 0.8) }
  // the lens stays on the side where it was and only comes a little nearer while things are put on and taken off; a cut only if it would look them in the face
  const view = (yaw: number): NonNullable<Carry['eye']> => { const by = wrap(ctx.cam.yaw - yaw - Math.PI); return { at: eye, dist: 5.8, pitch: 0.38, see: 1, ...(Math.abs(by) > 1.25 ? { yaw: yaw + Math.PI + Math.sign(by) * 0.5 } : {}) } }, lens = view(yaw0); let gap = on ? 5.8 : 4.4, gapV = 0; lens.dist = gap; if (!calm && !on) lens.always = true
  const stand = (dt: number, want: number) => { const to = room(ctx, eye.x, eye.y, eye.z, ctx.cam.yaw, ctx.cam.pitch, want), d = to - gap, soon = d < -1; gapV += cl(cl(d * 1.8, soon ? -6 : -1.5, 0.9) - gapV, -(soon ? 14 : 2) * dt, (gapV < -1.5 ? 14 : 2) * dt); gap = Math.max(1.9, gap + gapV * dt); lens.dist = gap; lens.see = 1 + 1.4 * cl((want - to) / 2.5, 0, 1) }
  const c: Carry = { sport, speed: 0, tilt: 0, eye: lens, off() { clear(false); snd.stop(); rush.stop(); deep.stop(); ctx.audio.scene(null); S.on = false; S.t = 0; bar(ctx, null); quiet.hides = null; for (const r of riders) r.end?.(ctx); ctx.save.write() }, at(dt, p) {
    S.t += dt; if (S.don < 1 || S.leaving) { // one foot, the other foot, and a small hop; off again the other way round
      S.don = cl(S.don + (S.leaving ? -dt / 1.9 : dt / 2.4), 0, 1); const n = Math.floor(S.don * 3); if (n !== clicked) { clicked = n; ctx.audio.play('set', { at: P, volume: 0.6, pitch: 1 + n * 0.08 }) } S.speed = S.vx = S.vz = 0; sport.don = S.don; sport.lean = sport.pace = sport.plough = sport.air = 0; S.y = g(S.x, S.z); p.set(S.x, S.y, S.z); want.set(S.x, S.y + 0.7, S.z); eye.lerp(want, 1 - Math.exp(-dt * 3)); ev.set(0, 0, 0); stand(dt, 4.4); bar(ctx, []); if (S.don > 0.9999) { S.don = 1; delete sport.don; mine = ctx.cam.yaw; course = S.yaw; turn = 0; if (!calm) { c.eye = undefined; ctx.cam.yaw = mine = S.yaw + Math.PI } } if (S.leaving && S.don <= 0) ctx.player.carry(null); return S.yaw }
    const I = ctx.input, free = !I.locked && !ctx.ui.openPanel && S.down <= 0, m = free ? I.move : { x: 0, y: 0 }, jump = free && S.t > 0.4 && I.down('jump'), slow = SNOW.calm ? 4 : 1; if (free && S.t > 0.6 && I.pressed('rotate')) { SNOW.calm = !SNOW.calm; ctx.ui.toast(SNOW.calm ? 'Half as fast from now on. The mountain does not mind.' : 'As fast as it goes, which is not very.', { kind: 'info' }) }
    for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 90) { const h = Math.min(left, 1 / 90); let s = Math.sin(S.yaw), k = Math.cos(S.yaw); const E = 0.9; fl.x = (g(S.x - E, S.z) - g(S.x + E, S.z)) / (2 * E); fl.z = (g(S.x, S.z - E) - g(S.x, S.z + E)) / (2 * E); const st = 1 / (1 + fl.x * fl.x + fl.z * fl.z); let v = S.vx * s + S.vz * k, w = S.vx * k - S.vz * s /* along, and to the left */; S.speed = Math.hypot(S.vx, S.vz)
      const ice = onIce(S.x, S.z), good = slides(kind, S.x, S.z), down = S.down > 0; if (down) S.down = Math.max(0, S.down - h)
      S.edge += (cl(-m.x * 1.4, -1, 1) /* pushing and leaning at once is still a whole lean */ - S.edge) * (1 - Math.exp(-h / f.lean)); const braking = m.y < -0.3; S.brake += ((braking ? 1 : 0) - S.brake) * (1 - Math.exp(-h * 6))
      if (S.air <= 0) {
        // the edge: as tight as the speed lets it hold
        const pirouette = kind === 'skates' && jump && ice; const most = Math.min(f.turn, f.hold / Math.max(1, Math.abs(v))), bend = S.edge * most * Math.min(1, 0.45 + Math.abs(v) * 0.4); let y = pirouette ? 0 : bend; if (!pirouette && Math.abs(m.x) < 0.15 && kind !== 'skates' && Math.hypot(fl.x, fl.z) > 0.07) y += cl(wrap(Math.atan2(fl.x, fl.z) - S.yaw), -1, 1) * 0.28 * sm(6 - S.speed, 0, 5) // left alone, it finds the way down by itself, slowly
        S.spin += ((pirouette ? 6.2 : 0) - S.spin) * (1 - Math.exp(-h * (pirouette ? 2 : 4))); S.turned += S.spin * h; S.yaw += y * h; s = Math.sin(S.yaw); k = Math.cos(S.yaw); v = S.vx * s + S.vz * k; w = S.vx * k - S.vz * s
        // the hill, and what the snow takes back
        const gx = fl.x * G * st, gz = fl.z * G * st; v += (gx * s + gz * k) * h; w += (gx * k - gz * s) * h * (0.25 + 0.75 * S.brake * 0.4)
        const grip = kind === 'skates' ? 3 + 9 * Math.abs(S.edge) : 3.4 + 8 * Math.abs(S.edge), was = w; w *= Math.exp(-h * grip * (1 - 0.72 * S.brake)); v = Math.sign(v || 1) * Math.sqrt(v * v + (was * was - w * w) * (0.55 + 0.42 * Math.abs(S.edge)) * (1 - S.brake)) /* a carved turn keeps what it has, a skidded one does not */; S.side = w
        const soft = ice ? 0 : S.powder; v -= Math.sign(v) * Math.min(Math.abs(v), (f.rub + soft * 0.35 + (good ? 0 : 5.5) + S.brake * (kind === 'skates' ? 5 : 6.6) + v * v * f.drag * slow * (1 + soft * 0.35)) * h)
        // poles, a foot, a stroke of the skate
        const lim = f.push[0] / (SNOW.calm ? 1.6 : 1) * (kind === 'skates' ? 1 - 0.42 * sm(Math.abs(S.edge), 0.4, 0.9) : 1) /* figures are small, and slow */, go = m.y > 0.3 && !braking && !down && !pirouette; if (go && v < lim) { if (kind === 'skates') { if (S.stroke < 0) { S.stroke = 0; foot = -foot; ctx.audio.play('skate-push', { at: P, volume: 0.5, pitch: 0.95 + Math.random() * 0.12 }) } } else v += (f.push[1] + Math.max(0, -(gx * s + gz * k))) * h * (v < 1.3 ? 1.5 : 1) }
        if (S.stroke >= 0) { S.stroke += h / 0.78; v += Math.sin(Math.min(1, S.stroke) * Math.PI) * f.push[1] * 1.5 * h * sm(lim + 0.6 - v, 0, 1.6); if (S.stroke >= 1) S.stroke = -1 }
        if (kind !== 'skates' && go && v >= lim * 0.98 && v < lim + 0.4) v += 0
        S.vx = s * v + k * w; S.vz = k * v - s * w
        // down in the knees, and up
        if (jump && kind !== 'skates') S.load = Math.min(1, S.load + h * 1.7)
        else if (S.load > 0) { S.vy = Math.max(0, S.vy) + f.pop + S.load * 1.7; S.load = 0; S.air = 1e-3; S.turned = 0; ctx.audio.play('jump', { at: P, volume: 0.3 }); cloud(S.x, S.y, S.z, 3, 1) }
      } else { // in the air the body turns, not the way it goes
        const r = -m.x * (kind === 'board' ? 3.6 : 3.2); S.spin += (r - S.spin) * (1 - Math.exp(-h * 5)); S.yaw += S.spin * h; S.turned += S.spin * h; S.grab += ((jump ? 1 : 0) - S.grab) * (1 - Math.exp(-h * 9)) }
      const ox = S.x, oz = S.z; S.x += S.vx * h; S.z += S.vz * h; const b = bump(ctx); if (b) { const v2 = S.vx * b.x + S.vz * b.z; if (v2 < 0) { S.vx -= b.x * v2 * 1.1; S.vz -= b.z * v2 * 1.1 } if (v2 < -4.5 && !down) sit() }
      if (kind !== 'skates') for (const t of firsBy(ctx, S.x, S.z)) { const a = S.x - t.x, b2 = S.z - t.z, d = Math.hypot(a, b2), r = 1.7 * t.s; if (d < r && d > 0.05 && S.y < t.y + 2) { const k2 = 9 * (1 - d / r) * h; S.vx += a / d * k2; S.vz += b2 / d * k2 } }
      if (!canGo(S.x, S.z) || !onIce(S.x, S.z) && W.waterAt(S.x, S.z) > g(S.x, S.z) + 0.05) { S.x = ox; S.z = oz; S.vx *= -0.1; S.vz *= -0.1 }
      const gy = g(S.x, S.z), rise = -(fl.x * S.vx + fl.z * S.vz) // how fast the ground itself comes up
      if (S.air > 0) { S.air += h; S.vy -= G * h; S.y += S.vy * h; if (S.y <= gy) { const hard = rise - S.vy; S.y = gy; const off = Math.abs(wrap(S.yaw - Math.atan2(S.vx, S.vz))), fast = S.speed > 3; if (S.air > 0.3) { ctx.audio.play('snow-land', { at: P, volume: cl(hard / 8, 0.15, 0.7) }); cloud(S.x, gy, S.z, Math.round(cl(hard * 1.6, 3, 12)), cl(hard * 0.4, 1, 3)) } if (fast && off > 1.25 && off < 1.9 && S.air > 0.45) sit(); else if (off > 1.9) S.yaw += Math.PI /* landed backwards: they turn round again as they go */; S.air = 0; S.grab = 0; S.spin = 0; S.vy = rise } }
      else { S.vy -= G * h; const ball = S.y + S.vy * h; if (gy > ball || S.speed < 4 || S.vy - rise < 0.8) { S.y = gy; S.vy = S.speed < 4 ? rise : Math.max(S.vy, rise) } else { S.air = h; S.turned = 0; S.y = ball } }
      SNOW.metres += Math.hypot(S.x - ox, S.z - oz); for (const r of riders) r.step?.(ctx, ox, oz)
      // tracks
      const d = Math.hypot(S.x - lp.x, S.z - lp.z), step = kind === 'skates' ? 0.14 : 0.3; if (S.air > 0) { begins = true; lp.x = S.x; lp.z = S.z } else if (d > step) { const ice2 = onIce(S.x, S.z), e = Math.abs(S.edge) * Math.min(1, S.speed / 4), s2 = Math.sin(S.yaw), k2 = Math.cos(S.yaw); if (ice2) { if (kind === 'skates' && S.spin < 1) for (const o of S.stroke >= 0 ? [foot] : e > 0.5 ? [Math.sign(S.edge)] : [-1, 1]) skate(S.x + k2 * o * 0.1, S.z - s2 * o * 0.1, lp.x + k2 * o * 0.1, lp.z - s2 * o * 0.1, Math.max(0.35, e, S.brake)) }
        else if (!begins && S.powder + e > 0.02) { const wide = 0.07 + Math.min(0.28, Math.abs(S.side) * 0.07 + S.brake * 0.26); { const tip = -S.edge * Math.min(1, S.speed / 4); if (kind === 'skis') for (const o of [-1, 1]) track('ski', S.x + k2 * o * 0.13, S.z - s2 * o * 0.13, lp.x + k2 * o * 0.13, lp.z - s2 * o * 0.13, tip); else if (kind === 'board') track('board', S.x, S.z, lp.x, lp.z, tip) } }
        sliced += d; if (!ice2 && (sliced > 0.9 || begins)) { sliced = 0; layTrail(S.x, S.y, S.z, 0.1 + 0.14 * e + S.brake * 0.2, begins) } begins = false; lp.x = S.x; lp.z = S.z }
    }
    { const u = snowAt(S.x, S.z) * (runAt(S.x, S.z) > 0 ? 0.25 : 1) /* rolled flat on the runs */; S.powder += ((onIce(S.x, S.z) ? 0 : u) - S.powder) * (1 - Math.exp(-dt * 3)) }
    const v = S.speed, e = Math.abs(S.edge) * Math.min(1, v / 5), slip = Math.min(1, Math.abs(S.side) / 3), gnd = S.air <= 0; snd.set(gnd ? cl(v / 15, 0, 1) : 0, cl(e * 0.8 + slip * 0.4 + S.brake * 0.5, 0, 1)); deep.set(gnd && kind !== 'skates' ? cl(v / 14, 0, 1) * S.powder * 0.6 : 0); rush.set(cl(v / 17, 0, 1))
    // what flies: a little always, a fan of it from a set edge
    if (gnd && v > 1.5) { const s = Math.sin(S.yaw), k = Math.cos(S.yaw), out = -Math.sign(S.edge || 1), a = kind === 'skates' ? S.brake * 0.3 : cl(e * v * 0.1 + S.brake * v * 0.12 + S.powder * 0.08, 0, 1); if (a > 0.02) powder(S.x + k * out * 0.12 - s * 0.25, S.y, S.z - s * out * 0.12 - k * 0.25, S.vx * 0.3 + k * out * v * 0.3 * (e + S.brake), S.vz * 0.3 - s * out * v * 0.3 * (e + S.brake), a) }
    if (gnd && (S.brake > 0.7 && v > 4 || e > 0.8 && v > 9) && (sprayed -= dt) < 0) { sprayed = 0.8; ctx.audio.play('snow-spray', { at: P, volume: cl(v / 14, 0.15, 0.7) }) }
    if (v > 2.2) { ridden += dt; if (ridden > 0.8) clear(true) } else if (S.still > 2) { ridden = 0; clear(false) }
    // the body
    const T = ctx.time; S.across += (S.brake * 1.05 * Math.sign(S.edge || 1) - S.across) * (1 - Math.exp(-dt * 7)); aloft += ((S.air > 0.12 ? 1 : 0) - aloft) * (1 - Math.exp(-dt * 9)); pushing += ((S.stroke >= 0 || kind !== 'skates' && m.y > 0.3 && v < f.push[0] ? 1 : 0) - pushing) * (1 - Math.exp(-dt * 5))
    sport.lean = cl(S.edge * (gnd ? cl(0.4 + v * 0.1, 0, 1) : 0.3), -1, 1); sport.pace = cl(v / 14 + S.load * 0.35, 0, 1); sport.plough = kind === 'skis' ? S.brake : 0; sport.air = aloft; sport.grab = S.grab; if (S.down > 0) sport.tumble = 1 - S.down / 2.6; else delete sport.tumble
    if (kind === 'skates') { sport.stride = pushing; sport.spin = cl(S.spin / 5, 0, 1); sport.glide = pushing < 0.2 && v > 2.5 && sport.spin < 0.1 ? 0.8 : 0; sport.wobble = onIce(S.x, S.z) ? 0 : cl(v / 2, 0.2, 1) }
    tilt += ((S.down > 0 ? 0 : gnd ? cl((fl.x * Math.sin(S.yaw) + fl.z * Math.cos(S.yaw)) * -0.75, -0.4, 0.3) : -0.05) - tilt) * (1 - Math.exp(-dt * 8)); c.tilt = tilt; c.speed = kind !== 'skates' && pushing > 0.3 && v < 1.4 ? 0.8 : 0; void T
    p.set(S.x, S.y, S.z); const face = S.yaw + (gnd && kind !== 'skis' ? S.across * (kind === 'board' ? 0.8 : 1) : 0) + (kind === 'skates' && gnd ? S.turned : 0)
    { const o = 1.8, gy = W.groundAt(S.x + S.vx * 1.05, S.z + S.vz * 1.05, S.y + 6); const back = (d: number) => W.groundAt(S.x + S.vx * 0.5 + Math.sin(ctx.cam.yaw) * d, S.z + S.vz * 0.5 + Math.cos(ctx.cam.yaw) * d, S.y + 12); want.set(S.x + S.vx * 0.95, Math.max(gy + 0.55, back(5.4) + 0.85 - Math.sin(ctx.cam.pitch) * 5.6, back(3) + 0.7 - Math.sin(ctx.cam.pitch) * 3.1) /* never in the hill behind */, S.z + S.vz * 0.95); const ax = (want.x - eye.x) * o * o - ev.x * 2 * o, ay = (want.y - eye.y) * o * o - ev.y * 2 * o, az = (want.z - eye.z) * o * o - ev.z * 2 * o, l = Math.hypot(ax, ay, az), far = Math.hypot(want.x - eye.x, want.y - eye.y, want.z - eye.z), top = 4.6 + Math.min(2.1, Math.max(0, far - 2.5) * 2.2) + Math.max(0, eye.y - S.y - 1.5) * 7 /* over a lip it goes along: nobody drops out of their own picture */, lim = l > top ? top / l : 1; ev.x += ax * lim * dt; ev.y += ay * lim * dt; ev.z += az * lim * dt; eye.addScaledVector(ev, dt); if (c.eye) stand(dt, 5.8) }
    if (calm) { if (v > 1.2) course += wrap(Math.atan2(S.vx, S.vz) - course) * (1 - Math.exp(-dt * 0.9)) /* the way it goes on the whole, not each turn */; else course += wrap(S.yaw - course) * (1 - Math.exp(-dt * 0.5)); if (Math.abs(wrap(ctx.cam.yaw - mine)) > 0.004) looked = 2.5; else looked -= dt; const d = wrap(course + Math.PI - ctx.cam.yaw), w = looked < 0 && (v > 0.8 || Math.abs(m.x) > 0.3) ? Math.sign(d) * cl((Math.abs(d) - 0.22) * 0.5, 0, 0.29) : 0; turn += cl(w - turn, -0.3 * dt, 0.3 * dt); ctx.cam.yaw += turn * dt; mine = ctx.cam.yaw
      if (looked < 0) { const steep = (W.groundAt(S.x + Math.sin(mine) * 5.4, S.z + Math.cos(mine) * 5.4, S.y + 12) - W.groundAt(S.x - Math.sin(mine) * 5.4, S.z - Math.cos(mine) * 5.4, S.y + 6)) / 10.8, to = 0.38 + cl(steep - 0.25, 0, 0.45) * 0.5; nod += cl(cl((to - ctx.cam.pitch) * 0.6, -0.05, 0.05) - nod, -0.05 * dt, 0.05 * dt); ctx.cam.pitch += nod * dt } else nod = 0 } // steep: it looks down a little more, at most three degrees a second
    let say: string | null = null, here: { label: string; go(): void } | null = null; for (const r of riders) { say ??= r.hint?.() ?? null; if (gnd && S.t > 0.6) here ??= r.near?.() ?? null } const known = SNOW.metres > 900; bar(ctx, [{ a: 'jump', label: kind === 'skates' ? 'Spin' : S.air > 0 ? 'Grab' : 'Down, and up', hold: true }, ...(here ? [{ a: 'interact' as const, label: here.label }] : []), { a: 'secondary', label: 'Take them off'.replace('them', kind === 'board' ? 'it' : 'them') }, { a: 'rotate', label: SNOW.calm ? 'Faster again' : 'Half as fast' }], say ?? (kind === 'skates' ? 'push off, lean, stop' : v < 1.5 ? 'push, lean left and right, stop' : 'lean. Across the hill is slow, down it is fast'), known && v > 5 && !here ? 'gone' : 'edge')
    S.still = v < 0.3 && gnd ? S.still + dt : 0; if (free && here && I.pressed('interact')) here.go(); else if (free && S.t > 0.6 && gnd && v < 3.5 && I.pressed('secondary') || !slides(kind, S.x, S.z) && v < 0.4 && S.t > 4) S.leaving = true; else if (free && S.t > 0.6 && gnd && I.pressed('secondary')) ctx.ui.toast('Stop first. Lean back, or go across.', { kind: 'info' })
    return face
  } }
  ctx.player.carry(c); quiet.hides = () => true; if (on) { S.don = 1; S.on = true } return true
}
/** The chair takes one up with everything on, and sets one down on the snow again. */
function chair(ctx: Ctx) {
  if (S.kind === 'skates' || S.speed > 3.5) return null; for (const top of [false, true]) { const [x, z] = top ? chairTest.spot(chairTest.L - 2, -chairTest.HALF) : chairTest.spot(2, chairTest.HALF); if (Math.hypot(S.x - x, S.z - z) > 4.2) continue; const kind = S.kind; return { label: top ? 'Ride the chair down' : 'Take the chair up', go: () => ride(ctx, top, { gear: kind === 'board' ? 'board' : 'ski', paint: PAINT[kind] ?? ['#d2553f', '#f3e6cb'], landed: yaw => { begin(ctx, kind, yaw, true) } }) } } return null
}
/** While one rides there is only the hill: card, map and menu go, and are back when one has stood for two seconds. */
let ridden = 0; export const clear = (on: boolean) => { if (!on) ridden = 0; document.documentElement.classList.toggle('play-ride', on) }
{ const s = document.createElement('style'); s.textContent = '.pl-gear{position:fixed;left:20px;bottom:calc(92px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 14px 6px 8px;border:0;border-radius:4px;background:var(--paper,#dfe9dc);color:var(--ink,#1d3533);font:inherit;font-size:var(--t-m,16px);box-shadow:0 5px 14px -8px #000a;z-index:5;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .25s}.pl-gear.on{opacity:1;pointer-events:auto}.pl-gear b{min-width:30px;padding:3px 7px;border-radius:3px;background:var(--ink,#1d3533);color:var(--paper,#dfe9dc);font-size:.82em;text-align:center}.panel-open .pl-gear,.talking .pl-gear,.at-title .pl-gear,.play-look .pl-gear{opacity:0;pointer-events:none}@media (pointer:coarse){.pl-gear{bottom:auto;top:38%;min-height:54px}.pl-gear b{display:none}}' + '.leadline, .mini, .hud-top, .menubar { transition: opacity .6s } .play-ride .leadline, .play-ride .mini, .play-ride .hud-top, .play-ride .menubar, .play-ride .hint, .play-look .pl-bar, .play-look .vb-layer { opacity: 0 !important; pointer-events: none !important }'; document.head.append(s) }
/** Trees, posts, huts: set beside them; gives the way out. */
const bo = { x: 0, z: 0 }
function bump(ctx: Ctx) {
  let hit = false; for (const c of ctx.spaces.world.colliders) { const a = S.x - c.x, b = S.z - c.z; if (Math.abs(a) > 9 || Math.abs(b) > 9 || (c.y1 ?? 999) < S.y + 0.3 || (c.y0 ?? -99) > S.y + 1 || c.kind === 'circle' && c.r < 0.1 /* a marker on the run gives way */) continue
    if (c.kind === 'circle') { const d = Math.hypot(a, b), r = c.r + 0.34; if (d < r && d > 1e-4) { bo.x = a / d; bo.z = b / d; S.x = c.x + bo.x * r; S.z = c.z + bo.z * r; hit = true } } else { const y = c.yaw ?? 0, s = Math.sin(y), k = Math.cos(y), u = a * k - b * s, w = a * s + b * k, hx = c.hx + 0.34, hz = c.hz + 0.34; if (Math.abs(u) < hx && Math.abs(w) < hz) { let U = u, Q = w, nx = 0, nz = 0; if (hx - Math.abs(u) < hz - Math.abs(w)) { nx = Math.sign(u); U = nx * hx } else { nz = Math.sign(w); Q = nz * hz } S.x = c.x + U * k + Q * s; S.z = c.z - U * s + Q * k; bo.x = nx * k + nz * s; bo.z = -nx * s + nz * k; hit = true } } } return hit ? bo : null
}
const owned = (ctx: Ctx) => KINDS.filter(k => ctx.inventory.count(ID[k]))
/** Which of one's own things would do here. */
function fits(ctx: Ctx): Kind | null { const P = ctx.player.position, own = owned(ctx); if (!own.length || ctx.space.id !== 'world') return null; if (onIce(P.x, P.z) && ctx.player.state !== 'swim') return own.includes('skates') ? 'skates' : null; if (snowAt(P.x, P.z) < 0.5) return null; return SNOW.last !== 'skates' && own.includes(SNOW.last) ? SNOW.last : own.find(k => k !== 'skates') ?? null }
export function putOn(ctx: Ctx, kind: Kind) {
  const P = ctx.player.position; if (ctx.space.id !== 'world' || !slides(kind, P.x, P.z)) { ctx.ui.toast(kind === 'skates' ? 'They want ice. There is a frozen tarn up in Whitecap.' : 'It wants snow. There is a great deal of it in Whitecap.', { kind: 'info' }); return } begin(ctx, kind)
}
/** One picks; what one picks is put on, there and then. At the rack everything is for the taking. */
export async function choose(ctx: Ctx, rack = false, away = 0) {
  const P = ctx.player.position, ice = !rack && onIce(P.x, P.z), own = owned(ctx), can = KINDS.filter(k => (rack || own.includes(k)) && (rack || (k === 'skates') === ice)), tray = !ice && ctx.inventory.count('tray') > 0, names = can.map(k => FEEL[k].name); if (tray) names.push('The tea tray')
  let k = 0; if (rack || names.length > 1) k = await ctx.ui.dialogue([{ who: '', text: rack ? 'Skis that answer at once, a board that thinks in long curves, skates for the tarn, over there past the red houses. A label says: "Take. Bring back. Or don\'t."' : 'What shall it be?' }], names, { leave: true }); if (k < 0 || k >= names.length) return
  if (k === can.length) { sledgeTest.out(ctx); return } const kind = can[k]; if (!ctx.inventory.count(ID[kind])) { ctx.inventory.add(ID[kind], 1); ctx.save.write() }
  if (!slides(kind, P.x, P.z)) { ctx.ui.toast(kind === 'skates' ? 'They hang round your neck by their laces. On the ice they go on.' : 'Over your shoulder with it, and on to the snow.', { kind: 'info' }); return } setTimeout(() => begin(ctx, kind, rack ? away : undefined), 60)
}
export function snow(ctx: Ctx) {
  if (wideReady()) riders.add({ near: () => chair(ctx) })
  const W = ctx.spaces.world; 
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(KEEP * 18), 3)); g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(KEEP * 6), 1)); g.setDrawRange(0, 0); ribbon = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: RV, fragmentShader: RF, uniforms: { uCol: { value: new THREE.Color('#8fa6cf') } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); ribbon.frustumCulled = false; ribbon.name = 'play:tracks'; W.scene.add(ribbon) }
  const names: Record<Kind, [string, string, string]> = { skis: ['A pair of skis', 'Ash wood, red, with a cream stripe. They answer at once.', '#c8402f'], board: ['A snowboard', 'Blue-green, and wider than it looks. It thinks in long curves.', '#2f6f7c'], skates: ['Skates', 'White boots with red cuffs. On ice they go on, and on.', '#f1e7d2'] }
  ctx.items.register(KINDS.map(k => ({ id: ID[k], name: names[k][0], category: 'keepsake' as const, desc: names[k][1], value: 0, rarity: 1 as const, color: names[k][2], build: () => model(k) })));
  for (const k of KINDS) registerItemAction({ id: 'snow-' + k, label: k === 'board' ? 'Strap it on' : 'Put them on', icon: 'star', main: true, when: d => d.id === ID[k], run: () => { ctx.ui.close(); setTimeout(() => putOn(ctx, k), 60) } })
  offer = () => { if (S.on || S.t < 0.5 || ctx.player.carried || ctx.player.state === 'swim' || ctx.input.locked || ctx.ui.openPanel) return null; const k = fits(ctx); return k ? k === 'skates' ? 'Skates on' : owned(ctx).filter(q => q !== 'skates').length + (ctx.inventory.count('tray') ? 1 : 0) > 1 ? 'Something to ride' : k === 'board' ? 'Snowboard on' : 'Skis on' : null }
  ctx.save.slice('snow', { save: () => { const t: number[] = []; for (let q = Math.max(0, nT - 1400); q < nT; q++) { const i = ((headT - nT + q + KEEP) % KEEP) * 5; t.push(Math.round(trail[i] * 10), Math.round(trail[i + 1] * 10), Math.round(trail[i + 2] * 10), Math.round(trail[i + 3] * 100) * (trail[i + 4] ? -1 : 1)) } return { ...SNOW, metres: Math.round(SNOW.metres), trail: t } }, load: (d: Partial<typeof SNOW> & { trail?: number[] }) => { SNOW.last = d.last ?? 'skis'; SNOW.calm = !!d.calm; SNOW.metres = d.metres ?? 0; nT = headT = 0; dirty = 1; const t = d.trail ?? []; for (let i = 0; i + 3 < t.length; i += 4) layTrail(t[i] / 10, t[i + 1] / 10, t[i + 2] / 10, Math.abs(t[i + 3]) / 100, t[i + 3] < 0 || !i) } })
  const top = (c: Ctx, k: Kind, x: number, z: number, yaw: number) => { if (!c.inventory.count(ID[k])) c.inventory.add(ID[k], 1); c.player.carry(null); c.player.teleport(x, z, yaw); setTimeout(() => begin(c, k, yaw), 700) }
  dev({ group: 'Activities', label: 'Skis, snowboard, skates', find: 'snow ski snowboard skate ice slope whitecap carve', state: () => `${Math.round(SNOW.metres)} m so far${SNOW.calm ? ', half speed' : ''}`, actions: { 'Skis, from the top': c => top(c, 'skis', ...HILL), 'Board, from the top': c => top(c, 'board', ...HILL), 'Skates, small tarn': c => top(c, 'skates', 22, -470, 1.2), 'Skates, the lake': c => top(c, 'skates', 112, -575, 1.2), 'All three in the bag': c => { for (const k of KINDS) if (!c.inventory.count(ID[k])) c.inventory.add(ID[k], 1) }, 'Half speed on or off': () => { SNOW.calm = !SNOW.calm }, 'No tracks': () => { nT = headT = 0; dirty = 1 } } })
}
/** The top of all three runs, facing down the red one. */
const HILL: [number, number, number] = [-110, -604, 1.1]
/** What one has along to ride on has a key of its own, F, on and off: E belongs to the place one stands in. */
let offer: () => string | null = () => null, chip: HTMLButtonElement | null = null, chipKey = ''
function chipTick(ctx: Ctx) {
  const t = offer(), pad = padActive(), k = t ? t + pad : ''; if (k !== chipKey) { chipKey = k; if (!chip && t) { chip = document.createElement('button'); chip.type = 'button'; chip.tabIndex = -1; chip.className = 'pl-gear'; chip.addEventListener('pointerdown', e => { e.preventDefault(); if (offer()) void choose(ctx) }); document.body.append(chip) } if (chip) { if (t) { chip.innerHTML = `<b>${pad ? 'Y' : 'F'}</b>${t}`; chip.setAttribute('aria-label', t) } chip.classList.toggle('on', !!t) } }
  if (t && ctx.input.pressed('secondary')) void choose(ctx)
}
export function snowTick(ctx: Ctx, dt: number) {
  chipTick(ctx)
  if (!S.on) S.t += dt; drawTrail(); if (ribbon) { const n = ctx.clock.night; (ribbon.material as THREE.ShaderMaterial).uniforms.uCol.value.setRGB(0.36 - 0.24 * n, 0.45 - 0.29 * n, 0.68 - 0.4 * n) }
  if (nT && falling.now > 0) { if ((snowed += dt) > 40) { nT = headT = 0; dirty = 1; snowed = 0; if (ribbon) ribbon.geometry.setDrawRange(0, 0) } } else snowed = 0
}
export const snowTest = { S, firsBy, SNOW, FEEL, HILL, begin, putOn, fits: (c: Ctx) => fits(c), get tracks() { return nT } }
