/** The stall: goods on real spots, villagers who come and look at them, and an honesty box for when you are out. */
import * as THREE from 'three'
import type { Collider, Ctx, Interactable } from '../core/types.ts'
import { heightAt, rng } from '../world/layout.ts'
import { lamp } from '../explore/kit.ts'
import { clearGround } from '../world/flora/api.ts'
import { aside, bodies, release, send, type Body } from './folk.ts'
import { decode } from './jewelry/spec.ts'
import { buildStall, SPOTS } from './stallmodel.ts'
import { batch } from '../bake/display.ts'
import { display } from './display.ts'
import { forget, keep, type Block } from './cost.ts'
import { litter } from './litter.ts'
import { style } from './jewelry/bench.ts'
import { tryOn, type Trial } from './jewelry/tryon.ts'
import { afford, now, person, S, h, warm } from './state.ts'
import { ate, hungry, days, demand, demandNote, noteSale, outright, saved, spend } from './market.ts'
import { base, score, willing } from './taste.ts'
import { interaction } from '../core/interact.ts'
import { bubble, hush, saying } from './bubble.ts'
import { converse, wearIt } from './talk.ts'
import { lazyIcon } from '../ui/journal.ts'
import { uiIcon } from '../ui/icons.ts'

export const STALL = { x: 92, z: 95.6 }
const at = (x: number, y: number, z: number) => new THREE.Vector3(STALL.x + x, Y + y, STALL.z + z)
// real light at night, from the pool the explore stream moves about; it collects these when it sets up, so they are placed at import
for (const [x, z, h, p] of [[STALL.x - 0.9, STALL.z + 1.75, 1.8, 0.5], [86.2, 98.3, 1.5, 0.4], [74.9, 99.1, 1.7, 0.45], [77.4, 108.4, 1.6, 0.4]]) lamp(x, heightAt(x, z) + h, z, '#ffbe6e', 0.01, p)
let Y = 0, model: THREE.Object3D | null = null; const shown: (THREE.Group | null)[] = Array(14).fill(null), ids: string[] = Array(14).fill(''), cols: Collider[] = [], R = rng(777)
export const open = (i: number) => SPOTS[i].tier <= S.tier
/** for looking at: where each thing on the stall stands */ export const wareAt = () => shown.flatMap(g => g ? [g.position.clone()] : [])
export const fairOf = (ctx: Ctx, id: string) => Math.max(1, ctx.items.get(id).value)

