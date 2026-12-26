/** "Not Far", the boat at the Long Jetty: two oars, out as far as the bank of deep water, and a line over the side wherever one likes. She brings you back by herself. */
import * as THREE from 'three'
import type { Carry, Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { quiet } from '../core/interact.ts'
import { settings } from '../core/settings.ts'
import { Batch, type P3 } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { bar } from '../play/bar.ts'
import { canGo, heightAt, waterAt } from '../world/layout.ts'
import { wideReady } from '../world/wide/ground.ts'
import { ripple } from '../world/water.ts'
import type { Play } from './play.ts'
import { stir } from './gleam.ts'
import { atRaft, JETTY, MOOR, RAFT, T, takeReply } from './strand.ts'
const S = { on: false, fishing: false, x: MOOR.x, z: MOOR.z, y: 0, yaw: MOOR.yaw, v: 0, w: 0, ph: 0, l: 0, r: 0, hop: 0, idle: 9, t: 9 }, cl = THREE.MathUtils.clamp, sm = THREE.MathUtils.smoothstep, V = () => new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1)
const from = V(), seat = V(), hl = V(), hr = V(), D = V(), p1 = V(), at = V(), eye = V(), mid = V(), q0 = new THREE.Quaternion(); let g: THREE.Group, oars: THREE.Object3D[] = [], play: Play, cam0 = [4.6, 0.26], mine = 0, looked = 0, turn = 0, gone = 0, home = V()
export const puntTest = { S, take: (c: Ctx) => take(c, true), get group() { return g } }
/** Bow along +z. */
function body() {
  const b = new Batch(9270), L = 1.95, W = 0.66, N = 16, w = (t: number) => W * (1 - 0.72 * Math.max(0, t) ** 2.4 - 0.16 * Math.max(0, -t) ** 3), P = (t: number, k: number): P3 => { const a = k / 5; return [w(t) * (0.62 + 0.38 * a ** 0.7), -0.16 + a * 0.52 + 0.2 * Math.max(0, t) ** 2.6 + (1 - a) * 0.12 * Math.max(0, t) ** 3, t * L] }, X = (p: P3, s: number, o = 0): P3 => [(p[0] - o) * s, p[1], p[2]]
  for (let k = 0; k < 5; k++) for (const s of [1, -1]) { b.use('wood', k > 3 ? '#f0e4c8' : ['#e0a63a', '#d99a30'][k % 2], { rough: 0.55, v: 0.03 }); for (let i = 0; i < N; i++) { const t0 = i / N * 2 - 1, t1 = (i + 1) / N * 2 - 1, A = P(t0, k), B = P(t1, k), C = P(t1, k + 1), E = P(t0, k + 1); if (s > 0) { b.quad(X(B, s), X(A, s), X(E, s), X(C, s)); b.quad(X(A, s, 0.05), X(B, s, 0.05), X(C, s, 0.05), X(E, s, 0.05)) } else { b.quad(X(A, s), X(B, s), X(C, s), X(E, s)); b.quad(X(B, s, 0.05), X(A, s, 0.05), X(E, s, 0.05), X(C, s, 0.05)) } } }
  b.use('wood', '#8f6a45'); for (const s of [1, -1]) b.tube(Array.from({ length: N + 1 }, (_, i) => X(P(i / N * 2 - 1, 5), s, 0.02)), 0.032, 6); for (const t of [-1, 1]) b.beam(X(P(t, 5), 1), X(P(t, 5), -1), 0.07, 0.07); { const a = P(-1, 0), c = P(-1, 5), d = P(1, 0), e = P(1, 5); b.use('wood', '#d99a30'); b.quad(X(c, -1), X(c, 1), X(a, 1), X(a, -1)); b.quad(X(a, -1), X(a, 1), X(c, 1), X(c, -1)); b.quad(X(d, -1), X(d, 1), X(e, 1), X(e, -1)); b.quad(X(e, -1), X(e, 1), X(d, 1), X(d, -1)) }
  b.use('wood', '#b58a58'); for (let i = 0; i < 9; i++) { const z = -1.6 + i * 0.38; b.box(w(z / L) * 1.24, 0.03, 0.35, 0, -0.1, z) } for (const z of [0.05, -1.25, 1.1]) b.box(w(z / L) * 1.86, 0.05, 0.28, 0, 0.2, z); b.use('metal', '#4b5658'); for (const s of [1, -1]) b.cyl(0.03, 0.03, 0.12, s * 0.65, 0.34, -0.3, 8); b.use('cloth', '#e0cfa2'); for (let i = 0; i < 3; i++) b.lathe([[0.13, 0], [0.18, 0.03], [0.15, 0.06], [0.1, 0.03]], 0.05, -0.08 + i * 0.045, 1.42, 14)
  return b.mesh(uber)
}
const oar = () => { const b = new Batch(9271); b.use('wood', '#c49a62'); b.push(0, 0, 0, 0, Math.PI / 2); b.cyl(0.026, 0.022, 2.05, 0, -0.55, 0, 8); b.use('wood', '#c8492f'); b.box(0.17, 0.5, 0.03, 0, 1.66, 0, 0, 0, 0, 0.012); b.pop(); const o = new THREE.Group(); o.add(b.mesh(uber)); return o }
const ok = (x: number, z: number) => { const h = waterAt(x, z) - heightAt(x, z), J = JETTY; return h > 0.3 && canGo(x, z) && Math.hypot(x - J.x, z - 712) < 95 && z > 672 && !(z < J.end + 0.35 && z > J.z1 - 0.35 && Math.abs(x - J.x) < J.head + 0.3) && !(z <= J.z1 && Math.abs(x - J.x) < J.half + 0.35) && Math.hypot(x - RAFT.x, z - RAFT.z) >= 1.5 }
const pt = (o: THREE.Vector3, x: number, y: number, z: number) => o.set(x, y, z).applyMatrix4(g.matrixWorld)
function pose(ctx: Ctx, dt: number) {
  const t = ctx.time, w = waterAt(S.x, S.z); S.y += ((w > -1e3 ? w : S.y) - S.y) * (dt ? 1 - Math.exp(-dt * 3) : 1); const k = settings.reducedMotion || S.on ? 0.35 : 1; g.position.set(S.x, S.y + 0.1 + 0.02 * k * Math.sin(t * 0.9), S.z); g.rotation.set(0.018 * k * Math.sin(t * 0.7), S.yaw, 0.022 * k * Math.sin(t * 0.83)); g.updateMatrixWorld(true)
  oars.forEach((o, i) => { const s = i ? -1 : 1, eff = i ? S.r : S.l, k = S.ph < 0.42 ? S.ph / 0.42 : 1 - (S.ph - 0.42) / 0.58, u = eff < 0 ? 1 - k : k, use = S.on && !S.fishing && S.hop === 1, amp = Math.min(1, Math.abs(eff) * 1.6), sw = (0.62 - 1.2 * sm(u, 0, 1)) * amp + 0.1 * (1 - amp), dip = S.ph < 0.42 && amp > 0.15 && S.idle < 0.8 ? 0.3 + 0.13 * Math.sin(k * Math.PI) : 0.12 - 0.1 * Math.sin(Math.min(1, k) * Math.PI) * amp, ang = use ? sw : -1.45
    D.set(s * Math.cos(ang) * Math.cos(dip), use ? -Math.sin(dip) : 0, Math.sin(ang) * Math.cos(dip)); q0.setFromUnitVectors(Z, D); o.quaternion.slerp(q0, dt ? 1 - Math.exp(-dt * 12) : 1); o.position.set(s * (use ? 0.67 : 0.4), use ? 0.42 : 0.3, use ? -0.3 : 0.1); o.updateMatrixWorld(true); (i ? hr : hl).set(0, 0.03, -0.48).applyMatrix4(o.matrixWorld) })
}
function row(ctx: Ctx, dt: number, x: number, y: number, hard: boolean) {
  const f = Math.abs(y) > 0.15, k = f ? 0.75 : 0.9, R = cl((f ? y : 0) + x * -k, -1, 1), L = cl((f ? y : 0) + x * k, -1, 1), on = Math.abs(L) + Math.abs(R) > 0.2; S.idle = on ? 0 : S.idle + dt; const e = 1 - Math.exp(-dt * 5), was = S.ph; S.l += ((on ? R : 0) - S.l) * e; S.r += ((on ? L : 0) - S.r) * e
  if (on || S.ph > 0.02 && S.ph < 0.42) S.ph = (S.ph + dt / (hard ? 1.25 : 1.7)) % 1; else if (S.ph >= 0.42) { S.ph += dt * 0.8; if (S.ph >= 1) S.ph = 0 }
  const pull = S.ph < 0.42 ? Math.sin(S.ph / 0.42 * Math.PI) * (hard ? 6.2 : 4.6) : 0; S.v += ((S.l + S.r) / 2 * pull - S.v * 0.42) * dt; S.w += ((S.l - S.r) / 2 * pull * 0.36 - S.w * 1.1) * dt
  if (on && (was > S.ph || was === 0)) { ctx.audio.play('splash', { at: seat, volume: 0.13, pitch: 0.85 }); for (const o of oars) { p1.set(0, 0, 1.6).applyMatrix4(o.matrixWorld); ripple(p1.x, p1.z, 0.6) } }
  // at night the sea shows where it has been touched
  if (S.ph > 0.03 && S.ph < 0.4 && S.idle < 0.8) oars.forEach((o, i) => { if (Math.abs(i ? S.r : S.l) > 0.2 && Math.random() < dt * 40) { p1.set(0, 0, 1.66).applyMatrix4(o.matrixWorld); stir(p1.x, p1.z, 5, 0.22, 0.2) } })
  if ((gone += Math.abs(S.v) * dt) > 0.12) { gone = 0; for (const s of [-1, 1]) { p1.set(s * 0.45, 0, -2.05).applyMatrix4(g.matrixWorld); stir(p1.x, p1.z, 5, 0.17, 0.2) } }
  const n = Math.max(1, Math.ceil(dt * 40)), h = dt / n; for (let i = 0; i < n; i++) { const ox = S.x, oz = S.z, oy = S.yaw; S.yaw += S.w * h; const s = Math.sin(S.yaw), c = Math.cos(S.yaw); S.x += s * S.v * h; S.z += c * S.v * h; let bx = 0, bz = 0; for (const [a, r] of [[1.7, 0], [-1.7, 0], [0.2, 0.6], [0.2, -0.6]]) { const x = s * a + c * r, z = c * a - s * r; if (!ok(S.x + x, S.z + z)) { bx -= x; bz -= z } } if (bx || bz) { const l = Math.hypot(bx, bz) || 1, X = ox + bx / l * h * 0.8, Q = oz + bz / l * h * 0.8; if (ok(X, Q)) { S.x = X; S.z = Q } else { S.x = ox; S.z = oz; S.yaw = oy } S.v *= Math.exp(-h * 9); S.w *= Math.exp(-h * 3) } }
}
const back = () => { S.x = MOOR.x; S.z = MOOR.z; S.yaw = MOOR.yaw; S.v = S.w = S.ph = S.l = S.r = 0 }
async function ashore(ctx: Ctx) { const near = Math.hypot(S.x - MOOR.x, S.z - MOOR.z) < 9, f = document.getElementById('fade'), un = ctx.input.lock('punt'); if (!near) { f?.classList.add('on'); if (!new URLSearchParams(location.search).has('test')) await new Promise(r => setTimeout(r, 380)) } if (S.on) { ctx.player.carry(null); ctx.player.teleport(home.x, home.z, Math.PI); ctx.player.position.y = home.y } back(); pose(ctx, 0); f?.classList.remove('on'); un() }
function line(ctx: Ctx) { pt(seat, 0, 0.23, 0.05); S.fishing = true; ctx.player.carry(null); S.v = S.w = 0; play.start({ seat: seat.clone(), yaw: S.yaw + Math.PI / 2, turn: 0.8, far: 11, color: '#e0a63a', onEnd: () => { S.fishing = false; take(ctx, true) } }) }
function take(ctx: Ctx, sitting = false) {
  S.on = true; S.t = 0; S.hop = sitting ? 1 : 0; from.copy(ctx.player.position); cam0 = [4.6, 0.26]; quiet.hides = () => true; let yaw = ctx.player.yaw; const steady = settings.calmCamera || settings.reducedMotion; eye.set(S.x, S.y + 0.95, S.z); mid.copy(eye); turn = 0; looked = 0; pose(ctx, 0)
  const sit = () => { c.sit = true; (ctx.player as unknown as { rig: { sit(b: boolean): void } }).rig.sit(true) }
  const c: Carry = { sit: false, eye: steady ? { at: eye, dist: 7, pitch: 0.3, yaw: S.yaw - Math.PI } : undefined, air: true, off() { S.on = false; S.t = 0; bar(ctx, null); quiet.hides = null; ctx.cam.distance = cam0[0]; ctx.cam.pitch = cam0[1] }, at(dt, p) {
    { const e = 1 - Math.exp(-dt * 2); mid.x += (S.x - mid.x) * e; mid.z += (S.z - mid.z) * e; eye.x += (mid.x - eye.x) * e; eye.z += (mid.z - eye.z) * e } pt(seat, 0, 0.23, 0.05); const face = S.yaw + Math.PI
    if (S.hop < 1) { S.hop = Math.min(1, S.hop + dt / 0.85); p.lerpVectors(from, seat, sm(S.hop, 0, 1)); p.y += Math.sin(S.hop * Math.PI) * 0.6; yaw += Math.atan2(Math.sin(face - yaw), Math.cos(face - yaw)) * (1 - Math.exp(-dt * 7)); pose(ctx, dt); if (S.hop === 1) { sit(); ripple(S.x, S.z, 1); ctx.audio.play('step-wood', { at: p }) } return yaw }
    if (!c.sit) sit(); const I = ctx.input, free = !I.locked && !ctx.ui.openPanel; row(ctx, dt, free ? I.move.x : 0, free ? I.move.y : 0, free && I.down('run')); pose(ctx, dt); const raft = atRaft(S.x, S.z)
    bar(ctx, [{ a: 'secondary', label: raft ? 'Open the red barrel' : 'Drop a line' }, { a: 'run', label: 'Pull harder', hold: true }, { a: 'interact', label: 'Back to the jetty' }], 'row and turn')
    if (free && I.pressed('secondary')) { if (raft) takeReply(ctx); else { line(ctx); return face } } else if (free && I.pressed('interact')) { void ashore(ctx); if (!S.on) return Math.PI }
    p.copy(pt(seat, 0, 0.23, 0.05)); c.tilt = (S.idle > 0.7 ? 0 : 1) * -0.3 * Math.cos(S.ph * Math.PI * 2) * Math.min(1, Math.abs(S.l) + Math.abs(S.r)) + 0.03; c.hands = [hr, hl]
    if (Math.abs(ctx.cam.yaw - mine) > 0.004) looked = 2.5; else looked -= dt; const a = S.yaw - Math.PI, d = Math.atan2(Math.sin(a - ctx.cam.yaw), Math.cos(a - ctx.cam.yaw)), go = looked < 0 && Math.abs(S.v) > 0.3 && settings.follow !== 'off'; const want = go ? Math.sign(d) * cl((Math.abs(d) - 0.25) * 0.5, 0, 0.32) : 0; turn += cl(want - turn, -0.3 * dt, 0.3 * dt); if (looked < 0) ctx.cam.yaw += turn * dt; else turn = 0; mine = ctx.cam.yaw; return face
  } }
  mine = ctx.cam.yaw = S.yaw - Math.PI; ctx.player.carry(c)
}
export function setupPunt(ctx: Ctx, pl: Play) {
  if (!wideReady()) return; play = pl; g = new THREE.Group(); g.name = 'boat-not-far'; g.add(body()); oars = [oar(), oar()]; g.add(...oars); g.traverse(o => { o.userData.lod = false }); ctx.spaces.world.scene.add(g); back(); pose(ctx, 0)
  home.set(JETTY.x + 0.35, JETTY.top, MOOR.z); at.set(JETTY.x + 1.1, JETTY.top, MOOR.z)
  ctx.interactables.add({ space: 'world', position: at, radius: 2.3, priority: 1, prompt: () => S.on || S.fishing || S.t < 0.6 || play.busy ? null : 'Take the boat out', interact: () => take(ctx) })
  // and over the side, for whoever comes swimming
  ctx.interactables.add({ space: 'world', position: V().set(MOOR.x, -0.4, MOOR.z), radius: 3.2, priority: 1, prompt: () => S.on || S.fishing || S.t < 0.6 || play.busy || ctx.player.position.y > JETTY.top - 0.5 ? null : 'Climb into the boat', interact: () => take(ctx) })
  dev({ group: 'Fishing', label: 'The boat Not Far', find: 'punt row strand jetty', actions: { Go: () => ctx.player.teleport(home.x, home.z, Math.PI / 2), 'By the raft': () => { if (!S.on) take(ctx, true); S.x = RAFT.x + 3.5; S.z = RAFT.z - 1 } } })
}
export function puntTick(ctx: Ctx, dt: number) { if (!g) return; S.t += dt; const P = ctx.player.position; if (S.on || Math.hypot(P.x - S.x, P.z - S.z) > 160) return; if (!S.fishing && Math.hypot(S.x - MOOR.x, S.z - MOOR.z) > 0.1) back(); pose(ctx, dt) }
