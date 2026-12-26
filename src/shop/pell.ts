/**
 * The Saltings: Pell, who keeps the light, and the lead that goes with them. The words are in people/pell.ts, the plan in docs/refs/almanac.md.
 * Pell stands by the wall with the two cups by day, and up at the great light in the evening and while you are to turn it together.
 * The lead leans on explore's: turning the light is found 'sa-light', the mirror is 'p-tidemirror' and 'work-tide'. Nothing here is said or sent before the land is open.
 */
import * as THREE from 'three'
import type { Ctx, CritterRig } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { leads, type Spot, type Step } from '../core/leads.ts'
import { Batch } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { HEAD, MIRROR, SALT } from '../explore/places/saltings.ts'
import { found, state as explored } from '../explore/state.ts'
import { seamList } from '../gather/seams.ts'
import { registerLandNote } from '../ui/landpage.ts'
import { registerNights, registerPerson } from '../ui/registry.ts'
import { WIDE } from '../world/lands.ts'
import { heightAt, POIS } from '../world/layout.ts'
import type { Body } from './folk.ts'
import { style } from './jewelry/bench.ts'
import { decode, GEM_INFO, GEMS, type Gem } from './jewelry/spec.ts'
import { queue, sent } from './leads.ts'
import { BOX } from './opening.ts'
import { ALLWELL, ASKED, BYE, type Bit, DAYS, NOT_YET, SHE_CAME, GIVEN, LETTER, LOOK, MEET, MEET_AFTER, NEXT, type Next, NOTMINE, PAGE, PELL, RECEIVED, SLIP, UP, WHOSE } from './people/pell.ts'
import type { Villager } from './people/types.ts'
import { did, person, rolling, S } from './state.ts'
import { LEFT, talking, tete } from './talk.ts'

/** The pass is open. Until then not a word of this anywhere. */
export const open = () => WIDE
type Rig = CritterRig & { sit?(on: boolean): void }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), has = (k: string) => S.did.includes(k), T = explored.tally
const woke = () => found.has('work-tide'), turned = () => found.has('sa-light') || woke()
let c: Ctx, b: Body, home = V(), up = V(), seat = V(), inland = 0, lamp: THREE.Mesh | null = null, busy = false
const GALLERY = 15.5, OUT = 2.45
/** A stone that the ring will take, as explore's mirror sees it. */
const WET = () => GEMS.filter(g => ['pearl', 'seaglass', 'carnelian'].includes(g)).length ? ['pearl', 'seaglass', 'carnelian'] : ['aquamarine', 'moonstone']
const wet = (g: string) => WET().includes(g), stone = () => WET().some(g => c.inventory.count(g) > 0), jewel = () => c.inventory.all().some(i => !!decode(i.id)?.stones.some(wet))
const label = (g: string) => GEM_INFO[g as Gem]?.label.toLowerCase() ?? g
const seam = (): Spot | null => { let q: Spot | null = null, d = 1e9; for (const s of seamList) if (wet(s.gem)) { const e = Math.hypot(s.x - c.player.position.x, s.z - c.player.position.z); if (e < d) { d = e; q = { x: s.x, z: s.z, r: 14, look: { item: s.gem, say: 'Its colour shows in the clefts of a grey rock, knee high' } } } } return q }

/** The mirror's own steps, with the stone and the bench put in where the jewel is asked for. */
function mirror(): Step[] {
  const own = leads.get('p-tidemirror')?.steps?.() ?? []
  return own.flatMap(s => /jewel/.test(s.text) ? [...(s.done || jewel() ? [] : [{ text: `Find ${/^[aeiou]/.test(label(WET()[0])) ? 'an' : 'a'} ${label(WET()[0])}`, done: stone(), at: seam() }, { text: 'Make a jewel with it', done: false, at: { x: BOX.x, z: BOX.z } }]), s] : [s])
}
const steps = (): Step[] => { const at = { x: SALT.x + HEAD.x, z: SALT.z + HEAD.z }
  return [{ text: 'Go south to the lighthouse', done: has('pl-met'), at }, { text: 'Turn the great light with Pell', done: turned(), at: { ...at, y: SALT_Y() + 11 } }, ...(woke() ? [] : mirror()), { text: 'Be with Pell when the light is lit', count: c.clock.hour > 6 && c.clock.hour < 17 ? 'after 17:00' : undefined, done: has('pl-answer'), at }] }
