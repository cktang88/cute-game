import { way } from '../through/way.ts'
import { indoors } from './fur.ts'
import * as THREE from 'three'
import type { CameraApi, Carry, Collider, Ctx } from '../core/types.ts'
import { heightAt, pathDist } from '../world/layout.ts'
import { settings } from '../core/settings.ts'
import { look } from './input.ts'
import { MOVE } from './moves.ts'
import { around, underRoof, roundRoom, beyond, hold, pivot, place, rise, round, tether } from './indoor.ts'
import { setVeil, sight } from './veil.ts'
import { env, newFrame, social, Spring } from './rig.ts'

/** With the steady camera: a point for the lens to keep to while the player moves freely, as when bouncing on something. Whoever sets it moves `at` slowly, and takes it away again. */
export const perch: { eye: NonNullable<Carry['eye']> | null } = { eye: null }
export interface Cam extends CameraApi { update(dt: number, near: Iterable<Collider>): void; snap(): void; kick(v: number): void }
type Focus = Parameters<CameraApi['focus']>[0]
const cl = THREE.MathUtils.clamp, T = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Vector3(), M = new THREE.Matrix4(), QT = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0)
/** Places worth facing squarely: the stall. */
const FACING = [{ x: 92, z: 98, r: 7 }]
/** Where one works on the ground and chooses squares of it: inside the garden fence (GARDEN in gather/wild.ts). The view stands higher and a little further back there. */
const TEND = { x0: -39.5, x1: -16, z0: 55.5, z1: 77, pitch: 0.76, back: 0.3, over: 2 }
/** Cloth overhead, which has no collider: middle, half size, and how high above the ground it hangs. The stall's awning. */
/** Lamps with a gallery round them: the lens stays outside the glass. */
const LAMPS = [{ x: 174, z: 548, y: 46 }]
const CLOTH = [{ x: 92, z: 95.75, hx: 2.9, hz: 1.8, lo: 1.5, hi: 2.8 }]
const U = new THREE.Vector3(), V = new THREE.Vector3()
/** The angle between two ways of looking. */
const turned = (p: THREE.Vector3, t: THREE.Vector3, p2: THREE.Vector3, t2: THREE.Vector3) => U.subVectors(t, p).angleTo(V.subVectors(t2, p2))
export function createCamera(ctx: Ctx): Cam {
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 900); env.camera = camera; env.quality = ctx.quality
  const at = new THREE.Vector3(), ahead = new THREE.Vector3(), pos = new THREE.Vector3(), rot = new THREE.Quaternion(), fp = new THREE.Vector3(), ft = new THREE.Vector3()
  const sy = new Spring(2.1, 1), sf = new Spring(1.3, 1, 50), dip = new Spring(3.2, 0.5); let asked: Focus = null, waved: Focus = null, given = false, tend = 0, tendBy = 0, tending = false, row: number | null = null, rowV = 0, rowBad = 0, rowY = 0, ff = 50, k = 0, room = 6, yaw = 0, pitch = 0.28, dist = 6, fresh = true, near01 = 0, blocked = 0, goal: number | null = null, turn = 0, peek = 0, side = 1, climb = 0, climbTo = 0, tick = 0, off = 0, lead = 1, wade = 0, under = false, settle = 0, swing = 0, rest = 0, recentre = false, floor = 0, had = false, shut = 0, squeeze = 0, yaw0 = 0, aloft = 0, turning = 0, shy = 0; const up = new Spring(1.5, 1)
  /** How far back the view can go along D before ground, a wall or a house gets in the way. */
  let raw = 9, wide = 0 // how far the lens could go without standing in something; how much wider the opening is because it does
  const clear = (want: number, near: Iterable<Collider>) => {
    raw = 9
    const sp = ctx.space, inside = sp.id === 'house'; let lim = want
    for (let s = 0.4; s <= want + 0.3; s += 0.3) {
      const x = T.x + D.x * s, y = T.y + D.y * s, z = T.z + D.z * s, g = sp.groundAt(x, z, y), deck = sp.groundAt(x, z)
      if (g === -Infinity || T.y < deck - 0.2 && y > deck - 0.7 && deck > heightAt(x, z) + 0.35 || y < g + 0.22 || sp.stone?.(x, y, z)) { lim = Math.max(0.5, s - 0.45); break }
    }
    for (const c of near) { // thin trunks are let through; walls and boulders are not
      if (c.rail) continue // one sees through a railing
      if (c.kind === 'circle' ? c.r < 0.7 : Math.min(c.hx, c.hz) < 0.3 && Math.max(c.hx, c.hz) < 1) continue
      const y1 = c.y1 ?? (tending && c.kind !== 'circle' && c.hx < 2 && c.hz < 2 ? T.y + 1.5 : 60) /* the shed is no tower: from up here one sees over it */, y0 = c.y0 ?? -60; if (under && y1 < T.y + 0.6 && y0 > -50) continue // the counter you are standing behind: the view goes over it
      const over = (c.kind === 'circle' ? c.r : Math.min(c.hx, c.hz)) > 1 ? 0.5 : 0.15 // a haystack is taller than its collider
      for (let s = 0.2; s < lim; s += s < 1 ? 0.1 : 0.25) {
        const x = T.x + D.x * s - c.x, y = T.y + D.y * s, z = T.z + D.z * s - c.z; if (y > y1 + over || y < y0) continue
        let hit; if (c.kind === 'circle') hit = x * x + z * z < (c.r + 0.18) ** 2; else { const a = c.yaw ?? 0, q = Math.cos(a), w = Math.sin(a); hit = Math.abs(x * q - z * w) < c.hx + 0.2 && Math.abs(x * w + z * q) < c.hz + 0.2 }
        if (hit) { raw = Math.min(raw, s); lim = Math.max(Math.min(lim, settings.calmCamera && !inside ? 1.9 : 0.15), s - (s < 1 ? 0.1 : 0.2)); break } // right against a wall or a rock the lens stands in it, at shoulder height, and it opens (veil.ts): better than looking down on a head
      }
    }
    // a house is wider at the eaves than at the foot, and its roof has no collider: the lens does not go up into it
    if (!inside) for (const c of near) { if (c.rail || (c.kind === 'circle' ? c.r : Math.min(c.hx, c.hz)) < 1.2 || (c.y1 ?? 60) < T.y + 1.2) continue; const a = c.kind === 'circle' ? 0 : c.yaw ?? 0, q = Math.cos(a), w = Math.sin(a), out = (s: number) => { const X = T.x + D.x * s - c.x, Z = T.z + D.z * s - c.z; return c.kind === 'circle' ? Math.max(0, Math.hypot(X, Z) - c.r) : Math.hypot(Math.max(0, Math.abs(X * q - Z * w) - c.hx), Math.max(0, Math.abs(X * w + Z * q) - c.hz)) }
      const o0 = Math.min(0.8, out(0) + 0.05); for (let s = 1.8; s < lim; s += 0.2) if (D.y * s > 0.75 && out(s) < o0) { lim = s - 0.1; break } }
    return lim
  }
  const aim = (y: number, pi: number) => D.set(Math.sin(y) * Math.cos(pi), Math.sin(pi), Math.cos(y) * Math.cos(pi))
  /** How much of the player thin trunks hide from a camera L back along D: 0 none, 1 all. */
  const cover = (L: number, near: Iterable<Collider>) => {
    const l = Math.hypot(D.x, D.z), dx = D.x / l, dz = D.z / l, H = L * l; let sum = 0
    for (const c of near) { if (c.rail) continue; const R = c.kind === 'circle' ? c.r : Math.min(c.hx, c.hz) < 0.3 && Math.max(c.hx, c.hz) < 1 ? Math.max(c.hx, c.hz) * 0.7 : 9; if (R >= 0.75 || R < 0.12) continue
      const X = c.x - T.x, Z = c.z - T.z, s = X * dx + Z * dz; if (s < 0.1 || s > H + R + 0.35) continue
      const y = T.y + D.y * s / l; if (y > (c.y1 ?? 60) || y < (c.y0 ?? -60)) continue
      if (Math.hypot(X - dx * H, Z - dz * H) < R + 0.35) { sum += 1; continue } if (s > H - 0.15) continue // the lens is in it
      const m = H / (H - s), q = (X * dz - Z * dx) * m, w = (R + 0.06) * m; sum += Math.max(0, Math.min(0.4, q + w) - Math.max(-0.4, q - w)) / 0.8 }
    const o = social.all; for (let i = 0; i < o.length; i += 4) { // other animals: wide, and only as tall as they are
      const X = o[i] - T.x, Z = o[i + 2] - T.z, s = X * dx + Z * dz, R = o[i + 3] * 0.3; if (s < 0.2 || s > H + R + 0.5 || T.y + D.y * Math.min(s, H) / l > o[i + 1] + o[i + 3]) continue
      if (Math.hypot(X - dx * H, Z - dz * H) < R + 0.5) { sum += 1; continue } if (s > H - 0.15) continue
      const m = H / (H - s), q = (X * dz - Z * dx) * m; sum += Math.max(0, Math.min(0.4, q + R * m) - Math.max(-0.4, q - R * m)) / 0.8 }
    return Math.min(1, sum)
  }
  /** Does the sight line pass under or through the overhang of a roof? Walls are solid to the camera, eaves are not. */
  const eaves = (l: number, near: Iterable<Collider>) => {
    for (const c of near) if (c.kind !== 'circle' && Math.min(c.hx, c.hz) > 1.2) { const a = c.yaw ?? 0, q = Math.cos(a), w = Math.sin(a)
      for (let s = 0.6; s <= l; s += 0.3) { if (D.y * s < 0.3) continue; const X = T.x + D.x * s - c.x, Z = T.z + D.z * s - c.z; if (Math.hypot(Math.max(0, Math.abs(X * q - Z * w) - c.hx), Math.max(0, Math.abs(X * w + Z * q) - c.hz)) < 0.85) return true } }
    return false
  }
  /** Is there cloth between the lens and the player, or right over the lens? */
  const cloth = (l: number) => {
    if (ctx.space.id !== 'world') return false
    for (const c of CLOTH) { if (Math.abs(T.x - c.x) > 16 || Math.abs(T.z - c.z) > 16) continue; const g = heightAt(c.x, c.z)
      for (let s = 0.3; s < l + 0.2; s += 0.2) { const y = T.y + D.y * s - g; if (Math.abs(T.x + D.x * s - c.x) < c.hx && Math.abs(T.z + D.z * s - c.z) < c.hz && (y > c.lo && y < c.hi || s > l - 0.2 && y < c.hi)) return true } }
    return false
  }
  /** How far the sight line dips into the height that grass and ferns reach. */
  const overgrowth = (l: number) => { let d = 0; for (let s = 0.9; s < l - 0.8; s += 0.5) d = Math.max(d, ctx.space.groundAt(T.x + D.x * s, T.z + D.z * s, T.y + D.y * s) + 0.85 - T.y - D.y * s); return d }
  /** The nearest yaw from which the player can be seen, or null. */
  const findClear = (y0: number, pi: number, near: Iterable<Collider>) => {
    for (const [least, roof] of [[Math.min(2.8, dist * 0.75), 1], [1.6, 1], [1.6, 0]]) for (let a = 0.12; a < 3.1; a += 0.12) for (const s of [side, -side]) { aim(y0 + a * s, pi); const l = clear(dist, near); if (l > least && cover(l, near) < 0.08 && !cloth(l) && !(roof && eaves(l, near))) { side = s; return y0 + (a + 0.06) * s } }
    return null
  }
  const IN = new THREE.Vector3(), IW = new THREE.Vector3(), IK = new THREE.Vector3(), IV = new THREE.Vector3(), /** what the lens makes for, a frame ago */ IP = new THREE.Vector3(), room0 = (p0: number) => { const y = round(T, yaw, p0, dist, side, IN); return y !== null && Math.abs(y - yaw) > 0.02 ? y : null }
  /** Carried by something, with the steady camera: look at the point it gives, and get there in one slow even move, or in a cut. The horizon stays level and only the mouse turns the view. */
  let eye: NonNullable<Carry['eye']> | null = null, eyeT = 0, pitchBy = 0, distBy = 0, eyeLift = 0, liftV = 0, eyeD = 0, outT = 1; const outV = new THREE.Vector3(), outW = new THREE.Vector3(), outP0 = new THREE.Vector3(), outA0 = new THREE.Vector3(), eyeQ = new THREE.Quaternion(), W0 = new THREE.Vector3(), outP = new THREE.Vector3(), outA = new THREE.Vector3(), eyeBy = new THREE.Vector3()
  /** `x` follows `to` on a critically damped spring; `r` of the way `to` itself moves is gone along with at once. */
  const trail = (x: THREE.Vector3, v: THREE.Vector3, last: THREE.Vector3, to: THREE.Vector3, w: number, r: number, dt: number) => { if (dt < 1e-5) return; const e = Math.exp(-w * dt); for (const k of ['x', 'y', 'z'] as const) { const go = r * cl((to[k] - last[k]) / dt, -9, 9), d = x[k] + go * dt - to[k], q = v[k] - go, m = (q + w * d) * dt; x[k] = to[k] + (d + m) * e; v[k] = (q - w * m) * e + go } last.copy(to) }
  const carried = (e: NonNullable<Carry['eye']>, dt: number) => { const first = eye !== e
    if (eye !== e) { const last = eye ? 0 : room; eye = e; eyeT = e.yaw === undefined ? 0 : 1; eyeLift = liftV = 0; if (e.yaw !== undefined) api.yaw = yaw = e.yaw; eyeBy.copy(pos).addScaledVector(aim(yaw, pitch), -last).sub(e.at); pitchBy = pitch - e.pitch; distBy = last - e.dist; api.pitch = e.pitch; api.distance = eyeD = e.dist; pitch = e.pitch }
    api.distance += e.dist - eyeD; eyeD = e.dist // whoever carries may let it stand further off, slowly
    eyeT = Math.min(1, eyeT + dt / 3.4); const s = 1 - eyeT * eyeT * eyeT * (eyeT * (eyeT * 6 - 15) + 10); yaw += (api.yaw - yaw) * (1 - Math.exp(-dt * 40)); pitch += (api.pitch - pitch) * (1 - Math.exp(-dt * 40)); room = dist = api.distance + distBy * s; at.copy(e.at).addScaledVector(eyeBy, s); aim(yaw, pitch + pitchBy * s); pos.copy(at).addScaledVector(D, room)
    const g = Math.max(ctx.space.groundAt(pos.x, pos.z, pos.y), ctx.space.waterAt(pos.x, pos.z)) + 0.3 - pos.y; liftV += (5 * (Math.max(0, g) - eyeLift) - 4.5 * liftV) * Math.min(dt, 0.05); eyeLift += liftV * dt; pos.y += eyeLift; T.copy(at); rot.setFromRotationMatrix(M.lookAt(pos, T, UP)); if (first) eyeQ.copy(rot).invert().premultiply(camera.quaternion) /* the way it looked a moment ago, given up slowly */; if (first) outV.set(0, 0, 0); else if (dt > 1e-5) outV.subVectors(pos, camera.position).divideScalar(dt).clampLength(0, 5); camera.position.copy(pos); camera.quaternion.copy(rot); if (s > 0) { QT.identity().slerp(eyeQ, s); camera.quaternion.premultiply(QT); W0.set(0, 0, -1).applyQuaternion(camera.quaternion).add(pos); camera.quaternion.setFromRotationMatrix(M.lookAt(pos, W0, UP)) } if (Math.abs(camera.fov - settings.fov) > 0.01) { camera.fov = settings.fov; camera.updateProjectionMatrix() } camera.updateMatrixWorld(); ctx.player.object.visible = true; fresh = false; setVeil(ctx.space, camera, ctx.player.position, ctx.player.look.size, e.see ?? 0) /* in a boat or a basket: no hole in its side */
  }
  let skirtX = 0, skirtZ = 0, /** how far the view indoors looks down, and the hand's own part a frame ago */ tip = 0, pitch0 = 0, /** the picture was somebody else's, and the controls too */ scene = false
  const api: Cam = {
    camera, yaw: 0, pitch: 0.26, distance: 4.6,
    focus(n) { asked = n }, get framed() { return given && !!asked }, snap() { fresh = true }, kick(v) { dip.kick(-v) },
    update(dt, near) { newFrame(); const steady = settings.calmCamera || settings.reducedMotion; indoors.value = ctx.space.id === 'house' ? 1 : 0
      const p = ctx.player, v = p.velocity, speed = Math.hypot(v.x, v.z), inside = ctx.space.id === 'house', gl = p.state === 'glide', free = !ctx.input.locked && !ctx.ui.openPanel
      // a framed shot never begins under somebody who is running, jumping or gliding: it waits until they stand, or until whoever asked has taken the controls
      { if (free && !p.carried) turning = turning * Math.exp(-dt * 1.5) + Math.abs(look.x) + Math.abs(look.y); else turning = 0; shy = turning > 0.3 ? 1.5 : shy - dt }
      if (!asked) given = false; else if (!given) given = ctx.input.locked || !!p.carried || shy <= 0 && speed < 1.8 && !gl && p.state !== 'jump'
      // and it lets go of whoever has the controls and walks off, or looks about: nobody should leave their own picture, and one can always look
      if (given && asked && !ctx.input.locked && !ctx.ui.openPanel && !p.carried && (speed > 1.8 || gl || shy > 0)) waved = asked; if (waved && waved === asked) given = false; else waved = null
      const f = given ? asked : null
      // a talk or a scene is over: one cut, to behind the hero, and then nothing moves. Whoever has set the view for themselves (snap) keeps theirs
      if (f) { if (!free) scene = true } else if (scene) { scene = false; if (steady && !fresh && !p.carried && k > 0.5) { api.yaw = yaw = p.yaw + Math.PI; api.pitch = 0.26; k = 0; had = false; goal = null; fresh = true } }
      { const m = tending ? 1 : 0, x = p.position.x, z = p.position.z, was = tending; tending = ctx.space.id === 'world' && !gl && !p.carried && x > TEND.x0 - m && x < TEND.x1 + m && z > TEND.z0 - m && z < TEND.z1 + m
        if (tending && !was && tend < 0.01) tendBy = Math.max(0, TEND.pitch - api.pitch); tend = fresh ? +tending : cl(tend + (tending ? dt : -dt) / TEND.over, 0, 1) }
      const tk = tend * tend * (3 - 2 * tend)
      if (free) { api.yaw += look.x; look.turned += look.x; if (look.x) recentre = false; api.pitch = cl(api.pitch + look.y, -0.32, 1.25); api.distance = cl(api.distance * (1 + look.zoom * 0.12), 1.9, 13) } look.x = look.y = look.zoom = 0
      { const own = ctx.player.carried?.eye, e = !f && (steady || own?.always) ? own ?? perch.eye : undefined; if (e) { carried(e, dt); swing = turn = 0; goal = null; return } if (eye) { eye = null; outP.copy(camera.position); outA.copy(at); outT = steady && !fresh ? 0 : 1; fresh = true } }
      // come round behind whoever is moving: a critically damped turn that waits for the mouse and leaves small steering alone
      { if (free && ctx.input.pressed('recentre')) recentre = true
        const mode = settings.follow, soft = mode === 'gentle', k0 = 1, wait = soft ? 1.5 : MOVE.wait, d = Math.atan2(Math.sin(p.yaw + Math.PI - api.yaw), Math.cos(p.yaw + Math.PI - api.yaw)); rest -= dt; if (goal !== null) rest = 1.2 // it has just moved to keep you in sight
        const on = recentre || !tending && mode !== 'off' && free && !inside && !f && goal === null && rest < 0 && speed > 1.2 && look.idle > wait && p.state !== 'action' && !(soft && Math.abs(d) > 2.2) // walking toward the lens is a choice: do not whip round
        const w = recentre ? 9 : (soft ? 0.9 : gl ? 3.2 : 2.3 + 1.1 * cl((speed - 4) / 4, 0, 1)) * k0 * MOVE.brisk * (settings.reducedMotion ? 0.6 : 1), slack = recentre ? 0 : soft ? 0.3 : 0.1, e = Math.sign(d) * Math.max(0, Math.abs(d) - slack), most = recentre ? 9 : soft ? 0.42 : Math.abs(d) > 2 ? 2 : 2.6
        swing += on ? (w * w * e * (recentre ? 1 : cl((look.idle - wait) * 2.5, 0, 1)) - 2 * w * swing) * dt : -swing * Math.min(1, dt * (look.idle < 0.1 ? 40 : 7)); swing = cl(swing, -most, most); if (Math.abs(swing) > 1e-4) api.yaw += swing * dt
        if (recentre) { api.pitch += (0.26 - api.pitch) * (1 - Math.exp(-dt * 7)); if (Math.abs(d) < 0.02 && Math.abs(swing) < 0.1) recentre = false } }
      const e = 1 - Math.exp(-dt * 40); let dy = api.yaw - yaw; if (Math.abs(dy) > Math.PI * 2) { yaw += Math.round(dy / (Math.PI * 2)) * Math.PI * 2; dy = api.yaw - yaw }
      const pitchTo = Math.min(1.25, api.pitch + tendBy * tk); yaw += dy * e; pitch += (pitchTo - pitch) * e
      { const fast = Math.abs(dy * e) / Math.max(dt, 1e-4) > 1.6; beyond.k = fresh ? 1 : cl(beyond.k + (fast ? -dt * 5 : dt * 1.6), 0, 1) }
      const h = p.look.size * (p.state === 'sit' ? 0.62 : 0.86), calm = steady ? 0 : 1
      if (fresh && inside && roundRoom(p.position)) api.pitch = Math.max(api.pitch, 0.5)
      if (fresh) { yaw = api.yaw; pitch = Math.max(pitchTo, api.pitch); sy.x = p.position.y; sy.v = 0; ahead.set(0, 0, 0); dist = room = api.distance }
      Q.set(v.x, 0, v.z).multiplyScalar(0.075 * calm); ahead.lerp(Q, 1 - Math.exp(-dt * 2.6))
      { const g0 = steady && !fresh && p.state === 'jump' ? ctx.space.groundAt(p.position.x, p.position.z, p.position.y + 0.1) : NaN; aloft = p.state === 'jump' ? Math.min(1.3, aloft + 4 * dt) : 0; const to = g0 > -1e3 ? Math.max(g0, p.position.y - aloft) : p.position.y; floor = !steady || fresh ? to : floor + (to - floor) * (1 - Math.exp(-dt * 14)) } // a hop does not take the horizon with it: the view follows the ground below
      settle = fresh ? 0.3 : settle - dt
      const oy = sy.to(floor, dt); sy.x = cl(oy, p.position.y - (steady ? 1.45 : 1.1), p.position.y + (steady ? 1.6 : 1.3))
      at.set(p.position.x, sy.x + h + dip.to(0, dt) * calm, p.position.z).add(ahead)
      // among people and at a counter the view comes down to their level and in; looking down on purpose still works
      social.x = p.position.x; social.z = p.position.z
      let soc = inside || f || gl || tending ? 0 : 1 - cl((social.d - 5) / 5, 0, 1); if (!inside && !gl) for (const q of FACING) soc = Math.max(soc, 1 - cl((Math.hypot(p.position.x - q.x, p.position.z - q.z) - q.r) / 6, 0, 1))
      near01 += (soc * (1 - cl((pitch - 0.42) / 0.25, 0, 1)) - near01) * (1 - Math.exp(-dt * (fresh ? 1e3 : steady ? 0.8 : 1.6)))
      const pi = inside ? Math.max(0.12, pitch) + climb : pitch - near01 * Math.max(0, Math.min(0.15, pitch - 0.06)) + climb; if (inside) { around(p.position); pivot(at) } T.copy(at)
      // a tool in hand is worked in front, behind a big head: lean round to the side it is on, and stay a moment for the next stroke
      social.tool -= dt; { let d = yaw - p.yaw - Math.PI; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; const to = calm && social.tool > 0 && !inside && !f ? Math.max(0, 0.72 - Math.abs(d - 0.12)) * (d > -0.3 ? 1 : -1) : 0; peek += (to - peek) * (1 - Math.exp(-dt * (to ? 4.5 : 1.8))) }
      aim(yaw + peek, pi)
      const want = Math.min(api.distance * (gl ? 1.35 : 1) * (1 + TEND.back * tk) * (1 - 0.14 * near01), inside ? 4.6 : 20); dist += (want - dist) * (1 - Math.exp(-dt * (fresh ? 1e3 : 5)))
      // ground rising behind, or a low view through tall grass: climb a little rather than push into the back of the head. Never while the player steers.
      if (inside) { under = false; const p0 = Math.max(0.12, pitch); if (fresh || (tick -= dt) < 0) { tick = 0.08; climbTo = rise(T, yaw, p0, dist, IN) } if (fresh) { const y = room0(p0); if (y !== null) { api.yaw = yaw = y; climbTo = rise(T, yaw, p0, dist, IN) } } if (!fresh) climb += (climbTo - climb) * (1 - Math.exp(-dt * (climbTo > climb ? 9 : 2.4))) }
      else if (f || gl || tending) { climbTo = 0; under = false } else if (look.idle > 0.8 && (fresh || (tick -= dt) < 0)) { tick = 0.12; const p0 = pi - climb, low = pathDist(p.position.x, p.position.z) > 1.6 && p.state !== 'swim' ? Math.max(0, 0.27 - Math.max(0, p0)) : 0; climbTo = low
        under = ctx.space.id === 'world' && CLOTH.some(c => Math.abs(p.position.x - c.x) < c.hx && Math.abs(p.position.z - c.z) < c.hz) // behind the counter: over it, and in under the cloth
        if (under) climbTo = 0.09 - p0; else { let best = -9; for (let c = low; c <= 0.6; c += 0.1) { aim(yaw + peek, p0 + c); const l = clear(dist, near), over = low || pathDist(p.position.x, p.position.z) > 1.6 ? overgrowth(l) : 0, score = Math.min(l, dist * 0.85) - (c - low) * 3 - over * 5; if (score > best) { best = score; climbTo = c } if (l >= dist * 0.85 && !over) break } } aim(yaw + peek, pi) }
      if (fresh && climbTo) { climb = climbTo; aim(yaw + peek, (inside ? Math.max(0.12, pitch) : pitch) + climb) } else if (inside) aim(yaw + peek, Math.max(0.12, pitch) + climb); else if (look.idle > 0.8 || climbTo < climb) climb += (climbTo - climb) * (1 - Math.exp(-dt * (steady ? 0.8 : 1.4)))
      let lim = inside ? place(T, yaw, Math.max(0.12, pitch) + climb, dist, IN) : clear(dist, near); const deep = !inside && steady && raw < 1.9 ? 1 : 0; wide += (deep - wide) * (1 - Math.exp(-dt * (fresh ? 1e3 : 4)))
      wade += ((climbTo > 0.02 && pathDist(p.position.x, p.position.z) > 1.6 ? 1 : 0) - wade) * (1 - Math.exp(-dt * (fresh ? 1e3 : 1.4))); if (!inside) lim = Math.min(lim, dist + (Math.min(dist, 4.9) - dist) * wade) // deep in the grass, stay near enough to see who is in it
      // a trunk or a wall that stays in the way: drift round to where you can be seen, and stay there. Things merely passed change nothing.
      if (inside) { // no room behind: once nobody steers, slide along the wall to where there is
        const p0 = Math.max(0.12, pitch), short = !f && look.idle > 0.35 && speed < 0.5 && Math.hypot(IN.x - T.x, IN.z - T.z) < 1.1; blocked = short ? blocked + dt : 0; if (look.idle < 0.1 || f || speed > 1) goal = null; else if (goal === null && blocked > 0.1) { goal = room0(p0); blocked = goal === null ? -2 : 0 }
      } else if (!f && !gl && tending) { /* among the beds: along their rows, so that right is the next square along. The nearest of the four sides with room for the view, kept until the player turns it */
        goal = null; blocked = 0; const L = clear(dist, near); rowBad = L < dist * 0.7 || cover(L, near) > 0.6 ? rowBad + dt : 0; if (look.idle < 0.1 || rowBad > 1.5) row = null
        if (row === null && look.idle > 1.1) { let best = 1e9; const q0 = Math.round(yaw / (Math.PI / 2)); rowBad = 0; for (const q of [q0, q0 + 1, q0 - 1, q0 + 2]) { const y = q * Math.PI / 2; aim(y, pi); const l = clear(dist, near), cost = Math.abs(y - yaw) + (l < dist * 0.85 ? 1.7 : 0) + 1.2 * cover(l, near); if (cost < best) { best = cost; row = y } } aim(yaw + peek, pi) }
      } else if (!f && !gl && look.idle > 0.7) {
        const L = Math.min(lim, room); D.multiplyScalar(L); D.x += Math.cos(yaw + peek) * off; D.z -= Math.sin(yaw + peek) * off; const L1 = D.length(); D.divideScalar(L1); const hid = cloth(L1) ? 1 : cover(L1, near); aim(yaw + peek, pi)
        const now = settle > 0 // just arrived: choose at once, and again as the walls around come in
        const bad = hid > 0.55 || lim < 1.5 && speed < 1.5; blocked = bad ? blocked + dt : Math.max(0, blocked - dt * 2)
        if (goal === null && (now && bad || blocked > (steady ? 1.2 : 0.4))) { goal = findClear(yaw, pi - climb + climbTo, near); blocked = goal === null ? -0.6 : 0; if (goal !== null && now) { api.yaw = yaw = goal; goal = null } aim(yaw + peek, pi); if (now) lim = clear(dist, near) }
      } else { goal = null; blocked = f ? 0.36 : 0 } // straight after a talk, whoever you spoke to may be standing in the way
      { const d = goal === null ? 0 : goal - api.yaw; if (goal !== null && Math.abs(d) < 0.03) goal = null; const q = steady ? 0.6 : inside ? 2.6 : 1.5; turn += (cl(d * 2.6, -q, q) - turn) * (1 - Math.exp(-dt * 6)); if (Math.abs(turn) > 0.002) api.yaw += turn * dt; if (look.idle < 0.1) turn = 0 }
      { if (!tending || f || fresh || Math.abs(api.yaw - rowY) > 0.02) { row = null; rowV = 0 } const d = row === null ? 0 : row - api.yaw, go = row !== null && speed < 5 && look.idle > 1.1; rowV += (go ? cl(cl(d * 1.4, -0.34, 0.34) - rowV, -0.9 * dt, 0.9 * dt) : -rowV * Math.min(1, dt * (look.idle < 0.1 ? 40 : 5))); if (Math.abs(rowV) > 1e-4) api.yaw += rowV * dt; rowY = api.yaw }
      shut = lim < room - 0.1 ? shut + dt : 0 // something that only flashes by behind does not move the view
      if (steady && !inside && !fresh) room = lim < room ? room < 1.1 ? Math.min(1.1, room + 2.2 * dt) /* began too near: out at a walk, not in one step */ : shut < 0.18 && lim > 0.8 ? room : Math.max(lim, 1.1, room - dt * Math.min(2.6, 0.8 + (shut - 0.1) * 6) /* slowly: what is in the way meanwhile lets one see through, see veil.ts */) : room + Math.min(2.2 * dt, (lim - room) * (1 - Math.exp(-dt * 2)))
      else room = fresh ? lim : lim < room ? room + (lim - room) * (1 - Math.exp(-dt * (way.inside ? 4.5 /* space.open keeps the lens out of the rock, it need not jump */ : 16))) : room + (lim - room) * (1 - Math.exp(-dt * 2.8)); room = Math.min(room, dist, inside ? lim : 99)
      // the hero stands a little to one side, with the open side ahead of where they are going
      { const rx = Math.cos(yaw + peek), rz = -Math.sin(yaw + peek), along = v.x * rx + v.z * rz; if (steady) lead = 1; else if (Math.abs(along) > 2.2) lead = Math.sign(along); let to = 0
        if (!inside && !gl && !tending && room > 1.6) { to = lead * 0.135 * room; Q.copy(D); D.set(rx * lead, 0, rz * lead); const l = clear(Math.abs(to) + 0.5, near); D.copy(Q); to = lead * Math.max(0, Math.min(Math.abs(to), l - 0.5)) }
        off += (to - off) * (1 - Math.exp(-dt * (fresh ? 1e3 : 1.1))); Q.set(rx * off, 0, rz * off) }
      pos.copy(at).add(Q).addScaledVector(D, room)
      // drawing in slowly must not take the lens through the glass of a lamp one walks round: it slides along the outside instead. Rock and walls open by themselves (veil.ts)
      if (steady && !inside && !fresh) { const l = Math.hypot(skirtX, skirtZ), k = l > 1e-4 ? Math.max(0, 1 - 2.4 * dt / l) : 0; let X = pos.x + skirtX * k, Z = pos.z + skirtZ * k // from where it was, never from the other side
        for (const c of near) if (c.kind === 'circle' && LAMPS.some(q => Math.abs(q.x - c.x) + Math.abs(q.z - c.z) < 0.3 && pos.y > q.y) && pos.y < (c.y1 ?? 60) + 0.2 && pos.y > (c.y0 ?? -60)) { const x = X - c.x, z = Z - c.z, d = Math.hypot(x, z), R = c.r + 0.32; if (d < R && d > 0.05 && Math.hypot(at.x - c.x, at.z - c.z) > R) { X = c.x + x / d * R; Z = c.z + z / d * R } }
        skirtX = X - pos.x; skirtZ = Z - pos.z; pos.x = X; pos.z = Z } else skirtX = skirtZ = 0
      if (inside) { // a target that leaps, as past a door post, is followed at a run; everything else at once
        Q.copy(IN).sub(at)
        // turning with the player's hand is free; of itself the lens only ever glides nearer, further, up or down, and never faster than `cap`. A wall that comes between meanwhile opens (`through`)
        if (fresh) { tether(at, Q, 0, W0.set(0, 0, 0), 9); IW.copy(Q); IV.set(0, 0, 0); hold(pos.copy(at).add(IW)) } else {
          const by = yaw - yaw0, hand = Math.abs(by) / Math.max(dt, 1e-3), cap = (3 + speed * 0.4 + Math.min(4, hand) * 0.6) * (steady ? 1 : 1.5); tether(at, Q, by / Math.max(dt, 1e-3), v, cap); hold(pos.copy(at).add(Q)); underRoof(pos, at, by / Math.max(dt, 1e-3)); Q.subVectors(pos, at)
          IW.applyAxisAngle(UP, by); IV.applyAxisAngle(UP, by); IK.subVectors(Q, IP.applyAxisAngle(UP, by)).divideScalar(Math.max(dt, 1e-3)).clampLength(0, cap).addScaledVector(IP.subVectors(Q, IW), 6).clampLength(0, cap); IV.lerp(IK, 1 - Math.exp(-dt * 14))
          pos.copy(at).add(IW).addScaledVector(IV, dt); if (roundRoom(at)) hold(pos); else underRoof(pos, at, 0) }
        IW.subVectors(pos, at); IP.copy(Q)
        yaw0 = yaw; room = pos.distanceTo(at); Q.set(0, 0, 0); D.subVectors(pos, at).normalize()
      }
      // back against a wall: rise and look out over the ears rather than step back into the plaster
      const near2 = inside ? 0 : cl((2.2 - room) / 2, 0, 1); squeeze = fresh || !steady ? near2 : squeeze + cl(near2 - squeeze, -0.5 * dt, 0.6 * dt); const tight = inside ? 0 : squeeze, snug = inside ? cl((2 - room) / 1.4, 0, 1) : 0; pos.y += tight * 1.25
      if (!inside) { const g = Math.max(ctx.space.groundAt(pos.x, pos.z, pos.y), ctx.space.waterAt(pos.x, pos.z)) + 0.25, need = Math.max(0, g - pos.y); if (fresh || !steady) { up.x = need; up.v = 0 } else { let soon = need; if (speed > 0.5) for (const t of [0.15, 0.3, 0.45]) soon = Math.max(soon, ctx.space.groundAt(pos.x + v.x * t, pos.z + v.z * t, pos.y + 0.4) + 0.25 - pos.y); up.to(soon, dt) } /* what the lens is about to pass over, it begins to rise for in good time */ ctx.space.open?.(pos); const bare = (ctx.space.id === 'world' ? Math.max(Math.min(heightAt(pos.x, pos.z), ctx.space.groundAt(pos.x, pos.z, pos.y)) /* lower than the land: under a mountain */, ctx.space.waterAt(pos.x, pos.z)) : g - 0.25) + 0.06 - pos.y; up.x = Math.max(up.x, steady ? bare : 0); /* never into earth or water; the top of a wall may be brushed, a leap over it is worse */ pos.y += up.x }
      T.copy(at); T.y += (1 - cl(room / 3, 0, 1)) * 0.1 + near01 * 0.3 + wade * 0.34; T.x -= D.x * tight * 0.5; T.z -= D.z * tight * 0.5; /* down over the shoulder, with the hero well in the picture */ T.add(Q); if (!inside) { /* however close and high the lens is, the hero stays well within the picture */ const h = Math.hypot(pos.x - at.x, pos.z - at.z), low = Math.min(1.3, Math.atan2(pos.y - Math.min(at.y - 0.3, p.position.y + 0.5), h) - 0.2) /* falling too */, l = Math.hypot(pos.x - T.x, pos.z - T.z); if (low > 0) T.y = Math.min(T.y, pos.y - Math.tan(low) * l) } if (snug) { const s = snug * 0.75; T.x -= Math.sin(yaw) * s; T.z -= Math.cos(yaw) * s }
      // a wall close behind lifts the lens over the ears: the view itself hardly tips with it, and slowly. Up and down belong to the player's hand
      if (inside && steady) { const h = Math.max(0.05, Math.hypot(T.x - pos.x, T.z - pos.z)), to = Math.atan2(pos.y - T.y, h), mine = pitch - pitch0, most = Math.max(0.75, pitch), low = Math.min(1.02, Math.atan2(pos.y - p.position.y - 0.72 * p.look.size, Math.max(0.05, Math.hypot(at.x - pos.x, at.z - pos.z))) - 0.4), want = Math.max(Math.min(to, most), low) /* nobody leaves their own picture */
        if (fresh) tip = want; else { tip += mine; const r = (tip < low ? 0.42 : 0.3) * dt; tip += cl(want - tip, -r, r) } T.y = pos.y - Math.tan(cl(tip, -1.3, 1.3)) * h } else tip = 0
      pitch0 = pitch; rot.setFromRotationMatrix(M.lookAt(pos, T, UP))
      const f0 = settings.fov + (inside ? steady ? 10 : 6 : 0) + calm * ((gl ? 9 : cl((speed - 5) / 4, 0, 1) * 5.5) + tight * 15 + snug * 9); if (fresh || steady) { sf.x = f0; sf.v = 0 } const fov = steady ? f0 : sf.to(f0, dt)
      // cinematic framing blends in and out over the follow camera
      if (f) { const e2 = 1 - Math.exp(-dt * 5); const far = steady && (Math.abs(f.position.distanceTo(fp)) > 2.5 || turned(f.position, f.target, fp, ft) > 0.5); if (k < 0.02 || far) { fp.copy(f.position); ft.copy(f.target); ff = f.fov ?? 40 } else { fp.lerp(f.position, e2); ft.lerp(f.target, e2); ff += ((f.fov ?? 40) - ff) * e2 } }
      if (steady && !!f !== had && (fp.distanceTo(pos) > 3.5 || turned(fp, ft, pos, T) > 0.45)) k = f ? 1 : 0; had = !!f // a cut is kind to the stomach; a swing round is not
      k = settings.reducedMotion ? (f ? 1 : 0) : cl(k + (f ? dt : -dt) / 0.75, 0, 1); const q = k * k * (3 - 2 * k)
      camera.position.copy(pos).lerp(fp, q); if (inside && q > 0) hold(camera.position); if (q > 0) { QT.setFromRotationMatrix(M.lookAt(fp, ft, UP)); camera.quaternion.copy(rot).slerp(QT, q) } else camera.quaternion.copy(rot)
      if (outT < 1) { // let go again: from where the lens stood, and at the pace it had, it goes back behind you, unless that is far or a long way round
        if (q > 0) outT = 1; else { if (outT === 0) { if (outP.distanceTo(pos) > 7 || turned(outP, outA, pos, T) > 0.6) outT = 1; outW.copy(outV); outP0.copy(pos); outA0.copy(T) }
          if (outT < 1) { outT = Math.min(1, outT + dt / 4); const w = 1.4 + 13 * outT * outT * outT, r = outT * outT * (3 - 2 * outT); trail(outP, outV, outP0, pos, w, r, dt); trail(outA, outW, outA0, T, w, r, dt); const g = Math.max(ctx.space.groundAt(outP.x, outP.z, outP.y), ctx.space.waterAt(outP.x, outP.z)) + 0.2; W0.copy(outP); W0.y = Math.max(W0.y, g); camera.position.copy(W0); QT.setFromRotationMatrix(M.lookAt(W0, outA, UP)); camera.quaternion.copy(QT) } } }
      const F = fov + (ff - fov) * q; if (Math.abs(camera.fov - F) > 0.01) { camera.fov = F; camera.updateProjectionMatrix() }
      camera.updateMatrixWorld(); fresh = false; setVeil(ctx.space, camera, p.position, p.look.size, q < 0.4 && !p.carried ? 1 + 2.2 * wide : 0); sight.eye.copy(camera.position); sight.hero.copy(p.position); sight.hero.y += 0.6 * p.look.size; sight.open = p.carried ? 0 : 1; sight.talk = q > 0.15
      p.object.visible = Math.hypot(room, tight * 1.25) > 0.75 || q > 0.4 // never look out through your own ears
    },
  }
  return api
}
