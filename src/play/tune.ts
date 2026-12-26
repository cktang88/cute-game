/** The other side of the record. The tune you leave standing at the Listening Stones: Glimmer Grotto sings it back an octave down with a bar of its own, any gramophone indoors has an empty side for it,
 *  and for the days after that the neighbours go about with it, each of them a little wrong. Words: docs/refs/almanac.md, `tune`. Every note is also seen: a small one goes up. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { leads } from '../core/leads.ts'
import { otherSide } from '../core/record.ts'
import { kept } from '../explore/echo.ts'
import { Batch, type P3, spline } from '../explore/kit.ts'
import { uber, uberDouble } from '../explore/material.ts'
import { singers } from '../explore/places/stone.ts'
import { tone } from '../explore/sound.ts'
import { found, state } from '../explore/state.ts'
import { bubble } from '../shop/bubble.ts'
import { type Body, bodies, face } from '../shop/folk.ts'
import { clearGround } from '../world/flora/api.ts'
import { poi } from '../world/layout.ts'
import { still } from './still.ts'

type Note = { s: number; b: number }
/** For whoever hangs words on it: the day it was sung to the Grotto and put on the record (0 = not yet), who has been heard with it, and the tune that is on the record. */
export const TUNE = { grotto: 0, record: 0, at: 0, heard: [] as string[], notes: [] as Note[], /** they have been told that the Stones keep a tune */ told: false }
const SCALE = [0, 2, 4, 7, 9, 12], BEAT = 0.2, CODA: Note[] = [{ s: 7, b: 1 }, { s: 4, b: 1 }, { s: 2, b: 2 }, { s: 0, b: 4 }], NEED = 4
const GREAT = new THREE.Vector3(-151.4, 14.8, -149.6)
/** what stands at the Stones just now */
const mine = (): Note[] => kept('stonestune', 6).map(q => ({ s: SCALE[q.i % 6], b: q.beats }))
const hz = (base: number, s: number) => base * Math.pow(2, s / 12)

// ---------------------------------------------------------------- notes that can be seen
interface Puff { m: THREE.Sprite; t: number; x: number; y: number; z: number; a: number }
let puffs: Puff[] = [], glyphs: THREE.Texture[] = []
function draw(two: boolean) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!; x.lineCap = 'round'; for (const [w, s] of [[11, 'rgba(20,46,44,.55)'], [5, '#fff6df']] as const) { x.strokeStyle = x.fillStyle = s; x.lineWidth = w; const head = (a: number, b: number) => { x.save(); x.translate(a, b); x.rotate(-0.4); x.beginPath(); x.ellipse(0, 0, 11, 8, 0, 0, 7); x.fill(); if (w > 6) x.stroke(); x.restore() }; x.beginPath(); if (two) { x.moveTo(34, 68); x.lineTo(34, 28); x.lineTo(72, 20); x.lineTo(72, 60) } else { x.moveTo(52, 68); x.lineTo(52, 22); x.quadraticCurveTo(58, 36, 70, 42) } x.stroke(); if (two) { head(24, 69); head(62, 61) } else head(42, 69) } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
function puff(ctx: Ctx, at: THREE.Vector3, size = 0.3) { if (!glyphs.length) glyphs = [draw(false), draw(true)]; let p = puffs.find(q => q.t >= 1); if (!p) { if (puffs.length > 23) return; const m = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); m.renderOrder = 6; p = { m, t: 1, x: 0, y: 0, z: 0, a: 0 }; puffs.push(p) } p.t = 0; p.a = Math.random() * 6.28; p.x = at.x; p.y = at.y; p.z = at.z; p.m.material.map = glyphs[Math.random() < 0.4 ? 1 : 0]; p.m.scale.setScalar(size); if (p.m.parent !== ctx.space.scene) ctx.space.scene.add(p.m); p.m.visible = true }

