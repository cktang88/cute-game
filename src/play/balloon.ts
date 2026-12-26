/**
 * The balloon at the north meadow. Climb in, and it goes where the wind goes: hold the burner to rise, let go to sink, lean to be carried
 * a little aside. The wind turns slowly round the lake, faster higher up. It takes you home or to any place you have found, and flies back by itself.
 */
import * as THREE from 'three'
import type { Carry, Ctx, Held } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { settings } from '../core/settings.ts'
import { quiet } from '../core/interact.ts'
import type { Player } from '../critters/player.ts'
import { craft } from '../explore/places/beacons.ts'
import { uncover } from '../explore/map.ts'
import { state } from '../explore/state.ts'
import { heightAt, inBounds, POIS, waterAt } from '../world/layout.ts'
import { bar } from './bar.ts'

type Mode = /** on the deck */ 'moored' | /** nobody near: it stands high, to be seen from afar */ 'wait' | /** somebody is climbing in */ 'board' | 'fly' | /** going somewhere */ 'go' | /** coming down there */ 'land' | /** they are stepping over the rim */ 'out' | /** on its way back alone */ 'back'
const TAU = Math.PI * 2, FLOOR = 0.50, RIM = 1.17, LOW = 18, HIGH = 86, sm = THREE.MathUtils.smoothstep, cl = THREE.MathUtils.clamp, v = new THREE.Vector3()
/** how high this time, over the ground */ let peak = 0
const S = { mode: 'moored' as Mode, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, heat: 0, t: 0, yaw: 0, low: 0, lowT: 0, aboard: false }
const from = new THREE.Vector3(), to = { x: 0, z: 0, name: '' }, handL = new THREE.Vector3(), handR = new THREE.Vector3(); let floor = 0, edge = 0, flame: THREE.Mesh, roar: Held | null = null, cam0 = [4.6, 0.26], left = 0, seen = new Set<string>()
const wall = { kind: 'circle' as const, x: 0, z: 0, r: 1.12, y0: 0, y1: 0, noClimb: true }
export const balloonTest = { S, to, spot, home: (c: Ctx) => goHome(c), get D() { return craft.is! } }

/** Bare, level ground near a point, with room over it for the balloon. */
const spots = new Map<string, { x: number; z: number }>()
function spot(ctx: Ctx, x: number, z: number, r0 = 7, r1 = 40) {
  const k = `${x},${z}`, had = spots.get(k); if (had) return had; let best = { x, z }, bs = -1e9; const W = ctx.spaces.world
  for (let r = r0; r <= r1; r += 2.5) for (let i = 0, n = Math.round(r * 1.6); i < n; i++) {
    const a = i / n * TAU, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, h = heightAt(X, Z); if (!inBounds(X, Z) || waterAt(X, Z) > h - 0.15) continue
    let rough = 0; for (let j = 0; j < 8; j++) { const X1 = X + Math.sin(j / 8 * TAU) * 2.4, Z1 = Z + Math.cos(j / 8 * TAU) * 2.4; rough = Math.max(rough, Math.abs(heightAt(X1, Z1) - h), waterAt(X1, Z1) > heightAt(X1, Z1) ? 9 : 0) } if (rough > 0.8) continue
    if (Math.abs(W.groundAt(X, Z) - h) > 0.06) continue
    let room = 8; for (const c of W.colliders) room = Math.min(room, Math.hypot(c.x - X, c.z - Z) - (c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz))); if (room < 2.6) continue
    const s = room * 1.4 - r * 0.12 - rough * 3; if (s > bs) { bs = s; best = { x: X, z: Z } }
  }
  spots.set(k, best); return best
}
/** The lowest it may hang here: over the trees, and well over the Old Mother. */
function lowest(x: number, z: number) { let h = Math.max(heightAt(x, z), waterAt(x, z)); for (let i = 0; i < 6; i++) h = Math.max(h, heightAt(x + Math.sin(i * 1.047) * 10, z + Math.cos(i * 1.047) * 10)); return h + LOW + 34 * (1 - sm(Math.hypot(x + 122, z + 84), 20, 46)) }
const ground = () => Math.max(heightAt(S.x, S.z), waterAt(S.x, S.z)) + 0.02
const hud = (ctx: Ctx, on: boolean) => { if (!on) { bar(ctx, null); quiet.hides = null } else quiet.hides = () => true }

