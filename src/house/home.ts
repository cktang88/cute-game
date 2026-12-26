/** What is in the house: the placed things, their models, and everything derived from them. */
import { trays } from '../shop/collection.ts'
import { VITRINE } from './items/vitrine.ts'
import { cluster } from '../core/lod.ts'
import { BOWL, TANK, makeTank } from '../fish/tank.ts'
import { rare } from '../gather/rare.ts'
import * as THREE from 'three'
import type { Collider, Ctx, ItemDef } from '../core/types.ts'
import { M } from './mats.ts'
import { Build, mergeInto } from './geo.ts'
import { CLOTHS, FURN, S, WOODS, type Furn, type Opts, type Surf } from './items/index.ts'
import { curtain } from './items/lights.ts'
import { cafeCurtain } from './items/tearoom.ts'
import { flameMat } from './items/things.ts'
import { FRAMES, buildSnap } from './art.ts'
import { ringWall } from './round.ts'
import { OPENINGS, OPP, ROOMS, SIDES, STAIR, WALL, ZONES, inRoom, openingsOn, owned, passages, planChanged, room, roomAt, sideLen, sideOrigin, type Room, type RoomId, type Side, type ZoneId } from './plan.ts'
import { SEATS, TRUNK, buildRoom, ceilAt, type Look } from './shell.ts'
import { bakeLamps, buildAir, setZone, zoneNow, type Glow } from './light.ts'
export interface Placed { u: number; id: string; room: RoomId; x: number; y: number; z: number; r: number; cloth?: string; cloth2?: string; wood?: string; /** resting on or hung from */ p?: number; off?: boolean; fill?: [string, number][]; snap?: string; /** kept out of the tearoom until this is cleared */ q?: string; win?: string; side?: Side }
import { STYLES, applyStyle, style, type StyleId } from './styles.ts'
/** A house you do not live in just now. `went`: where things stood that have since gone along to another. */
export interface Kept { items: Placed[]; went: Placed[]; looks: typeof STYLES[0]['looks']; rooms: RoomId[] }
export const home = { items: [] as Placed[], sets: {} as Partial<Record<StyleId, Kept>>, setsRev: 0, /** the living room of each, as last seen */ pics: {} as Partial<Record<StyleId, string>>, looks: structuredClone(STYLES[0].looks), /** picked by the player yet? */ chosen: false, /** finishes already paid for */ known: [] as string[], /** furniture paid for: day and price of each, see back.ts */ bought: {} as Record<string, [number, number][]>, /** saved before that was written down */ unbooked: false, /** colours of things in storage */ dye: {} as Record<string, Partial<Placed>>, next: 1, rev: 0, ctx: null as unknown as Ctx, scene: null as unknown as THREE.Scene, lifted: new Set<number>(), dirty: new Set<string>(), relight: false, ready: false, shells: new Map<RoomId, THREE.Group>() }
export const byU = (u?: number) => home.items.find(p => p.u === u)
export const furn = (p: Placed) => FURN.get(p.id)!
const surf = (id: string | undefined, d: string | undefined, art: boolean): Surf => (art ? FRAMES[id ?? d ?? 'oak'] ?? FRAMES.oak : (CLOTHS as any)[id ?? d ?? ''] ?? (WOODS as any)[id ?? d ?? '']) ?? S.porcelain
export const optsFor = (f: Furn, p: Partial<Placed>, lit = true): Opts & { snap?: string } => ({ cloth: surf(p.cloth, f.cloth, false), cloth2: surf(p.cloth2, f.cloth2 ?? f.cloth, false), wood: surf(p.wood, f.wood ?? 'oak', f.group === 'Paintings'), lit, snap: p.snap })
/** Player finds of any provenance, sized to sit in a vase, bowl or cabinet. */
const thinned = new Map<string, THREE.BufferGeometry>()
/** Garden models are made to be knelt beside. In a vase, details under half a centimetre are let go. */
function thin(g: THREE.BufferGeometry, cell: number) {
  const n = g.userData.lodFull ?? g.index?.count ?? g.attributes.position.count; if (n < 4500 || g.groups.length > 1) return g; const key = g.uuid + cell.toFixed(4); let t = thinned.get(key); if (t) return t
  const P = g.attributes.position, N = g.attributes.normal, flat = (a: typeof P) => { const o = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { o[i * 3] = a.getX(i); o[i * 3 + 1] = a.getY(i); o[i * 3 + 2] = a.getZ(i) } return o }
  t = new THREE.BufferGeometry(); for (const k in g.attributes) t.setAttribute(k, g.attributes[k]); t.setIndex(cluster(flat(P), N ? flat(N) : null, g.index?.array ?? Uint32Array.from({ length: n }, (_, i) => i), n, cell)); thinned.set(key, t); return t
}
function filled(f: Furn, p: Placed) {
  const g = new THREE.Group(), h = f.hold!; for (const [id, s] of p.fill ?? []) { const spot = h.spots[s]; if (!spot || !home.ctx.items.has(id)) continue; const m = home.ctx.items.model(id); const bx = new THREE.Box3().setFromObject(m), sz = bx.getSize(new THREE.Vector3()), k = h.tall ? Math.min(h.scale / Math.max(0.05, sz.x, sz.z), h.tall / Math.max(0.05, sz.y)) : h.scale / Math.max(0.05, sz.x, sz.y, sz.z), w = new THREE.Group(); m.traverse(o => { const q = o as THREE.Mesh; if (q.isMesh && !(q as any).isInstancedMesh) q.geometry = thin(q.geometry, 0.0045 / k) }); m.position.set(m.position.x - (bx.min.x + bx.max.x) / 2, m.position.y - bx.min.y, m.position.z - (bx.min.z + bx.max.z) / 2); w.add(m); w.scale.setScalar(k * (h.tall ? 1 : 0.9 + ((s * 37) % 10) / 45)); w.position.set(...spot)
    if (h.lean) { const a = s * 2.4, q = s === 0 ? 0.05 : h.lean * (0.55 + (s % 3) * 0.25); w.rotation.set(Math.sin(a) * q, s * 1.7, -Math.cos(a) * q) } else w.rotation.y = s * 1.3
    w.traverse(o => { o.castShadow = o.receiveShadow = true }); w.userData.live = true; g.add(w) } return g }
