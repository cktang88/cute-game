/**
 * The downs: seven sheep that were lent for one night and will not come in. The animals are critters' (createSheep); here are their names, the place on the hare that each one keeps, the lead, and the evening at the fold when they come of their own accord.
 * Carry three to the fold, in any order, or put sea salt in it: then at seven the rest walk in. Words: people/flock.ts, plan: docs/refs/almanac.md ("The downs").
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { leads, type Spot, type Step } from '../core/leads.ts'
import { createSheep, type Flock, type Sheep } from '../critters/creatures/index.ts'
import { heightAt } from '../world/layout.ts'
import { EYE, eyeIn, giantPlace } from '../world/wide/giant.ts'
import { GIANT } from '../world/wide/plan.ts'
import { style } from './jewelry/bench.ts'
import { bit, fade, lend, open, pellSays, pellTest, wait } from './pell.ts'
import { AT_HOME, FIRST, LAST, LENT, NEW, SEVEN, SHEEP, YES } from './people/flock.ts'
import { did, person, S, warm } from './state.ts'
import { news, speak, talking, tete } from './talk.ts'

const has = (k: string) => S.did.includes(k), FOLD = { x: 222, z: 420, r: 6.5 }, /** the gap in its wall looks east */ GATE = 6.04, NEED = 3, SALT = 'sea-salt'
let c: Ctx, f: Flock | null = null, busy = false, up: Sheep | null = null, met = 0
const V = (x: number, z: number, y = 0) => new THREE.Vector3(x, heightAt(x, z) + y, z), away = (x: number, z: number) => Math.hypot(c.player.position.x - x, c.player.position.z - z)
const inside = (i: number) => has('sh-h' + i), count = () => SHEEP.filter((_, i) => inside(i)).length, ready = () => count() >= NEED || has('sh-salt'), seven = () => c.clock.hour >= 18.5 && c.clock.hour < 22
const place = (i: number): [number, number] => i === 6 && !eyeIn() ? [EYE.x, EYE.z] : giantPlace(...SHEEP[i].at), pen = (i: number): [number, number] => [FOLD.x + Math.cos(i * 0.9 + 1) * 3, FOLD.z + Math.sin(i * 0.9 + 1) * 3]
const gate = (out: number, side = 0): [number, number] => [FOLD.x + Math.cos(GATE) * (FOLD.r + out) - Math.sin(GATE) * side, FOLD.z + Math.sin(GATE) * (FOLD.r + out) + Math.cos(GATE) * side]
function nearest(): Spot { let q: Spot = { x: GIANT.x, z: GIANT.z, r: 20 }, d = 1e9; SHEEP.forEach((_, i) => { if (inside(i)) return; const s = f?.flock[i], [x, z] = s ? [s.x, s.z] : place(i), e = away(x, z); if (e < d) { d = e; q = { x, z } } }); return q }
const steps = (): Step[] => { const salt = c.inventory.count(SALT) > 0
  return [...(salt && !ready() ? [{ text: 'Put salt in the sheepfold', done: false, at: { x: FOLD.x, z: FOLD.z } }] : []), ...(has('sh-salt') ? [] : [{ text: f?.held ? 'Carry it into the sheepfold' : 'Bring a sheep to the fold', count: `${Math.min(NEED, count())} of ${NEED}`, done: ready(), at: f?.held ? { x: FOLD.x, z: FOLD.z } : nearest() }]),
    { text: seven() ? 'Wait by the gate of the fold' : 'Be at the fold at seven', count: seven() ? undefined : 'evening', done: has('sh-home'), at: { x: FOLD.x, z: FOLD.z } }] }

function call() {
  f = createSheep(c, { x: GIANT.x, z: GIANT.z, r: 34, count: SHEEP.length, fold: FOLD, breed: 'down', fixed: () => busy, name: i => SHEEP[i].name, at: SHEEP.map((_, i) => place(i)), home: SHEEP.map((_, i) => has('sh-home') ? night() : inside(i)) }); f.group.name = 'shop:the seven sheep'
  f.flock.forEach((s, i) => { s.size = i === 6 ? 0.8 : 0.96 + (i % 3) * 0.07; set(s, i, has('sh-home') ? night() : inside(i)) })
}
const night = () => c.clock.hour >= 19 || c.clock.hour < 8
function set(s: Sheep, i: number, home: boolean) { const [x, z] = home ? pen(i) : place(i); s.home = home; s.x = s.gx = x; s.z = s.gz = z; s.y = heightAt(x, z); s.vx = s.vy = s.vz = 0; s.air = false }

