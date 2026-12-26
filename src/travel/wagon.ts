/**
 * The wagon. It goes about the valley by itself from six to eleven, comes when a bell by the road is rung, and takes you to any place you have found.
 * You sit in front and look around; "Doze" skips to the end. It stops for whoever is in the way.
 */
import { settings } from '../core/settings.ts'
import * as THREE from 'three'
import type { Carry, Collider, Ctx, Held } from '../core/types.ts'
import { quiet } from '../core/interact.ts'
import { owe } from '../gather/fx.ts'
import { social } from '../critters/rig.ts'
import type { Player } from '../critters/player.ts'
import { glows } from '../explore/fx.ts'
import { type Lamp, lamp } from '../explore/kit.ts'
import { uncover } from '../explore/map.ts'
import { state } from '../explore/state.ts'
import { bar } from '../play/bar.ts'
import { needed, bodies, release, type Body } from '../shop/folk.ts'
import { bubble, hush, saying } from '../shop/bubble.ts'
import { heightAt } from '../world/layout.ts'
import { look } from '../critters/input.ts'
import { leads } from '../core/leads.ts'
import { LINES, WHAT } from './lines.ts'
import { BASE, HITCH, makeWagon, SEAT, type Puller, type Wagon } from './model.ts'
import { makeCapybara } from './capybara.ts'
import { AHEAD, lensAt, plan, type Path } from './lens.ts'
import { along, nearest, nodes, reach, stops, track, type Stop, type Track } from './road.ts'

type Mode = /** out of sight, or asleep */ 'away' | /** about its own business */ 'roam' | /** somebody rang */ 'come' | /** standing at a stop */ 'wait' | /** somebody is climbing up */ 'board' | /** seated, nowhere chosen yet */ 'seated' | 'ride' | /** pulling up, to let you off */ 'halt' | /** climbing down */ 'down'
export const w = { mode: 'away' as Mode, s: 0, v: 0, t: 0, x: 0, y: 0, z: 0, yaw: 0, aboard: false, at: null as Stop | null, to: null as Stop | null, rides: 0, met: false, /** the player has rung for it: it also stands at stops on its own round, and fetches the barrow */ rang: false }
const OPEN = 6, SHUT = 23, FAST = 5.6, EASY = 3.4, HOP = 0.95, TAU = Math.PI * 2, sm = THREE.MathUtils.smoothstep, cl = THREE.MathUtils.clamp, wrap = (a: number) => a - Math.round(a / TAU) * TAU
const TEST = new URLSearchParams(location.search).has('test')
let W: Wagon, pull: Puller, T: Track | null = null, ctx: Ctx, glow: ReturnType<typeof glows>, halos: Lamp[] = [], bellT = 0, waitT = 0, stuck = 0, roamT = 4, sayT = 0, said = 0, hopFrom = new THREE.Vector3(), side = 1, jolt = 0, lookT = 0, blocked = false, solidOn = false, cam0 = [4.6, 0.26], paid = 0, turnV = 0
let guest: Body | null = null, guestSaid = false; const guestAt = new THREE.Vector3(), chat = (b: Body, t: string) => bubble(ctx, 'rider', () => guestAt.set(b.pos.x, b.pos.y + 1.25, b.pos.z), t); const PLACE = new THREE.Vector3()
const A = { x: 0, y: 0, z: 0 }, B = { x: 0, y: 0, z: 0 }, C = { x: 0, y: 0, z: 0 }, seat = new THREE.Vector3(), head = new THREE.Vector3(), tmp = new THREE.Vector3(), near = new THREE.Vector3(), M = new THREE.Matrix4(), fr = new THREE.Frustum(), ball = new THREE.Sphere(new THREE.Vector3(), 3)
const solid: Collider[] = [{ kind: 'box', x: 0, z: 0, hx: 0.95, hz: 1.85, yaw: 0, y0: 0, y1: 3, noClimb: true }, /* the animal, and its head */ { kind: 'box', x: 0, z: 0, hx: 0.58, hz: 0.98, yaw: 0, y0: 0, y1: 2, noClimb: true }, { kind: 'circle', x: 0, z: 0, r: 0.46, y0: 0, y1: 2, noClimb: true }]
export const open = () => ctx.clock.hour >= OPEN && ctx.clock.hour < SHUT
const speak = (t: string, sec = 0) => { bubble(ctx, 'wagon', () => head, t, sec); pull.talk(true); sayT = 1.2 + t.length * 0.05 }
const pick = (l: readonly string[]) => l[said++ % l.length]

