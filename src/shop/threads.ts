/** Six small stories that lie outside the main one, and nobody found a single one of them by walking about. So the valley brings them, one new one a day: a neighbour is heard muttering about it and has something over their head,
 *  the wind has left something in the road near where you are, and whoever of the two tellers you talk to tells it, whatever else you had come for. A second one may be told on the same day. Nothing here starts by itself or takes the controls. Words: people/threads.ts. */
import * as THREE from 'three'
import { leads } from '../core/leads.ts'
import { pace } from '../core/pace.ts'
import type { Ctx } from '../core/types.ts'
import { Batch, type P3 } from '../explore/kit.ts'
import { flown } from '../explore/places/farm.ts'
import { uber } from '../explore/material.ts'
import { pathCurves } from '../world/layout.ts'
import { nextBow, bowsAt, bowsTick, setupBows } from './bows.ts'
import { KITE } from '../play/kite.ts'
import { bubble, saying } from './bubble.ts'
import { body, needed, type Body } from './folk.ts'
import { BIT } from './people/asides.ts'
import { THREADS, type Teller, type Thread } from './people/threads.ts'
import { STALL } from './trade.ts'
import { did, S, searching, warm } from './state.ts'
import { news, speak } from './talk.ts'

const LEAD: Record<string, string> = { kite: 'kites' }, leadOf = (id: string) => leads.get(LEAD[id] ?? id)
/** Tests that count what people say are not to have six more things said to them. */
export const threads = { on: !/[?&]test\b/.test(location.search) }
const key = (id: string) => S.did.find(d => d.startsWith(`th-${id}@`)), begun = (id: string) => !!key(id), today = (c: Ctx) => Math.floor(c.clock.day)
const opened = (c: Ctx) => THREADS.filter(t => key(t.id) === `th-${t.id}@${today(c)}`).length
/** Nobody has come upon it, this way or by themselves. */
const asleep = (t: Thread) => !begun(t.id) && leadOf(t.id)?.state === 'hidden'
const ready = (c: Ctx) => threads.on && !searching() && !needed.has('dorrit') && (c.clock.day >= 2 || S.did.includes('hail') && c.clock.hour >= 14)
/** What may still be told today, the day's own first: two in all, whoever you happen to meet. Every neighbour has one of the six to tell. */
const offers = (c: Ctx) => ready(c) && opened(c) < 2 ? THREADS.filter(asleep) : []
/** In a talk, if there is room for something new (core/pace.ts): whoever has just handed you a letter does not go on to kites. */
const tellable = (c: Ctx) => pace.may('thread', true) ? offers(c) : []
/** Told of while the thing itself lay there: it stays until it is picked up or left well behind. */
let left: Thread | undefined
/** Whoever has told one today has told enough: nobody gets two from the same mouth. */
const mouths = new Map<string, number>(), toldOne = (c: Ctx, who: string) => mouths.get(who) === today(c)
/** The one that shows itself today. */
const LATER = 4.5, now = (c: Ctx) => today(c) * 24 + c.clock.hour; let since = -99
/** The one that shows itself; and a second, some hours later and somewhere else, for whoever walks where nobody lives. */
const shown = (c: Ctx) => opened(c) && now(c) >= since && now(c) - since < LATER ? undefined : offers(c)[0]
function begin(c: Ctx, t: Thread, told: boolean, found = '') {
  since = now(c); used = place; did(`th-${t.id}@${today(c)}`); leads.refresh(); const id = LEAD[t.id] ?? t.id, L = leads.get(id), f = leads.propose(id, true); c.save.write()
  if (told && t === day && thing.visible) left = t
  if (t.id === 'kite') bowsAt(c)
  if (found || L && !f) c.ui.toast(`${found}${found && !f ? ' ' : ''}${f ? '' : 'It is with your letters now.'}`, { title: L?.title, icon: 'lead' }) // one notice, never two
}
/** Their first steps, for somebody who has only heard of it. */
let joined = false
function join() {
  if (joined || THREADS.some(t => !leadOf(t.id))) return; joined = true; const at = (id: string) => { const b = body(id), p = b.inside ? b.v.home : b.pos; return { x: Math.round(p.x), z: Math.round(p.z) } }
  for (const t of THREADS) if (t.id !== 'kite') { const L = leadOf(t.id)!, ask = () => t.id === 'floats' && begun('floats') && !S.did.includes('co-lent')
    leads.add({ ...L, status: () => { const s = L.status(); return s === 'hidden' && begun(t.id) ? 'open' : s }, steps: () => { const l = L.steps?.() ?? []; return ask() && !l.some(s => s.done) ? [{ text: 'Ask Marlow what hung on the hooks', done: false, at: at('marlow') }] : l } }) }
}
/** Marlow has to be able to answer, whatever day it is. */
export const asked = (id: string): boolean => begun(id)

