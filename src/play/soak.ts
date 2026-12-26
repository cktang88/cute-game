/** The Terraces: sit in a pool for a while and somebody comes up the steps and gets in further along. In hot water people say things that they do not say in the square. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { pans3 as PANS } from '../explore/places/farm.ts'
import { arrive, type Body, bodies, body, release, send } from '../shop/folk.ts'
import { heightAt, pathDist } from '../world/layout.ts'
import { glance } from './still.ts'
/** Each talk: what they say, then what you may answer, and what comes of it. */
type Talk = { a: string[]; q: [string, string][] }
const TALKS: Record<string, [string, Talk[]]> = {
  barnaby: ['Barnaby', [
    { a: ['I had a line about steam. It went.', 'That is the trouble with the subject.'], q: [['Say it anyway.', 'It was "up". That was all of it. It looked longer on the page.'], ['Let it go.', 'I did. You can see it leaving.']] },
    { a: ['People think I keep the pools hot. I don\'t. I keep them company.'], q: [['It is a good job.', 'It is, isn\'t it. I keep waiting for someone to come and explain that it isn\'t one.'], ['Who does heat them?', 'Down there? I asked once. I put my ear on the stone. It said "hm".']] },
    { a: ['Can I ask you something? When you read something of your own, afterwards, does it still sound like you?'], q: [['Sometimes.', 'Oh good. Sometimes is what I get, too.'], ['Never.', 'No. It is like finding your own hat on a stranger.']] }]],
  dorrit: ['Dorrit', [
    { a: ['Don\'t look at my feet. Those are thirty years of other people\'s news.'], q: [['They have earned it.', 'They have. I tell them so on the hill. They don\'t answer. They\'re *feet*.'], ['I was not looking.', 'You were, and quite right. That one\'s been to the Falls and back twice today.']] },
    { a: ['I\'ll tell you what I like. A letter with nothing on the back. It means they said all of it.'], q: [['And with something on the back?', 'Then it\'s the back that matters. It always is. Nobody writes the important bit first.'], ['Do you write letters?', 'Me? No. Who\'d bring them?']] }]],
  fennimore: ['Fennimore', [
    { a: ['One keeps one\'s hat on, and one is still merely damp. It is very levelling. I dislike it enormously.', 'I come twice a week.'], q: [['Your secret is safe.', 'Everyone\'s is, in here. It is the only honest shop in the valley, and it sells nothing.'], ['Only twice?', 'I said "twice". I did not say that I was a man of my word.']] },
    { a: ['Do you know what nobody has ever tried to sell me? A bath. A good, hot one. Six years, and not a single offer.'], q: [['What would you pay?', 'Oh, everything. That is why one should never tell me the price.'], ['It would be hard to carry.', 'My dear neighbour, so is regret, and I have a cupboard of it.']] }]],
  wick: ['Wick', [
    { a: ['It\'s the only place I can\'t hear the clock. I can feel it, though. No. No, that\'s me.'], q: [['Breathe out.', 'I did. I have. Is there another one after that? There is. That\'s nice. That\'s going all right.'], ['What does it feel like?', 'Like somebody about to say something. Seven minutes from now.']] },
    { a: ['I brought a hinge. I don\'t know why. It\'s in my hand. It\'s been in my hand the whole time.'], q: [['It may like the heat.', 'It does! It\'s gone quiet. Listen. Well, no, you can\'t. That\'s the point.'], ['Put it on the side.', 'Yes. On the side. There. It\'s on the side. I can still see it.']] }]],
  isolde: ['Isolde', [
    { a: ['This knee was applauded in eleven cities. Now it tells me when it will rain.'], q: [['Is it right?', 'It is never wrong. It was a very good knee.'], ['Which city was best?', 'The one where nobody clapped. They had forgotten to. You could hear them forgetting.']] },
    { a: ['Do not slump. The water is holding you up. Let it think that it is a pleasure.'], q: [['Like this?', 'Better. Now stop doing it, and keep it.'], ['I like to slump.', 'So do I. I have waited forty years to say so to somebody.']] }]],
  bettony: ['Bettony', [
    { a: ['Budge up, pet. No, stay there. I only like saying it.'], q: [['How is the jam?', 'It\'s jam. It\'s all right. I\'ll tell you a thing, I have toast with *nothing* on it. Not a word.'], ['Lovely in here.', 'It\'s the one place where nobody can bring me a jar back.']] },
    { a: ['You look better than when you came. You\'d a face like a shut door. I didn\'t like to say it then.'], q: [['And now?', 'Ajar.'], ['You did say it.', 'smug|Did I? Well. Somebody ought to.']] }]],
  tilly: ['Tilly', [
    { a: ['There is flour in this water now. There always is, after me.', 'Somebody will make a very thin bread of it.'], q: [['How is the mill?', 'Turning. I left it to turn. It has never needed me as much as I tell people.'], ['Stay a while.', 'I have only one speed. This is it.']] }]],
  nettle: ['Nettle', [
    { a: ['I could sell this. Bottle it. "Water, been hot."', 'I\'d never part with it.'], q: [['I would buy one.', 'You see, that\'s how it starts. Then you\'ve one, and I\'ve one less, and we\'re neither of us happy.'], ['It would be cold by then.', 'That\'s what the *label\'s* for.']] }]],
  sable: ['Sable', [
    { a: ['You may stay in. I have looked at the matter, and there is no hedge involved.'], q: [['Thank you.', 'Do not thank me. It will be written down that you were quiet, and that it was warm.'], ['Do you ever rest?', 'I am doing it now. It is indistinguishable. I have been told so by several people.']] }]],
  osric: ['Osric', [
    { a: ['One sees the lanterns from up here. I do not count them. There are nine on the left side.'], q: [['They look well.', 'Do they? One tries not to have a view. But they do, don\'t they.'], ['You never miss an evening.', 'I would not know how to explain it to the ninth one.']] }]],
}
const S = { t: 0, with: '' as string, said: {} as Record<string, number>, last: '', here: false, pan: -1, talking: false, wait: 0, seen: 0 }, at = new THREE.Vector3(0, -99, 0)
let who: Body | null = null
const panOf = (p: THREE.Vector3) => PANS.findIndex(q => Math.hypot(p.x - q.x, p.z - q.z) < q.r && Math.abs(p.y - q.y) < 1.1)
/** who is free, awake, and not where you would see them go */
function pick(ctx: Ctx) { const h = ctx.clock.hour, P = ctx.player.position; if (h > 22.5 || h < 7) return null; const l = Object.keys(TALKS).filter(id => { const b = bodies.find(q => q.v.id === id); return b && !b.busy && !b.inside && id !== S.last && Math.hypot(b.pos.x - P.x, b.pos.z - P.z) > 0 && (Math.hypot(b.pos.x - P.x, b.pos.z - P.z) > 70 || Math.hypot(b.pos.x - P.x, b.pos.z - P.z) < 34) }); if (!l.length) return null; l.sort((a, b) => (S.said[a] ?? 0) - (S.said[b] ?? 0) || (a === 'barnaby' ? -1 : b === 'barnaby' ? 1 : 0)); return body(l[0]) }
function come(ctx: Ctx, mine: number, b: Body) {
  const m = PANS[mine], l = PANS.map((q, i) => ({ q, i, d: Math.hypot(q.x - m.x, q.z - m.z) + Math.abs(q.y - m.y) * 1.5 + (q.up ? 9 : 0) })).filter(e => e.i !== mine).sort((a, c) => a.d - c.d)[0]; if (!l) return; const P = ctx.player.position, q = l.q, a = Math.atan2(P.x - q.x, P.z - q.z), sx = q.x + (Math.cos(a) * 0.42 + Math.sin(a) * 0.36) * q.r, sz = q.z + (Math.cos(a) * 0.36 - Math.sin(a) * 0.42) * q.r
  S.pan = l.i; who = b; S.with = b.v.id; S.here = false; S.wait = 0; b.busy = 'cafe'
  if (Math.hypot(b.pos.x - P.x, b.pos.z - P.z) > 40) { let e = { x: 140, z: 122 }, best = 1e9; for (let k = 0; k < 24; k++) { const an = k / 24 * 6.283, x = P.x + Math.sin(an) * 24, z = P.z + Math.cos(an) * 24, c = ctx.cam.camera, v = new THREE.Vector3(x, heightAt(x, z) + 1, z).project(c), s = pathDist(x, z) + (v.z < 1 && Math.abs(v.x) < 1.2 ? 30 : 0); if (s < best) { best = s; e = { x, z } } } arrive(ctx, b, { ...e, yaw: 0 }); b.busy = 'cafe'; b.inside = false }
  send(b, { x: sx, z: sz, yaw: a, seat: 0.03 })
}
function leave(ctx: Ctx) { if (!who) return; const b = who; who = null; S.with = ''; S.here = false; at.y = -99; b.look = null; release(ctx, b) }
async function talk(ctx: Ctx) {
  const b = who; if (!b || S.talking) return; S.talking = true; const [name, T] = TALKS[b.v.id], n = S.said[b.v.id] ?? 0, t = T[n % T.length], line = (s: string) => { const m = /^(\w+)\|/.exec(s); return { who: name, text: m ? s.slice(m[0].length) : s, mood: (m?.[1] ?? 'neutral') as 'neutral' } }
  b.rig?.talk(true); try { const k = await ctx.ui.dialogue(t.a.map(line), t.q.map(q => q[0])); if (k >= 0 && t.q[k]) await ctx.ui.dialogue([line(t.q[k][1])]); S.said[b.v.id] = n + 1; S.last = b.v.id; ctx.save.write() } finally { b.rig?.talk(false); S.talking = false; S.wait = 9 } if (S.seen !== ctx.clock.day && ctx.player.state === 'sit') { S.seen = ctx.clock.day; const P = ctx.player.position, m = new THREE.Vector3((P.x + b.pos.x) / 2, Math.max(P.y, b.pos.y) + 0.5, (P.z + b.pos.z) / 2), a = Math.atan2(P.x - b.pos.x, P.z - b.pos.z), side = (k: number) => new THREE.Vector3(m.x + Math.sin(a + k) * 5.2, 0, m.z + Math.cos(a + k) * 5.2), l = side(1.45), r = side(-1.45), f = heightAt(l.x, l.z) < heightAt(r.x, r.z) ? l : r; f.y = Math.max(m.y + 0.9, heightAt(f.x, f.z) + 1); glance(ctx, { from: f, to: m, fov: 44, secs: 6, say: 'Two heads, and a good deal of steam. Nobody is in a hurry.' }) }
}
export function soak(ctx: Ctx) {
  if (!PANS.length) return; ctx.interactables.add({ space: 'world', position: at, radius: 9, priority: 3, prompt: () => who && S.here && !S.talking && S.wait <= 0 && ctx.player.state === 'sit' ? `Talk to ${TALKS[who.v.id][0]}` : null, interact: () => void talk(ctx) })
  ctx.save.slice('soak', { save: () => ({ said: S.said, last: S.last }), load: (d: Partial<typeof S>) => { S.said = d.said ?? {}; S.last = d.last ?? '' } })
  dev({ group: 'Activities', label: 'Soaking, and who gets in', find: 'terraces springs soak pool talk', state: () => S.with || 'nobody', actions: { Go: c => { const q = PANS[1]; c.player.teleport(q.x - q.r, q.z, Math.PI / 2) }, 'Somebody comes': () => { S.t = 99 } } })
}
export function soakTick(ctx: Ctx, dt: number) {
  if (!PANS.length) return; const P = ctx.player.position; if (!who && Math.hypot(P.x - PANS[0].x, P.z - PANS[0].z) > 40) { S.t = 0; return }
  const i = ctx.player.state === 'sit' ? panOf(P) : -1; S.wait = Math.max(0, S.wait - dt)
  if (i < 0) { S.t = Math.max(0, S.t - dt * 3); if (who && !S.talking && S.t <= 0) leave(ctx); return } S.t = Math.min(who ? 9 : 99, S.t + dt)
  if (!who) { if (S.t > 6) { S.t = 0; const b = pick(ctx); if (b) come(ctx, i, b) } return }
  const b = who; if (b.there && !S.here) { S.here = true; S.wait = 1.5; ctx.audio.play('splash', { at: b.pos, volume: 0.35 }) } if (S.here) { at.set((P.x + b.pos.x) / 2, P.y + 0.3, (P.z + b.pos.z) / 2); b.look = S.talking || Math.sin(ctx.time * 0.31) > 0.2 ? new THREE.Vector3(P.x, P.y + 0.7, P.z) : null }
}
export const soakTest = { S, PANS, get who() { return who && { id: who.v.id, there: who.there, pos: who.pos.toArray().map(v => +v.toFixed(2)), seated: who.seated } } }
