/** The view indoors stays indoors: where the lens may be, and the best place for it. Rooms are boxes joined by doorways; nothing here ever leaves them. */
import type * as THREE from 'three'
import { OPENINGS, ROOMS, inRoom, owned, passages, within, type Room } from '../house/plan.ts'
import { ceilAt } from '../house/shell.ts'
/** From the lens to any wall: 0.2 m, and the near plane's own half width. */
const M = 0.385, HEAD = 0.34
const roof = (r: Room, x: number, z: number) => r.ceil === 'open' ? 3.2 : ceilAt(r, z, x) - (r.ceil === 'beams' || r.ceil === 'coffer' ? HEAD + 0.27 : r.ceil === 'slope' || r.ceil === 'vault' || r.ceil === 'gable' ? HEAD + 0.14 : HEAD)
let doors: { x: number; z: number; hx: number; hz: number; top: number; /** wider by so much for a look than for the lens */ sx: number; sz: number }[] = [], had = ''
function find() {
  const key = [...owned].join(); if (key === had) return; had = key
  doors = passages().map(p => { const o = OPENINGS.find(q => q.id === p.id)!, ns = o.side === 'n' || o.side === 's', w = (ns ? p.hx : p.hz) - 0.42; return { x: p.x, z: p.z, hx: ns ? w : p.hx + M + 0.05, hz: ns ? p.hz + M + 0.05 : w, sx: ns ? 0.42 - GAP : 0, sz: ns ? 0 : 0.42 - GAP, top: (o.kind === 'garden' ? 2.35 : o.head) /* a garden door is lower than the window it stands in */ - (o.arched ? 0.62 : 0.3) } }).filter(d => d.hx > 0 && d.hz > 0)
}
/** So near the hero the lens may always be, wall or no wall: the wall it stands in or behind opens (`through`, asked by house/index.ts). So a wall close behind never lifts the view over the head. Not in round rooms. */
const BACK = 1.6, about = { on: false, x: 0, z: 0, r: null as Room | null }
const beside = (x: number, z: number) => about.on && Math.abs(x - about.x) < BACK && Math.abs(z - about.z) < BACK
export function around(p: { x: number; z: number }) { about.on = false; about.x = p.x; about.z = p.z; for (const r of ROOMS) if (owned.has(r.id) && !r.round && inRoom(r, p.x, p.z, -0.1)) { about.r = r; about.on = true; return } if (about.r && !about.r.round && owned.has(about.r.id) && inRoom(about.r, p.x, p.z, -0.7)) about.on = true /* on a threshold: still the room one comes from */ }
/** Is there a wall between the hero and the lens, or the lens in one? Then it has to open (archway in src/house/index.ts). */
export function through(x: number, y: number, z: number) {
  if (!about.on) return false; const near = beside(x, z), dx = x - about.x, dz = z - about.z
  return lawful(() => { for (let i = 1; i <= 24; i++) if (!open(about.x + dx * i / 24, Math.min(y, 1.4), about.z + dz * i / 24)) return true; return !indoorsAt(x, Math.min(y, 1.4), z) && (near || !ROOMS.some(r => owned.has(r.id) && inRoom(r, x, z, 0.365))) })
}
/** Under a roof that slopes, down with it, and in good time when the hand (turn, rad/s, about o) is taking the lens to where it is lower. */
export function underRoof(p: THREE.Vector3, o: THREE.Vector3, turn: number) {
  for (const r of ROOMS) if (owned.has(r.id) && (r.ceil === 'slope' || r.ceil === 'gable') && inRoom(r, o.x, o.z)) { const x = p.x - o.x, z = p.z - o.z
    for (let t = 0; t < 0.65; t += 0.08) { const a = turn * t, c = Math.cos(a), s = Math.sin(a); p.y = Math.min(p.y, Math.max(0.3, roof(r, ...within(r, o.x + x * c + z * s, o.z + z * c - x * s, M)) - 0.01 + 2.5 * t)); if (!turn) break } return }
}
/** May the lens be here? */
export function indoorsAt(x: number, y: number, z: number) {
  if (y < 0.24) return false
  for (const r of ROOMS) if (owned.has(r.id) && inRoom(r, x, z, M)) return y < roof(r, x, z)
  if (beside(x, z)) return y < roof(about.r!, ...within(about.r!, x, z, M))
  for (const d of doors) if (Math.abs(x - d.x) < d.hx && Math.abs(z - d.z) < d.hz) return y < d.top
  return false
}
/** Moves a point to the nearest place where the lens may be, for views that somebody else has set. */
export function hold(p: THREE.Vector3) {
  find(); if (indoorsAt(p.x, p.y, p.z)) return p
  let best = 1e9, bx = p.x, by = p.y, bz = p.z; const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
  const take = (x: number, z: number, top: (x: number, z: number) => number) => { const y = cl(p.y, 0.25, Math.max(0.25, top(x, z) - 0.01)), d = (x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2; if (d < best) { best = d; bx = x; by = y; bz = z } }
  if (about.on) take(cl(p.x, about.x - BACK + 0.005, about.x + BACK - 0.005), cl(p.z, about.z - BACK + 0.005, about.z + BACK - 0.005), (x, z) => roof(about.r!, ...within(about.r!, x, z, M)))
  const e = M + 0.005; for (const r of ROOMS) if (owned.has(r.id)) take(...within(r, p.x, p.z, e), (x, z) => roof(r, x, z)); for (const d of doors) take(cl(p.x, d.x - d.hx + 0.005, d.x + d.hx - 0.005), cl(p.z, d.z - d.hz + 0.005, d.z + d.hz - 0.005), () => d.top)
  return p.set(bx, by, bz)
}
/** How far the lens can go from o along yaw and pitch. The first steps may still be nearer to a wall than a lens may be: the hero can stand there. */
function reach(o: THREE.Vector3, yaw: number, pitch: number, want: number) { return about.on ? Math.max(lawful(() => reach0(o, yaw, pitch, want)), Math.min(want, exit(o, Math.sin(yaw), Math.cos(yaw)) / Math.max(0.05, Math.cos(pitch)))) : reach0(o, yaw, pitch, want) }
/** As if walls were walls for the lens too. */
function lawful<X>(f: () => X) { const was = about.on; about.on = false; const x = f(); about.on = was; return x }
/** How far it is from o to the edge of the square round the hero, on the level. */
const exit = (o: { x: number; z: number }, dx: number, dz: number) => Math.max(0, Math.min(dx ? (about.x + Math.sign(dx) * (BACK - 0.01) - o.x) / dx : 99, dz ? (about.z + Math.sign(dz) * (BACK - 0.01) - o.z) / dz : 99))
function reach0(o: THREE.Vector3, yaw: number, pitch: number, want: number) {
  const c = Math.cos(pitch), dx = Math.sin(yaw) * c, dy = Math.sin(pitch), dz = Math.cos(yaw) * c, ok = (s: number) => indoorsAt(o.x + dx * s, o.y + dy * s, o.z + dz * s)
  let a = 0; for (let s = 0.1; ; s += 0.12) { if (s > want) s = want; if (!ok(s)) { if (a === 0 && s < 0.3) { continue } let b = s; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (ok(m)) a = m; else b = m } return a } a = s; if (s >= want) return want }
}
/** The same, a little shorter already when a door post is about to come into the line, so that turning never makes the view jump. */
export function room(o: THREE.Vector3, yaw: number, pitch: number, want: number) {
  find(); let L = reach(o, yaw, pitch, want); for (let i = 1; i < 15; i++) { const a = i * 0.05, more = a * 6.5; if (more >= L) break; L = Math.min(L, reach(o, yaw + a, pitch, want) + more, reach(o, yaw - a, pitch, want) + more) } return L
}
/** How far one can see from o: only the line has to be clear, a lens needs more room than that. */
const GAP = 0.09, open = (x: number, y: number, z: number) => { if (beside(x, z)) return true; for (const r of ROOMS) if (owned.has(r.id) && inRoom(r, x, z, GAP)) return true; for (const d of doors) { if (Math.abs(x - d.x) < d.hx + d.sx && Math.abs(z - d.z) < d.hz + d.sz) return y < d.top + 0.2 } return false }
function sight(ox: number, oy: number, oz: number, yaw: number, pitch: number, len: number) { return about.on ? Math.max(lawful(() => sight0(ox, oy, oz, yaw, pitch, len)), beside(ox, oz) ? Math.min(len, exit({ x: ox, z: oz }, Math.sin(yaw), Math.cos(yaw)) / Math.max(0.05, Math.cos(pitch))) : 0) : sight0(ox, oy, oz, yaw, pitch, len) }
function sight0(ox: number, oy: number, oz: number, yaw: number, pitch: number, len: number) {
  const c = Math.cos(pitch), dx = Math.sin(yaw) * c, dy = Math.sin(pitch), dz = Math.cos(yaw) * c; let a = 0
  for (let s = 0.12; ; s += 0.12) { if (s > len) s = len; if (!open(ox + dx * s, oy + dy * s, oz + dz * s)) { let b = s; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (open(ox + dx * m, oy + dy * m, oz + dz * m)) a = m; else b = m } return a } a = s; if (s >= len) return len }
}
/** Draws the place the lens makes for (o + v) in to where it can see o, and beforehand when a door post or a wall will come between them soon, by turning (rad/s) or by walking: so early that `cap` (m/s) is fast enough. */
export function tether(o: THREE.Vector3, v: THREE.Vector3, turn: number, walk: { x: number; z: number }, cap: number) {
  if (ringOf(o)) return v // one round room without a post in it: nothing ever comes between, and a rush inwards would only be felt
  const len = v.length(); if (len < 0.4) return v; const yaw = Math.atan2(v.x, v.z), pitch = Math.asin(Math.max(-1, Math.min(1, v.y / len))); let L = sight(o.x, o.y, o.z, yaw, pitch, len)
  if (Math.abs(turn) > 0.05 || Math.abs(walk.x) + Math.abs(walk.z) > 0.3) for (let t = 0.07; t < 0.75; t += 0.07) { const x = o.x + walk.x * t, z = o.z + walk.z * t; if (!open(x, o.y, z)) break; L = Math.min(L, sight(x, o.y, z, yaw + turn * t, pitch, len) + cap * t) }
  return L < len ? v.multiplyScalar(Math.max(L, 0.35) / len) : v
}
/** The point the lens turns about: over the hero, but no nearer to a wall than a lens may be. */
export const pivot = (o: THREE.Vector3) => hold(o)
const lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
/** How far the view may stand back into the next room, 0 to 1. Less while it turns fast, or it would whip round the door posts. */
export const beyond = { k: 1 }
/** A round room has its stair and all its things along the wall: there the lens keeps on a ring inside of them, never further in than the hero stands. */
const RING = 1.0, shy = (r: Room, o: THREE.Vector3) => r.round ? Math.max(M + 0.003, Math.min(RING, (r.x1 - r.x0) / 2 - Math.hypot(o.x - (r.x0 + r.x1) / 2, o.z - (r.z0 + r.z1) / 2) - 0.02)) : M + 0.003
const ringOf = (o: THREE.Vector3) => { for (const r of ROOMS) if (r.round && owned.has(r.id) && inRoom(r, o.x, o.z)) return r; return null }
/** The room is round, so one looks into it from above. */
export const roundRoom = (o: THREE.Vector3) => !!ringOf(o)
/** How far along (dx, dz) that ring is. */
function inRing(o: THREE.Vector3, dx: number, dz: number) { const r = ringOf(o), h = Math.hypot(dx, dz); if (!r || h < 1e-3) return 99; const R = (r.x1 - r.x0) / 2 - shy(r, o), x = o.x - (r.x0 + r.x1) / 2, z = o.z - (r.z0 + r.z1) / 2, b = (x * dx + z * dz) / h; return (-b + Math.sqrt(Math.max(0, b * b - x * x - z * z + R * R))) / h }
/** Where the lens goes: in the hero's own room it slides along the walls and under the ceiling, and through a doorway it stands back in the next room. Returns how far that is. */
export function place(o: THREE.Vector3, yaw: number, pitch: number, want: number, out: THREE.Vector3) {
  find(); const c = Math.cos(pitch), dx = Math.sin(yaw) * c, dy = Math.sin(pitch), dz = Math.cos(yaw) * c; let L = Math.min(room(o, yaw, pitch, want), inRing(o, dx, dz)), w = 0, x = 0, y = 0, z = 0
  for (const r of ROOMS) if (owned.has(r.id) && inRoom(r, o.x, o.z, M - 0.01)) {
    const e = shy(r, o); [x, z] = within(r, o.x + dx * want, o.z + dz * want, e); if (about.on) { x = lim(o.x + dx * want, Math.min(r.x0 + e, about.x - BACK + 0.01), Math.max(r.x1 - e, about.x + BACK - 0.01)); z = lim(o.z + dz * want, Math.min(r.z0 + e, about.z - BACK + 0.01), Math.max(r.z1 - e, about.z + BACK - 0.01)) } y = Math.max(0.26, Math.min(roof(r, ...within(r, x, z, e)) - 0.01, o.y + Math.min(dy * want, 1.2 + 0.6 * Math.hypot(x - o.x, z - o.z)) /* right against the wall: over the ears, not from the ceiling */))
    if (beyond.k < 1) { const wall = Math.min(dx ? ((dx > 0 ? r.x1 - e : r.x0 + e) - o.x) / dx : 99, dz ? ((dz > 0 ? r.z1 - e : r.z0 + e) - o.z) / dz : 99); if (L > wall) L = Math.max(0, wall) + (L - Math.max(0, wall)) * beyond.k }
    let d = 9; for (const q of doors) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(o.x - q.x) - q.hx), Math.max(0, Math.abs(o.z - q.z) - q.hz))); w = ease(d / 0.6) * (1 - ease((L - Math.hypot(x - o.x, y - o.y, z - o.z)) / 0.8)); break
  }
  out.set(o.x + dx * L, o.y + dy * L, o.z + dz * L); if (w) { out.x += (x - out.x) * w; out.y += (y - out.y) * w; out.z += (z - out.z) * w } hold(out); return out.distanceTo(o)
}
/** How much higher the view has to look down for there to be room behind the hero. */
export function rise(o: THREE.Vector3, yaw: number, pitch: number, want: number, v: THREE.Vector3) {
  let best = 1e9, at = 0; const need = Math.min(want, about.on ? 1.3 : 2)
  for (let c = Math.min(0, 0.2 - pitch); pitch + c <= 1.32; c += 0.12) { const L = place(o, yaw, pitch + c, want, v), cost = Math.max(0, need - L) + Math.abs(c) * 0.6; if (cost < best - 1e-6) { best = cost; at = c } } return at
}
/** The nearest direction from which there is room at a comfortable height. */
export function round(o: THREE.Vector3, yaw: number, pitch: number, want: number, side: number, v: THREE.Vector3) {
  for (const least of [2.3, 1.7]) for (let a = 0; a < 3.1; a += 0.12) for (const s of [side, -side]) { place(o, yaw + a * s, Math.min(pitch, 0.6), want, v); if (Math.hypot(v.x - o.x, v.z - o.z) >= Math.min(want, least) * 0.75) return yaw + (a ? a + 0.08 : 0) * s }
  return null
}