// ---------------------------------------------------------------- what stands on it
/** the little brass foot a price card stands in */
let clip: THREE.BufferGeometry | null = null, clipMat: THREE.Material | null = null
const clipGeo = () => new THREE.LatheGeometry([[0, 0], [0.036, 0], [0.038, 0.005], [0.028, 0.012], [0.014, 0.018], [0.012, 0.026], [0, 0.026]].map(q => new THREE.Vector2(q[0], q[1])), 20).scale(1.35, 1, 0.95)
function tag(price: number | string) {
  const c = document.createElement('canvas'); c.width = 96; c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#f6eeda'; g.fillRect(0, 0, 96, 64); g.strokeStyle = '#14302f66'; g.lineWidth = 2; g.strokeRect(5, 5, 86, 54); g.fillStyle = '#7c1f3f'; g.font = `${typeof price === 'string' ? 25 : 34}px "Dela Gothic One", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(price), 48, 35, 78)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  const geo = new THREE.BufferGeometry(), w = 0.052, H = 0.068, d = 0.03; geo.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, d, w, 0, d, w, H, 0, -w, H, 0, -w, 0, -d, w, 0, -d, w, H, 0, -w, H, 0], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0.02, 0, 0.02, 0.02, 0, 0.02], 2)); geo.setIndex([0, 1, 2, 0, 2, 3, 5, 4, 7, 5, 7, 6]); geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.position.y = 0.016; const o = new THREE.Group(); o.add(m, new THREE.Mesh(clip ??= clipGeo(), clipMat ??= new THREE.MeshStandardMaterial({ color: '#b98a45', roughness: 0.4, metalness: 0.6 }))); m.name = 'tag'; return o
}
export function dress(ctx: Ctx) {
  for (let i = 0; i < 14; i++) {
    const s = S.stock[i], key = s ? `${s.id}@${s.kept ? 'kept' : s.price}x${s.n ?? 1}` : ''; if (ids[i] === key) continue; ids[i] = key
    const old = shown[i]; if (old) { old.removeFromParent(); forget(old); old.traverse(o => { if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose() }); old.getObjectByName('stand')?.traverse(o => (o as THREE.Mesh).geometry?.dispose()); const t = old.getObjectByName('tag') as THREE.Mesh | undefined; if (t) { t.geometry.dispose(); const m = t.material as THREE.MeshStandardMaterial; m.map?.dispose(); m.dispose() } shown[i] = null }
    if (!s) continue
    const g = new THREE.Group(), m = new THREE.Group(), pc = decode(s.id), inner = ctx.items.model(s.id)
    if (s.id.startsWith('bk_')) { m.add(batch(ctx, s.id, s.n ?? 1)); m.position.y = 0.004; g.add(m) }
    else if (pc) { m.add(display(inner, pc.form, pc.design)); m.position.y = 0.004; g.add(m) }
    else { m.add(inner); const bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), k = Math.min(0.34 / Math.max(sz.y, 0.01), 0.36 / Math.max(sz.x, sz.z, 0.01)); m.scale.multiplyScalar(k); m.position.y = -bb.min.y * k + 0.004; m.rotation.y = -0.3 + (i % 3) * 0.3; g.add(m) }
    const t = tag(s.kept ? 'kept' : s.price); t.position.set(i % 2 ? 0.19 : -0.19, -0.046, 0.12); t.rotation.y = i % 2 ? -0.2 : 0.2; g.add(t)
    g.traverse(o => { o.castShadow = true; o.receiveShadow = true; o.userData.noReflect = true }); g.position.copy(at(SPOTS[i].p.x, SPOTS[i].p.y, SPOTS[i].p.z)); ctx.spaces.world.scene.add(g); keep('goods', g); shown[i] = g; pop[i] = 0.01
  }
}
const pop: number[] = Array(14).fill(1)
let built = -1
export function raise(ctx: Ctx) {
  if (built === S.tier) return; built = S.tier // a load asks again; most of the time nothing has changed
  const W = ctx.spaces.world; if (model) { model.removeFromParent(); forget(model) } for (const c of cols) W.colliders.delete(c); cols.length = 0
  model = buildStall(S.tier, (x, z) => heightAt(STALL.x + x, STALL.z + z) - Y); model.position.set(STALL.x, Y, STALL.z); model.traverse(o => { o.userData.noReflect = true }); W.scene.add(model)
  keep('stall', model, [[0, 0.32, 0.72, 4.8, 0.62, 1], [0, 0.7, -1.12, 4.8, 1.35, 0.08], [0, 2.5, 0.25, 5.1, 0.08, 3.1, 0.24], ...[-1, 1].flatMap((s): Block[] => [[s * 2.42, 1.3, 1.25, 0.12, 2.6, 0.12], [s * 2.42, 1.3, -1.12, 0.12, 2.6, 0.12]])])
  const box = (x: number, z: number, hx: number, hz: number, y1 = 1.2) => { const c: Collider = { kind: 'box', x: STALL.x + x, z: STALL.z + z, hx, hz, y0: Y - 1, y1: Y + y1 }; cols.push(c); W.colliders.add(c) }
  box(0, 0.72, 2.5, 0.5); box(0, -1.15, 2.5, 0.12, 2.8); for (const s of [-1, 1]) box(s * 2.44, -1.15, 0.1, 0.12, 2.2) /* the ends are open behind the counter: a way in and a way out */
}

// ---------------------------------------------------------------- coins
const coins: { m: THREE.Mesh; t: number; a: THREE.Vector3; d: number }[] = []; let coinG: THREE.BufferGeometry | null = null, coinM: THREE.Material | null = null; const cv = new THREE.Vector3()
export function coinArc(ctx: Ctx, from: THREE.Vector3, n: number) {
  coinG ??= new THREE.CylinderGeometry(0.055, 0.055, 0.014, 5).rotateX(Math.PI / 2); coinM ??= new THREE.MeshStandardMaterial({ color: '#f29ab4', emissive: '#c0265a', emissiveIntensity: 0.25, metalness: 0.1, roughness: 0.35 })
  for (let i = 0; i < Math.min(12, 3 + Math.floor(n / 14)); i++) { const m = new THREE.Mesh(coinG, coinM); m.visible = false; ctx.space.scene.add(m); coins.push({ m, t: -i * 0.055, a: from.clone(), d: 0.62 + R() * 0.14 }) }
}
function coinTick(ctx: Ctx, dt: number) {
  for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i]; c.t += dt; if (c.t < 0) continue; const u = c.t / c.d; if (u >= 1) { c.m.removeFromParent(); coins.splice(i, 1); ctx.audio.play('coin', { pitch: 0.95 + (i % 5) * 0.07, volume: 0.5 }); continue } c.m.visible = true; cv.copy(ctx.player.position); cv.y += 0.7; c.m.position.lerpVectors(c.a, cv, u * u * (3 - 2 * u)); c.m.position.y += Math.sin(u * Math.PI) * 1.15; c.m.position.x += Math.sin(i * 2.4) * 0.16 * Math.sin(u * 3.14); c.m.rotation.set(c.t * 9, c.t * 7 + i, 0) }
}
/** Somebody bought slot i. */
function sell(ctx: Ctx, i: number, price: number, b: Body | null, name: string) {
  const s = S.stock[i]!; if ((s.n ?? 1) > 1) s.n!--; else S.stock[i] = null; S.sold++; if (!s.kept) noteSale(ctx, s.id); if (b) { if (s.id.startsWith('bk_')) ate(ctx, b.v); if (decode(s.id)) spend(ctx, b.v, price); const p = person(b.v.id); if (decode(s.id)) { p.bought.push(s.id); if (score(b.v, s.id) > 0.1 || !p.wearing) wearIt(b, s.id) } else p.bought.push(base(s.id)); if (p.bought.length > 24) p.bought.shift(); warm(b.v.id, 1.5 + (price < fairOf(ctx, s.id) * 0.9 ? 1 : 0)) }
  ctx.events.emit('sale', { id: s.id, petals: price, buyer: name }); return s.id
}

