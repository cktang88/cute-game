/**
 * One Sunday on the beach. Once a castle of the player's stands, there is a painted board and a line of pennants beside it from Friday on: on Sunday everybody builds. Whoever comes between ten and five finds
 * two or three more castles round their own, each with its builder; Isolde goes from one to the next, says a sentence about each, and every one gets a ribbon for something true. It is held once, and nobody can lose it.
 */
import * as THREE from 'three'
import { dev } from '../../core/dev.ts'
import { leads } from '../../core/leads.ts'
import type { Ctx, System } from '../../core/types.ts'
import { weekday } from '../../core/week.ts'
import { bubble } from '../../shop/bubble.ts'
import { arrive, type Body, body, face, needed, release, send, willing } from '../../shop/folk.ts'
import { ground } from './build.ts'
import { type Castle, dress, facts, isBuilt, live, newCastle, dropCastle, sand, work } from './castles.ts'
import type { Op } from './field.ts'
import { contest, from, marks, SAYS, straight } from './guests.ts'
import { FREE, sign } from './tools.ts'

const o = (k: Op['k'], x = 0, y = 0, z = 0, a = 0, m: Partial<Op> = {}): Op => ({ k, x, y, z, a, f: 1, s: +(3 + x * 7 + z * 5 + y * 3).toFixed(2), ...m })
const ring = (r: number, n = 20) => { const p: number[] = []; for (let i = 0; i <= n; i++) p.push(Math.sin(i / n * 6.2832) * r, 0, Math.cos(i / n * 6.2832) * r); return p }
/** What each of them builds, what Isolde says to it, what the ribbon is for, and what they say to that. */
const ENTRY: Record<string, { ops: () => Op[]; verdict: string; prize: string; thanks: string }> = {
  barnaby: { ops: () => [o('dig', 0, 0, 0, 0, { p: [0, 0, 0, 0.02, 0, 0] }), o('dig', 0, 0, 0, 0, { p: ring(0.12, 8) }), o('dig', 0, 0, 0, 0, { p: ring(0.27, 14) }), o('dig', 0, 0, 0, 0, { p: ring(0.41) }), o('stair', 0, 0, -0.72, Math.PI), o('dome', -0.66, 0, 0.1), o('dome', 0.66, 0, 0.1), o('deco', 0.1, 0.24, -0.76, 0.4, { id: 'flag', n: [0, 1, 0] })], verdict: 'It is a pool. The water in it he carried himself. Eleven times.', prize: 'for eleven buckets of water', thanks: 'Oh. For, um. For me? It\'s only a hole.' },
  tilly: { ops: () => [o('keep'), o('tower', 0, 0.355, 0), o('spire', 0, 0.66, 0), o('window', 0, 0.2, 0.222), o('window', 0, 0.52, 0.18), o('door', 0, 0.004, 0.226), o('wall', 0.5, 0, 0), o('wall', -0.5, 0, 0), o('deco', 0, 0.95, 0, 0.3, { id: 'flag', n: [0, 1, 0] })], verdict: 'Straight. One could set a clock by it.', prize: 'for the only straight line on the beach', thanks: 'Mm. I did use a string.' },
  nettle: { ops: () => [o('gate'), o('tower', 0.42, 0, 0), o('tower', -0.42, 0, 0), o('deco', 0.42, 0.31, 0, 0.8, { id: 'flag', n: [0, 1, 0] }), o('deco', -0.42, 0.31, 0, 0.2, { id: 'flag', n: [0, 1, 0] }), o('deco', 0, 0.3, 0, 0, { id: 'candle', n: [0, 1, 0] })], verdict: 'A gate, and nothing behind it. That takes confidence.', prize: 'for a toll gate without a road', thanks: 'You pay at the gate. What\'s behind it is *your* business.' },
  bettony: { ops: () => [o('dome', 0, 0, 0), o('dome', 0.3, 0, 0.12), o('dome', -0.3, 0, 0.12), o('dome', 0.16, 0, -0.26), o('dome', -0.16, 0, -0.26), o('dome', 0, 0.14, 0), o('crenel', 0.3, 0.17, 0.12), o('deco', 0, 0.31, 0, 0, { id: 'candle', n: [0, 1, 0] })], verdict: 'These have been baked, not built. I would not change them.', prize: 'for five buns', thanks: 'Buns, pet. I sat down to do a castle and it came out buns.' },
}
/** What is true and odd about the player's own: the sentence, and what the ribbon is for. First things first. */
const N = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = (n: number) => N[n] ?? 'a great many'
function mark(c: Castle): [string, string] {
  const f = facts(c), id = (k: string) => c.ops.filter(q => q.id === k).length, drips = c.ops.filter(q => q.k === 'drip').length, stuck = c.ops.filter(q => q.id && !(q.id in FREE)).length
  if (f.kinds.has('feather')) return ['A feather. It is the only castle here that could leave if it wanted to.', 'for the best use of a feather']
  if (sand.told.includes('crab') && c.ops.some(q => q.k === 'door' || q.k === 'window')) return ['Somebody lives in it already. One does not ask for more.', 'for having a tenant']
  if (id('bridge')) return ['A bridge. It wants to be visited, and it is not ashamed of that.', 'for the smallest bridge on the coast']
  if (f.top > 0.95) return ['Look how it holds its head. Nobody told it that it was only sand.', 'for being taller than the judge\'s knee, by far']
  if (drips > 1) return ['This one was not built, it was let go. That is harder.', `for ${num(drips)} towers that all look surprised`]
  if (f.windows > 2) return ['So many windows. It wants to know who is coming.', `for ${num(f.windows)} windows, and nobody looking out of the same one twice`]
  if (stuck > 2) return ['It has dressed for the day.', `for wearing ${num(stuck)} things from the beach at once`]
  if (f.moat) return ['It keeps its distance, all the way round. I respect that.', 'for a moat that nobody fell into']
  if (id('candle')) return ['A candle, at noon. It thinks ahead.', 'for leaving a light on']
  if (id('flag')) return ['The flag goes with the wind and the castle does not. That is good partnering.', 'for a flag, and not saying whose']
  return ['Good shoulders. No fuss. I could watch it all day.', 'for good posture']
}
interface Part { c: Castle; b: Body | null; id: string }
const S = { on: false, parts: [] as Part[], judge: null as Body | null, i: 0, t: 0, said: false, wait: 0, end: 0, thank: 0, force: false, /** has been asked over */ asked: false, /** whose turn it is to look round, and at which castle everybody is */ turn: 0, at: [] as (Castle | null)[], heard: new Set<string>() }, v = new THREE.Vector3()
const mine = () => sand.list.filter(c => !c.by && isBuilt(c) && !c.melt), invited = () => sand.told.includes('sunday'), head = (b: Body) => () => v.copy(b.pos).setY(b.pos.y + 1.15 * (b.v.look.size ?? 1)), today = (c: Ctx) => S.force || weekday(c.clock.day) === 'Sunday' && c.clock.hour >= 10 && c.clock.hour < 17
const free = (id: string) => { const b = body(id); return b && !b.busy && !needed.has(id) ? b : null }
function call(ctx: Ctx, b: Body, c: { x: number; y: number; z: number }, x: number, z: number) {
  if (Math.hypot(b.pos.x - x, b.pos.z - z) > 30) { const e = from(ctx, c); if (!e) return false; arrive(ctx, b, { ...e, yaw: 0 }) } b.busy = 'shop'; b.inside = false; willing.add(b); send(b, { x, z, yaw: Math.atan2(c.x - x, c.z - z) }); straight(b); return true
}
let put: THREE.Group | null = null; const bp = new THREE.Vector3(0, -99, 0)
/** From Friday until it is over: a board on two posts, and pennants on a line behind it. */
function board(ctx: Ctx) {
  const d = weekday(ctx.clock.day), c = mine()[0], P = ctx.player.position, W = ctx.spaces.world, want = !!c && (d === 'Friday' || d === 'Saturday' || d === 'Sunday') && (!sand.held || sand.held === ctx.clock.day); contest.told = want && !sand.held
  if (put && (!want || Math.hypot(put.position.x - P.x, put.position.z - P.z) > 110)) { if (!want && Math.hypot(put.position.x - P.x, put.position.z - P.z) < 40) return; put.removeFromParent(); put = null; bp.y = -99; return }
  if (put || !want || Math.hypot(c.x - P.x, c.z - P.z) > 90) return
  for (let k = 0; k < 20; k++) { const a = Math.PI + (k % 2 ? -1 : 1) * (0.5 + k * 0.13), r = 3 + k * 0.08, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, y = W.groundAt(x, z); if (y < W.waterAt(x, z) + 0.05 || sand.list.some(q => Math.hypot(q.x - x, q.z - z) < 2.4)) continue; v.set(x, y + 1, z).project(ctx.cam.camera); if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.hypot(x - P.x, z - P.z) < 40) continue
    put = sign((px, pz) => W.groundAt(x + px, z + pz) - y, Math.atan2(c.x - x, c.z - z)); put.position.set(x, y, z); W.scene.add(put); bp.set(x, y + 0.6, z); return }
}
/** Everybody goes home; what they built stays for the sea. */
function over(ctx: Ctx) { for (const b of [S.judge, ...S.parts.map(p => p.b)]) if (b) { b.look = null; release(ctx, b) } S.on = false; S.judge = null; S.parts = []; contest.on = false }
function begin(ctx: Ctx, c: Castle): boolean {
  const judge = free('isolde'); if (!judge) return false; const W = ctx.spaces.world, P = ctx.player.position, C = ctx.cam.camera, had = sand.list.filter(k => k.by), at: [number, number][] = had.map(k => [k.x, k.z])
  if (!had.length) { // room for them, where nobody is looking just now
    const ids = Object.keys(ENTRY).filter(id => free(id)).slice(0, 3); if (ids.length < 2) return false
    for (let k = 0; k < 26 && at.length < ids.length; k++) { const a = k * 2.4 + c.id, r = 3.7 + k * 0.14, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (Math.hypot(x - P.x, z - P.z) < 3 || [...sand.list, ...at.map(q => ({ x: q[0], z: q[1] }))].some(q => Math.hypot(q.x - x, q.z - z) < 3.1) || ground(x, z)) continue; v.set(x, W.groundAt(x, z) + 0.3, z).project(C); if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.hypot(x - P.x, z - P.z) < 26) continue; at.push([x, z]) }
    if (at.length < 2) return false; at.forEach(([x, z], i) => { const k = newCastle(x, W.groundAt(x, z), z); k.by = ids[i]; k.ops = ENTRY[ids[i]].ops(); const turn = Math.atan2(c.x - x, c.z - z), s = Math.sin(turn), q = Math.cos(turn); for (const p of k.ops) { [p.x, p.z] = [p.x * q + p.z * s, p.z * q - p.x * s]; p.a += turn; if (p.p) for (let j = 0; j < p.p.length; j += 3) [p.p[j], p.p[j + 2]] = [p.p[j] * q + p.p[j + 2] * s, p.p[j + 2] * q - p.p[j] * s] } })
  }
  S.parts = sand.list.filter(k => k.by && Math.hypot(k.x - c.x, k.z - c.z) < 16).map(k => ({ c: k, b: free(k.by!), id: k.by! })); for (const p of S.parts) { const a = Math.atan2(p.c.x - c.x, p.c.z - c.z) + 0.7; if (p.b && !call(ctx, p.b, p.c, p.c.x + Math.sin(a) * 1.75, p.c.z + Math.cos(a) * 1.75)) p.b = null }
  S.parts.push({ c, b: null, id: '' }); S.i = 0; S.said = false; S.at = []; S.turn = 0; S.heard.clear(); S.judge = judge; S.on = true; S.end = 0; contest.on = true; go(ctx); return true
}
function go(ctx: Ctx) { const p = S.parts[S.i], j = S.judge!, a = Math.atan2(j.pos.x - p.c.x, j.pos.z - p.c.z) - (p.b ? 0.5 : 0); S.said = false; S.asked = false; S.t = 0; call(ctx, j, p.c, p.c.x + Math.sin(a) * 1.75, p.c.z + Math.cos(a) * 1.75)
  if (!p.id) S.parts.forEach((q, i) => { if (q.b) stand(ctx, i, p.c, a + (i % 2 ? -1 : 1) * (0.75 + 0.6 * Math.floor(i / 2))) }) } // for the last one everybody comes over
