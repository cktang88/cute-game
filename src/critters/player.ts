import { doorstep } from '../core/doorstep.ts'
import { drift } from './ways.ts'
import { liftAt } from '../explore/air.ts'
import { late } from '../core/interact.ts'
import { dragger, paw, press, softAt } from './tread.ts'
import { devMove } from '../core/dev.ts'
import * as THREE from 'three'
import type { Carry, Collider, CritterLook, Ctx, PlayerApi, Sfx, System } from '../core/types.ts'
import { heightAt, normalAt, pathDist } from '../world/layout.ts'
import { soil, soilAt } from '../world/wide/soil.ts'
import { ripple } from '../world/water.ts'
import { ACTS } from './acts.ts'
import type { Cam } from './camera.ts'
import { createFx, type Fx } from './fx.ts'
import { type Input, windButton } from './input.ts'
import { findLedge, inTheWay, push, sunk, railAhead, footing, ledge, MOVE, steer } from './moves.ts'
import { createRig, env, social, type CritterRigX } from './rig.ts'

export const DEFAULT_LOOK: CritterLook = { species: 'redpanda', base: '#c9622f', belly: '#7c4e3a', accent: '#f7ead6', eyes: '#3b2416', size: 1, fluff: 0.7, scarf: 'mustard', bag: 'satchel' }
const WALK = 4.4, RUN = 8.8, H = 1 / 120, R = 0.3, FLOAT = 0.4
const cl = THREE.MathUtils.clamp, W = new THREE.Vector3()
const wrap = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2
export interface Player extends PlayerApi { rig: CritterRigX; tick(dt: number): void; fx: Fx; near: Collider[]; readonly place: { x: number; y: number; z: number; yaw: number }; /** 0 .. 1: carries something lighter than air, and comes down slowly */ light: number }

