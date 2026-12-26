/** The Long Evening, really held: everybody on the green, one badger standing still for too long, and then a waltz. It ends when you leave. */
import * as THREE from 'three'
import type { Ctx, Interactable } from '../core/types.ts'
import { ACTS } from '../critters/acts.ts'
import { quiet } from '../core/interact.ts'
import { DANCE } from '../explore/places/village.ts'
import { heightAt } from '../world/layout.ts'
import { bubble, hush } from './bubble.ts'
import { bodies, body, guests, release, send, type Body } from './folk.ts'
import { Kit, leather, T, V, wood } from './kit.ts'
import { PLACES } from './places.ts'
import type { Say } from './people/types.ts'
import { barred, survey } from './sight.ts'
import { did, person, S } from './state.ts'
import { easy, converse, specials, speak, talking, wearIt } from './talk.ts'

const C = { x: DANCE.x, z: DANCE.z }, SEAT = 0.46
/** An arm lifted and left there; and the holds of a slow waltz, each about one bar. */
const right = (x: number, y: number, z: number) => ({ Rx: -x, Ry: y, Rz: z, w: 1 }), left = (x: number, y: number, z: number) => ({ Lx: x, Ly: y, Lz: z, w: 1 })
ACTS.arm = { dur: 5.2, hit: 1.6, keys: [{ t: 0 }, { t: 0.7, crouch: 0.02, ...left(0.24, 0.34, 0.05), ...right(0.24, 0.36, 0.08) }, { t: 2.1, ...left(0.24, 0.34, 0.04), ...right(0.3, 0.88, 0.1), headP: -0.24, roll: -0.03, lift: 0.015 }, { t: 4.1, ...left(0.24, 0.34, 0.04), ...right(0.32, 0.9, 0.08), headP: -0.26, roll: -0.03, lid: 0.3 }, { t: 5.2 }] }
ACTS.waltz = { dur: 2.05, hit: 1, keys: [{ t: 0, ...left(0.17, 0.5, 0.26), ...right(0.17, 0.5, 0.26) }, { t: 0.5, lift: 0.045, roll: 0.07, ...left(0.2, 0.56, 0.25), ...right(0.16, 0.46, 0.27), headR: 0.08, smile: 0.4 }, { t: 1.02, crouch: 0.03, ...left(0.17, 0.5, 0.26), ...right(0.17, 0.5, 0.26), smile: 0.4 }, { t: 1.55, lift: 0.045, roll: -0.07, ...left(0.16, 0.46, 0.27), ...right(0.2, 0.56, 0.25), headR: -0.08, smile: 0.4 }, { t: 2.05, ...left(0.17, 0.5, 0.26), ...right(0.17, 0.5, 0.26) }] }

