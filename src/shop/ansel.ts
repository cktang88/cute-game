/** Ansel's order book: the slow story (docs/refs/story.md). One step at a time, never urgent, and each checks what has really happened. */
import { gone } from './collection.ts'
import * as THREE from 'three'
import type { CritterRig, Ctx, Interactable } from '../core/types.ts'
import { onPhrase } from '../explore/places/stone.ts'
import { eveningLights } from '../explore/places/village.ts'
import { ninthLantern } from '../explore/places/water.ts'
import { found } from '../explore/state.ts'
import * as use from '../house/use.ts'
import { stage } from '../house/raise.ts'
import { seamList } from '../gather/seams.ts'
import { POIS } from '../world/layout.ts'
import { inRoom, owned, room, type RoomId } from '../house/plan.ts'
import * as registry from '../ui/registry.ts'
import { bubble, hush } from './bubble.ts'
import { bodies, release, send, type Body } from './folk.ts'
import { decode, type Piece } from './jewelry/spec.ts'
import { Kit, iron, paper, T } from './kit.ts'
import { letter } from './opening.ts'
import { PEOPLE } from './people/index.ts'
import type { Say } from './people/types.ts'
import { eveningTest, eveningTick, setupEvening, morningAfter } from './evening.ts'
import { rolling, did, h, now, person, rich, S, searching, warm } from './state.ts'
import { easy, meantFor, orders, reward, specials, speak, talking, wearIt } from './talk.ts'
import { STALL } from './trade.ts'
import { valley } from '../core/valley.ts'
import { journal } from '../ui/journal.ts'
import { uiIcon } from '../ui/icons.ts'
import { style } from './jewelry/bench.ts'
import { worksWish } from './works.ts'
import { afterWish } from './after.ts'
import { slip } from './wants.ts'

/** In the order they are told. Steps are saved by name, so more can be put in between and an old save simply meets them. */
export const STEPS = ['paper', 'key', 'tin', 'osric', 'jade', 'ring', 'white', 'circlet', 'evening', 'kettle'] as const
export type Step = typeof STEPS[number]
/** Whole days before a step may open, counted from the one before. */
const REST: Partial<Record<Step, number>> = { /* told where to go, you can go at once */ key: 0, tin: 0, osric: 0, ring: 0, circlet: 0, kettle: 2 }
const T_ = () => S.tale, day = (c: Ctx) => Math.floor(c.clock.day), told = (k: string) => T_().told.includes(k), tell = (k: string) => { if (!told(k)) T_().told.push(k) }
export const step = (): Step | '' => !rolling() ? '' : STEPS.find(s => !T_().done.includes(s)) ?? ''
/** The current step, once its morning has come. */
export function ready(c: Ctx): Step | '' {
  const s = step(); if (!s) return ''; if (s === 'paper') return told('paper') || day(c) > Math.floor(T_().since) ? s : ''
  const d = day(c) - T_().day; return REST[s] === 0 || d > (REST[s] ?? 1) || d === (REST[s] ?? 1) && c.clock.hour >= 5 ? s : ''
}
function done(c: Ctx, s: Step) { if (T_().done.includes(s)) return; T_().done.push(s); T_().day = day(c); c.save.write() }
const lit = (c: Ctx) => T_().done.includes('osric') && (told('lit') || day(c) > T_().lamp && c.clock.hour >= 17 || day(c) > T_().lamp + 1)

// ---------------------------------------------------------------- what Intentions says
export function wish(c: Ctx): { text: string; quiet?: boolean } | null {
  const s = step(), r = ready(c), d1 = day(c) - T_().day > 1, q = (text: string) => ({ text, quiet: true }); if (!s) return null
  if (s === 'paper') return r ? { text: 'I might see what is under the other notices.' } : q('Somebody bought it. I might just stand here for a bit.')
  if (s === 'key') return r ? { text: 'The jackdaw has had the key. Nest by the path to the bridge, about head height.' } : q('Nest by the path to the bridge, about head height. It will still be there in the morning.')
  if (s === 'tin') return !r ? q('A very small key. I don\'t own anything with a lock that small.') : T_().tin ? { text: `Something is knocking behind the plaster in the ${room(T_().tin as RoomId).name.toLowerCase()}. I would like to know what.` } : { text: 'I would like one more room. Something is knocking behind the plaster.' }
  if (s === 'osric') return r ? { text: 'The first order, for Osric: something in silver with a moonstone, for the end of the pier. He is out there from about eight, once it is dark.' } : q('Most of the book is about clasps. I have got as far as the clasps.')
  if (s === 'jade') return r ? { text: 'The second order, for Nettle: a ring in jade. The green stone is inside the hill, and I would like to *hear* it.' } : q(lit(c) ? 'The ninth lantern ought to be lit by now.' : 'Osric says to look at the pier tomorrow, after dark. The ninth one along.')
  if (s === 'ring') return { text: 'The second order: I have the jade. A ring, for nobody. I might ask Nettle about that.' }
  if (s === 'white') return r ? { text: 'The third order, for Isolde: a circlet with something white in it. White lavender doesn\'t grow here. I have a garden.' } : q('That is two orders done. There is one left, and the whole village has signed it.')
  if (s === 'circlet') return c.inventory.all().some(i => forIsolde(i.id)) ? { text: 'The third order is made. Somebody ought to see the circlet before Isolde does.' } : c.inventory.count('lavender-white') ? { text: 'The third order: a circlet, with the white lavender woven round it. I can do that at the bench.' } : { text: 'I had some white lavender and now I haven\'t. There was more where that came from.' }
  if (s === 'evening') return r ? { text: c.clock.hour >= 18 || c.clock.hour < 1 ? 'The lanterns are lit. Go down to the green.' : 'Go down to the green when the lanterns are lit.' } : q(`${PEOPLE.find(v => v.id === T_().keeper)?.name ?? 'Isolde'} has the circlet. It is a secret, and I have been asked about it four times.`)
  if (!r) return q(d1 ? 'Everybody is still talking about it. I might just walk about and let them.' : 'My feet hurt. I might not do very much this morning.')
  return S.ansel ? { text: 'Put the kettle on.' } : { text: 'Dorrit has something for me. I could stand still for once.' }
}