/** Would it be seen, standing there? */
function seen(x: number, y: number, z: number) {
  const c = ctx.cam.camera, p = c.position, d = Math.hypot(x - p.x, z - p.z); if (d > 150) return false; if (d < 16) return true
  c.updateMatrixWorld(); fr.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); ball.center.set(x, y + 1.5, z); if (!fr.intersectsSphere(ball)) return false
  for (let i = 1; i < 16; i++) { const k = i / 16, X = p.x + (x - p.x) * k, Z = p.z + (z - p.z) * k; if (heightAt(X, Z) > p.y + (y + 2.4 - p.y) * k) return false } return true
}
function start(t: Track, s: number) { T = t; w.s = s; w.v = 0; stuck = 0; place(0) }
/** Somebody rang. It sets out from behind the nearest bend, or from where it is if that can be seen. */
export function call(s: Stop) {
  if (w.mode === 'wait' && w.at === s || w.aboard) return; if (s !== stops[0]) kept = false; const { d } = reach(s.node); let best = -1, bs = 1e9
  if (w.mode !== 'away' && w.mode !== 'come' && seen(w.x, w.y, w.z)) { const n = nearest(w.x, w.z); if (d[n] < 95 && d[n] > 6) best = n }
  if (best < 0) for (let i = 0; i < nodes.length; i += 2) { const m = d[i]; if (m < 34 || m > 90) continue; const n = nodes[i], q = ctx.player.position, y = heightAt(n.x, n.z), far = Math.hypot(n.x - q.x, n.z - q.z), sc = Math.abs(m - 50) + (far < 26 ? 60 : 0) + (seen(n.x, y, n.z) ? 200 - far : 0); if (sc < bs) { bs = sc; best = i } }
  const t = best < 0 ? null : track(ctx, best, s.node); if (!t) return; w.to = s; w.at = null; w.mode = 'come'; start(t, t.s0)
}
/** Its own rounds: from stop to stop, by preference past you, and only ever setting out where nobody looks. */
function roam() {
  const P = ctx.player.position, c = stops.filter(s => { const d = Math.hypot(s.x - P.x, s.z - P.z); return d > 45 && d < 260 && !seen(s.x, heightAt(s.x, s.z), s.z) }); if (!c.length) return
  const a = c[Math.floor(Math.random() * c.length)], rest = stops.filter(s => s !== a && Math.hypot(s.x - a.x, s.z - a.z) > 60), b = rest[Math.floor(Math.random() * rest.length)], t = track(ctx, a.node, b.node); if (!t) return
  w.mode = 'roam'; w.to = b; w.at = null; start(t, t.s0); if (!guest && Math.random() < 0.65) take()
}
/** A neighbour on an errand rides along: one who is outside, free, and not looked at. */
function take() {
  const P = ctx.player.position, who = leads.now?.who, c = bodies.filter(b => !b.inside && !b.busy && !b.wait && !needed.has(b.v.id) && b.v.name !== who && Math.hypot(b.pos.x - P.x, b.pos.z - P.z) > 40 && !seen(b.pos.x, b.pos.y, b.pos.z)); if (!c.length) return
  guest = c[Math.floor(Math.random() * c.length)]; guestSaid = false; guest.busy = 'cafe'; guest.path = []; guest.there = true; guest.look = null; guest.dest = { x: w.x, z: w.z, yaw: w.yaw, seat: 0.01 }
}
/** They climb down on the other side and go on with their day. */
function drop() { const b = guest; if (!b) return; guest = null; { const o = (w.aboard || w.mode === 'down' ? -side : -1) * 1.8; b.pos.set(w.x + Math.cos(w.yaw) * o - Math.sin(w.yaw) * 0.9, 0, w.z - Math.sin(w.yaw) * o - Math.cos(w.yaw) * 0.9) }; b.pos.y = ctx.spaces.world.groundAt(b.pos.x, b.pos.z, w.y + 0.5); if (w.aboard) chat(b, pick(LINES.bye)); if (b.busy === 'cafe') release(ctx, b) }
/** Nobody stands in the wagon, whether it moves or not. */
function carryGuest() { const b = guest; if (!b) return; if (b.busy !== 'cafe') { guest = null; return } PLACE.set(-SEAT[0] - 0.05, SEAT[1], SEAT[2]).applyMatrix4(W.root.matrixWorld); b.pos.copy(PLACE); b.dest.x = PLACE.x; b.dest.z = PLACE.z; b.dest.yaw = b.yaw = w.yaw; b.there = true; if (b.rig) { b.rig.root.position.copy(PLACE); b.rig.root.rotation.y = w.yaw } }

/** What is left of the fare belongs to whoever paid, until the road is driven: getting off, going home by umbrella or closing the page all give it back. */
let unpaid: ((part?: number) => void) | null = null
function change() { const back = paid && T && w.mode === 'ride' ? Math.round(paid * Math.max(0, T.s1 - w.s) / Math.max(1, T.s1 - T.s0)) : 0; paid = 0; unpaid?.(); unpaid = null; if (back > 0) ctx.inventory.petals += back; return back }

/** Kept at the gate for the market barrow (gather). Whoever wants to ride has it all the same. */
let kept = false, keptT = 0
export function fetchBarrow(on: boolean): boolean {
  if (!on) { if (kept) { kept = false; waitT = 0 } return true }
  const home = stops[0]; if (kept) return true; if (!W || !open() || w.aboard || w.mode === 'come' || w.mode === 'halt' || ctx.space.id !== 'world') return false
  if (w.mode === 'wait' && w.at !== home && Math.hypot(ctx.player.position.x - w.x, ctx.player.position.z - w.z) < 30) return false // it was rung for
  if (!(w.mode === 'wait' && w.at === home)) { call(home); if ((w.mode as Mode) !== 'come' || w.to !== home) return false } kept = true; keptT = 0; return true
}
/** Where the barrow is lifted in, behind the wagon, once it stands at the gate; null until then. */
export const barrowSpot = () => kept && w.mode === 'wait' && w.at === stops[0] ? { x: w.x - Math.sin(w.yaw) * (BASE + 1.9), z: w.z - Math.cos(w.yaw) * (BASE + 1.9), yaw: w.yaw } : null

