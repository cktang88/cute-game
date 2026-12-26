/**
 * The beach fire above the Long Flats' west end: three pieces of driftwood, four logs, a stick each. Turn what is on the stick until it is gold all round.
 * It cannot go wrong: pale is pale, dark is dark, and somebody likes it that way. From dusk two neighbours come and sit; whoever is given something tells you a thing they have told nobody.
 */
import * as THREE from 'three'
import type { Carry, Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { quiet } from '../core/interact.ts'
import { settings } from '../core/settings.ts'
import { Batch, Place } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { bar } from '../play/bar.ts'
import { arrive, bodies, type Body, needed, release, spot, stopAt } from '../shop/folk.ts'
import { clearGround } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { heightAt } from '../world/layout.ts'
import { wideReady } from '../world/wide/ground.ts'
import { kindOf } from './kinds.ts'
import { glow, lend } from './strand.ts'

export const FIRE = { x: -222, z: 590 }
type Food = 'mallow' | 'apple' | 'fish'
const NAME: Record<Food, string> = { mallow: 'a marshmallow', apple: 'an apple', fish: 'a fish in a leaf' }, RAW: Record<Food, string> = { mallow: '#fff6ea', apple: '#d2453c', fish: '#6f9f4a' }, GOLD: Record<Food, string> = { mallow: '#e2a250', apple: '#b8642c', fish: '#b0a044' }, DARK: Record<Food, string> = { mallow: '#6e4426', apple: '#6a3420', fish: '#5c5a2c' }
/** Told once each, by whoever has been given something from the fire. */
const TELLS: Record<string, string> = {
  tilly: 'I count the stars and stop at a hundred. I say that it is enough. I have always wondered about a hundred and one.',
  osric: 'One has a speech ready for occasions such as this. One finds that one would rather just sit.',
  bettony: 'I came down here the night I opened the shop, pet, and shouted my own name at the sea. It didn\'t mind.',
  nettle: 'I can whistle. Nobody knows. I am only saying it because the fire is louder than I am.',
  fennimore: 'I have told people that I once crossed this bay in a storm, my dear. It was drizzle. I was very frightened, all the same.',
  dorrit: 'I sat still for nine minutes just now, did you see, nine, that\'s a record, don\'t tell anyone, they\'ll expect it.',
  marlow: 'Same sea as when I was small. Took me a while to be glad of that.',
  barnaby: 'I, um. I practised coming here. In my head. It was shorter in my head. I like this one better.',
  isolde: 'I danced on this sand once, when nobody was looking. I was looking. It was good.',
  sable: 'I let him win on Thursdays. It is not in the minutes, and I would ask you to leave it out of them.',
  wick: 'I was going to say, the light on the water, it\'s. No, that\'s it. That\'s all of it.',
}
const T = { until: -1, laid: true, golds: 0, told: [] as string[] }, S = { on: false, t: 9, food: null as Food | null, next: 'mallow' as Food, turn: 0, spin: 0, low: 0.35, done: null as { food: Food; mean: number; even: number } | null, busy: false }, N = 16, brown = new Float32Array(N)
const cl = THREE.MathUtils.clamp, V = () => new THREE.Vector3(), hl = V(), hr = V(), tip = V(), q0 = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), D = V(), c0 = new THREE.Color(), c1 = new THREE.Color(), c2 = new THREE.Color(), at = V()
const now = (c: Ctx) => c.clock.day * 24 + c.clock.hour, lit = (c: Ctx) => now(c) < T.until, fishIn = (c: Ctx) => c.inventory.all().filter(i => /^fish-/.test(i.id)).map(i => i.id).filter(id => { try { return kindOf(id).rarity < 2 && c.items.get(id).category === 'fish' } catch { return false } }).sort((a, b) => c.items.get(a).value - c.items.get(b).value)[0]
const have = (c: Ctx, f: Food) => f === 'mallow' || (f === 'apple' ? c.inventory.count('apple') > 0 : !!fishIn(c))
let hot: THREE.Vector3, ground = 0, food: THREE.Mesh, stick: THREE.Mesh, flames: ReturnType<typeof glow>[] = [], embers: THREE.Mesh, halo: ReturnType<typeof glow>, wood: THREE.Mesh, guests: Body[] = [], came = -1, crack = 2
const free = (b: Body) => !b.busy && !needed.has(b.v.id) && !!TELLS[b.v.id]
export const fireTest = { S, T, brown, get guests() { return guests }, lit }

