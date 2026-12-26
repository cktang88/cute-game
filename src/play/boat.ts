/**
 * Rowing on the lake, in "Second Best". You sit facing the stern, as one does, so going forward the camera sees your face.
 * Each side has its oar: forward uses both, a turn leaves one of them out. Bottles drift on the water, one new one a day at most two,
 * and between them they say what happened to the first boat. She rows herself back to the pier when you have left her somewhere.
 */
import * as THREE from 'three'
import type { Carry, Collider, Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { settings } from '../core/settings.ts'
import { quiet } from '../core/interact.ts'
import { resolve } from '../core/space.ts'
import { Batch } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { first } from '../explore/places/beacons.ts'
import { rowing } from '../explore/places/water.ts'
import { tone } from '../explore/sound.ts'
import { btn, el } from '../ui/dom.ts'
import { heightAt, lakeDistAt, WATER_LEVEL } from '../world/layout.ts'
import { ripple } from '../world/water.ts'
import { bar } from './bar.ts'

/** What was in the bottles, in the order they are found. Seven neighbours, none of whom signs. */
export const NOTES = [
  'To whoever finds this. I was the last one to have the boat out, and I tied her up. It was a good knot. It was a fairly good knot. I have never told anybody.',
  'I borrowed Best on the Sunday, after dark, and I brought her back. I remember thinking that somebody ought to tie her up properly. It did not strike me that it was me.',
  'It was I who said that the rope would do another winter.',
  'I saw her go past my window in the night. I took it that somebody was in her, and that it was none of my business. It has been my business ever since.',
  'They have painted Second Best on the new one, and nobody has said a word to me about it. That is how I know that they know.',
  'There were nine of us at the meeting about the boat, and all nine were very quiet. I put it down to grief. I was only quiet because it was me.',
  'I have found her. The spring flood took her up over Hushwood and set her down in the top of a tree, the right way up. She looks well. I have not told the others. I believe that each of them would sooner go on thinking that it was their own fault.',
]
const SAVE = { read: 0, day: 0, took: 0 }, SPOTS = [[74, -40], [118, -62], [92, -84], [66, -66], [128, -42], [100, -34], [82, -92], [108, -78], [58, -50], [134, -66]] as const
const S = { on: false, x: 0, z: 0, yaw: 0, v: 0, w: 0, ph: 0, l: 0, r: 0, t: 0, idle: 9, back: false, hop: 0, lean: 0 }, sm = THREE.MathUtils.smoothstep, cl = THREE.MathUtils.clamp
const from = new THREE.Vector3(), seat = new THREE.Vector3(), hl = new THREE.Vector3(), hr = new THREE.Vector3(), D = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), p1 = new THREE.Vector3(), at = new THREE.Vector3()
const wall: Collider = { kind: 'circle', x: 0, z: 0, r: 1, y0: -5, y1: 0.75, noClimb: true }; let cam0 = [4.6, 0.26], mine = 0, looked = 0, land: THREE.Vector3 | null = null, landT = 0
const bottles: { m: THREE.Mesh; x: number; z: number; i: number }[] = []
/** The bottle a swimmer is next to. */
let swum: typeof bottles[number] | null = null; const afloat = new THREE.Vector3(0, -99, 0)
export const boatTest = { S, SAVE, bottles, NOTES, home: rowing }