// ---------------------------------------------------------------- something that plays, in game time
interface Play { key: string; t: number; i: number; n: Note[]; beat: number; note(n: Note, i: number): void; end?(whole: boolean): void; go?(): boolean }
let plays: Play[] = []
const play = (p: Omit<Play, 't' | 'i'>, wait = 0) => { drop(p.key); plays.push({ ...p, t: -wait, i: 0 }) }
const drop = (key: string) => { for (const p of plays.filter(q => q.key === key)) { plays.splice(plays.indexOf(p), 1); p.end?.(false) } }
const len = (n: Note[], beat = BEAT) => n.reduce((a, q) => a + q.b, 0) * beat
function run(dt: number) { for (const p of [...plays]) { if (p.go && !p.go()) { drop(p.key); continue } p.t += dt; while (p.t >= 0 && p.i <= p.n.length) { if (p.i === p.n.length) { plays.splice(plays.indexOf(p), 1); p.i++; p.end?.(true); break } const q = p.n[p.i]; p.note(q, p.i); p.i++; p.t -= q.b * p.beat } } }

// ---------------------------------------------------------------- the Grotto
function sing(ctx: Ctx) {
  const n = mine(), back = [...n, ...CODA], P = ctx.player.position, up = new THREE.Vector3(), first = !TUNE.grotto; TUNE.notes = n; TUNE.grotto = Math.max(1, ctx.clock.day); ctx.save.write(); const one = len(n), two = len(back, BEAT * 1.25)
  play({ key: 'mine', n, beat: BEAT, note: q => { tone(ctx, hz(330, q.s), 0.3 + q.b * BEAT, 0.5, 'hum'); puff(ctx, up.set(P.x, P.y + 1.25, P.z)) } }, 0.6)
  play({ key: 'grotto', n: back, beat: BEAT * 1.25, note: (q, i) => { tone(ctx, hz(165, q.s), 2.6, 0.55); singers.ring?.(4 - SCALE.indexOf(q.s) % 5); puff(ctx, up.set(-152.6 + Math.sin(i * 2.4) * 0.9, 16.4, -151.6 + Math.cos(i * 2.4) * 0.9), 0.55); if (i === back.length - 1) singers.ring?.(4, true) } }, 0.6 + one + 1.1)
  still(ctx, { from: new THREE.Vector3(-146.8, 16.6, -141.6), to: new THREE.Vector3(-150.6, 15.3, -150.4), fov: 56, secs: 0.6 + one + 1.1 + two + 2, then: () => ctx.ui.toast(first ? 'An octave down, and with a bar of its own at the end. It thinks that was missing. A gramophone would keep it. Isolde has one, by her lavender.' : 'It has it, bar and all.', { kind: 'good' }) })
}
// ---------------------------------------------------------------- the gramophone
let last = 0
function record(ctx: Ctx, horn: THREE.Vector3) {
  const first = !TUNE.record || !same(), n = [...TUNE.notes, ...CODA], was = !TUNE.record; if (first) { TUNE.record = Math.max(1, ctx.clock.day); TUNE.at = ctx.clock.day * 24 + ctx.clock.hour; TUNE.heard = [] } cutOf = sig(TUNE.notes); last = ctx.time; ctx.audio.play('set', { pitch: 0.8 }); ctx.save.write()
  if (was) ctx.ui.toast('It was never the same waltz on both sides. The other side is empty. Was.', { kind: 'good' }); else ctx.ui.toast('The other side. Yours.', { kind: 'info' })
  const at = new THREE.Vector3(), all = [...n, ...n], sp = ctx.space; play({ key: 'record', n: all, beat: BEAT, go: () => ctx.space === sp && ctx.player.position.distanceTo(horn) < 40, note: (q, i) => { const d = Math.min(1, 4 / Math.max(1, ctx.player.position.distanceTo(horn))); turning = 0.8; tone(ctx, hz(330, q.s), 0.25 + q.b * BEAT, 0.6 * d, 'record'); if (q.b > 1) tone(ctx, hz(165, i % 2 ? 7 : 0), 0.5, 0.35 * d, 'record'); puff(ctx, at.copy(horn).add(new THREE.Vector3(Math.sin(i) * 0.1, 0.1, Math.cos(i) * 0.1)), 0.26) }, end: whole => { if (whole && first) ctx.ui.toast('Somebody on the road has stopped to listen, and gone on again, humming.', { kind: 'info' }) } }, 0.9)
}
const sig = (n: Note[]) => n.map(q => q.s + '.' + q.b).join(), fresh = () => { const m = mine(); return m.length > 2 && sig(m) !== sig(TUNE.notes) }; let cutOf = ''; const same = () => cutOf === sig(TUNE.notes)