export const price = (a: Stop | null, b: Stop) => b.id === 'home' ? 0 : a ? 4 + Math.round(Math.hypot(a.x - b.x, a.z - b.z) / 50) : 5
const flower = () => ctx.inventory.all().find(i => ctx.items.get(i.id).category === 'flower' && ctx.items.get(i.id).rarity < 2)?.id ?? null
function board() {
  const P = ctx.player.position; kept = false; w.mode = 'board'; w.t = 0; w.aboard = true; hopFrom.copy(P); cam0 = [ctx.cam.distance, ctx.cam.pitch]; const r = Math.sin(w.yaw + Math.PI / 2) * (P.x - w.x) + Math.cos(w.yaw + Math.PI / 2) * (P.z - w.z); side = r > 0 ? 1 : -1
  quiet.hides = () => true; ctx.player.carry(ride()); (ctx.player as Player).rig.climb(0.62); ctx.audio.play('scramble', { at: P }); solids(false)
}
/** What holds the player, from the first step to the last. */
function ride(): Carry {
  let yaw = ctx.player.yaw; const turn = (a: number, dt: number, k: number) => { yaw = wrap(yaw + wrap(a - yaw) * (1 - Math.exp(-dt * k))) }
  const c: Carry = { speed: 0, off() { change(); w.aboard = false; ctx.cam.focus(null); quiet.hides = null; bar(ctx, null); ctx.cam.distance = cam0[0]; ctx.cam.pitch = cam0[1]; if (w.mode === 'board' || w.mode === 'seated' || w.mode === 'halt' || w.mode === 'down') { w.mode = 'wait'; waitT = 0 } else if (w.mode === 'ride') w.mode = 'roam' }, at(dt, p) {
    if (w.mode === 'board') {
      w.t += dt; const k = Math.min(1, w.t / HOP), e = sm(k, 0.05, 0.9); p.lerpVectors(hopFrom, seat, e); p.y += Math.sin(Math.PI * k) * 0.45; turn(w.yaw, dt, 9)
      if (k >= 1) { c.sit = true; w.mode = 'seated'; w.t = 0; jolt = 0.7; ctx.cam.distance = 7.4; ctx.cam.pitch = 0.2; around(); goalYaw = choose(7.4, ctx.cam.yaw); pickT = 1.5; dolly = 5; ctx.audio.play('land', { at: p, volume: 0.25 }); if (!w.met) { w.met = true; speak(LINES.first) } else speak(pick(LINES.where)); setTimeout(() => { if (!ctx.ui.openPanel) where() }, TEST ? 0 : 450) }
      return yaw
    }
    if (w.mode === 'down') {
      w.t += dt; const k = Math.min(1, w.t / 0.8); c.sit = false; p.lerpVectors(hopFrom, near, sm(k, 0, 0.95)); p.y += Math.sin(Math.PI * k) * 0.4; turn(w.yaw + side * Math.PI / 2, dt, 10); ctx.cam.yaw += wrap(outYaw - ctx.cam.yaw) * (1 - Math.exp(-dt * 4.5)) // the lens goes to the open side
      if (k >= 1) { ctx.player.position.copy(near); ctx.player.yaw = yaw; w.mode = 'wait'; waitT = 0; w.aboard = false; ctx.player.carry(null); ctx.audio.play('land', { at: p, volume: 0.35 }) } return yaw
    }
    p.copy(seat); turn(w.yaw, dt, 14); c.kick = 0.35 + 0.25 * Math.sin(ctx.time * 1.7); return yaw
  } }
  return c
}
/** Level, free ground beside it to step down to: the side of the bell post first. */
function landing() {
  const S = ctx.spaces.world; let bs = 1e9; for (const s of [1, -1]) for (const f of [0.2, -0.8, 1.2, 2.4]) for (const o of [1.75, 2.2, 2.8]) {
    const X = w.x + Math.cos(w.yaw) * o * s + Math.sin(w.yaw) * f, Z = w.z - Math.sin(w.yaw) * o * s + Math.cos(w.yaw) * f, y = S.groundAt(X, Z, w.y + 0.5); let sc = Math.abs(y - w.y) * 4 + o + Math.abs(f) * 0.2 + (S.waterAt(X, Z) > y ? 50 : 0) + (w.at ? Math.max(0, 1.7 - Math.hypot(X - w.at.px, Z - w.at.pz)) * 1.5 : 0)
    for (const c of S.colliders) { if (solid.includes(c)) continue; const dx = c.x - X, dz = c.z - Z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9 || (c.y1 ?? 60) < y + 0.2) continue; const d = c.kind === 'circle' ? Math.hypot(dx, dz) - c.r : Math.hypot(Math.max(0, Math.abs(dx * Math.cos(c.yaw ?? 0) - dz * Math.sin(c.yaw ?? 0)) - c.hx), Math.max(0, Math.abs(dx * Math.sin(c.yaw ?? 0) + dz * Math.cos(c.yaw ?? 0)) - c.hz)); if (d < 0.45) sc += 30 }
    if (sc < bs) { bs = sc; near.set(X, y, Z); side = s } }
}
/** Does anything built stand between this spot and a lens that far back? Awnings and signs have no colliders, so this one looks at the things themselves; once, while climbing down. */
const RAY = new THREE.Raycaster(), RD = new THREE.Vector3(), RO = new THREE.Vector3()
function clear(p: THREE.Vector3, yaw: number, L: number) { return sees(p, yaw, L, 0.12) && sees(p, yaw, L, 0.32) }
function sees(p: THREE.Vector3, yaw: number, L: number, pitch: number) {
  const q = Math.sin(pitch); RO.set(p.x, p.y + 0.9, p.z); RD.set(Math.sin(yaw), q, Math.cos(yaw)).normalize(); RAY.set(RO, RD); RAY.near = 0.5; RAY.far = L + 0.6
  for (const o of ctx.spaces.world.scene.children) { if (!o.visible || o === W.root || /^(terrain|backdrop|flora|far|crags|sky|grass|wagon)/i.test(o.name)) continue
    let hit = false; o.traverseVisible(c => { const m = c as THREE.Mesh; if (hit || !m.isMesh || (m as any).isInstancedMesh || !m.geometry.index && !m.geometry.attributes.position) return; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); SPH.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld); if (!RAY.ray.intersectsSphere(SPH) || SPH.center.distanceTo(RO) - SPH.radius > L) return; const mt = m.material as THREE.Material; if (Array.isArray(mt) || mt.transparent || (m as any).isSkinnedMesh) return; PROBE.geometry = g; PROBE.matrixWorld.copy(m.matrixWorld); hit = RAY.intersectObject(PROBE, false).length > 0 }); if (hit) return false }
  return true
}
const SPH = new THREE.Sphere(), PROBE = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })) // cloth seen from below counts too
function getOff() { landing(); hopFrom.copy(ctx.player.position); w.mode = 'down'; w.t = 0; ctx.cam.focus(null); { around(); let bs = 9; for (const o of [0.5, -0.5, 0.15, 0.9, -0.9, 1.25, -1.25]) { const a = w.yaw + side * Math.PI / 2 + o, sc = inTheWay(near.x, near.y + 0.5, near.z, a, 4.6) + (clear(near, a, 5.2) ? 0 : 1.5) + Math.abs(o) * 0.2 + (Math.abs(o) < 0.3 ? 0.3 : 0); if (sc < bs) { bs = sc; outYaw = a } } } bar(ctx, []); (ctx.player as Player).rig.climb(0.5) }
/** Where it goes anyway, whether you have been there or not. */
const USUAL = new Set(['home', 'village', 'lavender'])
const known = () => stops.filter(s => s !== w.at && (USUAL.has(s.id) || state.places.has(s.id)))
function where() {
  if (w.mode !== 'seated') return; const e = document.createElement('div'); e.className = 'wagon-to'; e.style.cssText = 'display:flex;flex-direction:column;gap:9px'
  const add = (t: string, what: string, sub: string, f: () => void, main = false) => { const b = document.createElement('button'); b.className = 'btn' + (main ? ' main' : ''); b.type = 'button'; b.style.cssText = 'width:100%;display:flex;justify-content:space-between;gap:16px'; const l = document.createElement('span'), r = document.createElement('span'); l.textContent = t; if (what) { const i = document.createElement('small'); i.textContent = what; i.style.cssText = 'display:block;font-weight:500;opacity:.8;font-size:.86em'; l.append(i) } l.style.textAlign = 'left'; r.textContent = sub; r.style.opacity = '.75'; b.append(l, r); b.onclick = () => { ctx.audio.play('ui-click'); ctx.ui.close('wagon'); f() }; e.append(b) }
  const here = w.at, list = known().map(s => ({ s, c: price(here, s) })).sort((a, b) => a.c - b.c), poor = !flower(), P = ctx.inventory.petals
  for (const { s, c } of list) add(s.id === 'home' ? 'Take me home' : s.name, WHAT[s.id] ?? '', c === 0 ? 'free' : P >= c ? `${c} petals` : poor ? 'on the house' : 'a flower', () => go(s, c), s.id === 'home')
  const p = document.createElement('p'); p.style.margin = '6px 0 0'; p.textContent = known().some(s => !USUAL.has(s.id)) ? 'The usual stops, and every place you have found.' : 'The usual stops. Every place you find is added.'; { const q = leads.now?.spot, m = q && (q.space ?? 'world') === 'world' ? stops.find(s => s !== here && !USUAL.has(s.id) && !state.places.has(s.id) && Math.hypot(s.x - q.x, s.z - q.z) < 45) : null; if (m) p.textContent = `${m.name}: not found yet. ` + p.textContent } p.textContent += ` You have ${P} petals.`; e.append(p); ctx.ui.open({ id: 'wagon', title: 'Where to?', element: e, width: 'narrow' })
}
async function fade(f: () => void) { const e = document.getElementById('fade'), un = ctx.input.lock('wagon'); e?.classList.add('on'); if (!TEST) await new Promise(r => setTimeout(r, 380)); try { f() } finally { e?.classList.remove('on'); un() } }
function go(s: Stop, cost: number) {
  const from = w.at?.node ?? nearest(w.x, w.z), t = track(ctx, from, s.node); if (!t || w.mode !== 'seated') return; paid = 0
  if (cost) { if (ctx.inventory.petals >= cost) { ctx.inventory.petals -= cost; paid = cost; unpaid = owe('petals', cost); ctx.audio.play('coin') } else { const f = flower(); if (f) { ctx.inventory.remove(f, 1); speak(LINES.flower) } else speak(LINES.poor) } }
  void fade(() => { if (w.mode !== 'seated') return; w.to = s; w.at = null; w.mode = 'ride'; w.rides++; hush('wagon'); w.t = 0; lookT = 14; start(t, t.s0); around(); goalYaw = null; swingV = nodV = 0; dolly = ctx.cam.distance = ctx.cam.camera.aspect < 1 ? 8.6 : 7.4; aim = AHEAD; path = plan(t, dolly, FAST / 2, Math.tan(ctx.cam.camera.fov * Math.PI / 360) * ctx.cam.camera.aspect, ctx.spaces.world.colliders, solid); lensAt(path, w.s, LA); ctx.cam.yaw = LA.yaw; ctx.cam.pitch = LA.pitch; if (!saying('wagon')) speak(pick(LINES.off)) })
}
/** Asleep on the cushions: the rest of the way is behind you. */
export function doze() {
  if (w.mode !== 'ride' || !T) return; void fade(() => { if (w.mode !== 'ride' || !T) return; for (let s = w.s; s < T.s1; s += 14) { along(T, s, A); uncover(A.x, A.z, 24) } state.rev++; ctx.clock.hour += Math.max(0, T.s1 - w.s) / FAST * 24 / ctx.clock.dayLength; w.s = T.s1; w.v = 0; place(0); speak(pick(LINES.wake)) })
}

