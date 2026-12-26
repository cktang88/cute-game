/** The mending of the valley, as told by the people it is for (docs/refs/valley-mends.md). explore builds the things; this decides who says what, who turns up, and how a day changes afterwards. The words are in people/works.ts. */
import * as THREE from 'three'
import type { Ctx, Interactable } from '../core/types.ts'
import { valley, type Work } from '../core/valley.ts'
import { bearing, cloth as sailcloth, mending } from '../explore/mend.ts'
import * as registry from '../ui/registry.ts'
import { bodies, body, days, release, send, spot, willing, type Body } from './folk.ts'
import { cloth, Kit, paper, T, V, wood } from './kit.ts'
import { loose } from './jewelry/bench.ts'
import { pace } from '../core/pace.ts'
import { AGAIN, NOTES, SCENES, TOLD, WORDS } from './people/works.ts'
import type { Stop } from './people/types.ts'
import { clearGround } from '../world/flora/api.ts'
import { link, PLACES, type Spot } from './places.ts'
import { bubble, hush } from './bubble.ts'
import { eveningOn } from './evening.ts'
import { barred, survey } from './sight.ts'
import { did, person, S, searching, warm } from './state.ts'
import { easy, news, reward, shows, specials, type Last, speak, talking } from './talk.ts'
import { seen } from './taste.ts'

let c: Ctx
/** Set by leads.ts, which reads this file. */
export const hear = { known: (_w: Work) => {} }
const said = (id: string) => S.did.includes('w-' + id), step = (w: Work) => valley.has(w) ? 9 : mending.step(w)
/** Who has spoken of which trouble today: two are enough. The third neighbour in a row to mention the wheel is a queue, not a village. */
const talked = new Map<Work, { day: number; who: Set<string> }>()
export const enough = (w: Work, who: string) => { const t = talked.get(w); return !!t && t.day === Math.floor(c.clock.day) && t.who.size > 1 && !t.who.has(who) }
export const spoke = (w: Work, who: string) => { const day = Math.floor(c.clock.day), t = talked.get(w); if (t?.day === day) t.who.add(who); else talked.set(w, { day, who: new Set([who]) }) }
/** The next thing this one has to say about what is broken, or about what no longer is. One a day each, so that it stays news. */
const word = (b: Body) => { const w = seen(c, b.v, b.stop?.at ?? ''), D = Math.floor(c.clock.day), p = person(b.v.id); return !p.met ? null : WORDS.find(q => q.who === b.v.id && (q.now || !p.flags.includes('w' + D)) && !said(q.id) && (q.on === 'after') === valley.has(q.work) && (q.now || q.know || !enough(q.work, b.v.id)) && (!q.if || q.if(w, step(q.work))) && (!q.know || q.work === 'footbridge' || S.known.includes(q.work) || pace.may('talk', true))) ?? null }
async function tell(b: Body, q: typeof WORDS[number]): Promise<Last> {
  const p = person(b.v.id), say = typeof q.say === 'function' ? q.say(seen(c, b.v, b.stop?.at ?? '')) : q.say; let rest = say; const ask = typeof q.ask === 'function' ? q.ask(seen(c, b.v, b.stop?.at ?? '')) : q.ask; if (ask) { const a = ask[await speak(c, b, say, ask.map(a => a[0]))]; rest = a[1]; if (q.id === 'fn-s1' && a === ask[0]) did('w-wish'); warm(b.v.id, a[2] ?? 2) } else warm(b.v.id, 2)
  await speak(c, b, rest.slice(0, -1))
  p.flags = p.flags.filter(f => !/^w\d/.test(f)); p.flags.push('w' + Math.floor(c.clock.day)); did('w-' + q.id); spoke(q.work, b.v.id); if (q.know) hear.known(q.work);  if (q.gives) for (let i = 0; i < (q.gives.n ?? 1); i++) reward(c, b, q.gives)
  return { line: rest[rest.length - 1], n: rest.length - 1 }
}