/** A soft drum of a shape whose colour is written round it. */
function shape() { const g = new THREE.SphereGeometry(0.1, 32, 18); g.rotateX(Math.PI / 2); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })) }
function dress(f: Food) { const p = food.geometry.attributes.position, K = f === 'mallow' ? [1, 1, 1.15, 0.45] : f === 'apple' ? [1.15, 1.15, 1.05, 0.85] : [1.1, 0.72, 2, 0.7]; const s = new THREE.SphereGeometry(0.1, 32, 18).rotateX(Math.PI / 2).attributes.position; for (let i = 0; i < p.count; i++) { let x = s.getX(i) / 0.1, y = s.getY(i) / 0.1, z = s.getZ(i) / 0.1; const e = K[3], sq = (v: number) => Math.sign(v) * Math.abs(v) ** e; z = sq(z); const r = Math.hypot(x, y), R = r ? r ** (f === 'mallow' ? 0.45 : 1) / r : 0; x *= R; y *= R; p.setXYZ(i, x * K[0] * 0.1, y * K[1] * 0.1, z * K[2] * 0.1) } p.needsUpdate = true; food.geometry.computeVertexNormals(); paint(f) }
function paint(f: Food) { const p = food.geometry.attributes.position, c = food.geometry.attributes.color; for (let i = 0; i < p.count; i++) { const a = (Math.atan2(p.getX(i), -p.getY(i)) / 6.2832 + 1) % 1 * N, k = Math.floor(a) % N, b = brown[k] + (brown[(k + 1) % N] - brown[k]) * (a - Math.floor(a)); c0.set(RAW[f]); c1.set(GOLD[f]); c2.set(DARK[f]); if (b < 0.6) c0.lerp(c1, cl(b / 0.6, 0, 1)); else c0.copy(c1).lerp(c2, cl((b - 0.75) / 0.5, 0, 1)); if (f === 'fish' && Math.abs(Math.abs(p.getZ(i)) - 0.09) < 0.012) c0.set('#e8dcb0'); c.setXYZ(i, c0.r, c0.g, c0.b) } c.needsUpdate = true }

/** Yours, and one either side across the fire, so that faces are seen over the flames. */
const ROUND = [Math.PI, 0.98, -0.8]
const seatAt = (i: number) => { const a = ROUND[i], x = FIRE.x + Math.sin(a) * 1.75, z = FIRE.z + Math.cos(a) * 1.75; return { x, z, yaw: a + Math.PI } }
function invite(ctx: Ctx) { came = ctx.clock.day; const l = bodies.filter(free); for (let i = 0; i < 2 && l.length; i++) { const b = l.splice((ctx.clock.day * 5 + i * 3) % l.length, 1)[0], q = seatAt(i + 1), e = { x: FIRE.x + 13 + i * 2, z: FIRE.z - 17 + i * 1.5 }; arrive(ctx, b, { ...e, yaw: 0 }); b.busy = 'cafe'; b.inside = false; b.there = false; b.dest = { ...q, seat: 0.015 /* the log itself is ground to them */ }; b.path = [[FIRE.x + (i ? -3.4 : 3.4), FIRE.z - 1.6], [FIRE.x + (i ? -3.3 : 3.3), FIRE.z + 1.4], [q.x, q.z]]; guests.push(b) } }
function home(ctx: Ctx) { for (const b of guests) { b.busy = null; release(ctx, b); b.stop = stopAt(b.v, ctx.clock.hour); arrive(ctx, b, spot(b.v, b.stop.at)) } guests = [] }
const sits = () => guests.find(b => b.there && b.busy === 'cafe')

