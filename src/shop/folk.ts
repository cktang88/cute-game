import * as THREE from 'three'
import type { Collider, CritterRig, Ctx, Interactable } from '../core/types.ts'
import { heightAt, rng, type V2 } from '../world/layout.ts'
import { resolve } from '../core/space.ts'
import { interaction } from '../core/interact.ts'
import { PEOPLE } from './people/index.ts'
import type { Stop, Villager } from './people/types.ts'
import { HOMES, PLACES, route, type Spot } from './places.ts'
import { person } from './state.ts'

type Rig = CritterRig & { sit?(on: boolean): void; sleep?(on: boolean): void }
/** One villager in the world: where they are, where they are going, and what they are doing about it. */
export interface Body {
  v: Villager; rig: Rig | null; pos: THREE.Vector3; yaw: number; path: V2[]; dest: Spot; stop: Stop | null; there: boolean; inside: boolean
  /** Set by the stall or a conversation: the routine waits. */ busy: null | 'talk' | 'shop' | /** a guest at the tearoom, see src/cafe/tearoom.ts */ 'cafe'; seated: number; /** a step out of their place, for you */ nudged?: boolean; stuck: number; /** already found another way round once */ again?: boolean; near: Collider[]; /** times their usual speed, while they are walked with */ pace?: number; /** a moment on the spot after a talk, still looking at you */ wait?: number; /** how long they have stood because you were about to speak */ heed?: number; nearT: number; speed: number; act: number; stroll: number; look: THREE.Vector3 | null; it: Interactable
}
export const bodies: Body[] = []
/** On an errand of ours, and still glad to be spoken to. Anybody else who is busy at the stall is not. */
export const willing = new Set<Body>()
/** Needed for the story any minute now, by id: whoever borrows a neighbour for something of their own (a ride, a table, a swing) takes another. */
export const needed = new Set<string>()
/** While you look after the stall, customers are taken to have stepped back. */
export const aside = { on: false, x: 92, z: 98 }
export const body = (id: string) => bodies.find(b => b.v.id === id)!
export const spot = (v: Villager, at: string): Spot => at === 'home' ? HOMES[v.id] ?? v.home : PLACES[at]
/** Afternoons at the chess table, on odd days, once somebody has beaten her. */
const CHESS: Stop = { h: 13.8, at: 'chess', do: 'sit' }; export const club = { on: false }
/** The Long Evening: everybody has a place on the green. */
export const guests = { on: false }; /** Days that change once something is mended. */ export const days: Record<string, () => Stop[] | null> = {}; const EVE: Record<string, Stop> = {}
export const stopAt = (v: Villager, h: number) => { if (guests.on) return EVE[v.id] ??= { h: 18, at: 'eve-' + v.id, do: v.id === 'isolde' ? 'sit' : 'look' }; if (club.on && v.id === 'sable' && h >= 13.8 && h < 16) return CHESS; const D = days[v.id]?.() ?? v.day; let s = D[D.length - 1]; for (const d of D) if (d.h <= h) s = d; return s }
/** The same place, or the next free bit of it when somebody is already there. */
function freeSpot(b: Body, p: Spot): Spot {
  for (const k of [0, 1, -1, 2, -2]) {
    const a = p.yaw + (p.at ? k * 0.7 : 0), q = !k ? p : p.at ? { ...p, x: p.at[0] + Math.sin(a) * p.at[2], z: p.at[1] + Math.cos(a) * p.at[2], yaw: a } : { ...p, x: p.x + Math.cos(p.yaw) * k * 0.95, z: p.z - Math.sin(p.yaw) * k * 0.95 }
    if (!bodies.some(o => o !== b && !o.inside && Math.hypot(o.dest.x - q.x, o.dest.z - q.z) < 0.7)) return q
  }
  return p
}
const R = rng(5150), tmp = new THREE.Vector3(); let lastHour = -1, built = 0