// ---------------------------------------------------------------- two people, standing somewhere, saying it at last
/** Where to see a speaker from: how far towards the other, how far aside, how much above the eyes. The later ones look past a shoulder, for narrow places. */
const VIEWS = [[0.96, 1.55, 0.12], [1.15, 0.72, 0.16], [1.45, 0.62, 0.3], [0.9, 1.4, 0.75]]
const eye = new THREE.Vector3(), aim = new THREE.Vector3(), mid = new THREE.Vector3()
/** Plays lines between people who are already in place. The picture is both of them first, then whoever speaks. */
export async function scene(cast: Body[], lines: readonly string[], choices?: string[], /** something worth seeing behind them */ back?: { x: number; z: number }) {
  const un = c.input.lock('scene'), P = c.player.position, was = cast.map(b => b.busy), size = c.player.object.scale.x; for (const b of cast) { b.busy = 'talk'; b.path = []; hush(b.v.id) } let r = 0, side = 0
  const [a, b] = cast, dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L; mid.copy(a.pos).add(b.pos).multiplyScalar(0.5); a.yaw = Math.atan2(dx, dz); b.yaw = a.yaw + Math.PI; const hide = [...bodies.flatMap(q => q.rig ? [q.rig.root] : []), c.player.object]
  survey(c, mid, 5, hide); { let best = 1e9; for (const s of [1, -1]) { let bad = back ? (back.x - mid.x) * nx * s + (back.z - mid.z) * nz * s > 0 ? 4 : 0 : (P.x - mid.x) * nx * s + (P.z - mid.z) * nz * s < 0 ? 0.6 : 0; { const D = 2.1 + L * 0.75; if (Math.hypot(P.x - mid.x - nx * s * D, P.z - mid.z - nz * s * D) < 1.7) bad += 5 } /* you would be standing in front of it */ for (const d of [1.6, 2.4, 3.2]) for (const k of [-0.5, 0.5]) if (barred(mid.x + nx * s * d, mid.y + 1.1, mid.z + nz * s * d, mid.x + dx * k, mid.y + 0.9, mid.z + dz * k, 0.95)) bad++; if (bad < best) { best = bad; side = s } } }
  const top = (q: Body) => (q.rig?.height ?? 1) * 0.74, show = (q: Body | null, n: number) => {
    if (!q || c.cam.camera.aspect < 0.8 && !n) { const h = (top(a) + top(b)) / 2, d = 2.1 + L * 0.75; eye.set(mid.x + nx * side * d, mid.y + h + 0.25, mid.z + nz * side * d); aim.set(mid.x, mid.y + h - 0.12, mid.z) }
    else { const o = q === a ? b : a, ox = (o.pos.x - q.pos.x) / L, oz = (o.pos.z - q.pos.z) / L, hx = q.pos.x, hz = q.pos.z, hy = q.pos.y + top(q); let low = 1e9; for (const [f, s, u] of VIEWS) { const X = hx + ox * f + nx * side * s, Y = hy + u, Z = hz + oz * f + nz * side * s; let bad = 0; for (const k of [-0.2, -0.1, 0, 0.1, 0.2]) if (barred(X, Y, Z, hx, hy + k, hz, 0.97)) bad++; if (bad < low) { low = bad; eye.set(X, Y, Z) } } aim.set(q.pos.x + ox * 0.12, q.pos.y + top(q) - 0.06, q.pos.z + oz * 0.12) }
    { const vx = aim.x - eye.x, vz = aim.z - eye.z, l = Math.hypot(vx, vz) || 1, t = ((P.x - eye.x) * vx + (P.z - eye.z) * vz) / l, off = Math.abs((P.x - eye.x) * vz - (P.z - eye.z) * vx) / l; c.player.object.scale.setScalar(!(t > -0.8 && t < l + 0.4 && off < 0.6 + Math.max(0, t) * 0.55) ? size : size * 1e-3) } /* you, wherever you happen to stand, are not in front of the one who speaks */
    c.cam.focus({ position: eye, target: aim, fov: q ? 43 : 40 }) }
  try { for (let i = 0; i < lines.length; i++) { const [id, ...rest] = lines[i].split('|'), q = body(id), o = q === a ? b : a; q.look = (q.look ?? new THREE.Vector3()).copy(o.pos).setY(o.pos.y + top(o)); o.look = (o.look ?? new THREE.Vector3()).copy(q.pos).setY(q.pos.y + top(q)); show(i ? q : null, i); r = await speak(c, q, [rest.join('|')], i === lines.length - 1 ? choices : undefined); q.rig?.talk(false) } }
  finally { cast.forEach((q, i) => { q.busy = was[i]; q.look = null; q.rig?.mood('neutral') }); c.player.object.scale.setScalar(size); c.cam.focus(null); un() } return r
}
const wait = (f: () => boolean, then: () => void) => { waits.push({ f, then }) }, waits: { f: () => boolean; then: () => void }[] = []
const near = (x: number, z: number) => Math.hypot(c.player.position.x - x, c.player.position.z - z), quiet = () => !searching() && c.space.id === 'world' && !c.player.carried && !c.ui.openPanel && !talking()
/** Busy with something that cannot wait. A guest at the tearoom can be called away: the tearoom clears the cup. */
const held = (b: Body) => !!b.busy && b.busy !== 'cafe'
/** Fetches somebody: they set out from out of sight, and the day waits for them. */
function fetch(id: string, from: Spot, to: Spot) { const b = body(id); if (Math.hypot(b.pos.x - to.x, b.pos.z - to.z) > Math.hypot(from.x - to.x, from.z - to.z)) { b.pos.set(from.x, c.spaces.world.groundAt(from.x, from.z), from.z) } b.busy = 'shop'; b.inside = false; send(b, to); return b }

