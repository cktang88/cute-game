/**
 * "Half a map, in minutes": the bottle on the beach by the boat, the five stones on the lighthouse road, the envelope in the cottage window, and Dorrit, who sits there on Fridays from then on. The cottage is explore's (places/saltings.ts).
 * A minute of the valley is a second of ours, so the numbers on the stones are true: walked, and run. Any order: whoever finds the window first takes the envelope to a name. Words: people/cottage.ts, plan: docs/refs/almanac.md.
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { leads, type Step } from '../core/leads.ts'
import { Batch } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { heightAt } from '../world/layout.ts'
import { gift } from './asides.ts'
import { arrive, bodies, body, type Body } from './folk.ts'
import { style } from './jewelry/bench.ts'
import { letter } from './opening.ts'
import { bit, open, pellSays, type Tell } from './pell.ts'
import { AT_STONE, HALF, LETTER, SITTING, STILL, STONES } from './people/cottage.ts'
import { PLACES } from './places.ts'
import { did, h, person, S, warm } from './state.ts'
import { easy, arrivals, registerMet, reward, speak, specials } from './talk.ts'

const has = (k: string) => S.did.includes(k), BOTTLE = { x: 364, z: 600 }, HOUSE = { x: 183.4, z: 544.4, yaw: -0.5 }, WALK = 4.4, RUN = 8.8
/** The road from the crossing to the lighthouse, as wide/plan.ts lays it. */
const ROAD: [number, number][] = [[76, 352], [93, 370], [92, 392], [106, 412], [103, 436], [114, 458], [112, 480], [131, 494], [146, 514], [174, 548]]
const MINUTES = [8, 10, 8, 12, 8], runs = (m: number) => Math.round(m * WALK / RUN)
function along(d: number): [number, number, number] { for (let i = 1; i < ROAD.length; i++) { const [ax, az] = ROAD[i - 1], [bx, bz] = ROAD[i], l = Math.hypot(bx - ax, bz - az); if (d <= l || i === ROAD.length - 1) return [ax + (bx - ax) * d / l, az + (bz - az) * d / l, Math.atan2(bx - ax, bz - az)]; d -= l } return [0, 0, 0] }
/** Each stone stands to the right of the road, and is read as one comes from the crossing. */
const AT = MINUTES.map((_, i) => { const [x, z, a] = along(MINUTES.slice(0, i + 1).reduce((s, m) => s + m, 0) * WALK); return { x: x - Math.cos(a) * 1.9, z: z + Math.sin(a) * 1.9, yaw: a + Math.PI + 0.35, rx: x, rz: z } })
const house = (x: number, z: number) => ({ x: HOUSE.x + x * Math.cos(HOUSE.yaw) + z * Math.sin(HOUSE.yaw), z: HOUSE.z - x * Math.sin(HOUSE.yaw) + z * Math.cos(HOUSE.yaw) })
const WINDOW = house(1.2, 2.5), BENCH = house(1.3, 4.9), SEAT = house(0.92, 4.9), BESIDE = house(1.68, 4.9)
let c: Ctx, bottle: THREE.Object3D | null = null, post: THREE.Object3D | null = null, cups: THREE.Object3D | null = null, stuck = false, was = '', last = { i: -1, t: 0 }
const V = (q: { x: number; z: number }, y = 0) => new THREE.Vector3(q.x, heightAt(q.x, q.z) + y, q.z), near = (q: { x: number; z: number }) => Math.hypot(c.player.position.x - q.x, c.player.position.z - q.z), minute = () => (c.clock.day * 24 + c.clock.hour) * 60
const seen = () => MINUTES.filter((_, i) => has('mi-s' + i)).length

const steps = (): Step[] => { const d = body('dorrit'), her = { x: d.pos.x, z: d.pos.z }, got = has('mi-letter'), next = AT.find((_, i) => !has('mi-s' + i)) ?? WINDOW
  return [...(got && !has('mi-whole') ? [] : [{ text: 'Open the bottle on the beach', done: has('mi-half'), at: BOTTLE }, { text: 'Show Dorrit the half map', done: has('mi-whole'), at: her },
    { text: 'Follow the minutes to the sea', count: `${seen()} of ${MINUTES.length}`, done: got || seen() === MINUTES.length, at: { x: next.x, z: next.z } }]),
    { text: 'Look in at the cottage window', done: got, at: WINDOW }, { text: 'Take the envelope to Dorrit', done: has('mi-done'), at: her }] }

