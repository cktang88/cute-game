import type { Ctx } from '../core/types.ts'
import { tearoom } from '../explore/places/tearoom.ts'
import { bodies, release, send, type Body } from '../shop/folk.ts'
import { bubble } from '../shop/bubble.ts'
import { getCup, idle } from './counter.ts'
import { handAt, lengthOf, type Pattern } from './cup/hands.ts'
import { ORDERS, priceOf } from './orders.ts'
import { costOf, takeBake } from './pastry.ts'
import { fresh, HELP_MORE, MORE } from './lines.ts'
import { C, h } from './state.ts'
import { cafeGuests, hand, hasFor, use, type Guest } from './tearoom.ts'
/** Neighbours who will stand behind the counter. Each draws one thing well, has hours, a day off, and leaves a note by the till. */
interface Hand { art: Pattern; name: string; note: string; from: number; to: number; off: number; about: string; start: string; ask: string; keep: string; end: string; serve: string[]; till: string[]; out: string }
export const HANDS: Record<string, Hand> = {
  bettony: { art: 'heart', name: 'A heart', note: 'A little lopsided, and entirely meant.', from: 8, to: 16, off: 3, about: 'Knows what everybody wants before they do, and is usually right.', start: 'Give me that apron. No, the clean one, pet.', ask: 'Well, I\'ve enjoyed myself. Do you want me again, or was that charity?', keep: 'Course I will. I\'ll bring my own cloth, yours is a disgrace.', end: 'No harm done, pet. I\'ve jam on anyway.', serve: ['There you are, pet. Mind, it\'s hot.', 'Get that down you.'],
    till: ['All gone well, pet. I gave one away to somebody with a face like Monday. I\'ve put my own petals in for it.', 'Somebody asked for it weaker. I made it the same and told them it was weaker. They were ever so pleased.', 'Your spoons are now where spoons go.'], out: 'We ran out, pet, so I sold them a chat.' },
  wick: { art: 'rosetta', name: 'A fern', note: 'Nineteen leaves on the left, and nineteen on the right.', from: 9, to: 16, off: 1, about: 'Slow, and checks everything. Has never yet made a bad one, which worries them.', start: 'I\'ll just, is this the, yes. I\'ve read the label. I\'ll read it again.', ask: 'Was it all right? You can say. I counted the petals four times.', keep: 'Oh! Good. Good. I\'ll write down where everything is.', end: 'No, that\'s, that\'s fine. I\'d have told me the same.', serve: ['It\'s, careful, it\'s level. I checked.', 'Is that the right table? It is. Good.'],
    till: ['Everything matched. I checked it, and then I checked how I had checked it.', 'The machine made a noise at eleven. It\'s stopped. I\'ve written the noise down.', 'Nobody complained. I did ask. I think I asked too often.'], out: 'We ran out of something. I should have seen it coming. I did see it coming.' },
  osric: { art: 'swan', name: 'A swan', note: 'It is looking away. That is how one knows that it is a swan.', from: 12, to: 20, off: 5, about: 'Only from noon, and with apologies. Draws swans.', start: 'I do beg your pardon. Which end of it is hot? Ah. Both.', ask: 'Forgive me, I should quite understand if you had somebody more awake in mind.', keep: 'I am honoured. I shall have to buy a second waistcoat.', end: 'Not at all. I was never here. I am often told so.', serve: ['Forgive the wait. It was a long swan.', 'I do hope that this is yours. It has your look.'],
    till: ['An agreeable afternoon. I apologised to eleven people, and three of them apologised back.', 'I drew a swan for a lady who had wished for a duck. We spoke no more about it.', 'I beg your pardon, I drank one. The petals for it are underneath.'], out: 'We had nothing left by the end. I described it to them instead. One of them paid.' },
  barnaby: { art: 'tulip', name: 'A tulip', note: 'Or a small wave, coming in.', from: 8, to: 17, off: 6, about: 'Best with the green tea. Has to be reminded that there are customers.', start: 'Is this where I stand? It\'s nice here. Do people usually come?', ask: 'Was that a morning? It went, didn\'t it? Should I, um, do another?', keep: 'Oh, good. I\'d started to think about a poem about the jug.', end: 'That\'s all right. I\'ll take the idea of the jug with me, if I may.', serve: ['Here. I think it\'s yours. Is it yours?', 'It\'s got a bit of steam on it. I left that in.'],
    till: ['There were some people. They were nice. I think that is all the petals.', 'I looked at the foam for a while, and there was a queue when I looked up. They were looking at it too.', 'The poem has a second line now. It is mostly about the jug.'], out: 'There wasn\'t any left. We all just sat for a bit. It was good, really.' },
}
export interface Help { id: string; /** still the first morning, which costs nothing */ trial: boolean; day: number; cups: number; /** the drawer, since you last looked */ till: { cups: number; petals: number; out: boolean; n: number } }
export const newHelp = (id: string, day: number): Help => ({ id, trial: true, day, cups: 0, till: { cups: 0, petals: 0, out: false, n: 0 } })
let body: Body | null = null, last = NaN, part = 0, serving: Guest | null = null, wait = 0, draw: { id: string; t: number; seed: number } | null = null
const S = () => ({ x: tearoom.door.x + 1.35, z: tearoom.door.z - 0.95, yaw: Math.PI }), say = (ctx: Ctx, b: Body, t: string, sec = 4) => bubble(ctx, b.v.id, () => b.pos.clone().setY(b.pos.y + (b.rig?.height ?? 1.1) + 0.05), t, sec)
/** Does this neighbour work at this hour of this day? */
export const works = (id: string, day: number, hour: number) => { const H = HANDS[id]; return !!H && Math.floor(day) % 7 !== H.off && hour >= H.from && hour < H.to }
/** Their share is a third of every cup, once they are more than a trial. */
export const share = (p: number) => C.help && !C.help.trial ? Math.round(p * 2 / 3) : p
export const atWork = () => body
/** Something for the cup until their own drawing has been poured once, quietly, between two frames each time. */
let plain = ''; const spot = () => { if (!plain) { const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 128; g.fillStyle = '#b77a42'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f6ecdc'; g.beginPath(); g.arc(64, 62, 26, 0, 7); g.fill(); plain = c.toDataURL('image/jpeg', 0.8) } return plain }
const pic = (green: boolean) => C.drawn[C.help!.id + (green ? '+' : '')] ?? spot()
function paint(ctx: Ctx) {
  const id = C.help!.id, k = [id, id + '+'].find(k => !C.drawn[k]); if (!k || !idle()) { draw = null; return } const st = getCup(ctx, false); if (!st) return; const p = HANDS[id].art, T = lengthOf(p), dt = 1 / 40
  if (!draw || draw.id !== k) { draw = { id: k, t: 0, seed: id.length * 3 + 1 }; st.look({ green: k.endsWith('+') ? 1 : 0 }); st.begin(draw.seed, 0); st.level = 0.6; st.mixed = 1 }
  draw.t += dt; st.level = Math.min(1, 0.6 + 0.4 * draw.t / T); st.step(dt, draw.t <= T ? handAt(p, draw.t, dt) : null, { foam: 0.5 }, null); if (draw.t > T + 0.5) { C.drawn[k] = st.snapshot(256); draw = null }
}
export function helpTick(ctx: Ctx, dt: number, far: boolean) {
  const K = C.help, now = ctx.clock.day + ctx.clock.hour / 24; if (!K || !C.open) { if (body) { release(ctx, body); body = null } last = now; return }
  const on = works(K.id, ctx.clock.day, ctx.clock.hour), H = HANDS[K.id]; paint(ctx)
  // while nobody is looking: a cup or so an hour, out of the same tins
  if (far && now > last && now - last < 3) for (let t = last; t < now; t += 0.25 / 24) { const q = Math.min(0.25 / 24, now - t), hr = (t % 1) * 24; if (!works(K.id, Math.floor(t), hr)) continue; part += q * 24 * 1.1; if (part >= 1) { part--; const l = Object.values(ORDERS).filter(o => hasFor(o)); if (!l.length) { K.till.out = true; continue } const o = l[Math.floor(Math.random() * l.length)]; use(o.kind, o.milk); K.till.cups++; K.cups++; C.served++; const eat = Math.random() < 0.5 ? takeBake() : null; K.till.petals += share(priceOf(o) + (eat ? costOf(eat) : 0)) } }
  last = now
  if (!on) { if (body) { { const t = fresh(ctx, [ORDERS[K.id].bye, ...MORE[K.id].bye]); if (t) say(ctx, body, t, 4) } release(ctx, body); body = null; serving = null } return }
  if (body && body.busy !== 'cafe') { body = null; serving = null; return } // something larger in the village has called them away
  if (!body) { const b = bodies.find(b => b.v.id === K.id); if (!b || b.busy) return; body = b; b.busy = 'cafe'; b.look = null; if (b.inside || far || Math.hypot(b.pos.x - S().x, b.pos.z - S().z) > 30) b.pos.set(S().x + 6, 0, S().z - 9); b.inside = false; b.pos.y = ctx.spaces.world.groundAt(b.pos.x, b.pos.z, 50); send(b, S()); if (!K.cups && !far) say(ctx, b, H.start, 6) }
  if (far) { serving = null; return }
  // they leave you the first chance at every guest, and help whoever has sat a while
  if (serving && (!cafeGuests().includes(serving) || serving.phase !== 'wait')) { serving = null; send(body, S()) }
  if (!serving) { serving = body.there ? cafeGuests().find(g => g.phase === 'wait' && g.t > 14 && hasFor(g.o)) ?? null : null; wait = 9; return }
  if (wait > 0) { if (idle()) wait -= dt; if (wait <= 0) { const g = serving, dx = g.seat.x - g.table.x, dz = g.seat.z - g.table.z, l = Math.hypot(dx, dz) || 1; send(body, { x: g.table.x - dz / l * 1.25, z: g.table.z + dx / l * 1.25, yaw: Math.atan2(dz / l, -dx / l) }) } return }
  wait -= dt; if (body.there || wait < -14) { const g = serving, green = g.o.kind === 'matcha'; serving = null; K.cups++; { const t = fresh(ctx, [...H.serve, ...HELP_MORE[K.id].serve]); if (t) say(ctx, body, t, 3) } hand(ctx, g, { kind: g.o.kind, ...(g.o.milk ? { art: { name: H.name, note: H.note, img: pic(green) } } : {}) }, 'help'); send(body, S()) }
}
/** Who could be asked: those who have sat here more than once. */
export const asks = () => Object.keys(HANDS).filter(id => (C.guests[id] ?? 0) >= 2)
/** The part of the counter that is about other people. */
export function helpSheet(ctx: Ctx, button: (t: string, f: () => void, cls?: string) => HTMLElement, again: () => void): HTMLElement[] {
  const K = C.help, name = (id: string) => bodies.find(b => b.v.id === id)?.v.name ?? id, row = (t: string, small: string, ...b: HTMLElement[]) => { const r = h('div', 'hand'), l = h('div'), a = h('div', 'acts'); l.append(h('b', '', t), h('small', '', small)); a.append(...b); r.append(l, a); return r }
  if (!K) { const l = asks(); return l.length ? [h('p', '', 'You need not do this alone. The first morning is a favour; after that, they keep a third of every cup they carry.'), ...l.map(id => row(name(id), `${HANDS[id].about} ${clock(HANDS[id].from)} to ${clock(HANDS[id].to)}.`, button('Ask for a morning', () => { C.help = newHelp(id, Math.floor(ctx.clock.day)); last = NaN; C.open = true; ctx.save.write(); ctx.ui.toast(`${name(id)}: ${HANDS[id].start}`, { kind: 'good' }); again() })))] : C.served >= 3 ? [h('p', 'soft', 'Somebody who has sat here a few times might be glad to stand on the other side of the counter.')] : [] }
  const H = HANDS[K.id], out: HTMLElement[] = []
  if (K.till.cups || K.till.out) { const n = h('div', 'note'); n.append(h('div', '', K.till.out ? H.out : [...H.till, ...HELP_MORE[K.id].till][K.till.n % 7]), h('small', '', `${K.till.cups} cup${K.till.cups === 1 ? '' : 's'}. ${name(K.id)}`)); n.append(button(K.till.petals ? `Take ${K.till.petals} petals from the drawer` : 'Put the note away', () => { ctx.inventory.petals += K.till.petals; ctx.audio.play(K.till.petals ? 'coin' : 'place'); K.till = { cups: 0, petals: 0, out: false, n: K.till.n + 1 }; ctx.save.write(); again() }, 'main')); out.push(n) }
  const tried = K.trial && (K.cups >= 3 || Math.floor(ctx.clock.day) > K.day), gone = (t: string) => { ctx.inventory.petals += K.till.petals; C.help = null; ctx.save.write(); ctx.ui.toast(t, { kind: 'info' }); again() }
  out.push(tried ? row(name(K.id), H.ask, button('Not just now', () => gone(H.end)), button('Please stay', () => { K.trial = false; ctx.save.write(); ctx.ui.toast(H.keep, { kind: 'good' }); again() }, 'main')) : row(`${name(K.id)}${works(K.id, ctx.clock.day, ctx.clock.hour) ? ' is here' : Math.floor(ctx.clock.day) % 7 === H.off ? ' has the day off' : ' has gone home'}`, `${K.trial ? 'A first morning, as a favour.' : `${K.cups} cups so far, and a third of each.`} ${clock(H.from)} to ${clock(H.to)}. Fill the tins, and the sign may stay open while you are away.`, button('Let them go home', () => gone(H.end)))); return out
}
const clock = (n: number) => n === 12 ? 'noon' : n < 12 ? `${n} in the morning` : `${n - 12} in the ${n < 18 ? 'afternoon' : 'evening'}`