const ONE = new THREE.Vector3(1, 1, 1)
export function createPlayer(ctx: Ctx): Player {
  const rig = createRig(DEFAULT_LOOK, true), fx = createFx(ctx), position = rig.root.position, velocity = new THREE.Vector3(), cam = ctx.cam as Cam
  const p = new THREE.Vector3(-8, 6, 76), prev = p.clone(), out = p.clone(); position.copy(p); ctx.spaces.world.scene.add(rig.root); fx.space()
  let state: PlayerApi['state'] = 'idle', acc = 0, grounded = true, swim = false, glide = false, tap = false, coyote = 0, buffer = 9, wind = -1, cut = false, yaw = Math.PI, busy = 0, hit = 0, sat = false, still = 0, nx = 1e9, nz = 1e9, nn = -1, slide = 0, seatY = 0, fallV = 0, rustle = 0, wade = 0, bypass = 0, bySide = 1, byStuck = 0, byX = 0, byZ = 0, last: unknown = null, airT = 0, from = 0
  let climbT = -1, climbFor = 0, small = false, gust = 0, gusts = 3, wantGust = false, shove = 0, turnFor = 0, seatT = -1, seatWay: THREE.Vector3[] = [], seatYaw = 0, seatBack = false; const seatAt = new THREE.Vector3(), c0 = new THREE.Vector3(), c1 = new THREE.Vector3()
  let carried: Carry | null = null, boarded = { x: 0, y: 0, z: 0, yaw: 0 }, loft = 0, loftT = 0, loftY = 0, lofted: (() => void) | null = null
  const near: Collider[] = [], lunge = new THREE.Vector3(); let lungeT = 0, face: number | null = null
  const floor = (x: number, z: number, y: number) => footing(ctx.space, near, x, z, y)
  env.ground = (x, z, y) => floor(x, z, y ?? Infinity)
  const refresh = () => { const cs = ctx.space.colliders; if (last === ctx.space && cs.size === nn && Math.abs(p.x - nx) + Math.abs(p.z - nz) < 1.5) return; last = ctx.space; nn = cs.size; nx = p.x; nz = p.z; near.length = 0; for (const c of cs) { const r = (c.kind === 'circle' ? c.r : c.hx + c.hz) + 15; if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 < r * r) near.push(c) } }
  const under = soil()
  const surface = (x: number, z: number, y: number): [Sfx, string] => { if (ctx.space.id === 'house') return ['step-wood', '#cbb79a']; const h = heightAt(x, z); if (h > y + 1.5) return ['step-stone', '#b9b0a0'] /* under a mountain */; if (Math.abs(ctx.space.groundAt(x, z, y) - h) > 0.08) return ['step-wood', '#c9b28a']; if (Math.hypot(x, z) > 300) { const s = soilAt(x, z, under); if (s.snow > 0.45) return ['step-snow', '#eef4fb']; if (Math.max(s.sand, s.mud * 0.8) > 0.45) return ['step-sand', '#e6d3a6']; if (Math.max(s.shingle, s.rock, s.chalk) > 0.5) return ['step-stone', '#c9c2b4']; if (Math.max(s.road, s.earth) > 0.45) return ['step-dirt', '#cdb185']; if (h > 3) return ['step-grass', '#b9b487'] } if (normalAt(x, z)[1] < 0.72) return ['step-stone', '#b5b0a4']; if (pathDist(x, z) < 1.7 || h < 1.1) return ['step-dirt', '#cdb185']; return ['step-grass', '#b9b487'] }
  const drag = dragger()
  const ripples = (x: number, z: number, s: number) => { if (ctx.space.id === 'world') ripple(x, z, s) }

  rig.onEvent = (e, w) => {
    const depth = ctx.space.waterAt(w.x, w.z) - ctx.space.groundAt(w.x, w.z, w.y)
    if (e === 'step' || e === 'hand') {
      const speed = Math.hypot(velocity.x, velocity.z), run = speed > 6
      if (depth > 0.04) { fx.drops(W.set(w.x, ctx.space.waterAt(w.x, w.z), w.z), run ? 5 : 2, run ? 1 : 0.6); ripples(w.x, w.z, run ? 0.6 : 0.35); ctx.audio.play('splash', { at: w, volume: run ? 0.35 : 0.18, pitch: 1.3 }); return }
      const [s, c] = surface(w.x, w.z, p.y); ctx.audio.play(s, { at: w, volume: run ? 0.55 : 0.35, pitch: 0.95 + Math.random() * 0.15 })
      if (run && e === 'step') { if (s === 'step-grass') fx.grass(w, 2, velocity.x, velocity.z); else fx.dust(w, 2, 0.8, c) } else if (s === 'step-dirt' && Math.random() < 0.3) fx.dust(w, 1, 0.45, c)
      const soft = e === 'step' && ctx.space.id === 'world' && s !== 'step-wood' ? softAt(w.x, w.z) : 0
      if (soft > 0.3) { const side = (w.x - p.x) * Math.cos(yaw) - (w.z - p.z) * Math.sin(yaw) > 0 ? 0 : 1; drag(side, w.x, w.z, yaw, api.look.size, s === 'step-snow' ? soft : 0) }
      else if ((s === 'step-dirt' || s === 'step-sand' || s === 'step-snow') && e === 'step') { const gy = ctx.space.groundAt(w.x, w.z, w.y); fx.print(w.x, gy, w.z, yaw, normalAt(w.x, w.z)) }
    } else if (e === 'shake') { fx.drops(w, 4, 1.05, 2.1) }
  }
  const setGround = () => { p.y = ctx.space.groundAt(p.x, p.z, p.y); grounded = true }
  /** Falling short of an edge while pushing at it: lifted on if it was close, up on the belly and over if it was not. */
  const catches = (mx: number, mz: number, vy: number) => {
    const apex = p.y + (vy > 0 ? vy * vy / 33 : 0); if (!findLedge(ctx.space, near, p, mx, mz, Math.min(MOVE.reach, from + MOVE.tall - p.y))) return false
    const rise = ledge.y - p.y; if (apex > ledge.y + 0.04 && ledge.y - from < 1) return false // this jump will make it by itself
    if (vy > 2.2 && rise > 0.75) return false // still going up: let it carry us as near as it can
    small = rise <= MOVE.nudge; climbFor = small ? 0.1 + rise * 0.2 : 0.36 + (rise - MOVE.nudge) * 0.15; climbT = 0; c0.copy(p); c1.set(ledge.x, ledge.y, ledge.z); glide = tap = false; gust = 0; buffer = 9; face = null; lungeT = 0; yaw = wrap(yaw + wrap(Math.atan2(mx, mz) - yaw) * 0.7)
    if (!small) { rig.climb(climbFor); fx.dust(W.set(p.x + mx * 0.3, ledge.y, p.z + mz * 0.3), 3, 0.5); ctx.audio.play('scramble', { at: p }) }
    return true
  }
  const hoist = (h: number) => {
    climbT += h; const u = cl(climbT / climbFor, 0, 1), v = small ? u : cl((u - 0.16) / 0.84, 0, 1), up = v * v * (3 - 2 * v), on = small ? u : cl((u - 0.42) / 0.58, 0, 1), go = on * on * (3 - 2 * on), want = Math.atan2(c1.x - c0.x, c1.z - c0.z)
    p.set(c0.x + (c1.x - c0.x) * go, c0.y + (c1.y - c0.y) * Math.min(1, up * 1.12) + (small ? 0 : 0.05 * Math.sin(Math.PI * u)), c0.z + (c1.z - c0.z) * go); yaw = wrap(yaw + wrap(want - yaw) * (1 - Math.exp(-h * 14)))
    if (u < 1) return
    p.copy(c1); climbT = -1; swim = false; grounded = true; coyote = MOVE.coyote; from = p.y; airT = 0; const s = small ? 3.4 : 2.2; velocity.set(Math.sin(want) * s, 0, Math.cos(want) * s); if (!small) { rig.land(2.4); ctx.audio.play(surface(p.x, p.z, p.y)[0], { at: p, volume: 0.5 }) }
  }
  /** Off a seat: forwards, on to the ground in front of it, or to whichever side is free. */
  const getUp = () => {
    seatY = 0; buffer = 9; const y0 = p.y; for (const [d, a] of [[0.62, 0], [0.5, 0.7], [0.5, -0.7], [0.55, 1.5], [0.55, -1.5], [0.4, 0]]) { c1.set(p.x + Math.sin(yaw + a) * d, y0, p.z + Math.cos(yaw + a) * d); c1.y = floor(c1.x, c1.z, y0 + 0.35); W.copy(c1); refresh(); push(W, R * 0.9, near, ctx.space, W.y, 0.1, 9, c1); if (Math.hypot(W.x - c1.x, W.z - c1.z) < 0.06 && (ctx.space.id === 'world' || sunk(near, c1.x, c1.z, c1.y, R) < 0.06) && Math.abs(c1.y - y0) < 1.3) break }
    small = true; climbFor = 0.26; climbT = 0; c0.copy(p); grounded = true; velocity.set(0, 0, 0)
  }
  /** Wedged where no way out is left, whoever put us there: after a moment of trying, a hop to the nearest free floor. */
  let wedged = 0, stuckX = 1e9, stuckZ = 0
  const roomAt = (x: number, z: number) => { const y = floor(x, z, p.y + 0.3); if (!Number.isFinite(y) || Math.abs(y - p.y) > 1.3 || ctx.space.shut?.(x, y, z)) return null; c1.set(x, y, z); W.copy(c1); push(W, R * 0.95, near, ctx.space, y, 0.1, 9, c1); return Math.hypot(W.x - x, W.z - z) < 0.03 && (ctx.space.id === 'world' || sunk(near, x, z, y, R) < 0.03) /* two pushes can cancel out */ ? y : null }
  const wayOut = () => {
    refresh() // can one still walk away, by whatever crooked path? A pocket a hand wide is no way out
    const x0 = p.x, z0 = p.z, seen = new Set([0]), todo = [0, 0]; for (let q = 0; q < todo.length; q += 2) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = todo[q] + a, j = todo[q + 1] + b, id = i * 64 + j; if (seen.has(id)) continue; seen.add(id); if (roomAt(x0 + i * 0.1, z0 + j * 0.1) === null) continue; if (Math.hypot(i, j) > 7.5) return false; todo.push(i, j) }
    for (let r = 0.25; r < 2.6; r += 0.15) for (let k = 0; k < 16; k++) { const x = p.x + Math.sin(yaw + k * 0.3927) * r, z = p.z + Math.cos(yaw + k * 0.3927) * r, y = roomAt(x, z); if (y === null) continue; let through = false; for (let q = 0; q < todo.length && !through; q += 2) through = Math.hypot(x0 + todo[q] * 0.1 - x, z0 + todo[q + 1] * 0.1 - z) < 0.16; /* that is the pocket itself */ for (let t = 0.1; t < 1 && !through; t += 0.1) through = !Number.isFinite(ctx.space.groundAt(p.x + (x - p.x) * t, p.z + (z - p.z) * t, p.y + 0.3)); if (through) continue // never through the wall into the next room
      c1.set(x, y, z); yaw = Math.atan2(x - x0, z - z0); small = true; climbFor = 0.3; climbT = 0; c0.copy(p); grounded = true; velocity.set(0, 0, 0); return true }
    return false
  }
  /** On to a seat: to the front of it, round, and down. */
  const settle = (h: number, leave: boolean) => {
    const to = seatWay[0]
    if (leave && to) { seatT = -1; sat = false; seatY = 0; seatWay = []; return false }
    if (to) {
      const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz), v = 2.6; seatT += h; if (d > 0.05) yaw = wrap(yaw + wrap(Math.atan2(dx, dz) - yaw) * (1 - Math.exp(-h * 16)))
      if (d <= v * h || seatT > 1.6) { seatWay.shift(); if (!seatWay.length) seatT = 0; velocity.set(0, 0, 0) } else { p.x += dx / d * v * h; p.z += dz / d * v * h; const g = floor(p.x, p.z, p.y); if (Number.isFinite(g)) p.y += (g - p.y) * Math.min(1, h * 20); velocity.set(dx / d * v, 0, dz / d * v) }
      return true
    }
    if (Math.abs(wrap(seatYaw - yaw)) > 0.12 && seatT < 0.5) { seatT += h; yaw = wrap(yaw + wrap(seatYaw - yaw) * (1 - Math.exp(-h * 15))); c0.copy(p); return true }
    if (seatT < 1) { seatT = 1; c0.copy(p); rig.sit(true, seatBack) }
    seatT += h; const u = cl((seatT - 1) / 0.34, 0, 1), e = u * u * (3 - 2 * u); p.lerpVectors(c0, seatAt, e); p.y = c0.y + (seatAt.y - c0.y) * e + 0.06 * Math.sin(Math.PI * u); yaw = seatYaw; velocity.set(0, 0, 0)
    if (u >= 1) { p.copy(seatAt); seatT = -1; seatY = 1 } return true
  }
  const fixed = (h: number) => {
    const I = ctx.input, sp = ctx.space, locked = I.locked || !!ctx.ui.openPanel, way = steer(I, ctx.cam.yaw)
    let mx = 0, mz = 0, mag = 0; if (!locked && way.mag) { mx = way.x; mz = way.z; mag = way.mag }
    if (climbT >= 0) { hoist(h); return }
    wedged = mag > 0.3 && busy <= 0 && !sat && !swim && seatT < 0 && Math.hypot(p.x - stuckX, p.z - stuckZ) < 0.25 ? wedged + h : 0; if (!wedged) { stuckX = p.x; stuckZ = p.z } else if (wedged > 1) { wedged = 0; stuckX = 1e9; if (wayOut()) return }
    if (seatT >= 0) { if (settle(h, mag > 0.3)) return }
    turnFor -= h; if (turnFor > 0 && mag > 0.3 && busy <= 0) { turnFor = 0; face = null }
    const jumpDown = !locked && I.down('jump')
    if (busy > 0) { busy -= h; hit -= h; if (hit < -0.06 && mag > 0.3) busy = 0; else { mag = 0; buffer = 9 } }
    if (sat) { if (mag > 0.3 || buffer < 0.1) { sat = false; rig.sit(false); rig.sleep(false); if (seatY) { getUp(); return } buffer = 9 } else { velocity.set(0, 0, 0); return } }
    const g0 = floor(p.x, p.z, p.y), top0 = sp.groundAt(p.x, p.z, p.y) < g0, wy = sp.waterAt(p.x, p.z), deep = wy - g0
    // ---- water
    if (!swim && deep > 0.62 && p.y < wy - 0.3 && velocity.y < 1) { swim = true; glide = false; const v = -velocity.y; ripples(p.x, p.z, 1); if (v > 2) { fx.drops(W.set(p.x, wy, p.z), Math.min(34, 10 + v * 3), Math.min(2.2, 0.9 + v * 0.13), 0.9); cam.kick(v * 0.1) } ctx.audio.play('splash', { at: p, volume: cl(0.35 + v * 0.06, 0, 1) }); velocity.y *= 0.45; grounded = false }
    if (swim && (deep < 0.5 || p.y > wy + 0.15 && velocity.y > 0)) { swim = false; if (deep < 0.5 && velocity.y <= 0.5) grounded = true }
    const run = I.down('run') && !locked, shallow = !swim && deep > 0.05 ? cl(1 - deep * 0.6, 0.6, 1) : 1
    let top = (swim ? run ? 4.6 : 3.2 : glide ? 7.6 + (gust > 0 ? MOVE.gustPush : 0) : (run ? RUN : WALK) * devMove.speed) * mag * shallow
    let vx = velocity.x, vz = velocity.z; const sp0 = Math.hypot(vx, vz)
    // ---- slopes: a little slower up, a little quicker down; too steep and you slip
    let gx = 0, gz = 0
    if (grounded && !swim && !top0) { const e = 0.3; gx = (sp.groundAt(p.x + e, p.z, p.y + 0.3) - sp.groundAt(p.x - e, p.z, p.y + 0.3)) / (2 * e); gz = (sp.groundAt(p.x, p.z + e, p.y + 0.3) - sp.groundAt(p.x, p.z - e, p.y + 0.3)) / (2 * e); if (!Number.isFinite(gx + gz) || Math.abs(gx) + Math.abs(gz) > 5) gx = gz = 0; const up = gx * mx + gz * mz; top *= cl(1 - up * 0.42, 0.5, 1.14) * cl(1 - (up - 1.2) * 0.4, 0.75, 1) }
    const steep = Math.hypot(gx, gz)
    // ---- speed and turning: velocity steers rather than snaps, more so at a run
    const a = swim ? 9 : !grounded ? glide ? gust > 0 ? 14 : sp0 > 7.7 ? 3 : 8 : 13 : mag > 0.01 ? (sp0 > 5.5 ? 27 : 34) : late.at && sp0 > 3 ? 52 /* let go beside something small: one means to stop there, not three steps on */ : (sp0 > 5.5 ? 26 : 30)
    if (busy <= 0 || lungeT <= 0) {
      const tx = mx * top, tz = mz * top, dx = tx - vx, dz = tz - vz, d = Math.hypot(dx, dz), q = !grounded && !swim && mag < 0.01 ? a * 0.25 : a
      if (d > 1e-5) { const k = Math.min(1, q * h / d); vx += dx * k; vz += dz * k }
      if (grounded && sp0 > 6.2 && mag > 0.5 && (vx * mx + vz * mz) / sp0 < -0.35 && slide <= 0) { slide = 0.3; fx.dust(p, 7, 1.3, surface(p.x, p.z, p.y)[1]); ctx.audio.play('step-dirt', { at: p, volume: 0.6, pitch: 0.7 }) }
    }
    if (lungeT > 0) { lungeT -= h; vx = lunge.x; vz = lunge.z }
    slide -= h
    if (steep > MOVE.grip && !swim && sp.id === 'world' && Math.abs(g0 - heightAt(p.x, p.z)) < 0.05) { const n = 1 / steep, dn = vx * gx * n + vz * gz * n; if (dn > 0) { vx -= gx * n * dn; vz -= gz * n * dn } vx -= gx * n * 9 * h * (steep - 1); vz -= gz * n * 9 * h * (steep - 1) }
    // ---- jump: a blink of a crouch, then up. Coyote time and a buffered press make it kind.
    coyote = grounded ? MOVE.coyote : coyote - h; if (grounded || swim) { from = p.y; gusts = MOVE.gusts; gust = 0 }; buffer += h
    if (buffer < MOVE.buffer && wind < 0 && (coyote > 0 || swim)) { wind = swim ? 0 : 0.045; buffer = 9 }
    if (wind >= 0) { wind -= h; if (wind < 0) { velocity.y = swim ? 6 : 6.9; if (swim) { fx.drops(W.set(p.x, wy, p.z), 14, 1.1); ripples(p.x, p.z, 0.9); swim = false } else { const s = surface(p.x, p.z, p.y); if (sp0 > 5) fx.dust(p, 4, 0.8, s[1]) } grounded = false; coyote = 0; cut = false; airT = 0; ctx.audio.play('jump', { at: p, volume: 0.5 }) } }
    let vy = velocity.y
    if (swim) { vy += ((wy - FLOAT - p.y) * 42 - vy * 7.5) * h; grounded = false }
    else if (!grounded) {
      airT += h; const over = p.y - Math.max(g0, wy), leave = !glide && mag > 0.3 && over > 0.7 && airT > 0.16 && (buffer < 0.1 || jumpDown && vy < -0.6) && railAhead(near, p, mx, mz) // off a lookout, on purpose
      if (buffer < 0.1 && airT > 0.16 && over > 0.7) { if (glide) { glide = false; tap = false } else { glide = true; tap = true; ctx.audio.play('glide', { at: p }) } buffer = 9 }
      else if (!glide && jumpDown && vy < -0.6 && over > 1.2 && airT > 0.25 && over > from - p.y + 0.6 && (leave || from - Math.max(g0, wy) > 0.8 || over > 1.6)) { glide = true; tap = false; ctx.audio.play('glide', { at: p }) }
      else if (!glide && jumpDown && vy < 0.4 && over > 0.6 && ctx.space.id === 'world' && liftAt(p.x, p.y + 1, p.z) > 1) { glide = true; tap = false; ctx.audio.play('glide', { at: p }) } // in warm air a held jump is enough, from level ground too
      if (leave && glide) vy = 2.6 // a puff to clear the rail
      if (glide && !tap && !jumpDown) glide = false
      // a warm gust under the umbrella: Shift again while hanging from it
      if (wantGust && glide && gust <= 0 && (gusts > 0 || MOVE.endless)) { gust = MOVE.gustFor; if (!MOVE.endless) gusts--; ctx.audio.play('gust', { at: p }); rig.gust() } wantGust = false
      if (!cut && !jumpDown && !glide && vy > 2.4) { vy *= 0.55; cut = true }
      if (glide && gust > 0) { const u = 1 - gust / MOVE.gustFor, t = MOVE.gustUp / MOVE.gustFor * Math.PI / 2 * Math.sin(Math.PI * u); vy += (t - vy) * (1 - Math.exp(-h * 14)); gust -= h; if (Math.random() < h * 34) fx.leaves(p, vx, vz) }
      else if (glide) { const t = -1.35 - (mag < 0.1 ? 0.35 : 0); vy += (t - vy) * (1 - Math.exp(-h * (vy < t ? 7 : 2.4))) } else { vy -= (vy > 1.2 ? 16.5 : vy > -1.2 ? 12.5 : 23) * h * (1 - 0.55 * api.light); vy = Math.max(vy, -19 + 16.4 * api.light) }
    } else vy = 0
    // ---- a post, a trunk or a bush dead ahead: round it, on the side one is already on; the other way if that does not go
    { const c = grounded && !swim && mag > 0.3 && lungeT <= 0 && busy <= 0 ? inTheWay(near, p, R, mx / (Math.hypot(mx, mz) || 1), mz / (Math.hypot(mx, mz) || 1)) : null
      if (c && (c.y1 === undefined || c.y1 > p.y + 0.9 || shove === 0 && bypass > 0 || shove > 0.1)) {
        const x = p.x - c.x, z = p.z - c.z, d = Math.hypot(x, z) || 1; if (bypass <= 0) { bySide = z * mx - x * mz < 0 ? -1 : 1; byStuck = 0 } bypass = 0.35
        byStuck = Math.hypot(p.x - byX, p.z - byZ) < 0.8 * h ? byStuck + h : 0; if (byStuck > 0.3) { bySide = -bySide; byStuck = -1.2 }
        const tx = z / d * bySide, tz = -x / d * bySide, want = top * 0.85, k = Math.min(1, h * 16), now = vx * tx + vz * tz; if (now < want) { vx += (tx * want - vx) * k; vz += (tz * want - vz) * k }
      } else bypass -= h
      byX = p.x; byZ = p.z }
    // ---- beside the mouth of a narrow way: led in
    if (grounded && !swim && mag > 0.3 && busy <= 0 && lungeT <= 0 && sp.id === 'world') { const m = Math.hypot(mx, mz) || 1, w = drift(p.x, p.z, mx / m, mz / m, Math.min(top, Math.hypot(vx, vz))); if (w) { const l = Math.hypot(w.x, w.z) || 1, nx = w.x / l, nz = w.z / l, now = vx * nx + vz * nz; if (now < l) { const k = Math.min(1, h * 45); vx += nx * (l - now) * k; vz += nz * (l - now) * k } } }
    // ---- move, collide, stand
    const ox = p.x, oz = p.z; p.x += vx * h; p.z += vz * h; p.y += vy * h
    refresh(); const yy = vy <= 0 ? Math.max(p.y, p.y - vy * h) : p.y, up1 = grounded ? 0.25 : 0.03; push(p, R, near, sp, yy, up1, Math.max(3 * h, Math.hypot(vx, vz) * h * 1.25), W.set(ox, 0, oz), glide); sp.clamp(p)
    if (!grounded && mag > 0.3 && airT > 0.04 && lungeT <= 0 && wind < 0 && catches(mx, mz, vy)) { velocity.set(vx, 0, vz); return }
    let g = footing(sp, near, p.x, p.z, yy, up1); const rise = g - p.y
    // a knee-high edge is a step, not a wall
    shove = grounded && !swim && mag > 0.4 && Math.hypot(p.x - ox, p.z - oz) < Math.hypot(vx, vz) * h * 0.35 + 0.002 || rise > 0.35 && grounded && mag > 0.4 ? shove + h : 0
    if (shove > 0.07 && lungeT <= 0 && busy <= 0 && findLedge(sp, near, p, mx, mz, 0.58)) { shove = 0; const v = ledge.y - p.y; small = true; climbFor = 0.1 + v * 0.2; climbT = 0; c0.copy(p); c1.set(ledge.x, ledge.y, ledge.z); velocity.set(vx, 0, vz); return }
    if (!Number.isFinite(g)) { p.x = ox; p.z = oz; g = floor(p.x, p.z, p.y); if (!Number.isFinite(g)) g = p.y }
    else if (rise > 0.35 && sp.id === 'world' && !swim) { p.x = ox; p.z = oz; g = floor(p.x, p.z, p.y) } // a wall of earth
    // what actually happened to our speed, so sliding along a fence is smooth and pushing at a wall is a walk on the spot
    const ax = (p.x - ox) / h, az = (p.z - oz) / h; if (Math.hypot(ax, az) < Math.hypot(vx, vz) * 0.98) { vx += (ax - vx) * Math.min(1, h * 26); vz += (az - vz) * Math.min(1, h * 26) }
    fallV = vy
    if (swim) { if (p.y < g) p.y = g }
    else if (grounded) { if (g > p.y - 0.42) { p.y += (g - p.y) * (Math.abs(g - p.y) > 0.07 ? 1 - Math.exp(-h * 26) : 1); if (p.y < g - 0.3) p.y = g - 0.3; vy = 0 } else { grounded = false; airT = 0; cut = true; vy = 0; from = p.y } }
    else if (p.y <= g && vy <= 0) {
      p.y = g; grounded = true; glide = false; tap = false; const v = -fallV; vy = 0; rig.land(v); const s = surface(p.x, p.z, p.y); if (sp.id === 'world' && s[0] !== 'step-wood') { if (v > 9) press('body', p.x, p.z, yaw, 0.62 * api.look.size, 0.9); else for (const q of [1, -1]) paw(p.x + Math.cos(yaw) * 0.11 * q, p.z - Math.sin(yaw) * 0.11 * q, yaw, api.look.size, 1) }
      if (v > 3) { cam.kick(Math.min(2.2, v * 0.13)); if (s[0] === 'step-grass') fx.grass(p, Math.min(9, v | 0), 0, 0); fx.dust(p, Math.min(12, v * 0.9 | 0), cl(v * 0.13, 0.5, 1.7), s[1]) } ctx.audio.play('land', { at: p, volume: cl(v * 0.07, 0.12, 0.9) })
    }
    velocity.set(vx, vy, vz)
    // ---- facing
    const sp1 = Math.hypot(vx, vz); let want: number | null = null
    if (face !== null) want = face; else if (sp1 > 0.35 && (mag > 0.05 || sp1 > 1.5)) want = Math.atan2(vx, vz); if (mag > 0.1 && sp1 < 1.2 && face === null) want = Math.atan2(mx, mz)
    if (want !== null) yaw = wrap(yaw + wrap(want - yaw) * (1 - Math.exp(-h * (face !== null ? 18 : Math.abs(wrap(want - yaw)) > 1.3 && sp1 > 0.8 ? 15 : glide ? 5 : swim ? 7 : 15))))
  }

  // something long under the right arm: it goes with the body, not after it
  const bodily = rig.update.bind(rig), LOAD = [null, new THREE.Vector3(-0.38, 0.27, 0.09)] as typeof rig.arms, ALONG = [null, new THREE.Vector3(0, 0, 1)] as typeof rig.bars, crook = new THREE.Matrix4(), rest = new THREE.Matrix4(); let laden = false
  rig.update = (dt, s) => { const f = api.underArm, on = !!f && !carried && !s.gliding && !s.swimming; if (on !== laden) { laden = on; rig.arms = on ? LOAD : null; rig.bars = on ? ALONG : null } bodily(dt, s); if (f) { const k = api.look.size, R = rig.root; R.updateMatrix(); crook.compose(R.position, R.quaternion, ONE); f(crook.multiply(rest.makeTranslation(-0.27 * k, 0.24 * k, 0.05 * k))) } }
  const api: Player = {
    position, velocity, object: rig.root, rig, fx, near, light: 0, look: { ...DEFAULT_LOOK },
    get yaw() { return yaw }, set yaw(v) { yaw = v; rig.root.rotation.y = v },
    get state() { return state }, get carried() { return carried }, /** Where a saved game puts them back: on their feet, where they got on if something carries them. */ get place() { return carried ? boarded : { x: position.x, y: position.y, z: position.z, yaw } },
    spring(up) { if (carried || api.state === 'swim') return; if (sat) return; grounded = false; coyote = 0; buffer = 9; wind = -1; cut = true; airT = 0; glide = false; from = p.y; velocity.y = up },
    carry(c, leave) {
      if (c === carried) return; const was = carried; carried = c; if (c && !was) boarded = { x: position.x, y: position.y, z: position.z, yaw }; sat = false; seatY = 0; busy = 0; still = 0; face = null; lungeT = 0; glide = tap = swim = false; climbT = -1; wind = -1; seatT = -1; turnFor = 0; gust = 0; buffer = 9; rig.sleep(false); rig.sit(!!c?.sit); rig.hold = null; rig.root.rotation.x = 0; velocity.set(0, 0, 0)
      if (!c) { p.copy(position); prev.copy(p); out.copy(p); acc = 0; grounded = !leave; airT = 0; cut = true; from = p.y; nx = 1e9; refresh(); if (leave) velocity.copy(leave) } was?.off?.()
    }, get gusts() { return MOVE.endless ? 3 : gusts },
    teleport(x, z, y = 0, h) {
      if (carried) this.carry(null)
      // never set down where there is no floor: the nearest that has one
      if (!Number.isFinite(ctx.space.groundAt(x, z))) { let ok = false; for (let r = 0.25; r < 6 && !ok; r += 0.25) for (let k = 0; k < 12 && !ok; k++) { const X = x + Math.sin(k * 0.5236) * r, Z = z + Math.cos(k * 0.5236) * r; if (Number.isFinite(ctx.space.groundAt(X, Z))) { x = X; z = Z; ok = true } } if (!ok) { x = p.x; z = p.z } }
      p.set(x, Number.isFinite(ctx.space.groundAt(x, z, h)) ? ctx.space.groundAt(x, z, h) : 0, z); prev.copy(p); out.copy(p); position.copy(p); velocity.set(0, 0, 0); yaw = y; rig.root.rotation.y = y; acc = 0; grounded = true; glide = false; sat = false; seatY = 0; rig.sit(false); rig.sleep(false); busy = 0; face = null; still = 0; swim = false; climbT = -1; seatT = -1; turnFor = 0; loft = 0; lofted?.(); lofted = null; from = p.y; gust = 0; wind = -1; buffer = 9
      if (rig.root.parent !== ctx.space.scene) ctx.space.scene.add(rig.root); fx.space(); refresh(); ctx.space.clamp(p); position.copy(p); prev.copy(p); out.copy(p); ctx.cam.yaw = y + Math.PI; cam.snap()
    },
    act(kind, at) {
      if (kind === 'lift' || kind === 'land') { // the umbrella does the work, see tick
        if (carried) return Promise.resolve(); lofted?.(); sat = false; seatY = 0; seatT = -1; rig.sit(false); rig.sleep(false); busy = 0; face = null; turnFor = lungeT = 0; still = 0; climbT = -1; glide = tap = swim = false; velocity.set(0, 0, 0)
        loft = kind === 'lift' ? 1 : -1; loftT = 0; loftY = kind === 'lift' ? p.y : ctx.space.groundAt(p.x, p.z, p.y + 0.5); return new Promise<void>(r => { lofted = r })
      }
      if (sat && !seatY && seatT < 0) { sat = false; rig.sit(false); rig.sleep(false) } const a = ACTS[kind]; busy = a.dur; hit = a.hit; still = 0; if (turnFor <= 0) face = null; rig.actAt = null; lungeT = 0; if (a.tool) social.tool = a.dur + 1.1
      if (at) {
        const dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz); if (d > 0.12) face = Math.atan2(dx, dz)
        const go = cl(d - 0.42, 0, 0.7) /* never backwards: from too near, it only turns */; if (grounded && go > 0.06) { lungeT = a.hit * 0.75; lunge.set(dx / d * go / lungeT, 0, dz / d * go / lungeT) } rig.actAt = at.clone()
      }
      const done = rig.act(kind); return done
    },
    turnTo(at) { if (sat || seatT >= 0 || carried) return; const dx = at.x - p.x, dz = at.z - p.z; if (Math.hypot(dx, dz) < 0.15) return; face = Math.atan2(dx, dz); turnFor = 0.7 },
    sit(at, y, back = false) {
      seatBack = back;      seatAt.copy(at); seatAt.y += 0.04 * api.look.size /* a seated body reaches seven centimetres below its own origin; three may sink in */; seatYaw = y; sat = true; grounded = true; glide = swim = false; velocity.set(0, 0, 0); climbT = -1; busy = 0; face = null; turnFor = lungeT = 0; seatWay = []; still = 0; const dx = p.x - at.x, dz = p.z - at.z, d = Math.hypot(dx, dz)
      if (d > 3 || d < 0.12 && seatY) { p.copy(seatAt); prev.copy(p); position.copy(p); out.copy(p); yaw = y; seatY = 1; seatT = -1; rig.sit(true, seatBack); return }
      const s = Math.sin(y), c = Math.cos(y), front = dx * s + dz * c, side = dx * c - dz * s < 0 ? -1 : 1, go = (f: number, l: number) => new THREE.Vector3(at.x + s * f + c * l * side, 0, at.z + c * f - s * l * side)
      if (front < 0.2) { if (front < -0.25) seatWay.push(go(-0.1, 0.75)); seatWay.push(go(0.55, 0.6)) } seatWay.push(go(0.5, 0)); seatY = 0; seatT = 0; rig.sit(false)
    },
    setLook(l) { this.look = { ...l }; rig.setLook(l) },
    tick(dt) {
      const I = ctx.input as Input; I.poll(dt); if (!I.locked && !ctx.ui.openPanel && I.pressed('jump')) buffer = 0; if (!I.locked && !ctx.ui.openPanel && glide && I.pressed('run')) wantGust = true
      if (position.distanceToSquared(out) > 1e-8) { p.copy(position); prev.copy(position) } // somebody moved us directly
      if (carried) {
        const c = carried; yaw = wrap(c.at(dt, p)); if (carried !== c) return // it let go just now
        prev.copy(p); position.copy(p); out.copy(p); velocity.set(0, 0, 0); acc = 0; nx = 1e9; if (c.air) near.length = 0; else refresh()
        rig.root.rotation.order = 'YXZ'; rig.root.rotation.y = yaw; rig.root.rotation.x = -(c.tilt ?? 0); state = c.sit ? 'sit' : (c.speed ?? 0) > 0.4 ? 'walk' : 'idle'; rig.sit(!!c.sit); rig.hold = c; rig.vy = 0; windButton(false); look0 = ctx.cam.yaw
        rig.update(dt, { speed: c.speed ?? 0, grounded: true, swimming: false, gliding: false }); return
      }
      if (loft) {
        loftT += dt; const t = loftT, up = loft > 0, y = up ? Math.max(0, t - 0.34) ** 2 * 7.5 : Math.max(0, 1.5 - t * 1.75 + Math.max(0, t - 0.55) ** 2 * 1.1), off = y > 0.02
        p.y = loftY + y + (up && t > 0.2 ? cl((t - 0.2) / 0.14, 0, 1) * 0.02 : 0); prev.copy(p); position.copy(p); out.copy(p); acc = 0; grounded = !off; state = off ? 'glide' : 'action'; rig.root.rotation.y = yaw; rig.crouch(up && t < 0.2); rig.vy = up ? 2 : -1.6; refresh()
        if (lofted && (up ? off : !off)) { lofted(); lofted = null; if (!up) { rig.land(1.6); ctx.audio.play('land', { at: p, volume: 0.2 }) } }
        rig.update(dt, { speed: 0, grounded: !off, swimming: false, gliding: up ? t > 0.06 : off }); if (up ? t > 0.95 : !off) { loft = 0; from = p.y; airT = 1; if (up) { glide = true; velocity.set(0, 0, 0) } } return
      }
      if (devMove.fly) { // developer mode: level, through anything; Space goes up, F comes down
        const m = I.locked || ctx.ui.openPanel ? { x: 0, y: 0 } : I.move, c = Math.cos(ctx.cam.yaw), s = Math.sin(ctx.cam.yaw), v = dt * (I.down('run') ? 60 : 20) * Math.max(1, devMove.speed / 2), x = m.x * c - m.y * s, z = -m.x * s - m.y * c, up = I.locked ? 0 : +I.down('jump') - +I.down('secondary')
        p.x += x * v; p.z += z * v; p.y = Math.max(p.y + up * v, Math.max(ctx.space.groundAt(p.x, p.z, p.y + 0.4), -50) + 0.02); prev.copy(p); position.copy(p); out.copy(p); velocity.set(0, 0, 0); if (Math.hypot(x, z) > 0.1) yaw = Math.atan2(x, z); rig.root.rotation.y = yaw; state = 'glide'; acc = 0; grounded = false; refresh()
        rig.update(dt, { speed: 0, grounded: false, swimming: false, gliding: true }); return
      }
      acc += dt; while (acc >= H - 1e-9) { prev.copy(p); fixed(H); acc -= H }
      if (busy <= 0) { if (turnFor <= 0) face = null; lungeT = 0 }
      position.lerpVectors(prev, p, cl(acc / H, 0, 1)); if (acc < 1e-6) position.copy(p); out.copy(position); rig.root.rotation.y = yaw
      const speed = Math.hypot(velocity.x, velocity.z)
      state = sat ? 'sit' : busy > 0 ? 'action' : swim ? 'swim' : glide ? 'glide' : !grounded || climbT >= 0 ? 'jump' : speed > 5.6 ? 'run' : speed > 0.4 ? 'walk' : 'idle'
      // left alone, it sits; left longer, it nods off
      if (state === 'idle' && !I.locked && !ctx.ui.openPanel && look0 === ctx.cam.yaw) still += dt; else if (state !== 'sit') still = 0; look0 = ctx.cam.yaw
      if (!sat && still > 24) { sat = true; seatY = 0; rig.sit(true); if (ctx.space.id === 'world') press('body', p.x, p.z, yaw, 0.5 * api.look.size, 0.7) } if (sat && !seatY) still += dt; if (sat) { if (!seatY && still > 75) rig.sleep(true) }
      if (!glide) wantGust = false; windButton(glide && (gusts > 0 || MOVE.endless)); rig.gusts = MOVE.endless ? 3 : gusts; rig.crouch(wind >= 0); rig.vy = velocity.y
      if (swim) { wade -= dt * (0.4 + speed); if (wade < 0) { wade = 1.1; ripples(p.x, p.z, 0.3 + speed * 0.1); if (speed > 1) ctx.audio.play('splash', { at: p, volume: 0.12, pitch: 0.8 }) } }
      if (grounded && speed > 3 && ctx.space.id === 'world') { rustle -= speed * dt; if (rustle < 0) { rustle = 3 + Math.random() * 4; if (surface(p.x, p.z, p.y)[0] === 'step-grass') ctx.audio.play('rustle', { at: p, volume: 0.18 + speed * 0.02 }) } }
      rig.update(dt, { speed: busy > 0 ? 0 : speed, grounded: grounded || sat || climbT >= 0 && small && c0.y - p.y > -0.02, swimming: swim, gliding: glide })
    },
  }
  let look0 = 0
  return api
}
export const playerSystem: System = {
  name: 'player',
  setup(ctx) { ctx.events.on('space', () => { doorstep.at = null }); ctx.save.slice('player', { save: () => ({ look: ctx.player.look, ...(ctx.player as Player).place, in: ctx.space.id, ...(ctx.space.id !== 'world' && doorstep.at ? { out: doorstep.at } : {}) }), load: d => { if (d.in !== 'world' && d.out && Number.isFinite(d.out.x + d.out.z)) ctx.player.teleport(d.out.x, d.out.z, d.out.yaw); if (d.in === 'world' && Number.isFinite(d.x + d.z)) { ctx.player.teleport(d.x, d.z, d.yaw, Number.isFinite(d.y) ? d.y + 0.5 : undefined); if (Number.isFinite(d.y)) { const y = ctx.space.groundAt(d.x, d.z, d.y + 0.5) /* under a deck or a bridge, not on it */; if (Number.isFinite(y)) ctx.player.position.y = y } } if (d.look) { chosen.look = true; ctx.player.setLook(d.look) } /* last: a look that fails must not cost the place */ } }) },
  update(ctx, dt) { const p = ctx.player as Player; p.tick(dt); (ctx.cam as Cam).update(dt, p.near) },
}
/** Whether this save already has a look of its own. */
export const chosen = { look: false }