// ---------------------------------------------------------------- what the wind has left
/** Where one passes: the way out of Bramble House, the stall, the way to the mill, the pier, the road up to the Terraces. It lies at the one nearest to you. */
const WISH: [number, number][] = [[-7, 77], [STALL.x - 4.6, STALL.z + 5.4], [101.6, 150], [47, -8], [136, 126]], PLACES: [number, number][] = []
/** Always on the bare ground of the road, a little out of the middle, with nothing standing on it: in the grass nobody would see it. */
function roads(ctx: Ctx) { const free = (x: number, z: number) => ![...ctx.spaces.world.colliders].some(o => 'r' in o && typeof o.r === 'number' && Math.hypot((o as { x: number }).x - x, (o as { z: number }).z - z) < o.r + 0.7)
  WISH.forEach((w, i) => { if (i === 1) { PLACES.push(w); return } let best = w, d = 1e9; for (const c of pathCurves) for (let k = 1; k < c.length; k++) { const [ax, az] = c[k - 1], [bx, bz] = c[k], l = Math.hypot(bx - ax, bz - az) || 1; for (const s of [0.75, -0.75]) { const x = (ax + bx) / 2 - (bz - az) / l * s, z = (az + bz) / 2 + (bx - ax) / l * s, q = Math.hypot(x - w[0], z - w[1]); if (q < d && free(x, z)) { d = q; best = [x, z] } } } PLACES.push(best) }) }