// ---- the map: the true road, drawn by somebody who had never seen it, and torn across
const X = (x: number) => 46 + (x - 60) * 1.62, Y = (z: number) => 34 + (z - 340) * 1.62, TEAR = [[0, 196], [48, 184], [92, 201], [140, 188], [186, 205], [236, 190], [300, 199]]
function drawn(whole: boolean) {
  const line = ROAD.map(([x, z], i) => `${i ? 'L' : 'M'}${X(x)} ${Y(z)}`).join(''), tear = TEAR.map(p => p.join(' ')).join('L'), notes = AT.map((q, i) => { const m = MINUTES[i], s = i % 2 || i === 4 ? -1 : 1; return `<circle cx="${X(q.rx)}" cy="${Y(q.rz)}" r="4.5" fill="#c8442f"/><text x="${X(q.rx) + s * 13}" y="${Y(q.rz) + 5}" text-anchor="${s > 0 ? 'start' : 'end'}">${m}. ${runs(m)} if you run.</text>` }).join('')
  const hx = X(190), hy = Y(536), wave = (y: number, k: number) => `<path d="M${12 + k} ${y}${'q9 -8 18 0t18 0'.repeat(7)}" stroke="#4f8f95" stroke-width="2.4"/>`
  return `<svg viewBox="${whole ? '0 0 300 430' : '0 180 300 250'}" style="width:100%;max-height:62vh;display:block" role="img" aria-label="${whole ? 'A map from the crossing to a house by the sea with a red door' : 'The lower half of a torn map: a road, minutes, a house with a red door, the sea'}"><defs><clipPath id="half"><path d="M${tear}L300 430L0 430Z"/></clipPath></defs>
  <g ${whole ? '' : 'clip-path="url(#half)"'}><rect width="300" height="430" rx="3" fill="#f5ead0"/><g fill="none" stroke="#33454a" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6"><path d="${line}" stroke-dasharray="7 7"/>
  <path d="M${hx - 19} ${hy + 14}v-22l19 -17l19 17v22z" fill="#fffaf0"/><path d="M${hx - 5} ${hy + 14}v-15h11v15z" fill="#c8442f" stroke="#c8442f"/><path d="M${hx + 10} ${hy - 20}v-9h6v14"/><path d="M${X(76) - 13} ${Y(352)}h26M${X(76)} ${Y(352) - 13}v26"/>${wave(406, 0)}${wave(418, 12)}</g>
  <g fill="#33454a" style="font:italic 600 14px Georgia,serif">${notes}<text x="${X(76) + 20}" y="${Y(352) - 6}">the crossing</text><text x="${hx}" y="${hy + 33}" text-anchor="middle">mine</text></g>${whole ? `<path d="M${tear}" fill="none" stroke="#b7a27a" stroke-width="1.6"/>` : ''}</g></svg>`
}
function showMap(whole: boolean) {
  style('.shop-map { display: flex; flex-direction: column; gap: 14px } .shop-map p { margin: 0; text-wrap: pretty }'); const e = h('div', 'shop-map'), art = h('div'); art.innerHTML = drawn(whole)
  const b = h('button', 'btn main', whole ? 'To the crossing' : 'Put it in the bag'); b.onclick = () => c.ui.close('half-map')
  e.append(art, h('p', 'soft', whole ? 'The two halves still fit. It gives no distances, only minutes.' : 'A map, torn across. It gives no distances, only minutes. You know the writing: it is on every envelope that comes to Bramble House.'), b); c.audio.play('ui-open'); c.ui.open({ id: 'half-map', title: whole ? 'Dorrit\'s map' : 'Half a map', element: e, width: 'narrow', side: 'center' })
}