function finish(ctx: Ctx) {
  const f = S.food!; let m = 0, lo = 9, hi = 0; for (const b of brown) { m += b / N; lo = Math.min(lo, b); hi = Math.max(hi, b) } S.done = { food: f, mean: m, even: hi - lo }; S.food = null; const gold = m > 0.42 && m < 0.95 && hi - lo < 0.5; if (gold) T.golds++; ctx.audio.play(gold ? 'done' : 'pick', { volume: 0.6 })
  ctx.ui.toast(gold ? 'Gold all the way round. One should be allowed to frame it.' : m < 0.2 ? 'Warm, at least. It has seen the fire.' : hi - lo >= 0.5 ? 'Gold on one side, and undecided on the other.' : m >= 0.95 ? 'Dark, and crisp, and tasting of evening. Some ask for it like that.' : 'Pale gold. A careful piece of work.', { kind: gold ? 'good' : 'info' })
}
async function give(ctx: Ctx) { const b = sits(); if (!S.done || S.busy) return; S.busy = true; const d = S.done; S.done = null; food.visible = false; try { if (b) { b.look = V().copy(ctx.player.position).setY(ctx.player.position.y + 0.8); void b.rig?.act('eat'); b.rig?.mood('happy'); const id = b.v.id, first = !T.told.includes(id); if (first) T.told.push(id); ctx.audio.play('pick', { at: b.pos }); const l = first ? TELLS[id] : d.food === 'mallow' ? 'Another? I was hoping that you would think I looked cold.' : 'That is the best thing that has happened to me since the last one.'; await ctx.ui.dialogue([{ who: b.v.name, text: l, mood: 'happy' }]); b.look = null } else { ctx.audio.play('pick', { volume: 0.4 }); ctx.ui.toast(d.food === 'fish' ? 'Out of its leaf, golden, with a little salt from the air. All of it is gone at once.' : d.food === 'apple' ? 'Hot, sweet, and a little on your chin.' : 'It is gone before it has properly arrived.', { kind: 'info' }) } ctx.save.write() } finally { S.busy = false } }
function put(ctx: Ctx) { const f = have(ctx, S.next) ? S.next : 'mallow'; if (f === 'apple') ctx.inventory.remove('apple', 1); if (f === 'fish') ctx.inventory.remove(fishIn(ctx)!, 1); S.food = f; S.next = f; S.turn = 0; S.spin = 0; brown.fill(0); dress(f); food.visible = true; ctx.audio.play('rustle', { volume: 0.4 }) }
const cycle = (ctx: Ctx) => { const l = (['mallow', 'apple', 'fish'] as Food[]).filter(f => have(ctx, f)); return l[(l.indexOf(S.next) + 1) % l.length] }

function sit(ctx: Ctx) {
  const q = seatAt(0), p0 = V().set(q.x, ground + 0.36, q.z), F = V().set(Math.sin(q.yaw), 0, Math.cos(q.yaw)), R = V().set(F.z, 0, -F.x); S.on = true; S.t = 0; quiet.hides = () => true; if (!have(ctx, S.next)) S.next = 'mallow'
  const view = q.yaw + Math.PI + 0.5; ctx.cam.yaw = view; let cook = 0
  const c: Carry = { sit: true, eye: { at: V().set(FIRE.x - F.x * 0.75, ground + 0.62, FIRE.z - F.z * 0.75), dist: 3.7, pitch: 0.24, yaw: view, always: true }, off() { S.on = false; S.t = 0; if (S.food) S.food = null; S.done = null; food.visible = stick.visible = false; bar(ctx, null); quiet.hides = null }, at(dt, p) {
    S.t += dt; p.copy(p0); const I = ctx.input, ok = !I.locked && !ctx.ui.openPanel && !S.busy && S.t > 0.4, x = ok ? I.move.x : 0, y = ok ? I.move.y : 0
    if (S.food) { S.spin += ((settings.easyFishing ? 1.1 : x * 2.6) - S.spin) * (1 - Math.exp(-dt * 7)); S.turn += S.spin * dt; S.low = cl(S.low + y * dt * 0.7, 0, 1); const heat = 0.045 + 0.11 * S.low; for (let i = 0; i < N; i++) { const a = i / N * 6.2832 + S.turn; brown[i] = Math.min(1.25, brown[i] + dt * heat * (0.12 + 0.88 * Math.max(0, Math.cos(a)))) } if ((cook -= dt) < 0) { cook = 0.12; paint(S.food) } }
    const show = S.done ? 1 : 0; tip.set(FIRE.x, 0, FIRE.z).addScaledVector(F, show ? -0.78 : -0.16).addScaledVector(R, show ? -0.05 : 0); tip.y = ground + (show ? 1.0 : 0.98 - 0.36 * S.low); hr.copy(p0).addScaledVector(F, 0.36).addScaledVector(R, -0.1); hr.y += 0.3; hl.copy(hr).lerp(tip, 0.1).addScaledVector(R, 0.05); D.copy(tip).sub(hr); const l = D.length(); D.divideScalar(l); q0.setFromUnitVectors(Z, D); stick.visible = true; stick.position.copy(hr).addScaledVector(D, -0.16); stick.quaternion.copy(q0); stick.scale.set(1, 1, l + 0.24); food.position.copy(tip); food.quaternion.copy(q0).multiply(q1.setFromAxisAngle(Z, S.turn)); food.visible = !!S.food || !!S.done; c.hands = [hl, hr]
    const g = sits(); bar(ctx, S.food ? [{ a: 'interact', label: 'Take it off' }, { a: 'jump', label: 'Get up' }] : S.done ? [{ a: 'interact', label: g ? `Give it to ${g.v.name}` : 'Eat it' }, ...(g ? [{ a: 'secondary', label: 'Eat it' } as const] : []), { a: 'jump', label: 'Get up' }] : [{ a: 'interact', label: `Toast ${NAME[S.next]}` }, ...(cycle(ctx) !== S.next ? [{ a: 'secondary', label: `Take ${NAME[cycle(ctx)]} instead` } as const] : []), { a: 'jump', label: 'Get up' }], S.food ? 'turn it, nearer or further' : '')
    if (ok && I.pressed('jump')) { ctx.player.carry(null); ctx.player.teleport(p0.x - F.x * 1.1, p0.z - F.z * 1.1, q.yaw); return q.yaw }
    if (ok && I.pressed('interact')) { if (S.food) finish(ctx); else if (S.done) void give(ctx); else put(ctx) } else if (ok && I.pressed('secondary')) { if (S.done && g) { S.done = null; ctx.audio.play('pick', { volume: 0.4 }); ctx.ui.toast('It is gone before it has properly arrived.', { kind: 'info' }) } else if (!S.food && !S.done) S.next = cycle(ctx) }
    return q.yaw
  } }
  ctx.player.carry(c)
}
const q1 = new THREE.Quaternion()