// ---------------------------------------------------------------- the paper under the notices
/** What the board shows underneath, while nobody has looked. */
export const under = () => step() === 'paper'
export function lift(c: Ctx) {
  tell('paper'); letter(c, 'slip', 'Under the notices', ['Orders will be late. The book is put away safely, and the jackdaw has had the key.', 'Nest by the path to the bridge, about head height. I am not tall.', 'Back in the spring.'], 'A.F.', 'Put it in your pocket', () => { done(c, 'paper'); c.ui.toast('Ansel\'s slip is in your pocket.', { icon: 'journal' }) })
}
let caller: { b: Body; t: number; said: boolean } | null = null
/** An hour after the first sale Bettony comes to the stall, says one thing, and waits a minute in case you want the rest. */
function call(c: Ctx, dt: number) {
  if (caller) {
    const { b } = caller; if (b.busy === 'talk') { caller.t = Math.min(caller.t, 2); return } if (Math.hypot(c.player.position.x - b.pos.x, c.player.position.z - b.pos.z) > 5 || caller.t > 3) caller.t -= dt // not while you are on your way over
    if (b.there && !caller.said) { caller.said = true; tell('paper'); bubble(c, 'bettony', () => b.pos.clone().setY(b.pos.y + (b.rig?.height ?? 1) + 0.05), 'There\'s a bit of paper on that board with your house on it, pet.', 7) }
    if (caller.t < 0) { release(c, b); caller = null } return
  }
  if (searching() || step() !== 'paper' || told('paper') || now(c) - T_().since < 1 / 24 || c.ui.openPanel || c.space.id !== 'world' || c.clock.hour < 7 || c.clock.hour > 20.4) return
  const p = c.player.position, b = bodies.find(q => q.v.id === 'bettony'); if (!b || b.busy || Math.hypot(p.x - STALL.x, p.z - STALL.z) > 20) return
  if (Math.hypot(b.pos.x - STALL.x, b.pos.z - STALL.z) > 26) { b.pos.set(STALL.x + 9, 0, STALL.z + 8); b.inside = false } b.busy = 'shop'; send(b, { x: STALL.x + 2.4, z: STALL.z + 3.3, yaw: Math.PI }); caller = { b, t: 45, said: false }
}

