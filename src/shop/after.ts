/** The evenings once the story is told: each night somebody is standing by the stall with one thing they would like made, and every one you make hangs a lantern over it. Also the two late things from Nettle's catalogue. */
import { gone } from './collection.ts'
import * as THREE from 'three'
import type { Collider, Ctx, Interactable } from '../core/types.ts'
import { heightAt } from '../world/layout.ts'
import { bubble, hush } from './bubble.ts'
import { eveningOn, music, STAND } from './evening.ts'
import { bodies, body, release, send, type Body } from './folk.ts'
import { GEM_INFO, decode, type Piece } from './jewelry/spec.ts'
import { uniforms } from '../core/uniforms.ts'
import { iron, Kit, paper, T, V, wood } from './kit.ts'
import { letter } from './opening.ts'
import type { Say } from './people/types.ts'
import { afford, person, rolling, S, searching, warm } from './state.ts'
import { easy, converse, orders, specials, speak, wearIt, type Last } from './talk.ts'
import { STALL } from './trade.ts'

interface Call { ask: Say[]; /** what your notes say */ note: string; ok(p: Piece): boolean; yes: Say[]; /** who ends up wearing it, if not them */ to?: string }
const only = (p: Piece, ...g: string[]) => p.stones.every(s => g.includes(s))
/** In the order they come. Each can be answered with several quite different pieces. */
export const CALLS: Record<string, Call> = {
  tilly: { ask: ['I would like earrings. I have not had any before.', 'They must not catch on a sack.'], note: 'Earrings for Tilly that will not catch on a sack. Plain, or with the stone in a rim.', ok: p => p.form === 'earrings' && (p.detail === 'plain' || p.setting === 'rim'), yes: ['They do not catch. I have tried it on my sleeve.', 'I can hear them when I turn my head. I am going to turn it some more.'] },
  osric: { ask: ['I hesitate to ask. I look at the lake before I light the lamps, and there is a blue in it that stays for about four minutes.', 'I wondered whether one might have it for longer.'], note: 'Something for Osric in aquamarine, the blue of the lake before the lamps are lit.', ok: p => p.stones[0] === 'aquamarine', yes: ['That is the one. That is about the third minute.', 'Do forgive me, I am going to stand here with it. You need not wait.'] },
  nettle: { ask: ['I want something gold. I know what I\'ve said about gold.', 'Small. One stone. And you\'re to charge me properly.'], note: 'Something in gold for Nettle, with a single stone. She has asked to be charged properly.', ok: p => p.metal === 'gold' && p.stones.length === 1, yes: ['What do I owe you? No. The real number.', 'My gran would\'ve bitten it. I\'m only having a look.'] },
  marlow: { ask: ['There\'s a new boat. Well. There\'s some planks.', 'You\'re meant to hang a thing in the bow, for luck. I don\'t hold with it. Only I\'ve been lying awake.'], note: 'Something lucky for the bow of Marlow\'s boat: a longevity lock, a knot, a gourd or a peace ring.', ok: p => p.form === 'lock' || p.detail === 'knot' || !!p.cuts?.some(c => c === 'peace' || c === 'gourd'), yes: ['Mm. That\'ll go in the bow.', 'Which side does it hang? Not that it matters. Which side, though?'] },
  bettony: { ask: ['I had a brooch off my mother, pet, amber, and it went down that well, and I\'ve never told a soul but the well.', 'I don\'t want the same one again. I\'d only go looking for the scratch.'], note: 'An amber brooch for Bettony, and not like her mother\'s.', ok: p => p.form === 'brooch' && p.stones.includes('amber'), yes: ['Oh, look at that. It\'s nothing like it.', 'Come here and pin it on me, pet, my hands have gone silly. There. Now, have you had your supper?'] },
  barnaby: { ask: ['Is there a sort that doesn\'t mind getting wet? In, um. In hot water. For quite a long time.', 'I thought if I had it on when people came up to the pools, it\'d look as if I was expecting them.'], note: 'Something for Barnaby that does not mind hot water. Gold, or jade.', ok: p => p.metal === 'gold' || only(p, 'jade'), yes: ['Oh, it\'s warm already. It was cold when you gave it me, and now it\'s, um. It\'s the same as me.', 'You could come up tomorrow. I\'d be expecting you.'] },
  dorrit: { ask: ['I\'ve got a day off. A whole one, nobody\'s written to anybody.', 'I\'m going back to the sea, and last time I got home and I couldn\'t tell anybody what it was like. Could you make one that goes like that? With your hand, look. Like that.'], note: 'Something for Dorrit that goes the way the sea goes. She did it with her hand. A wave.', ok: p => p.detail === 'wave', yes: ['That\'s it. That\'s how it goes. It comes right up, and then it sort of thinks about it.', 'I\'m taking it with me, so I can hold it up next to the real one.'] },
  fennimore: { ask: ['It isn\'t for me, my dear. It\'s for somebody who has a birthday coming and thinks that I don\'t know.', 'Silver, I think, and nothing clever. She\'ll put it straight on the scales.'], note: 'Something in silver from Fennimore, for somebody who will weigh it. Plain or leaf, one stone.', ok: p => p.metal === 'silver' && p.stones.length === 1 && ['plain', 'leaf'].includes(p.detail), to: 'nettle', yes: ['Oh, that\'s just right. She\'ll say, what\'s this, and I\'ll say, only something I couldn\'t shift.', 'I\'ve been practising in the glass. I can\'t get to the end of it with a straight face.'] },
  isolde: { ask: ['Wick wishes to learn to dance. He asked Tilly, and not me, because he is frightened of me. That is sensible.', 'I shall go and watch. I need something that stays in when I shake my head.'], note: 'Something that will stay in Isolde\'s fur when she shakes her head. A hairpin.', ok: p => p.form === 'hairpin', yes: ['I have shaken my head at you for a full minute and it has not moved.', 'happy|Now I shall go and watch him count. I shall say nothing at all until the second turn.'] },
  sable: { ask: ['I have a gavel. It has been put to me that it frightens Barnaby.', 'I should prefer to wear something, and have people look at that. It must be large, and it must not be cheerful.'], note: 'Something for Sable to wear in court in place of a gavel. Three stones, and none of them pink or orange.', ok: p => p.stones.length === 3 && !p.stones.some(g => ['quartz', 'amber', 'sunopal'].includes(g)), yes: ['One cannot look at that and go on talking. I have just tried.', 'Nettle may have the gavel. She has asked twice what it weighs.'] },
  wick: { ask: ['I danced, at the, on the green, and nothing broke. I keep going back over it, and nothing did.', 'Could you make me one with a bit that swings? And it\'s meant to. So I can watch it go and not, you know. Hold it.'], note: 'Something for Wick with a part that swings and is meant to. A hairpin, a pair of earrings, or a tassel.', ok: p => ['hairpin', 'earrings'].includes(p.form) || p.detail === 'knot', yes: ['It\'s swinging. It\'s fine. It\'s meant to do that.', 'I\'m going to put it on the shelf, and go in the other room, and it can just, it\'ll be swinging in there. And I\'ll be in the other room.'] },
}
const ORDER = Object.keys(CALLS), A = () => S.after, started = () => S.tale.done.includes('kettle'), today = (c: Ctx) => Math.floor(c.clock.day), late = (h: number) => h >= 17.8 && h < 22.6
/** Three things to make at once is plenty. */
const nextUp = () => A().open.length < 3 ? ORDER.find(k => !A().open.includes(k) && !A().done.includes(k)) : undefined
let c: Ctx, here: { b: Body; it: Interactable; said: boolean } | null = null
const SPOT = { x: STALL.x + 3.1, z: STALL.z + 2.6, yaw: 0.5 }
function leave() { if (!here) return; const { b, it } = here; here = null; c.interactables.delete(it); if (b.busy) release(c, b) }
function caller() {
  const k = nextUp(), h = c.clock.hour, due = !searching() && started() && !!k && A().day !== today(c) && S.tale.eve !== today(c) && late(h) && !eveningOn()
  if (here) { if (here.b.busy === 'talk') return; const p = c.player.position, d = Math.hypot(p.x - here.b.pos.x, p.z - here.b.pos.z); if (here.b.v.id !== k || !due && (d > 7 || h > 23 || h < 17 || eveningOn())) { leave(); return } // not while you are on your way over
    if (!here.said && here.b.there && d < 9 && c.space.id === 'world') { here.said = true; bubble(c, k!, () => body(k!).pos.clone().setY(body(k!).pos.y + (body(k!).rig?.height ?? 1) + 0.05), CATCH[k!], 5) } return }
  if (!due) return; const b = body(k!); if (b.busy) return; const p = c.player.position
  if (Math.hypot(b.pos.x - SPOT.x, b.pos.z - SPOT.z) > 34 && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) > 30) { const a = Math.atan2(b.pos.x - SPOT.x, b.pos.z - SPOT.z), r = Math.hypot(SPOT.x - p.x, SPOT.z - p.z) > 45 ? 0 : 26, x = SPOT.x + Math.sin(a) * r, z = SPOT.z + Math.cos(a) * r; b.pos.set(x, c.spaces.world.groundAt(x, z), z) } // the last stretch only: some of them live a long way off
  b.inside = false; b.busy = 'shop'; send(b, SPOT)
  const it: Interactable = { space: 'world', position: b.pos, radius: 2.4, priority: 3, prompt: () => b.busy === 'talk' ? null : `See what ${b.v.name} would like`, interact: () => { hush(b.v.id); void converse(c, b) } }; c.interactables.add(it); here = { b, it, said: false }
}
/** To catch your eye. */
const CATCH: Record<string, string> = { tilly: 'I came to see you.', osric: 'Good evening. Only if you are not busy.', nettle: 'Are you still open or aren\'t you?', marlow: 'Evening.', bettony: 'Have you got a minute, pet?', barnaby: 'Hello. Um. I can wait.', dorrit: 'There you are. I\'ve got four minutes.', fennimore: 'A word, my dear. A quiet one.', isolde: 'You are late. Come here.', sable: 'I have a matter to raise.', wick: 'Sorry, are you, is this a bad time?' }
async function ask(b: Body) { const k = b.v.id, C = CALLS[k]; await speak(c, b, C.ask); A().open.push(k); A().day = today(c); c.ui.toast(C.note, { title: `For ${b.v.name}`, icon: 'jewelry' }); leave(); c.save.write() }
async function given(b: Body, id: string): Promise<Last> {
  const k = b.v.id, C = CALLS[k], p = decode(id)!, to = C.to ?? k, pay = Math.min(150, c.items.get(id).value) + 60; A().open = A().open.filter(x => x !== k); A().done.push(k); A().lit.push(p.stones[0]); person(to).gifts.push(id); gone(id, to, pay); if (!C.to) wearIt(b, id)
  void b.rig?.act('cheer'); warm(k, 8); S.due = { petals: pay }; await speak(c, b, C.yes.slice(0, -1)); S.due = undefined; c.inventory.petals += pay; c.audio.play('coin'); if (C.to) wearIt(body(C.to), id)
  c.ui.toast(A().done.length < ORDER.length ? 'Somebody has hung a lantern over the stall.' : 'That is eleven lanterns over the stall.', { icon: 'home', kind: 'good' }); hang(); c.save.write(); return { line: C.yes[C.yes.length - 1], n: C.yes.length - 1 }
}