function board(ctx: Ctx) {
  const P = ctx.player.position; S.mode = 'board'; S.t = 0; S.aboard = true; seen = new Set(['home']); from.copy(P); edge = Math.atan2(P.x - S.x, P.z - S.z); left = Math.max(0, Math.hypot(P.x - S.x, P.z - S.z) - 1.55); cam0 = [ctx.cam.distance, ctx.cam.pitch]
  hud(ctx, true); ctx.player.carry(ride(ctx))
}
/** What holds the player from the first step to the last. */
function ride(ctx: Ctx): Carry {
  let hop = false, yaw = ctx.player.yaw; const rig = (ctx.player as Player).rig
  const eye = new THREE.Vector3(S.x, S.y + 1.5, S.z), c: Carry = { speed: 0, eye: settings.calmCamera || settings.reducedMotion ? { at: eye, dist: 9, pitch: 0.12 } : undefined, off() { S.aboard = false; hud(ctx, false); if (peak > 15 && S.y - ctx.spaces.world.groundAt(S.x, S.z) < 3) ctx.ui.toast(`Down again. ${Math.round(peak)} metres up, at the highest, and everything is the size it was before.`, { kind: 'info' }); peak = 0; ctx.cam.distance = cam0[0]; ctx.cam.pitch = cam0[1]; if (S.mode !== 'moored') { S.mode = S.mode === 'board' ? 'moored' : 'back'; S.t = 0 } roar?.stop(); roar = null }, at(dt, p) {
    const turn = (a: number, k: number) => { const d = a - yaw; yaw += (d - Math.round(d / TAU) * TAU) * (1 - Math.exp(-dt * k)) }
    eye.set(S.x, S.y + 1.5, S.z)
    if (S.mode === 'board') {
      S.t += dt; const walk = left / 3, t = S.t - walk, s = Math.sin(edge), q = Math.cos(edge), y = S.y + FLOOR
      if (t < 0) { const k = S.t / walk, r = 1.55 + left * (1 - k); p.set(S.x + s * r, 0, S.z + q * r); p.y = ctx.spaces.world.groundAt(p.x, p.z, from.y + 0.8); c.speed = 3; turn(edge + Math.PI, 12) }
      else { if (!hop) { hop = true; c.speed = 0; from.copy(p.copy(ctx.player.position)); rig.climb(0.62); ctx.audio.play('scramble', { at: p }) }
        const k = Math.min(1, t / 0.95), up = sm(k, 0, 0.55), over = sm(k, 0.35, 0.9), r = 1.55 - over * 1.2; p.set(S.x + s * r, from.y + (S.y + RIM + 0.12 - from.y) * up - (RIM + 0.12 - FLOOR) * sm(k, 0.62, 1), S.z + q * r); turn(edge + Math.PI, 12)
        if (k >= 1) { p.y = y; S.mode = 'fly'; S.t = 0; c.air = true; if (!c.eye) { ctx.cam.distance = 9; ctx.cam.pitch = 0.1 } ctx.audio.play('land', { at: p, volume: 0.3 }); ctx.ui.toast('It pulls at the rope, and the rope lets go.', { kind: 'info' }) } }
      return yaw
    }
    fly(ctx, dt)
    if (S.mode === 'out') {
      S.t += dt; const k = Math.min(1, S.t / 1), a = edge, r = 0.4 + 2 * sm(k, 0.15, 0.9), g = ctx.spaces.world.groundAt(S.x + Math.sin(a) * 2.4, S.z + Math.cos(a) * 2.4, S.y + 0.6), y0 = S.y + FLOOR; p.set(S.x + Math.sin(a) * r, k < 0.45 ? y0 + (S.y + RIM + 0.12 - y0) * sm(k, 0, 0.4) : g + (S.y + RIM + 0.12 - g) * (1 - ((k - 0.45) / 0.55) ** 2), S.z + Math.cos(a) * r); turn(a, 14); c.hands = null
      if (k >= 1) { p.y = g; ctx.player.position.copy(p); ctx.player.yaw = yaw; ctx.player.carry(null); ctx.audio.play('land', { at: p, volume: 0.4 }) } return yaw
    }
    // at the rim, looking where the camera looks
    peak = Math.max(peak, S.y - craft.is!.y); turn(ctx.cam.yaw + Math.PI, 5); const s = Math.sin(yaw), q = Math.cos(yaw), y = S.y + FLOOR; p.set(S.x + s * 0.42, y, S.z + q * 0.42)
    const grip = (o: THREE.Vector3, side: number) => o.set(S.x + s * 0.98 + q * 0.24 * side, S.y + RIM + 0.02, S.z + q * 0.98 - s * 0.24 * side); c.hands = [grip(handL, 1), S.heat > 0.3 && S.mode === 'fly' ? handR.set(S.x + s * 0.2 - q * 0.16, S.y + FLOOR + 1.25, S.z + q * 0.2 + s * 0.16) : grip(handR, -1)]
    return yaw
  } }
  return c
}
function jump(ctx: Ctx) {
  const P = ctx.player, a = P.yaw, s = Math.sin(a), q = Math.cos(a); P.position.set(S.x + s * 1.65, S.y + RIM + 0.2, S.z + q * 1.65); P.carry(null, v.set(s * 4.4, 4.6, q * 4.4)); ctx.audio.play('jump', { at: P.position }); ctx.ui.toast('Hold jump to open the umbrella.', { kind: 'info' })
}
function go(x: number, z: number, name: string) { to.x = x; to.z = z; to.name = name; S.mode = 'go'; S.t = 0 }
export function goHome(ctx: Ctx) { const h = spot(ctx, -22, 72, 4, 26); go(h.x, h.z, 'home') }
const home = () => go(craft.is!.x, craft.is!.z, 'the mooring')
/** Sets it straight down there: the flight, skipped. */
async function skip(ctx: Ctx) {
  const fade = document.getElementById('fade'), un = ctx.input.lock('balloon'); fade?.classList.add('on'); if (!new URLSearchParams(location.search).has('test')) await new Promise(r => setTimeout(r, 380))
  if (S.aboard && S.mode === 'go') { S.x = to.x; S.z = to.z; S.y = ground() + 7; S.vx = S.vz = 0; S.vy = -1; S.mode = 'land' } fade?.classList.remove('on'); un()
}
function where(ctx: Ctx) {
  const e = document.createElement('div'), add = (t: string, f: () => void, main = false) => { const b = document.createElement('button'); b.className = 'btn' + (main ? ' main' : ''); b.type = 'button'; b.textContent = t; b.style.width = '100%'; b.onclick = () => { ctx.audio.play('ui-click'); ctx.ui.close('balloon'); f() }; e.append(b); return b }
  e.style.cssText = 'display:flex;flex-direction:column;gap:9px'; const known = POIS.filter(p => p.id !== 'home' && state.places.has(p.id)); add('Take me home', () => goHome(ctx), true); add('Back down to the mooring', home)
  if (known.length) { const p = document.createElement('p'); p.textContent = 'Or to a place you have found:'; p.style.margin = '8px 0 0'; e.append(p) } else { const p = document.createElement('p'); p.textContent = 'Places you have been to will be on this list as well.'; p.style.margin = '8px 0 0'; e.append(p) }
  for (const p of known) add(p.name, () => { const s = spot(ctx, p.x, p.z); go(s.x, s.z, p.name) }); ctx.ui.open({ id: 'balloon', title: 'Where to?', element: e, width: 'narrow' })
}