// ---------------------------------------------------------------- the tin behind the plaster
let tin: { g: THREE.Object3D; it: Interactable } | null = null, wait = 0
function buildTin() {
  const k = new Kit(97), c = '#5f7f79'; k.plank(0.3, 0.13, 0.2, c, T(0, 0.065, 0), iron(), 0.8); k.plank(0.315, 0.035, 0.215, '#6d8f87', T(0, 0.147, 0), iron(), 0.9); k.plank(0.17, 0.004, 0.1, '#e9dcc0', T(0, 0.167, 0, 0, 0.04), paper(), 0)
  k.plank(0.05, 0.055, 0.014, '#c99a45', T(0, 0.11, 0.108), iron(), 0.4); k.plank(0.008, 0.02, 0.004, '#1f1a16', T(0, 0.105, 0.117), iron(), 0); for (const [x, z, r] of [[-0.24, 0.07, 0.4], [0.2, 0.17, 1.2], [-0.12, 0.2, 2.1], [0.27, -0.06, 0.2], [0.05, 0.24, 2.8]]) k.plank(0.05 + 0.02 * Math.sin(r * 5), 0.018, 0.035, '#e4dbc8', T(x, 0.009, z, 0, r), paper(), 1); return k.build()
}
/** Where it stands, once you have seen the room. */
export const tinAt = () => tin ? { x: tin.it.position.x, z: tin.it.position.z, space: 'house' } : null
/** The free bit of floor furthest from anything, near a wall if it can be. */
function corner(c: Ctx, id: RoomId) {
  const r = room(id), cs = [...c.spaces.house.colliders]; let best = -1e9, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2
  for (let X = r.x0 + 0.55; X < r.x1 - 0.5; X += 0.25) for (let Z = r.z0 + 0.55; Z < r.z1 - 0.5; Z += 0.25) {
    let d = 1.1; for (const o of cs) { if ((o.y0 ?? 0) > 1.2 || (o.y1 ?? 9) < 0.02) continue; if (o.kind === 'circle') d = Math.min(d, Math.hypot(X - o.x, Z - o.z) - o.r); else { const q = Math.cos(o.yaw ?? 0), s = Math.sin(o.yaw ?? 0), u = Math.abs((X - o.x) * q - (Z - o.z) * s) - o.hx, v = Math.abs((X - o.x) * s + (Z - o.z) * q) - o.hz; d = Math.min(d, Math.max(u, v)) } }
    const wall = Math.min(X - r.x0, r.x1 - X, Z - r.z0, r.z1 - Z), k = Math.min(d, 0.75) * 3 - wall * 0.22; if (d > 0.3 && k > best) { best = k; x = X; z = Z }
  } return { x, z }
}
function tinTick(c: Ctx, dt: number) {
  const open = ready(c) === 'tin'; if (open && !T_().tin) { const extra = [...owned].filter(id => room(id).cost > 0); if (extra.length) T_().tin = extra.includes('cellar') ? 'cellar' : extra[extra.length - 1] }
  const here = open && !!T_().tin && c.space.id === 'house'; if (!here) { if (tin) { tin.g.removeFromParent(); c.interactables.delete(tin.it); tin = null } wait = 0; return } if (tin) return; const R_ = room(T_().tin as RoomId); if (stage.on || !inRoom(R_, c.player.position.x, c.player.position.z)) { wait = 0; return } if ((wait += dt) < 1) return
  const p = corner(c, T_().tin as RoomId), y = c.spaces.house.groundAt(p.x, p.z, 0.5), g = buildTin(), r = room(T_().tin as RoomId); g.name = 'shop:tin'; g.position.set(p.x, y, p.z); g.rotation.y = Math.atan2((r.x0 + r.x1) / 2 - p.x, (r.z0 + r.z1) / 2 - p.z) + 0.3; c.spaces.house.scene.add(g)
  const it: Interactable = { space: 'house', position: new THREE.Vector3(p.x, y, p.z), radius: 1.5, priority: 2, prompt: () => 'Try the very small key', interact: () => { c.audio.play('place', { pitch: 1.7 }); openBook(c, () => { done(c, 'tin'); if (!c.inventory.count('keepsake_book')) c.inventory.add('keepsake_book', 1, it.position.clone()) }) } }; c.interactables.add(it); tin = { g, it }
}
/** Where moonstone really is: the named place with the most of it close by. The seams have moved before. */
export function where() {
  let best = 'Glimmer Grotto', n = 0; for (const p of POIS) { const k = seamList.filter(s => s.gem === 'moonstone' && Math.hypot(s.x - p.x, s.z - p.z) < 45).length; if (k > n) { n = k; best = p.name } } return best
}
/** One order: whose it is, what it asks for, and what you have of it. */
interface Entry { who: string; what: string; by: string; margin: string; needs: [string, () => boolean][]; done: boolean; wet?: boolean }
function entries(c: Ctx): Entry[] {
  const has = (k: Step) => T_().done.includes(k), inv = c.inventory, dry = has('osric') && (step() !== 'jade' || !!ready(c)), piece = (f: (p: Piece | null, id: string) => boolean) => inv.all().some(i => f(decode(i.id), i.id))
  return [
    { who: 'osric', what: 'Silver, with a moonstone, and something to hang it by. Will not say what it is for.', by: 'Paid, in candles.', margin: `A line runs from the word moonstone to the margin: *${where()}, outside, in the rocks. Bring something to eat.*`, done: has('osric'), needs: [['A moonstone', () => inv.count('moonstone') > 0 || piece(p => fits(p))], ['Silver', () => inv.count('silver') > 0 || piece(p => fits(p))], ['Made at the bench: a pendant, earrings, a hairpin or a lock', () => piece(p => fits(p))]] },
    { who: 'nettle', what: 'A ring, in jade. For nobody, she says. She said it three times.', by: 'Paid, in buttons.', margin: '*The green stone is in the hill, behind the big crystal. It will not come out for being hit. I sang it the notes, small voice last, and it more or less handed me one.*', done: has('ring'), wet: !dry, needs: [['Jade', () => inv.count('jade') > 0 || piece((_, id) => isRing(id))], ['Made at the bench: a ring, any metal', () => piece((_, id) => isRing(id))]] },
    { who: 'isolde', what: 'A circlet, with something white in it, for the Long Evening. *She is not to be told.*', by: 'Everybody has paid something.', margin: '*Lavender comes up white sometimes, if it is next to daisies. Not every time. I have tried asking.*', done: has('circlet'), wet: !dry, needs: [['White lavender', () => inv.count('lavender-white') > 0 || piece((_, id) => forIsolde(id))], ['Made at the bench: a circlet, with the lavender woven round it', () => piece((_, id) => forIsolde(id))]] },
  ]
}
/** The same book for the journal's page, which ui draws. The two wet pages stay shut until they are dry, so nothing in them is given away. */
function ledger(c: Ctx): registry.OrderBook | null {
  if (!T_().done.includes('tin') && !c.inventory.count('keepsake_book')) return null
  const inv = c.inventory, list = entries(c), P: { need: [string, string][]; ok: (id: string) => boolean; note: string }[] = [
    { need: [['moonstone', 'Moonstone'], ['silver', 'Silver']], ok: id => fits(decode(id)), note: 'This would do. He is on the pier from about eight.' },
    { need: [['jade', 'Jade']], ok: isRing, note: 'This is the size he drew. I might ask Nettle whose it is.' },
    { need: [['lavender-white', 'White lavender']], ok: forIsolde, note: T_().done.includes('circlet') ? 'It is made, and somebody is minding it.' : 'This is it. Somebody ought to see it before she does.' }]
  return { stuck: list.some(e => e.wet && !e.done), orders: list.flatMap((e, i) => {
    if (e.wet && !e.done) return []; const p = P[i], made = inv.all().find(q => p.ok(q.id))?.id, gave = e.done ? PEOPLE.flatMap(q => person(q.id).gifts).find(p.ok) : undefined, sung = i === 1 && inv.count('jade') > 0
    return [{ who: PEOPLE.find(q => q.id === e.who)!.name, what: e.what, paid: e.by, margin: sung ? undefined : e.margin, needs: p.need.map(([item, name]) => ({ item, name, have: inv.count(item) })), made: made && !e.done ? { item: made, note: p.note } : undefined, done: e.done, gave }] }),
    past: ['Bettony. Thimble, larger than the last one. *Done.*', 'Wick. The same clasp, but safer. *Done.* Again. *Done.* Again. *Done.*', 'Fennimore. Gold ring, to look inherited. *Done. Not paid. He knows.*', 'Sable. Nothing. She came in to say what time it was.'],
    sig: 'Inside the back cover: *The wheel. One bearing, aquamarine, round. Out on Thursday, for the squeak. Back in on Friday. Tell somebody.*' }
}
let styled = false
const CSS = `.shop-book { display: grid; gap: 14px; max-width: 620px } .shop-book .order { position: relative; display: grid; gap: 6px; padding: 14px 18px 14px 64px; background: var(--paper); border-radius: 10px }
.shop-book .order > img { position: absolute; left: 12px; top: 14px; width: 42px; height: 42px; object-fit: cover; border-radius: 50% } .shop-book .order .n { position: absolute; left: 22px; top: 12px; font: 400 30px/1 var(--font) } .shop-book .order p { margin: 0 } .shop-book ul { list-style: none; margin: 2px 0 0; padding: 0; display: grid; gap: 4px }
.shop-book li { display: flex; gap: 9px; align-items: center } .shop-book li i { flex: none; width: 17px; height: 17px; border: 2px solid currentColor; border-radius: 4px; opacity: .45; display: grid; place-items: center } .shop-book li.on i { opacity: 1 } .shop-book li i svg { width: 13px; height: 13px } .shop-book .order.done p, .shop-book .order.wet p { opacity: .7 } .shop-book .stamp { position: absolute; right: 16px; top: 13px; font-weight: 800; color: var(--raspberry, #b2255c); rotate: -4deg } .shop-book .margin { font-size: .93em; opacity: .85 }`
/** The book, open at the three that were never made. Can be read at any time once the tin is open. */
export function openBook(c: Ctx, then = () => {}) {
  if (!styled) { style(CSS); styled = true } const list = entries(c), left = list.filter(e => !e.done).length, root = h('div', 'shop-book'), wheel = valley.has('wheel')
  root.append(rich(`A hundred and four orders. A hundred and one are ticked, and beside about half of those the price has been crossed out and a smaller one put in. ${left ? 'The last three are not.' : 'So are the last three, now.'}`))
  list.forEach((e, i) => {
    const o = h('div', 'order' + (e.done ? ' done' : e.wet ? ' wet' : '')), n = h('span', 'n', String(i + 1)); o.append(n)
    if (e.wet && !e.done) o.append(h('div', 'h2', i === 1 ? 'The second order' : 'The third order'), rich(i === 1 ? 'The page has got wet, and is stuck to the next. You can make out *paid, in buttons.*' : 'Stuck to the one before. They will come apart when they have dried.'))
    else { o.append(h('div', 'h2', PEOPLE.find(p => p.id === e.who)!.name), rich(`${e.what} ${e.by}`)); if (e.done) o.append(h('span', 'stamp', 'Done')); else { const ul = h('ul'); for (const [t, f] of e.needs) { const on = f(), li = h('li', on ? 'on' : ''), box = h('i'); if (on) box.innerHTML = uiIcon('check'); li.append(box, h('span', '', t)); li.setAttribute('aria-label', `${t}: ${on ? 'yes' : 'not yet'}`); ul.append(li) } o.append(ul, rich(e.margin, 'margin')) } }
    root.append(o)
  })
  root.append(rich('Inside the back cover, not an order: *The wheel. One bearing, aquamarine, round. Out on Thursday, for the squeak. Back in on Friday. Tell somebody.*' + (wheel ? ' You have ticked it for him.' : '')))
  c.ui.open({ id: 'orders', title: 'Ansel\'s order book', element: root, width: 'narrow', side: 'center', onClose: then }); c.audio.play('ui-open')
}