const wet = (ctx: Ctx, x: number, z: number) => ctx.spaces.world.groundAt(x, z, 1.9) < 0.3 && WATER_LEVEL - heightAt(x, z) > 0.32 && lakeDistAt(x, z) < 10
/** Somewhere dry within a hop, nearest first. */
function shore(ctx: Ctx) {
  const W = ctx.spaces.world; let best: THREE.Vector3 | null = null, b = 1e9; for (let r = 1.3; r < 3.8; r += 0.3) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, x = S.x + Math.sin(a) * r, z = S.z + Math.cos(a) * r, y = W.groundAt(x, z, 1.9); if (y < WATER_LEVEL + 0.08 || y > 2.2 || Math.abs(W.groundAt(S.x + Math.sin(a) * (r + 0.45), S.z + Math.cos(a) * (r + 0.45), 1.9) - y) > 0.4 || Math.abs(W.groundAt(x + Math.cos(a) * 0.3, z - Math.sin(a) * 0.3, 1.9) - y) > 0.3 || Math.abs(W.groundAt(x - Math.cos(a) * 0.3, z + Math.sin(a) * 0.3, 1.9) - y) > 0.3) continue; p1.set(x, y, z); resolve(p1, 0.32, W.colliders); if (Math.hypot(p1.x - x, p1.z - z) > 0.05) continue; const s = r + (y > 0.6 ? -0.3 : 0); if (s < b) { b = s; best = new THREE.Vector3(x, y, z) } } if (best) return best; return null
}
/** Boat-local x (bow), y, z to world. */
const pt = (o: THREE.Vector3, x: number, y: number, z: number) => o.set(x, y, z).applyMatrix4(rowing.group.matrixWorld)
function take(ctx: Ctx) {
  S.on = true; S.t = 0; S.hop = 0; S.back = false; S.v = S.w = 0; S.ph = 0; from.copy(ctx.player.position); cam0 = [ctx.cam.distance, ctx.cam.pitch]; quiet.hides = () => true; ctx.audio.play('jump', { at: from, volume: 0.4 }); let yaw = ctx.player.yaw
  const steady = settings.calmCamera || settings.reducedMotion, eye = new THREE.Vector3(S.x, 0.95, S.z), mid = eye.clone(); let turn = 0
  const c: Carry = { sit: false, eye: steady ? { at: eye, dist: 7, pitch: 0.3 } : undefined, air: true, off() { S.on = false; S.t = 0; bar(ctx, null); quiet.hides = null; ctx.cam.distance = cam0[0]; ctx.cam.pitch = cam0[1] }, at(dt, p) {
    S.t += dt; { const e = 1 - Math.exp(-dt * 2); mid.x += (S.x - mid.x) * e; mid.z += (S.z - mid.z) * e; eye.x += (mid.x - eye.x) * e; eye.z += (mid.z - eye.z) * e } // twice smoothed: no stroke and no bump gets through
    pt(seat, -0.06, 0.47, 0); const face = S.yaw + Math.PI
    if (S.hop < 1) { S.hop = Math.min(1, S.hop + dt / 0.85); const k = sm(S.hop, 0, 1); p.lerpVectors(from, seat, k); p.y += Math.sin(S.hop * Math.PI) * 0.75; yaw += Math.atan2(Math.sin(face - yaw), Math.cos(face - yaw)) * (1 - Math.exp(-dt * 7)); if (S.hop === 1) { c.sit = true; (ctx.player as unknown as { rig: { sit(b: boolean): void } }).rig.sit(true); S.lean += 0.08; ripple(S.x, S.z, 1); ctx.audio.play('step-wood', { at: p }); if (!steady) { ctx.cam.distance = 6.6; ctx.cam.pitch = 0.3 } mine = ctx.cam.yaw; looked = 0 } return yaw }
    const I = ctx.input, free = !I.locked && !ctx.ui.openPanel, x = free ? I.move.x : 0, y = free ? I.move.y : 0; row(ctx, dt, x, y, free && I.down('run')); go(ctx, dt); rowed += Math.abs(S.v) * dt; sit(ctx, dt)
    if ((landT -= dt) < 0) { landT = 0.25; land = shore(ctx) } const b = bottles.find(b => Math.hypot(b.x - S.x, b.z - S.z) < 2.6)
    if (free && b && I.pressed('secondary')) { read(ctx, b); } else if (free && I.pressed('interact')) { if (land) { out(ctx, land); return S.yaw } void pier(ctx); if (!S.on) return S.yaw }
    bar(ctx, [...(b ? [{ a: 'secondary', label: 'Take the bottle' } as const] : []), { a: 'run', label: 'Pull harder', hold: true }, { a: 'interact', label: land ? 'Climb out' : 'Back at the pier' }], 'row and turn')
    p.copy(pt(seat, -0.06, 0.47, 0)); const st = S.idle > 0.7 ? 0 : 1; c.tilt = st * -0.34 * Math.cos(S.ph * Math.PI * 2) * Math.min(1, Math.abs(S.l) + Math.abs(S.r)) + 0.03; c.kick = 0.45; c.hands = [hr, hl]
    // the camera comes round behind the boat by itself, unless you have just looked about
    if (Math.abs(ctx.cam.yaw - mine) > 0.004) looked = 2.5; else looked -= dt; { const a = S.yaw - Math.PI, d = Math.atan2(Math.sin(a - ctx.cam.yaw), Math.cos(a - ctx.cam.yaw)), on = looked < 0 && Math.abs(S.v) > 0.3 && y >= 0 && settings.follow !== 'off'; if (steady) { const want = on ? Math.sign(d) * cl((Math.abs(d) - 0.25) * 0.5, 0, 0.32) : 0; turn += cl(want - turn, -0.3 * dt, 0.3 * dt); if (looked < 0) ctx.cam.yaw += turn * dt; else turn = 0 } else if (on) ctx.cam.yaw += d * (1 - Math.exp(-dt * 0.8)) }
    mine = ctx.cam.yaw; return S.yaw + Math.PI
  } }
  ctx.player.carry(c)
}
/** metres this time */ let rowed = 0
function out(ctx: Ctx, to: THREE.Vector3) { const P = ctx.player; P.yaw = Math.atan2(to.x - S.x, to.z - S.z); P.position.set(to.x, to.y + 0.02, to.z); P.carry(null); ctx.audio.play('land', { at: to, volume: 0.4 }); S.lean -= 0.1; ripple(S.x, S.z, 1); if (rowed > 25) ctx.ui.toast(`${Math.round(rowed / 10) * 10} metres, by your own paws${SAVE.read < NOTES.length && bottles.length ? ', and something green is still floating out there' : ''}.`, { kind: 'info' }); rowed = 0 }
async function pier(ctx: Ctx) {
  const fade = document.getElementById('fade'), un = ctx.input.lock('boat'); fade?.classList.add('on'); if (!new URLSearchParams(location.search).has('test')) await new Promise(r => setTimeout(r, 380)); if (S.on) { S.x = rowing.x; S.z = rowing.z; S.yaw = rowing.r + Math.PI / 2; S.v = S.w = 0; sit(ctx, 0); land = shore(ctx); if (land) out(ctx, land) } fade?.classList.remove('on'); un()
}
function row(ctx: Ctx, dt: number, x: number, y: number, hard: boolean) {
  const L = cl((Math.abs(y) > 0.15 ? y : 0) + x * (Math.abs(y) > 0.15 ? 0.75 : 0.9), -1, 1), R = cl((Math.abs(y) > 0.15 ? y : 0) - x * (Math.abs(y) > 0.15 ? 0.75 : 0.9), -1, 1), on = Math.abs(L) + Math.abs(R) > 0.2; S.idle = on ? 0 : S.idle + dt
  const e = 1 - Math.exp(-dt * 5); S.l += ((on ? L : 0) - S.l) * e; S.r += ((on ? R : 0) - S.r) * e; const was = S.ph
  if (on || S.ph > 0.02 && S.ph < 0.42) S.ph = (S.ph + dt / (hard ? 1.25 : 1.7)) % 1; else if (S.ph >= 0.42) { S.ph += dt * 0.8; if (S.ph >= 1) S.ph = 0 }
  const pull = S.ph < 0.42 ? Math.sin(S.ph / 0.42 * Math.PI) * (hard ? 6.2 : 4.4) : 0; S.v += ((S.l + S.r) / 2 * pull - S.v * 0.42) * dt; S.w += ((S.r - S.l) / 2 * pull * 0.36 - S.w * 1.1) * dt
  if (on && (was > S.ph || was === 0)) { ctx.audio.play('splash', { at: seat, volume: 0.13, pitch: 0.8 + Math.random() * 0.15 }); ctx.audio.play('step-wood', { at: seat, volume: 0.16, pitch: 0.55 }); for (const o of rowing.oars) { p1.set(0, 0, 1.7).applyMatrix4(o.matrixWorld); ripple(p1.x, p1.z, 0.6) } }
}
function sit(ctx: Ctx, dt: number) {
  const g = rowing.group, T = ctx.time; S.lean *= Math.exp(-dt * 1.2); g.position.set(S.x, WATER_LEVEL + 0.1 + Math.sin(T * 0.9) * 0.025, S.z); g.rotation.set(Math.sin(T * 0.7) * 0.03 - S.w * 0.08 + S.lean * Math.sin(T * 3.1), S.yaw - Math.PI / 2 + (S.on ? 0 : Math.sin(T * 0.23) * 0.05), Math.sin(T * 0.83 + 1) * 0.022 + (S.on && S.ph < 0.42 ? S.v * 0.006 : 0)); g.updateMatrixWorld(true)
  // oars: on this side of 0.42 in the water, from the bow to the stern; then back through the air. At rest they lie along the boat
  rowing.oars.forEach((o, i) => { const s = i ? -1 : 1, eff = i ? S.l : S.r, k = S.ph < 0.42 ? S.ph / 0.42 : 1 - (S.ph - 0.42) / 0.58, u = eff < 0 ? 1 - k : k, use = S.on && S.hop === 1 ? 1 : 0, amp = Math.min(1, Math.abs(eff) * 1.6), sw = (0.4 - 0.92 * sm(u, 0, 1)) * amp + 0.1 * (1 - amp), dip = S.ph < 0.42 && amp > 0.15 && S.idle < 0.8 ? 0.3 + 0.13 * Math.sin(k * Math.PI) : 0.12 - 0.1 * Math.sin(Math.min(1, k) * Math.PI) * amp
    const ang = use ? sw : 1.42; D.set(Math.sin(ang) * Math.cos(dip), use ? -Math.sin(dip) : 0.0, s * Math.cos(ang) * Math.cos(dip)); const q = o.quaternion.clone().setFromUnitVectors(Z, D); o.quaternion.slerp(q, dt ? 1 - Math.exp(-dt * 12) : 1); o.position.set(-0.32, use ? 0.68 : 0.62, s * (use ? 0.67 : 0.34)); o.updateMatrixWorld(true); (i ? hl : hr).set(0, 0.03, -0.5).applyMatrix4(o.matrixWorld) })
  wall.x = S.x; wall.z = S.z; wall.y1 = S.on ? -4 : 0.75; const lp = rowing.lamp; if (lp) { p1.set(1.5, 0.95, 0).applyMatrix4(g.matrixWorld); lp.x = p1.x; lp.y = p1.y; lp.z = p1.z; lp.on = S.on && ctx.clock.night > 0.15 ? 1 : 0 }
}
/** One frame's way, and what stops it: the shore, the pier, rocks. */
function go(ctx: Ctx, dt: number) {
  const n = Math.max(1, Math.ceil(dt * 40)), h = dt / n; for (let k = 0; k < n; k++) { const ox = S.x, oz = S.z, s = Math.sin(S.yaw), c = Math.cos(S.yaw); S.x += s * S.v * h; S.z += c * S.v * h; S.yaw += S.w * h; let bx = 0, bz = 0; for (const [f, r] of [[1.6, 0], [-1.5, 0], [0.2, 0.7], [0.2, -0.7]]) { const x = S.x + s * f + c * r, z = S.z + c * f - s * r; if (!wet(ctx, x, z)) { bx -= x - S.x; bz -= z - S.z } } let hit = false; if (bx || bz) { const l = Math.hypot(bx, bz); S.x = ox + bx / l * h * 0.7; S.z = oz + bz / l * h * 0.7; hit = true }
    p1.set(S.x, 0.1, S.z); if (S.hop === 1 || S.back) { for (const f of [1, -0.9]) { p1.set(S.x + s * f, 0.1, S.z + c * f); const x = p1.x, z = p1.z; near(ctx); resolve(p1, 0.62, close); if (Math.hypot(p1.x - x, p1.z - z) > 1e-4) { S.x += p1.x - x; S.z += p1.z - z; hit = true } } } if (hit) { if (Math.abs(S.v) > 0.8) { ctx.audio.play('step-wood', { at: p1, volume: 0.5, pitch: 0.5 }); S.lean += 0.05 } S.v *= Math.exp(-h * 9) } }
}
let close: Collider[] = [], cx = 1e9, cz = 1e9
function near(ctx: Ctx) { if (Math.hypot(S.x - cx, S.z - cz) < 3) return; cx = S.x; cz = S.z; close = [...ctx.spaces.world.colliders].filter(c => c !== wall && (c.y0 ?? -9) < 0.9 && Math.hypot(c.x - cx, c.z - cz) < 8 + (c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz))) }
function read(ctx: Ctx, b: typeof bottles[number]) {
  const i = SAVE.read; b.m.removeFromParent(); bottles.splice(bottles.indexOf(b), 1); SAVE.read++; SAVE.took++; first.known = SAVE.read >= NOTES.length; tone(ctx, 659, 1.8, 0.3); ctx.audio.play('letter'); ripple(b.x, b.z, 0.8)
  const e = el('div'); const p = el('p', '', NOTES[i]); p.style.cssText = 'font-size:1.12em;line-height:1.55;margin:4px 0 16px'; e.append(p); if (i === NOTES.length - 1) { const q = el('p', '', 'There is no name on it. There was none on any of them.'); q.style.margin = '0 0 16px'; e.append(q) } e.append(btn(i === NOTES.length - 1 ? 'Say nothing' : 'Put it back in the bottle', () => ctx.ui.close('bottle'), 'btn main')); ctx.ui.open({ id: 'bottle', title: 'A note in a bottle', element: e, width: 'narrow' })
}
function float(ctx: Ctx) {
  if (SAVE.day !== ctx.clock.day) { SAVE.day = ctx.clock.day; SAVE.took = 0 } const want = Math.min(NOTES.length - SAVE.read, Math.max(0, 2 - SAVE.took))
  while (bottles.length < want) { const q = new Batch(410 + bottles.length); q.use('plain', '#6fb99c', { rough: 0.2 }); q.lathe([[0, 0], [0.085, 0.01], [0.09, 0.05], [0.09, 0.22], [0.035, 0.31], [0.032, 0.4], [0, 0.4]], 0, 0, 0, 12); q.use('wood', '#c49a62'); q.cyl(0.03, 0.034, 0.08, 0, 0.38, 0, 8); q.use('cloth', '#d9443f', { v: 0 }); q.box(0.2, 0.1, 0.012, 0.1, 0.42, 0); q.use('plain', '#f2e8cf'); q.cyl(0.04, 0.04, 0.2, 0, 0.06, 0, 8); const m = q.mesh(uber); m.scale.setScalar(1.5); ctx.spaces.world.scene.add(m); const k = (SAVE.day * 3 + SAVE.took + bottles.length * 4) % SPOTS.length; bottles.push({ m, x: SPOTS[k][0], z: SPOTS[k][1], i: k }) }
  while (bottles.length > want) bottles.pop()!.m.removeFromParent()
}
export function boat(ctx: Ctx) {
  if (!rowing.group) return; S.x = rowing.x; S.z = rowing.z; S.yaw = rowing.r + Math.PI / 2; ctx.spaces.world.colliders.add(wall); for (const o of rowing.oars) o.frustumCulled = false
  ctx.save.slice<typeof SAVE>('boat', { save: () => SAVE, load: d => { Object.assign(SAVE, Object.fromEntries(Object.entries(d).filter(e => e[1] != null))); first.known = SAVE.read >= NOTES.length; while (bottles.length) bottles.pop()!.m.removeFromParent() } })
  ctx.interactables.add({ space: 'world', position: at, radius: 4.2, priority: 2, prompt: () => S.on || S.t < 0.6 ? null : 'Take the oars', interact: () => take(ctx) })
  ctx.interactables.add({ space: 'world', position: afloat, radius: 2.2, priority: 2, prompt: () => S.on || !swum ? null : 'Take the bottle', interact: () => { if (swum) read(ctx, swum) } })
  dev({ group: 'Activities', label: 'The rowing boat', find: 'row lake pier bottle second best', state: () => `${SAVE.read} of ${NOTES.length} bottles`, actions: { Go: c => { const a = shore(c) ?? new THREE.Vector3(rowing.x, 1, rowing.z); c.player.teleport(a.x, a.z, Math.atan2(S.x - a.x, S.z - a.z)) }, 'On the water': c => { if (!S.on) take(c); S.x = 96; S.z = -56 }, 'New bottles': () => { SAVE.took = 0; if (SAVE.read >= NOTES.length) SAVE.read = 0 } } })
}
export function boatTick(ctx: Ctx, dt: number) {
  if (!rowing.group) return; const P = ctx.player.position, d = Math.hypot(P.x - S.x, P.z - S.z); if (!S.on) { S.t += dt; if (d > 150) return
    const h = Math.hypot(S.x - rowing.x, S.z - rowing.z); if (h > 0.6 && !S.back && d > 45) { S.back = true } if (S.back) { S.x = rowing.x; S.z = rowing.z; S.yaw = rowing.r + Math.PI / 2; S.v = S.w = 0; S.back = false } S.v *= Math.exp(-dt); S.w *= Math.exp(-dt * 2); if (Math.abs(S.v) > 0.02) go(ctx, dt); S.l = S.r = S.ph = 0 } if (!S.on || S.hop < 1) sit(ctx, dt); at.set(S.x, 0.8, S.z); rowing.rope.visible = !S.on && Math.hypot(S.x - rowing.x, S.z - rowing.z) < 0.7; if (S.on && S.v > 0.7) { if (Math.random() < dt * 2.2) { pt(p1, 1.6, 0, 0); ripple(p1.x, p1.z, 0.3 + S.v * 0.1) } }
  { const P = ctx.player.position; swum = S.on || !bottles.length ? null : bottles.find(b => Math.hypot(b.x - P.x, b.z - P.z) < 3.4) ?? null; if (swum) afloat.copy(swum.m.position); else afloat.y = -99 }
  float(ctx); for (const b of bottles) { const T = ctx.time + b.i * 3; b.m.position.set(b.x + Math.sin(T * 0.11) * 1.6, WATER_LEVEL - 0.16 + Math.sin(T * 1.4) * 0.04, b.z + Math.cos(T * 0.09) * 1.6); b.m.rotation.set(0.5 + Math.sin(T * 1.1) * 0.14, T * 0.2, Math.sin(T * 0.9) * 0.16) }
}
