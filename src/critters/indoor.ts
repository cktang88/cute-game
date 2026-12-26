/** The view indoors stays indoors: where the lens may be, and the best place for it. Rooms are boxes joined by doorways; nothing here ever leaves them. */
import type * as THREE from 'three'
import { OPENINGS, ROOMS, inRoom, owned, passages, type Room } from '../house/plan.ts'
import { ceilAt } from '../house/shell.ts'
/** From the lens to any wall: 0.2 m, and the near plane's own half width. */
const M = 0.385, HEAD = 0.34
const roof = (r: Room, x: number, z: number) => r.ceil === 'open' ? 3.2 : ceilAt(r, z, x) - (r.ceil === 'beams' || r.ceil === 'coffer' ? HEAD + 0.27 : r.ceil === 'slope' || r.ceil === 'vault' || r.ceil === 'gable' ? HEAD + 0.14 : HEAD)
let doors: { x: number; z: number; hx: number; hz: number; top: number }[] = [], had = ''
function find() {
  const key = [...owned].join(); if (key === had) return; had = key
  doors = passages().map(p => { const o = OPENINGS.find(q => q.id === p.id)!, ns = o.side === 'n' || o.side === 's', w = (ns ? p.hx : p.hz) - 0.42; return { x: p.x, z: p.z, hx: ns ? w : p.hx + M + 0.05, hz: ns ? p.hz + M + 0.05 : w, top: (o.kind === 'garden' ? 2.35 : o.head) /* a garden door is lower than the window it stands in */ - (o.arched ? 0.62 : 0.3) } }).filter(d => d.hx > 0 && d.hz > 0)
}
/** May the lens be here? */
export function indoorsAt(x: number, y: number, z: number) {
  if (y < 0.24) return false
  for (const r of ROOMS) if (owned.has(r.id) && inRoom(r, x, z, M)) return y < roof(r, x, z)
  for (const d of doors) if (Math.abs(x - d.x) < d.hx && Math.abs(z - d.z) < d.hz) return y < d.top
  return false
}
/** Moves a point to the nearest place where the lens may be, for views that somebody else has set. */
export function hold(p: THREE.Vector3) {
  find(); if (indoorsAt(p.x, p.y, p.z)) return p
  let best = 1e9, bx = p.x, by = p.y, bz = p.z; const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
  const take = (x0: number, x1: number, z0: number, z1: number, top: (x: number, z: number) => number) => { const x = cl(p.x, x0, x1), z = cl(p.z, z0, z1), y = cl(p.y, 0.25, Math.max(0.25, top(x, z) - 0.01)), d = (x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2; if (d < best) { best = d; bx = x; by = y; bz = z } }
  const e = M + 0.005; for (const r of ROOMS) if (owned.has(r.id)) take(r.x0 + e, r.x1 - e, r.z0 + e, r.z1 - e, (x, z) => roof(r, x, z)); for (const d of doors) take(d.x - d.hx + 0.005, d.x + d.hx - 0.005, d.z - d.hz + 0.005, d.z + d.hz - 0.005, () => d.top)
  return p.set(bx, by, bz)
}
/** How far the lens can go from o along yaw and pitch. The first steps may still be nearer to a wall than a lens may be: the hero can stand there. */
function reach(o: THREE.Vector3, yaw: number, pitch: number, want: number) {
  const c = Math.cos(pitch), dx = Math.sin(yaw) * c, dy = Math.sin(pitch), dz = Math.cos(yaw) * c, ok = (s: number) => indoorsAt(o.x + dx * s, o.y + dy * s, o.z + dz * s)
  let a = 0; for (let s = 0.1; ; s += 0.12) { if (s > want) s = want; if (!ok(s)) { if (a === 0 && s < 0.3) { continue } let b = s; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (ok(m)) a = m; else b = m } return a } a = s; if (s >= want) return want }
}
/** The same, a little shorter already when a door post is about to come into the line, so that turning never makes the view jump. */
export function room(o: THREE.Vector3, yaw: number, pitch: number, want: number) {
  find(); let L = reach(o, yaw, pitch, want); for (let i = 1; i < 15; i++) { const a = i * 0.05, more = a * 6.5; if (more >= L) break; L = Math.min(L, reach(o, yaw + a, pitch, want) + more, reach(o, yaw - a, pitch, want) + more) } return L
}
/** The point the lens turns about: over the hero, but no nearer to a wall than a lens may be. */
export const pivot = (o: THREE.Vector3) => hold(o)
const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
/** How far the view may stand back into the next room, 0 to 1. Less while it turns fast, or it would whip round the door posts. */
export const beyond = { k: 1 }
/** Where the lens goes: in the hero's own room it slides along the walls and under the ceiling, and through a doorway it stands back in the next room. Returns how far that is. */
export function place(o: THREE.Vector3, yaw: number, pitch: number, want: number, out: THREE.Vector3) {
  find(); const c = Math.cos(pitch), dx = Math.sin(yaw) * c, dy = Math.sin(pitch), dz = Math.cos(yaw) * c; let L = room(o, yaw, pitch, want), w = 0, x = 0, y = 0, z = 0
  for (const r of ROOMS) if (owned.has(r.id) && inRoom(r, o.x, o.z, M - 0.01)) {
    const e = M + 0.003; x = Math.max(r.x0 + e, Math.min(r.x1 - e, o.x + dx * want)); z = Math.max(r.z0 + e, Math.min(r.z1 - e, o.z + dz * want)); y = Math.max(0.26, Math.min(roof(r, x, z) - 0.01, o.y + Math.min(dy * want, 1.2 + 0.6 * Math.hypot(x - o.x, z - o.z)) /* right against the wall: over the ears, not from the ceiling */))
    if (beyond.k < 1) { const wall = Math.min(dx ? ((dx > 0 ? r.x1 - e : r.x0 + e) - o.x) / dx : 99, dz ? ((dz > 0 ? r.z1 - e : r.z0 + e) - o.z) / dz : 99); if (L > wall) L = Math.max(0, wall) + (L - Math.max(0, wall)) * beyond.k }
    let d = 9; for (const q of doors) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(o.x - q.x) - q.hx), Math.max(0, Math.abs(o.z - q.z) - q.hz))); w = ease(d / 0.6) * (1 - ease((L - Math.hypot(x - o.x, y - o.y, z - o.z)) / 0.8)); break
  }
  out.set(o.x + dx * L, o.y + dy * L, o.z + dz * L); if (w) { out.x += (x - out.x) * w; out.y += (y - out.y) * w; out.z += (z - out.z) * w } hold(out); return out.distanceTo(o)
}
/** How much higher the view has to look down for there to be room behind the hero. */
export function rise(o: THREE.Vector3, yaw: number, pitch: number, want: number, v: THREE.Vector3) {
  let best = 1e9, at = 0; const need = Math.min(want, 2)
  for (let c = Math.min(0, 0.2 - pitch); pitch + c <= 1.32; c += 0.12) { const L = place(o, yaw, pitch + c, want, v), cost = Math.max(0, need - L) + Math.abs(c) * 0.6; if (cost < best - 1e-6) { best = cost; at = c } } return at
}
/** The nearest direction from which there is room at a comfortable height. */
export function round(o: THREE.Vector3, yaw: number, pitch: number, want: number, side: number, v: THREE.Vector3) {
  for (const least of [2.3, 1.7]) for (let a = 0; a < 3.1; a += 0.12) for (const s of [side, -side]) { place(o, yaw + a * s, Math.min(pitch, 0.6), want, v); if (Math.hypot(v.x - o.x, v.z - o.z) >= Math.min(want, least) * 0.75) return yaw + (a ? a + 0.08 : 0) * s }
  return null
}