function next(): Next {
  if (!turned()) return c.player.position.y > SALT_Y() + 10 ? 'turn' : 'climb'; if (woke()) return 'wait'; const n = (k: string) => T[k] ?? 0, set = n('mi-set'), all = [0, 1, 2, 3].filter(i => n('mi-p' + i)).length
  if (all < 4) return 'panes'; if (set < 4) return 'hand'; if (n('mi-sand') < 3) return 'dig'; const s = leads.get('p-tidemirror')?.steps?.().find(q => /jewel/.test(q.text)); return s?.done ? 'raise' : jewel() ? 'set' : stone() ? 'jewel' : 'stone'
}
const SALT_Y = () => HEAD.y
const where = () => WET()[0] === 'pearl' ? 'There are pearls on the flats when the light is low.' : 'Aquamarine would do, or a moonstone. I have seen something blue wink at me from the rock beside your river.'

/** What others have for Pell to say, once it applies: asked in this order, before the talk of the day. */
export const pellSays: (() => ((say: Tell) => Promise<void>) | null)[] = []
export type Tell = (l: string[], ask?: string[]) => Promise<number>
export const bit = async (say: Tell, q: Bit) => { if (!q.ask) { await say(q.say); return 0 } const i = await say(q.say, q.ask.map(a => a[0])); await say(q.ask[i][1]); return i }
export const wait = (s: number) => new Promise<void>(go => { clocks.push({ t: s, go }) }); let clocks: { t: number; go: () => void }[] = []
export const fade = async (on: boolean) => { document.getElementById('fade')?.classList.toggle('on', on); await wait(0.45) }
const put = (p: THREE.Vector3, yaw: number) => { b.pos.copy(p); b.yaw = yaw; b.seated = 0; b.rig?.sit?.(false) }
/** Pell somewhere else for the length of a scene. Returns the way back. */
let lent = false
export function lend(p: THREE.Vector3, yaw: number) { lent = busy = true; put(p, yaw); return () => { lent = busy = false; put(home, 0) } }
/** The light stands still, and Pell has not yet looked along it with you. */
const toLook = () => has('pl-met') && turned() && !has('pl-look')
const known = () => registerPerson({ ...PELL })
const give = () => { if (!has('pl-slip')) { did('pl-slip'); c.ui.toast('One of Ansel\'s slips. It is in your field notes, with the Saltings.', { kind: 'good', title: 'An empty box' }) } }