const thing = new THREE.Group(), lying = new Map<string, THREE.Object3D>(), P = new THREE.Vector3(0, -50, 0); let place = -1, used = -1
function model(id: string) {
  const b = new Batch(6100 + id.length), line = (p: P3[], r: number, s = 6) => b.tube(p, r, s)
  if (id === 'kite') { b.use('cloth', '#e8d9b4'); const at = (k: number): P3 => [-0.5 + k * 0.25, 0.035, Math.sin(k * 1.5) * 0.13]; line([0, 1, 2, 3, 4].map(at), 0.012); for (const k of [0, 1, 2, 3, 4]) { const [x, , z] = at(k); b.use('cloth', ['#d9443f', '#e0a83a', '#3f8f8a', '#d9443f', '#e0a83a'][k]); for (const s of [-1, 1]) { b.push(x, 0.05, z, k * 0.8 + 0.4); b.blob(0.028, 0.03, 0.075, 0, 0, s * 0.075, { amp: 0.1, d: 2 }); b.pop() } b.ball(0.025, x, 0.055, z) } }
  if (id === 'scent') { b.use('cloth', '#efe6d2'); b.blob(0.13, 0.1, 0.11, 0, 0.09, 0, { amp: 0.16, d: 3 }); b.blob(0.07, 0.05, 0.06, 0, 0.21, 0, { amp: 0.25, d: 2 }); b.use('cloth', '#8a6cc4'); b.lathe([[0.045, 0], [0.056, 0.012], [0.045, 0.024]], 0, 0.165, 0, 14); line([[0.05, 0.17, 0], [0.13, 0.12, 0.05], [0.18, 0.04, 0.1]], 0.007); b.use('plain', '#f2e2b8'); b.box(0.12, 0.008, 0.07, 0.24, 0.025, 0.12, 0.5) }
  if (id === 'tune') { b.push(0, 0.05, 0, 0.35, -0.12); b.use('plain', '#c25b4a', { v: 0.03 }); b.box(0.44, 0.016, 0.44, 0, 0, 0, 0, 0, 0, 0.004); b.use('plain', '#f3e7cc', { v: 0.02 }); b.cyl(0.15, 0.15, 0.006, 0, 0.008, 0, 28, 0.002); b.use('plain', '#33262a', { v: 0.02 }); b.cyl(0.05, 0.05, 0.005, 0, 0.0135, 0, 20, 0.001); b.pop() }
  if (id === 'pictures') { b.use('plain', '#f7f0de', { v: 0.02 }); const N = 6; for (let i = 0; i < N; i++) { const f = (k: number) => 0.03 + 0.06 * (k / N) ** 2 * 1.6, x0 = -0.2 + i * 0.4 / N, x1 = x0 + 0.4 / N; b.quad([x0, f(i), 0.27], [x1, f(i + 1), 0.27], [x1, f(i + 1), -0.27], [x0, f(i), -0.27]); b.quad([x0, f(i) - 0.004, -0.27], [x1, f(i + 1) - 0.004, -0.27], [x1, f(i + 1) - 0.004, 0.27], [x0, f(i) - 0.004, 0.27]) } b.use('plain', '#7f5cc8'); for (let k = 0; k < 4; k++) line([[-0.13, 0.042, -0.12 + k * 0.07], [-0.02, 0.05, -0.135 + k * 0.07], [0.1, 0.075, -0.115 + k * 0.07]], 0.006, 5); b.use('stone', '#9a968c'); b.ball(0.05, -0.15, 0.06, 0.2, 0.6) }
  if (id === 'moths') { b.use('plain', '#bfe0dc', { rough: 0.15 }); b.lathe([[0, 0], [0.1, 0], [0.115, 0.03], [0.115, 0.2], [0.08, 0.25], [0.08, 0.275], [0.092, 0.285], [0.074, 0.285], [0.07, 0.25], [0.1, 0.19], [0.1, 0.05], [0, 0.04]], 0, 0, 0, 22); b.use('glow', '#ffd27a', { em: 1.6 }); for (let k = 0; k < 9; k++) b.ball(0.009 + (k % 3) * 0.004, Math.sin(k * 2.4) * 0.118, 0.05 + k * 0.016, Math.cos(k * 2.4) * 0.118, 1, 1); b.use('metal', '#b98d3e'); b.cyl(0.085, 0.085, 0.02, 0.2, 0.01, 0.08, 20, 0.005) }
  if (id === 'floats') { b.use('cloth', '#6f7f6a'); for (let k = -2; k < 3; k++) { line([[-0.26, 0.03, k * 0.1], [0, 0.05 + (k & 1) * 0.02, k * 0.1 + 0.02], [0.26, 0.03, k * 0.1]], 0.009, 5); line([[k * 0.12, 0.035, -0.22], [k * 0.12 + 0.02, 0.055, 0], [k * 0.12, 0.035, 0.22]], 0.009, 5) } b.use('metal', '#c9a04a'); line([[0.24, 0.06, 0], [0.34, 0.07, 0], [0.4, 0.06, 0.05], [0.37, 0.05, 0.11], [0.3, 0.05, 0.1]], 0.016, 8) }
  const m = b.mesh(uber); m.scale.setScalar(1.35); return m
}
// a small golden mark, the same over a thing as over a head: here something begins
const gold = () => { const g = new THREE.OctahedronGeometry(0.11); g.scale(0.72, 1.3, 0.72); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffc95c', emissive: '#ffb02e', emissiveIntensity: 0.9, roughness: 0.35, flatShading: true })); m.visible = false; return m }
const mark = gold(), over = [gold(), gold()]; let t = 0, day: Thread | undefined; const last = new Map<string, number>()
const tells = (b: Body, q: Teller) => q.who === b.v.id

export function setupThreads(ctx: Ctx) {
  const crate = () => flown.crate ? { x: flown.crate.x, z: flown.crate.z } : { x: 116, z: -170 }
  leads.add({ id: 'kites', title: 'Something on a long string', who: 'Dorrit', at: crate, status: () => KITE.flew || KITE.rounds ? 'done' : KITE.mine || begun('kite') ? 'open' : 'hidden', steps: () => [{ text: 'Follow the bows up to the kites', done: !!KITE.mine || S.did.includes('th-up'), ...nextBow(crate()) }, { text: 'Make a kite out of the crate', done: !!KITE.mine, at: crate() }, { text: 'Let it fly', done: KITE.flew }] })
  // before anything else they have to say about bridges and mills: this may be the only time you ask them today
  news.unshift((c, b) => {
    if (!toldOne(c, b.v.id)) for (const th of tellable(c)) { const q = th.tellers.find(q => tells(b, q)); if (!q) continue
      return async () => { const own = q.told, w = q.bit ? { say: own?.say ?? BIT[q.bit].say, ask: BIT[q.bit].ask } : own!, a = w.ask[await speak(c, b, w.say, w.ask.map(a => a[0]))], n = a[1].length - 1; await speak(c, b, a[1].slice(0, n)); if (q.bit) did('co-' + q.bit); warm(q.who, a[2] ?? 5); mouths.set(q.who, today(c)); begin(c, th, true); return { line: a[1][n], n } } }
    return null
  })
  setupBows(ctx); roads(ctx); const w = ctx.spaces.world.scene; mark.scale.setScalar(1.5); thing.name = 'shop:left by the wind'; thing.visible = false; w.add(thing, mark, ...over); for (const m of [mark, ...over]) m.name = 'shop:something begins'
  ctx.interactables.add({ space: 'world', position: P, radius: 2, priority: 1.6, prompt: () => day && thing.visible && !ctx.player.carried ? day.prompt : null, interact: () => { const d = day, known = !!left; if (!d) return; day = left = undefined; thing.visible = mark.visible = false; void ctx.player.act('pick'); ctx.audio.play('rustle', { volume: 0.5 }); if (known) ctx.ui.toast(d.found, { icon: 'lead' }); else begin(ctx, d, false, d.found) } })
}
export function threadsTick(ctx: Ctx, dt: number) {
  join(); bowsTick(ctx, dt); const out = ctx.space.id === 'world', p = ctx.player.position
  if ((t -= dt) < 0) {
    t = 0.5; if (out && !S.did.includes('th-up') && Math.hypot(p.x - 116, p.z + 170) < 22) did('th-up'); if (left && (!out || Math.hypot(P.x - p.x, P.z - p.z) > 60)) left = undefined; const s = shown(ctx), close = out && Math.hypot(P.x - p.x, P.z - p.z) < 45 /* only what one may be walking up to has the turn: or a thing nobody picks up would keep the post away all day */, d = left ?? (s && (close ? pace.may('thread') : pace.room('thread')) ? s : undefined); if (d !== day) { day = d; place = -1; for (const o of lying.values()) o.visible = false; if (d) { let m = lying.get(d.id); if (!m) { m = model(d.id); lying.set(d.id, m); thing.add(m) } m.visible = true } }
    if (day && !left && out) { const taken = opened(ctx) ? used : -1; let k = taken === 0 ? 1 : 0; PLACES.forEach((q, i) => { if (i !== taken && Math.hypot(q[0] - p.x, q[1] - p.z) < Math.hypot(PLACES[k][0] - p.x, PLACES[k][1] - p.z)) k = i }); if (k !== place) { place = k; const [x, z] = PLACES[k]; P.set(x, ctx.spaces.world.groundAt(x, z), z); thing.position.copy(P); thing.position.y -= 0.03; thing.rotation.y = k * 1.3 } }
    thing.visible = !!day && place >= 0
    if (day && !left && out) for (const q of day.tellers) { const b = body(q.who), d = Math.hypot(b.pos.x - p.x, b.pos.z - p.z); if (b.rig && !b.inside && !b.busy && d < 13 && !ctx.ui.openPanel && !ctx.input.locked && ctx.time - (last.get(q.who) ?? -99) > 45) { last.set(q.who, ctx.time); bubble(ctx, q.who, () => b.pos.clone().setY(b.pos.y + (b.rig?.height ?? 1) + 0.05), q.mutter, 5) } }
  }
  const y = Math.sin(ctx.time * 2.2) * 0.05; mark.visible = thing.visible && out && !left; if (mark.visible) { mark.position.set(P.x, P.y + 0.85 + y, P.z); mark.rotation.y = ctx.time * 0.9 }
  for (let i = 0; i < 2; i++) { const q = left ? undefined : day?.tellers[i], b = q && body(q.who), m = over[i]; m.visible = !!b && !!b.rig && !b.inside && b.busy !== 'talk' && !saying(b.v.id) && out; if (m.visible) { m.position.set(b!.pos.x, b!.pos.y + (b!.rig!.height ?? 1) + 0.32 + y, b!.pos.z); m.rotation.y = ctx.time * 0.9 } }
}
export const threadsTest = { mouths, threads, offers, shown, PLACES, at: P, thing }