/** Each tank is made once and keeps its water and its fish while the furniture round it is rebuilt. */
const tanks = new Map<number, { t: ReturnType<typeof makeTank>; ids: string }>()
function tank(f: Furn, p: Placed) {
  const ids = (p.fill ?? []).map(q => q[0]), key = ids.join(); let k = tanks.get(p.u)
  if (!k) { tanks.set(p.u, k = { t: makeTank(ids, f.tank === 'bowl' ? BOWL : TANK, p.u + 1), ids: key }); k.t.group.userData.live = true } else if (k.ids !== key) { k.t.set(ids); k.ids = key }
  const g = k.t.group; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.traverse(o => { o.castShadow = o.userData.shade ??= o.castShadow }); return g
}
/** The fish swim. A tank nobody owns any more is drained. */
export function swimTanks(dt: number) { for (const [u, k] of tanks) { let o: THREE.Object3D | null = k.t.group; while (o && o !== home.scene && o.visible) o = o.parent; if (o === home.scene) k.t.tick(dt); else if (!o && !home.items.some(q => q.u === u)) { k.t.dispose(); tanks.delete(u) } } }
/** The jewelry cabinet shows copies out of the trays: the hearts first, then the best. Each lies on the velvet with its middle over its place. */
let showing = ''
export const shownNow = () => trays.favourites(VITRINE.n).filter(id => home.ctx.items.has(id))
/** Has something been made, or taken to heart, since the cabinets were filled? */
export function lookAgain() { const key = shownNow().join(); if (key === showing) return false; let any = false; for (const p of home.items) if (furn(p).use === 'trays') { touch(p); any = true } if (!any) showing = key; return any }
function shown() {
  const g = new THREE.Group(), ids = shownNow(); showing = ids.join(); ids.forEach((id, i) => { const { at, size } = VITRINE.spots[i], m = home.ctx.items.model(id), bx = new THREE.Box3().setFromObject(m), sz = bx.getSize(new THREE.Vector3()), k = Math.min(size / Math.max(0.05, sz.x), 0.2 / Math.max(0.05, sz.y)), w = new THREE.Group()
    m.traverse(o => { const q = o as THREE.Mesh; if (q.isMesh) { const full = q.geometry, far = thin(full, 0.0032 / k); if (far !== full) { twins.push({ m: q, two: [full, far], w }); q.userData.lod = false; q.geometry = far } } }); m.position.set(m.position.x - (bx.min.x + bx.max.x) / 2, m.position.y - bx.min.y, m.position.z - bx.min.z); w.add(m); w.scale.setScalar(k); w.position.set(...at); w.rotation.x = -VITRINE.lean; w.traverse(o => { o.castShadow = false; o.receiveShadow = true }); w.userData.live = true; g.add(w) }); return g }
