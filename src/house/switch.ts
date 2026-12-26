/** A light switch by the door of every room: first the lamp on the ceiling, then everything, then everything again. */
import * as THREE from 'three'
import { type Placed, furn, home, local, refresh, toWorld, touch } from './home.ts'
import { ROOMS, SIDES, SPOTS, away, openingsOn, owned, room, sideLen, sideOrigin, type RoomId, type Side } from './plan.ts'
import { Build, S, WOODS } from './geo.ts'
const Y = 1.18, HW = 0.05, HH = 0.075
/** Everything in a room that is lit and is not a fire. */
export const lampsIn = (id: RoomId) => home.items.filter(p => p.room === id && !p.q && furn(p).lamp && !furn(p).fire)
interface Spot { room: RoomId; side: Side; u: number; x: number; z: number; r: number }
const at = (id: RoomId, side: Side, u: number): Spot => { const [ox, oz] = sideOrigin(room(id), side), r = SIDES[side].yaw, [x, z] = toWorld({ x: ox, z: oz, r }, u, 0); return { room: id, side, u, x, z, r } }
/** Where the front door and the stairs have the word: nobody could reach a switch there. */
const WAYS = [[0, 6.2, 1.65], [SPOTS.stairFoot.x, SPOTS.stairFoot.z, 1.25], [SPOTS.cellarDoor.x, SPOTS.cellarDoor.z, 1.15], [SPOTS.attic.x - 0.9, SPOTS.attic.z, 1.35], [SPOTS.cellar.x + 0.8, SPOTS.cellar.z, 1.35]]
/** Is that bit of wall free, and can a paw get to it? */
function free(s: Spot) {
  const r = room(s.room), px = s.x + Math.sin(s.r) * 0.6, pz = s.z + Math.cos(s.r) * 0.6; for (const [x, z, d] of WAYS) if (Math.hypot(px - x, pz - z) < d) return false
  if (s.u < 0.12 || s.u > sideLen(r, s.side) - 0.12) return false
  for (const o of openingsOn(r, s.side)) if (Math.abs(o.u - s.u) < o.w / 2 + 0.13 && Y < o.head + 0.1 && Y > o.sill - 0.15) return false
  if (s.room === 'hall' && s.side === 's' && Math.abs(s.x + 0.985) < 0.32) return false // the keys hang there
  for (const p of home.items) { if (p.room !== s.room || p.p && furn(p).kind !== 'wall') continue; const f = furn(p), [lx, lz] = local(s as unknown as Placed, p.x, p.z)
    if (f.kind === 'wall') { if (p.side === s.side && Math.abs(lx) < f.size[0] / 2 + HW + 0.02 && p.y < Y + HH + 0.02 && p.y + f.size[1] > Y - HH - 0.02) return false; continue }
    if (f.kind !== 'floor' || f.size[1] < 0.5) continue; const d = p.r - s.r, c = Math.abs(Math.cos(d)), n = Math.abs(Math.sin(d)), hx = (f.size[0] * c + f.size[2] * n) / 2, hz = (f.size[0] * n + f.size[2] * c) / 2; if (Math.abs(lx) < hx + (f.size[1] > Y - 0.1 ? HW + 0.02 : -0.1) && lz - hz < 0.4) return false }
  return true
}
/** Beside the way in; further along the wall if something hangs there. */
function spot(id: RoomId): Spot | null {
  const r = room(id), doors = (['s', 'n', 'w', 'e'] as Side[]).flatMap(side => openingsOn(r, side).filter(o => o.sill < 0.1 && o.mode !== 'window').map(o => ({ side, u: o.u, w: o.w, k: o.mode === 'front' ? 0 : o.primary && id !== 'hall' ? 2 : 1 }))).sort((a, b) => a.k - b.k), foot = id === 'attic' ? SPOTS.attic : id === 'cellar' ? SPOTS.cellar : null
  if (foot) { for (const side of ['s', 'n', 'w', 'e'] as Side[]) { const [u, d] = local({ x: sideOrigin(r, side)[0], z: sideOrigin(r, side)[1], r: SIDES[side].yaw } as unknown as Placed, foot.x, foot.z); doors.push({ side, u, w: 0.9, k: d }) } doors.sort((a, b) => a.k - b.k) }
  for (let off = 0.2; off < 3.2; off += 0.15) for (const d of doors) for (const s of [1, -1]) { const q = at(id, d.side, d.u + s * (d.w / 2 + off)); if (free(q)) return q }
  return null
}
export const switches: Spot[] = []
let board: THREE.Object3D | null = null, had = ''
/** Hangs the switches anew when the walls or what hangs on them have changed. */
export function hangSwitches() {
  switches.length = 0; for (const r of ROOMS) if (owned.has(r.id) && !away(r.id) && lampsIn(r.id).length) { const s = spot(r.id); if (s) switches.push(s) }
  const key = switches.map(s => `${s.room},${s.x.toFixed(2)},${s.z.toFixed(2)},${lit(s.room)}`).join(); if (key === had && board?.parent) return; had = key
  if (board) { board.removeFromParent(); board.traverse(o => (o as THREE.Mesh).geometry?.dispose()) } if (!switches.length) { board = null; return }
  const b = new Build(); for (const s of switches) { b.push(s.x, Y, s.z, { ry: s.r }); b.mat(WOODS.oak).box(HW * 2, HH * 2, 0.014, 0, -HH, 0.007, { b: 0.005 }); b.mat(S.brass).cyl(0.021, 0.023, 0.01, 0, 0, 0.014, { rx: Math.PI / 2 }); const up = lit(s.room) ? 1 : -1; b.mat(S.porcelain).tube([[0, 0, 0.018], [0, up * 0.016, 0.046]], 0.0065, { seg: 2, rad: 8 }).ball(0.0095, 0, up * 0.018, 0.049); b.pop() }
  board = b.done(); board.name = 'house:switches'; home.scene.add(board)
}
export const showSwitches = (on: boolean) => { if (board) board.visible = on }
const lit = (id: RoomId) => lampsIn(id).some(p => !p.off)
/** What the switch would do next, in words, and doing it. */
export function nextSwitch(id: RoomId): { say: string; lamps: Placed[]; off: boolean } | null {
  const all = lampsIn(id), top = all.filter(p => furn(p).kind === 'ceiling'), on = all.filter(p => !p.off), topOn = top.filter(p => !p.off); if (!all.length) return null
  if (topOn.length && on.length > topOn.length) return { say: topOn.length > 1 ? 'Switch off the ceiling lamps' : 'Switch off the ceiling lamp', lamps: topOn, off: true }
  return on.length ? { say: all.length > 1 ? 'Put out all the lights here' : 'Switch off the light', lamps: on, off: true } : { say: all.length > 1 ? 'Light all the lamps here' : 'Switch on the light', lamps: all, off: false }
}
export function flick(id: RoomId) { const n = nextSwitch(id); if (!n) return; for (const p of n.lamps) { p.off = n.off || undefined; touch(p) } refresh(true); home.ctx.audio.play('ui-click', { pitch: n.off ? 0.7 : 1 }) }