/** The lens on a ride: level with whoever sits there, from the side, and it moves over in good time for a trunk or a wall. The mouse always has the last word. */
const cam = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 50, soft: 0 }, wide: Collider[] = [], P2 = { x: 0, y: 0, z: 0 }; let goalYaw: number | null = null, pickT = 0
function inTheWay(x: number, y: number, z: number, yaw: number, L: number) { // 0 nothing .. 1 a wall right before the lens
  const dx = Math.sin(yaw), dz = Math.cos(yaw); let bad = 0
  for (const c of wide) { const X = c.x - x, Z = c.z - z, s = X * dx + Z * dz, R = c.kind === 'circle' ? c.r : Math.min(c.hx, c.hz) + 0.3 * Math.max(c.hx, c.hz); if (s < 1.4 - R || s > L + R + 0.7 || (c.y1 ?? 60) < y + 0.2) continue; const off = Math.abs(X * dz - Z * dx) - R; if (off < 0.55) bad = Math.max(bad, s > L - R - 0.9 ? 1 : 0.7) }
  for (let s = 2; s <= L; s += 1.5) if (heightAt(x + dx * s, z + dz * s) > y + 0.3 + s * 0.16) bad = Math.max(bad, 0.8); return bad
}
/** How far back the lens may stand along yaw before something thick comes between. */
function free(x: number, y: number, z: number, yaw: number, L: number) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw), IN = 0.42
  for (const c of wide) {
    const X = x - c.x, Z = z - c.z; if ((c.y1 ?? 60) < y + 0.4 || (c.y0 ?? -60) > y + 2) continue
    if (c.kind === 'circle') { if (c.r < 0.2) continue; const R = c.r + IN, b = X * dx + Z * dz, q = b * b - X * X - Z * Z + R * R; if (q > 0) { const t = -b - Math.sqrt(q); if (t > 0.9 && t < L) L = t } continue }
    const cs = Math.cos(c.yaw ?? 0), sn = Math.sin(c.yaw ?? 0), ox = X * cs - Z * sn, oz = X * sn + Z * cs, ux = dx * cs - dz * sn, uz = dx * sn + dz * cs, HX = c.hx + IN, HZ = c.hz + IN, ax = (-Math.sign(ux || 1) * HX - ox) / (ux || 1e-6), bx = (Math.sign(ux || 1) * HX - ox) / (ux || 1e-6), az = (-Math.sign(uz || 1) * HZ - oz) / (uz || 1e-6), bz = (Math.sign(uz || 1) * HZ - oz) / (uz || 1e-6), t0 = Math.max(ax, az), t1 = Math.min(bx, bz)
    if (t0 < t1 && t0 > 0.6 && t0 < L) L = t0
  }
  return Math.max(2.3, L)
}
const SIDES = [1.12, -1.12, 0.8, -0.8, 1.45, -1.45, 0.5, -0.5, 1.8, -1.8, 2.2, -2.2, 2.6, -2.6]
function around() { wide.length = 0; for (const c of ctx.spaces.world.colliders) if (Math.abs(c.x - w.x) < 34 && Math.abs(c.z - w.z) < 34 && !solid.includes(c)) wide.push(c) }
/** The best side to look from, now and along the next few seconds of road. */
function choose(L: number, from: number) {
  let bs = 1e9, best = 1.12; const px = w.x - Math.sin(w.yaw) * 0.3, pz = w.z - Math.cos(w.yaw) * 0.3, py = w.y + 1.75
  for (const o of SIDES) { const a = w.yaw + Math.PI + o; let sc = Math.abs(wrap(a - from)) * 0.4 + Math.abs(Math.abs(o) - 1.12) * 0.45 + inTheWay(px, py, pz, a, L) * 1.6 + (goalYaw === o ? -0.25 : 0)
    if (T) for (const t of [1, 2, 3, 4.2]) { const d = Math.max(w.v, 3.5) * t; along(T, Math.min(T.s1, w.s + d), P2); along(T, Math.min(T.s1, w.s + d) - 1, C2); sc += inTheWay(P2.x, P2.y + 1.75, P2.z, Math.atan2(P2.x - C2.x, P2.z - C2.z) + Math.PI + o, L) * 1.2 } if (sc < bs) { bs = sc; best = o } } return best
}
let dolly = 8, path: Path | null = null, nodV = 0; const LA = { yaw: 0, pitch: 0 }, SLOW = 0.28 // 16 degrees a second
function film(dt: number) {
  const led = w.mode === 'ride' && !!path && look.idle > 2.5; aim += cl((led ? AHEAD : -0.3) - aim, -0.5 * dt, 0.5 * dt)
  const C = ctx.cam, want = Math.max(4.4, C.distance), px = w.x + Math.sin(w.yaw) * aim, pz = w.z + Math.cos(w.yaw) * aim, py = w.y + 1.75
  if (led) { // along the path worked out before; after a look round with the mouse it finds its way back as slowly
    lensAt(path!, w.s + w.v * 0.45, LA); const d = wrap(LA.yaw - C.yaw); swingV += (cl(d * 1.6, -SLOW, SLOW) - swingV) * (1 - Math.exp(-dt * 3)); C.yaw += swingV * dt; nodV += (cl((LA.pitch - C.pitch) * 1.2, -0.12, 0.12) - nodV) * (1 - Math.exp(-dt * 3)); C.pitch += nodV * dt; goalYaw = null
  } else if ((pickT -= dt) < 0) { pickT = 0.35; around(); goalYaw = look.idle > 2.5 ? choose(want, C.yaw) : null }
  if (led) { /* nothing more */ } else if (goalYaw !== null) { const d = wrap(w.yaw + Math.PI + goalYaw - C.yaw); swingV += (cl(d * 1.3, -SLOW, SLOW) - swingV) * (1 - Math.exp(-dt * 2.4)); C.yaw += swingV * dt } else swingV = 0
  const tight = free(px, py, pz, C.yaw, want); if (!led && tight < 3 && goalYaw === null) goalYaw = choose(want, C.yaw) // nobody rides with their nose in a wall, whoever turned the view
  const near = Math.min(tight, free(px + Math.sin(w.yaw) * w.v * 0.5, py, pz + Math.cos(w.yaw) * w.v * 0.5, C.yaw, want)); dolly += led ? cl(want - dolly, -0.6 * dt, 0.6 * dt) : (near - dolly) * (1 - Math.exp(-dt * (near < dolly ? 9 : 1.1))); const L = dolly
  const a = C.yaw, p = C.pitch, lead = w.v * 0.2, lx = Math.sin(w.yaw) * lead, lz = Math.cos(w.yaw) * lead, c = Math.cos(p); cam.target.set(px + lx, py - 0.1, pz + lz); cam.position.set(px + lx + Math.sin(a) * c * L, py + Math.sin(p) * L, pz + lz + Math.cos(a) * c * L)
  const g = Math.max(led ? heightAt(cam.position.x, cam.position.z) /* tops of walls come and go at once */ : ctx.spaces.world.groundAt(cam.position.x, cam.position.z, cam.position.y + 1), ctx.spaces.world.waterAt(cam.position.x, cam.position.z)) + 0.5; { const need = cam.position.y < g ? g - cam.position.y : 0; if (led) { // slowly, and in good time: what the ground asks for a second and a half on
      const fx = Math.sin(w.yaw) * w.v, fz = Math.cos(w.yaw) * w.v; let to = need; for (const t of [0.7, 1.4]) to = Math.max(to, Math.max(heightAt(cam.position.x + fx * t, cam.position.z + fz * t), ctx.spaces.world.waterAt(cam.position.x + fx * t, cam.position.z + fz * t)) + 0.5 - cam.position.y - Math.max(0, along(T!, Math.min(T!.s1, w.s + w.v * t), C2).y - w.y))
      liftV += (cl((to - lift) * 1.5, -0.5, 0.8) - liftV) * (1 - Math.exp(-dt * 3)); lift = Math.max(lift + liftV * dt, need - 0.35, 0) } else { liftV = 0; lift += (need - lift) * (1 - Math.exp(-dt * 6)) } } cam.position.y += lift; C.focus(cam)
}
let aim = -0.3, outYaw = 0, swingV = 0, lift = 0, liftV = 0; const C2 = { x: 0, y: 0, z: 0 }