// ---------------------------------------------------------------- customers
interface Visit { b: Body; phase: 'come' | 'look' | /** jewelry only, see jewelry/tryon.ts */ 'try' | 'think' | 'offer' | 'pay' | 'leave'; t: number; i: number; tour: number[]; offer: number; spot: number; it: Interactable | null; first: boolean; /** come for what you kept */ due?: boolean; /** what they have on to see how it looks */ trial?: Trial }
const visits: Visit[] = [], look = new THREE.Vector3(); let next = 14
export const customers = () => visits.length
/** The one they have not used for longest. */
const usedAt = new Map<string, number>(); let uses = 0
const line = (a: string[]) => { const at = (l: string) => usedAt.get(l) ?? R() - 1, l = a.reduce((x, y) => at(y) < at(x) ? y : x); usedAt.set(l, ++uses); return l }
const head = (b: Body) => () => cv.copy(b.pos).setY(b.pos.y + (b.rig?.height ?? 1.1) + 0.05)
/** Starts a visit; `who` forces a particular villager, `sure` makes them certain to buy. */
/** What each of them says when they want it and have not got it. */
const KEEP: Record<string, string> = {
  tilly: 'I want that. I have not got {n} yet. Keep it, and I will come {when}.', osric: 'Might I ask you to put that by? I shall be round {when} with the whole {n}, and I apologise for every day of it.', bettony: 'Put that one by for me, pet, would you? I\'ll have it together {when}, I\'ve got two pies promised.',
  nettle: 'Don\'t sell that. I\'ll be here {when} with {n}, counted.', fennimore: 'I shall be back for that one {when}, my dear. I am owed money by a man who is usually honest.', dorrit: 'Can you hold on to that one? I\'ll have the {n} {when}, and I\'ll be running, so have it ready.',
  marlow: 'Hang on to that one. I\'ll look in {when}, once I\'ve sold some fish.', barnaby: 'Could you, um. Could you not sell that? I\'ve nearly got it. I\'ll come down {when}.', isolde: 'That is mine. I have not got {n} in the house. You will put it aside, and I shall come {when}.',
  sable: 'I reserve that item. I shall attend {when}, with {n} petals.', wick: 'I want to do this properly, so could you keep that one back, and I\'ll come {when}, with all of it. All of it.',
}
const WHEN = ['tomorrow', 'tomorrow', 'the day after tomorrow', 'in three days', 'in four days', 'in five days', 'in six days']
const keeping = (id: string) => S.stock.some(s => s?.kept?.who === id)
/** True if they have asked for it to be kept. */
/** They have had it on, and it suited them, and there is not enough put by. */
const NOT_TODAY: Record<string, string> = {
  tilly: 'It sat well. I will bake more.', osric: 'I had already imagined being asked about it. Do put it back, before I begin to answer.', bettony: 'Take it off me, pet, quick, before I get used to it.', nettle: 'It fits. That\'s the worst of it.',
  fennimore: 'It knew me at once, my dear. My purse did not.', dorrit: 'I\'d have run a whole round just to have people see that. I\'ll do an extra one.', marlow: 'Hm. My paw feels bare now.', barnaby: 'I had it on for a, um. For quite a long time, really. That was nice.',
  isolde: 'I stood differently in it. I will try to remember how.', sable: 'It was mine for four seconds. I shall not appeal.', wick: 'It didn\'t rattle once. I was listening. No, I can\'t, but it didn\'t rattle.' }