// ---------------------------------------------------------------- something for the end of the pier
const HANG = ['pendant', 'earrings', 'lock', 'hairpin']
export const fits = (p: Piece | null) => !!p && p.metal === 'silver' && p.stones.includes('moonstone') && HANG.includes(p.form)
/** What he says is about the piece you made. */
function remark(p: Piece): Say[] {
  const l: Say[] = [p.form === 'earrings' ? 'There are two of them. I had only asked for one. No, forgive me, two is better. It will have company.' : p.form === 'lock' ? 'It is a lock. I do beg your pardon, it is only that the thing it is for has never been able to stay shut.' : p.form === 'hairpin' ? 'It trembles. It will do that out there as well, I am afraid. We all do.' : 'It hangs. Forgive me, that was the whole of the order, and I am still surprised.']
  l.push(p.detail === 'moons' ? 'You have put the entire month on it. I know every one of those nights by its first name.' : p.detail === 'plain' ? 'And nothing added. I am obliged to you. I should have had to apologise to a flourish.' : p.detail === 'cloud' ? 'With a cloud beside it. That is very just. There generally is one.' : p.detail === 'wave' ? 'With a wave on it, so that it will know where it is.' : p.detail === 'crystal' ? 'It has points. I shall mind my feathers.' : p.stones.length > 1 ? 'And it has other stones to talk to. Fenn would have charged me for those. He would have forgotten to, I mean.' : 'I had pictured it a good deal worse. I do not mean yours. I mean that I had given up picturing it.')
  return l
}
async function hand(c: Ctx, b: Body, id: string, had = false) {
  const p = decode(id)!; if (!had) person('osric').gifts.push(id), gone(id, 'osric', 0); T_().lamp = day(c); done(c, 'osric'); warm('osric', 10); void b.rig?.act('cheer')
  await speak(c, b, [had ? 'I have a confession. It is about the piece that you gave me. The silver one, with the moonstone.' : 'surprised|Oh.', ...remark(p), 'I must tell you that it is not for wearing. I hope that you will not be hurt.', 'Would you be so good as to look at the pier tomorrow, after dark? The ninth one along. I shall say no more about it. I shall only apologise.'])
}