// ---------------------------------------------------------------- who has got it
interface Way { /** pitch of the voice */ f: number; beat: number; how(n: Note[]): Note[]; hum: string; after?: string }
const WAYS: Record<string, Way> = {
  dorrit: { f: 494, beat: BEAT * 0.5, how: n => n.slice(0, -2), hum: 'hm hm hm hm hm hm', after: 'There. Got there.' },
  wick: { f: 523, beat: BEAT, how: n => [...n.slice(0, 5), { s: 0, b: 0.01 }, ...n.slice(0, 5)], hum: 'hm, hm, hm, hm, hm ... hm, hm', after: 'I can\'t get past the fifth one. I don\'t mind. I like the first five.' },
  bettony: { f: 392, beat: BEAT * 1.1, how: n => n, hum: 'Oh, who\'s had the lid of my *second*-best pan', after: 'It wants words, a tune like that.' },
  osric: { f: 196, beat: BEAT * 1.15, how: n => n, hum: 'hm, hm-hm, *hmm*, hm' },
  marlow: { f: 131, beat: BEAT, how: n => [{ s: n[n.length - 1].s, b: 7 }], hum: 'Mm.' },
  nettle: { f: 349, beat: BEAT * 0.9, how: n => n, hum: 'hm hm, hm hm hm', after: 'I am not humming.' },
  tilly: { f: 262, beat: BEAT, how: n => n.map((q, i) => ({ s: q.s, b: i % 3 ? 1 : 2 })), hum: 'hm, two, three. hm, two, three', after: 'It is a waltz now. Everything is, up at the mill.' },
  isolde: { f: 294, beat: BEAT, how: n => n, hum: 'And *one*, and two, and', after: 'It is not a bad tune. It wants its chin up.' },
}
let calm = 0, rest = 6, who: Body | null = null
const head = (b: Body) => () => b.pos.clone().setY(b.pos.y + (b.rig?.height ?? 1) + 0.06)
function humming(ctx: Ctx, dt: number) {
  if (!TUNE.record || !TUNE.notes.length || ctx.space.id !== 'world') return; const P = ctx.player.position, shy = (b: Body) => b.v.id === 'osric'
  if (who) { const b = who, d = Math.hypot(b.pos.x - P.x, b.pos.z - P.z); if (b.busy || b.inside || d > 16) { drop('hum'); who = null } else if (shy(b) && d < 3.4) { drop('hum'); who = null; rest = 40; face(b, P.x, P.z, 0.5); bubble(ctx, b.v.id, head(b), 'Ah. One was only clearing one\'s throat.', 3.4) } return }
  if ((rest -= dt) > 0 || ctx.input.locked || ctx.ui.openPanel || ctx.player.carried || plays.length || ctx.clock.day * 24 + ctx.clock.hour < TUNE.at + 1) return; rest = 0.4
  const l = bodies.filter(b => WAYS[b.v.id] && b.rig && !b.busy && !b.inside && (d => d < (shy(b) ? 11 : 7.5) && d > (shy(b) ? 4.6 : 1))(Math.hypot(b.pos.x - P.x, b.pos.z - P.z))); if (!l.length) return; const b = l.sort((a, c) => +TUNE.heard.includes(a.v.id) - +TUNE.heard.includes(c.v.id))[0], w = WAYS[b.v.id], old = TUNE.heard.includes(b.v.id)
  if (old && ctx.clock.day - TUNE.record > 5 && Math.random() < 0.6) { rest = 30; return } who = b; const n = w.how([...TUNE.notes, ...CODA]).slice(0, 16), at = new THREE.Vector3(); let k = 0
  bubble(ctx, b.v.id, head(b), w.hum, Math.max(2.5, len(n, w.beat)), 'soft')
  play({ key: 'hum', n, beat: w.beat, note: q => { if (q.b < 0.1) return; const d = Math.hypot(b.pos.x - P.x, b.pos.z - P.z); tone(ctx, hz(w.f, q.s), 0.16 + q.b * w.beat, 0.55 * Math.min(1, 3.2 / Math.max(1, d)), 'hum'); if (k++ % 2 === 0) puff(ctx, at.copy(b.pos).setY(b.pos.y + (b.rig?.height ?? 1) + 0.25)) }, end: whole => { who = null; if (!whole) { rest = Math.max(rest, 12); return } rest = old ? 70 : 16; if (w.after) bubble(ctx, b.v.id, head(b), w.after, 3.6); if (!old) { TUNE.heard.push(b.v.id); ctx.save.write(); if (TUNE.heard.length === NEED) { ctx.audio.play('done'); ctx.ui.toast('They have all got it, and none of them has it right. It is out now.', { kind: 'good' }) } } } }, 0.3)
}