const sorry = (v: Visit, sc: number, poor: boolean) => { const l = v.trial && sc > 0.35 && poor ? NOT_TODAY[v.b.v.id] : ''; return l || line(v.b.v.shop.dear) }
function reserve(ctx: Ctx, b: Body, i: number, price: number) {
  const s = S.stock[i]!, n = days(ctx, b.v, price); if (n === null || keeping(b.v.id) || S.stock.filter(x => x?.kept).length > 3) return false
  s.price = price; s.kept = { who: b.v.id, day: Math.floor(ctx.clock.day) + Math.max(1, n) }; bubble(ctx, b.v.id, head(b), KEEP[b.v.id].replaceAll('{n}', String(price)).replaceAll('{when}', WHEN[Math.max(1, n)]), 7); b.rig?.mood('happy'); dress(ctx); return true
}
/** Somebody whose day it is: they walk up if you are there, and use the honesty box if you are not. */
function collect(ctx: Ctx, near: boolean) {
  const h = ctx.clock.hour, i = S.stock.findIndex((s, i) => s?.kept && Math.floor(ctx.clock.day) >= s.kept.day && !visits.some(v => v.i === i)); if (i < 0 || h < 9 || h > 19.5) return false
  const s = S.stock[i]!, b = bodies.find(q => q.v.id === s.kept!.who); if (!b) { delete s.kept; return false } if (b.busy) return false; person(b.v.id).put = Math.max(saved(ctx, b.v), s.price)
  if (!near) { S.till += s.price; tell(ctx, b, s.id, s.price, '{w} came for {i}, as arranged, and left {p}.'); sell(ctx, i, s.price, b, b.v.name); dress(ctx); return true }
  if (Math.hypot(b.pos.x - STALL.x, b.pos.z - STALL.z) > 40) { const a = Math.atan2(b.pos.x - STALL.x, b.pos.z - STALL.z); b.pos.set(STALL.x + Math.sin(a) * 26, 0, STALL.z + Math.cos(a) * 26); b.pos.y = ctx.spaces.world.groundAt(b.pos.x, b.pos.z) }
  b.busy = 'shop'; b.inside = false; visits.push({ b, phase: 'come', t: 0, i, tour: [i], offer: 0, spot: 0, it: null, first: true, due: true }); stand(visits[visits.length - 1]); return true
}
export function invite(ctx: Ctx, who?: string, sure = false) {
  const st = S.stock.map((s, i) => s && !s.kept ? i : -1).filter(i => i >= 0 && !visits.some(v => v.i === i && v.phase !== 'come')); if (!st.length) return false
  const T = now(ctx), cand = bodies.filter(b => !b.busy && !visits.some(v => v.b === b) && (who ? b.v.id === who : !b.inside && !b.wait && interaction.current !== b.it && Math.hypot(b.pos.x - STALL.x, b.pos.z - STALL.z) < 42 && T - (last[b.v.id] ?? -9) > 0.13)); if (!cand.length) return false
  const all = st; if (!who) for (let i = cand.length - 1; i >= 0; i--) if (!all.some(q => hungry(ctx, cand[i].v, S.stock[q]!.id))) cand.splice(i, 1); if (!cand.length) return false
  const fit = (b: Body) => { const l = all.filter(q => hungry(ctx, b.v, S.stock[q]!.id)); return l.length ? l : all }
  const w = cand.map(b => Math.max(...fit(b).map(i => score(b.v, S.stock[i]!.id))) + R() * 0.9), b = cand[w.indexOf(Math.max(...w))]; last[b.v.id] = T
  const lane = [0, -1.5, 1.5].find(x => !visits.some(v => v.spot === x)) ?? 0, rank = [...fit(b)].sort((x, y) => score(b.v, S.stock[y]!.id) - score(b.v, S.stock[x]!.id)), best = rank[0], tour = rank.length > 1 && !sure ? [rank[1 + Math.floor(R() * (rank.length - 1))], best] : [best]
  if (sure && Math.hypot(b.pos.x - STALL.x, b.pos.z - STALL.z) > 13) { b.pos.set(STALL.x + 7, 0, STALL.z + 8); b.inside = false }
  b.busy = 'shop'; send(b, { x: STALL.x + lane, z: STALL.z + 2.35, yaw: Math.PI }); visits.push({ b, phase: 'come', t: 0, i: tour[0], tour, offer: 0, spot: lane, it: null, first: sure }); return true
}
const last: Record<string, number> = {}
function stand(v: Visit) { const p = SPOTS[v.i].p; send(v.b, { x: STALL.x + Math.max(-2.1, Math.min(2.1, p.x + v.spot * 0.12)), z: STALL.z + 2.1, yaw: Math.PI }) }
function bye(ctx: Ctx, v: Visit) { v.trial?.off(); if (v.it) ctx.interactables.delete(v.it); v.it = null; visits.splice(visits.indexOf(v), 1); if (v.b.busy) release(ctx, v.b) }
function pay(ctx: Ctx, v: Visit, price: number) {
  const { b } = v, near = Math.hypot(ctx.player.position.x - STALL.x, ctx.player.position.z - STALL.z) < 16; const id = sell(ctx, v.i, price, b, b.v.name); if (v.it) { ctx.interactables.delete(v.it); v.it = null }
  ctx.audio.play('sell', { at: b.pos }); if (near) { coinArc(ctx, head(b)().clone(), price); ctx.inventory.petals += price } else S.till += price
  void b.rig?.act('cheer'); b.rig?.mood('happy'); bubble(ctx, b.v.id, head(b), line(b.v.shop.buy)); v.phase = 'pay'; v.t = 0; dress(ctx); onSale?.(id, b)
}
export let onSale: ((id: string, b: Body) => void) | null = null
export const whenSold = (f: typeof onSale) => { onSale = f }
/** Nobody goes on until what they said has been up long enough to read. */
const read = (v: Visit) => v.t > 10 || !saying(v.b.v.id)
function visitTick(ctx: Ctx, dt: number) {
  for (const v of [...visits]) {
    const { b } = v, s = S.stock[v.i]
    if (v.trial) { const gone = b.busy === 'talk' || !s || s.id !== v.trial.id; if (v.phase === 'try' && (gone || !v.trial.tick(dt))) { v.trial.end(); v.phase = 'think'; v.t = 0.9 } if (gone || v.phase === 'pay' || v.phase === 'leave') { v.trial.off(); delete v.trial } }
    if (b.busy === 'talk') continue; v.t += dt; const sh = b.v.shop
    if (v.due && !s && v.phase !== 'pay' && v.phase !== 'leave') { bye(ctx, v); continue }
    if (!s && v.phase !== 'pay' && v.phase !== 'leave') { const j = S.stock.findIndex(x => x && !x.kept && hungry(ctx, b.v, x.id)); if (j < 0) { bye(ctx, v); continue } v.i = j; v.tour = [j]; v.phase = 'come'; stand(v); continue }
    if (s) { const p = SPOTS[v.i].p; look.copy(at(p.x, p.y + 0.1, p.z)); if (v.trial) { if (v.phase !== 'try') b.look = null } else b.look = b.there ? (b.look ?? new THREE.Vector3()).copy(look) : null }
    if (v.phase === 'come') { if (b.there) { v.phase = 'look'; v.t = 0; const sc = score(b.v, s!.id); if (v.due) { pay(ctx, v, s!.price); continue } bubble(ctx, b.v.id, head(b), line(v.tour.length === 1 && sc > 0.35 ? sh.love : sh.look)); b.rig?.mood(sc > 0.35 ? 'surprised' : 'neutral') } else if (v.t > 60) bye(ctx, v) }
    else if (v.phase === 'look') { if (v.t > 3.6 && read(v)) { if (v.tour.length > 1) { v.tour.shift(); v.i = v.tour[0]; v.phase = 'come'; stand(v); v.t = 0 } else if (!v.due && b.rig && decode(s!.id) && ctx.space.id === 'world' && Math.hypot(ctx.player.position.x - b.pos.x, ctx.player.position.z - b.pos.z) < 14) { v.phase = 'try'; v.t = 0; hush(b.v.id); v.trial = tryOn(ctx, b, s!.id, score(b.v, s!.id), shown[v.i]?.getObjectByName('ware')) } else { v.phase = 'think'; v.t = 0; bubble(ctx, b.v.id, head(b), '...', 2.2, 'dot') } } }
    else if (v.phase === 'try') { /* it runs by itself, above */ }
    else if (v.phase === 'think') {
      if (v.t < 2.4) continue; const fair = fairOf(ctx, s!.id), ratio = s!.price / fair, will = willing(b.v, s!.id) * demand(ctx, s!.id) * (s!.id.startsWith('jw_') ? 1 : 1.06), sc = score(b.v, s!.id), jewel = s!.id.startsWith('jw_'), can = (p: number) => !jewel || days(ctx, b.v, p) === 0; v.t = 0
      if (!v.first && jewel && sc > -0.15 && ratio <= will && !can(s!.price)) { if (!reserve(ctx, b, v.i, s!.price)) { bubble(ctx, b.v.id, head(b), sorry(v, sc, true), 5); b.rig?.mood('sad') } v.phase = 'leave'; v.t = -3 }
      else if (v.first || ratio <= will && (sc > -0.15 || ratio < 0.8)) pay(ctx, v, s!.price)
      else if (sc <= -0.15) { bubble(ctx, b.v.id, head(b), line(sh.pass)); v.phase = 'leave' }
      else if (ratio <= will * 1.32 && can(Math.max(1, Math.round(will * fair * 0.98)))) {
        v.offer = Math.max(1, Math.round(will * fair * 0.98)); v.phase = 'offer'; bubble(ctx, b.v.id, head(b), line(sh.haggle).replaceAll('{n}', String(v.offer)), 14)
        const n = v.offer; v.it = { space: 'world', position: b.pos, radius: 4.2, priority: 3, prompt: () => v.phase === 'offer' ? `Settle on ${n}` : null, interact: () => { hush(b.v.id); pay(ctx, v, n) } }; ctx.interactables.add(v.it)
      } else { bubble(ctx, b.v.id, head(b), sorry(v, sc, ratio <= will * 1.32), 5); b.rig?.mood('sad'); v.phase = 'leave' }
    } else if (v.phase === 'offer') { if (v.t > 14) { v.t = 0; if (R() < 0.4 && (!s!.id.startsWith('jw_') || saved(ctx, b.v) >= s!.price)) pay(ctx, v, s!.price); else { bubble(ctx, b.v.id, head(b), line(sh.dear)); v.phase = 'leave'; if (v.it) ctx.interactables.delete(v.it); v.it = null } } }
    else if (v.phase === 'pay') { if (v.t > 3.4 && read(v)) { bubble(ctx, b.v.id, head(b), line(sh.thanks)); v.phase = 'leave'; v.t = 0 } }
    else if (v.t > 2.6) { b.rig?.mood('neutral'); bye(ctx, v) }
  }
}