// ---------------------------------------------------------------- the wet pages: a ring for nobody, and something for Isolde
export const forIsolde = (id: string) => { const p = decode(id); return p?.form === 'circlet' && !!p.sprig }
export const isRing = (id: string) => { const p = decode(id); return !!p && p.form === 'ring' && p.stones.includes('jade') }
async function forNobody(c: Ctx, b: Body, id: string, had = false) {
  if (had) { const g = person(b.v.id).gifts; g.splice(g.indexOf(id), 1) } // given before anybody knew what it was
  person('fennimore').gifts.push(id); gone(id, 'fennimore', 0); wearIt(bodies.find(q => q.v.id === 'fennimore')!, id); done(c, 'ring'); warm(b.v.id, 10)
  if (b.v.id === 'nettle') {
    did('ring-nettle'); const r = await speak(c, b, [...(had ? ['That ring you gave me. The green one. I know what that is.', 'I did *not* order it.'] : ['I never ordered that.']), '...', 'It was a Thursday. He\'d got all four cases out on the step, and the good hat on. I thought, if he\'s going, he can have one thing that isn\'t brass.', 'And then he didn\'t go. So what was I supposed to do with it?'], ['Give it to him anyway.', 'You could keep it.'])
    await speak(c, b, r ? ['It won\'t go over my knuckle. I must have gone and measured a glove.', had ? 'I\'ll leave it in with his string. He\'s always round here for string.' : 'Give it here. I\'ll leave it in with his string. He\'s always round here for string.'] : ['And say what?', '...', 'I\'ll put it in with his string. He\'ll be round by four, he\'s always out of string. I\'m not going to *say* anything.'])
  } else {
    did('ring-fennimore'); const r = await speak(c, b, [...(had ? ['I have been meaning to ask about that jade ring, my dear. You never did say who it was from.'] : ['Now that, my dear, is a very decent piece of jade. What are we asking?', 'surprised|For me? From whom?']), '...', 'No, don\'t tell me. It was paid for in buttons. She gave me buttons for a lamp once, and I had to pretend I collect them. I\'ve got a *jar*.'], ['It was ordered on a Thursday.', 'She says it was for nobody.'])
    await speak(c, b, r ? ['happy|Well, I\'ve been nobody. I did it for years. I was very good at it.', 'I shan\'t mention it to her. I\'ll just have to do a good deal of pointing.'] : ['I had the door open. I had my hat on, and she came out and asked me if I was planning to block that step all day.', 'happy|I thought she was being rude. I *stayed* because she was being rude.'])
  }
}
/** What each of them says about it, and where they put it until tomorrow. */
const MIND: Record<string, Say[]> = {
  tilly: ['It is a good size. She has a big head.', 'I mean that there is a lot in it.', 'I will keep it in the flour. Then I will shake it.'],
  osric: ['Oh, that will do very well. I beg your pardon, I had already pictured it on.', 'I have often thought that she carries herself as though somebody had just put one there. It will be a relief to see it.', 'I shall keep it in the lantern cupboard, if I may. There is only the one key, and I expect that I shall sit up with it.'],
  bettony: ['Oh, pet. Is that for the Evening? And where did you get white? I\'ve not seen it white since I was married.', 'We all put in for that, you know. I gave him two jars, and he said one was plenty, and I said well, you can owe me.', 'It can go under the tea towels until tomorrow. She\'ll not look there, she thinks I fold them wrong.'],
  nettle: ['What\'s it weigh?', 'It wants to sit back a bit. She\'s got ears. People forget, because of the voice.', 'I\'ll mind it. It can go in the tin with the bad beans. I\'ve had that tin six years and nobody\'s ever asked.'],
  fennimore: ['I am going to be honest with you, my dear, and I should like it remembered. That is better than anything I have on this table.', 'She\'ll say it\'s too much. And then I don\'t suppose she\'ll take it off until Tuesday.', 'Do leave it with me. I\'ve never once sold a thing I was minding.'],
  dorrit: ['Can\'t stop. Oh. Oh, is that *it*?', 'I did the collecting for that. Ten doors in twenty-six minutes, and every single one of them wanted to know what next door had given.', 'I\'ll keep it in the bag, under the bills. That\'s twice past her gate before tomorrow, and I\'ll have to look normal. What do I normally look like?'],
  marlow: ['Hm.', 'Bit of white in it. That\'ll show up, after dark.', 'Boathouse is dry. I\'ll put it up on the beam with the good line, and you haven\'t seen me.'],
  barnaby: ['Is that, um. Is it for Isolde?', 'There\'s a bit up at the Terraces, really early, when the steam\'s got the sun in it. I\'ve never known who to tell about that. It\'s a bit like that.', 'I could look after it. I\'ll get somebody to hold it while I\'m in.'],
  sable: ['It is not a crown. I say so now, because she will behave as though it were.', 'I contributed. I was told that it was anonymous, and I signed it.', 'The court will hold it until tomorrow. It will be on the high shelf with the wheelbarrow papers, and nobody has asked to see those twice.'],
  wick: ['Oh, that\'s, can I look at the catch? No, it\'s good. It\'s a good catch.', 'She turned round quickly once, by the bakery, no, sorry, by the clock, and I thought, what if she\'d had something on. I still think about that.', 'I\'ll put it up in the clock. It\'s warm, and there\'s only me goes up there.'],
}
async function minded(c: Ctx, b: Body, id: string) {
  T_().circlet = id; T_().keeper = b.v.id; done(c, 'circlet'); did('circlet'); warm(b.v.id, 6); await speak(c, b, MIND[b.v.id])
}
/** The Grotto has sung its phrase: one piece of the green stone, once. */
export function sung(c: Ctx, at?: THREE.Vector3) { if (ready(c) !== 'jade') return; c.inventory.add('jade', 1, at); done(c, 'jade') }