interface Twin { m: THREE.Mesh; two: [THREE.BufferGeometry, THREE.BufferGeometry]; w: THREE.Object3D }
let twins: Twin[] = []; const eyeAt = new THREE.Vector3()
/** Whole pieces for a camera with its nose to the glass, light ones from the room. Called as the house is drawn. */
export function trayDetail(cam: THREE.Camera) {
  if (!twins.length) return; let gone = false
  for (const t of twins) { if (!t.w.parent?.parent) { gone = true; continue } t.m.geometry = t.two[eyeAt.setFromMatrixPosition(t.m.matrixWorld).distanceTo(cam.position) < 1.9 ? 0 : 1] }
  if (gone) twins = twins.filter(t => t.w.parent?.parent)
}
/** On a panelled wall a picture rests on the mouldings, so none runs across it. */
export function proud(p: Placed) { if (furn(p).kind !== 'wall' || !p.side || p.p) return 0; const l = room(p.room).lower, h = l === 'tall' ? 2.05 : l === 'dado' ? 0.92 : 0; return p.y > h ? 0 : p.y + furn(p).size[1] > h - 0.04 ? 0.044 : 0.022 }
/** Which ends of a length of garden wall touch another one. */
function next(p: Placed): [boolean, boolean] | undefined {
  if (!furn(p).run) return; const L = home.items.filter(q => q !== p && q.room === p.room && furn(q).run && Math.abs(Math.sin(q.r - p.r)) < 0.05)
  return [-1, 1].map(e => { const [x, z] = toWorld(p, e * furn(p).size[0] / 2, 0); return L.some(q => [-1, 1].some(d => { const [a, b] = toWorld(q, d * furn(q).size[0] / 2, 0); return Math.hypot(a - x, b - z) < 0.09 })) }) as [boolean, boolean]
}
/** Built once per look; every copy shares the geometry. */
const protos = new Map<string, THREE.Group>()
export function model(p: Placed): THREE.Group {
  const f = furn(p), up = f.tall ? headroom(p) : f.kind === 'ceiling' ? +(ceilAt(room(p.room), p.z, p.x) - p.y).toFixed(2) : 0, w = f.kind === 'window' && winDims(p.win!, p.side!), key = [p.id, p.cloth, p.cloth2, p.wood, p.off, p.snap, up, w && w.w, w && w.head, next(p)].join('|')
  let g0 = protos.get(key); if (g0) protos.delete(key); else g0 = raw(p); protos.set(key, g0); if (protos.size > 170) { const [k, o] = protos.entries().next().value!; o.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh && (m.material as any).userData?.shared) m.geometry.dispose() }); protos.delete(k) }
  const g = g0.clone(); if (f.tank) g.add(tank(f, p)); else if (f.hold) g.add(filled(f, p)); if (f.use === 'trays') g.add(shown()); const d = proud(p); g.position.set(p.x + Math.sin(p.r) * d, p.y, p.z + Math.cos(p.r) * d); g.rotation.set(0, p.r, 0); g.scale.setScalar(f.k ?? 1); return g
}
const headroom = (p: Placed) => +(Math.min(...[-0.7, 0, 0.7].map(q => ceilAt(room(p.room), p.z, p.x + q))) - p.y).toFixed(2)
function raw(p: Placed): THREE.Group {
  const f = furn(p), b = new Build(), o = optsFor(f, p, !p.off); o.next = next(p); if (f.tall) o.top = headroom(p); if (f.kind === 'window') { const w = OPENINGS.find(q => q.id === p.win), sh = w && winDims(w.id, p.side!); if (f.id === 'cafe-curtains') cafeCurtain(b, o, sh ? sh.w + 0.04 : 1.4, w?.sill ?? 0.9, (w?.sill ?? 0.9) + (sh ? (sh.head - (w?.sill ?? 0.9)) * 0.42 : 0.9)); else curtain(b, o, sh ? sh.w : 1.4, sh ? sh.head + 0.22 : 2.4) } else f.build(b, o)
  if (f.kind === 'ceiling') { const up = (ceilAt(room(p.room), p.z, p.x) - p.y) / (f.k ?? 1); if (up > 0.05) b.mat(S.iron).tube([[0, 0, 0], [0, up, 0]], 0.006, { seg: 1, rad: 6 }).lathe([[0, up], [0.045, up], [0.05, up - 0.012], [0.018, up - 0.03], [0, up - 0.045]], 0, 0, 0, { seg: 16 }) } return b.done()
}
export const winDims = (id: string, _s: Side) => { for (const r of ROOMS) for (const s of ['n', 's', 'e', 'w'] as Side[]) for (const o of openingsOn(r, s)) if (o.id === id && o.primary) return o; return null }
// ---------------------------------------------------------------- geometry queries
export const ext = (p: Placed) => { const f = furn(p), s = f.size; return { hx: (f.foot?.[0] ?? s[0]) / 2, h: s[1], hz: (f.foot?.[1] ?? s[2]) / 2 } }
export interface Obb { x: number; z: number; hx: number; hz: number; r: number }
export const overlap = (a: Obb, b: Obb, m = 0.02) => { const dx = b.x - a.x, dz = b.z - a.z; for (const r of [a.r, a.r + Math.PI / 2, b.r, b.r + Math.PI / 2]) { const c = Math.cos(r), s = -Math.sin(r), pr = (o: Obb) => Math.abs(Math.cos(o.r) * c + -Math.sin(o.r) * s) * o.hx + Math.abs(Math.sin(o.r) * c + Math.cos(o.r) * s) * o.hz; if (Math.abs(dx * c + dz * s) > pr(a) + pr(b) - m) return false } return true }
export const obb = (p: Placed): Obb => { const e = ext(p); return { x: p.x, z: p.z, hx: e.hx, hz: e.hz, r: p.r } }
export const local = (p: Placed, x: number, z: number): [number, number] => { const c = Math.cos(p.r), s = Math.sin(p.r), dx = x - p.x, dz = z - p.z; return [dx * c - dz * s, dx * s + dz * c] }
export const toWorld = (p: { x: number; z: number; r: number }, x: number, z: number): [number, number] => { const c = Math.cos(p.r), s = Math.sin(p.r); return [p.x + x * c + z * s, p.z - x * s + z * c] }
export const kids = (u: number): Placed[] => { const k = home.items.filter(q => q.p === u); return k.concat(...k.map(q => kids(q.u))) }
/** Fixed joinery that furniture must keep off. */
export function fixtures(r: Room): Obb[] { const out: Obb[] = []; if (r.id === 'living' && r.ceil === 'bower') out.push({ x: TRUNK.x, z: TRUNK.z, hx: 0.5, hz: 0.5, r: 0 }); if (r.id === 'hall') out.push({ x: (STAIR.x0 + STAIR.x1) / 2, z: (STAIR.z0 + STAIR.z1) / 2, hx: (STAIR.x1 - STAIR.x0) / 2, hz: (STAIR.z1 - STAIR.z0) / 2, r: 0 }, { x: -0.85, z: -1.7, hx: 0.35, hz: 0.45, r: 0 }, { x: 0, z: 5.7, hx: 0.6, hz: 0.65, r: 0 }); for (const p of passages()) if (inRoom(r, p.x, p.z, -0.5)) out.push({ x: p.x, z: p.z, hx: Math.max(p.hx, 0.45), hz: Math.max(p.hz, 0.45), r: 0 }); for (const s of ['n', 's', 'e', 'w'] as Side[]) for (const o of openingsOn(r, s)) if (SEATS.includes(o.id) && o.mode === 'window' && !o.shape) { const [ox, oz] = sideOrigin(r, s), a = SIDES[s].yaw; const [x, z] = toWorld({ x: ox, z: oz, r: a }, o.u, 0.27); out.push({ x, z, hx: o.w / 2 + 0.15, hz: 0.27, r: a }) } return out }
/** The wall a thing stands or hangs against, if any. */
export function wallOf(p: Placed): Side | null { if (p.side) return p.side; const par = byU(p.p); if (par && furn(p).kind === 'wall') return wallOf(par); const f = furn(p); if (f.kind !== 'floor' || f.size[1] < 1.6) return null; const r = room(p.room), e = ext(p); for (const [s, d] of [['n', p.z - r.z0], ['s', r.z1 - p.z], ['w', p.x - r.x0], ['e', r.x1 - p.x]] as [Side, number][]) if (d < e.hz + 0.2 && Math.abs(Math.cos(p.r - SIDES[s].yaw)) > 0.9) return s; return null }
// ---------------------------------------------------------------- drawing
export const batches = new Map<string, { g: THREE.Group; live: THREE.Object3D[] }>(), LIVE = new THREE.Group(), SHELL = new THREE.Group()
// The coarser versions of core/lod.ts round to four centimetres: nothing on an oak, but a cushion across the room looks like crumpled paper.
LIVE.userData.lod = SHELL.userData.lod = false
export const keyOf = (p: Placed) => { let q = p; while (q.p && byU(q.p) && furn(q).kind !== 'wall') q = byU(q.p)!; return `${p.room}|${wallOf(q) ?? ''}` }
export const touch = (p: Placed) => { home.dirty.add(p.room); home.relight = true }
function rebuild(rid: string) {
  for (const [k, b] of batches) if (k.startsWith(rid + '|')) { b.g.children.forEach(o => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as any).userData?.shared && !b.live.includes(o)) m.geometry.dispose() }); LIVE.remove(b.g); batches.delete(k) }
  const by = new Map<string, Placed[]>(); for (const p of home.items) if (p.room === rid && !home.lifted.has(p.u)) { const k = keyOf(p); if (!by.has(k)) by.set(k, []); by.get(k)!.push(p) }
  for (const [k, ps] of by) { const g = new THREE.Group(), objs = ps.map(p => { const o = model(p); o.traverse(c => { c.userData.u = p.u }); o.updateMatrixWorld(true); return o }), live = mergeInto(objs, g); for (const l of live) { l.updateMatrixWorld(true); const m = l.matrixWorld.clone(); l.removeFromParent(); m.decompose(l.position, l.quaternion, l.scale); g.add(l) } g.name = 'items-' + k; LIVE.add(g); batches.set(k, { g, live }) }
}
export function shell(id: RoomId) { const old = home.shells.get(id); if (old) { SHELL.remove(old); old.traverse(o => { (o as THREE.Mesh).geometry?.dispose() }) } const g = buildRoom(room(id), home.looks[id]); g.updateMatrixWorld(true); home.shells.set(id, g); SHELL.add(g) }
/** Contact shadows: soft footprints of everything that touches the floor. */
let cc: HTMLCanvasElement | null = null, ct: THREE.CanvasTexture | null = null
export function contacts() {
  const Z = ZONES[zoneNow()], W = 1024, H = Math.round(W * (Z.z1 - Z.z0) / (Z.x1 - Z.x0)), k = W / (Z.x1 - Z.x0); if (!cc) cc = document.createElement('canvas'); if (cc.width !== W || cc.height !== H) { cc.width = W; cc.height = H; ct?.dispose(); ct = null }
  const g = cc.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = 'transparent'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); const F = 20000
  for (const p of home.items) { const f = furn(p); if (f.kind !== 'floor' || p.p || home.lifted.has(p.u) || room(p.room).zone !== zoneNow()) continue; const e = ext(p), round = /table|lamp|stand|jar|barrel|globe|stool|pouffe|vase|basket/i.test(f.name) && Math.abs(e.hx - e.hz) < 0.05; for (const [grow, blur, a] of [[-0.02, 0.09, 0.66], [0.05, 0.42, 0.52]] as const) { g.save(); g.shadowColor = `rgba(38,22,16,${a})`; g.shadowBlur = blur * k; g.shadowOffsetX = F; g.fillStyle = '#000'; const t = new DOMMatrix().translate((p.x - Z.x0) * k - F, (p.z - Z.z0) * k).rotate(-p.r * 180 / Math.PI); g.setTransform(t); const hx = Math.max(0.03, e.hx * 0.94 + grow) * k, hz = Math.max(0.03, e.hz * 0.94 + grow) * k; g.beginPath(); round ? g.ellipse(0, 0, hx, hz, 0, 0, 7) : g.rect(-hx, -hz, hx * 2, hz * 2); g.fill(); g.restore() } }
  // and a small dark spot under every foot
  g.shadowColor = 'transparent'; for (const p of home.items) { const f = furn(p); if (f.kind !== 'floor' || p.p || home.lifted.has(p.u) || room(p.room).zone !== zoneNow() || !/chair|table|stool|bench|stand/i.test(f.name) || /wing|arm|log/i.test(f.name)) continue; const e = ext(p), t = /bistro/.test(p.id) ? [0, 1, 2].map(i => { const a = i * 2.094 + 0.5; return [Math.cos(a) * 0.24, -Math.sin(a) * 0.24] }) : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * (e.hx * 0.92 - 0.02), b * (e.hz * 0.92 - 0.02)]); for (const [x, z] of t) { const [X, Z2] = toWorld(p, x, z), u = (X - Z.x0) * k, v = (Z2 - Z.z0) * k, q = g.createRadialGradient(u, v, 0, u, v, 0.1 * k); q.addColorStop(0, 'rgba(24,14,10,.85)'); q.addColorStop(0.35, 'rgba(24,14,10,.5)'); q.addColorStop(1, 'rgba(24,14,10,0)'); g.fillStyle = q; g.fillRect(u - 0.1 * k, v - 0.1 * k, 0.2 * k, 0.2 * k) } }
  if (!ct) { ct = new THREE.CanvasTexture(cc); ct.flipY = false } ct.needsUpdate = true; return ct
}
/** Lanterns the builders bring and take away again. */
export const work: Placed[] = []
const area = (id: RoomId) => { const r = room(id); return (r.x1 - r.x0) * (r.z1 - r.z0) }
export function glows(): Glow[] { const out: Glow[] = []; for (const p of [...home.items, ...work]) { const f = furn(p); if (!f.lamp || p.off || p.q || room(p.room).zone !== zoneNow()) continue; const [x, z] = toWorld(p, f.lamp.p[0], f.lamp.p[2]); const c = new THREE.Color(f.lamp.c); out.push({ x, y: p.y + f.lamp.p[1], z, c, e: f.lamp.e * (f.kind === 'ceiling' ? 4.2 : p.u < 0 ? 4 * Math.min(1, area(p.room) / 44) : 1.7), r: p.u < 0 ? 7.5 : f.lamp.r ?? 5.5, fire: !!f.fire }) }
  // a rare find with a light of its own
  for (const p of home.items) { const h = furn(p).hold; if (h && !p.q && room(p.room).zone === zoneNow()) for (const [id, s] of p.fill ?? []) { const l = rare(id)?.halo, at = h.spots[s]; if (l && at) { const [x, z] = toWorld(p, at[0], at[2]); out.push({ x, y: p.y + at[1] + 0.22, z, c: new THREE.Color(l[0]), e: 0.4, r: 1.2 + l[1] * 0.8, fire: false }) } } } return out }