/** Where each belongs. What each is like is critters' (creatures/downs.ts). */
function ways() {
  f!.flock.forEach((s, i) => {
    if (s === f!.held || s.air) return; const d = away(s.x, s.z)
    if (has('sh-home') && s.home !== night() && !busy && d > 45) { const [x, z] = night() ? pen(i) : place(i); if (away(x, z) > 45) set(s, i, night()); return }
    if (s.home) return; const [x, z] = place(i); if (Math.hypot(s.x - x, s.z - z) > 7 && d > 40) return set(s, i, false) // each has its own piece to keep short
    if (i === 6 && eyeIn() && Math.hypot(s.x - EYE.x, s.z - EYE.z) < 1.3) { s.rest = false; s.mind = 9; s.gx = EYE.x + 3.4; s.gz = EYE.z + 2; s.startle = 1 } // Yes, turned out of bed
  })
}
/** Seven o'clock. */
async function evening() {
  if (busy || !f) return; busy = true; const un = c.input.lock('fold'), P = c.player; style('.shop-hush .pl-bar, .shop-hush .leadline, .shop-hush .mini, .shop-hush .hud-top, .shop-hush .menubar, .shop-hush .hint, .shop-hush .toasts { opacity: 0 !important }'); document.documentElement.classList.add('shop-hush'); let back: (() => void) | null = null
  try {
    await fade(true); if (c.clock.hour < 19) c.clock.hour = 19; const tall = c.cam.camera.aspect < 1, [px, pz] = gate(1.1, 1.9), [ux, uz] = gate(2.5, 3.1), toGate = Math.atan2(gate(0.4)[0] - ux, gate(0.4)[1] - uz)
    P.teleport(ux, uz, toGate); back = lend(V(px, pz), Math.atan2(gate(3)[0] - px, gate(3)[1] - pz)); let k = 0
    const end = LAST.find(q => !f!.flock[q[0]].home), line = f.flock.map((s, i) => ({ s, i })).filter(q => !q.s.home).sort((a, b) => +(a.i === end?.[0]) - +(b.i === end?.[0])); for (const { s, i } of line) { const [x, z] = gate(4.2 + k * 1.15, (k % 2 ? 0.35 : -0.35) - 0.4); set(s, i, false); s.x = s.gx = x; s.z = s.gz = z; s.y = heightAt(x, z); s.wait = 99; s.graze = 0; k++; s.yaw = s.face = Math.atan2(gate(0)[0] - x, gate(0)[1] - z) }
    const [ex, ez] = gate(tall ? 9.6 : 8.8, tall ? 4.4 : 3.7), [tx, tz] = gate(1.4, tall ? 1.35 : 0.8); c.cam.focus({ position: V(ex, ez, tall ? 3 : 2.3), target: V(tx, tz, 0.55), fov: tall ? 60 : 44, soft: 0 }); await wait(0.6); await fade(false)
    const b = pellTest.b; await tete(c, b, async say => {
      void b.rig?.act('wave'); await say([has('pl-met') ? SEVEN[0] : NEW]); const go = say([SEVEN[1]]); walking = line; await go; await wait(3 + line.length * 1.1); const put = (l: string) => l.replace('{last}', end?.[1] ?? 'They all wanted to be last.'); await bit(say, { say: YES.say, ask: YES.ask.map(([a, l]) => [a, l.map(put)]) })
    }, { staged: true })
    walking = []; SHEEP.forEach((_, i) => { did('sh-h' + i); set(f!.flock[i], i, true) }); did('sh-seen'); did('sh-lent'); did('sh-home'); did('sh-night@' + Math.floor(c.clock.day)); leads.refresh(); c.save.write(); await fade(true)
  } finally { walking = []; c.cam.focus(null); back?.(); document.documentElement.classList.remove('shop-hush'); un(); busy = false; await fade(false) }
}
let walking: { s: Sheep; i: number }[] = []
/** In at the gate, one after another, a little quicker than they do anything else. */
function walk(dt: number) { walking.forEach(({ s, i }, k) => { if (s.home) return; const [gx, gz] = Math.hypot(s.x - FOLD.x, s.z - FOLD.z) > FOLD.r + 0.5 ? gate(0) : pen(i), d = Math.hypot(gx - s.x, gz - s.z) || 1, ahead = walking.slice(0, k).some(q => !q.s.home && Math.hypot(q.s.x - s.x, q.s.z - s.z) < 0.75); if (ahead) return; s.gx = gx; s.gz = gz; s.graze = 0; s.wait = 9; s.x += (gx - s.x) / d * 1.5 * dt; s.z += (gz - s.z) / d * 1.5 * dt; s.face = Math.atan2(gx - s.x, gz - s.z) }) }