// ---------------------------------------------------------------- the letter, and the kettle
const LETTER = (own: boolean, eve = false) => ['You do not know me. I had your house before you, and I believe I left it in something of a hurry. My sister was ill. She is better now, and extremely rude.',
  'I have had eleven letters this season, all from Mosswick, and I must tell you I had to sit down. One of them forgives me. One of them asks my forgiveness. One is a ruling. The miller\'s simply says "Mm," with my name at the top.',
  ...(own ? ['Osric\'s says that you have finished his order. I had his candles for a year, and I never lit one without thinking of it. I enclose what the silver would have cost me, and something over, for the worry.'] : []),
  ...(eve ? ['Nettle says that hers was for nobody, and that he has not taken it off. As for the third, ten people have written to me about the Long Evening. They agree that Isolde wore it from start to finish, and sat in a chair, and shouted. Marlow says that he was near some dancing. I should have liked to be shouted at.'] : []),
  'I have read them all several times. I had no idea that anybody was carrying anything about. I would have written. I would have written to every one of them, if I had thought that I was a person somebody might be waiting to hear from.',
  'The note was about the kettle. It whistles flat. I dropped it in the spring, and I never got the dent out, and I thought that whoever came next should know that somebody was sorry about it.',
  'I should leave that between us, if I were you. Or I should not. You live there, and you will know which of them needs it to have been for them.', 'I hear that you have opened the stall. I am so glad. Do the thing where you turn the stone a little toward the door.']