// ---------------------------------------------------------------- the string over the stall
const N = ORDER.length, glow = { value: 0 }; let line: THREE.Group | null = null, lamps: THREE.InstancedMesh | null = null
function hang() {
  if (!started()) { if (line) { line.removeFromParent(); line = null } return }
  const at = (i: number) => { const t = (i + 0.5) / N * 2 - 1; return V(t * 2.75, 2.62 - 0.34 * (1 - t * t), 2.02) }
  if (!line) {
    const k = new Kit(211), y = (x: number) => heightAt(STALL.x + x, STALL.z + 2.02) - heightAt(STALL.x, STALL.z + 0.5); for (const s of [-1, 1]) k.lathe([[0, 0], [0.05, 0], [0.042, 0.4], [0.035, 2.7], [0.05, 2.72], [0.03, 2.78], [0, 2.8]], '#7d5a3e', T(s * 2.86, y(s * 2.86), 2.02), wood(), 10)
    k.rod(Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return V(t * 2.84, 2.66 - 0.34 * (1 - t * t), 2.02) }), 0.007, '#4a4038', iron(), 5, 40); for (let i = 0; i < N; i++) { const q = at(i); k.add(iron(), new THREE.TorusGeometry(0.014, 0.004, 5, 10), '#4a4038', T(q.x, q.y + 0.03, q.z)) } line = k.build(); line.name = 'shop:string'
    const pr: THREE.Vector2[] = []; for (let i = 0; i <= 28; i++) { const e = i / 28 * 2 - 1, r = Math.sqrt(Math.max(0, 1 - e * e * 0.86)) * 0.115 * (1 - 0.05 * Math.abs(Math.sin(i / 28 * Math.PI * 7))); pr.push(new THREE.Vector2(r, e * 0.105)) }
    const m = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.uniforms.uGlow = glow; sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += (diffuseColor.rgb * diffuseColor.rgb * 0.85 + vec3(0.07, 0.035, 0.01)) * uGlow;') }
    lamps = new THREE.InstancedMesh(new THREE.LatheGeometry(pr, 18), m, N); lamps.castShadow = false; lamps.frustumCulled = false; line.add(lamps); line.position.set(STALL.x, heightAt(STALL.x, STALL.z + 0.5), STALL.z); line.traverse(o => { o.userData.noReflect = true }); c.spaces.world.scene.add(line)
  }
  const L = A().lit, M = new THREE.Matrix4(), order = Array.from({ length: N }, (_, i) => Math.floor(N / 2) + (i % 2 ? 1 : -1) * Math.ceil(i / 2)); lamps!.count = L.length; L.forEach((g, i) => { const q = at(order[i]); M.makeRotationY(i * 1.3).setPosition(q.x, q.y - 0.1, q.z); lamps!.setMatrixAt(i, M); lamps!.setColorAt(i, new THREE.Color(GEM_INFO[g].color).lerp(new THREE.Color('#fff1d6'), 0.12)) }); lamps!.instanceMatrix.needsUpdate = true; if (lamps!.instanceColor) lamps!.instanceColor.needsUpdate = true
}