export function setupFire(ctx: Ctx) {
  if (!wideReady()) return; ground = heightAt(FIRE.x, FIRE.z); const p = new Place(ctx, 'beach-fire', FIRE.x, FIRE.z, 9300, 300, 90), b = p.b; p.gestures = false; clearGround(FIRE.x, FIRE.z, 4.2); removeShrubs(FIRE.x, FIRE.z, 6); const G = (x: number, z: number) => p.h(x, z)
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + 0.1; b.use('stone', ['#a9a79c', '#bdb8a8', '#8f9290'][i % 3], { rough: 0.9, moss: 0 }); b.blob(0.15 + b.r() * 0.05, 0.11, 0.13, Math.sin(a) * 0.62, G(Math.sin(a) * 0.62, Math.cos(a) * 0.62) + 0.05, Math.cos(a) * 0.62, { d: 7, amp: 0.06, ry: a }) } p.solo(0, 0, 0.62, ground - 1, ground + 0.5)
  for (let i = 0; i < 3; i++) { const a = ROUND[i], x = Math.sin(a) * 1.82, z = Math.cos(a) * 1.82, y = G(x, z), dx = Math.cos(a) * 0.75, dz = -Math.sin(a) * 0.75; b.use('bark', ['#b3a48a', '#a39378', '#beb096', '#a89a80'][i], { rough: 0.9, moss: 0 }); b.tube([[x - dx, y + 0.17, z - dz], [x, y + 0.2, z], [x + dx, y + 0.17, z + dz]], 0.19, 12); if (i) p.wall(x, z, 0.75, 0.18, a, y - 1, y + 0.36) }
  { const x = -1.5, z = -2.5, y = G(x, z); b.use('metal', '#c8492f', { rough: 0.4 }); b.lathe([[0, 0], [0.17, 0], [0.17, 0.26], [0.18, 0.27], [0.15, 0.3], [0, 0.31]], x, y, z, 18); b.use('plain', '#fff6ea'); b.box(0.2, 0.12, 0.012, x, y + 0.14, z + 0.17); for (let i = 0; i < 5; i++) { b.use('wood', '#b7a88e'); b.beam([1.5 + i * 0.05, y + 0.02, -2.2], [1.62 + i * 0.03, y + 1.1, -2.9 + i * 0.05], 0.025, 0.025) } } p.finish()
  const w = new Batch(9301); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3, r = 0.34; w.use('bark', ['#9d8f78', '#b3a48a', '#8a7b64'][i % 3], { rough: 0.95, moss: 0 }); w.beam([Math.sin(a) * r, 0.03, Math.cos(a) * r], [-Math.sin(a) * 0.06, 0.46, -Math.cos(a) * 0.06], 0.075, 0.075) } wood = w.mesh(uber); wood.position.set(FIRE.x, ground, FIRE.z); wood.userData.lod = false
  const e = new Batch(9302); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.06 + (i % 5) * 0.07; e.use('glow', i % 3 ? '#ff7a2a' : '#ffb04a', { em: 1.3 }); e.blob(0.07, 0.05, 0.07, Math.sin(a) * r, 0.05, Math.cos(a) * r, { d: 4, amp: 0.15 }) } embers = e.mesh(uber); embers.position.copy(wood.position); embers.userData.lod = false
  for (let i = 0; i < 11; i++) flames.push(glow(['#ff6a1f', '#ff9a35', '#ffd070'][i % 3], 0.2)); halo = glow('#ff8a3a', 1.9); halo.position.set(FIRE.x, ground + 0.5, FIRE.z); hot = V().set(FIRE.x, ground + 0.8, FIRE.z)
  food = shape(); food.castShadow = true; food.visible = false; const s = new THREE.CylinderGeometry(0.013, 0.02, 1, 7).translate(0, 0.5, 0).rotateX(Math.PI / 2); stick = new THREE.Mesh(s, new THREE.MeshStandardMaterial({ color: '#8d7a5e', roughness: 0.85 })); stick.visible = false; for (const o of [food, stick]) { o.userData.lod = false; o.frustumCulled = false } ctx.spaces.world.scene.add(wood, embers, halo, food, stick, ...flames)
  at.set(FIRE.x, ground + 0.4, FIRE.z - 1.5)
  ctx.interactables.add({ space: 'world', position: at, radius: 2.6, priority: 1, prompt: () => S.on || S.t < 0.5 ? null : lit(ctx) ? 'Sit by the fire' : T.laid ? 'Light the fire' : ctx.inventory.count('driftwood') >= 3 ? 'Lay three pieces of driftwood' : 'It wants three pieces of driftwood', tells: () => !lit(ctx) && !T.laid && ctx.inventory.count('driftwood') < 3, interact: () => {
    if (lit(ctx)) return sit(ctx); if (!T.laid) { if (ctx.inventory.count('driftwood') < 3) return; void ctx.player.act('place', at).then(() => { if (T.laid || !ctx.inventory.remove('driftwood', 3)) return; T.laid = true; ctx.audio.play('step-wood', { at }) }); return }
    void ctx.player.act('place', at).then(() => { if (!T.laid) return; T.laid = false; T.until = now(ctx) + 9; came = -1; ctx.audio.play('crust', { at }); ctx.save.write() }) } })
  ctx.save.slice<typeof T>('beachfire', { save: () => T, load: d => { if (typeof d.until === 'number') T.until = d.until; if (typeof d.laid === 'boolean') T.laid = d.laid; if (typeof d.golds === 'number') T.golds = d.golds; if (Array.isArray(d.told)) T.told = d.told.filter(k => k in TELLS) } })
  dev({ group: 'Fishing', label: 'The beach fire', find: 'strand marshmallow toast stick driftwood saltings neighbours dusk', state: () => lit(ctx) ? 'burning' : T.laid ? 'laid' : 'cold', actions: { Go: () => ctx.player.teleport(FIRE.x, FIRE.z - 2.9), Light: () => { T.laid = false; T.until = now(ctx) + 9; came = -1 }, Lay: () => { T.laid = true; T.until = -1 } } })
}
export function fireTick(ctx: Ctx, dt: number) {
  if (!halo) return; S.t += dt; const P = ctx.player.position, d = Math.hypot(P.x - FIRE.x, P.z - FIRE.z), out = ctx.space.id === 'world', on = lit(ctx), h = ctx.clock.hour, eve = h >= 18 && h < 23
  if (guests.length && (!out || d > 90 || !on || !eve) && !S.busy) home(ctx); if (on && eve && out && d < 40 && !guests.length && came !== ctx.clock.day) invite(ctx)
  wood.visible = T.laid || on; const near = out && d < 220; embers.visible = on && near; halo.visible = on && near; lend(on && out && d < 60 ? hot : null, settings.reducedMotion ? 13 : 13 + 1.6 * Math.sin(ctx.time * 9) + 1.2 * Math.sin(ctx.time * 14.3)); const n = ctx.clock.night; halo.glass.opacity = 0.16 + 0.3 * n
  const t = settings.reducedMotion ? 0 : ctx.time; for (let i = 0; i < flames.length; i++) { const f = flames[i]; f.visible = on && near; if (!f.visible) continue; const k = (t * (0.7 + (i % 4) * 0.12) + i * 0.29) % 1, a = i * 2.4 + t * 0.4, r = 0.2 * (1 - k) * ((i % 3) / 2 * 0.8 + 0.2); f.position.set(FIRE.x + Math.sin(a) * r, ground + 0.1 + k * 0.72, FIRE.z + Math.cos(a) * r); f.scale.set(1.25 - k, (1.25 - k) * 1.7, 1); f.glass.opacity = 0.95 * Math.sin(Math.PI * Math.min(1, k * 0.9 + 0.12)) }
  if (on && out && d < 14 && (crack -= dt) < 0) { crack = 1.6 + Math.random() * 3; ctx.audio.play('crust', { at, volume: 0.22, pitch: 0.7 + Math.random() * 0.4 }) }
}