/** Where each of them stands before the music, by angle and distance from the middle. */
const RING: Record<string, [number, number]> = { tilly: [2.75, 4.2], bettony: [0.35, 4.3], marlow: [0.85, 4.45], nettle: [1.35, 4.25], fennimore: [1.85, 4.4], dorrit: [-0.2, 4.2], barnaby: [-0.72, 4.4], osric: [-1.68, 4.5], sable: [-2.1, 4.45], wick: [-2.52, 4.55], isolde: [3.3, 4.5] }
/** Where the gramophone goes, outside the ring. */
export const STAND = { x: C.x + Math.sin(2.32) * 5.7, z: C.z + Math.cos(2.32) * 5.7, yaw: 2.32 + Math.PI }
/** The gap in the ring is yours. */
const YOU = -1.2
/** Who dances with whom, how far out, how fast, and which way round. Bettony goes the wrong way. */
const PAIRS: { a: string; b: string; r: number; at: number; w: number }[] = [{ a: 'fennimore', b: 'nettle', r: 1.85, at: 0, w: 0.2 }, { a: 'dorrit', b: 'barnaby', r: 1.85, at: Math.PI, w: 0.235 }, { a: 'bettony', b: 'marlow', r: 3.2, at: 1.4, w: -0.1 }]
const SHOUT = ['Arms. *Arms.* Marlow, those are oars.', 'Dorrit, you are a bar ahead.', 'Bettony. Left. The other one.', 'Do not count out loud, Wick.', 'Fennimore, that is Nettle\'s foot.', 'Leave Tilly alone. She is right.', 'Barnaby. Come back. That is a hedge.', 'Slower. It is a waltz, it is not a delivery.']
const SAYS: Record<string, (told: boolean) => Say[]> = {
  isolde: told => ['Somebody has put this on my head. I have been told not to ask what it cost.', told ? 'The top field was a rehearsal. I have decided that it was.' : 'Seven years. And they go and hold it on a night when I have not brought a coat.', 'It is heavy at the front. Good, it keeps the chin up. Now go and dance, you are in my way.'],
  tilly: () => ['I stood there.', 'I was waiting for my feet. They were late.'],
  osric: () => ['I have put out eleven extra. Do forgive me, I tried to think of a reason not to, and it got dark while I was thinking.', 'I have been asked to dance twice. I apologised so thoroughly the second time that Bettony sat down for a minute.'],
  bettony: () => ['I went the wrong way, pet, did you see? The whole way round. And Marlow was coming the wrong way as well, so we thought we were right.', 'There\'s plum cake by the bench, under the cloth. Have the end, it\'s got more in it.'],
  nettle: () => ['Twelve. I\'ve counted us.', 'I went round again to be sure. I\'m not used to it coming out the same.'],
  fennimore: () => ['I had meant to leave this morning, my dear. I had my hat on, and then Dorrit wanted it for the band.', 'happy|I have two left feet. Nettle has asked what I want for the spare.'],
  dorrit: () => ['I get to the end and everybody\'s still going, so I go back and do some of it again with whoever\'s there.', 'What do you do with your arms when you\'ve finished? Nobody\'s ever said.'],
  marlow: () => ['I\'m not dancing. I\'m stood near it, and it keeps coming past.', 'They all came over the bridge tonight. All at once, near enough. Never moved.'],
  barnaby: () => ['Hello. I came out. I\'ve got a towel, but it\'s only for, um. It\'s for company.', 'I danced with Dorrit. And then I was dancing with where Dorrit had been, and that was nice as well.'],
  sable: () => ['I am here in an official capacity. I have not yet decided which.', 'She stood in the middle of that green for the better part of a minute. I have known the whole village decide things in less.'],
  wick: () => ['I count the doors at night, and there\'s nobody behind any of them. They\'re all here. I went and checked, and then I thought, no, that\'s, they\'re *here*.', 'So I don\'t have to do it. I\'ve got the whole, sorry. I don\'t know what you do with an evening.'],
}
/** At the end of three turns. */
const AFTER: Record<string, string> = {
  tilly: 'That was four bars more than I had.', nettle: 'You lead. I like to see where I\'m going.', fennimore: 'I trod on you three times, my dear, and you were very good about two of them.', dorrit: 'Is that the end? I\'d started another one.', barnaby: 'Oh. Have we, um. Have we stopped?',
  bettony: 'You went the right way round, pet. I could feel you pulling.', marlow: 'Don\'t tell Bettony I can do that.', osric: 'I am so sorry about your left foot. And the other one.', sable: 'That was within the rules. I checked as we went.', wick: 'I didn\'t look at the clock once. Is it, no. Don\'t tell me.',
}
/** What each of them has to say about it the next day, or the day after that. */
const NEXT: Record<string, Say[]> = {
  isolde: ['My voice has gone. Good. I have not lost it over anything worth having since I was forty.', 'Tilly came by with bread. She stood on the step, and I said, shoulders, and she dropped them. We did not discuss it.'],
  tilly: ['My feet hurt. I was pleased when I noticed.', 'I have been counting the sails in threes.'],
  osric: ['I have taken the eleven extra lanterns down, and then I put one back. I hope that nobody will ask me which.', 'I am told that I danced. I should like to apologise to whoever it was.'],
  bettony: ['I\'ve got everybody\'s plates, pet, and nobody\'s got mine. That\'s how you know it was a good one.', 'I was still humming it at the stove this morning, and I let the porridge catch, and I didn\'t mind a bit.'],
  nettle: ['Eleven cups back out of twelve. Marlow\'s got the other one. He knows he has.', 'I\'m not saying it was a waste of lamp oil. I\'m saying I know what it cost.'],
  fennimore: ['I have been up since six, my dear, and I am in a good mood, and I cannot account for it.', 'Nettle came past the table this morning and said that my left foot was improving. Then she charged me for the string.'],
  dorrit: ['Nobody was up. I did the whole round and not one door opened, and I could hear Barnaby snoring from the bridge.', 'I practised the ending on the way. You just stop. I don\'t know why nobody told me.'],
  marlow: ['Knees are bad today. That\'s the damp.', 'Somebody left a cup in my boat. I\'ll hang on to it. They might want to come back for it.'],
  barnaby: ['I walked home on my own. In the dark, um, all the way round by the well. I only thought about it afterwards.', 'Dorrit says we\'re doing it again. She didn\'t say when. I said yes in case it was then.'],
  sable: ['There was noise on the green until past eleven. I made a note of the hour, and of who was making it.', 'I appear on the list myself. I have decided not to pursue it.'],
  wick: ['The clock was seven minutes slow all night and nobody, not one person said. I kept waiting for it.', 'I slept until I woke up. I didn\'t know you could just, that there wasn\'t a trick to it.'],
}
/** The first time you speak to any of them in the three days after. */
export function morningAfter(x: Ctx, b: Body) {
  const e = S.tale.eve, d = e === undefined ? 0 : Math.floor(x.clock.day) - e, p = person(b.v.id); if (stage || d < 1 || d > 3 || p.flags.includes('after')) return null
  return easy(async () => { p.flags.push('after'); await speak(x, b, NEXT[b.v.id]) })
}
let c: Ctx, stage: '' | 'gather' | 'still' | 'dance' = '', t = 0, shout = 0, n = 0, chair: THREE.Object3D | null = null, its: Interactable[] = [], yours = 0, mate = 'tilly'; const heard = new Set<string>()
let lights: (on: boolean) => void = () => {}, over: () => void = () => {}
/** Open from about 18:25 on the night itself, until you leave the green or 23:30. */
export const eveningOn = () => stage !== ''
const head = (b: Body) => () => b.pos.clone().setY(b.pos.y + (b.rig?.height ?? 1) + 0.05 + (b.v.id === 'isolde' ? SEAT * 0.6 : 0))
const spotOf = (id: string) => { const [a, r] = RING[id], x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r; return { x, z, yaw: a + Math.PI, ...(id === 'isolde' ? { seat: SEAT } : {}) } }
/** The chair from the boathouse. Ladder back, four rungs, rush seat, one leg a bit short, so that it seems to be leaning in to hear you. */
function theChair() {
  const k = new Kit(73), w = '#8a5a34', s = SEAT; for (const [x, z, h] of [[-0.24, -0.2, 1.12], [0.24, -0.2, 1.12], [-0.25, 0.2, s], [0.25, 0.2, s - 0.02]]) k.rod([V(x, 0, z), V(x, h * 0.5, z), V(x * (h > 1 ? 1.03 : 1), h, z - (h > 1 ? 0.09 : 0))], 0.021, w, wood(), 8)
  for (let i = 0; i < 4; i++) { const y = s + 0.14 + i * 0.15; k.rod([V(-0.24, y, -0.215 - i * 0.02), V(0, y + 0.03, -0.24 - i * 0.02), V(0.24, y, -0.215 - i * 0.02)], 0.016, w, wood(), 7) } for (const z of [-0.2, 0.2]) k.rod([V(-0.24, 0.16, z), V(0.24, 0.16, z)], 0.012, w, wood(), 6)
  k.cushion(0.52, 0.44, 0.07, '#c9a85e', T(0, s - 0.03, 0), leather()); k.cushion(0.4, 0.36, 0.09, '#8d3f63', T(0, s + 0.03, 0)); return k.build()
}
export function setupEvening(ctx: Ctx, onOver: () => void, onLights: (on: boolean) => void) {
  c = ctx; over = onOver; lights = onLights; for (const id in RING) PLACES['eve-' + id] = spotOf(id)
  specials.push((x, b) => { if ((stage !== 'dance' && stage !== 'gather') || heard.has(b.v.id) || b.inside || Math.hypot(b.pos.x - C.x, b.pos.z - C.z) > 7) return null; if (stage === 'gather' && b.v.id !== 'isolde') return null; return easy(async () => { const l = SAYS[b.v.id](S.people.isolde?.story >= 5 && !S.did.includes('evening')); await speak(x, b, l); heard.add(b.v.id) }) })
}
let again = false
/** Any other evening, with a record: no speeches, straight to the dancing. */
export function music(ctx: Ctx) { if (stage) return false; c = ctx; again = true; open(); for (const b of bodies) heard.add(b.v.id); return true }
function open() {
  stage = 'gather'; t = 0; n = 0; wait = 0; quiet.hides = i => i.space === 'world' && Math.hypot(i.position.x - C.x, i.position.z - C.z) < 14 && /^(Pick|Pluck|Gather|Shake|Dig|Water|Take|Cut|Harvest)\b/.test(i.prompt() ?? ''); shout = 6; heard.clear(); turned.clear(); guests.on = true; lights(true); const p = spotOf('isolde'), y = heightAt(p.x, p.z)
  stay = { space: 'world', position: new THREE.Vector3(C.x, heightAt(C.x, C.z) + 0.6, C.z), radius: 11, /** over "Talk to": the green is full of neighbours, and beside any of them nobody would ever see it */ get priority() { return waiting() ? -0.6 : 2.3 }, prompt: () => stage === 'gather' && ripe && !again && !talking() ? 'Stay for the dance' : null, interact: still }; ripe = false; c.interactables.add(stay)
  chair = theChair(); chair.name = 'shop:chair'; chair.position.set(p.x, y, p.z); chair.rotation.set(0, p.yaw, 0.035); chair.traverse(o => { o.userData.noReflect = true }); c.spaces.world.scene.add(chair)
  const id = S.tale.circlet; if (id) { wearIt(body('isolde'), id); const g = person('isolde').gifts; if (!g.includes(id)) g.push(id) }
}
/** Puts the late ones just out of the light, so nobody has to be waited for. */
function hurry() {
  const P = c.player.position; for (const b of bodies) {
    const s = PLACES['eve-' + b.v.id], d = Math.hypot(b.pos.x - s.x, b.pos.z - s.z); if (d < 20 || Math.hypot(b.pos.x - P.x, b.pos.z - P.z) < 14) continue
    let best = -1, bx = 0, bz = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = C.x + Math.sin(a) * 17, z = C.z + Math.cos(a) * 17, q = Math.hypot(x - P.x, z - P.z); if (q > best && !bodies.some(o => o !== b && Math.hypot(o.pos.x - x, o.pos.z - z) < 1.5)) { best = q; bx = x; bz = z } }
    b.pos.set(bx, c.spaces.world.groundAt(bx, bz), bz); b.inside = false; send(b, s)
  }
}
/** Isolde, in her chair, still has something to say to you, and you stand before her. */
const waiting = () => { const b = body('isolde'), p = c.player.position; return !heard.has('isolde') && !b.inside && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < 2.4 }
let wait = 0, ripe = false, stay: Interactable | null = null
/** Everybody in place, whatever kept them, and you in the gap. Only ever done on a cut. */
function settle(you = true) {
  for (const b of bodies) if (b.v.id !== 'tilly' && b.busy !== 'talk') { const s = PLACES['eve-' + b.v.id]; if (b.inside || Math.hypot(b.pos.x - s.x, b.pos.z - s.z) > 0.5) { b.inside = false; b.pos.set(s.x, c.spaces.world.groundAt(s.x, s.z), s.z) } send(b, s) }
  if (you) c.player.teleport(C.x + Math.sin(YOU) * 4.35, C.z + Math.cos(YOU) * 4.35, YOU + Math.PI)
}
const near = (r: number) => c.space.id === 'world' && Math.hypot(c.player.position.x - C.x, c.player.position.z - C.z) < r
const here = () => bodies.filter(b => { const s = PLACES['eve-' + b.v.id]; return !b.inside && Math.hypot(b.pos.x - s.x, b.pos.z - s.z) < 0.9 }).length
function move(b: Body, x: number, z: number, yaw: number, dt: number) {
  const k = Math.min(1, dt * 2.6), ox = b.pos.x, oz = b.pos.z; b.pos.x += (x - ox) * k; b.pos.z += (z - oz) * k; b.pos.y = c.spaces.world.groundAt(b.pos.x, b.pos.z, b.pos.y + 0.5); let e = yaw - b.yaw; e -= Math.round(e / 6.2832) * 6.2832; b.yaw += e * Math.min(1, dt * 5); b.speed = Math.min(0.9, Math.hypot(b.pos.x - ox, b.pos.z - oz) / Math.max(dt, 1e-3))
}
const hold = (b: Body) => { b.busy = 'shop'; b.path = []; b.there = true; b.inside = false; b.look = null }
let beat = 0
function dance(dt: number) {
  const bar = (beat += dt) > 2.02; if (bar) beat = 0
  for (const p of PAIRS) {
    const lent = yours > 0 && (mate === p.a || mate === p.b), a = body(lent && mate === p.a ? 'tilly' : p.a), b = body(lent && mate === p.b ? 'tilly' : p.b); // Tilly takes the place of whoever you have asked
    if (a.busy === 'talk' || b.busy === 'talk') continue; hold(a); hold(b); const u = p.at + t * p.w * 1.6, s = t * (p.w > 0 ? 0.8 : -0.7) + p.at, R = yours > 0 ? Math.max(p.r, 3.8) : p.r, x = C.x + Math.sin(u) * R, z = C.z + Math.cos(u) * R, d = 0.44 /* while you dance the others keep outside the camera */
    move(a, x + Math.sin(s) * d, z + Math.cos(s) * d, s + Math.PI, dt); move(b, x - Math.sin(s) * d, z - Math.cos(s) * d, s, dt); if (bar) { void a.rig?.act('waltz'); void b.rig?.act('waltz') }
  }
  if (yours > 0) { const m = body(mate), P = c.player.position, s = turn(); hold(m); move(m, P.x + Math.sin(s) * 0.92, P.z + Math.cos(s) * 0.92, s + Math.PI, dt); if (bar) void m.rig?.act('waltz') }
  const T0 = body('tilly'); if (T0.busy !== 'talk' && !(yours > 0 && (mate === 'tilly' || PAIRS.some(p => p.a === mate || p.b === mate)))) { hold(T0); { const s = yours > 0 ? RING[mate] : null; if (s) { move(T0, C.x + Math.sin(s[0]) * (s[1] - 0.6), C.z + Math.cos(s[0]) * (s[1] - 0.6), t * 0.35, dt); if (bar) void T0.rig?.act('waltz') } else  { move(T0, C.x, C.z, t * 0.35, dt); if (bar) void T0.rig?.act('waltz') } } }
  for (const id of ['osric', 'sable', 'wick']) { const b = body(id); if (bar && !b.busy && b.there && !(yours > 0 && mate === id) && Math.random() < 0.45) void b.rig?.act(id === 'wick' ? 'waltz' : 'talkC') }
  if ((shout -= dt) < 0 && !talking()) { shout = 11 + (n % 3) * 4; if (n < SHOUT.length) { const b = body('isolde'); bubble(c, 'isolde', head(b), SHOUT[n++], 4) } }
}
/** The nearest clear place to watch from, starting on the side you are on. */
function seat(x: number, y: number, z: number, r: number, up: number, from: number) {
  survey(c, aim.set(x, y, z), r + 1, [c.player.object, ...bodies.flatMap(b => b.rig ? [b.rig.root] : [])]); let best = 1e9
  for (let i = 0; i < 24; i++) for (const k of [1, 0.8]) { const a = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.27, ex = x + Math.sin(a) * r * k, ez = z + Math.cos(a) * r * k, ey = y + up; let bad = Math.ceil(i / 2) * 0.12 + (1 - k) * 2; for (const [dx, dy] of [[0, 0], [0.7, 0], [-0.7, 0], [0, -0.45]]) if (barred(ex, ey, ez, x + dx * Math.cos(a), y + dy, z - dx * Math.sin(a), 0.95)) bad += 2; if (bad < best) { best = bad; eye.set(ex, ey, ez) } }
}
let un: (() => void) | null = null
/** Where your partner is round you. The turn lingers when the camera has the two of you side on. */
const turn = () => { const q = t * 0.75; return q + 0.42 * Math.sin(2 * (q - view)) }
let view = 0
/** Three turns with whoever you ask. */
function join(id = 'tilly') {
  if (yours > 0 || talking()) return; mate = id; yours = 16.4; hush(id); did('danced-' + id); turned.add(id); un = c.input.lock('dance'); c.player.teleport(C.x, C.z, c.player.yaw); seat(C.x, c.player.position.y + 0.75, C.z, 3, 0.4, 0.6); view = Math.atan2(eye.x - C.x, eye.z - C.z)
}
function joined(dt: number) {
  if (yours <= 0) return; yours -= dt; const P = c.player.position, b = body(mate); c.player.yaw = Math.atan2(b.pos.x - P.x, b.pos.z - P.z); if (beat === 0 && yours > 1.5) void (c.player.act as (k: string) => Promise<void>)('waltz')
  { const s = turn(); aim.set(P.x + Math.sin(s) * 0.46, P.y + 0.6, P.z + Math.cos(s) * 0.46) } c.cam.focus({ position: eye, target: aim, fov: 40 })
  if (yours <= 0) { un?.(); un = null; c.cam.focus(null); did('danced'); c.player.teleport(P.x, P.z, c.player.yaw); bubble(c, mate, head(b), AFTER[mate], 5); if (!LOOSE.includes(mate)) b.busy = 'shop'; else if (heard.has(mate)) release(c, b); else b.busy = null /* what else they have to say is on E */ }
}
/** You have danced with them tonight, and they have more to say than they could while counting. */
const tells = (b: Body) => turned.has(b.v.id) && !heard.has(b.v.id), turned = new Set<string>()
/** Not in a pair: these three can be spoken to as well as danced with. */
const LOOSE = ['osric', 'sable', 'wick']
let cue = -1, shot: Body | null = null
/** A picture of one of them, from the player's side of the ring. */
function on(b: Body, up: number) { shot = b; const P = c.player.position; seat(b.pos.x, b.pos.y + up, b.pos.z, b.v.id === 'tilly' ? 4.2 : b.v.id === 'wick' ? 2 : 2.7, b.v.id === 'wick' ? 0.05 : 0.45, b.v.id === 'tilly' ? Math.atan2(P.x - C.x, P.z - C.z) : Math.atan2(C.x - b.pos.x, C.z - b.pos.z)) }
const wide = new THREE.Vector3(), eye = new THREE.Vector3(), aim = new THREE.Vector3()
function close(finished: boolean) {
  if (stay) c.interactables.delete(stay); stay = null; ripe = false; if (un) c.cam.focus(null); quiet.hides = null; stage = ''; again = false; yours = 0; un?.(); un = null; guests.on = false; c.audio.evening(false); lights(false); chair?.removeFromParent(); chair = null; for (const i of its) c.interactables.delete(i); its = []
  for (const b of bodies) release(c, b); if (finished) over()
}
/** You have said that you will stay: everybody falls quiet, and she walks out. */
function still() {
  if (stage !== 'gather') return; stage = 'still'; cue = -1; settle(); un = c.input.lock('evening'); seat(C.x, heightAt(C.x, C.z) + 0.6, C.z, 9.5, 2.5, YOU); wide.copy(eye); t = 0; n = 0; const b = body('tilly'); if (Math.hypot(b.pos.x - C.x, b.pos.z - C.z) > 7) { const s = PLACES['eve-tilly']; b.inside = false; b.pos.set(s.x, c.spaces.world.groundAt(s.x, s.z), s.z) } hold(b); send(b, { x: C.x, z: C.z, yaw: Math.atan2(c.player.position.x - C.x, c.player.position.z - C.z) })
}
/** `due`: tonight is the night. */
export function eveningTick(ctx: Ctx, dt: number, due: boolean) {
  c = ctx; const h = c.clock.hour; if (!stage) { if (due && h >= 18.4 && h < 23.5) open(); return } t += dt
  if (stage === 'gather') {
    if (!due && !again || h < 18 && h > 1) { close(false); return } if (near(38) && t > 1) { if (n === 0) { n = 1; hurry(); c.audio.evening(true) } } else if (n && !near(60)) { n = 0; c.audio.evening(false) }
    const at = n && near(11) && !c.player.carried /* only going past, in the wagon */; wait = at ? wait + dt : 0; if (at && !talking() && !c.ui.openPanel && (t > 12 && here() >= 10 || wait > 18)) { if (again) { settle(false); begin(); return } ripe = true } return
  }
  if (!near(40)) { close(stage === 'dance' && t > 8); return }
  if (stage === 'still') {
    // she walks out, and nothing happens for long enough that Wick asks; each of them is in the picture when they speak
    const b = body('tilly'); b.busy = b.busy === 'talk' ? 'talk' : 'shop'
    if (cue < 0) { c.cam.focus({ position: wide, target: aim.set(C.x, heightAt(C.x, C.z) + 0.75, C.z), fov: 44 }); if (t < 4.5 || !b.there && t < 9) return; cue = 0; t = 0; on(b, 0.62) }
    const cut = (i: number, at: number, f: () => void) => { if (cue === i && t > at) { cue++; f() } }
    cut(0, 2.6, () => { const w = body('wick'); send(w, { x: C.x + Math.sin(RING.wick[0]) * 3.5, z: C.z + Math.cos(RING.wick[0]) * 3.5, yaw: RING.wick[0] + Math.PI }); w.busy = 'shop'; on(w, 0.75); bubble(c, 'wick', head(w), 'Is she all right?', 2.7) })
    cut(1, 5.6, () => { const i = body('isolde'); on(i, 0.7); bubble(c, 'isolde', head(i), 'Leave her be, Wick.', 2.4) })
    cut(2, 8.3, () => { on(b, 0.62) }); cut(3, 9, () => { void b.rig?.act('arm') })
    b.dest.yaw = Math.atan2(eye.x - b.pos.x, eye.z - b.pos.z); if (cue === 0 || cue > 2) { const e = b.dest.yaw - b.yaw; b.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 3) }
    aim.set(shot!.pos.x, shot!.pos.y + (shot!.rig?.height ?? 1) * 0.62 + (shot!.v.id === 'isolde' ? SEAT * 0.6 : 0), shot!.pos.z); c.cam.focus({ position: eye, target: aim, fov: 38 })
    if (t > 14.2) {
      un?.(); un = null; c.cam.focus(null); release(c, body('wick')); begin()
    } return
  }
  dance(dt); joined(dt)
}
function begin() {
      stage = 'dance'; t = 0; n = again ? 2 : 0; shout = 5; beat = 9
      its = bodies.filter(q => q.v.id !== 'isolde').map(q => ({ space: 'world', position: q.pos, radius: 2.1, priority: LOOSE.includes(q.v.id) ? 0.9 : 2.5, prompt: () => yours > 0 || q.inside || LOOSE.includes(q.v.id) && !heard.has(q.v.id) ? null : tells(q) ? `Talk to ${q.v.name}` : `Dance with ${q.v.name}`, interact: () => { if (tells(q)) void converse(c, q); else join(q.v.id) } })); for (const i of its) c.interactables.add(i)
}
export const eveningTest = { state: () => ({ cue, stage, t, here: stage ? here() : 0, yours }), join }
