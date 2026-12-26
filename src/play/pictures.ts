/** "I have only ever seen it from inside": four neighbours who cannot go and look, and a sketchbook that can. Three half-log seats with something worth drawing before them; the drawing goes to whoever asked, who looks at it for longer than one expects.
 *  From then on it hangs under a small roof near their door, and on their page in the field notes. Words: docs/refs/almanac.md, `pictures`. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { leads } from '../core/leads.ts'
import { Batch } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { bodies, body } from '../shop/folk.ts'
import { converse, easy, news, speak, specials } from '../shop/talk.ts'
import { givenDrawings } from '../ui/registry.ts'
import { clearGround } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { heightAt, pathDist } from '../world/layout.ts'
import { drawings, holdUp, picnicTest, type Seat, sit, type Subject } from './picnic.ts'

type Who = 'isolde' | 'osric' | 'fennimore' | 'wick'
/** For whoever hangs words on it: the drawing made for each (a picture's address), and the day it was given. */
export const PICTURES = { made: {} as Partial<Record<Who, string>>, given: {} as Partial<Record<Who, number>> }
interface Want { name: string; seat: number; of: Subject; todo: string; got: string; say: string[]; said: string; /** where it hangs */ hang: [number, number, number] }
const WANT: Record<Who, Want> = {
  isolde: { name: 'Isolde', seat: 0, of: { id: 'isolde', name: 'Lavender Steps', at: [184, 10, 27], fov: 12, dab: rows }, todo: 'Isolde has only ever seen her field from inside. Draw it from Kite Overlook', got: 'Lavender Steps, from above. Isolde has only ever seen it from inside.', hang: [178.2, 40.4, -2.3],
    say: ['...', 'They are not straight.', '...', 'Third row. That is where I sat down, the day the knee went. I never had it replanted. One sees it from up there.', 'It is a very good line.'], said: '"Third row. That is where I sat down, the day the knee went. It is a very good line."' },
  wick: { name: 'Wick', seat: 0, of: { id: 'wick', name: 'Mosswick', at: [92, 9, 106], fov: 13 }, todo: 'Wick asked whether one can see the clock from Kite Overlook. Draw the village from there', got: 'The village, from Kite Overlook. The clock is the size of a crumb. Wick asked about that.', hang: [97.5, 95.3, -0.55],
    say: ['...', 'It\'s so small.', 'It\'s, look, it\'s that small, and I\'ve been, for *years*.', '...', 'Can I keep this where I can see it? No. Can I keep it where I can see it from the ladder?'], said: '"It\'s that small, and I\'ve been, for years."' },
  osric: { name: 'Osric', seat: 1, of: { id: 'osric', name: 'The Listening Stones', at: [-36, 14.6, -184], fov: 58 }, todo: 'Osric used to walk up to the Listening Stones with a sandwich, when his knees were better. Draw them', got: 'The Stones, with the afternoon on them. Osric\'s knees no longer go up there.', hang: [31.2, -6.4, 2.4],
    say: ['...', 'You have put the sun on it. Then it is still warm.', 'I left half a sandwich there, for whoever came next.', 'I am sorry, I do not suppose that it kept.'], said: '"You have put the sun on it. Then it is still warm."' },
  fennimore: { name: 'Fennimore', seat: 2, of: { id: 'fennimore', name: 'The Aqueduct', at: [17, 11, -136], fov: 62 }, todo: 'Fennimore has sold the Aqueduct twice and never dared to go and look. Draw it', got: 'The Aqueduct. Fennimore has sold it twice, and never seen it.', hang: [95.4, 117.6, -0.2],
    say: ['...', 'So it *is* there.', 'I told them that it had eleven arches.', '...', 'Seven. And two of those are being polite. I owe two people four arches each, my dear, and I know exactly where they live.'], said: '"So it is there. I told them that it had eleven arches."' },
}
/** Isolde's rows, a line of the brush for every third; and in the third of those the gap that she never had replanted. */
function rows(g: CanvasRenderingContext2D, to: (x: number, y: number, z: number) => [number, number]) {
  for (let k = 0, row = 16; row >= -16; row -= 3, k++) for (let i = -31; i < 31; i += 0.45) { const x = 184 + i, z = 26 + row * 1.9 + Math.sin(i * 0.09) * 2.4, d = Math.hypot(i, z - 26); if (d > 31 || d < 6.5 || pathDist(x, z) < 2.4) continue; const gap = k === 8 && i > -20 && i < -12; const [a, b] = to(x, heightAt(x, z) + 0.45, z), q = 0.5 + 0.5 * Math.sin(i * 7.3 + row * 3); g.fillStyle = gap ? '#a9bf8a' : q > 0.6 ? '#a07fe0' : q > 0.25 ? '#7f5cc8' : '#5d3fa0'; g.beginPath(); g.ellipse(a + Math.sin(i * 31) * 1.6, b + Math.sin(i * 17 + row) * 0.8, 4.4 + q, 1.9 + q, Math.sin(i * 5) * 0.4, 0, 7); g.fill() }
}
const IDS = Object.keys(WANT) as Who[], out = Math.atan2(130, -36)
const SEATS: Seat[] = [{ x: 116 + Math.cos(out) * 13.6 + Math.sin(out) * 1.7, z: -170 + Math.sin(out) * 13.6 - Math.cos(out) * 1.7, yaw: 0.1, up: 0.36 }, { x: -36, z: -166, yaw: Math.PI, up: 0.36 }, { x: 36.5, z: -106, yaw: Math.atan2(17 - 36.5, -136 + 106), up: 0.36 }]
const hung = new Map<Who, THREE.Group>()
function hang(ctx: Ctx, who: Who) {
  const url = PICTURES.made[who]; hung.get(who)?.removeFromParent(); hung.delete(who); if (!url || !PICTURES.given[who]) return
  const [x, z, yaw] = WANT[who].hang, g = new THREE.Group(), b = new Batch(9800 + IDS.indexOf(who)); b.use('wood', '#8a6340', { v: 0.06 }); b.beam([0, -0.3, -0.05], [0, 1.62, -0.05], 0.09, 0.08); b.use('wood', '#6b4a30', { v: 0.06 }); b.box(0.98, 0.035, 0.24, 0, 1.6, 0.06, 0, 0.6, 0, 0.008); b.box(0.98, 0.035, 0.24, 0, 1.6, -0.14, 0, -0.6, 0, 0.008)
  b.use('wood', '#c79a5a', { v: 0.04 }); for (const s of [1, -1]) { b.box(0.86, 0.05, 0.05, 0, 1.17 + s * 0.32, 0.02, 0, 0, 0, 0.01); b.box(0.05, 0.69, 0.05, s * 0.41, 1.17, 0.02, 0, 0, 0, 0.01) } b.use('plain', '#f6efdd'); b.box(0.8, 0.6, 0.02, 0, 1.17, 0.005); g.add(b.mesh(uber))
  const t = new THREE.Texture(), im = new Image(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; im.onload = () => { t.image = im; t.needsUpdate = true }; im.src = url; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.555), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.position.set(0, 1.17, 0.018); m.receiveShadow = true; g.add(m)
  g.name = 'play:drawing ' + who; const w = ctx.spaces.world; g.position.set(x, w.groundAt(x, z), z); g.rotation.y = yaw; w.scene.add(g); clearGround(x, z, 0.5); hung.set(who, g)
}
const note = (who: Who) => { const w = WANT[who], url = PICTURES.made[who]; if (url && PICTURES.given[who]) givenDrawings.set(w.name, { url, said: w.said }); else givenDrawings.delete(w.name) }
const all = (ctx: Ctx) => { for (const w of IDS) { hang(ctx, w); note(w) } }
export function pictures(ctx: Ctx) {
  const w = ctx.spaces.world; for (const [i, s] of SEATS.entries()) {
    s.see = IDS.filter(k => WANT[k].seat === i).map(k => WANT[k].of); if (!i) s.yaw = Math.atan2(140 - s.x, 66 - s.z); const y = heightAt(s.x, s.z), b = new Batch(9790 + i); b.use('bark', '#7d6248'); b.tube([[-0.55, 0.15, 0], [0, 0.15, 0], [0.55, 0.15, 0]], 0.19, 14); b.use('wood', '#c9a274', { v: 0.06 }); b.box(1.14, 0.05, 0.44, 0, 0.335, 0, 0, 0, 0, 0.012); const m = b.mesh(uber); m.name = 'play:log seat'; m.position.set(s.x, y - 0.02, s.z); m.rotation.y = s.yaw; w.scene.add(m)
    clearGround(s.x, s.z, 1.3); for (const d of [0, 2, 4]) removeShrubs(s.x + Math.sin(s.yaw) * d, s.z + Math.cos(s.yaw) * d, 1.8)
    ctx.interactables.add({ space: 'world', position: new THREE.Vector3(s.x, y + 0.4, s.z), radius: 1.7, priority: 1.5, prompt: () => picnicTest.S.on || picnicTest.S.t < 0.6 || ctx.player.carried ? null : picnicTest.S.n ? 'Sit down with the sketchbook' : 'A good place to draw from', interact: () => picnicTest.S.n ? sit(ctx, s) : ctx.ui.toast('It would make a drawing. There is a sketchbook on the blanket at Blossom Walk, for anybody who sits down.', { kind: 'info' }) })
  }
  drawings.on = (of, url) => { const who = of?.id as Who | undefined; if (!who || !WANT[who]) return; const had = !!PICTURES.given[who]; if (!had) PICTURES.made[who] = url; ctx.save.write(); ctx.ui.toast(had ? `${of!.name}, once more. Kept with your photographs: ${WANT[who].name} would not part with the first.` : `${WANT[who].got} One for them, and one kept with your photographs.`, { kind: 'good' }) }
  const hand = (b: typeof bodies[number]) => { const who = b.v.id as Who, w = WANT[who]; if (!w || !PICTURES.made[who] || PICTURES.given[who]) return null
    return easy(async () => { holdUp(PICTURES.made[who]!); ctx.audio.play('rustle', { volume: 0.4 }); try { await speak(ctx, b, w.say) } finally { holdUp(null) } PICTURES.given[who] = Math.max(1, ctx.clock.day); hang(ctx, who); note(who); ctx.audio.play('done', { volume: 0.7 }); ctx.save.write(); ctx.ui.toast(IDS.every(k => PICTURES.given[k]) ? 'Four drawings, in four places where somebody can see them. They are on each one\'s page in your field notes.' : `It hangs near ${w.name}'s ${who === 'wick' ? 'ladder' : 'door'} from now on, and on their page in your field notes.`, { kind: 'good' }) }) }
  specials.unshift((_, b) => hand(b)); news.unshift((_, b) => { const f = hand(b); return f && (async () => { await f(); return null as never /* nothing more to say */ }) }) /* the first time you meet, it follows the how-do-you-do */
  ctx.save.slice('pictures', { save: () => ({ ...PICTURES }), load: (d: Partial<typeof PICTURES>) => { PICTURES.made = d.made ?? {}; PICTURES.given = d.given ?? {}; all(ctx) } })
  for (const b of bodies) { const k = b.v.id as Who, w = WANT[k]; if (w) ctx.interactables.add({ space: 'world', position: b.pos, radius: 3, priority: 2.5, prompt: () => PICTURES.made[k] && !PICTURES.given[k] && b.rig && !b.inside && !b.busy && !ctx.player.carried ? `Give ${w.name} the drawing` : null, interact: () => void converse(ctx, b) }) }
  const blossom = () => ({ x: picnicTest.AT.x, z: picnicTest.AT.z }), person = (k: Who) => { const b = bodies.find(q => q.v.id === k); return b && !b.inside ? { x: b.pos.x, z: b.pos.z } : { x: WANT[k].hang[0], z: WANT[k].hang[1] } }
  leads.add({ id: 'pictures', title: 'Only ever seen from inside', who: 'Isolde', at: blossom, status: () => IDS.every(k => PICTURES.given[k]) ? 'done' : picnicTest.S.n || Object.keys(PICTURES.made).length ? 'open' : 'hidden',
    steps: () => [{ text: 'Draw something at Blossom Walk', done: picnicTest.S.n > 0, at: blossom() }, ...[...IDS].sort((a, b) => +!!PICTURES.made[b] - +!!PICTURES.made[a]).map(k => ({ text: PICTURES.given[k] ? `${WANT[k].name} has the drawing` : PICTURES.made[k] ? `Give ${WANT[k].name} the drawing of ${WANT[k].of.name.replace(/^The /, 'the ')}${bodies.find(q => q.v.id === k)?.inside && (ctx.clock.hour > 19 || ctx.clock.hour < 9) ? '. They have gone in for the night' : ''}` : WANT[k].todo, done: !!PICTURES.given[k], at: PICTURES.made[k] ? person(k) : { x: SEATS[WANT[k].seat].x, z: SEATS[WANT[k].seat].z } }))] })
  const go = (i: number) => (c: Ctx) => { picnicTest.S.n ||= 1; const s = SEATS[i]; c.player.teleport(s.x - Math.sin(s.yaw) * 1.3, s.z - Math.cos(s.yaw) * 1.3, s.yaw) }
  dev({ group: 'Activities', label: 'Drawings for four', find: 'pictures sketch isolde osric fennimore wick overlook stones aqueduct', state: () => `drawn ${Object.keys(PICTURES.made).length}, given ${Object.keys(PICTURES.given).length}`, actions: { Overlook: go(0), Stones: go(1), Aqueduct: go(2), 'Start again': c => { PICTURES.made = {}; PICTURES.given = {}; all(c) } } })
}
export const picturesTest = { PICTURES, WANT, SEATS, body, hung }