export function setupFolk(ctx: Ctx, talk: (b: Body) => void, prompt: (b: Body) => string | null) {
  solid = ctx.spaces.world.colliders
  for (const v of PEOPLE) {
    const s = stopAt(v, ctx.clock.hour), p = spot(v, s.at), b: Body = { v, rig: null, pos: new THREE.Vector3(p.x, heightAt(p.x, p.z), p.z), yaw: p.yaw, path: [], dest: p, stop: s, there: true, inside: s.do === 'home', busy: null, seated: 0, stuck: 0, near: [], nearT: 0, speed: 0, act: 3 + R() * 5, stroll: 0, look: null, it: null! }
    b.it = { space: 'world', position: b.pos, /** who is looked straight at answers from a step further: nobody means the flowers then */ get radius() { const p = ctx.player, x = b.pos.x - p.position.x, z = b.pos.z - p.position.z; return (x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) / (Math.hypot(x, z) || 1) > 0.88 ? 3.3 : 2.3 }, priority: 1, prompt: () => b.inside || b.busy === 'talk' || b.busy === 'cafe' || !b.rig ? null : prompt(b), interact: () => talk(b) }
    ctx.interactables.add(b.it); bodies.push(b)
  }
}
/** Put everyone where the hour says they should be. */
export function snap(ctx: Ctx) { lastHour = ctx.clock.hour; for (const b of bodies) if (!b.busy) { b.stop = stopAt(b.v, ctx.clock.hour); arrive(ctx, b, spot(b.v, b.stop.at)) } }
/** What they stand on. Nobody here walks under water, so over deep water it is the bridge, however low they were when you were too far off to see it. */
export const footing = (ctx: Ctx, b: Body) => { const W = ctx.spaces.world, y = W.groundAt(b.pos.x, b.pos.z, b.pos.y + 0.5); return y < W.waterAt(b.pos.x, b.pos.z) - 0.3 ? W.groundAt(b.pos.x, b.pos.z) : y }
export function arrive(ctx: Ctx, b: Body, p: Spot) { if (b.stop?.do !== 'home') p = freeSpot(b, p); b.dest = p; b.path = []; b.pos.set(p.x, ctx.spaces.world.groundAt(p.x, p.z), p.z); b.yaw = p.yaw; b.there = true; b.inside = b.stop?.do === 'home' }
let solid: Iterable<Collider> = []
export function send(b: Body, p: Spot) { if (b.seated) b.rig?.sit?.(false); p = freeSpot(b, p); b.inside = false; b.there = false; b.seated = 0; b.dest = p; b.path = route(b.pos.x, b.pos.z, p.x, p.z, solid); b.stuck = 0; b.again = false }
/** Let go of in the middle of a talk: they stay until it is over, and leave then. */
export const freed = new Set<Body>()
/** Back to the day's routine. */
export function release(ctx: Ctx, b: Body) { willing.delete(b); if (b.busy === 'talk') { freed.add(b); return } b.busy = null; b.look = null; b.stop = stopAt(b.v, ctx.clock.hour); send(b, spot(b.v, b.stop.at)) }