// ---- the things
function make() {
  const W = c.spaces.world.scene, put = (b: Batch, name: string, q: { x: number; z: number }, yaw: number, up = 0) => { const m = b.mesh(uber); m.name = 'shop:' + name; m.position.copy(V(q, up)); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; W.add(m); return m }
  { const b = new Batch(8740); b.use('plain', '#4f9a86', { rough: 0.15, v: 0 }); b.lathe([[0, -0.2], [0.13, -0.2], [0.135, 0.05], [0.11, 0.16], [0.05, 0.25], [0.045, 0.4], [0.062, 0.41], [0.062, 0.45], [0, 0.45]], 0, 0, 0, 20, 0.004); b.use('plain', '#c99a63', { rough: 0.9 }); b.lathe([[0, 0.44], [0.042, 0.44], [0.046, 0.53], [0, 0.535]], 0, 0, 0, 12, 0.004); b.use('plain', '#f5ead0', { rough: 0.9, v: 0 }); b.box(0.09, 0.02, 0.05, 0.02, 0.05, 0.13, 0.2, 0, 0, 0.004); bottle = put(b, 'a bottle in the sand', BOTTLE, 0.6); bottle.rotation.z = 0.16; bottle.scale.setScalar(1.5) }
  { const b = new Batch(8741); b.use('plain', '#fbf3df', { rough: 0.9, v: 0 }); b.box(0.36, 0.23, 0.014, 0, 0, 0, 0, 0, 0, 0.002); b.use('plain', '#c8442f', { rough: 0.6, v: 0 }); b.box(0.05, 0.05, 0.02, 0, -0.01, 0, 0, 0, 0.78, 0.004); const q = house(1.42, 2.28); post = put(b, 'an envelope in a window', q, HOUSE.yaw, 0); post.position.y = heightAt(HOUSE.x, HOUSE.z) + 1.64; post.rotation.z = 0.07 }
  { const b = new Batch(8742); b.use('wood', '#4f8f95', { v: 0.06, moss: 0.05 }); for (let i = 0; i < 3; i++) b.box(1.6, 0.05, 0.14, 0, 0.42, -0.17 + i * 0.16, 0, 0, 0, 0.015); for (let i = 0; i < 2; i++) b.box(1.6, 0.12, 0.04, 0, 0.64 + i * 0.18, -0.3 - i * 0.03, 0, 0, 0, 0.015); for (const x of [-0.66, 0.66]) { b.box(0.07, 0.5, 0.42, x, 0.17, -0.03, 0, 0, 0, 0.012); b.beam([x, 0.4, -0.26], [x, 0.92, -0.35], 0.05, 0.05) } put(b, 'a bench at the red door', BENCH, HOUSE.yaw); c.spaces.world.colliders.add({ kind: 'box', x: BENCH.x, z: BENCH.z, hx: 0.8, hz: 0.24, yaw: HOUSE.yaw, y1: heightAt(BENCH.x, BENCH.z) + 0.4 }) }
  { const b = new Batch(8743); for (const [x, col] of [[0.01, '#c8442f'], [0.17, '#fbf3df']] as const) { b.use('plain', col, { rough: 0.35, v: 0 }); b.push(x, 0.445, 0.02); b.lathe([[0, 0], [0.045, 0], [0.056, 0.09], [0.048, 0.09], [0.04, 0.02], [0, 0.02]], 0, 0, 0, 18, 0.002); b.pop() } cups = put(b, 'two cups', BENCH, HOUSE.yaw) }
  // five stones; their numbers on one sheet
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 1280; const g = cv.getContext('2d')!; g.fillStyle = '#c8442f'; g.textAlign = 'center'; g.textBaseline = 'middle'; MINUTES.forEach((m, i) => { g.font = 'italic 700 150px Georgia, serif'; g.fillText(String(m), 256, i * 256 + 86); g.font = 'italic 700 66px Georgia, serif'; g.fillText(`${runs(m)} if you run`, 256, i * 256 + 200) })
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, depthWrite: false }), all = new THREE.Group(); all.name = 'shop:five stones'; W.add(all)
  AT.forEach((q, i) => { const b = new Batch(8750 + i); b.use('stone', '#efe8d6', { v: 0.02, moss: 0.03 }); b.box(0.92, 1.3, 0.3, 0, 0.42, 0, 0, 0, 0, 0.12, 0.01); b.use('stone', '#d8cdb2', { moss: 0.4 }); for (let k = 0; k < 4; k++) b.box(0.26, 0.16, 0.22, -0.42 + k * 0.28, 0.03, 0.16 + (k % 2) * 0.05, k, 0, 0, 0.05, 0.03)
    const m = b.mesh(uber); m.castShadow = m.receiveShadow = true; const p = new THREE.PlaneGeometry(0.88, 0.44), uv = p.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / MINUTES.length); const face = new THREE.Mesh(p, mat); face.position.set(0, 0.74, 0.185); const s = new THREE.Group(); s.position.copy(V(q)); s.rotation.y = q.yaw; s.add(m, face); all.add(s); c.spaces.world.colliders.add({ kind: 'circle', x: q.x, z: q.z, r: 0.36, y1: heightAt(q.x, q.z) + 0.8 }) })
}
function show() { if (!bottle) return; bottle.visible = !has('mi-half'); post!.visible = !has('mi-letter'); cups!.visible = has('mi-done') }