// ---------------------------------------------------------------- what Nettle can send away for
export const CATALOGUE = [
  { id: 'gramophone', name: 'A gramophone', cost: 900, note: 'Second hand, with a horn. There is one record, with the same waltz on both sides. It would live on the green.' },
  { id: 'sign', name: 'A painted sign', cost: 600, note: 'The name of your stall in gold leaf, on a post. She would like you to check the spelling.' },
] as const
export const forSale = () => S.did.includes('evening') ? CATALOGUE.filter(x => S.got[x.id] === undefined) : []
export function sendFor(ctx: Ctx, id: string) { S.got[id] = Math.floor(ctx.clock.day) + 1; ctx.ui.toast('It will be here in the morning.', { icon: 'home' }) }
const CANDLES = 60
function buildGramophone() {
  const k = new Kit(311), w = '#8a5a34', brass = '#c99a45'; for (const [x, z] of [[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]]) k.rod([V(x * 1.1, 0, z * 1.1), V(x, 0.3, z), V(x, 0.62, z)], 0.02, w, wood(), 8)
  k.plank(0.62, 0.035, 0.52, w, T(0, 0.63, 0)); k.plank(0.44, 0.17, 0.4, '#6d3f2a', T(0, 0.735, 0), wood(), 0.3); k.plank(0.48, 0.025, 0.44, '#8a5a34', T(0, 0.83, 0), wood(), 0.4)
  k.lathe([[0, 0.845], [0.165, 0.845], [0.167, 0.852], [0.06, 0.855], [0, 0.855]], '#1f1a1c', undefined, iron(), 36); k.lathe([[0, 0.856], [0.055, 0.856], [0.055, 0.858], [0, 0.859]], '#b23a55', undefined, paper(), 24)
  k.rod([V(0.26, 0.74, 0.02), V(0.34, 0.74, 0.02), V(0.34, 0.66, 0.02), V(0.4, 0.66, 0.02)], 0.009, brass); k.rod([V(-0.14, 0.86, -0.19), V(-0.15, 1.0, -0.2), V(-0.08, 1.04, -0.12), V(-0.01, 0.9, -0.03)], 0.013, brass)
  // the horn: eight fluted petals opening toward the green
  const nu = 48, nv = 16, pos: number[] = [], idx: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = j / nv, a = i / nu * 6.2832, r = (0.022 + 0.3 * t ** 2.6) * (1 + 0.09 * t * t * Math.abs(Math.cos(a * 4))), y = 1.0 + 0.36 * Math.sin(t * 1.25), z = -0.2 + 0.46 * t * t, tilt = 0.35 + t * 0.75; pos.push(Math.cos(a) * r - 0.15 + 0.13 * t, y + Math.sin(a) * r * Math.sin(tilt), z - Math.sin(a) * r * Math.cos(tilt)) }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i; idx.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const cl = new Float32Array(pos.length), a = new THREE.Color('#7c1f3f'), b = new THREE.Color('#d9a03f'), o = new THREE.Color()
  for (let i = 0; i < pos.length / 3; i++) { const t = Math.floor(i / (nu + 1)) / nv; o.copy(b).lerp(a, Math.min(1, Math.max(0, (t - 0.25) * 2.4))); if (t > 0.97) o.copy(b); cl.set([o.r, o.g, o.b], i * 3) } g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); k.add(paper(), g, '#fff'); return k.build()
}
const lettering = (name: string) => {
  const e = document.createElement('canvas'); e.width = 512; e.height = 288; const g = e.getContext('2d')!; g.fillStyle = '#1f4a45'; g.fillRect(0, 0, 512, 288); g.strokeStyle = '#d9a94e'; g.lineWidth = 6; g.strokeRect(18, 18, 476, 252); g.lineWidth = 2; g.strokeRect(30, 30, 452, 228); g.fillStyle = '#efc56a'; g.textAlign = 'center'; g.textBaseline = 'middle'
  const words = name.split(' '), rows = [words.shift()!]; g.font = '60px "Dela Gothic One", serif'; for (const w of words) g.measureText(rows[rows.length - 1] + ' ' + w).width < 400 ? rows[rows.length - 1] += ' ' + w : rows.push(w); const size = Math.min(62, 190 / rows.length, ...rows.map(r => 60 * 410 / g.measureText(r).width)); g.font = `${size}px "Dela Gothic One", serif`; rows.forEach((r, i) => g.fillText(r, 256, 146 + (i - (rows.length - 1) / 2) * size * 1.15)); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
const SIGN = { x: STALL.x - 3.35, z: STALL.z + 1.7 }; let sign: THREE.Group | null = null, face: THREE.MeshStandardMaterial | null = null, wrote = '', gram: THREE.Object3D | null = null
function buildSign() {
  const k = new Kit(331), w = '#7d5a3e'; k.lathe([[0, 0], [0.075, 0], [0.06, 0.12], [0.05, 2.35], [0.068, 2.38], [0.03, 2.5], [0, 2.52]], w, undefined, wood(), 12); k.beam(V(-0.05, 2.2, 0), V(0.98, 2.2, 0), 0.07, 0.06, w); k.rod([V(0.02, 1.88, 0), V(0.2, 1.96, 0), V(0.34, 2.17, 0)], 0.016, '#4a4543'); for (const x of [0.24, 0.84]) k.rod([V(x, 2.18, 0), V(x, 2.08, 0)], 0.008, '#4a4543')
  k.plank(0.94, 0.55, 0.045, '#2c5d56', T(0.54, 1.8, 0), wood(), 0.4); const g = k.build() as THREE.Group; face = new THREE.MeshStandardMaterial({ roughness: 0.55 }); for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.495), face); m.position.set(0.54, 1.8, s * 0.0255); m.rotation.y = s > 0 ? 0 : Math.PI; m.receiveShadow = true; g.add(m) } return g
}
function put(g: THREE.Object3D, name: string, x: number, z: number, yaw: number, r: number) { g.name = name; g.position.set(x, heightAt(x, z), z); g.rotation.y = yaw; g.traverse(o => { o.userData.noReflect = true }); c.spaces.world.scene.add(g); const q: Collider = { kind: 'circle', x, z, r, y1: g.position.y + 1.4 }; c.spaces.world.colliders.add(q) }
function arrived() {
  const has = (k: string) => S.got[k] !== undefined && today(c) >= S.got[k]
  if (has('sign')) { if (!sign) { sign = buildSign(); put(sign, 'shop:sign', SIGN.x, SIGN.z, Math.PI + 0.2, 0.14) } const n = S.shopName.trim() || 'The stall'; if (n !== wrote) { wrote = n; face!.map?.dispose(); face!.map = lettering(n); face!.needsUpdate = true } }
  if (has('gramophone') && !gram) {
    gram = buildGramophone(); put(gram, 'shop:gramophone', STAND.x, STAND.z, STAND.yaw, 0.42)
    c.interactables.add({ space: 'world', position: new THREE.Vector3(STAND.x, gram.position.y, STAND.z), radius: 2.1, priority: 0.8, prompt: () => eveningOn() ? null : c.clock.hour < 18.4 || c.clock.hour > 22.6 ? 'Look at the gramophone' : `Wind it up. Candles, ${CANDLES} petals`, interact: () => {
      if (c.clock.hour < 18.4 || c.clock.hour > 22.6) { c.ui.toast('It sounds best after the lamps are lit.', { icon: 'home' }); return } if (c.inventory.petals < CANDLES) { c.ui.toast(`Osric would like ${CANDLES} petals for the candles.`, { icon: 'home' }); return } leave(); if (music(c)) afford(c, CANDLES) } })
  }
}