// ---------------------------------------------------------------- while you are out
const BOX = ['{w} took {i} and left {p}, stacked by size.', '{w} left {p} for {i}, and a button, in case.', '{w} took {i}. {p}, exactly, and the lid put back straight.', 'For {i}: {p}, from {w}, who has counted it twice.', '{w} bought {i} and left {p} and a leaf. The leaf may be an accident.']
const tell = (ctx: Ctx, b: Body, id: string, p: number, l: string) => { const nm = ctx.items.get(id).name; S.tillLog.push(l.replace('{w}', b.v.name).replace('{i}', decode(id) ? `*${nm}*` : `the ${nm.toLowerCase()}`).replace('{p}', `${p} petals`)); if (S.tillLog.length > 5) S.tillLog.shift() }
let lastH = -1, homeSales = 0, homeDay = 0
function awayTick(ctx: Ctx) {
  const T = now(ctx), H = Math.floor(T * 24); if (lastH < 0) { lastH = H; return } if (H <= lastH) { lastH = Math.min(lastH, H); return } const hours = Math.min(24, H - lastH); lastH = H
  if (ctx.space.id === 'world' && Math.hypot(ctx.player.position.x - STALL.x, ctx.player.position.z - STALL.z) < 50) return
  while (collect(ctx, false)) { /* everybody whose day it is */ }
  for (let k = 0; k < hours; k++) {
    const hr = ((H - k) % 24 + 24) % 24; if (homeDay !== ctx.clock.day) { homeDay = ctx.clock.day; homeSales = 0 } if (hr < 8 || hr > 20 || homeSales >= 3 || R() > 0.26) continue
    const st = S.stock.map((s, i) => s && !s.kept ? i : -1).filter(i => i >= 0), i = st[Math.floor(R() * st.length)]; if (i === undefined) return; const s = S.stock[i]!, jw = !!decode(s.id), who = bodies.filter(b => !b.busy && hungry(ctx, b.v, s.id) && (!jw || outright(ctx) && saved(ctx, b.v) >= s.price) && willing(b.v, s.id) * demand(ctx, s.id) >= s.price / fairOf(ctx, s.id) && score(b.v, s.id) > -0.1); if (!who.length) continue
    const b = who[Math.floor(R() * who.length)]; homeSales++; S.till += s.price; tell(ctx, b, s.id, s.price, line(BOX)); sell(ctx, i, s.price, b, b.v.name)
  }
  dress(ctx)
}