// ---- Dorrit
const known = () => person('dorrit').story >= 1
async function meet(b: Body) {
  const p = person('dorrit'); if (!p.met) { p.met = true; p.metDay = Math.floor(c.clock.day); registerMet() }
  if (has('mi-half') && !has('mi-whole')) { const H = HALF[known() ? 'known' : 'new'], a = H.ask[await speak(c, b, H.say, H.ask.map(q => q[0]))]; warm('dorrit', a[2] ?? 3); did('mi-whole'); await speak(c, b, [...a[1], ...H.then]); leads.refresh(); if (!has('mi-letter')) { setTimeout(() => { if (!c.ui.openPanel) showMap(true) }, 700); return } }
  if (!has('mi-letter') || has('mi-done')) return
  const a = LETTER.ask[await speak(c, b, LETTER.say, LETTER.ask.map(q => q[0]))]; warm('dorrit', a[2] ?? 3); await speak(c, b, a[1]); await speak(c, b, LETTER.read.map(s => `"${s}"`))
  const T = [LETTER.then[AT.some((_, i) => has('mi-s' + i)) || has('mi-pell') ? 0 : 1], LETTER.then[2]], e = T[await speak(c, b, LETTER.after, T.map(q => q[0]))]; did('mi-done'); warm('dorrit', e[2] ?? 3); show(); leads.refresh(); c.save.write(); const g = gift('bow'); await speak(c, b, [...e[1], ...(g?.say ?? []), LETTER.last]); if (g) reward(c, b, { design: g.design })
}
export const sits = () => has('mi-done')
/** It is a long way for a walk nobody sees: she comes along the last of the road when you are at the cottage, and is simply there when you are not. */
function travel() {
  const b = bodies.find(b => b.v.id === 'dorrit'); if (!b || b.busy) return; const there = b.stop?.at === 'cottage', q = PLACES.cottage, d = Math.hypot(b.pos.x - q.x, b.pos.z - q.z), P = c.player.position, you = Math.hypot(P.x - b.pos.x, P.z - b.pos.z)
  if (there && !b.there && d > 60 && you > 45) { if (near(q) > 60) arrive(c, b, q); else { const s = ROAD[8]; b.pos.set(s[0], heightAt(s[0], s[1]), s[1]); b.path = [[160, 531], [house(0.9, 7).x, house(0.9, 7).z], [q.x, q.z]]; b.pace = 2 } }
  if (there && b.there) b.pace = undefined
  if (!there && !b.there && b.pos.z > 300) { if (you > 45) { b.pace = undefined; arrive(c, b, b.dest) } else if (d < 3 && Math.hypot((b.path[0]?.[0] ?? 0) - 160, (b.path[0]?.[1] ?? 0) - 531) > 1) { b.path = [[160, 531], ...ROAD.slice(0, 9).reverse(), ...b.path]; b.pace = 2 } }
}