const stories = () => PEOPLE.filter(v => (S.people[v.id]?.story ?? 0) >= v.story.length).length
/** Dorrit has it when the story gets there; or, if you have left the story alone for a week, when most of the village has told you its half. */
const post = (c: Ctx) => !S.ansel && (ready(c) === 'kettle' || stories() >= 8 && day(c) - Math.max(T_().day, Math.floor(T_().since)) >= 6)
function deliver(c: Ctx, b: Body) {
  const own = T_().done.includes('osric'), eve = T_().done.includes('evening'); return easy(async () => {
    await speak(c, b, own ? ['I\'ve got one for you. It\'s from *him*.', 'I\'ve known which town he was in for a year. Then Osric showed me what you\'d made, and I lasted four doors. I told all of them. They\'d all written by supper.', 'I ran it there. I stood on the step while he read them, and I ran this back.', 'I didn\'t read the envelope. I looked at it, and I *did not* read it.'] : ['I\'ve got one for you.', 'I\'ve had it since this morning, and I went round the green twice with it, because I know the handwriting.', 'I didn\'t read the envelope. I looked at it, and I *did not* read it.'])
    S.ansel = 1; S.due = { petals: 200 }; did('letter'); c.ui.close(); setTimeout(() => letter(c, 'ansel', 'Bramble House, Mosswick', LETTER(own, eve), 'Ansel Fenn', 'Fold it up again', () => { S.due = undefined; c.inventory.petals += 200 }), 500)
  })
}
let guest: { rig: CritterRig & { sit?(on: boolean): void }; b: Body; it: Interactable; said: number } | null = null, knock: Interactable | null = null
/** Two cushions: he is not tall, and the table is. */
const LIFT = 0.22; let cushions: THREE.Object3D | null = null
const wait_ = (ms: number) => new Promise(r => setTimeout(r, ms))
function whistle(c: Ctx) {
  if (ready(c) !== 'kettle' || !S.ansel || guest || knock) return false
  use.eveningFalls(); setTimeout(() => { if (c.space.id !== 'house' || knock || guest) return; for (const d of [0, 220, 440]) setTimeout(() => c.audio.play('step-wood', { pitch: 0.7, volume: 1 }), d); c.ui.toast('Somebody is at the door.', { icon: 'home' }); knock = { space: 'house', position: new THREE.Vector3(0, 0, 6), radius: 2.2, priority: 5, prompt: () => 'See who it is', interact: () => { void welcome(c) } }; c.interactables.add(knock) }, 3200); return true
}
/** The first neighbour whose order you finished heard it from the gate. */
async function welcome(c: Ctx) {
  if (knock) c.interactables.delete(knock); knock = null; const b = bodies.find(q => q.v.id === 'osric')!, un = c.input.lock('guest'), f = document.getElementById('fade'); f?.classList.add('on'); await wait_(650)
  const set = use.seatGuest(), seat: use.Seat = set?.seat ?? { x: 7.9, y: 0, z: 4.6, yaw: -2.4 }, rig = c.makeCritter({ ...b.v.look, necklace: person('osric').wearing ?? b.v.look.necklace }) as NonNullable<typeof guest>['rig']; rig.root.name = 'shop:guest'
  rig.root.position.set(seat.x, set ? seat.y - 0.13 + LIFT : 0, seat.z); rig.root.rotation.y = seat.yaw; if (seat.y > 0.1) rig.sit?.(true); c.spaces.house.scene.add(rig.root); if (set) { const k = new Kit(41); k.cushion(0.36, 0.34, 0.13, '#b23a55', T(0, 0.06, 0)); k.cushion(0.34, 0.33, 0.13, '#3c6f7d', T(0.01, 0.17, 0, 0, 0.2)); const pile = k.build(); pile.name = 'shop:cushions'; pile.position.set(seat.x, seat.y, seat.z); pile.rotation.y = seat.yaw; c.spaces.house.scene.add(pile); cushions = pile } b.busy = 'shop'; b.inside = true
  const fx = Math.sin(seat.yaw), fz = Math.cos(seat.yaw), at = new THREE.Vector3(seat.x + fx * 1.5, 0, seat.z + fz * 1.5), it: Interactable = { space: 'house', position: rig.root.position.clone(), radius: 2, priority: 1, prompt: () => 'Talk to Osric', interact: () => { void chat(c) } }; guest = { rig, b, it, said: 0 }; c.interactables.add(it)
  let free = at, bd = -1; for (let i = 0; i < 9; i++) { const a = seat.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.35, x = seat.x + Math.sin(a) * 1.45, z = seat.z + Math.cos(a) * 1.45, d = clear(c, x, z); if (d > bd + 0.05) { bd = d; free = new THREE.Vector3(x, 0, z) } if (d > 0.35) break }
  const u = set?.yours; if (u) { free.set(u.x, 0, u.z); c.player.sit(new THREE.Vector3(u.x, u.y, u.z), u.yaw) } else c.player.teleport(free.x, free.z, Math.atan2(seat.x - free.x, seat.z - free.z)); view(c, free); await wait_(350); f?.classList.remove('on'); un(); await chat(c)
}
const clear = (c: Ctx, x: number, z: number) => { let d = 9; for (const o of c.spaces.house.colliders) { if ((o.y0 ?? 0) > 1) continue; if (o.kind === 'circle') d = Math.min(d, Math.hypot(x - o.x, z - o.z) - o.r); else { const q = Math.cos(o.yaw ?? 0), s = Math.sin(o.yaw ?? 0); d = Math.min(d, Math.max(Math.abs((x - o.x) * q - (z - o.z) * s) - o.hx, Math.abs((x - o.x) * s + (z - o.z) * q) - o.hz)) } } return d }
function view(c: Ctx, you: THREE.Vector3) {
  if (!guest) return; const g = guest.rig.root.position, h = guest.rig.height * 0.7, dx = you.x - g.x, dz = you.z - g.z, L = Math.hypot(dx, dz) || 1, s = clear(c, you.x - dz / L, you.z + dx / L) > clear(c, you.x + dz / L, you.z - dx / L) ? 1 : -1
  c.cam.focus({ position: new THREE.Vector3(g.x + dx / L * 2 - dz / L * 0.8 * s, g.y + h + 0.42, g.z + dz / L * 2 + dx / L * 0.8 * s), target: new THREE.Vector3(g.x, g.y + h - 0.3, g.z), fov: 34 })
}
const LATER: Say[] = ['I am very comfortable. I beg your pardon, I had meant to keep that to myself.', 'Is that the one you do most of your sitting in? Forgive me. One likes to know where people sit.', 'I shall go when the cup is empty. I am drinking it rather slowly.']
async function chat(c: Ctx) {
  const g = guest; if (!g) { c.cam.focus(null); return } const un = c.input.lock('talk'), say = async (l: Say[], ask?: string[]) => { let r = 0; for (let i = 0; i < l.length; i++) { const m = /^(\w+)\|/.exec(l[i]), text = m ? l[i].slice(m[0].length) : l[i], mood = (m?.[1] ?? 'neutral') as 'neutral'; g.rig.mood(mood); g.rig.talk(true); const q = c.ui.dialogue([{ who: 'Osric', text, mood }], i === l.length - 1 ? ask : undefined); setTimeout(() => g.rig.talk(false), text.length * 32); r = await q } return r }
  view(c, c.player.position)
  try {
    if (T_().done.includes('kettle')) { await say([LATER[g.said++ % LATER.length]]); return }
    const out = c.clock.hour >= 17 || c.clock.hour < 5, r = await say([`Good ${out ? 'evening' : c.clock.hour < 12 ? 'morning' : 'afternoon'}. Do forgive me. I heard it from the gate.`, 'It is flat, is it not? I had always supposed that that was the wind.', 'He used to make tea at two in the morning. One would hear that note come down across the lake, and think, well, there is Fenn, he is up as well.', 'I had not heard it for a year. I am afraid I ran.'], ['Tell him what the note was about.', 'Pour the tea.'])
    if (!r) { did('told-osric'); await say(['The kettle.', 'surprised|He was sorry about the *kettle*.', '...', 'I have been forgiving him for the wrong thing. I had got rather good at it.', 'happy|I believe I shall carry on, if you do not object. It seems a pity to waste it.', 'Might I have the cup with the chip in it? One feels less of a visitor.']) }
    else await say(['Thank you. You have the look of somebody who knows something.', 'No, please do not. I have always thought that it was about the light. I should like it to go on being about the light.', 'happy|I do beg your pardon. Is there any jam?'])
    done(c, 'kettle'); warm('osric', 6)
  } finally { g.rig.talk(false); g.rig.mood('happy'); c.cam.focus(null); un(); if (T_().done.includes('kettle') && !told('end')) { tell('end'); c.audio.scene('ending'); c.ui.banner('The kettle', 'It whistles flat. You have decided to leave it.') } }
}
function guestTick(c: Ctx, dt: number) {
  if (knock && c.space.id !== 'house') { c.interactables.delete(knock); knock = null } const g = guest; if (!g) return
  if (c.space.id !== 'house') { g.rig.root.removeFromParent(); cushions?.removeFromParent(); cushions = null; c.interactables.delete(g.it); g.b.busy = null; release(c, g.b); guest = null; use.guestLeft(); return } g.rig.lookAt(look.copy(c.player.position).setY(c.player.position.y + 0.8)); g.rig.update(dt, { speed: 0, grounded: true })
}
const look = new THREE.Vector3()

