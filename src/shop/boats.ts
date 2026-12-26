/**
 * "A boat with something written on it": a line on the sail of a bark boat, the answer in the village fountain the next day, and the evening on which the boats come out by the pier with a light in each.
 * The boats that run and go round are activities' (src/play/bark.ts); here is what is written on them, the neighbours' own boats, and the lit ones on the lake. Words: people/boats.ts, plan: docs/refs/almanac.md, `boats`.
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { leads, type Step } from '../core/leads.ts'
import { Batch, lamp, type Lamp } from '../explore/kit.ts'
import { uber, uberDouble } from '../explore/material.ts'
import { FOUNTAIN } from '../explore/places/fountain.ts'
import { basin } from '../explore/places/stone.ts'
import { barkTest } from '../play/bark.ts'
import { heightAt } from '../world/layout.ts'
import { LINES, SAILS } from './people/boats.ts'
import { did, S } from './state.ts'

const has = (k: string) => S.did.includes(k), PIER = { x: 49, z: -27 }, BASIN = barkTest.S
/** Out of the way of the planks, in the lee of the end of the pier: x, z, and whose cloth. */
const AFLOAT: [number, number, number][] = [[44.4, -30, 1], [47.4, -31, 0], [50.6, -32.2, 4], [42.2, -32.6, 8], [48.2, -34.6, 2], [52.4, -35.4, 7]]
let c: Ctx, busy = false, sent: THREE.Object3D | null = null, sentDay = -1, out: { m: THREE.Object3D; l: Lamp; a: number }[] = [], stay = 0
const line = () => LINES.findIndex((_, i) => has('bo-w' + i)), day = () => Math.floor(c.clock.day), back = () => line() >= 0 && day() > S.sail, dark = () => c.clock.hour >= 19.5 || c.clock.hour < 5, today = () => SAILS[(day() * 4) % SAILS.length]
const say = (text: string, ask?: string[]) => c.ui.dialogue([{ who: '', text }], ask)

function build(cloth: string, light: boolean) {
  const g = new THREE.Group(), b = new Batch(8770), s = new Batch(8771); b.use('bark', '#8a6548', { v: 0.08 }); b.blob(0.09, 0.035, 0.19, 0, 0.02, 0, { d: 3, amp: 0.06, fn: q => { if (q.y > 0.005) q.y = 0.005 + (q.y - 0.005) * 0.15; q.x *= 1 - Math.max(0, q.z * 4) ** 2 * 0.4 } }); b.use('wood', '#d9b98a'); b.beam([0, 0.03, 0.04], [0.004, 0.34, 0.03], 0.012, 0.012)
  if (light) { b.use('plain', '#efe6d2', { rough: 0.4, v: 0 }); b.cyl(0.036, 0.04, 0.05, 0, 0.03, -0.07, 12); b.use('plain', '#ffd58a', { v: 0, em: 2.2 }); b.blob(0.013, 0.03, 0.013, 0, 0.1, -0.07, { d: 4, amp: 0 }) }
  for (let i = 0; i < 8; i++) { const a = i / 8, z = (i + 1) / 8, w = (t: number) => 0.1 * (1 - t * 0.35), d = (t: number) => 0.05 + 0.05 * Math.sin(Math.PI * t); s.use('cloth', cloth, { v: 0.03 }); s.quad([-w(a), 0.08 + a * 0.24, d(a)], [w(a), 0.08 + a * 0.24, d(a)], [w(z), 0.08 + z * 0.24, d(z)], [-w(z), 0.08 + z * 0.24, d(z)]) }
  g.add(b.mesh(uber), s.mesh(uberDouble)); g.name = 'shop:a boat of the village'; c.spaces.world.scene.add(g); return g
}
const launch = () => { const p = barkTest.paths[0]?.getPointAt(0.04); return p ? { x: p.x, z: p.z } : { x: basin.x, z: basin.z } }
const steps = (): Step[] => [
  { text: 'Set a bark boat on the channel', done: line() >= 0 || BASIN.kept.length > 0, at: launch() },
  { text: 'Write a line on the sail', done: line() >= 0, at: { x: basin.x, z: basin.z } },
  { text: 'Look in the village fountain', count: back() ? undefined : 'tomorrow', done: has('bo-read'), at: { x: FOUNTAIN.x, z: FOUNTAIN.z } },
  { text: 'Be on the pier when it is dark', count: dark() ? undefined : 'evening', done: has('bo-pier'), at: PIER }]

async function write() {
  if (busy) return; busy = true
  try {
    const k = await say('The newest boat comes round, close enough to touch. There is room for one line on the sail.', LINES.map(l => l.say)); if (k < 0 || k >= LINES.length) return
    did('bo-w' + k); S.sail = day(); const q = BASIN.kept[BASIN.kept.length - 1]; if (q) q.day = c.clock.day - 1 /* it leaves tonight, and not the night after */; c.audio.play('rustle', { pitch: 1.5 }); c.ui.toast('It takes the line round with it. The channel runs down to the village, and the water goes on in the night.', { kind: 'good', title: LINES[k].say }); leads.refresh(); c.save.write()
  } finally { busy = false }
}
async function read() {
  if (busy) return; busy = true
  try { const l = LINES[line()]; await say(`Your boat. "${l.say}" And somebody has turned the sail over.`); await say(`"${l.back}"`); await say(l.note); did('bo-read'); BASIN.gone.pop(); c.ui.toast('It goes on by itself, over the lip and down towards the lake. It will be at the pier by dark.', { kind: 'good' }); leads.refresh(); c.save.write() } finally { busy = false }
}
async function readTheirs() { if (busy) return; busy = true; try { const q = today(); await say(q.say ? `${q.of}. "${q.say}"` : `${q.of}. There is nothing on it. It is a boat.`); S.did = S.did.filter(k => !k.startsWith('bo-day')); did('bo-day' + day()) } finally { busy = false } }