/** Isolde's own, on a small table by her lavender: one record, one waltz. Nobody needs to have bought one. */
const HERS = { x: 175.3, z: 38.5, yaw: -2.2 }; let plate: THREE.Object3D | null = null, turning = 0
function gramophone() {
  const b = new Batch(9701), g = new THREE.Group(); for (const [x, z] of [[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]]) { b.use('wood', '#7a5a3c', { v: 0.05 }); b.beam([x * 1.15, 0, z * 1.15], [x, 0.5, z], 0.045, 0.045) } b.use('wood', '#a07a52', { v: 0.05 }); b.box(0.66, 0.045, 0.56, 0, 0.52, 0, 0, 0, 0, 0.012); b.use('cloth', '#efe6d2'); b.lathe([[0, 0.547], [0.25, 0.547], [0.26, 0.54]], 0, 0, 0, 28)
  b.use('wood', '#6b3f2a', { v: 0.04, rough: 0.4 }); b.box(0.38, 0.14, 0.38, 0, 0.62, 0, 0, 0, 0, 0.015); b.use('wood', '#8a5636', { rough: 0.4 }); b.box(0.41, 0.025, 0.41, 0, 0.7, 0, 0, 0, 0, 0.01); b.use('metal', '#c99a4a', { rough: 0.3 }); b.tube([[0.2, 0.62, 0.05], [0.27, 0.62, 0.05], [0.27, 0.55, 0.05], [0.31, 0.55, 0.05]], 0.009, 6)
  const arm = spline([[-0.13, 0.7, -0.14], [-0.13, 0.86, -0.15], [-0.08, 0.95, -0.16], [0.02, 0.98, -0.14]], 14); b.tube(arm, t => 0.013 + t * 0.012, 9); b.tube(spline([[-0.13, 0.8, -0.14], [-0.02, 0.79, -0.08], [0.05, 0.745, 0.02]], 10), 0.008, 6); g.add(b.mesh(uber))
  const h = new Batch(9702); h.push(0.02, 0.98, -0.14, 0.35, 1.0); for (let k = 0; k < 12; k++) { const pr = (t: number): [number, number] => [0.028 + 0.2 * t * t * t + 0.05 * t, t * 0.4], N = 8; h.use('metal', k % 2 ? '#d9b25a' : '#c0265a', { rough: 0.45 }); for (let i = 0; i < N; i++) { const P = (j: number, u: number): P3 => { const [r, y] = pr(j / N), a = (k + u) / 12 * 6.2832, w = 1 + 0.07 * Math.sin(u * Math.PI) * (j / N); return [Math.cos(a) * r * w, y, Math.sin(a) * r * w] }; h.quad(P(i, 0), P(i + 1, 0), P(i + 1, 0.5), P(i, 0.5)); h.quad(P(i, 0.5), P(i + 1, 0.5), P(i + 1, 1), P(i, 1)) } } h.pop(); g.add(h.mesh(uberDouble))
  const d = new Batch(9703); d.use('plain', '#1d2024', { rough: 0.25 }); d.lathe([[0, 0], [0.155, 0], [0.155, 0.008], [0, 0.008]], 0, 0, 0, 36); d.use('plain', '#b5215a'); d.lathe([[0.05, 0.0095], [0, 0.0095]], 0, 0, 0, 24); d.use('plain', '#f1e6cc'); d.box(0.05, 0.002, 0.014, 0.018, 0.0105, 0); plate = new THREE.Group(); plate.add(d.mesh(uber)); plate.position.set(0.02, 0.715, 0.02); g.add(plate); return g
}
export function tune(ctx: Ctx) {
  { const w = ctx.spaces.world, y = w.groundAt(HERS.x, HERS.z), g = gramophone(); g.name = 'play:isolde gramophone'; g.position.set(HERS.x, y, HERS.z); g.rotation.y = HERS.yaw; w.scene.add(g); w.colliders.add({ kind: 'circle', x: HERS.x, z: HERS.z, r: 0.42, y1: y + 0.9 }); clearGround(HERS.x, HERS.z, 1.1)
    const horn = new THREE.Vector3(HERS.x, y + 1.15, HERS.z); ctx.interactables.add({ space: 'world', position: new THREE.Vector3(HERS.x, y + 0.6, HERS.z), radius: 1.8, priority: 2, prompt: () => ctx.player.carried || plays.some(p => p.key === 'record') ? null : otherSide.label!() ?? 'Look at the gramophone', interact: () => { if (otherSide.label!()) record(ctx, horn); else ctx.ui.toast(TUNE.record ? 'Isolde\'s gramophone. A waltz on one side, and you on the other.' : 'Isolde\'s gramophone. One record, with the same waltz on both sides. It is the only tune that anybody has. The Listening Stones keep others, for whoever strikes them.', { kind: 'info' }) } }) }
  otherSide.label = () => TUNE.grotto && !plays.some(p => p.key === 'record') && (!TUNE.record || !same() || ctx.time - last > 60) ? TUNE.record ? 'Play the other side' : 'Turn the record over' : null; otherSide.turn = h => record(ctx, h)
  ctx.interactables.add({ space: 'world', position: GREAT, radius: 2.6, priority: 2, prompt: () => fresh() && !plays.length && !ctx.player.carried ? 'Hum it your tune from the Stones' : null, interact: () => sing(ctx) })
  const zero = () => ({ grotto: 0, record: 0, at: 0, heard: [], notes: [], told: false }); ctx.save.slice('tune', { save: () => ({ ...TUNE, cut: cutOf }), load: (d: Partial<typeof TUNE> & { cut?: string }) => { const { cut, ...r } = d; Object.assign(TUNE, zero(), Object.fromEntries(Object.entries(r).filter(e => e[1] != null))); cutOf = cut ?? '' } })
  const S = poi('stones'), H = poi('home'), s = { x: S.x, z: S.z }, h = { x: H.x, z: H.z }, near = () => { const p = ctx.player.position, l = bodies.filter(b => WAYS[b.v.id] && !b.inside && !TUNE.heard.includes(b.v.id)).sort((a, b) => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) - Math.hypot(b.pos.x - p.x, b.pos.z - p.z))[0]; return l ? { x: l.pos.x, z: l.pos.z } : h }
  leads.add({ id: 'tune', title: 'The other side of the record', who: 'Isolde', at: () => s, status: () => TUNE.heard.length >= NEED ? 'done' : TUNE.grotto || found.has('stones') ? 'open' : 'hidden', steps: () => [{ text: 'Make a tune of your own at the Listening Stones: three notes or more', done: !!TUNE.grotto || mine().length > 2, at: s }, { text: 'Hum it to the great crystal in Glimmer Grotto', done: TUNE.grotto > 0, at: { x: GREAT.x, z: GREAT.z } }, { text: 'Turn the record over: Isolde has a gramophone by her lavender', done: TUNE.record > 0, at: { x: HERS.x, z: HERS.z } }, { text: 'Walk past the neighbours and hear who has got it', count: `${Math.min(NEED, TUNE.heard.length)} of ${NEED}`, done: TUNE.heard.length >= NEED, at: near() }] })
  dev({ group: 'Activities', label: 'The tune', find: 'song stones grotto gramophone record hum neighbours', state: () => `${mine().length} notes, grotto ${TUNE.grotto}, record ${TUNE.record}, heard ${TUNE.heard.length}`, actions: { 'A tune, at the great crystal': c => { found.add('stones'); state.tally.stonestune = [0, 2, 3, 5, 3, 2].reduce((a, i) => a * 6 + i, 1); state.tally['stonestune-r'] = [0, 0, 1, 1, 0, 2].reduce((a, i) => a * 3 + i, 1); Object.assign(TUNE, zero()); cutOf = ''; c.player.teleport(-150.6, -148, Math.PI + 0.4) }, 'On the record, in the square': c => { state.tally.stonestune ??= 0; TUNE.notes = mine().length ? mine() : [0, 4, 7, 12, 7, 4].map((s, i) => ({ s, b: i === 5 ? 4 : 1 + i % 2 })); TUNE.grotto = TUNE.record = 1; TUNE.at = 0; TUNE.heard = []; cutOf = sig(TUNE.notes); rest = 0; const b = bodies.find(q => q.v.id === 'bettony')!; c.player.teleport(b.pos.x + 4, b.pos.z + 3, 0) }, 'Start again': () => { Object.assign(TUNE, zero()); cutOf = '' } } })
}
export function tuneTick(ctx: Ctx, dt: number) {
  run(dt); humming(ctx, dt); if (!TUNE.told && ctx.space.id === 'world' && found.has('stones')) { const P = ctx.player.position, by = Math.hypot(P.x + 36, P.z + 182) < 17; if (mine().length > 2) TUNE.told = true; else if (by && !ctx.input.locked && !ctx.ui.openPanel && !ctx.player.carried && ctx.player.state !== 'action') { if ((calm += dt) > 7) { TUNE.told = true; ctx.ui.toast('The Stones have been put right, and now they listen. Strike three or more, in any order you like: they take it up after you, and keep it.', { kind: 'info' }); ctx.save.write() } } else if (!by) calm = 0 } turning = Math.max(0, turning - dt); if (plate && turning > 0) plate.rotation.y -= dt * 2.6 * Math.min(1, turning * 3); for (const p of puffs) if (p.t < 1) { p.t += dt / 2.2; p.m.visible = p.t < 1; p.m.position.set(p.x + Math.sin(p.a + p.t * 4) * 0.16, p.y + p.t * 0.9, p.z + Math.cos(p.a + p.t * 3) * 0.12); p.m.material.opacity = Math.min(1, p.t * 6) * Math.min(1, (1 - p.t) * 2.5) * 0.95 }
}
export const tuneTest = { TUNE, HERS, WAYS, GREAT, mine, get playing() { return plays.map(p => p.key).join() }, get who() { return who?.v.id }, soon() { rest = 0 } }