// ----------------------------------------------------------------
let slow = 0, lamp: boolean | null = null
export function anselTick(c: Ctx, dt: number) {
  guestTick(c, dt); eveningTick(c, dt, ready(c) === 'evening' && !searching()); if ((slow += dt) < 0.5) return; const d = slow; slow = 0; if (!rolling()) return
  if (slip) slip.visible = under(); if (T_().since < 0) T_().since = now(c); call(c, d); tinTick(c, d)
  if (step() === 'key' && (found.has('nest') || c.inventory.count('ks-key'))) done(c, 'key')
  if (ready(c) === 'jade') { if (!told('dry') && !c.ui.openPanel && !talking()) { tell('dry'); c.ui.toast('The wet pages of the order book have come apart.') } if (found.has('grotto') && c.inventory.count('jade') /* it was sung for once already; struck out of the rock does not count */ || c.inventory.all().some(i => isRing(i.id))) done(c, 'jade') }
  if (step() === 'white' && (ready(c) || c.inventory.count('lavender-white'))) { did('third'); if (c.inventory.count('lavender-white')) { done(c, 'white'); reward(c, null, { form: 'circlet' }) } }
  if (ready(c) === 'circlet') { const g = S.people.isolde?.gifts.find(forIsolde); if (g) { T_().circlet = g; T_().keeper = ''; done(c, 'circlet') } }
  const on = lit(c); if (on) tell('lit'); if (on !== lamp) { lamp = on; ninthLantern(on) }
}
export function setupAnsel(c: Ctx) {
  registry.registerWish(() => { const w = wish(c), v = w && !w.quiet ? null : worksWish(); return v ?? w ?? afterWish() })
  setupEvening(c, () => { if (T_().eve === undefined) T_().eve = day(c); did('evening'); done(c, 'evening') }, eveningLights)
  onPhrase(p => sung(c, new THREE.Vector3(p.x, p.y, p.z)))
  use.onKettle(() => whistle(c))
  c.events.on('house:expand', d => { if (step() === 'tin' && room(d.room as RoomId).cost > 0) T_().tin = d.room })
  registry.registerOrders(() => ledger(c))
  registry.registerItemAction({ id: 'read-orders', label: 'Read', icon: 'journal', main: true, when: d => d.id === 'keepsake_book', run: () => { c.ui.close(); setTimeout(() => ledger(c) ? journal.open('orders') : openBook(c), 60) } })
  specials.push((ctx, b) => b.v.id === 'dorrit' && post(ctx) ? deliver(ctx, b) : null)
  specials.push((ctx, b) => b.v.id === 'bettony' && step() === 'paper' && (told('paper') || now(ctx) - T_().since > 1 / 24) && !told('bettony') && person('bettony').met ? easy(async () => {
    tell('bettony'); tell('paper'); hush('bettony'); await speak(ctx, b, ['There\'s a bit of paper on that board with your house on it, pet. Under the others.', 'It\'s been there since the spring. Did anybody take it down? They did not. Did anybody read it? I couldn\'t say, pet.', 'It\'s his writing.'])
  }) : null)
  specials.push((ctx, b) => { const id = b.v.id === 'osric' && ready(ctx) === 'osric' ? [...person('osric').gifts].reverse().find(g => fits(decode(g))) : undefined; return id ? () => hand(ctx, b, id, true) : null })
  specials.push((ctx, b) => { const id = (b.v.id === 'nettle' || b.v.id === 'fennimore') && ready(ctx) === 'ring' ? [...person(b.v.id).gifts].reverse().find(isRing) : undefined; return id ? () => forNobody(ctx, b, id, true) : null })
  orders.push((ctx, b) => (b.v.id === 'nettle' || b.v.id === 'fennimore') && ready(ctx) === 'ring' ? { label: b.v.id === 'nettle' ? 'This was on order, I think.' : 'Somebody ordered this for you.', fits: isRing, take: id => forNobody(ctx, b, id) } : null)
  meantFor.push((who, id) => who === 'osric' && !S.tale.done.includes('osric') && fits(decode(id)) || (who === 'nettle' || who === 'fennimore') && !S.tale.done.includes('ring') && isRing(id))
  specials.push(morningAfter)
  orders.push((ctx, b) => b.v.id !== 'isolde' && ready(ctx) === 'circlet' ? { label: 'What do you think? It\'s for Isolde.', fits: forIsolde, take: id => minded(ctx, b, id) } : null)
  orders.push((ctx, b) => b.v.id === 'osric' && ready(ctx) === 'osric' ? { label: 'This was on order, I think.', fits: id => fits(decode(id)), take: id => hand(ctx, b, id) } : null)
}
export const anselTest = { openBook, ledger, where, sung, evening: eveningTest, step, ready, wish, done, lift, whistle, welcome, lit, under, post, corner, state: () => ({ guest: !!guest, knock: !!knock, tin: tin && tin.g.position.toArray() }) }