// ---------------------------------------------------------------- the footbridge
export const B = (x: number, z: number, yaw = 0): Spot => ({ x: 60.5 + x * 0.9538 - z * 0.3003, z: 12.5 + x * 0.3003 + z * 0.9538, yaw: yaw - 0.305 }) // along the bridge: +x is the village side
const WAY: [number, number][] = [[43, -14], [46, 2], ...[-13, -6, 0, 6, 13].map((x): [number, number] => { const p = B(x, 0); return [p.x, p.z] }), [78, 38], [85, 62], [91, 82], [93, 95]]
PLACES.footseat = { ...B(1.9, 0.5, 0) }; PLACES.footrail = { ...B(-7.2, 0, -Math.PI / 2) }; PLACES.post = { ...B(-13.5, 0.4, Math.PI / 2) }
const MARLOW: Stop[] = [{ h: 0, at: 'bridge', do: 'work' }, { h: 1.5, at: 'home', do: 'home' }, { h: 7, at: 'riverbank', do: 'sit' }, { h: 10, at: 'bettony', do: 'look' }, { h: 11, at: 'riverbank', do: 'work' }, { h: 15, at: 'footseat', do: 'sit' }, { h: 20.6, at: 'home', do: 'home' }]
/** Before: the long way round, and never at your gate till noon. After: the pier and you, before breakfast is cleared. */
const ROUND: [Stop[], Stop[]] = [[{ h: 0, at: 'home', do: 'home' }, { h: 7, at: 'board', do: 'work' }, { h: 8, at: 'post', do: 'look' }, { h: 9.6, at: 'pier', do: 'look' }, { h: 10.6, at: 'homegate', do: 'look' }, { h: 13, at: 'green', do: 'stroll' }, { h: 14.5, at: 'mill', do: 'look' }, { h: 16.5, at: 'board', do: 'work' }, { h: 18.5, at: 'cart', do: 'look' }, { h: 20, at: 'home', do: 'home' }],
  [{ h: 0, at: 'home', do: 'home' }, { h: 6.4, at: 'board', do: 'work' }, { h: 6.8, at: 'pier', do: 'look' }, { h: 7.8, at: 'homegate', do: 'look' }, { h: 10.4, at: 'green', do: 'stroll' }, { h: 12, at: 'cart', do: 'look' }, { h: 14, at: 'mill', do: 'look' }, { h: 16.5, at: 'board', do: 'work' }, { h: 18, at: 'pier', do: 'look' }, { h: 20, at: 'home', do: 'home' }]]
let knot: Body | null = null, busy = false
async function tieKnot(b: Body) {
  const r = await speak(c, b, [...SCENES.knot], ['Would you tie it?', 'I thought you had no time for bridges.']); await speak(c, b, r ? ['I haven\'t.', 'Hold that end. No. That one.'] : ['Want to leave it a thumb of slack, a wet knot.', 'Hold that end. No. That one.'])
  if (!S.known.includes('footbridge')) S.known.push('footbridge'); knot = null; b.it.priority = 1; willing.delete(b); busy = true; void b.rig?.act('craft'); setTimeout(() => { did('w-fb-knot'); valley.mend('footbridge'); const go = () => { if (b.busy === 'talk') return void setTimeout(go, 60); busy = false; b.busy = null; apart() }; go() }, 250)
}
/** Dorrit, on her way round, looks over and sees that it has a middle. */
function apart() {
  const m = body('marlow'), d = body('dorrit')
  meet('bridge', m, d, [B(33, 2), B(27, 1)], [B(1.3, 0, Math.PI / 2), B(2.6, 0, -Math.PI / 2)], { x: 60.5, z: 12.5 }, () => scene([m, d], SCENES.bridge), () => true, () => { m.stop = { h: 15, at: 'footseat', do: 'sit' }; send(m, PLACES.footseat); hold = { b: m, until: c.time + 90 }; m.busy = 'shop'; willing.add(m) })
}
/** Somebody who stays where they are for a little, talkable, before the day takes them back. */
let hold: { b: Body; until: number } | null = null

