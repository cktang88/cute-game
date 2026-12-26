/** Hushwood: sit on the stump by the stone fox and do not move. The wood comes out by and by, a little nearer each time; stir, and it is gone for a moment. Looking about is allowed. */
import * as THREE from 'three'
import type { Carry, Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { quiet } from '../core/interact.ts'
import { Batch } from '../explore/kit.ts'
import { uber, uberDouble } from '../explore/material.ts'
import { clearGround } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { flown } from '../explore/places/farm.ts'
import { heightAt } from '../world/layout.ts'
import { bar } from './bar.ts'
import { leads } from '../core/leads.ts'
import { feather, plume, plumes } from './feathers.ts'
import { KITE } from './kite.ts'
export interface Kind { id: string; at: number; back: string; front: string; cap: string; wing: string; bill: string; s: number; tail: number; crest?: string; patch?: string; r: number; a: number; night?: boolean; say: string }
/** who comes, after how many seconds of stillness, and how near */
const KINDS: Kind[] = [
  { id: 'robin', at: 7, back: '#7b6448', front: '#d8632b', cap: '#7b6448', wing: '#665239', bill: '#3a3128', s: 1, tail: 0.8, r: 2.6, a: 0.35, say: 'A robin. It has looked you over, and put you down as furniture.' },
  { id: 'bluetit', at: 16, back: '#8aa04a', front: '#f0d458', cap: '#4f8fcf', wing: '#4a79b0', bill: '#33363c', s: 0.85, tail: 0.8, r: 2.2, a: -0.5, say: 'A blue tit, upside down, and then not.' },
  { id: 'longtail', at: 26, back: '#59484c', front: '#f1dfe0', cap: '#f7f1ea', wing: '#3f3539', bill: '#2c2a2c', s: 0.72, tail: 2.3, r: 1.9, a: 0.9, say: 'A long-tailed tit. The others are in the hazel, all talking at once.' },
  { id: 'wagtail', at: 38, back: '#7d8894', front: '#f4e36a', cap: '#6d7884', wing: '#4c545e', bill: '#2c2a2c', s: 0.95, tail: 1.9, r: 1.6, a: -0.95, say: 'A wagtail, agreeing with everything.' },
  { id: 'jay', at: 52, back: '#c69a86', front: '#e2bfae', cap: '#d8b3a2', wing: '#4a444c', patch: '#4f93d8', bill: '#26262a', s: 1.6, tail: 1.3, crest: '#8a6a5c', r: 2.9, a: -0.15, say: 'A jay. It is burying an acorn, and pretending not to be.' },
  { id: 'goldcrest', at: 68, back: '#7c8a52', front: '#dfe0c4', cap: '#f4b52f', wing: '#59633c', bill: '#2c2a2c', s: 0.6, tail: 0.7, r: 1.25, a: 0.15, say: 'A goldcrest. It weighs as much as a sheet of paper. You hold your breath.' },
  { id: 'owl', at: 14, night: true, back: '#a5805a', front: '#efe2c8', cap: '#b38e66', wing: '#8a6a49', bill: '#4a4034', s: 2, tail: 0.5, r: 3.1, a: 0.2, say: 'An owl, on the ground, walking. They do that when they think that nobody is there.' },
]
interface Bird { k: Kind; g: THREE.Group; L: THREE.Mesh; R: THREE.Mesh; t: number; mode: 'away' | 'come' | 'here' | 'go'; from: THREE.Vector3; to: THREE.Vector3; hop: number; yaw: number }
const S = { on: false, t: 9, still: 0, seen: [] as string[], scared: 0 }, V = () => new THREE.Vector3(), AT = { x: -125.6, z: 10.1, yaw: 0 }, seat = V(), v = V(); let birds: Bird[] = [], hands: [THREE.Vector3, THREE.Vector3] | null = null
export function bird(k: Kind): Bird {
  const b = new Batch(850), g = new THREE.Group(), w = (e: number) => { const q = new Batch(851); q.use('plain', k.wing, { v: 0.05 }); q.blob(0.012, 0.03, 0.062, e * 0.008, -0.008, -0.022, { d: 2, amp: 0.05 }); q.blob(0.008, 0.018, 0.05, e * 0.01, -0.018, -0.06, { d: 1, amp: 0.05 }); if (k.patch) { q.use('plain', k.patch, { v: 0.08 }); q.blob(0.013, 0.014, 0.024, e * 0.0095, -0.004, 0.006, { d: 1, amp: 0.03 }) } const m = q.mesh(uber); m.position.set(e * 0.043, 0.088, 0.008); return m }
  b.use('plain', k.back, { v: 0.04, rough: 0.9 }); b.blob(0.046, 0.044, 0.07, 0, 0.078, 0, { d: 3, amp: 0.04 }); b.use('plain', k.front, { v: 0.03, rough: 0.9 }); b.blob(0.041, 0.043, 0.056, 0, 0.069, 0.017, { d: 3, amp: 0.03 }); b.blob(0.033, 0.031, 0.031, 0, 0.123, 0.052, { d: 3, amp: 0.02 }); b.use('plain', k.cap, { v: 0.03, rough: 0.9 }); b.blob(0.034, 0.026, 0.034, 0, 0.133, 0.044, { d: 3, amp: 0.02 })
  if (k.crest) { b.use('plain', k.crest); b.blob(0.012, 0.018, 0.03, 0, 0.156, 0.03, { d: 1, amp: 0.05 }) } b.use('plain', k.bill, { rough: 0.4 }); b.push(0, 0.121, 0.08, 0, Math.PI / 2); b.lathe([[0.008, 0], [0, 0.026]], 0, 0, 0, 8); b.pop(); b.use('plain', '#15110f', { rough: 0.12 }); const big = k.id === 'owl' ? 0.0095 : 0.0062; for (const e of [-1, 1]) b.ball(big, e * (k.id === 'owl' ? 0.016 : 0.027), 0.128, k.id === 'owl' ? 0.079 : 0.067, 1, 2)
  b.use('plain', k.wing); b.box(0.026, 0.006, 0.062 * k.tail, 0, 0.075 + 0.006 * k.tail, -0.062 - 0.029 * k.tail, 0, -0.18, 0, 0.002); b.use('plain', '#8a6a4c'); for (const e of [-1, 1]) { b.tube([[e * 0.015, 0.04, 0.006], [e * 0.016, 0.004, 0.012]], 0.0033, 5); b.box(0.004, 0.003, 0.026, e * 0.016, 0.002, 0.018) }
  const L = w(1), R = w(-1); g.add(b.mesh(uber), L, R); g.scale.setScalar(k.s * 1.9); g.name = 'play:' + k.id; g.visible = false; return { k, g, L, R, t: 0, mode: 'away', from: V(), to: V(), hop: 1, yaw: 0 }
}
const ground = (o: THREE.Vector3) => o.setY(heightAt(o.x, o.z) + 0.01)
function come(q: Bird) { const a = AT.yaw + q.k.a; q.to.set(AT.x + Math.sin(a) * q.k.r, 0, AT.z + Math.cos(a) * q.k.r); ground(q.to); const e = a + (q.k.a > 0 ? 0.7 : -0.7); q.from.set(AT.x + Math.sin(e) * 13, q.to.y + 6.5, AT.z + Math.cos(e) * 13); q.mode = 'come'; q.t = 0; q.g.visible = true }
function flee(ctx: Ctx) { let any = false; for (const q of birds) if (q.mode === 'here' || q.mode === 'come') { q.to.copy(q.g.position); const a = Math.atan2(q.to.x - AT.x, q.to.z - AT.z); q.from.set(q.to.x + Math.sin(a) * 12, q.to.y + 6, q.to.z + Math.cos(a) * 12); q.mode = 'go'; q.t = 0; any = true } if (any) { ctx.audio.play('rustle', { pitch: 1.6, volume: 0.6 }); S.scared++ } }
function sit(ctx: Ctx) {
  S.on = true; S.t = 0; S.still = 0; S.scared = 0; came.clear(); quiet.hides = () => true; let calm = 0; ctx.cam.yaw = AT.yaw + Math.PI + 0.5
  const c: Carry = { sit: true, hands: null, eye: { at: V().set(AT.x + Math.sin(AT.yaw) * 0.9, seat.y + 0.25, AT.z + Math.cos(AT.yaw) * 0.9), dist: 4.2, pitch: 0.2, yaw: AT.yaw + Math.PI + 0.5 }, off() { S.on = false; S.t = 0; flee(ctx); bar(ctx, null); quiet.hides = null }, at(dt, p) {
    const I = ctx.input, free = !I.locked && !ctx.ui.openPanel; S.t += dt; if (free && S.t > 0.5 && I.pressed('interact')) { p.set(AT.x + Math.sin(AT.yaw) * 0.7, 0, AT.z + Math.cos(AT.yaw) * 0.7); ground(p); ctx.player.carry(null); if (came.size) { const l = [...came], n = l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0]; ctx.ui.toast(`${n[0].toUpperCase()}${n.slice(1)} came while you sat.${KINDS.some(k => lies(k.id)) ? ' Something is lying where they stood.' : ''}`, { kind: 'good' }) } return AT.yaw }
    if (free && S.t > 1 && (Math.hypot(I.move.x, I.move.y) > 0.2 || I.down('jump'))) { if (calm > 1) flee(ctx); S.still = Math.max(0, S.still - 14 * (calm > 1 ? 1 : dt)); calm = 0 } else { calm += dt; if (calm > 1.5) S.still += dt }
    c.hands = hands; p.copy(seat); bar(ctx, [{ a: 'interact', label: 'Get up' }]); return AT.yaw
  } }
  ctx.player.carry(c); ctx.ui.toast('Keep quite still, and the wood forgets that you are here. You may look about.', { kind: 'info' })
}
/** who came this time */
const came = new Set<string>()
/** What a bird has left, where it stood: one feather from each, the first time only. */
const down = new Map<string, THREE.Mesh>(), lying = V().set(0, -99, 0); let nearest = ''
const lies = (id: string) => S.seen.includes(id) && !plumes.have.includes(id)
function litter(ctx: Ctx) {
  const P = ctx.player.position, by = ctx.space.id === 'world' && Math.hypot(P.x - AT.x, P.z - AT.z) < 60; nearest = ''; let best = 1.7
  for (const k of KINDS) { let m = down.get(k.id); if (!by || !lies(k.id)) { if (m) { m.removeFromParent(); m.geometry.dispose(); down.delete(k.id) } continue }
    if (!m) { const b = new Batch(860), a = AT.yaw + k.a; b.push(0, 0, 0, 0, -Math.PI / 2 + 0.16); feather(b, k.id, 0.3 + 0.07 * k.s); b.pop(); m = b.mesh(uberDouble); m.name = 'play:feather'; m.position.set(AT.x + Math.sin(a) * k.r, 0, AT.z + Math.cos(a) * k.r); m.position.y = ctx.spaces.world.groundAt(m.position.x, m.position.z) + 0.035; m.rotation.y = k.at; ctx.spaces.world.scene.add(m); down.set(k.id, m) }
    m.visible = !birds.some(q => q.k === k && q.mode === 'here'); const d = Math.hypot(P.x - m.position.x, P.z - m.position.z); if (m.visible && d < best) { best = d; nearest = k.id; lying.copy(m.position) } }
  if (!nearest) lying.set(0, -99, 0)
}
async function take(ctx: Ctx) {
  const id = nearest, p = plume(id); if (!p) return; await ctx.player.act('pick', lying.clone()); if (!lies(id)) return; plumes.have.push(id); if (id === 'jay') ctx.inventory.add('feather', 1); ctx.audio.play('rustle', { pitch: 2, volume: 0.3 }); ctx.ui.toast(p.say, { kind: 'good' })
  if (plumes.have.length === 1) ctx.ui.toast('A kite would wear a feather well. Kites are made on Kite Overlook.', { kind: 'info' }); ctx.save.write()
}
export function hush(ctx: Ctx) {
  AT.yaw = Math.atan2(-129.5 - AT.x, 14.5 - AT.z); const y = heightAt(AT.x, AT.z); seat.set(AT.x, y + 0.42, AT.z); for (const d of [0, 1.6, 3]) { const x = AT.x + Math.sin(AT.yaw) * d, z = AT.z + Math.cos(AT.yaw) * d; removeShrubs(x, z, 1.8); clearGround(x, z, 1.5) }
  { const b = new Batch(849); b.use('bark', '#6f5a46', { moss: 0.5 }); b.lathe([[0.44, -0.2], [0.36, 0.06], [0.33, 0.38], [0.3, 0.41]], 0, 0, 0, 18, 0.12); b.use('wood', '#b89468', { moss: 0.1 }); b.lathe([[0.31, 0.405], [0, 0.415]], 0, 0, 0, 18, 0.1); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; b.use('bark', '#6f5a46', { moss: 0.6 }); b.tube([[Math.cos(a) * 0.28, 0.16, Math.sin(a) * 0.28], [Math.cos(a) * 0.5, 0.02, Math.sin(a) * 0.5], [Math.cos(a) * 0.75, -0.12, Math.sin(a) * 0.75]], t => 0.1 * (1 - t * 0.6), 7) } const m = b.mesh(uber); m.name = 'play:stump'; m.position.set(AT.x, y, AT.z); ctx.spaces.world.scene.add(m); ctx.spaces.world.colliders.add({ kind: 'circle', x: AT.x, z: AT.z, r: 0.34, y1: y + 0.45 }) }
  ctx.interactables.add({ space: 'world', position: seat.clone(), radius: 1.9, priority: 1, prompt: () => S.on || S.t < 0.6 ? null : 'Sit still for a while', interact: () => sit(ctx) })
  ctx.save.slice('hush', { save: () => ({ seen: S.seen, took: plumes.have }), load: (d: { seen?: string[]; took?: string[] }) => { S.seen = d.seen ?? []; plumes.have = d.took ?? [] } })
  ctx.interactables.add({ space: 'world', position: lying, radius: 1.7, priority: 2, prompt: () => S.on || !nearest ? null : 'Pick up the feather', interact: () => { void take(ctx) } })
  { const n = () => plumes.have.length, owl = () => plumes.have.includes('owl'), stump = () => ({ x: AT.x, z: AT.z }), crate = () => flown.crate ? { x: flown.crate.x, z: flown.crate.z } : null, night = () => ctx.clock.night > 0.5
    leads.add({ id: 'feathers', title: 'Seven feathers', at: stump, status: () => KITE.signs.length > 5 ? 'done' : S.seen.length ? 'open' : 'hidden', steps: () => {
      const day = plumes.have.filter(i => i !== 'owl').length, s = [{ text: 'Sit still in Hushwood by day, and pick up what the birds leave', count: `${day} of 6`, done: day > 5 || owl(), at: stump() }, { text: owl() || night() ? 'Sit still in Hushwood at night' : 'Sit still in Hushwood once it is dark', done: owl(), at: stump() }]
      if (owl()) s.push({ text: 'Put the owl\'s feather on your kite, at Kite Overlook', done: KITE.mine?.f === 'owl', at: crate()! }, { text: night() ? 'Fly your kite, high, and see what an owl sees' : 'Fly your kite once it is dark', done: false, count: KITE.signs.length ? `${KITE.signs.length} of 6 lights` : '', at: crate()! }); return s } }) }
  dev({ group: 'Activities', label: 'Hushwood, sitting still', find: 'hushwood birds still stump', state: () => `${S.seen.length} of ${KINDS.length}`, actions: { Go: c => c.player.teleport(AT.x + Math.sin(AT.yaw) * 1.3, AT.z + Math.cos(AT.yaw) * 1.3, AT.yaw + Math.PI), 'Everybody comes': () => { S.still = 70 }, 'All feathers lie there': () => { S.seen = KINDS.map(k => k.id); plumes.have = [] }, 'All feathers in the bag': () => { S.seen = KINDS.map(k => k.id); plumes.have = [...S.seen] } } })
}
export function hushTick(ctx: Ctx, dt: number) {
  if (!S.on) S.t += dt; litter(ctx); if (S.on && !birds.length) { birds = KINDS.map(bird); for (const q of birds) ctx.spaces.world.scene.add(q.g) } if (!birds.length) return; hands = null; const dark = ctx.clock.night > 0.5
  for (const q of birds) {
    if (q.mode === 'away') { if (S.on && !!q.k.night === dark && S.still > q.k.at) come(q); continue } const g = q.g, P = g.position; q.t += dt
    if (q.mode === 'come' || q.mode === 'go') {
      const T = q.mode === 'come' ? 2.4 : 1.7, u = Math.min(1, q.t / T), k = q.mode === 'come' ? 1 - (1 - u) ** 2 : 1 - u * u; v.copy(P); P.lerpVectors(q.from, q.to, k); P.y -= Math.sin(k * Math.PI) * 1.1 * (1 - k); q.yaw = Math.atan2(P.x - v.x, P.z - v.z); g.rotation.set(0, q.yaw, 0); const f = Math.sin(ctx.time * 34 / Math.sqrt(q.k.s)) * 1.1 + 0.9; q.L.rotation.z = f; q.R.rotation.z = -f
      if (u >= 1) { if (q.mode === 'come') { q.mode = 'here'; q.t = 0; if (S.on) came.add('the ' + (plume(q.k.id)?.name ?? q.k.id).toLowerCase()); q.L.rotation.z = q.R.rotation.z = 0; ctx.audio.play('rustle', { at: P, pitch: 1.9, volume: 0.25 }); if (!S.seen.includes(q.k.id)) { S.seen.push(q.k.id); ctx.ui.toast(q.k.say, { kind: 'info' }); ctx.save.write() } } else { q.mode = 'away'; g.visible = false } } continue
    }
    // here: short hops, a peck, a look at you
    q.hop -= dt; const near = q.k.id === 'robin' && S.still > 85 && S.on, k = Math.max(0, 1 - q.t / 0.24)
    if (near && q.hop < 0 && q.t > 1) { v.set(AT.x + Math.sin(AT.yaw) * 0.47, seat.y + 0.27, AT.z + Math.cos(AT.yaw) * 0.47); if (P.distanceTo(v) > 0.05) { q.from.copy(P); q.to.copy(v); q.t = 0; q.hop = 9 } } else if (q.hop < 0) { q.hop = 0.7 + Math.random() * 2.6; if (Math.random() < 0.6) { const a = Math.random() * 6.28; q.from.copy(P); q.to.set(P.x + Math.sin(a) * 0.22, 0, P.z + Math.cos(a) * 0.22); const d = Math.hypot(q.to.x - AT.x, q.to.z - AT.z); if (d < 0.95 || d > 3.6) q.to.copy(P); ground(q.to); q.t = 0; q.yaw = d < 0.95 || d > 3.6 ? Math.atan2(AT.x - P.x, AT.z - P.z) : a } else q.yaw = Math.random() < 0.5 ? Math.atan2(AT.x - P.x, AT.z - P.z) + 0.4 : q.yaw }
    if (q.t < 0.24 && q.from.distanceTo(q.to) < 4) { P.lerpVectors(q.to, q.from, k); P.y += Math.sin(k * Math.PI) * 0.07; const f = near ? Math.sin(ctx.time * 34) + 0.9 : 0; q.L.rotation.z = f; q.R.rotation.z = -f } else { P.copy(q.to); q.L.rotation.z = q.R.rotation.z = 0 }
    if (near && P.y > seat.y + 0.15) { const s = Math.sin(AT.yaw), d = Math.cos(AT.yaw); hands = [v.clone().set(P.x + d * 0.05, P.y - 0.04, P.z - s * 0.05), new THREE.Vector3(P.x - d * 0.05, P.y - 0.04, P.z + s * 0.05)]; q.yaw = AT.yaw + Math.PI }
    g.rotation.y += Math.atan2(Math.sin(q.yaw - g.rotation.y), Math.cos(q.yaw - g.rotation.y)) * (1 - Math.exp(-dt * 14)); const pk = Math.sin(ctx.time * 1.7 + q.k.at * 3); g.rotation.x = !near && pk > 0.86 ? 0.75 * Math.abs(Math.sin(ctx.time * 9)) : q.k.id === 'wagtail' ? Math.sin(ctx.time * 11) * 0.07 : 0
  }
}
export const hushTest = { S, AT, plumes, down, get birds() { return birds.filter(b => b.mode === 'here').map(b => b.k.id) } }