async function talk() {
  if (busy || talking() || !b.rig) return; if (toLook() && !woke()) return look().catch(e => { if (e !== LEFT) throw e; void b.rig?.act('wave') })
  busy = true; const extra = pellSays.map(f => f()).find(Boolean)
  try {
    if (!has('pl-met')) {
      const back = woke(); void b.rig.act('wave'); await tete(c, b, async say => { for (const q of (back ? MEET_AFTER : MEET)(c.clock.hour)) await bit(say, q) }); did('pl-met'); known(); leads.read('saltings'); leads.propose('saltings', true); if (back) { give(); did('pl-look') }
      if (!turned()) { await fade(true); put(up, inland); await fade(false) }
    } else if (extra && !(woke() && !has('pl-answer') && (c.clock.hour >= 17 || c.clock.hour < 5))) { await tete(c, b, extra)
    } else if (woke() && !has('pl-answer')) {
      if (toLook()) await look()
      if (c.clock.hour >= 17 || c.clock.hour < 5) await evening(); else if (!has('pl-asked')) { await tete(c, b, async say => { await bit(say, ASKED) }); did('pl-asked') } else await tete(c, b, async say => { await say([NEXT.wait('', '')]) })
    } else if (has('pl-answer')) {
      const D = Math.floor(c.clock.day), n = T['pl-n'] ?? 0, late = c.clock.hour > 19 || c.clock.hour < 5; await tete(c, b, async say => { if (T['pl-day'] !== D) { T['pl-day'] = D; T['pl-n'] = n + 1; const q = DAYS[n % DAYS.length]; await bit(say, has('mi-done') && q === NOT_YET ? SHE_CAME : q) } const y = BYE[late ? 1 : 0]; await say([late ? 'It is a good night for it.' : 'You are here again. I had you down for today, but only in pencil.'], [y[0]]); await say([y[1]]) })
    } else { const k = next(), left = 4 - [0, 1, 2, 3].filter(i => T['mi-p' + i]).length; await tete(c, b, async say => { if (k === 'turn' && !has('pl-up')) { did('pl-up'); await bit(say, UP) } else await say([NEXT[k](['None', 'One is', 'Two are', 'Three are', 'All four are'][left], where())]) }) }
    c.save.write()
  } catch (e) { if (e !== LEFT) throw e; void b.rig?.act('wave')} finally { busy = false }
}
/** The light has been stopped in its place, and you both look along it. */
async function look() { busy = true; try { await tete(c, b, async say => { if (!woke()) for (const q of LOOK) await bit(say, q); else await bit(say, { ...LOOK[1], ask: LOOK[1].ask!.slice(0, 1) }) /* the mirror stands already */ }); did('pl-look'); give(); c.save.write() } finally { busy = false } }