// ---------------------------------------------------------------- the wheel
export const WHEEL = { x: 48.6, z: 87 }, nettleAt: Spot = { x: 54.4, z: 86.1, yaw: 0 }, bettonyAt: Spot = { x: 54.7, z: 87.5, yaw: 0 }
/** Two people come, separately, to see what has woken up, and find each other there. They stand there talking for as long as you are about, and you may listen, or not: nothing takes the picture or the keys from you unasked. Whoever walks on finds them there again on coming back, and one of them tells it elsewhere (`telling`). */
function meet(id: string, a: Body, b: Body, from: [Spot, Spot], to: [Spot, Spot], at: { x: number; z: number }, play: () => Promise<unknown>, /** the hours at which they would be out */ awake: () => boolean, after = () => {}) {
  if (held(a) || held(b)) return; busy = true; fetch(a.v.id, from[0], to[0]); fetch(b.v.id, from[1], to[1]); const t0 = c.time, hook = TOLD.find(q => q.id === id)!.hook.split('|'); let on = false, over = false, turn = 0, calls = 0, call = 0
  const both = () => a.there && b.there || c.time - t0 > 40, mid = new THREE.Vector3((to[0].x + to[1].x) / 2, 0, (to[0].z + to[1].z) / 2); mid.y = c.spaces.world.groundAt(mid.x, mid.z, a.pos.y + 1) + 0.7
  const end = (told: boolean) => { if (over) return; over = true; c.interactables.delete(it); busy = false; if (told) { did('w-' + id); warm(a.v.id, 6); warm(b.v.id, 6) } for (const q of [a, b]) if (told || q.busy === 'shop') { q.look = null; release(c, q) } if (told) after(); c.save.write() }
  const it: Interactable = { space: 'world', position: mid, radius: 4.2, priority: 3, prompt: () => on || over || !both() || !quiet() ? null : `Listen to ${a.v.name} and ${b.v.name}`, interact: () => { on = true; hush(hook[0]); void play().then(() => end(true), () => end(true)) } }; c.interactables.add(it)
  wait(() => {
    if (over) return true; if (on) return false; if (near(at.x, at.z) > 45 || c.space.id !== 'world' || !awake() || eveningOn() || a.busy !== 'shop' || b.busy !== 'shop') { end(false); return true }
    if (!both()) return false; const yaw = Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z); a.dest.yaw = yaw; b.dest.yaw = yaw + Math.PI; a.yaw += Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw)) * 0.5; b.yaw += Math.atan2(Math.sin(yaw + Math.PI - b.yaw), Math.cos(yaw + Math.PI - b.yaw)) * 0.5
    if (c.time > turn) { turn = c.time + 3.4; const q = Math.floor(c.time / 3.4) % 2 ? a : b; void q.rig?.act('talkC') } // one speaks, then the other
    if (calls < 3 && c.time > call && near(mid.x, mid.z) < 22 && quiet() && pace.may('call')) { calls++; call = c.time + 24; const q = body(hook[0]); bubble(c, hook[0], () => q.pos.clone().setY(q.pos.y + (q.rig?.height ?? 1) + 0.05), hook[1], 5) }
    return false }, () => {})
}
/** For whoever walked on: what was said there, from one of the two, wherever you meet them. */
const told = (b: Body) => TOLD.find(q => q.who === b.v.id && valley.has(q.work) && !said(q.id) && person(b.v.id).met && c.time - since[q.work]! > 60) ?? null
async function telling(b: Body, q: typeof TOLD[number]): Promise<Last> {
  const p = person(b.v.id), ask = q.ask(S.tale.done.includes('tin')), i = await speak(c, b, q.say, ask.map(a => a[0])), rest = ask[i][1]; await speak(c, b, rest.slice(0, -1)); did('w-' + q.id); if (q.marks?.[i]) did(q.marks[i]!); warm(b.v.id, 6); p.flags = p.flags.filter(f => !/^w\d/.test(f)); p.flags.push('w' + Math.floor(c.clock.day))
  return { line: rest[rest.length - 1], n: rest.length - 1 }
}
const byWheel = () => meet('follow', body('bettony'), body('nettle'), [{ x: 74, z: 98, yaw: 0 }, { x: 77, z: 98.6, yaw: 0 }], [bettonyAt, nettleAt], WHEEL, async () => { const b = body('bettony'), n = body('nettle'), book = S.tale.done.includes('tin'); await scene([b, n], SCENES.wheel1, book ? ['"Out on Thursday, for the squeak." It is in Ansel\'s book.', 'Ansel had the stone out, to mend the squeak.'] : ['The stone was gone. Somebody had taken it out, neatly.', 'It had nothing to turn on. The stone was taken out.'], WHEEL); await scene([n, b], [...(book ? SCENES.wheelBook : SCENES.wheelWho), ...SCENES.wheel2], undefined, WHEEL) }, () => c.clock.hour > 6 && c.clock.hour < 21.5)