function fly(ctx: Ctx, dt: number) {
  const free = !ctx.input.locked && !ctx.ui.openPanel, I = ctx.input; S.t += S.mode === 'fly' || S.mode === 'go' ? dt : 0
  if ((S.lowT -= dt) < 0) { S.lowT = 0.2; const f = Math.hypot(S.vx, S.vz) > 1 ? 3 : 0; S.low = Math.max(lowest(S.x, S.z), lowest(S.x + S.vx * f, S.z + S.vz * f)) }
  const alt = S.y - ground(); let ax = 0, az = 0, up = 0, burn = false, quick = 0.6
  if (S.mode === 'fly') {
    burn = free && I.down('jump') || S.t < 5
    // the wind goes slowly round the lake, and higher up it goes faster
    const dx = S.x - 30, dz = S.z + 34, r = Math.hypot(dx, dz) || 1, w = sm(S.t, 2, 9) * (1.5 + 0.045 * Math.max(0, S.y - 20)), k = cl((112 - r) * 0.03, -2, 2); ax = -dz / r * w + dx / r * k * sm(S.t, 3, 12); az = dx / r * w + dz / r * k * sm(S.t, 3, 12)
    if (free) { const m = I.move, c = Math.cos(ctx.cam.yaw), s = Math.sin(ctx.cam.yaw); ax += (m.x * c - m.y * s) * 4.5; az += (-m.x * s - m.y * c) * 4.5 }
    if (S.t > 9) { const k = Math.max(0.05, sm(S.y - S.low, -9, -3)); ax *= k; az *= k } // rising ground ahead: wait until it is high enough
    up = THREE.MathUtils.lerp(-1.35, 3.3, S.heat); if (S.t > 5 && S.y < S.low) up = Math.max(up, Math.min(2.8, (S.low - S.y) * 0.5)); if (S.y > HIGH) up = Math.min(up, (HIGH - S.y) * 0.5)
    if (free) { if (I.pressed('interact')) where(ctx); else if (I.pressed('secondary') && alt > 3) { jump(ctx); return } }
    bar(ctx, [{ a: 'jump', label: 'Burner, to rise', hold: true }, { a: 'interact', label: 'Where to?' }, ...(alt > 3 ? [{ a: 'secondary', label: 'Jump with the umbrella' } as const] : [])], 'lean into the wind')
  } else if (S.mode === 'go' || S.mode === 'back') {
    const dx = to.x - S.x, dz = to.z - S.z, d = Math.hypot(dx, dz), sp = Math.min(S.mode === 'go' ? 15 : 12, d * 0.45 + 0.4) * sm(S.y - S.low, -12, -2) * sm(S.t, 0, 6), over = d < 34 ? S.low - 4 : S.low + 14; quick = 1.1; ax = dx / (d || 1) * sp; az = dz / (d || 1) * sp; up = cl((over - S.y) * 0.5, -3.5, 4.2) * (0.3 + 0.7 * sm(S.t, 0, 3)); burn = up > 1
    if (d < 1.2) { S.mode = S.mode === 'go' ? 'land' : 'moored'; if (S.mode === 'moored') S.vy = -1 }
    if (S.aboard && S.mode === 'go') { if (free && I.pressed('interact')) void skip(ctx); else if (free && I.pressed('rotate')) { S.mode = 'fly'; S.t = 9 } else if (free && I.pressed('secondary') && alt > 3) { jump(ctx); return } bar(ctx, [{ a: 'interact', label: 'Be there already' }, { a: 'rotate', label: 'Stay up here' }, { a: 'secondary', label: 'Jump with the umbrella' }], '') }
  } else if (S.mode === 'land') { ax = (to.x - S.x) * 1.2; az = (to.z - S.z) * 1.2; quick = S.y - ground() < 12 ? 5 : 2; const base = to.name === 'the mooring' ? craft.is!.y : ground(); up = -cl((S.y - base) * 0.6 + 0.12, 0.12, 4); if (S.aboard) bar(ctx, [], ''); if (S.y <= base + 0.03 && !S.aboard) { S.mode = 'back'; S.t = 0 } else if (S.y <= base + 0.03) { floor = base; S.mode = 'out'; S.t = 0; edge = way(ctx) } }
  else if (S.mode === 'moored' || S.mode === 'wait') {
    const D = craft.is!, P = ctx.player.position, d = Math.hypot(P.x - D.x, P.z - D.z); if (S.mode === 'moored' && d > 60) S.mode = 'wait'; else if (S.mode === 'wait' && d < 42) S.mode = 'moored'
    S.x += (D.x - S.x) * Math.min(1, dt * 1.5); S.z += (D.z - S.z) * Math.min(1, dt * 1.5); const h = S.mode === 'wait' ? D.y + 27 : D.y; up = cl((h - S.y) * 0.6, -4.6, 5); quick = 3; if (S.mode === 'moored' && S.y < D.y + 0.02) { S.y = D.y; S.vy = up = 0 }
  }
  if (S.mode === 'out') { ax = az = 0; up = (floor - S.y) * 4; quick = 9 }
  S.heat += ((burn ? 1 : 0) - S.heat) * (1 - Math.exp(-dt * (burn ? 1.4 : 1.7))); const e = 1 - Math.exp(-dt * quick); const R = Math.hypot(S.x, S.z); if (R > 190) { ax -= S.x / R * (R - 190) * 0.4; az -= S.z / R * (R - 190) * 0.4 }
  S.vx += (ax - S.vx) * e; S.vz += (az - S.vz) * e; S.vy += (up - S.vy) * (1 - Math.exp(-dt * Math.max(S.mode === 'fly' ? 1 : 1.3, quick))); S.x += S.vx * dt; S.z += S.vz * dt; S.y += S.vy * dt
  if (!inBounds(S.x, S.z)) { S.x *= 0.995; S.z *= 0.995 }
  if (S.aboard) { roar ??= ctx.audio.held('oven'); roar.set(burn ? 0.8 : S.heat * 0.25, 0.3 + S.heat * 0.7) }
  if (S.mode === 'fly' || S.mode === 'go') look(ctx)
}
/** The side to step out on: level and clear. */
function way(ctx: Ctx) { let best = S.yaw, b = 1e9; for (let i = 0; i < 12; i++) { const a = ctx.cam.yaw + i * TAU / 12, x = S.x + Math.sin(a) * 2.4, z = S.z + Math.cos(a) * 2.4; let s = Math.abs(ctx.spaces.world.groundAt(x, z, S.y + 0.6) - S.y) * 3 + (waterAt(x, z) > heightAt(x, z) ? 20 : 0) + Math.min(i, 12 - i) * 0.05; for (const c of ctx.spaces.world.colliders) if (c !== wall && Math.hypot(c.x - x, c.z - z) < (c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz)) + 0.5) s += 10; if (s < b) { b = s; best = a } } return best }
let lookT = 0
function look(ctx: Ctx) {
  if ((lookT -= 1) > 0) return; lookT = 40; uncover(S.x, S.z, 70); state.rev++
  const p = POIS.find(p => !seen.has(p.id) && Math.hypot(p.x - S.x, p.z - S.z) < 42); if (p && S.mode === 'fly' && S.t > 14) { seen.add(p.id); ctx.ui.toast(`Down there: ${p.name}. ${p.blurb}`, { kind: 'info' }) }
}