export function setupBoats(ctx: Ctx) {
  c = ctx; const V = (q: { x: number; z: number }, y: number) => new THREE.Vector3(q.x, y, q.z), use = (q: { x: number; z: number }, y: number, r: number, prompt: () => string | null, f: () => void) => ctx.interactables.add({ space: 'world', position: V(q, y), radius: r, priority: 1.3, prompt, interact: f })
  leads.add({ id: 'boats', title: 'A boat with something written on it', who: 'Wick', status: () => has('bo-pier') ? 'done' : line() >= 0 || has('co-aloud') || BASIN.n > 0 && BASIN.kept.length > 0 ? 'open' : 'hidden', at: () => ({ x: basin.x, z: basin.z }), steps })
  use(basin, basin.y + 0.2, basin.r + 1.5, () => busy || line() >= 0 || !BASIN.kept.length ? null : 'Write on the sail', () => void write())
  use(FOUNTAIN, heightAt(FOUNTAIN.x, FOUNTAIN.z) + 0.7, FOUNTAIN.r + 1.3, () => busy ? null : back() && !has('bo-read') ? 'Look at your boat' : theirs() && !has('bo-day' + day()) ? 'Read the sail' : null, () => void (has('bo-read') ? readTheirs() : read()))
}
/** The morning after the first answer, and every morning from then on, somebody has sent one of their own. */
const theirs = () => has('bo-read') && day() > S.sail + 1 && c.clock.hour >= 6 && c.clock.hour < 20
let slow = 0
export function boatsTick(dt: number) {
  if (!c || c.space.id !== 'world') return; const P = c.player.position, fountain = Math.hypot(P.x - FOUNTAIN.x, P.z - FOUNTAIN.z), pier = Math.hypot(P.x - PIER.x, P.z - PIER.z)
  if ((slow += dt) > 0.5) { slow = 0
    const on = theirs() && fountain < 70; if (on && sentDay !== day()) { if (sent) { sent.removeFromParent(); sent.traverse(o => (o as THREE.Mesh).geometry?.dispose()) } sent = build(today().cloth, false); sentDay = day() } if (sent) sent.visible = on
    const lit = has('bo-read') && dark() && pier < 95; if (lit && !out.length) out = AFLOAT.map(([x, z, k], i) => { const m = build(SAILS[k].cloth, true); m.scale.setScalar(2.5); return { m, l: lamp(x, 0.6, z, '#ffb255', 0.8, 1, true), a: i * 1.9 } }); for (const q of out) { q.m.visible = lit; q.l.on = lit ? 1 : 0 }
    stay = lit && pier < 9 && !c.input.locked && !c.ui.openPanel ? stay + 0.5 : 0; if (stay > 1.5 && !has('bo-pier')) { did('bo-pier'); c.audio.play('done', { volume: 0.5 }); c.ui.toast('Yours has come out by the ninth lantern, and it is not the only one. Somebody has put a night-light in each of them.', { kind: 'good', title: 'Six small lights' }); leads.refresh(); c.save.write() }
  }
  if (sent?.visible) { const a = c.time * 0.16, R = 0.72; sent.position.set(FOUNTAIN.x + Math.cos(a) * R, heightAt(FOUNTAIN.x, FOUNTAIN.z) + 0.52 + 0.006 * Math.sin(c.time * 2.3), FOUNTAIN.z + Math.sin(a) * R); sent.rotation.set(0, -a + 0.2 * Math.sin(c.time * 0.5), 0.06 * Math.sin(c.time * 1.6)) }
  if (out.length && out[0].m.visible) out.forEach((q, i) => { const [x, z] = AFLOAT[i], t = c.time * 0.12 + q.a, X = x + Math.cos(t) * 0.35, Z = z + Math.sin(t * 1.3) * 0.3; q.m.position.set(X, 0.02 + 0.012 * Math.sin(c.time * 1.7 + q.a), Z); q.m.rotation.set(0.04 * Math.sin(c.time * 1.3 + q.a), q.a + 0.3 * Math.sin(c.time * 0.2 + q.a), 0.06 * Math.sin(c.time * 1.5 + q.a)) })
}
export const boatsTest = { steps, PIER, basin, FOUNTAIN, AFLOAT, line, theirs }
dev({ group: 'People', label: 'A line on the sail', find: 'boats bark fountain pier aqueduct', state: () => line() < 0 ? 'Nothing written yet' : has('bo-pier') ? 'They send their own now' : has('bo-read') ? 'On the pier after dark' : back() ? 'In the fountain' : 'On its way', actions: { 'To the basin': x => x.player.teleport(basin.x + basin.r + 0.9, basin.z, -1.57), 'To the fountain': x => x.player.teleport(FOUNTAIN.x + 2, FOUNTAIN.z, -1.57), 'To the pier': x => x.player.teleport(PIER.x, PIER.z, 2.2), Forget: () => { S.did = S.did.filter(k => !k.startsWith('bo-')) } } })