/** Anybody in the road ahead? The neighbours are asked aside, gently. */
function inWay(dt: number) {
  const s = Math.sin(w.yaw), c = Math.cos(w.yaw), reachF = HITCH + 1.5 + w.v * 0.7, test = (x: number, y: number, z: number, r: number) => { const dx = x - w.x, dz = z - w.z, f = dx * s + dz * c; return f > HITCH - 0.5 && f < reachF + r && Math.abs(dx * c - dz * s) < 0.85 + r && Math.abs(y - w.y) < 2 }
  let hit = false; if (!w.aboard) { const p = ctx.player.position; hit = test(p.x, p.y, p.z, 0.35) }
  const o = social.all; for (let i = 0; i < o.length && !hit; i += 4) hit = test(o[i], o[i + 1], o[i + 2], 0.3)
  for (const b of bodies) { if (b.inside || !b.rig || b === guest) continue; const dx = b.pos.x - w.x, dz = b.pos.z - w.z, f = dx * s + dz * c, l = dx * c - dz * s; if (f > -BASE - 1 && f < reachF + 2.5 && Math.abs(l) < 1.5) { const k = Math.min(1.5 - Math.abs(l), (2 + w.v) * dt) * (l < 0 ? -1 : 1); b.pos.x += c * k; b.pos.z -= s * k; b.pos.y = ctx.spaces.world.groundAt(b.pos.x, b.pos.z, b.pos.y + 0.3) } }
  return hit
}
function solids(on: boolean) { if (on === solidOn) return; solidOn = on; for (const c of solid) if (on) ctx.spaces.world.colliders.add(c); else ctx.spaces.world.colliders.delete(c) }

