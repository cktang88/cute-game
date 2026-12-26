/** What the camera can see through doors and windows. Rooms behind solid walls, and garden behind no window, are not drawn. */
import * as THREE from 'three'
import { OPENINGS, ROOMS, inRoom, owned, room, roomAt, type Opening, type RoomId, type ZoneId as Zone } from './plan.ts'
import { decor } from './decorate.ts'
import { stage } from './raise.ts'
export const sight = { rooms: new Set<string>(), shells: new Set<string>(), all: true }
const PV = new THREE.Matrix4(), M = new THREE.Matrix4(), v = new THREE.Vector4(), poly = Array.from({ length: 4 }, () => new THREE.Vector4()), R4 = new Float32Array(4), box = new THREE.Box3(), sph = new THREE.Sphere()
const outs: THREE.Frustum[] = Array.from({ length: 12 }, () => new THREE.Frustum()); let nOut = 0, area = 0
const crop = (f: THREE.Frustum, x0: number, y0: number, x1: number, y1: number) => { const w = x1 - x0, h = y1 - y0; M.set(2 / w, 0, 0, -(x1 + x0) / w, 0, 2 / h, 0, -(y1 + y0) / h, 0, 0, 1, 0, 0, 0, 0, 1).multiply(PV); f.setFromProjectionMatrix(M) }
/** Screen rectangle of an opening, clipped to the part in front of the camera. */
function rect(o: Opening, x0: number, y0: number, x1: number, y1: number): boolean {
  const r = room(o.a), ns = o.side === 'n' || o.side === 's', at = o.side === 'n' ? r.z0 : o.side === 's' ? r.z1 : o.side === 'w' ? r.x0 : r.x1, hw = o.w / 2 + 0.12, lo = Math.min(o.sill, o.altSill ?? 9) - 0.1, hi = Math.max(o.head, o.altHead ?? 0) + 0.15
  for (let i = 0; i < 4; i++) { const c = o.c + (i === 0 || i === 3 ? -hw : hw), y = i < 2 ? lo : hi; poly[i].set(ns ? c : at, y, ns ? at : c, 1).applyMatrix4(PV) }
  let a = 9, b = 9, c = -9, d = -9; const take = (q: THREE.Vector4) => { const X = q.x / q.w, Y = q.y / q.w; a = Math.min(a, X); b = Math.min(b, Y); c = Math.max(c, X); d = Math.max(d, Y) }
  for (let i = 0; i < 4; i++) { const p = poly[i], q = poly[(i + 1) % 4]; if (p.w > 0.04) take(p); if (p.w > 0.04 !== q.w > 0.04) take(v.copy(p).lerp(q, (0.04 - p.w) / (q.w - p.w))) }
  R4[0] = Math.max(a, x0); R4[1] = Math.max(b, y0); R4[2] = Math.min(c, x1); R4[3] = Math.min(d, y1); return R4[2] - R4[0] > 0.002 && R4[3] - R4[1] > 0.002
}
const open = (x0: number, y0: number, x1: number, y1: number) => { area += (x1 - x0) * (y1 - y0); if (nOut < outs.length) crop(outs[nOut++], x0, y0, x1, y1); else crop(outs[nOut - 1], -1, -1, 1, 1) }
function walk(id: RoomId, x0: number, y0: number, x1: number, y1: number, depth: number, from: Opening | null) {
  sight.rooms.add(id); const r = room(id); if (r.ceil !== 'flat' && r.ceil !== 'beams' && r.ceil !== 'coffer' && r.ceil !== 'slats' && r.ceil !== 'vault' && r.ceil !== 'bower') open(x0, y0, x1, y1)
  for (const o of OPENINGS) {
    if (o === from || o.a !== id && o.b !== id) continue; const through = o.b && owned.has(o.a) && owned.has(o.b); if (!through && (o.a !== id || o.b && !o.alt)) continue
    if (!rect(o, x0, y0, x1, y1)) continue; const a = R4[0], b = R4[1], c = R4[2], d = R4[3]
    if (through) { if (depth) walk(o.a === id ? o.b! : o.a, a, b, c, d, depth - 1, o) } else open(a, b, c, d)
  }
}
export function look(cam: THREE.Camera, focus: { id: RoomId } | null, zone: Zone) {
  PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); nOut = 0; area = 0; sight.rooms.clear(); sight.shells.clear(); const p = cam.position, at = roomAt(p.x, p.z)
  sight.all = decor.top || stage.on || !focus || p.y > room(focus.id).h; if (sight.all) return
  walk(focus!.id, -1, -1, 1, 1, 3, null); if (at && at.id !== focus!.id) walk(at.id, -1, -1, 1, 1, 3, null)
  if (!at || at.ceil === 'open') open(-1, -1, 1, 1)
  for (const r of ROOMS) if (owned.has(r.id) && r.zone === zone && !sight.rooms.has(r.id) && !inRoom(r, p.x, p.z)) { box.min.set(r.x0 - 0.4, 0, r.z0 - 0.4); box.max.set(r.x1 + 0.4, r.h + 1, r.z1 + 0.4); for (let i = 0; i < nOut; i++) if (outs[i].intersectsBox(box)) { sight.shells.add(r.id); break } }
}
/** Hide the parts of the garden that no window shows. */
export function prune(garden: THREE.Object3D, ox: number, oy: number) {
  garden.visible = sight.all || nOut > 0; if (!garden.visible) return
  const glimpse = !sight.all && area < 0.2; for (const c of garden.children) if (c.userData.small) c.visible = !glimpse // a window two rooms away shows trees and lawn, not petals
  for (const c of garden.children) if (c.visible) for (const m of c.children) { const s = (m as THREE.Mesh).geometry?.boundingSphere; if (!s || !m.frustumCulled) continue; let on = sight.all; sph.copy(s); sph.center.x += ox; sph.center.y += oy; for (let i = 0; i < nOut && !on; i++) on = outs[i].intersectsSphere(sph); m.visible = on }
}