function stand(ctx: Ctx, i: number, c: Castle, a: number) { const b = S.parts[i].b!, X = (q: number) => c.x + Math.sin(q) * 1.95, Z = (q: number) => c.z + Math.cos(q) * 1.95; for (let n = 1; n < 12 && [S.judge, ...S.parts.map(q => q.b)].some(o => o && o !== b && Math.hypot(o.dest.x - X(a), o.dest.z - Z(a)) < 1.35); n++) a += (n % 2 ? 1 : -1) * n * 0.45 /* nobody stands on anybody's paws */; S.at[i] = c; call(ctx, b, c, c.x + Math.sin(a) * 1.95, c.z + Math.cos(a) * 1.95) }
function ribbon(p: Part) { if (p.c.ops.some(q => q.id === 'ribbon')) return; const a = p.id ? Math.atan2(S.parts[S.parts.length - 1].c.x - p.c.x, S.parts[S.parts.length - 1].c.z - p.c.z) : 0.6; p.c.ops.push(o('deco', Math.sin(a) * 0.86, 0, Math.cos(a) * 0.86, a, { id: 'ribbon', n: [0, 1, 0], s: p.id ? p.c.id : 0 })); const l = live.get(p.c.id); if (l) dress(l) }
export const contestSystem: System = {
  name: 'sand contest',
  setup(ctx) {
    const spot = () => { const c = mine()[0] ?? sand.list[0]; return c ? { x: c.x, z: c.z } : { x: -27, z: 545 } }
    leads.add({ id: 'sandday', title: 'Sunday on the beach', who: 'Isolde', status: () => sand.held ? 'done' : invited() ? 'open' : 'hidden', at: spot,
      steps: () => [{ text: 'Have a castle standing on the beach', done: mine().length > 0, at: spot() }, { text: weekday(ctx.clock.day) === 'Sunday' && ctx.clock.hour < 17 ? 'Go to your castle, today until five' : 'Come to your castle on Sunday, between ten and five', done: sand.held > 0 || S.on, at: spot() }, ...(S.on ? [{ text: 'Hear what Isolde says', done: false, at: spot() }] : [])] })
    ctx.interactables.add({ space: 'world', position: bp, radius: 2, priority: 0.5, prompt: () => bp.y > -50 && !invited() ? 'Read the painted board' : null, interact: () => { sand.told.push('sunday'); ctx.audio.play('letter'); ctx.ui.toast('Sunday, sandcastles, from ten till five. Everybody builds one, and yours is on the list already.', { title: 'Painted on the board' }); ctx.save.write() } })
    ctx.events.on('space', () => { if (S.on) over(ctx) })
    dev({ group: 'House', label: 'Sunday on the beach', find: 'sand contest castle sunday', state: () => sand.held ? `held on day ${sand.held}` : S.on ? 'under way' : 'to come', actions: { Now: () => { S.force = true; sand.held = 0; S.wait = 0 } } })
  },
  update(ctx, dt) {
    if (ctx.space.id !== 'world') return; const P = ctx.player.position
    if (!S.on) {
      if ((S.wait -= dt) > 0) return; S.wait = 1; board(ctx)
      if (sand.held) { for (const c of sand.list) if (c.by && ctx.clock.day > sand.held && Math.hypot(c.x - P.x, c.z - P.z) > 60) { dropCastle(c); break } return }
      if (!today(ctx) || work.id) return; const c = mine().find(c => Math.hypot(c.x - P.x, c.z - P.z) < 45); if (c && begin(ctx, c)) S.force = false; return
    }
    const j = S.judge!, p = S.parts[S.i], c = S.parts[S.parts.length - 1].c; if (!p && S.end > 0) { // until five they stroll from one to the next, and say what they see there
      S.end -= dt; for (let i = 0; i < S.parts.length; i++) { const q = S.parts[i]; if (q.b && q.b.busy !== 'shop' && q.b.busy !== 'talk') q.b = null; const k = S.at[i] ?? q.c; if (q.b?.there && q.b.busy === 'shop') face(q.b, k.x, k.z, dt) } if (S.end <= 0 || !S.force && !today(ctx) || Math.hypot(c.x - P.x, c.z - P.z) > 60 || S.parts.some(q => !sand.list.includes(q.c))) { over(ctx); return }
      if ((S.t += dt) < 9) return; const who = S.parts.filter(q => q.b && q.b.busy === 'shop'); if (!who.length) { over(ctx); return } const q = who[Math.floor(S.turn / 2) % who.length], i = S.parts.indexOf(q), n = S.turn++; S.t = 0
      if (n % 2 === 0) { const l = S.parts.map(r => r.c), k = S.at[i] === c || n < 2 * who.length && n > 1 ? l[(i + 1 + Math.floor(n / 2 / who.length)) % l.length] : c; if (S.at[i] !== k) { const a = Math.atan2(q.b!.pos.x - k.x, q.b!.pos.z - k.z); stand(ctx, i, k, k === c && Math.cos(a - Math.atan2(P.x - c.x, P.z - c.z)) > 0.6 ? a + 1.1 : a) } }
      else if (S.at[i] && S.at[i] !== q.c && q.b!.there) { const say = SAYS[q.id], m = marks(S.at[i]!, false).filter(k => say?.[k]); const line = say && m.map(k => say[k]!).find(t => !S.heard.has(t)); if (line) { S.heard.add(line); bubble(ctx, q.id, head(q.b!), line, 5) } } /* nobody says a thing twice */ return
    }
    if (Math.hypot(c.x - P.x, c.z - P.z) > 60 || S.parts.some(q => !sand.list.includes(q.c))) { over(ctx); S.wait = 6; return } if (j.busy === 'talk') return
    for (const q of S.parts) if (q.b?.there && q.b.busy === 'shop') face(q.b, (S.at[S.parts.indexOf(q)] ?? q.c).x, (S.at[S.parts.indexOf(q)] ?? q.c).z, dt); S.t += dt; if (work.id || Math.hypot(c.x - P.x, c.z - P.z) > 14) { S.t = Math.min(S.t, 1); return } // she waits until whoever built it is there to hear it
    const near = j.there || Math.hypot(j.pos.x - p.c.x, j.pos.z - p.c.z) < 2.2; if (!near && !S.said && S.t < 40) return; face(j, p.c.x, p.c.z, dt); const [say, prize] = p.id ? [ENTRY[p.id].verdict, ENTRY[p.id].prize] : mark(p.c)
    if (!S.said && !p.id && S.t < 45) { v.set(j.pos.x, j.pos.y + 0.8, j.pos.z).project(ctx.cam.camera); if (!(v.z < 1 && Math.abs(v.x) < 0.85 && Math.hypot(c.x - P.x, c.z - P.z) < 6)) { if (!S.asked && S.t > 4) { S.asked = true; bubble(ctx, 'isolde', head(j), 'And this one is yours. Come and stand beside it.', 6) } return } } // it is said to their face, not to their back
    if (!S.said) { S.said = true; S.t = 0; bubble(ctx, 'isolde', head(j), say, 5) }
    else if (S.t > 5.4 && !p.c.ops.some(q => q.id === 'ribbon')) { ribbon(p); ctx.audio.play('ting', { at: v.set(p.c.x, p.c.y + 0.4, p.c.z) }); bubble(ctx, 'isolde', head(j), `A ribbon, ${prize}.`, 4); S.thank = 0; if (!p.id) { ctx.ui.toast(`Yours has a ribbon ${prize}. Everybody claps, and Barnaby claps the longest.`.replace('Barnaby claps', S.parts.some(q => q.id === 'barnaby') ? 'Barnaby claps' : 'Bettony claps'), { title: 'Sunday on the beach', kind: 'good' }); sand.held = ctx.clock.day; ctx.save.write() } }
    else if (p.b && !S.thank && S.t > 9) { S.thank = 1; bubble(ctx, p.id, head(p.b), ENTRY[p.id].thanks, 4.5) }
    else if (S.t > (p.b ? 14 : 10.5)) { S.i++; if (S.parts[S.i]) go(ctx); else { S.end = S.force ? 120 : 9999; S.t = 4 } }
  },
}
