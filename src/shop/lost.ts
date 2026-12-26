/** One misty evening Barnaby does not come home. Pages of his poem say where he went; he is found at the Fallen Giant with a turned foot, and walked back to the footbridge, slowly, by the light you carry. Nothing runs out: the mist and the evening wait for as long as it takes. */
import * as THREE from 'three'
import type { Ctx, Interactable } from '../core/types.ts'
import { leads } from '../core/leads.ts'
import { valley } from '../core/valley.ts'
import { countSteps } from '../explore/mend.ts'
import { glows } from '../explore/fx.ts'
import { weather } from '../world/weather.ts'
import { atmos } from '../world/atmos.ts'
import { journal } from '../ui/journal.ts'
import { bubble, saying } from './bubble.ts'
import { body, days, release, send, willing, type Body } from './folk.ts'
import { iron, Kit, paper, T, V, wood, glow } from './kit.ts'
import { letter } from './opening.ts'
import { FOUND, HOME, PAGES, VOICE, WAITING, WALK } from './people/lost.ts'
import { misheard, sayable } from './people/name.ts'
import type { Stop } from './people/types.ts'
import { HOMES, PLACES, type Spot } from './places.ts'
import { did, person, S, searching, warm } from './state.ts'
import { easy, registerMet, speak, specials, talking } from './talk.ts'
import { B, scene } from './works.ts'

let c: Ctx
/** The mouth of the hollow trunk, and the way from there to the bridge. */
export const TREE = { x: -48.7, z: -0.3 }; const SEAT: Spot = { ...TREE, yaw: 0.65 }
const ROAD: [number, number][] = [[-47, 1.6], [-36, 5], [-24, 6.5], [-12, 8], [0, 8.5], [9, 8.5], [16, 2], [25, -6], [35, -14], [43, -14], [46, 2], ...[-13, -6, 0, 6, 13].map((x): [number, number] => { const p = B(x, 0); return [p.x, p.z] })]
export const SHEETS = [{ x: 164.2, z: 126.4 }, B(-9.9, 0.92), { x: 30.5, z: -8.4 }, { x: -9.5, z: 10.2 }].map(p => ({ x: p.x, z: p.z }))
const END = B(13, 0), near = (x: number, z: number) => Math.hypot(c.player.position.x - x, c.player.position.z - z), him = () => body('barnaby'), L = () => S.lost, quiet = () => c.space.id === 'world' && !c.player.carried && !c.ui.openPanel && !talking()
const away = (p: { x: number; z: number }) => Math.hypot(p.x - END.x, p.z - END.z)

// ---------------------------------------------------------------- where everybody is while he is missing
PLACES.bridgeend = { ...B(15.4, 0.7, -Math.PI / 2) }
const WATCH: Record<string, Stop[]> = Object.fromEntries((Object.entries({ bettony: ['bettony', 'look'], sable: ['bridgeend', 'look'], wick: ['clock', 'look'], dorrit: ['green', 'stroll'], nettle: ['cart', 'look'], marlow: ['footrail', 'look'], osric: ['pier', 'work'], tilly: ['mill', 'look'], isolde: ['lavender2', 'look'], fennimore: ['green', 'stroll'] }) as [string, [string, Stop['do']]][]).map(([k, [at, go]]) => [k, [{ h: 0, at, do: go }]]))