// ---------------------------------------------------------------- the fountain
export const FOUNT = { x: 91, z: 116.2 }
const byFountain = () => meet('frog', body('sable'), body('wick'), [{ x: 104, z: 108, yaw: 0 }, { x: 80, z: 106, yaw: 0 }], [{ x: 91.7, z: 113.5, yaw: 0 }, { x: 90.3, z: 113.5, yaw: 0 }], FOUNT, async () => { const s = body('sable'), w = body('wick'), r = await scene([s, w], SCENES.fountain1, ['"One evening. Then everybody forgot."', 'Leave the frog in. He has earned it.'], FOUNT); if (r) did('w-frog-kept'); await scene([s, w], SCENES.fountain2[r], undefined, FOUNT) }, () => c.clock.hour > 7 && c.clock.hour < 21.5)

// ---------------------------------------------------------------- the mill
export const MILL = { x: 98, z: 177 }
const byMill = () => meet('mill', body('isolde'), body('tilly'), [{ x: 120, z: 168, yaw: 0 }, { x: 108, z: 169, yaw: 0 }], [{ x: 111.4, z: 176.4, yaw: 0 }, { x: 110.9, z: 178.8, yaw: 0 }], MILL, async () => { const i = body('isolde'), t = body('tilly'), r = await scene([i, t], SCENES.mill1, ['Nobody wanted you to mind.', 'How did the sails come down?'], MILL); await scene([i, t], [...SCENES.mill2[r], ...SCENES.mill3], undefined, MILL) }, () => c.clock.hour > 6 && c.clock.hour < 21.5)
// ---------------------------------------------------------------- the bell
export const BELL = { x: -54, z: -93 }
const FOOT: [Spot, Spot] = [{ x: -48.6, z: -83.8, yaw: 0 }, { x: -46.9, z: -83.4, yaw: 0 }]
/** Down from the gallery again. */
const down = () => c.player.position.y < c.spaces.world.groundAt(BELL.x + 5, BELL.z + 9) + 3
const byBell = () => { if (ringer && ringer.busy === 'shop') { ringer.busy = null; willing.delete(ringer); ringer = null } meet('bell', body('wick'), body('isolde'), [{ x: -36, z: -70, yaw: 0 }, { x: -30, z: -68, yaw: 0 }], FOOT, BELL, async () => { const w = body('wick'), i = body('isolde'), r = await scene([w, i], SCENES.bell1, ['She was on her feet.', 'He let it down for you.']); await scene([w, i], [...SCENES.bell2[r], ...SCENES.bell3]) }, () => c.clock.hour > 6 && c.clock.hour < 22.5) }
/** Before it is set going Wick comes to stand under it. He is never waited for long. */
let ringer: Body | null = null
function callWick() { const w = body('wick'); if (ringer || held(w) || !quiet()) return; ringer = fetch('wick', { x: -36, z: -70, yaw: 0 }, FOOT[0]); willing.add(ringer) }

// ---------------------------------------------------------------- the lamps
/** The ends of the lanes: whichever you are near when the last one is lit. Osric, Nettle, and where each comes from. */
const ENDS: [Spot, Spot, Spot, Spot][] = [
  [{ x: -6.8, z: 78.4, yaw: 0 }, { x: -5.2, z: 78.6, yaw: 0 }, { x: 12, z: 81, yaw: 0 }, { x: 15, z: 83, yaw: 0 }], [{ x: 93.4, z: 101.4, yaw: 0 }, { x: 95.1, z: 101.5, yaw: 0 }, { x: 72, z: 103, yaw: 0 }, { x: 74, z: 101, yaw: 0 }],
  [{ x: 39.6, z: -10.4, yaw: 0 }, { x: 41.2, z: -10.2, yaw: 0 }, { x: 24, z: -5, yaw: 0 }, { x: 21, z: -3, yaw: 0 }], [{ x: 108.6, z: 173.8, yaw: 0 }, { x: 110.3, z: 174.1, yaw: 0 }, { x: 124, z: 168, yaw: 0 }, { x: 127, z: 167, yaw: 0 }]]
function byLamps() { const e = ENDS.find(q => near(q[0].x, q[0].z) < 26); if (!e) return; meet('lamps', body('osric'), body('nettle'), [e[2], e[3]], [e[0], e[1]], e[0], async () => { const o = body('osric'), n = body('nettle'), r = await scene([o, n], SCENES.lamps1, ['And then?', 'Did you use the rake?']); await scene([o, n], [...SCENES.lamps2[r], ...SCENES.lamps3]) }, () => c.clock.hour > 17 || c.clock.hour < 5.5) }