export function updateFolk(ctx: Ctx, dt: number) {
  const h = ctx.clock.hour, jump = lastHour >= 0 && Math.abs(h - lastHour) > 0.4 && Math.abs(h - lastHour) < 23.6; if (lastHour < 0 || jump) snap(ctx); lastHour = h
  const pl = ctx.player.position, cam = ctx.cam.camera.position, W = ctx.spaces.world, out = ctx.space.id === 'world'; built -= dt
  for (const b of bodies) {
    const d = Math.min(Math.hypot(b.pos.x - pl.x, b.pos.z - pl.z), Math.hypot(b.pos.x - cam.x, b.pos.z - cam.z))
    if (!b.rig && out && d < 85 && built <= 0) { b.rig = ctx.makeCritter({ ...b.v.look, necklace: person(b.v.id).wearing ?? b.v.look.necklace }) as Rig; b.rig.root.name = 'shop:villager'; W.scene.add(b.rig.root); built = 0.12 }
    if (b.wait) { b.wait = b.busy ? 0 : Math.max(0, b.wait - dt); if (b.wait && !b.seated && out && d < 7) face(b, pl.x, pl.z, dt) }
    b.heed = interaction.current === b.it ? (b.heed ?? 0) + dt : 0
    if (!b.busy && !b.wait) {
      const s = stopAt(b.v, h); if (s !== b.stop) { b.stop = s; send(b, spot(b.v, s.at)) }
      else if (b.there && s.do === 'stroll' && (b.stroll -= dt) < 0) { b.stroll = 9 + R() * 12; const c = spot(b.v, s.at), a = R() * 6.28, r = 1.5 + R() * 4; const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r * 0.5; send(b, { x, z, yaw: R() * 6.28 }) }
    }
    walk(ctx, b, dt, d, pl)
    const r = b.rig; if (!r) continue
    const vis = out && !b.inside && d < 95 && !(aside.on && Math.hypot(b.pos.x - aside.x, b.pos.z - aside.z) < 3.6); r.root.visible = vis; r.root.userData.noReflect = Math.hypot(b.pos.x - 44, b.pos.z + 22) > 34; if (!vis) continue // only the pier is near enough to see oneself
    const seat = b.there && b.dest.seat && (b.busy === 'cafe' || !b.busy && b.stop?.do === 'sit') ? 1 : b.there && !b.busy && b.stop?.do === 'sit' ? 0.02 : 0
    if (!!seat !== !!b.seated) r.sit?.(!!seat); b.seated = seat
    const hy = seat && b.dest.seat ? b.dest.seat : 0; r.root.position.set(b.pos.x, b.pos.y + hy, b.pos.z); r.root.rotation.y = b.yaw
    // look at the player when they are close, at the goods when shopping, otherwise at the day
    if (b.busy !== 'talk' && !b.look) r.lookAt(d < 5.5 ? tmp.set(pl.x, pl.y + 0.8, pl.z) : null); else if (b.look) r.lookAt(b.look)
    if (b.there && !b.busy && d < 40 && (b.act -= dt) < 0) { b.act = 7 + R() * 10; if (b.stop?.do === 'work') void r.act(b.v.id === 'bettony' && b.stop.at === 'brambles' ? 'pick' : b.v.id === 'isolde' ? 'pluck' : 'craft') }
    r.update(dt, { speed: b.speed, grounded: true })
  }
}
function turnTo(b: Body, yaw: number, dt: number) { let e = yaw - b.yaw; e -= Math.round(e / 6.2832) * 6.2832; b.yaw += e * Math.min(1, dt * 7) }
function walk(ctx: Ctx, b: Body, dt: number, d: number, pl: THREE.Vector3) {
  let want = 0
  if (b.wait) { /* not yet */ } else if (b.path.length && !b.busy && b.heed! > 0 && b.heed! < 4) face(b, pl.x, pl.z, dt) // you are close enough to speak: they stop for you, though not for ever
  else if (b.path.length && b.busy !== 'talk') {
    const [tx, tz] = b.path[0], dx = tx - b.pos.x, dz = tz - b.pos.z, l = Math.hypot(dx, dz), last = b.path.length === 1
    const full = last && !b.dest.seat && l < 1.4 && d < 2 && Math.hypot(pl.x - tx, pl.z - tz) < 0.8 && Math.hypot(pl.x - b.pos.x, pl.z - b.pos.z) < 0.95 /* you stand where they meant to: beside you will do */
    if (full) b.nudged = true; if (full || !last && b.stuck > 0.4 && l < 1.5 || l < (last ? 0.12 : d < 70 ? 0.3 : 0.9)) { b.path.shift(); if (!b.path.length) { b.there = true; b.stuck = 0; if (!b.busy && b.stop?.do === 'home') b.inside = true } }
    else {
      const block = Math.hypot(pl.x + 0 - b.pos.x, pl.z - b.pos.z) < 0.95 && (pl.x - b.pos.x) * dx + (pl.z - b.pos.z) * dz > 0
      want = b.v.speed * (b.pace ?? 1) * (last ? Math.min(1, 0.35 + l * 0.8) : 1); const ox = b.pos.x, oz = b.pos.z, st = Math.min(l, want * dt), on = block && Math.hypot(pl.x - ox, pl.z - oz) < 0.72 ? 0 : st; b.pos.x += dx / l * on; b.pos.z += dz / l * on
      if (block) { b.pos.x += dz / l * dt * 1.3; b.pos.z -= dx / l * dt * 1.3 }
      if (d < 70) {
        if ((b.nearT -= dt) < 0) { b.nearT = 1.4; b.near.length = 0; for (const c of ctx.spaces.world.colliders) if (Math.abs(c.x - b.pos.x) < 9 && Math.abs(c.z - b.pos.z) < 9) b.near.push(c) }
        for (const o of bodies) if (o !== b && !o.inside) { const ex = b.pos.x - o.pos.x, ez = b.pos.z - o.pos.z, e = Math.hypot(ex, ez); if (e < 0.75 && e > 1e-3) { b.pos.x += (ex / e * 0.6 - ez / e) * dt * 0.8; b.pos.z += (ez / e * 0.6 + ex / e) * dt * 0.8 } }
        const seat = b.dest.seat && Math.hypot(b.dest.x - b.pos.x, b.dest.z - b.pos.z) < 1.5; if (!seat) resolve(b.pos, 0.3, b.near)
        const mv = ((b.pos.x - ox) * dx + (b.pos.z - oz) * dz) / l; if (mv < st * 0.35) { b.stuck += dt; const k = Math.sin(b.stuck * 0.9) > 0 ? 1 : -1; b.pos.x += dz / l * st * k; b.pos.z -= dx / l * st * k; if (!seat) resolve(b.pos, 0.3, b.near) } else b.stuck = Math.max(0, b.stuck - dt * 0.5)
        if (b.stuck > 1.6 && !b.again && l > 1.5) { b.again = true; b.path = route(b.pos.x, b.pos.z, b.dest.x, b.dest.z, solid) }
        if (b.stuck > 6) { if (last && l < 2.5) { b.path.length = 0; b.there = true } else { b.pos.x = tx; b.pos.z = tz } b.stuck = 0 }
      }
      turnTo(b, Math.atan2(dx, dz), dt); b.pos.y = d < 95 ? footing(ctx, b) : heightAt(b.pos.x, b.pos.z)
    }
  } else { if (d < 95 && b.pos.y < ctx.spaces.world.waterAt(b.pos.x, b.pos.z) - 0.3) b.pos.y = footing(ctx, b); if (b.there && (!b.busy || b.busy === 'cafe')) turnTo(b, b.dest.yaw, dt); want = giveWay(ctx, b, dt, pl) }
  b.speed += (want - b.speed) * Math.min(1, dt * 8)
}
/** Standing about, they make room for you by a step, and take it back when you have gone. */
function giveWay(ctx: Ctx, b: Body, dt: number, pl: THREE.Vector3) {
  if (!b.there || b.seated || b.busy && b.busy !== 'shop' || ctx.space.id !== 'world' || ctx.input.locked || ctx.player.carried || ctx.player.state === 'sit' || Math.abs(pl.y - b.pos.y) > 1.2) return 0
  const ex = b.pos.x - pl.x, ez = b.pos.z - pl.z, e = Math.hypot(ex, ez), hx = b.dest.x - b.pos.x, hz = b.dest.z - b.pos.z, h = Math.hypot(hx, hz), step = 1.5 * dt
  if (e < 0.7 && h < 1.7) { const k = e > 0.05 ? 1 / e : 0, x = k ? ex * k : Math.cos(b.yaw), z = k ? ez * k : -Math.sin(b.yaw); b.pos.x += x * step; b.pos.z += z * step; resolve(b.pos, 0.3, b.near); b.pos.y = footing(ctx, b); b.nudged = true; return 1.5 }
  if (!b.nudged || Math.hypot(b.dest.x - pl.x, b.dest.z - pl.z) < 1) return 0
  if (h < 0.06 || h > 2.4) { b.nudged = false; return 0 } const m = Math.min(h, step); b.pos.x += hx / h * m; b.pos.z += hz / h * m; b.pos.y = footing(ctx, b); return 1.2
}
export const face = (b: Body, x: number, z: number, dt: number) => turnTo(b, Math.atan2(x - b.pos.x, z - b.pos.z), dt)
