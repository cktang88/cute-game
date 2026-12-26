/** Who comes along when the fire can be seen: one after another at dusk, three at most, each to a log. They walk in from inland, out of your picture, and go home the same way. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { arrive, bodies, needed, release, send, spot, stopAt, type Body } from '../../shop/folk.ts'
import { bubble, hush, saying } from '../../shop/bubble.ts'
import { person, warm } from '../../shop/state.ts'
import type { Dish } from './food.ts'
import { at, F, heat, hours, lit, S } from './fire.ts'
import { TALKS, TELLS, VOICE } from './words.ts'
interface Guest { b: Body; seat: number; phase: 'come' | 'sit' | 'go'; t: number; ate: number; from: THREE.Vector3; hello: boolean; /** seconds until they say what they have told nobody */ tell?: number }
export const company: Guest[] = []
/** in the fire's metres, on the two logs at the sides: x, z */ const SEATS: [number, number][] = [[-1.98, -0.45], [2.03, -0.35], [-2.0, 0.55], [2.02, 0.6]], WAYS: [number, number][] = [[4, -25], [-3, -21], [8, -22], [-8, -17]]
const mid = new THREE.Vector3(), v = new THREE.Vector3(); let next = 6, chat: { q: typeof TALKS[number]; i: number; t: number } | null = null, still = 12, lone = 0, last = -1, tonight: string[] = []
export const name = (id: string) => person(id).met ? bodies.find(b => b.v.id === id)!.v.name : 'the neighbour'
const evening = (c: Ctx) => c.clock.hour > 17 && c.clock.hour < 22.6
const head = (g: Guest) => () => v.set(g.b.pos.x, g.b.pos.y + (g.phase === 'sit' ? 0.28 : 0) + (g.b.rig?.height ?? 1.1) + 0.1, g.b.pos.z).clone()
export const say = (c: Ctx, id: string, t: string, sec = 0) => { const g = company.find(g => g.b.v.id === id); if (g) bubble(c, 'fire-' + id, head(g), t, sec) }
const seen = (c: Ctx, x: number, y: number, z: number) => { const e = c.cam.camera; v.set(x, y, z).applyMatrix4(e.matrixWorldInverse); if (v.z > 0) return false; v.applyMatrix4(e.projectionMatrix); return Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.2 }
/** `now`: sitting already, for tests. */
export function invite(c: Ctx, who?: string, now = false) {
  const seat = [0, 1, 2, 3].find(i => !company.some(g => g.seat === i)); if (seat === undefined) return false; const W = c.spaces.world
  const l = bodies.filter(b => !b.busy && !needed.has(b.v.id) && VOICE[b.v.id] && !tonight.includes(b.v.id) && (!who || b.v.id === who) && Math.hypot(b.pos.x - F.x, b.pos.z - F.z) > 60).sort((a, b) => (S.came[a.v.id] ?? 0) - (S.came[b.v.id] ?? 0) || bodies.indexOf(a) - bodies.indexOf(b)); if (!l.length) return false
  // somebody who has something to settle with one who is here already, if there is such a one
  const b = l.find(b => TALKS.some(q => !S.told.includes(q.id) && q.two.includes(b.v.id) && company.some(g => q.two.includes(g.b.v.id)))) ?? l[who ? 0 : Math.floor(Math.random() * Math.min(3, l.length))]
  const way = WAYS.map(([x, z]) => at(x, 0, z)).find(p => !seen(c, p.x, F.y + 0.6, p.z) && W.groundAt(p.x, p.z, 60) > 0.3 && Math.hypot(p.x - c.player.position.x, p.z - c.player.position.z) > 14); if (!way && !now) return false
  const s = at(SEATS[seat][0], 0, SEATS[seat][1]), yaw = Math.atan2(F.x - s.x, F.z - s.z), from = way ?? at(4, 0, -25); b.busy = 'cafe'; send(b, { x: s.x, z: s.z, yaw, seat: 0.24 }); b.inside = false; const p = now ? s : from; b.pos.set(p.x, W.groundAt(p.x, p.z, 60), p.z); b.path = now ? [] : [[s.x + (s.x - F.x) * 0.3, s.z + (s.z - F.z) * 0.3], [s.x, s.z]]; b.there = now; b.pace = 1.25; b.look = null
  company.push({ b, seat, phase: 'come', t: 0, ate: 0, from: from.clone(), hello: false }); tonight.push(b.v.id); return true
}
export function goHome(c: Ctx, g: Guest, word = true) { if (g.phase === 'go') return; g.phase = 'go'; g.t = 0; if (word) say(c, g.b.v.id, VOICE[g.b.v.id].bye, 5); g.b.look = null; g.b.rig?.mood('neutral'); send(g.b, { x: g.from.x, z: g.from.z, yaw: 0 }); g.b.path = [[g.from.x, g.from.z]] }
function gone(c: Ctx, g: Guest) { company.splice(company.indexOf(g), 1); hush('fire-' + g.b.v.id); g.b.pace = undefined; g.b.busy = null; g.b.stop = stopAt(g.b.v, c.clock.hour); release(c, g.b); arrive(c, g.b, spot(g.b.v, g.b.stop!.at)) }
/** Hands one of them what you have made. */
export function treat(c: Ctx, id: string, d: Dish) { const g = company.find(g => g.b.v.id === id); if (!g) return; const T = VOICE[id].thanks; say(c, id, T[d] ?? T.any, 5); void g.b.rig?.act('eat'); g.b.rig?.mood('happy'); if (!g.ate++) warm(id, 2); still = 14; if (TELLS[id] && !S.told.includes('own-' + id)) { g.tell = 7; still = 22 } }
/** Who has had least so far. */
export const hungry = () => company.filter(g => g.phase === 'sit').sort((a, b) => a.ate - b.ate || a.t - b.t).reverse().sort((a, b) => a.ate - b.ate)[0]?.b.v.id ?? null
export const sendAll = (c: Ctx) => { for (const g of [...company]) gone(c, g) }
export function companyTick(c: Ctx, dt: number) {
  const D = Math.floor(hours(c) / 24 - 0.25); if (D !== last) { last = D; tonight = company.map(g => g.b.v.id) }
  const P = c.player.position, d = Math.hypot(P.x - F.x, P.z - F.z), here = c.space.id === 'world' && d < 13; at(0, 0.5, 0, mid)
  if (here && lit(c) && heat > 0.4 && evening(c) && company.filter(g => g.phase !== 'go').length < 3 && !document.querySelector('.dlg.on')) { if ((next -= dt) < 0) next = invite(c) ? 16 + Math.random() * 10 : 3 } else if (!company.length) next = 6
  lone = here ? 0 : lone + dt
  for (const g of [...company]) { g.t += dt; const b = g.b
    if (g.phase === 'come' && b.there) { g.phase = 'sit'; g.t = 0; b.look = mid; b.rig?.mood('happy'); S.came[b.v.id] = (S.came[b.v.id] ?? 0) + 1 }
    if (g.phase === 'sit' && !g.hello && g.t > 0.8) { g.hello = true; const l = VOICE[b.v.id].come; say(c, b.v.id, l[(S.came[b.v.id] - 1) % l.length], 5); still = 10 }
    if (g.tell && g.phase === 'sit' && !saying('fire-' + b.v.id) && (g.tell -= dt) <= 0) { g.tell = 0; S.told.push('own-' + b.v.id); say(c, b.v.id, TELLS[b.v.id], 8) }
    if (g.phase !== 'go' && (!lit(c) || c.clock.hour > 23 || c.clock.hour < 16 || lone > 45)) goHome(c, g, d < 25)
    if (g.phase === 'go') { const e = Math.hypot(b.pos.x - P.x, b.pos.z - P.z), out = c.space.id !== 'world' || d > 60 || !seen(c, b.pos.x, b.pos.y + 0.6, b.pos.z); if (out && (e > 16 || d > 60) || b.there && g.t > 30) gone(c, g) } }
  // now and then they talk among themselves
  if (chat) { if ((chat.t -= dt) < 0) { const { q, i } = chat, l = q.say[i], both = q.two.every(id => company.some(g => g.b.v.id === id && g.phase === 'sit')); if (!l || !both) chat = null; else { say(c, q.two[l[0]], l[1], 4); chat.i++; chat.t = 2.4 + l[1].length * 0.055 } } }
  else if ((still -= dt) < 0 && here && !company.some(g => saying('fire-' + g.b.v.id))) { const q = TALKS.find(q => !S.told.includes(q.id) && q.two.every(id => company.some(g => g.b.v.id === id && g.phase === 'sit'))); still = 9; if (q) { chat = { q, i: 0, t: 0 }; S.told.push(q.id); still = 25 } }
}