// ---------------------------------------------------------------- pages, kettle, lantern, bench
let sheets: THREE.Group[] = [], hand: THREE.Group | null = null, halo: ReturnType<typeof glows>, bench: THREE.Group | null = null, steps: THREE.Group | null = null; const its: Interactable[] = []
const ground = (x: number, z: number) => c.spaces.world.groundAt(x, z)
const show = (g: THREE.Object3D, x: number, z: number, yaw = 0) => { g.position.set(x, ground(x, z), z); g.rotation.y = yaw; g.traverse(o => { o.userData.noReflect = true; o.castShadow = true }); c.spaces.world.scene.add(g); return g }
/** The hand rope of the little bridge at that end (explore/places/works.ts). */
const ROPE = 3.16
/** How high each hangs: by the kettle, over the rope, on a reed, in the grass. */
const SHEETY = [0.05, 0.62, 0.74, 0.12]
function sheetOn(i: number) {
  const k = new Kit(700 + i)
  if (!i) { k.lathe([[0, 0], [0.3, 0], [0.33, 0.12], [0.28, 0.2], [0, 0.2]], '#8c8677', T(0, 0, 0)); k.lathe([[0, 0.2], [0.15, 0.2], [0.19, 0.29], [0.16, 0.4], [0.06, 0.46], [0, 0.47]], '#5e7f86', T(0, 0, 0), iron()); k.rod([V(-0.15, 0.4, 0), V(-0.12, 0.6, 0), V(0.12, 0.6, 0), V(0.15, 0.4, 0)], 0.014, '#7a5836', wood()); k.rod([V(0.16, 0.3, 0), V(0.26, 0.36, 0), V(0.29, 0.45, 0)], 0.024, '#5e7f86'); k.lathe([[0, 0], [0.05, 0], [0.07, 0.1], [0.062, 0.1], [0.045, 0.012], [0, 0.012]], '#e8dcc2', T(0.55, 0.05, 0.1)) }
  else if (i === 1) { for (const x of [-0.09, 0.08]) k.plank(0.022, 0.085, 0.05, '#c79a5a', T(x, SHEETY[1] + 0.185, 0), wood(), 0.4) } // two pegs
  else if (i === 2) { for (const [x, z, y, l] of [[0, 0, 1.15, 0.05], [0.09, 0.07, 0.95, -0.06], [-0.08, 0.05, 0.8, -0.1], [0.03, -0.09, 1.02, 0.09]]) k.rod([V(x, 0, z), V(x + l * 0.4, y * 0.5, z), V(x + l, y, z)], 0.011, '#7c8f4e'); for (const [x, y, z] of [[0.05, 1.1, 0], [0.03, 0.92, 0.07], [0.12, 0.98, -0.09]]) k.lathe([[0, 0], [0.026, 0.02], [0.028, 0.13], [0.012, 0.16], [0, 0.17]], '#6b4a30', T(x, y, z)) }
  const g = k.build(); g.name = 'shop:page'
  const s = new THREE.PlaneGeometry(0.3, 0.38, 6, 8), P = s.attributes.position; for (let j = 0; j < P.count; j++) P.setZ(j, 0.03 * Math.sin(P.getX(j) * 9 + P.getY(j) * 7)); s.computeVertexNormals(); const n = P.count, C = new Float32Array(n * 3).fill(0.93); for (let j = 0; j < n; j++) C[j * 3 + 2] = 0.8; s.setAttribute('color', new THREE.BufferAttribute(C, 3))
  const m = new THREE.Mesh(s, paper()); m.name = 'sheet'; if (i === 3) { m.rotation.set(-Math.PI / 2 + 0.12, 0.08, 0.5); m.position.set(0, 0.1, 0); m.scale.setScalar(1.25) } else if (i) { m.position.set(i === 1 ? 0 : 0.1, SHEETY[i], 0.02) } else { m.rotation.x = -Math.PI / 2; m.position.set(0.55, 0.045, 0.1) } g.add(m); return g
}
function lantern(size = 1) {
  const k = new Kit(733), r = 0.1 * size; k.add(glow(), new THREE.SphereGeometry(r, 14, 10), '#ffd9a0', T(0, -0.16 * size, 0)); k.lathe([[0, 0], [r * 0.6, 0], [r * 0.5, 0.025], [0, 0.03]], '#5a4632', T(0, -0.075 * size, 0)); k.lathe([[0, 0], [r * 0.5, 0], [r * 0.55, 0.02], [0, 0.022]], '#5a4632', T(0, -0.27 * size, 0)); k.rod([V(0, -0.05 * size, 0), V(0, 0.02, 0)], 0.005, '#3d342c'); const g = k.build(); g.traverse(o => { o.castShadow = false }); return g
}
function buildBench() {
  const k = new Kit(741); for (const s of [-1, 1]) k.plank(0.09, 0.42, 0.36, '#7f6a52', T(s * 0.62, 0.21, 0), wood(), 0.8); for (const z of [-0.11, 0.11]) k.plank(1.6, 0.055, 0.2, '#a3875f', T(0, 0.45, z), wood(), 0.7); k.plank(1.5, 0.24, 0.045, '#a3875f', T(0, 0.86, -0.22, 0, -0.12), wood(), 0.7); for (const s of [-1, 1]) k.plank(0.07, 0.62, 0.05, '#7f6a52', T(s * 0.6, 0.66, -0.2, 0, -0.12), wood(), 0.7)
  k.plank(0.34, 0.1, 0.012, '#c99a45', T(0, 0.87, -0.19, 0, -0.12), iron(), 0.2); const g = k.build(); g.name = 'shop:lost bench'; return g
}
const BENCH = { x: -45.9, z: 0.6, yaw: 0.95 }
/** In front of a house and its stall, clear of anything that stands there. */
function clear(h: Spot): [number, number] { const s = Math.sin(h.yaw), q = Math.cos(h.yaw), all = [...c.spaces.world.colliders] as { x: number; z: number; r?: number; hx?: number; hz?: number }[]; for (let f = 3.2; f < 7; f += 0.3) for (const k of [1.9, -1.9, 1.3, -1.3]) { const x = h.x + s * f + q * k, z = h.z + q * f - s * k; if (all.every(o => Math.hypot(o.x - x, o.z - z) > (o.r ?? Math.hypot(o.hx ?? 0, o.hz ?? 0)) + 0.3)) return [x, z] } return [h.x + s * 5 + q * 1.9, h.z + q * 5 - s * 1.9] }
/** What stays afterwards: a bench where he sat, and a light left out in front of every house at night. */
function after(on: boolean) {
  if (on && !bench) { bench = buildBench(); show(bench, BENCH.x, BENCH.z, BENCH.yaw); steps = new THREE.Group(); steps.name = 'shop:door lights'; for (const h of Object.values(HOMES)) { const l = lantern(1.5), [x, z] = clear(h); l.position.set(x, ground(x, z) + 0.41, z); steps.add(l) } c.spaces.world.scene.add(steps)
    const at = V(BENCH.x, ground(BENCH.x, BENCH.z) + 0.5, BENCH.z), it: Interactable = { space: 'world', position: at, radius: 1.8, prompt: () => c.player.state === 'sit' ? null : 'Sit on Barnaby\'s bench', interact: () => { c.player.sit(at.clone(), BENCH.yaw); if (!S.did.includes('bench')) { did('bench'); c.ui.toast('A small brass plate: "He was here. He is home now."') } } }; c.interactables.add(it); its.push(it) }
  if (bench) bench.visible = on; if (steps) steps.visible = on
}

