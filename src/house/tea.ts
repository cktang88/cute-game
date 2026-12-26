/** The kettle, and a chair for whoever it calls in. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { local, type Placed, furn, home, kids, model, toWorld } from './home.ts'
import { perch } from '../critters/perch.ts'
import { settings } from '../core/settings.ts'
import { room, roomAt } from './plan.ts'
import { findSpot } from './place.ts'
import { sampleAt, state, sun, sunCol } from './light.ts'
export interface Seat { x: number; /** height of the seat */ y: number; z: number; yaw: number }
interface Spot extends Seat { u: number }
let ctx: Ctx
// ---------------------------------------------------------------- the kettle
/** Seconds to the whistle, and how long it lasts: Ansel's, from the shared sounds. */
const HEAT = 5.2, BLOW = 4.5
interface Boil { u: number; t: number; /** seconds it goes on steaming once off the boil */ rest: number; sung: boolean }
const boils: Boil[] = [], hooks: ((at: { x: number; y: number; z: number }) => boolean)[] = []
/** Called each time a kettle comes to the whistle. Return true to take the moment: nothing else is said, and it steams on for a good while. */
export const onKettle = (f: (at: { x: number; y: number; z: number }) => boolean) => { hooks.push(f) }
export const boiling = (u: number) => boils.some(b => b.u === u && b.t < HEAT + BLOW)
export function putOn(p: Placed) { const i = boils.findIndex(b => b.u === p.u); if (i >= 0) boils.splice(i, 1); boils.push({ u: p.u, t: 0, rest: 16, sung: false }); ctx.audio.play('craft', { pitch: 1.7, volume: 0.35 }) }
const spout = (p: Placed) => { const k = furn(p).k ?? 1, [x, z] = toWorld(p, 0.16 * k, 0); return { x, y: p.y + 0.15 * k, z } }
const mouth = new THREE.Vector3(), LINES = ['Tea. The answer, regardless of the question.', 'It whistles. Slightly flat.', 'A cup for you and a cup for the thinking.']
// ---------------------------------------------------------------- steam, lit by whatever light there is
const N = 90, pos = new Float32Array(N * 3).fill(-99), vel = new Float32Array(N * 3), age = new Float32Array(N).fill(1), life = new Float32Array(N).fill(1), size = new Float32Array(N), geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('aT', new THREE.BufferAttribute(age, 1)).setAttribute('aS', new THREE.BufferAttribute(size, 1)); let slot = 0
const U = { uC: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uSun: { value: sun } }
const steam = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: `attribute float aT,aS; varying float t,b; uniform vec3 uSun; void main(){ t=aT; vec4 w=modelMatrix*vec4(position,1.),m=viewMatrix*w; vec3 v=normalize(cameraPosition-w.xyz); b=pow(max(0.,dot(-v,uSun)),2.); gl_Position=projectionMatrix*m; gl_PointSize=aS*(.35+1.65*sqrt(aT))*projectionMatrix[1][1]*500./-m.z; }`, fragmentShader: `uniform vec3 uC,uSunC; varying float t,b; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),1.6)*smoothstep(0.,.1,t)*pow(1.-t,1.4); gl_FragColor=vec4(uC+uSunC*(.25+b),a*.34);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); steam.frustumCulled = false; steam.renderOrder = 8; steam.visible = false; steam.name = 'steam'
function blow(x: number, y: number, z: number, vx: number, vy: number, vz: number, l: number, s: number) { const k = slot = (slot + 1) % N, j = () => Math.random() - 0.5; pos[k * 3] = x + j() * 0.012; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z + j() * 0.012; vel[k * 3] = vx + j() * 0.05; vel[k * 3 + 1] = vy * (0.85 + Math.random() * 0.3); vel[k * 3 + 2] = vz + j() * 0.05; age[k] = 0; life[k] = l * (0.75 + Math.random() * 0.5); size[k] = s * (0.8 + Math.random() * 0.4) }
let owed = 0, live = 0
/** Anything else that steams, such as a bath. */
export const warm: { x: number; y: number; z: number; t: number; /** how wide the steam rises; a bath's width if left out */ w?: number }[] = []
function drift(dt: number) {
  let src: { x: number; y: number; z: number } | null = null; owed += dt
  const puff = owed > 1 / 24; if (puff) owed %= 1 / 24
  for (let i = boils.length - 1; i >= 0; i--) {
    const b = boils[i], p = home.items.find(q => q.u === b.u); b.t += dt; if (!p || home.lifted.has(p.u) || b.t > HEAT + BLOW + b.rest) { boils.splice(i, 1); continue }
    const at = spout(p); src = at; if (!b.sung && b.t > HEAT) { b.sung = true; ctx.audio.play('kettle', { at: mouth.set(at.x, at.y, at.z) }); let took = false; for (const h of hooks) took = h(at) || took; if (took) b.rest = 110; else setTimeout(() => { if (ctx.space.id === 'house') ctx.ui.toast(LINES[Math.floor(Math.random() * LINES.length)]) }, 1500) }
    if (!puff) continue; const c = Math.cos(p.r), s = Math.sin(p.r), jet = b.t > HEAT && b.t < HEAT + BLOW
    if (jet) blow(at.x, at.y, at.z, c * 0.5, 0.62, -s * 0.5, 1.7, 0.16); else if (Math.random() < (b.t < HEAT ? 0.06 + 0.4 * (b.t / HEAT) ** 2 : 0.34 * Math.min(1, (HEAT + BLOW + b.rest - b.t) / 8))) blow(at.x, at.y, at.z, c * 0.05, 0.2, -s * 0.05, 2.9, 0.1)
  }
  for (let i = warm.length - 1; i >= 0; i--) { const q = warm[i]; q.t -= dt; if (q.t <= 0) { warm.splice(i, 1); continue } src = q; if (puff && Math.random() < 0.3) blow(q.x + (Math.random() - 0.5) * (q.w ?? 0.7), q.y, q.z + (Math.random() - 0.5) * (q.w ?? 0.4), 0, 0.16, 0, 3, q.w ? 0.12 : 0.2) }
  if (src) { live = 4; if (puff) { sampleAt(src.x, src.y + 0.3, src.z, U.uC.value); U.uC.value.multiplyScalar(0.5).addScalar(0.04); U.uSunC.value.copy(sunCol).multiplyScalar(state.day * (0.25 + 0.55 * state.golden)) } }
  live -= dt; steam.visible = live > 0; if (!steam.visible) return
  for (let k = 0; k < N; k++) if (age[k] < 1) { age[k] = Math.min(1, age[k] + dt / life[k]); const q = k * 3, w = ctx.time * 1.4 + pos[q + 1] * 5; vel[q] += (Math.sin(w + k) * 0.05 - vel[q]) * Math.min(1, dt * 1.7); vel[q + 2] += (Math.cos(w * 0.8 + k * 2) * 0.05 - vel[q + 2]) * Math.min(1, dt * 1.7); vel[q + 1] += (0.17 - vel[q + 1]) * Math.min(1, dt * 1.4); for (let a = 0; a < 3; a++) pos[q + a] += vel[q + a] * dt } else pos[k * 3 + 1] = -99
  geo.attributes.position.needsUpdate = geo.attributes.aT.needsUpdate = geo.attributes.aS.needsUpdate = true
}
// ---------------------------------------------------------------- somewhere to sit
/** Seats without a back have no front of their own: a stool turns any way, a bench only to its other side. */
const ROUND = new Set(['milking-stool', 'pouffe', 'floor-cushion', 'studio-stool', 'stump-stool']), LONG = new Set(['hall-bench', 'log-bench', 'blanket-chest']), worked = (p: Placed) => { const f = furn(p); return f.kind === 'floor' && !f.seats?.length && !f.bed && (f.group === 'Tables' || f.use === 'piano' || f.use === 'bench' || p.id === 'easel') }
/** Which way to face on a seat: as it was built, or on one without a back towards the table, or else towards the open room. */
export function seatWay(p: Placed, s: { x: number; z: number; yaw?: number }): number {
  const yaw = p.r + (s.yaw ?? 0), round = ROUND.has(p.id); if (!round && !LONG.has(p.id)) return yaw; const [x, z] = toWorld(p, s.x, s.z); let to = NaN, bd = 0.85
  for (const t of home.items) if (t.room === p.room && t.u !== p.u && !home.lifted.has(t.u) && worked(t)) { const f = furn(t), [lx, lz] = local(t, x, z), hx = f.size[0] / 2, hz = f.size[2] / 2, nx = Math.max(-hx, Math.min(hx, lx)), nz = Math.max(-hz, Math.min(hz, lz)), d = Math.hypot(lx - nx, lz - nz); if (d > bd) continue; const [wx, wz] = d < 0.05 ? [t.x, t.z] : toWorld(t, nx, nz); bd = d; to = Math.atan2(wx - x, wz - z) }
  if (!Number.isNaN(to)) return round ? to : Math.cos(to - yaw) < -0.3 ? yaw + Math.PI : yaw
  const half = round ? 0.3 : furn(p).size[2] / 2 + 0.08, own = (c: { x: number; z: number }) => Math.hypot(c.x - p.x, c.z - p.z) < 0.03, open = (a: number) => { for (let q = half; q < 1.25; q += 0.12) { const X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q; if (!roomAt(X, Z, 0.05)) return q; for (const c of ctx.spaces.house.colliders) { if ((c.y0 ?? 0) > 0.8 || own(c)) continue; if (c.kind === 'circle') { if (Math.hypot(X - c.x, Z - c.z) < c.r) return q; continue } const k = Math.cos(c.yaw ?? 0), n = Math.sin(c.yaw ?? 0), dx = X - c.x, dz = Z - c.z; if (Math.abs(dx * k - dz * n) < c.hx && Math.abs(dx * n + dz * k) < c.hz) return q } } return 1.25 }
  let best = yaw, bo = open(yaw); if (bo > 0.75) return yaw; for (const a of round ? [1, -1, 2, -2, 3, -3, 4].map(k => k * Math.PI / 4) : [Math.PI]) { const o = open(yaw + a); if (o > bo + 0.05) { bo = o; best = yaw + a } } return best
}
const seatsOf = (p: Placed): Spot[] => (furn(p).seats ?? []).map(s => { const q = seatFor(p, s, 1); return { ...q, u: p.u } })
/** Where somebody of that size really sits on it: on the cushion as it is, and clear of the back (critters/perch.ts). */
export function seatFor(p: Placed, s: { x: number; y: number; z: number; yaw?: number }, size: number, tail = 0): Seat { const yaw = seatWay(p, s), q = perch(`${p.id}|${(yaw - p.r).toFixed(2)}`, model(p), { ...s, yaw: yaw - p.r }, size, tail), [x, z] = toWorld(p, q.x, q.z); return { x, y: p.y + q.y, z, yaw } }
/** Free seats in the kitchen, the best for company first: at a table, with another chair by it. */
function free(): Spot[] {
  const P = ctx.player.position, K = home.items.filter(p => p.room === 'kitchen' && !home.lifted.has(p.u)), all = K.filter(p => furn(p).seats?.length && !furn(p).bed && furn(p).use !== 'bath' && !kids(p.u).length).flatMap(seatsOf).filter(s => s.y > 0.2 && s.y < 0.8 && Math.hypot(s.x - P.x, s.z - P.z) > 0.45)
  const tables = K.filter(p => furn(p).kind === 'floor' && !furn(p).seats && furn(p).tops?.some(t => t.y > 0.55 && t.y < 0.95 && Math.min(t.hx, t.hz) > 0.3)), at = (s: Seat) => tables.find(t => { const dx = t.x - s.x, dz = t.z - s.z, d = Math.hypot(dx, dz), f = furn(t); return d < Math.max(f.size[0], f.size[2]) / 2 + 0.75 && (dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)) / d > 0.5 }), T = all.map(at)
  const score = (i: number) => (T[i] ? 2 : 0) + (T[i] && T.some((t, j) => j !== i && t === T[i]) ? 2 : 0) - Math.abs(all[i].y - 0.45); return all.map((s, i) => ({ s, k: score(i) })).sort((a, b) => b.k - a.k).map(q => q.s)
}
const bare = ({ x, y, z, yaw }: Seat): Seat => ({ x, y, z, yaw })
/** The chair a guest would take, or null when the kitchen has none. Nothing is reserved. */
export const guestSeat = (): Seat | null => { const s = free()[0]; return s ? bare(s) : null }
let held: { u: number; seat: Seat; stool: THREE.Object3D | null } | null = null
/** Somebody is on this one. */
export const taken = (u: number) => held?.u === u
export const guestHere = () => !!held
/** Give a guest a seat and keep it for them until `guestLeft`. With no chair in the kitchen they bring a stool. `yours` is the nearest seat left for you, across the table or round the corner of it when there is one. */
export function seatGuest(): { seat: Seat; yours: Seat | null; stool: boolean } | null {
  guestLeft(); let s: Spot | null = free()[0] ?? null, g: THREE.Object3D | null = null
  if (!s) { const r = room('kitchen'), pot = home.items.find(p => p.room === 'kitchen' && furn(p).use === 'kettle'), p: Placed = { u: -50, id: 'milking-stool', room: 'kitchen', x: 0, y: 0, z: 0, r: 0 }, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, P = ctx.player.position, near = roomAt(P.x, P.z)?.id === 'kitchen'
    if (!findSpot(p, pot ? (pot.x + cx) / 2 : cx, pot ? (pot.z + cz) / 2 : cz)) return null; p.r = Math.atan2((near ? P.x : cx) - p.x, (near ? P.z : cz) - p.z); s = seatsOf(p)[0]; s.yaw = p.r; g = model(p); g.traverse(o => { o.castShadow = true }); home.scene.add(g) }
  held = { u: s.u, seat: bare(s), stool: g }; home.rev++; const far = (q: Seat) => Math.hypot(q.x - s!.x, q.z - s!.z) + (Math.cos(q.yaw - s!.yaw) > 0.6 ? 2 : 0), yours = free().filter(q => q.u !== s!.u).sort((a, b) => far(a) - far(b))[0]; return { seat: held.seat, yours: yours ? bare(yours) : null, stool: !!g }
}
export function guestLeft() { if (!held) return; if (held.stool) home.scene.remove(held.stool); held = null; home.rev++ }
/** The house has changed round somebody who was sitting in it: they get up and sit down again in the new kitchen. */
export function moveGuest() { const g = home.scene.getObjectByName('shop:guest'), k = home.scene.getObjectByName('shop:cushions'); if (!g) return; const old = held?.seat, was = g.position.clone(), q = seatGuest(); if (!old || !q) return; for (const o of [g, k]) if (o) { o.position.set(q.seat.x, o.position.y - old.y + q.seat.y, q.seat.z); o.rotation.y = q.seat.yaw } for (const i of ctx.interactables) if (i.space === 'house' && i.position.distanceTo(was) < 0.02) i.position.copy(g.position) }
// ---------------------------------------------------------------- the afternoon goes
let dusk = 0, from = 0; const SUNSET = 17.4
/** Let the day run on to early evening, sun and all, in a few seconds. After dark, and in the evening already, it does nothing. */
export function eveningFalls(seconds = 7) { const h = ctx.clock.hour; if (h < 5 || h >= SUNSET) return; if (settings.reducedMotion) { ctx.clock.hour = SUNSET; return } from = h; dusk = 1e-4; span = seconds }
let span = 7
export function teaUpdate(dt: number) { drift(dt); if (dusk > 0) { dusk = Math.min(1, dusk + dt / span); ctx.clock.hour = Math.max(ctx.clock.hour, from + (SUNSET - from) * dusk * dusk * (3 - 2 * dusk)); if (dusk >= 1) dusk = 0 } }
export function teaSetup(c: Ctx) { ctx = c; home.scene.add(steam); c.events.on('space', () => { boils.length = 0; warm.length = 0; if (dusk) { ctx.clock.hour = Math.max(ctx.clock.hour, SUNSET); dusk = 0 } if (c.space.id !== 'house') guestLeft() }); (globalThis as any).__tea = { onKettle, putOn, seatGuest, guestLeft, guestSeat, eveningFalls, guestHere } }