/** Bread, every morning, for whoever comes by. */
const TABLE = { x: 94.6, z: 99.4, yaw: 0.05 }; let table: THREE.Group | null = null, loaves: THREE.Object3D | null = null
function breadTable(on: boolean) {
  if (on && !table) {
    const k = new Kit(811), l = new Kit(812); k.plank(1.5, 0.05, 0.72, '#a3875f', T(0, 0.7, 0), wood(), 0.6); for (const x of [-0.62, 0.62]) for (const z of [-0.26, 0.26]) k.plank(0.07, 0.68, 0.07, '#7f6a52', T(x, 0.34, z), wood(), 0.6); k.plank(1.24, 0.06, 0.05, '#7f6a52', T(0, 0.2, 0), wood(), 0.6); k.plank(0.62, 0.012, 0.735, '#f1e7d2', T(-0.28, 0.731, 0), cloth(), 0.2); for (const s of [-1, 1]) k.plank(0.62, 0.17, 0.012, '#f1e7d2', T(-0.28, 0.65, s * 0.368), cloth(), 0.2)
    k.lathe([[0, 0], [0.09, 0], [0.12, 0.05], [0.112, 0.05], [0.084, 0.012], [0, 0.012]], '#7ba0a6', T(0.52, 0.726, 0.14)); k.plank(0.1, 0.05, 0.07, '#f2dc8a', T(0.52, 0.76, 0.14, 0.4), paper(), 0.3)
    const loaf = (x: number, z: number, r: number, h: number, y = 0.735) => { l.lathe([[0, 0], [r * 0.86, 0], [r, h * 0.34], [r * 0.9, h * 0.72], [r * 0.5, h * 0.97], [0, h]], '#b9763a', T(x, y, z)); for (const a of [-0.35, 0, 0.35]) l.rod([V(x + a * r - r * 0.34, y + h * 0.8, z + r * 0.36), V(x + a * r, y + h * 1.0, z), V(x + a * r + r * 0.34, y + h * 0.8, z - r * 0.36)], 0.011, '#e9cf9f') }
    loaf(-0.46, 0.1, 0.17, 0.17); loaf(-0.1, -0.12, 0.185, 0.19); loaf(-0.42, -0.2, 0.13, 0.14); loaf(0.22, 0.12, 0.15, 0.15); loaf(-0.26, -0.06, 0.13, 0.13, 0.87)
    table = k.build(); table.name = 'shop:bread table'; loaves = l.build(); table.add(loaves); const y = c.spaces.world.groundAt(TABLE.x, TABLE.z); table.position.set(TABLE.x, y, TABLE.z); table.rotation.y = TABLE.yaw; table.traverse(o => { o.userData.noReflect = true; o.castShadow = true }); c.spaces.world.scene.add(table); c.spaces.world.colliders.add({ kind: 'box', x: TABLE.x, z: TABLE.z, hx: 0.75, hz: 0.38, yaw: TABLE.yaw })
    c.interactables.add({ space: 'world', position: new THREE.Vector3(TABLE.x, y + 0.7, TABLE.z), radius: 1.7, prompt: () => table?.visible && loaves?.visible && S.loaf !== Math.floor(c.clock.day) ? 'Have the heel of a loaf' : null, interact: () => { S.loaf = Math.floor(c.clock.day); c.audio.play('rustle'); c.ui.toast(['Still warm. Somebody has buttered it already.', 'The crust is louder than you expected. Nettle looks round.', 'It tastes of the hill it grew on, and a little of smoke.'][S.loaf % 3]) } })
  }
  if (table) table.visible = on
}

/** The one plain stone: cut round at the bench, never set. */
export const BEARING = 'wheel-stone'
const wantsStone = () => !valley.has('wheel') && mending.step('wheel') === 3 && !c.inventory.count(BEARING)