// ---------------------------------------------------------------- looking after it
const CSS = `.shop-tend { display: flex; flex-direction: column; gap: 14px; min-height: min(576px, calc(100vh - 130px)) } .shop-tend > .striker { margin-top: auto } .shop-tend .slots { display: grid; gap: 6px } .shop-tend .slots .cell .n { background: var(--accent); color: var(--accent-ink) }
.shop-tend .fair { display: flex; justify-content: space-between; align-items: baseline } .shop-tend .fair b { font: 400 22px/1 var(--font-display) } .shop-tend .cell.locked { opacity: .5 }`
let styled = false
const NUM = ['Nobody', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Everybody']
const WORDS: [number, string, string][] = [[0.7, 'Practically a gift', 'They will take it, and then worry about you.'], [0.92, 'Kind', 'Somebody will leave pleased with themselves.'], [1.1, 'Fair', 'Nobody will mention it, which is the highest praise.'], [1.3, 'Firm', 'For somebody who already loves it.'], [1.55, 'Hopeful', 'Expect a conversation.'], [9, 'More an opinion than a price', 'People will come just to read the tag.']]
export const UPGRADE = [{ cost: 260, name: 'A second shelf', note: 'Room for four more things, and a little velvet to go under them.' }, { cost: 880, name: 'A roof of its own', note: 'Shingles, a gable, a lamp by the door. People will start calling it a shop.' }]
/** Bread and bakes come in batches, and lie together. */
const BATCH = 6, many = (id: string) => id.startsWith('bk_')
export function tend(ctx: Ctx, sel = -1) {
  if (!styled) { style(CSS); styled = true }
  const root = h('div', 'shop-tend'), sold = ctx.events.on('sale', e => { if (e.buyer !== 'Fennimore') draw() }), un = () => { sold(); aside.on = false; ctx.cam.focus(null) }; let slot = sel >= 0 ? sel : S.stock.findIndex((s, i) => !s && open(i)); if (slot < 0) slot = 0
  aside.on = true; ctx.cam.focus({ position: at(1.05, 1.95, 3.7), target: at(0.72, 0.86, 0.5), fov: 44 })
  const sellable = () => ctx.inventory.all().map(i => i.id).filter(id => { const d = ctx.items.get(id); return d.value > 0 && d.category !== 'furniture' && d.category !== 'keepsake' }).sort((a, b) => +b.startsWith('jw_') - +a.startsWith('jw_') || ctx.items.get(b).value - ctx.items.get(a).value)
  const going = (id: string) => Math.max(1, Math.round(fairOf(ctx, id) * demand(ctx, id))), suggest = (id: string) => { const was = S.prices[id] ?? S.prices[base(id)] ?? going(id); return demand(ctx, id) < 1 ? Math.min(was, going(id)) : was }
  const put = (i: number, id: string) => { if (!ctx.inventory.remove(id)) return; const cur = S.stock[i]; if (cur) ctx.inventory.add(cur.id, cur.n ?? 1); S.stock[i] = { id, price: suggest(id) }; if (many(id)) { const more = Math.min(BATCH - 1, ctx.inventory.count(id)); if (more && ctx.inventory.remove(id, more)) S.stock[i]!.n = more + 1 } ctx.audio.play('place'); dress(ctx); draw() }
  const cellFor = (i: number) => { const s = S.stock[i], ok = open(i), c = h('button', 'cell' + (i === slot ? ' on' : '') + (s ? '' : ' empty') + (ok ? '' : ' locked')); c.disabled = !ok; if (s) { const d = ctx.items.get(s.id), im = h('img'); lazyIcon(im, s.id); c.dataset.cat = d.category; c.title = d.name; c.append(im, h('span', 'n', s.kept ? 'Kept' : (s.n ?? 1) > 1 ? `${s.n} at ${s.price}` : String(s.price))) } else c.setAttribute('aria-label', ok ? 'Empty place' : 'Not built yet'); c.onclick = () => { slot = i; ctx.audio.play('ui-click'); draw() }; return c }
  function draw() {
    const rows = [[10, 11, 12, 13], [6, 7, 5, 8, 9], [0, 1, 2, 3, 4]].map(r => r.filter(open)).filter(r => r.length), sl = h('div', 'col'); for (const r of rows) { const e = h('div', 'slots'); e.style.gridTemplateColumns = `repeat(${Math.max(5, r.length)}, 1fr)`; r.forEach((i, k) => { const c = cellFor(i); if (r.length < 5) c.style.gridColumn = String(k + 1 + Math.floor((5 - r.length) / 2)); e.append(c) }); sl.append(e) }
    root.replaceChildren(sl); const s = S.stock[slot]
    if (s?.kept) {
      const w = bodies.find(b => b.v.id === s.kept!.who)?.v.name ?? 'Somebody', n = Math.max(0, s.kept.day - Math.floor(ctx.clock.day)); root.append(h('div', 'col', '', [h('div', 'h1', ctx.items.get(s.id).name), h('p', '', `Kept for ${w}, who is coming ${n ? WHEN[Math.min(6, n)] : 'today'} with ${s.price} petals.`)]))
      const off = h('button', 'btn small', 'Take it back'); off.onclick = () => { if (S.stock[slot] !== s) return draw() /* sold this very moment */; ctx.inventory.add(s.id); S.stock[slot] = null; ctx.audio.play('ui-close'); dress(ctx); draw() }; root.append(off)
    } else if (s) {
      const d = ctx.items.get(s.id), fair = going(s.id), sd = h('input', 'slider'); sd.type = 'range'; const lo = Math.max(1, Math.round(fair * 0.5)), hi = Math.max(lo + 4, Math.round(fair * 1.9)); sd.min = String(lo); sd.max = String(hi); sd.value = String(s.price); sd.setAttribute('aria-label', 'Price')
      const word = h('b'), means = decode(s.id) ? h('p', 'soft') : null, price = h('span', 'price'), note = h('p', 'soft'), upd = () => { const v = +sd.value, w = WORDS.find(q => v / fair <= q[0])!; s.price = v; S.prices[s.id] = v; word.textContent = w[1]; note.textContent = w[2]; if (means) { const k = bodies.map(b => days(ctx, b.v, v)), now = k.filter(q => q === 0).length, soon = k.filter(q => q).length; means.textContent = now ? `${NUM[now]} in the village ${now > 1 && NUM[now] !== 'Everybody' ? 'have' : 'has'} that much put by.` : soon ? 'Nobody will have that today. Somebody may ask you to keep it for them.' : 'More than anybody here can put by. Fennimore might, or the notice board.' } price.innerHTML = uiIcon('petal'); price.append(String(v)); sd.style.setProperty('--p', `${(v - lo) / (hi - lo) * 100}%`) }
      sd.oninput = upd; sd.onchange = () => { dress(ctx); const n = root.querySelector('.slots .cell.on .n'); if (n) n.textContent = (s.n ?? 1) > 1 ? `${s.n} at ${s.price}` : String(s.price) } /* no redraw: the slider keeps the keyboard */; upd(); const f = h('div', 'fair'); f.append(word, price), root.append(h('div', 'col', '', [h('div', 'h1', d.name), f, sd, note, ...(means ? [means] : [])])); const dn = demandNote(ctx, s.id); if (dn) root.append(h('p', 'soft', dn))
      if (many(s.id) && (s.n ?? 1) < BATCH && ctx.inventory.count(s.id)) { const add = h('button', 'btn small', `Put out another (${ctx.inventory.count(s.id)} in the bag)`); add.onclick = () => { if (S.stock[slot] !== s) return draw(); if (!ctx.inventory.remove(s.id)) return; s.n = (s.n ?? 1) + 1; ctx.audio.play('place'); dress(ctx); draw() }; root.append(add) }
      const off = h('button', 'btn small', (s.n ?? 1) > 1 ? 'Take them back' : 'Take it back'); off.onclick = () => { if (S.stock[slot] !== s) return draw() /* sold this very moment */; ctx.inventory.add(s.id, s.n ?? 1); S.stock[slot] = null; ctx.audio.play('ui-close'); dress(ctx); draw() }; root.append(off)
    } else {
      const ids = sellable(); root.append(h('div', 'h2', ids.length ? 'What goes here?' : 'Nothing in the bag to sell')); if (!ids.length) root.append(h('p', 'soft', 'Fruit, flowers, stones, jewelry. Most things find somebody.'))
      const g = h('div', 'grid'); for (const id of ids) { const d = ctx.items.get(id), c = h('button', 'cell'), im = h('img'), n = ctx.inventory.count(id); c.dataset.cat = d.category; lazyIcon(im, id); c.title = d.name; c.setAttribute('aria-label', d.name); c.append(im); if (n > 1) c.append(h('span', 'n', String(n))); c.onclick = () => put(slot, id); g.append(c) } root.append(g)
    }
    const foot = h('div', 'col'); root.append(h('div', 'striker'), foot)
    const nm = h('input', 'field'); nm.placeholder = 'Name of the stall'; nm.setAttribute('aria-label', nm.placeholder); nm.maxLength = 28; nm.value = S.shopName; nm.oninput = () => { S.shopName = nm.value }; nm.onkeydown = e => e.stopPropagation(); foot.append(nm)
    if (S.tier < 2) { const u = UPGRADE[S.tier], c = h('div', 'card marigold'), b = h('button', 'btn small', (more => more > 0 ? `Sell ${more} more ${more > 1 ? 'things' : 'thing'} first` : ctx.inventory.petals < u.cost ? `${u.cost} petals, ${u.cost - ctx.inventory.petals} short` : `Build it for ${u.cost} petals`)((S.tier ? 14 : 4) - S.sold)); b.disabled = ctx.inventory.petals < u.cost || S.sold < (S.tier ? 14 : 4); b.onclick = () => { if (UPGRADE[S.tier] !== u || !afford(ctx, u.cost)) return; S.tier = (S.tier + 1) as 1 | 2; raise(ctx); ids.fill(''); dress(ctx); ctx.audio.play('craft'); ctx.ui.banner(u.name, S.shopName || undefined); draw() }; c.append(h('div', 'h2', u.name), h('p', '', u.note)); foot.append(c); b.className = 'btn'; root.append(h('div', 'pin', '', [b])) }
  }
  draw(); ctx.ui.open({ id: 'tend', title: S.shopName || 'The stall', element: root, width: 'narrow', side: 'right', onClose: () => { un(); dress(ctx); next = Math.min(next, 5) } })
}
export function setupStall(ctx: Ctx) {
  clearGround(STALL.x, STALL.z + 0.6, 2.9); clearGround(STALL.x, STALL.z + 3.2, 2.7); clearGround(STALL.x, STALL.z + 5.4, 2.2)
  Y = heightAt(STALL.x, STALL.z + 0.5) + 0.02; raise(ctx); litter(ctx, STALL)
  const it = (x: number, z: number, r: number, prompt: () => string | null) => ctx.interactables.add({ space: 'world', position: at(x, 0, z), radius: r, priority: 0.5, prompt, interact: () => {
    if (S.till > 0) { const n = S.till, log = S.tillLog.splice(0); S.till = 0; ctx.inventory.petals += n; coinArc(ctx, at(1.9, 0.9, 0.9), n); void ctx.ui.dialogue(log.slice(-4).map(text => ({ who: 'The honesty box', text }))); return } tend(ctx) } })
  const label = () => S.till > 0 ? 'Empty the honesty box' : S.stock.some(Boolean) ? 'Tend the stall' : 'Set out the stall'; it(0, 1.5, 2.3, label); it(0, -0.2, 1.6, label); void converse
}
export function tradeTick(ctx: Ctx, dt: number) {
  coinTick(ctx, dt); for (let i = 0; i < 14; i++) { const g = shown[i]; if (g && pop[i] < 1) { pop[i] = Math.min(1, pop[i] + dt * 2.6); const u = pop[i] - 1; g.scale.setScalar(1 + 2.4 * u * u * u + 1.4 * u * u) } }
  visitTick(ctx, dt); awayTick(ctx)
  const p = ctx.player.position, close = ctx.space.id === 'world' && Math.hypot(p.x - STALL.x, p.z - STALL.z) < 38, hr = ctx.clock.hour
  if (close && ctx.ui.openPanel !== 'tend' && hr > 7.5 && hr < 21 && S.opening !== 1 && (next -= dt) < 0) next = collect(ctx, true) || invite(ctx) ? 16 + R() * 26 / (1 + S.tier * 0.4) : 6
}