let owed = 0
/** Everything where the track says: body on two axles, shafts and animal round the front one. */
function place(dt: number) {
  if (!T) return; along(T, w.s, A); along(T, w.s - BASE, B); along(T, w.s + HITCH, C); const yaw = Math.atan2(A.x - B.x, A.z - B.z), dy = dt ? wrap(yaw - w.yaw) : 0; if (dt) turnV += (dy / dt - turnV) * Math.min(1, dt * 5)
  w.x = A.x; w.y = A.y; w.z = A.z; w.yaw = yaw; if (w.aboard && w.mode === 'ride' && dt && !(path && look.idle > 2.5)) { owed = settings.calmCamera ? wrap(owed + dy) : dy; const m = settings.calmCamera ? Math.max(-0.35 * dt, Math.min(0.35 * dt, owed * Math.min(1, dt * 1.2))) : dy; owed -= m; ctx.cam.yaw += m } else owed = 0 // round the bends at an even, slow pace
  const r = W.root, t = ctx.time, sway = Math.min(1, w.v / 3); jolt *= Math.exp(-dt * 3); r.position.set(A.x, A.y + (Math.sin(t * 7.3) * 0.006 + Math.sin(t * 11.9) * 0.004) * sway - Math.sin(jolt * 14) * jolt * 0.03, A.z)
  r.rotation.set(-Math.atan2(A.y - B.y, Math.hypot(A.x - B.x, A.z - B.z)), yaw, Math.sin(t * 2.1) * 0.011 * sway - turnV * 0.03, 'YXZ')
  const py = Math.atan2(C.x - A.x, C.z - A.z), pp = Math.atan2(C.y - A.y, Math.hypot(C.x - A.x, C.z - A.z)); W.pole.rotation.set(-pp - r.rotation.x, wrap(py - yaw), -r.rotation.z, 'YXZ')
  for (const o of W.wheels) o.rotation.x += w.v * dt / o.userData.r
  W.swing.forEach((o, i) => { o.rotation.x = Math.sin(t * 2.6 + i * 1.9) * (0.03 + 0.09 * sway); o.rotation.z = Math.sin(t * 2.0 + i) * (0.02 + 0.05 * sway) })
  pull.lookAt(!w.aboard && w.mode === 'wait' && Math.hypot(ctx.player.position.x - w.x, ctx.player.position.z - w.z) < 7 ? tmp.copy(ctx.player.position).setY(ctx.player.position.y + 0.6) : null); pull.update(dt, { speed: w.v, turn: turnV }, ctx.cam.camera.position); r.updateMatrixWorld(true); seat.set(SEAT[0], SEAT[1], SEAT[2]).applyMatrix4(r.matrixWorld); carryGuest(); pull.root.getWorldPosition(head); head.y += pull.height + 0.3
  const b = solid[0] as Extract<Collider, { kind: 'box' }>, k = solid[1] as typeof b, e = solid[2], kx = Math.sin(py), kz = Math.cos(py), my = Math.sin(yaw), mz = Math.cos(yaw); b.x = A.x - my * BASE * 0.5; b.z = A.z - mz * BASE * 0.5; b.yaw = yaw; b.y0 = A.y - 1; b.y1 = A.y + 2.8; k.x = C.x - kx * 0.08; k.z = C.z - kz * 0.08; k.yaw = py; e.x = C.x + kx * 1.06; e.z = C.z + kz * 1.06; k.y0 = e.y0 = C.y - 1; k.y1 = e.y1 = C.y + 1.75
  const n = Math.max(ctx.clock.night, sm(ctx.clock.golden, 0.45, 0.9) * 0.7); W.lamps.forEach((o, i) => { o.getWorldPosition(tmp); tmp.y -= 0.3; const l = halos[i]; { const f = i < 2 ? 0.75 : -0.35; l.x = tmp.x + Math.sin(w.yaw) * f; l.y = tmp.y - 0.55; l.z = tmp.z + Math.cos(w.yaw) * f } l.on = 1; glow.set(i, tmp.x, tmp.y, tmp.z, 0.95, l.c, n * (0.9 + 0.1 * Math.sin(t * 9 + i * 2)) * 0.6) }); glow.mesh.visible = n > 0.02; glow.flush()
}
function drive(dt: number, end: number, most: number) {
  const left = end - w.s; blocked = inWay(dt); along(T!, w.s + 2, A); along(T!, w.s - 2, B); most *= 1 - cl(Math.abs(A.y - B.y) / 4 * 1.5 - 0.1, 0, 0.45); const want = blocked ? 0 : Math.min(most, Math.sqrt(Math.max(0, 2 * 1.1 * left)) + 0.12), a = want < w.v ? blocked ? 7 : 3 : 1.7; w.v += cl(want - w.v, -a * dt, a * dt); w.s = Math.min(end, w.s + w.v * dt)
  if (blocked) { stuck += dt; if (stuck > 1.2 && stuck - dt <= 1.2) { ctx.audio.play('ting', { at: head, pitch: 1.2, volume: 0.5 }); speak(pick(LINES.mind)) } if (stuck > 9) stuck = 0 } else stuck = 0
  if (w.v > 0.6 && (bellT -= dt * w.v) < 0) { bellT = 3.1; ctx.audio.play('harness', { at: head, pitch: 0.94 + Math.random() * 0.12, volume: 0.2 }) }
  return left < 0.06
}
export function setupWagon(c: Ctx) {
  ctx = c; W = makeWagon(c.quality === 'low'); pull = makeCapybara(c.quality); pull.root.position.z = HITCH; W.pole.add(pull.root); W.root.visible = false; c.spaces.world.scene.add(W.root)
  halos = W.lamps.map((_, i) => { const l = lamp(0, -90, 0, '#ffa646', 1, i < 2 ? 0.56 : 0.6); (l as Lamp).moves = true; l.on = 0; return l }); glow = glows(3); glow.mesh.name = 'wagon light'; c.spaces.world.scene.add(glow.mesh)
  const at = { space: 'world' as const, radius: 3.4, priority: 4 }
  c.interactables.add({ ...at, position: seatAt, prompt: () => w.aboard || !W.root.visible ? null : w.mode === 'wait' ? 'Climb in' : w.mode === 'roam' && w.v > 0.2 ? 'Wave it down' : null, interact: () => { if (w.mode === 'wait') board(); else if (w.mode === 'roam') { w.mode = 'halt'; speak(pick(LINES.stop)) } } })
}
const seatAt = new THREE.Vector3()
/** Wheels on gravel and creaking wood: loud on the seat, fading with distance. */
let roll: Held | null = null
function rumble(on: boolean) {
  const d = w.aboard ? 0 : Math.hypot(ctx.player.position.x - w.x, ctx.player.position.z - w.z), l = on && w.v > 0.05 && d < 60 ? Math.min(1, w.v / 2.5) / (1 + (d / 10) ** 2) : 0
  if (l > 0.02) { roll ??= ctx.audio.held('wagon'); roll.set(l, Math.min(1, w.v / FAST)) } else if (roll) { roll.stop(); roll = null }
}
export function updateWagon(dt: number) {
  const P = ctx.player.position, far = Math.hypot(P.x - w.x, P.z - w.z), out = ctx.space.id === 'world', I = ctx.input, free = !I.locked && !ctx.ui.openPanel; if ((sayT -= dt) < 0) pull.talk(false); rumble(out && w.mode !== 'away')
  if (w.mode === 'away') { drop(); W.root.visible = false; glow.mesh.visible = false; for (const l of halos) l.on = 0; solids(false); if (out && open() && (roamT -= dt) < 0) { roamT = 12; roam() } return }
  if (w.mode === 'roam') { if (drive(dt, T!.s1, EASY)) { w.at = w.to; w.mode = 'wait'; waitT = 0; drop() } }
  else if (w.mode === 'come') { if (drive(dt, T!.s1, cl((T!.s1 - T!.s0) / 10, 3.4, 6.2))) { w.at = w.to; w.mode = 'wait'; waitT = 0; if (!kept) speak(pick(w.met ? LINES.come : LINES.hello)) } }
  else if (w.mode === 'halt') { w.v = Math.max(0, w.v - 3.4 * dt); w.s += w.v * dt; if (w.v === 0) { w.at = null; if (w.aboard) getOff(); else { w.mode = 'wait'; waitT = 0 } } }
  else if (w.mode === 'wait') { w.v = 0; waitT += dt; if (kept && (keptT += dt) > 240) kept = false; if (!kept && !w.aboard && waitT > (far < 30 ? 90 : 25) && !seen(w.x, w.y, w.z)) { w.mode = 'away'; roamT = 10 } }
  else if (w.mode === 'seated') { w.v = 0; bar(ctx, [{ a: 'interact', label: 'Where to?' }, { a: 'secondary', label: 'Climb down' }]); if (free && I.pressed('interact')) where(); else if (free && I.pressed('secondary')) getOff() }
  else if (w.mode === 'ride') {
    w.t += dt; bar(ctx, [{ a: 'interact', label: 'Doze till we are there' }, { a: 'secondary', label: 'Let me off here' }]); const there = drive(dt, T!.s1, FAST)
    if (guest && !guestSaid && w.t > 2.6 && !saying('wagon')) { guestSaid = true; chat(guest, pick(LINES.rider)) }
    if ((lookT -= dt) < 0) { lookT = 15; if (!saying('wagon') && T!.s1 - w.s > 25) speak(pick(ctx.clock.night > 0.4 ? LINES.night : ctx.clock.golden > 0.4 ? LINES.dusk : LINES.way)) }
    if (there) { const s = w.to!; w.s = T!.s1; change(); w.at = s; drop(); speak(s.short ? LINES.short[s.id] ?? LINES.arrive[0] : pick(LINES.arrive)); getOff() } else if (free && w.t > 0.4) { if (I.pressed('interact')) doze(); else if (I.pressed('secondary')) { const back = change(); w.mode = 'halt'; if (back > 0) { speak(LINES.back.replace('%', String(back))) } else speak(pick(LINES.stop)) } }
  }
  if (w.aboard && (w.mode === 'seated' || w.mode === 'ride' || w.mode === 'halt')) film(dt)
  W.root.visible = out && Math.hypot(ctx.cam.camera.position.x - w.x, ctx.cam.camera.position.z - w.z) < 230; place(dt); seatAt.copy(seat); solids(out && !w.aboard && far < 14)
  if (!open() && !kept && !w.aboard && w.mode !== 'come' && !seen(w.x, w.y, w.z)) w.mode = 'away'
}
export const wagonTest = { tick: (dt: number) => updateWagon(dt), w, stops, nodes, track, call, board, go: (id: string) => go(stops.find(s => s.id === id)!, 0), get blocked() { return blocked }, get T() { return T }, doze, seen, get root() { return W.root }, get guest() { return guest?.v.id }, take, fetchBarrow, barrowSpot, places: state.places }