// ----------------------------------------------------------------
let slow = 0
export function worksTick(dt: number) {
  if (!c) return; if ((slow += dt) < 0.3) return; slow = 0
  for (const w of [...waits]) if (w.f()) { waits.splice(waits.indexOf(w), 1); w.then() }
  if (hold && c.time > hold.until && hold.b.busy !== 'talk') { hold.b.busy = null; willing.delete(hold.b); hold = null }
  if (loaves) loaves.visible = c.clock.hour > 6.6 && c.clock.hour < 13
  if (busy || c.space.id !== 'world' || eveningOn()) return
  if (valley.has('mill') && !said('mill') && c.time - wound > 15 && c.clock.hour > 6 && c.clock.hour < 21 && near(MILL.x, MILL.z) < 30 && quiet()) return byMill()
  if (!valley.has('bell') && mending.step('bell') >= 2 && near(BELL.x, BELL.z) < 30) callWick(); else if (ringer && near(BELL.x, BELL.z) > 60) { if (ringer.busy !== 'talk') { release(c, ringer); ringer = null } }
  if (valley.has('bell') && !said('bell') && c.time - rang > 10 && c.clock.hour > 6 && c.clock.hour < 22 && near(BELL.x, BELL.z) < 28 && quiet()) return byBell() // they come while you are still up there, and wait at the foot of the stair until you are down
  if (valley.has('lamps') && !said('lamps') && c.time - shone > 9 && (c.clock.hour > 17.5 || c.clock.hour < 5) && quiet()) return byLamps()
  const m = body('marlow')
  // The knot is saved immediately, but Dorrit takes a few seconds to reach it.
  // Older saves only recorded Marlow's hail and the name of the bridge.
  if (valley.has('footbridge') && near(60.5, 12.5) < 18 && !said('bridge') &&
      (said('fb-knot') || said('hail') && S.known.includes('footbridge')) &&
      !held(m) && !held(body('dorrit')) && !c.input.locked && quiet()) {
    return apart()
  }
  if (!valley.has('footbridge') && mending.step('footbridge') === 3) { if (!knot && near(60.5, 12.5) < 30 && !held(m) && quiet()) { knot = fetch('marlow', B(33, 2), B(1.2, 0.1, -Math.PI / 2)); knot.it.priority = 4; willing.add(knot) } else if (knot?.there && !did1('hail') && near(knot.pos.x, knot.pos.z) < 12) { did('w-hail'); bubble(c, 'marlow', () => m.pos.clone().setY(m.pos.y + (m.rig?.height ?? 1) + 0.05), 'You\'re not tying it with *that*.', 5) } else if (knot && near(60.5, 12.5) > 55 && m.busy === 'shop') { release(c, m); m.it.priority = 1; knot = null } }
  { const d = body('dorrit'), D = Math.floor(c.clock.day); if (!valley.has('footbridge') && !S.known.includes('footbridge') && puff !== D && !d.busy && !d.inside && d.stop?.do !== 'sit' && d.rig && near(d.pos.x, d.pos.z) < 9 && quiet()) { puff = D; bubble(c, 'dorrit', () => d.pos.clone().setY(d.pos.y + (d.rig?.height ?? 1) + 0.05), D % 2 ? 'Can\'t stop. I\'ve got to go the long way round.' : 'Eleven minutes there. Eleven minutes back.', 5) } }
  if (valley.has('wheel') && !said('follow') && c.clock.hour > 6 && c.clock.hour < 21 && c.time - turned > 26) { if (near(WHEEL.x, WHEEL.z) < 26 && quiet()) byWheel() }
  if (valley.has('fountain') && !busy && !said('frog') && c.time - ran > 9 && c.clock.hour > 7.5 && c.clock.hour < 20.5 && near(FOUNT.x, FOUNT.z) < 24 && quiet()) byFountain()
}
const did1 = said; let turned = -99, ran = -99, wound = -99, rang = -99, shone = -99, tied = -99, puff = 0; const since: Partial<Record<Work, number>> = { get footbridge() { return tied }, get wheel() { return turned }, get fountain() { return ran }, get mill() { return wound }, get bell() { return rang }, get lamps() { return shone } }; /** so that only breaking a thing again forgets what was said, not loading a save */ const up = { footbridge: false, wheel: false, fountain: false, mill: false, bell: false, lamps: false }
export function setupWorks(ctx: Ctx) {
  c = ctx; loose.wants = wantsStone; loose.done = q => { S.bearing = q; ctx.inventory.add(BEARING, 1); ctx.save.write() }
  mending.wait.footbridge = () => 'The ropes want somebody who knows a knot'
  bearing.has = x => x.inventory.count(BEARING) ? { name: 'aquamarine', colour: '#79d0dc' } : null; bearing.take = x => { x.inventory.remove(BEARING, 1) }; bearing.none = 'An empty socket, no bigger than a hazelnut. It was not broken: somebody took the old stone out, neatly. It wants another, round and hard and plain. There is a bench at home for that, and *aquamarine* grows near the water.'
  valley.watch('footbridge', (on, fresh) => { if (fresh) tied = c.time; link(WAY, on); const was = up.footbridge; up.footbridge = on; if (was && !on) { S.did = S.did.filter(k => !/^w-(fb-|hail|bridge)/.test(k)); knot = null } }); valley.watch('wheel', (on, fresh) => { if (fresh) { turned = c.time; if (!S.known.includes('wheel')) S.known.push('wheel') } const was = up.wheel; up.wheel = on; if (was && !on) { turned = -99; S.did = S.did.filter(k => !/^w-(wh-|follow)/.test(k)) } })
  valley.watch('fountain', (on, fresh) => { if (fresh) { ran = c.time; if (!S.known.includes('fountain')) S.known.push('fountain') } const was = up.fountain; up.fountain = on; if (was && !on) { ran = -99; S.did = S.did.filter(k => !/^w-(fn-|frog)/.test(k)) } })
  valley.watch('mill', (on, fresh) => { if (fresh) { wound = c.time; if (!S.known.includes('mill')) S.known.push('mill') } const was = up.mill; up.mill = on; breadTable(on); if (was && !on) { wound = -99; S.did = S.did.filter(k => !/^w-mi(-|ll$)/.test(k)) } })
  mending.wait.lamps = () => said('la-o1') ? null : 'Ask Osric first: these were his'
  valley.watch('bell', (on, fresh) => { if (fresh) { rang = c.time; if (c.clock.hour > 6 && c.clock.hour < 22 && !said('bell')) setTimeout(() => { if (valley.has('bell') && !said('bell') && near(BELL.x, BELL.z) < 28) c.ui.toast('Somebody has stopped at the foot of the tower, with his head tipped back. It is Wick.', { kind: 'info' }) }, 11000); if (!S.known.includes('bell')) S.known.push('bell') } const was = up.bell; up.bell = on; if (was && !on) { rang = -99; S.did = S.did.filter(k => !/^w-be(-|ll$)/.test(k)) } })
  valley.watch('lamps', (on, fresh) => { if (fresh) { shone = c.time; if (!S.known.includes('lamps')) S.known.push('lamps') } const was = up.lamps; up.lamps = on; if (was && !on) { shone = -99; S.did = S.did.filter(k => !/^w-la(-|mps$)/.test(k)) } })
  sailcloth.ready = () => said('mi-cloth') || valley.has('mill') || step('mill') > 0; sailcloth.none = 'Four bare arms and a few grey rags. It wants forty yards of strong cloth. Tilly will know what became of the last lot.'
  days.marlow = () => valley.has('footbridge') ? MARLOW : null; days.dorrit = () => ROUND[valley.has('footbridge') ? 1 : 0]
  clearGround(-47.7, -83.6, 3.4); clearGround(40.4, -10.3, 3); clearGround(54.6, 86.8, 1.9); clearGround(56.6, 86.8, 1.3)
  specials.unshift((_, b) => b === knot && !valley.has('footbridge') ? easy(() => tieKnot(b)) : null)
  news.push((_, b) => { const q = word(b); return q ? () => tell(b, q) : null })
  shows.push((_, b) => b.v.id !== 'sable' || !S.did.includes('w-wish') || S.did.includes('w-again') || valley.has('fountain') ? null : [AGAIN.label, async () => { await speak(c, b, AGAIN.say.slice(0, -1)); did('w-again'); warm('sable', 6); return { line: AGAIN.say[AGAIN.say.length - 1], n: AGAIN.say.length - 1 } }])
  news.unshift((_, b) => { const q = told(b); return q ? () => telling(b, q) : null })
  registry.registerErrands(() => S.known.filter(k => !valley.has(k as Work) && NOTES[k as Work]).map(k => { const [who, text] = NOTES[k as Work]!(mending.step(k), { stone: c.inventory.count('aquamarine') > 0, cut: c.inventory.count(BEARING) > 0 }); return { who, text } }))
}
/** In the player's own voice, when the order book has nothing to say today. */
export function worksWish(): { text: string; quiet?: boolean } | null {
  if (c.clock.day < 2) return null; const met = (k: string) => person(k).met
  if (!valley.has('footbridge') && !S.known.includes('footbridge')) return { text: met('dorrit') ? 'Dorrit goes up that river bank every morning as if it owed her something. I might ask.' : 'Somebody runs past with the post every morning. I might say hello.' }
  if (valley.has('footbridge') && !valley.has('wheel') && !S.known.includes('wheel')) return { text: 'Nettle is talking to her seed trays. It does not sound as if they are winning. I might ask.' }
  if (valley.has('fountain') && !valley.has('mill') && !S.known.includes('mill')) return { text: 'Everybody in the village holds their hat on and says there is no wind. I might ask Tilly.' }
  if (valley.has('wheel') && !valley.has('fountain') && !S.known.includes('fountain')) return { text: 'There is a fountain on the green, with a frog on it and leaves in it. Wick walks past it very fast. I might ask.' }
  return null
}
export const worksTest = { word, step, state: () => ({ busy, knot: knot?.v.id, there: knot?.there, waits: waits.length }), scene, said, spot }