// ---------------------------------------------------------------- colliders
const mine = new Map<Collider, number>()
/** Which piece of furniture a solid belongs to. */
export const solidOf = (c: Collider) => mine.get(c)
/** Cushions on the floor stop nobody: one walks over them, and they give a little. */
const soft: Placed[] = [], low = (f: Furn) => f.size[1] < 0.3 && !SOLID[f.id]
export function overCushions(x: number, z: number) { let h = 0; for (const p of soft) { const e = ext(p), [u, v] = local(p, x, z), d = Math.min(e.hx + 0.08 - Math.abs(u), e.hz + 0.08 - Math.abs(v)); if (d > 0) h = Math.max(h, Math.min(1, d / 0.12) * (furn(p).size[1] - 0.07)) } return h }
export function colliders() {
  const C = home.ctx.spaces.house.colliders; mine.forEach((_, c) => C.delete(c)); mine.clear(); const add = (c: Collider, u = -1) => { mine.set(c, u); C.add(c) }, ps = passages()
  for (const r of ROOMS) if (owned.has(r.id)) { if (r.round) { ringWall(r).forEach(c => add(c)); continue } for (const s of ['n', 's', 'e', 'w'] as Side[]) { const len = sideLen(r, s), [ox, oz] = sideOrigin(r, s), a = SIDES[s].yaw, cuts = openingsOn(r, s).filter(o => o.b && ps.some(p => p.id === o.id)).map(o => [o.u - (o.gap ?? o.w) / 2, o.u + (o.gap ?? o.w) / 2]).sort((x, y) => x[0] - y[0]); let c = 0; for (const [q, e] of [...cuts, [len, 0]]) { if (q > c) { const [x, z] = toWorld({ x: ox, z: oz, r: a }, (c + q) / 2, -WALL / 2); add({ kind: 'box', x, z, hx: (q - c) / 2, hz: WALL / 2, yaw: a, y0: -1, y1: r.h }) } c = e } } for (const f of fixtures(r).filter(f => f.hx > 0.5 && (f.hx === (STAIR.x1 - STAIR.x0) / 2 || f.hz === 0.27 || f.hx === f.hz))) add({ kind: 'box', x: f.x, z: f.z, hx: f.hx, hz: f.hz, yaw: f.r, y0: -1, y1: f.hz === 0.27 ? 0.5 : 3.4 }) }
  if (owned.has('living') && room('living').ceil === 'bower') add({ kind: 'circle', x: TRUNK.x, z: TRUNK.z, r: TRUNK.r, y0: -1, y1: 3.4 })
  for (const l of standing(null)) add({ kind: 'box', x: (l.ax + l.bx) / 2, z: (l.az + l.bz) / 2, hx: Math.hypot(l.bx - l.ax, l.bz - l.az) / 2, hz: 0.025, yaw: Math.atan2(-(l.bz - l.az), l.bx - l.ax), y0: -1, y1: l.h }) // open doors are there too
  soft.length = 0; for (const p of [...home.items, ...work]) { const f = furn(p); if (f.kind === 'small' && !p.p && p.y < 0.05 && f.size[1] > 0.12 && !home.lifted.has(p.u)) { add({ kind: 'circle', x: p.x, z: p.z, r: Math.min(f.size[0], f.size[2]) / 2, y0: -1, y1: f.size[1] }, p.u); continue } if (f.kind !== 'floor' || p.p || home.lifted.has(p.u)) continue; const e = ext(p), h = f.fire && f.size[1] > 3 ? 3 : f.size[1]; if (low(f)) { soft.push(p); continue }
    const k = SOLID[f.id] ?? [[0, 0, e.hx - 0.05, e.hz - 0.05]], part = k.length > 1 ? { part: true as const } : {}; for (const q of k) { const [x, z] = toWorld(p, q[0], q[1]); add(q.length === 3 ? { kind: 'circle', x, z, r: q[2], y0: -1, y1: h, ...part } : { kind: 'box', x, z, hx: q[2], hz: q[3], yaw: p.r, y0: -1, y1: h, ...part }, p.u) } }
  // whoever stands there keeps a list of what is near, and takes a new one only after a few steps: a chair just moved must not stay behind unseen
  const near = (home.ctx.player as { near?: Collider[] } | undefined)?.near; if (near && home.ctx.space.id === 'house') { near.length = 0; for (const c of C) near.push(c) }
}
// ---------------------------------------------------------------- keeping it all in step
export function refresh(all = false) { if (home.dirty.size) { const ids = [...home.dirty]; for (const id of all ? ids : ids.slice(0, 1)) { rebuild(id); home.dirty.delete(id) } } if (home.relight && !home.dirty.size) { home.relight = false; home.rev++; const { tContact } = HUref; bakeLamps(glows()); tContact.value = contacts(); colliders() } }
import { HU as HUref } from './mats.ts'
import { SOLID } from './solids.ts'
import { standing } from './leaves.ts'
export function openZone(z: ZoneId) { setZone(z); buildAir(); for (const [id, g] of home.shells) g.visible = room(id).zone === z; for (const [k, b] of batches) b.g.visible = room(k.split('|')[0] as RoomId).zone === z; home.relight = true }
export function own(id: RoomId) { owned.add(id); planChanged(); const near = new Set<RoomId>([id]); for (const o of OPENINGS) if (o.b === id) near.add(o.a); else if (o.a === id && o.b && owned.has(o.b)) near.add(o.b); if (home.ready) { near.forEach(shell); openZone(zoneNow()) } }
// ---------------------------------------------------------------- arranging
export const put = (id: string, rm: RoomId, x: number, z: number, deg = 0, o: Partial<Placed> = {}) => { const p: Placed = { u: home.next++, id, room: rm, x, y: FURN.get(id)!.kind === 'ceiling' ? Math.min(3.25, ceilAt(room(rm), z, x)) : 0, z, r: deg * Math.PI / 180, ...o }; home.items.push(p); return p }
export const on = (par: Placed, id: string, lx: number, lz: number, deg = 0, top = 0, o: Partial<Placed> = {}) => { const t = furn(par).tops![top], [x, z] = toWorld(par, (t.x ?? 0) + lx, (t.z ?? 0) + lz); return put(id, par.room, x, z, deg + par.r * 180 / Math.PI, { y: par.y + t.y, p: par.u, ...o }) }
export const hang = (id: string, rm: RoomId, s: Side, c: number, y: number, o: Partial<Placed> = {}) => { const r = room(rm), ns = s === 'n' || s === 's'; return put(id, rm, ns ? c : s === 'w' ? r.x0 : r.x1, ns ? (s === 'n' ? r.z0 : r.z1) : c, SIDES[s].yaw * 180 / Math.PI, { y, side: s, ...o }) }
export const onFace = (par: Placed, id: string, lx: number, y: number, o: Partial<Placed> = {}) => { const [x, z] = toWorld(par, lx, furn(par).face!.z); return put(id, par.room, x, z, par.r * 180 / Math.PI, { y, p: par.u, ...o }) }
export const drapeWin = (id: string, win: string, o: Partial<Placed> = {}) => { const w = OPENINGS.find(q => q.id === win)!, p = hang(id, w.a, w.side, w.c, 0, { win, ...o }); return p }
export { roomAt, OPP, M, flameMat }
export const isArt = (d: ItemDef) => FURN.get(d.id)?.group === 'Paintings'
/** Move to another of the four houses. Rooms stay put, so the furniture does too. */
export function restyle(id: StyleId, looks = true) { applyStyle(id); if (id === 'bramble') owned.delete('terrace'); else owned.add('terrace'); planChanged(); if (looks) { const c = home.looks.cafe; home.looks = structuredClone(style.looks); if (c) home.looks.cafe = c } }
export { STYLES, style, type StyleId }