/** A little after eight, on the seat for two. */
async function evening() {
  style(`.shop-hush .leadline, .shop-hush .mini, .shop-hush .hud-top, .shop-hush .menubar, .shop-hush .hint, .shop-hush .toasts { opacity: 0 !important }`); document.documentElement.classList.add('shop-hush')
  const un = c.input.lock('pell'); await fade(true)
  try {
    if (c.clock.hour > 5 && c.clock.hour < 20.2) c.clock.hour = 20.2; const s = Math.sin(inland), k = Math.cos(inland), at = (out: number, side: number, y: number) => V(seat.x + s * out + k * side, seat.y + y, seat.z + k * out - s * side)
    c.player.sit(at(0, -0.42, 0.42), inland); b.pos.copy(at(0, 0.42, 0.42)); b.yaw = inland; b.seated = 1; b.rig?.sit?.(true)
    const far = at(60, -26, -2.6); lamp ??= spark(); lamp.position.copy(far); lamp.visible = true; dim(0)
    const wide = c.cam.camera.aspect > 1, over = () => c.cam.focus({ position: at(-1.05, 2, wide ? 1.3 : 1.6), target: at(5, -3.9, wide ? -0.5 : -0.9), fov: wide ? 42 : 66, soft: 0 }), faces = () => c.cam.focus({ position: at(0.88, wide ? 1.4 : 1.55, 1.5), target: at(-0.1, 0, wide ? 0.58 : 0.4), fov: wide ? 56 : 78, soft: 0.6 }) /* inside the railing, or its bars are across every face */
    faces(); await wait(0.6); await fade(false)
    await tete(c, b, async say => {
      await say([ALLWELL[0]]); c.audio.quiet(25); void b.rig?.act('notlook'); await say([ALLWELL[1]]); over(); c.audio.play('ask'); await wait(5.4)
      c.audio.play('answer'); await lift(4.2); await wait(1.2); c.audio.play('answer', { volume: 0.8 }); await lift(4); await wait(0.6)
      faces(); await say(NOTMINE); const i = await say(['happy|It was *answering*.'], WHOSE(!!person('osric').met).map(a => a[0])); await say(WHOSE(!!person('osric').met)[i][1]); await say(RECEIVED); void b.rig?.act('cup'); await say(GIVEN)
    }, { staged: true })
    did('pl-answer'); c.save.write(); await fade(true); lamp.visible = false; c.player.teleport(seat.x, seat.z, inland); put(up, inland); c.cam.focus(null); await wait(0.2); await fade(false)
    c.ui.toast(`"${PAGE}"`, { kind: 'good', title: 'A page from Pell' })
  } finally { document.documentElement.classList.remove('shop-hush'); document.getElementById('fade')?.classList.remove('on'); if (lamp) lamp.visible = false; b.seated = 0; un() }
}
/** One small light, a long way off, that goes up and comes down. */
let raised = -1, span = 4
const lift = (s: number) => { raised = 0; span = s; return wait(s) }
const dim = (k: number) => { (lamp!.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.65 * k }
function spark() { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd58a', transparent: true, fog: false })); m.name = 'shop:pier light'; const h = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 10), new THREE.MeshBasicMaterial({ color: '#ffb35c', transparent: true, opacity: 0.22, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); m.add(h); m.visible = false; c.spaces.world.scene.add(m); return m }

/** Two cups on the wall. One of them is always clean. */
function cups(x: number, y: number, z: number) {
  const q = new Batch(8710); for (const [d, col] of [[-0.16, '#f3eee0'], [0.16, '#d9e6e2']] as const) { q.use('plain', col, { rough: 0.3, v: 0 }); q.push(d, 0, 0); q.lathe([[0, 0], [0.042, 0], [0.05, 0.012], [0.058, 0.09], [0.052, 0.09], [0.044, 0.018], [0, 0.016]], 0, 0, 0, 18); q.use('plain', '#de8063', { rough: 0.4, v: 0 }); q.lathe([[0.0555, 0.062], [0.0585, 0.072], [0.0575, 0.076], [0.0545, 0.066]], 0, 0, 0, 18); q.use('plain', col, { rough: 0.3, v: 0 }); q.tube([[0.055, 0.072, 0], [0.085, 0.066, 0], [0.09, 0.042, 0], [0.053, 0.026, 0]], 0.008, 6); q.pop() }
  const m = q.mesh(uber); m.name = 'shop:two cups'; m.position.set(x, y, z); c.spaces.world.scene.add(m)
}
export function setupPell(ctx: Ctx) {
  c = ctx; registerNights(() => has('pl-answer') ? [{ land: 'saltings', who: PELL.name, text: PAGE }] : []); registerLandNote(id => id === 'saltings' && has('pl-slip') ? { title: 'Ansel\'s slip', text: SLIP } : null)
  leads.add({ id: 'saltings', title: 'The light with a gap in it', who: PELL.name, letter: LETTER, status: () => !open() ? 'hidden' : has('pl-answer') ? 'done' : has('pl-met') ? 'open' : sent('saltings') ? 'new' : 'hidden', at: () => ({ x: SALT.x + HEAD.x, z: SALT.z + HEAD.z }), steps })
  queue('saltings', () => open() && rolling() && ctx.clock.day >= 3 && !has('pl-met'))
  if (!open()) { S.did = S.did.filter(k => k !== 'saltings-open'); return }
}
/** Once the land stands. */
function place() {
  const X = SALT.x + HEAD.x, Z = SALT.z + HEAD.z, pier = POIS.find(p => p.id === 'pier')!; inland = Math.atan2(pier.x - X, pier.z - Z); const gap = Math.atan2(SALT.x + MIRROR.x - X, SALT.z + MIRROR.z - Z), g = HEAD.y + GALLERY
  const on = (a: number, r: number) => V(X + Math.sin(a) * r, g, Z + Math.cos(a) * r); up = on(gap + 0.36, OUT); seat = on(inland, OUT)
  const hx = X + 1.6, hz = Z + 9.1; home = V(hx, heightAt(hx, hz), hz); cups(X + 1.4, heightAt(X + 1.4, Z + 10.3) + 0.76, Z + 10.3)
  b = { v: { id: 'pell', ...PELL, home: { x: home.x, z: home.z, yaw: 0 }, day: [] } as unknown as Villager, rig: null, pos: home.clone(), yaw: 0, path: [], dest: { x: home.x, z: home.z, yaw: 0 }, stop: null, there: true, inside: false, busy: null, seated: 0, stuck: 0, near: [], nearT: 0, speed: 0, act: 5, stroll: 0, look: null, it: null! }
  b.it = { space: 'world', position: b.pos, radius: 2.4, priority: 1.5, prompt: () => busy || !b.rig || talking() ? null : !has('pl-met') ? 'Say hello' : woke() && !has('pl-answer') && (c.clock.hour >= 17 || c.clock.hour < 5) ? 'Sit with Pell until it gets dark' : toLook() && !woke() ? 'Look along the light with Pell' : 'Talk to Pell', interact: () => { void talk() } }; c.interactables.add(b.it); if (has('pl-met')) known()
}
let asked = -1, reply = 0
export function pellTick(dt: number) {
  if (!open() || !c) return; for (let i = clocks.length - 1; i >= 0; i--) if ((clocks[i].t -= dt) <= 0) clocks.splice(i, 1)[0].go()
  if (!has('saltings-open')) did('saltings-open'); if (!b) place()
  const p = c.player.position, out = c.space.id === 'world', d = Math.hypot(p.x - home.x, p.z - home.z), h = c.clock.hour
  if (has('pl-answer') && out) { const D = Math.floor(c.clock.day); if (h > 20 && h < 20.3 && asked !== D) { asked = D; reply = 6; c.audio.play('ask', { at: up }) } if (reply > 0 && (reply -= dt) <= 0) { const q = POIS.find(q => q.id === 'pier')!; c.audio.play('answer', { at: V(q.x, 4, q.z) }) } }
  if (raised >= 0 && lamp) { raised += dt / span; const k = raised >= 1 ? 0 : Math.pow(Math.sin(Math.PI * raised), 0.7); lamp.position.y = seat.y - 2.6 + k * 1.7; dim(k); if (raised >= 1) raised = -1 }
  if (!out || d > 150 && !lent) { if (b.rig) { b.rig.root.removeFromParent(); b.rig = null } return }
  if (!b.rig) { b.rig = c.makeCritter(PELL.look); b.rig.root.rotation.order = 'YXZ'; c.spaces.world.scene.add(b.rig.root) }
  const r = b.rig as Rig, high = has('pl-met') && !turned() || h > 18.4 || h < 5, there = high ? up : home
  if (!busy && b.pos.distanceToSquared(there) > 1 && b.pos.distanceTo(p) > 26 && there.distanceTo(p) > 12) put(there, 0)
  if (!busy && !b.seated) { const n = b.pos.distanceTo(p) < 6, want = n ? Math.atan2(p.x - b.pos.x, p.z - b.pos.z) : high ? inland : 0; b.yaw += Math.atan2(Math.sin(want - b.yaw), Math.cos(want - b.yaw)) * Math.min(1, dt * 3); r.lookAt(n ? look0.set(p.x, p.y + 0.8, p.z) : null); if (!n && (b.act -= dt) < 0) { b.act = 9 + (h % 1) * 6; void r.act(high ? 'notlook' : 'cup') } }
  r.root.position.copy(b.pos); r.root.rotation.y = b.yaw; r.update(dt, { speed: 0, grounded: true })
}
const look0 = V()
export const pellTest = { talk, evening, get b() { return b }, get home() { return home }, get up() { return up }, get seat() { return seat }, next }
dev({ group: 'People', label: 'Pell, at the lighthouse', find: 'puffin saltings keeper light', state: () => !open() ? 'Only with ?wide' : has('pl-answer') ? 'Answered' : has('pl-met') ? next() : 'Not met', actions: {
  Go: x => x.player.teleport(home.x + 2, home.z - 1.5, 0), 'The light has been turned': () => { did('pl-met'); found.add('sa-light') }, 'The mirror stands': () => { did('pl-met'); did('pl-look'); did('pl-slip'); found.add('work-tide') }, Forget: () => { S.did = S.did.filter(k => !k.startsWith('pl-')); found.delete('sa-light') } } })