// ----------------------------------------------------------------
let slow = 1
export function afterTick(ctx: Ctx, dt: number) {
  c = ctx; glow.value = 0.1 + 1.15 * Math.max(uniforms.uNight.value, uniforms.uGolden.value * 0.3); if ((slow += dt) < 0.4) return; slow = 0; if (!rolling()) return
  if (started() !== !!line || lamps && lamps.count !== A().lit.length) hang(); caller(); arrived()
}
export function setupAfter(ctx: Ctx) {
  c = ctx
  specials.unshift((_, b) => here?.b === b ? easy(() => ask(b)) : null)
  specials.push((x, b) => b.v.id === 'dorrit' && A().done.length === ORDER.length && !A().card && today(x) > A().day ? easy(async () => {
    await speak(x, b, ['Postcard. It\'s from him. I read it, you\'re allowed to with a postcard, there isn\'t an envelope.']); A().card = true; x.ui.close(); setTimeout(() => letter(x, 'card', 'Bramble House, Mosswick', ['Dorrit tells me that there are eleven lanterns over the stall. I only ever got as far as the string.', 'I have shown your drawing of it to my sister. She says that it is crooked. She has put it over the stove.'], 'A.F.', 'Put it with the letter', () => {}), 500)
  }) : null)
  orders.push((_, b) => A().open.includes(b.v.id) ? { label: 'I made what you asked for.', fits: id => { const p = decode(id); return !!p && CALLS[b.v.id].ok(p) }, take: id => given(b, id) } : null)
}
/** The top card of Intentions, once Ansel's is finished. */
export function afterWish() {
    if (!started()) return null; const k = nextUp(), h = c.clock.hour, o = A().open[0]
    if (here && late(h)) return { text: `${here.b.v.name} is waiting by the stall.` }
    if (o) return { text: CALLS[o].note }
    return k ? { text: 'Somebody generally stops at the stall when the lamps are lit.', quiet: true } : null
}
export const afterTest = { music, CALLS, state: () => ({ here: here?.b.v.id, ...A() }), sendFor, ORDER, bodies }
