/** Somebody out for a walk along the beach stops at a castle, says one thing about this very castle, and, if the sea is coming for it, says that too. Then they walk on. */
import * as THREE from 'three'
import type { Ctx, System } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { found } from '../../explore/state.ts'
import { sea } from '../../explore/places/saltings.ts'
import { bubble } from '../../shop/bubble.ts'
import { arrive, type Body, bodies, face, needed, release, send, willing } from '../../shop/folk.ts'
import { person } from '../../shop/state.ts'
import { tideFelt } from '../../world/wide/ground.ts'
import { type Castle, facts, isBuilt, sand, work } from './castles.ts'
import { FREE } from './tools.ts'

/** True while the beach is busy with something else. */
export const contest = { on: false, /** there is a board on the beach */ told: false }
/** The hour (0..24) at which the sea will reach it within a day, or -1. It has stood still for seven years until the great mirror is mended. */
export function tideHour(ctx: Ctx, c: { x: number; y: number; z: number }) {
  if (!found.has('work-tide')) return -1; const k = tideFelt(c.x, c.z)
  for (let i = 0; i < 48; i++) { const h = (ctx.clock.hour + i / 4) % 24; if (sea.aim({ clock: { hour: h } } as Ctx) * k > c.y - 0.03) return h }
  return -1
}
const HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven']
export const oclock = (h: number) => HOURS[Math.round(h) % 12]
export type F = 'candle' | 'tall' | 'moat' | 'windows' | 'finds' | 'flags' | 'drip' | 'plain'
/** What is most remarkable about it, first things first. */
export function marks(c: Castle, dark: boolean): F[] {
  const f = facts(c), l: F[] = []; if (dark && f.kinds.has('candle')) l.push('candle'); if (f.top > 0.85) l.push('tall'); if (f.moat) l.push('moat'); if (f.windows > 2) l.push('windows'); if ([...f.kinds].filter(k => !(k in FREE)).length > 1) l.push('finds'); if (c.ops.filter(o => o.k === 'drip').length > 1) l.push('drip'); if (f.kinds.has('flag')) l.push('flags'); l.push('plain'); return l
}
export const SAYS: Record<string, Partial<Record<F, string>> & { plain: string; sea: string }> = {
  tilly: { tall: 'That is taller than it needs to be. Good.', moat: 'You dug all the way round. I would have stopped at the back.', windows: 'I counted the windows. Then I counted them again, for pleasure.', plain: 'Mm. I am going to stand here for a bit.', sea: 'The sea has this at about {h}. No sense hurrying it.' },
  osric: { candle: 'Candles. In a castle. I had thought it was only me.', tall: 'From up there one could see all twenty-two lanterns.', windows: 'Somebody in there is keeping late hours, by the windows.', plain: 'I do beg its pardon. I nearly walked into the garden.', sea: 'I ought to mention the water. It is expected here at {h}.' },
  bettony: { finds: 'You\'ve given it all your best shells, pet. I\'d have kept that one.', moat: 'A moat! And who are we keeping out, pet?', flags: 'Flags up. Somebody\'s expecting company.', plain: 'Well, I\'d move in. Where do you keep the jam?', sea: 'You do know the tide\'s here by {h}, pet? Have a good look at it first.' },
  nettle: { finds: 'Those shells are worth more than the castle. Don\'t tell it.', tall: 'I\'d have sold it by the floor.', flags: 'I had a flag like that. *Had*.', plain: 'How much? No. Don\'t tell me. I\'d buy it.', sea: 'Selling at {h}, are you? That\'s when the sea comes. I\'d take offers now.' },
  fennimore: { windows: 'So many windows, my dear, and every one with a view of the sea.', drip: 'These towers are quite mad, my dear. I admire them without reserve.', moat: 'A moat. One does so like to be asked in.', plain: 'Charming, my dear. I could stay until Thursday.', sea: 'I hear it is leaving at {h}, with the tide. We have that in common.' },
  dorrit: { windows: 'Windows, yes. And where\'s the letter box?', moat: 'Nobody gets a parcel over that. I\'d have to throw it.', tall: 'Top floor? I\'m not doing those stairs.', plain: 'No number on the door. I\'ll remember it.', sea: 'High water, {h}. That\'s not me saying so, that\'s the timetable.' },
  marlow: { moat: 'That\'d take a ferry, that moat. A small one.', plain: 'Hm. Stands straight.', tall: 'Hm. You could steer by that.', sea: 'Tide\'s here about {h}. It\'s got nothing against you.' },
  barnaby: { drip: 'It looks like it, um. Like it melted upwards.', moat: 'You made it a pool. That\'s. That\'s very kind of you.', plain: 'I had a line about sand. It got away.', sea: 'The sea\'s coming at {h}. It\'ll be warm for it, I think. Afterwards.' },
  isolde: { tall: 'Look how it stands. Nobody had to tell it.', flags: 'The flag is a little proud. Leave it so.', windows: 'The windows are not quite in a row. That is why one looks.', plain: 'Good shoulders, for a castle.', sea: 'At {h} the sea comes on. Let it have its entrance.' },
  sable: { moat: 'A moat. At last, somebody understands boundaries.', flags: 'You have flown a flag. That makes it official.', plain: 'I find no fault with it. I looked.', sea: 'The sea will hear the case at {h}. It does not usually find for sand.' },
  wick: { tall: 'Is it, no, it\'s fine. It\'s only that it\'s so *high*. It\'s lovely.', drip: 'How is that staying up? No, don\'t tell it.', windows: 'Every window the same size. I checked. I hope that\'s all right.', plain: 'I haven\'t touched it. I want that known.', sea: 'The water gets here at {h}. I\'m sorry. I\'d have told you sooner, I was checking.' },
}
const HEARD: Record<string, string> = { bettony: 'You\'ve seen the board, pet? Sunday, from ten. I\'m doing one as well. Don\'t laugh.', tilly: 'There is a board. Sunday, ten till five. I have bought string.', nettle: 'Sunday, castles, says the board. No entry fee. I did ask.', barnaby: 'There\'s a, um. A board. Sunday. I thought I\'d make a pool. It\'s allowed, I asked.', isolde: 'On Sunday I go round and look at all of them. It is on the board. Yours should stay as it is.' }
const G = { who: null as Body | null, c: null as Castle | null, t: 0, stage: 0, wait: 8, last: '', force: false, close: 0 }, up = new THREE.Vector3()
/** Which castle was visited on which day. */
const seen = new Map<number, number>()
const head = (b: Body) => () => up.copy(b.pos).setY(b.pos.y + 1.15 * (b.v.look.size ?? 1))
function leave(ctx: Ctx) { const b = G.who; G.who = null; G.c = null; G.stage = 0; if (b) { b.look = null; release(ctx, b) } }
/** Across the open beach, not round by the paths: those are for the long ways. */
export const straight = (b: Body) => { const d = Math.hypot(b.dest.x - b.pos.x, b.dest.z - b.pos.z); if (d > 23 && d < 45) b.path = [[b.dest.x, b.dest.z]] }
/** Somewhere out of the picture, dry, on the open beach, from where one can walk to the castle. */
export function from(ctx: Ctx, c: { x: number; y: number; z: number }): { x: number; z: number } | null {
  const P = ctx.player.position, W = ctx.spaces.world; let e: { x: number; z: number } | null = null, best = 1e9
  for (let k = 0; k < 32; k++) { const a = k / 32 * 6.2832, r = 20 + k % 4 * 2.5, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, y = W.groundAt(x, z); if (y < W.waterAt(x, z) + 0.05) continue; const v = up.set(x, y + 0.8, z).project(ctx.cam.camera); let s = Math.abs(y - c.y) * 6 + (v.z < 1 && Math.abs(v.x) < 1.25 ? 60 : 0); for (let i = 1; i < 6; i++) { const g = W.groundAt(x + (c.x - x) * i / 6, z + (c.z - z) * i / 6); if (g < W.waterAt(x + (c.x - x) * i / 6, z + (c.z - z) * i / 6)) s += 20; s += Math.max(0, Math.abs(g - c.y) - 0.8) * 5 } if (s < best) { best = s; e = { x, z } } } 
  return best > 55 ? null : e
}
function invite(ctx: Ctx, c: Castle) {
  const P = ctx.player.position, h = ctx.clock.hour, late = ctx.clock.night > 0.5
  const free = bodies.filter(b => SAYS[b.v.id] && !b.busy && !b.inside && !needed.has(b.v.id) && b.v.id !== G.last && person(b.v.id).met && (!late || b.v.id === 'osric' || h < 21)); if (!free.length) return false
  const m = marks(c, late), b = free.sort((p, q) => m.findIndex(k => SAYS[p.v.id][k]) - m.findIndex(k => SAYS[q.v.id][k]) || (p.v.id < q.v.id ? -1 : 1))[c.id % Math.min(3, free.length)]
  const far = Math.hypot(b.pos.x - P.x, b.pos.z - P.z) > 40, e = far ? from(ctx, c) : null; if (far && !e) return false
  if (e) arrive(ctx, b, { ...e, yaw: 0 }); b.busy = 'shop'; willing.add(b); b.inside = false; G.who = b; G.c = c; G.t = 0; G.stage = 0; G.last = b.v.id; seen.set(c.id, ctx.clock.day)
  // beside it, on the side they come from, and not on the player's feet
  const a0 = Math.atan2(b.pos.x - c.x, b.pos.z - c.z), pa = Math.atan2(P.x - c.x, P.z - c.z); let a = a0; if (Math.hypot(P.x - c.x, P.z - c.z) < 4 && Math.cos(a - pa) > 0.4) a = pa + (Math.sin(a - pa) < 0 ? -1.3 : 1.3)
  send(b, { x: c.x + Math.sin(a) * 2, z: c.z + Math.cos(a) * 2, yaw: a + Math.PI }); straight(b); return true
}
export const guestsSystem: System = {
  name: 'sand guests',
  setup(ctx) {
    dev({ group: 'House', label: 'Somebody at the sandcastle', find: 'castle visitor neighbour beach', state: () => G.who?.v.name ?? 'nobody', actions: { Now: () => { G.force = true; G.wait = 0 } } })
    ctx.events.on('space', () => { if (G.who) leave(ctx) })
  },
  update(ctx, dt) {
    if (ctx.space.id !== 'world' || !sand.list.length) return; const P = ctx.player.position
    if (!G.who) {
      if (work.id) { G.wait = Math.max(G.wait, 7); return } if ((G.wait -= dt) > 0) return; G.wait = 5; const h = ctx.clock.hour; if (h < 7 || h > 22 || ctx.input.locked) return
      const c = sand.list.find(c => Math.hypot(c.x - P.x, c.z - P.z) < 9 && (G.force || seen.get(c.id) !== ctx.clock.day) && !c.melt && !c.by && !contest.on && isBuilt(c)); if (c && invite(ctx, c)) G.force = false; return
    }
    const b = G.who, c = G.c!; G.t += dt; if (!sand.list.includes(c) || b.busy !== 'shop' && b.busy !== 'talk' || Math.hypot(c.x - P.x, c.z - P.z) > 45 || G.t > 150) { leave(ctx); return }
    if (b.busy === 'talk') return
    if (G.stage === 0) { if (b.there || Math.hypot(b.pos.x - c.x, b.pos.z - c.z) < 2.3) { G.stage = 1; G.close = 0 } return }
    face(b, c.x, c.z, dt); G.close += dt; const S = SAYS[b.v.id]
    if (G.stage === 1 && G.close > 1.4 && !work.id) { G.stage = 2; G.close = 0; const m = marks(c, ctx.clock.night > 0.5).find(k => S[k]) ?? 'plain'; bubble(ctx, b.v.id, head(b), S[m]!, 5) }
    else if (G.stage === 2 && G.close > 7) { G.stage = 3; G.close = 0; const h = tideHour(ctx, c); if (h >= 0) bubble(ctx, b.v.id, head(b), S.sea.replace('{h}', oclock(h)), 6) }
    else if (G.stage === 3 && G.close > 7 && contest.told && !sand.told.includes('sunday')) { sand.told.push('sunday'); G.close = 5; bubble(ctx, b.v.id, head(b), HEARD[b.v.id] ?? 'You have seen the board? Sunday. Everybody builds one.', 6) }
    else if (G.stage === 3 && G.close > 16) leave(ctx)
  },
}