// ---------------------------------------------------------------- the search
let was = false, call = 6, voice = 0, answer: { it: Interactable; k: number; until: number } | null = null, far = 0, busy = false, t = 0
export function setupLost(ctx: Ctx) {
  c = ctx; halo = glows(10); c.spaces.world.scene.add(halo.mesh); countSteps('lost', () => valley.has('lost') ? 3 : L().found ? 2 : L().pages.length ? 1 : 0)
  for (const id in WATCH) { const f = days[id]; days[id] = () => searching() ? WATCH[id] : f?.() ?? null }
  SHEETS.forEach((p, i) => { const pos = V(p.x, 0, p.z); c.interactables.add({ space: 'world', position: pos, radius: 2.1, priority: 2, prompt: () => searching() && !L().found && !L().pages.includes(i) ? PAGES[i].prompt : null, interact: () => read(i) }); places.push(pos) })
  specials.unshift((_, b) => b.v.id === 'barnaby' && searching() && !L().found ? easy(() => find(b)) : null)
  valley.watch('lost', (on, fresh) => { after(on); if (!on && !fresh && L().home) { S.lost = { pages: [], found: false, home: false, walked: 0 }; delete S.mail.lost; S.did = S.did.filter(k => !/^w-lo-|^searching$|^bench$/.test(k)) } })
}
const places: THREE.Vector3[] = []
function read(i: number) { const p = PAGES[i]; c.audio.play('letter'); letter(c, 'page', p.title, p.lines, p.sig, 'Keep it dry', () => { if (!L().pages.includes(i)) L().pages.push(i); c.save.write() }) }
const you = () => sayable(journal.me)
async function find(b: Body) {
  const F = FOUND(misheard(you()) || you()); c.audio.scene(null); did('w-lo-found')
  const a = F.first[await speak(c, b, F.hello, F.first.map(q => q[0]))]; await speak(c, b, [...a[1], ...F.middle.slice(0, -1)]); const e = F.then[await speak(c, b, F.middle.slice(-1), F.then.map(q => q[0]))]; await speak(c, b, [...e[1], F.go]); warm('barnaby', (a[2] ?? 0) + (e[2] ?? 0))
  L().found = true; L().pages = [0, 1, 2, 3]; c.save.write()
}
const top = (b: Body) => () => b.pos.clone().setY(b.pos.y + (b.rig?.height ?? 1) + 0.05)
function say(b: Body, text: string, sec = 0) { bubble(c, b.v.id, top(b), text, sec); c.audio.babble(77, text) }
function unanswer() { if (answer) { c.interactables.delete(answer.it); answer = null } }
/** You have gone on without him: where he stands, for the card and the mark. */
export const left = () => { const b = him(), p = c.player.position; return L().found && !L().home && b.busy !== 'talk' && Math.hypot(p.x - b.pos.x, p.z - b.pos.z) > 14 ? { x: Math.round(b.pos.x), z: Math.round(b.pos.z) } : null }
/** He keeps up with the light, and stops when he cannot see it. */
function walkOn(b: Body, dt: number) {
  const p = c.player.position, d = Math.hypot(p.x - b.pos.x, p.z - b.pos.z), l = L(), front = away(p) < away(b.pos) - 1, ok = d < (front ? 20 : 8) && c.space.id === 'world'; b.pace = !ok ? 0 : front ? d > 5 ? 1.9 : 1.3 : d > 4 ? 0.8 : 1.2 /* behind the light he hurries a little; in front of it he dawdles until it comes */
  if (b.there && away(b.pos) > 2.5) b.there = false // stopped short of the bridge is not home
  if (!b.path.length && !b.there) { let k = 0, best = 1e9; ROAD.forEach((q, i) => { const e = Math.hypot(q[0] - b.pos.x, q[1] - b.pos.z); if (e < best) { best = e; k = i } }); b.path = ROAD.slice(best < 3 ? k + 1 : k); if (!b.path.length) b.there = true; else b.dest = { x: END.x, z: END.z, yaw: 0 } }
  if (ok) { l.walked += b.speed * dt; far = 0; b.look = null } else if ((far += dt) > 3 && !saying('barnaby') && c.space.id === 'world') { far = -6; const text = WAITING[Math.floor(c.time) % WAITING.length]; if (d < 20) say(b, text); else if (d < 90 && quiet()) { const k = 7 / d; bubble(c, 'far', () => V(p.x + (b.pos.x - p.x) * k, p.y + 1.5, p.z + (b.pos.z - p.z) * k), text, 5); c.audio.babble(77, text) } }
  l.x = b.pos.x; l.z = b.pos.z; const sway = Math.sin(c.time * 6.2) * Math.min(1, b.speed) * 0.1; if (b.rig) { b.rig.root.rotation.z = sway; b.rig.root.position.y += Math.max(0, -sway) * -0.35 }
  const k = WALK.findIndex((q, i) => i >= (l.beat ?? 0) && l.walked >= q.at); if (answer && c.time > answer.until) unanswer()
  if (k >= 0 && ok && !saying('barnaby') && quiet()) {
    const q = WALK[k]; l.beat = k + 1; unanswer(); say(b, q.say, 6.5); if (k === 2) for (let i = 0; i < 4; i++) setTimeout(() => c.audio.play('mine', { at: V(END.x, 3, END.z), pitch: 0.7, volume: 0.5 }), i * 420)
    const it: Interactable = { space: 'world', position: b.pos, radius: 9, priority: 4, prompt: () => talking() ? null : `"${q.reply}"`, interact: () => { unanswer(); warm('barnaby', 2); q.back.forEach((s, i) => queue.push([c.time + 0.4 + i * 3.4, s])) } }; c.interactables.add(it); answer = { it, k, until: c.time + 13 }
  }
  if (queue.length && c.time > queue[0][0]) say(b, queue.shift()![1])
}
const queue: [number, string][] = []
const CAST: [string, number, number][] = [['bettony', 16.4, -1.5], ['dorrit', 17.5, -0.6], ['wick', 17.2, 1.7]]
/** They have heard the two of you coming. */
function gather() { if (L().met) return; L().met = true; CAST.forEach(([id, x, z], i) => { const b = body(id), s = B(x, z, -Math.PI / 2), f = B(33 + i * 1.4, 0); if (b.busy === 'talk') return; b.busy = 'shop'; b.inside = false; b.pos.set(f.x, ground(f.x, f.z), f.z); send(b, s) }) }
async function arrive(b: Body) {
  busy = true; unanswer(); queue.length = 0; const s = body('sable'), g = B(15.4, 0.7, -Math.PI / 2); if (Math.hypot(s.pos.x - g.x, s.pos.z - g.z) > 1.2) s.pos.set(g.x, ground(g.x, g.z), g.z); s.path = []; s.busy = 'shop'
  for (const [id, x, z] of CAST) { const q = body(id), p = B(x, z); q.busy = 'shop'; q.inside = false; q.path = []; q.there = true; q.pos.set(p.x, c.spaces.world.groundAt(p.x, p.z), p.z); q.yaw = Math.atan2(b.pos.x - p.x, b.pos.z - p.z) }
  const p = B(11.2, -0.2); if (near(b.pos.x, b.pos.z) < 2) c.player.teleport(p.x, p.z, Math.PI / 2)
  try { await scene([b, s], HOME(you()), ['Goodnight, Barnaby.', 'Any time.']) } finally {
    L().home = true; b.pace = undefined; weather.mist = 0; valley.mend('lost'); for (const k of ['barnaby', 'sable', 'bettony', 'dorrit', 'wick', 'osric']) warm(k, 6); c.save.write(); s.busy = 'shop'; b.busy = 'shop'; willing.delete(b); send(b, { ...b.v.home }); send(s, { x: b.v.home.x + 1.2, z: b.v.home.z + 0.6, yaw: 0 }); homeward = c.time + 60; for (const [id] of CAST) release(c, body(id)); busy = false }
}
let homeward = 0
export function lostTick(dt: number) {
  const on = searching(), b = him(); t += dt
  if (homeward && (c.time > homeward || c.clock.hour > 2 && c.clock.hour < 12)) { homeward = 0; for (const k of ['barnaby', 'sable']) release(c, body(k)) }
  if (on !== was) {
    was = on; if (on) { did('searching'); if (!person('barnaby').met) { person('barnaby').met = true; person('barnaby').metDay = Math.floor(c.clock.day); registerMet() } const l = L(); b.inside = false; b.seated = 0; b.path = []; const p = l.found && l.x !== undefined ? { x: l.x, z: l.z! } : TREE; b.pos.set(p.x, ground(p.x, p.z), p.z); b.yaw = SEAT.yaw; b.there = !l.found; b.dest = SEAT; b.busy = 'shop'; if (!l.found) willing.add(b); sat = false }
    else { weather.mist = 0; c.audio.scene(null) }
    song = ''; followed = false
  }
  scenery(on, dt); if (!on || busy) return
  if (!followed && leads.get('lost')?.unread === false) { followed = true; leads.propose('lost', true) } // the moonstone can wait
  weather.mist = 1; if (b.busy !== 'talk') b.busy = 'shop'; const l = L(), want = l.found ? 'none' : 'lost'; if (want !== song) { song = want; c.audio.scene(l.found ? null : 'lost') }
  if (c.clock.hour > 21.9 && c.clock.hour < 22.3) c.clock.hour = 21.9 // the evening waits
  if (!l.found) {
    if (b.rig && !sat && b.busy !== 'talk') { b.rig.sit?.(true); sat = true } const d = near(b.pos.x, b.pos.z)
    if (d < 62 && d > 4 && quiet() && (call -= dt) < 0) { call = 11; const text = VOICE[voice++ % VOICE.length], q = c.player.position, k = Math.min(1, 7 / d); bubble(c, 'far', () => V(q.x + (b.pos.x - q.x) * k, q.y + 1.5, q.z + (b.pos.z - q.z) * k), text, 5); c.audio.babble(77, text) }
    return
  }
  if (b.busy === 'talk') return; willing.delete(b); if (sat) { sat = false; b.rig?.sit?.(false); b.there = false; b.path = [] }
  walkOn(b, dt); if (away(b.pos) < 42) gather()
  if (b.there && near(b.pos.x, b.pos.z) < 12 && quiet()) void arrive(b)
}
let sat = false, song = '', followed = false
/** The light you carry, the pages, and the lamps of those who have come out. Written once a frame into one small cloud of glows. */
const WARM = [1, 0.62, 0.28] as const
function scenery(on: boolean, dt: number) {
  const inWorld = c.space.id === 'world', p = c.player.position, open = on && inWorld, night = c.uniforms.uNight.value as number, done = !!steps?.visible && inWorld && night > 0.05; halo.mesh.visible = open || done; if (!halo.mesh.visible) { if (hand) hand.visible = false; sheets.forEach(s => { s.visible = false }); return }
  if (open && !hand) { hand = lantern(1.15); hand.name = 'shop:lantern'; c.spaces.world.scene.add(hand); const kit = new Kit(735); kit.rod([V(0, 0.02, 0), V(-0.16, 0.05, -0.04), V(-0.3, -0.12, -0.1)], 0.012, '#6d5038', wood()); hand.add(kit.build()); sheets = SHEETS.map((q, i) => show(sheetOn(i), q.x, q.z, i === 1 ? -0.305 : i ? 2.1 * i : 0.6) as THREE.Group); sheets[1].position.y = ROPE - 0.17 - SHEETY[1]; sheets.forEach((s, i) => places[i].copy(s.position)) }
  sheets.forEach((s, i) => { s.visible = open && !L().pages.includes(i); if (s.visible && i && i < 3) { const m = s.getObjectByName('sheet')!; if (i > 1) m.rotation.y = Math.sin(t * 2.1 + i) * 0.5 + Math.sin(t * 5.3) * 0.12; m.rotation.x = (i > 1 ? 0.2 : 0) + Math.sin(t * 3.1 + i) * 0.14 } }); if (hand) hand.visible = open
  let n = 0; if (open && hand) {
    const y = c.player.yaw, r = c.player.look.size ?? 1, x = p.x + (Math.sin(y) * 0.34 - Math.cos(y) * 0.36) * r, z = p.z + (Math.cos(y) * 0.34 + Math.sin(y) * 0.36) * r; hand.position.set(x, p.y + 0.74 * r, z); hand.rotation.set(Math.sin(t * 3.4) * 0.09, y, Math.sin(t * 2.6) * 0.09); const f = 0.92 + 0.08 * Math.sin(t * 9); halo.set(n++, x, hand.position.y - 0.17, z, 0.85, WARM, 0.55 * f)
    const last = atmos[38]; if (last > 0) { const o = (10 + last - 1) * 4; atmos[o] = x; atmos[o + 1] = hand.position.y; atmos[o + 2] = z; atmos[o + 3] = (talking() ? 0.42 : 0.95) * f } // the faintest of the lamps world counts gives up its place
    SHEETS.forEach((q, i) => { if (!L().pages.includes(i)) halo.set(n++, q.x, places[i].y + (i ? SHEETY[i] : 0.35), q.z, 0.5, WARM, 0.2 + 0.06 * Math.sin(t * 2 + i)) })
    if (L().met) for (const [id] of CAST) { const b = body(id); halo.set(n++, b.pos.x, b.pos.y + 0.7, b.pos.z, 0.7, WARM, 0.5) }
  } else if (done && steps) for (const l of steps.children) halo.set(n++, l.position.x, l.position.y - 0.24, l.position.z, 0.9, WARM, 0.6 * night)
  while (n < 10) halo.set(n++, 0, -50, 0, 0, WARM, 0); halo.flush(); void dt
}
/** May it be tonight? Once the little bridge is there to be walked home over, and something else is mended. */
export const lostDue = () => valley.has('footbridge') && (valley.has('wheel') || valley.has('fountain')) && c.clock.day >= 4 && c.clock.hour >= 17.6 && c.clock.hour < 20.8 && !valley.has('lost')
export const lostTest = { SHEETS, find, ROAD, state: () => ({ ...L(), busy, talkLeft: queue.length, answer: !!answer }), answer: () => answer?.it.interact() }