export function setupFlock(ctx: Ctx) {
  c = ctx; if (!open()) return
  leads.add({ id: 'flock', title: 'Seven who would rather not', who: 'Pell', status: () => has('sh-home') ? 'done' : has('sh-seen') ? 'open' : 'hidden', at: () => ({ x: FOLD.x, z: FOLD.z }), steps })
  ctx.events.on('sheep-home', e => { if (e.flock !== f || busy) return; f!.flock.forEach((s, i) => { if (!s.home || inside(i)) return; did('sh-h' + i); did('sh-seen'); const n = count(); c.ui.toast(SHEEP[i].in + (n === NEED ? ' The others have stopped eating, and are looking this way.' : ''), { kind: 'good', title: SHEEP[i].name }) }); leads.refresh(); c.save.write() })
  // seven o'clock comes when you say that you will wait for it, not over your head
  ctx.interactables.add({ space: 'world', position: V(FOLD.x, FOLD.z, 0.3), radius: 12, priority: 0.6, prompt: () => !busy && !has('sh-home') && ready() && seven() && !f?.held && !talking() && !c.player.carried ? 'Wait by the gate for seven' : null, interact: () => void evening() })
  ctx.interactables.add({ space: 'world', position: V(FOLD.x, FOLD.z, 0.3), radius: 3.4, priority: 0.8, prompt: () => busy || has('sh-home') || has('sh-salt') || !c.inventory.count(SALT) ? null : 'Put salt in the fold', interact: () => { if (!c.inventory.remove(SALT)) return; did('sh-salt'); did('sh-seen'); c.audio.play('place'); c.ui.toast('A heap of salt, on the flat stone where it always used to be. Far off on the hill seven heads have come up.', { kind: 'good', title: 'Salt in the fold' }); leads.refresh(); c.save.write() } })
  pellSays.push(() => has('sh-seen') && !has('sh-home') && !has('sh-lent') ? async say => { await bit(say, LENT); did('sh-lent') } : null)
  news.push((x, b) => { const id = b.v.id, q = AT_HOME[id], k = has('sh-home') ? 'after' : 'before', key = `sh-${k[0]}-${id}`; if (!q || !has('sh-seen') || has(key) || !person(id).met || k === 'after' && has('sh-night@' + Math.floor(x.clock.day)) /* she shut the gate last night, so a night has to have been */) return null; const l = q[k]; return async () => { await speak(x, b, l.slice(0, -1)); did(key); warm(id, 2); return { line: l[l.length - 1], n: l.length - 1 } } })
}
let slow = 0
export function flockTick(dt: number) {
  if (!c || !open()) return; const out = c.space.id === 'world', d = Math.min(away(GIANT.x, GIANT.z), away(FOLD.x, FOLD.z))
  if (!f) { if (out && d < 150) call(); else return }
  if (walking.length) walk(dt); f!.update(dt); if (!out || d > 150) return; if (!busy) ways()
  if (f!.held !== up) { up = f!.held; if (up) { const i = f!.flock.indexOf(up); did('sh-seen'); if (!has('sh-u' + i)) { did('sh-u' + i); c.ui.toast(SHEEP[i].up, { kind: 'info', title: SHEEP[i].name }) } } leads.refresh() }
  if ((slow += dt) < 0.4) return; slow = 0
  if (!has('sh-seen')) { met = f!.flock.some(s => away(s.x, s.z) < 9) ? met + 1 : 0; if (met > 1) { did('sh-seen'); c.ui.toast(FIRST, { kind: 'info', title: 'Seven who would rather not' }); leads.refresh() } }
}
export const flockTest = { FOLD, gate, steps, place, get f() { return f }, get busy() { return busy }, /** a loaded save, or a test: everybody where they belong now */ reset() { f?.flock.forEach((s, i) => set(s, i, has('sh-home') ? night() : inside(i))) } }
dev({ group: 'People', label: 'The seven sheep on the downs', find: 'flock fold pell salt', state: () => !open() ? 'Only with the wide country' : has('sh-home') ? 'They come in at seven' : `${count()} in the fold${has('sh-salt') ? ', salt laid' : ''}`, actions: {
  Go: x => { const [u, v] = giantPlace(8, -12); x.player.teleport(u, v, Math.PI) }, 'To the fold': x => x.player.teleport(...gate(6), -1.5), 'Three are in, and it is nearly seven': x => { for (const i of [0, 1, 6]) did('sh-h' + i); did('sh-seen'); flockTest.reset(); x.clock.hour = 18.6 }, Forget: () => { S.did = S.did.filter(k => !k.startsWith('sh-')); flockTest.reset() } } })