export function balloon(ctx: Ctx) {
  const D = craft.is; if (!D) return; S.x = D.x; S.y = D.y + 27; S.z = D.z; S.mode = 'wait'; ctx.spaces.world.colliders.add(wall)
  flame = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.7, 14, 1, true).translate(0, 0.85, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.1, 0.55), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); flame.position.set(0, 2.9, 0); flame.visible = false; D.group.add(flame)
  const at = new THREE.Vector3(D.x, D.y + 0.6, D.z); ctx.interactables.add({ space: 'world', position: at, radius: 4.2, priority: 3, prompt: () => S.mode === 'moored' && S.y < D.y + 0.05 ? 'Climb in' : null, interact: () => board(ctx) })
  dev({ group: 'Activities', label: 'The balloon', find: 'fly basket burner north home travel', state: () => S.mode, actions: {
    Go: c => { S.mode = 'moored'; S.x = D.x; S.z = D.z; S.y = D.y; c.player.teleport(D.x, D.z + 4, Math.PI) }, 'In the air': c => { S.x = D.x; S.z = D.z; S.y = D.y; S.mode = 'moored'; c.player.teleport(D.x, D.z + 2, Math.PI); board(c) }, Home: c => { if (S.aboard) goHome(c) } } })
}
export function balloonTick(ctx: Ctx, dt: number) {
  const D = craft.is; if (!D) return; if (!S.aboard) { if (S.mode === 'back') { S.t += dt; const P = ctx.player.position; if (S.t < 1.5) { S.vx = S.vz = 0; S.y += dt * 0.6 } else { to.x = D.x; to.z = D.z; if (Math.hypot(P.x - S.x, P.z - S.z) > 130 || ctx.space.id !== 'world') { S.x = D.x; S.z = D.z; S.y = D.y + 27; S.vx = S.vy = S.vz = 0; S.mode = 'wait' } else fly(ctx, dt) } } else fly(ctx, dt) }
  const T = ctx.time, air = cl((S.y - D.y) * 0.2, 0, 1) * (S.aboard && S.mode !== 'fly' && S.mode !== 'go' ? 0 : 1), calm = S.aboard ? 0.4 : 1, G = D.group
  G.position.set(S.x - D.x, S.y + (S.aboard ? 0 : Math.sin(T * 0.8) * 0.1 * air), S.z - D.z); G.rotation.set(Math.sin(T * 0.5) * 0.012 * air * calm, S.aboard ? G.rotation.y : Math.sin(T * 0.11) * 0.4 * air, Math.cos(T * 0.43) * 0.012 * air * calm)
  const tied = S.mode === 'wait' || S.mode === 'moored' || S.mode === 'board'; D.rope.visible = tied; D.rope.scale.y = Math.max(0.01, S.y - D.y + 0.1); D.lamp.x = S.x; D.lamp.z = S.z; D.lamp.y = S.y + 3
  const f = Math.max(S.heat, S.mode === 'wait' ? 0.25 + 0.25 * Math.max(0, Math.sin(T * 0.4)) : 0); flame.visible = f > 0.04; flame.scale.set(0.7 + 0.5 * f, f * (1 + 0.12 * Math.sin(T * 31) + 0.08 * Math.sin(T * 47)), 0.7 + 0.5 * f)
  wall.x = S.x; wall.z = S.z; wall.y0 = S.y; wall.y1 = S.y + (S.aboard || S.mode === 'back' ? -1 : RIM)
}