export function setupCottage(ctx: Ctx) {
  c = ctx; if (!open()) return; PLACES.cottage = { ...SEAT, yaw: HOUSE.yaw, seat: 0.44 }
  leads.add({ id: 'cottage', title: 'Half a map, in minutes', who: 'Dorrit', status: () => has('mi-done') ? 'done' : has('mi-half') || has('mi-letter') ? 'open' : 'hidden', at: () => WINDOW, steps })
  const use = (q: { x: number; z: number }, r: number, prompt: () => string | null, f: () => void, up = 0.3, priority = 1) => ctx.interactables.add({ space: 'world', position: V(q, up), radius: r, priority, prompt, interact: f })
  use(BOTTLE, 2.2, () => has('mi-half') ? null : 'Open the bottle', () => { did('mi-half'); show(); leads.refresh(); c.save.write(); showMap(false) }, 0.3, 1.2)
  use(WINDOW, 1.9, () => has('mi-letter') ? null : stuck ? 'Try the window again' : 'Open the window', () => { c.audio.play('place', { pitch: stuck ? 1 : 0.6 }); if (!stuck) { stuck = true; c.ui.toast('It sticks a little. There is an envelope behind the glass.'); return } did('mi-letter'); show(); leads.refresh(); c.save.write(); c.ui.toast('And then it does not. On the envelope: "Miss Dorrit, who is going to live here."', { kind: 'good', title: 'An envelope' }) }, 1.2, 1.2)
  AT.forEach((q, i) => use(q, 1.7, () => 'Read the stone', () => c.ui.toast(`"${MINUTES[i]}. ${runs(MINUTES[i])} if you run." ${has('mi-whole') ? 'It is where her map says it is.' : AT_STONE.first}`), 0.6, -0.5))
  use(BESIDE, 1.6, () => c.player.state === 'sit' ? null : 'Sit by the red door', () => c.player.sit(V(BESIDE, 0.44), HOUSE.yaw), 0.44, -0.6)
  arrivals.push(b => b.v.id === 'dorrit' && (has('mi-half') && !has('mi-whole') || has('mi-letter') && !has('mi-done')) ? easy(() => meet(b)) : null)
  // on the bench she speaks of nothing else: one of three a Friday, and otherwise a word
  specials.unshift((x, b) => { if (b.v.id !== 'dorrit' || b.stop?.at !== 'cottage' || !has('mi-done')) return null; const i = SITTING.findIndex((_, i) => !has('mi-f' + i)), today = 'mi-day' + Math.floor(x.clock.day)
    return easy(async () => { if (i < 0 || has(today)) { await speak(x, b, [STILL[Math.floor(x.clock.day + x.clock.hour * 4) % STILL.length]]); return } const q = SITTING[i], a = q.ask[await speak(x, b, q.say, q.ask.map(a => a[0]))]; S.did = S.did.filter(k => !k.startsWith('mi-day')); did('mi-f' + i); did(today); warm('dorrit', a[2] ?? 3); await speak(x, b, a[1]) }) })
  pellSays.push(() => has('mi-letter') && !has('mi-pell') ? async (say: Tell) => { await bit(say, { ...STONES, ask: [STONES.ask[0], STONES.ask[has('mi-done') ? 2 : 1]] }); did('mi-pell') } : null)
}
let slow = 0
export function cottageTick(dt: number) {
  if (!c || !open()) return; if (c.space.id === 'world' && has('mi-whole') && !has('mi-done')) AT.forEach((q, i) => {
    if (last.i === i || Math.hypot(c.player.position.x - q.rx, c.player.position.z - q.rz) > 3) return; const t = minute(), n = Math.max(1, Math.round(t - last.t)), m = MINUTES[i], follow = i > 0 && last.i === i - 1; last = { i, t }; const first = !has('mi-s' + i); if (first) { did('mi-s' + i); leads.refresh() }
    if (follow && n < m * 3) c.ui.toast(n <= runs(m) + 1.5 ? AT_STONE.ran(n) : n <= m + 2 ? AT_STONE.walked(n) : AT_STONE.slow(n), { kind: 'good', title: `The ${['first', 'second', 'third', 'fourth', 'last'][i]} stone` }); else if (first) c.ui.toast(`"${m}. ${runs(m)} if you run."`, { kind: 'good', title: i ? 'One of the stones' : 'The first stone' }) })
  if ((slow += dt) < 0.4) return; slow = 0; if (!bottle) make(); const k = `${has('mi-half')}${has('mi-letter')}${has('mi-done')}`; if (k !== was) { was = k; show() } travel()
}
export const cottageTest = { BOTTLE, WINDOW, BENCH, AT, MINUTES, steps, showMap, house }
dev({ group: 'People', label: 'Half a map, and the cottage by the lighthouse', find: 'dorrit bottle red door friday', state: () => !open() ? 'Only with the wide country' : has('mi-done') ? 'Fridays at four' : has('mi-letter') ? 'The envelope is with you' : has('mi-half') ? `The map, ${seen()} stones` : 'Not begun', actions: {
  'To the bottle': x => x.player.teleport(BOTTLE.x, BOTTLE.z - 3, 0), 'To the first stone': x => x.player.teleport(ROAD[0][0], ROAD[0][1], 0.7), 'To the window': x => { const q = house(1.2, 5); x.player.teleport(q.x, q.z, HOUSE.yaw + Math.PI) }, 'She has had it': () => { for (const k of ['half', 'whole', 'letter', 'done']) did('mi-' + k) }, Forget: () => { S.did = S.did.filter(k => !k.startsWith('mi-')); stuck = false; last = { i: -1, t: 0 } } } })
