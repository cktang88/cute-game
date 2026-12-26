/**
 * The downs: the chalk hare. The drawing and the turf on it are wide country's (src/world/wide/giant.ts); here are its lead, the white stone on the beach, the eye that goes in, the look along its nose, and what everybody believes it to be.
 * It may be begun anywhere: turf, stone and eye in any order. The words are in people/hare.ts, the plan in docs/refs/almanac.md ("The downs").
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { leads, type Spot, type Step } from '../core/leads.ts'
import { Batch } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { found } from '../explore/state.ts'
import { heightAt } from '../world/layout.ts'
import { clearGiant, EYE, eyeIn, giantDone, giantParts, giantPlace, setEye } from '../world/wide/giant.ts'
import { GIANT } from '../world/wide/plan.ts'
import { bit, fade, open, pellTest, pellSays, type Tell, wait } from './pell.ts'
import { CUSTOM, NOSE, VIEWS, WHOLE } from './people/hare.ts'
import { style } from './jewelry/bench.ts'
import { PEOPLE } from './people/index.ts'
import { did, person, S, warm } from './state.ts'
import { news, speak, talking } from './talk.ts'

const has = (k: string) => S.did.includes(k), STONE = { x: 59, z: 566 }, R = 0.62, ENOUGH = 0.8
/** The middle of each limb, in the drawing's own metres. */
const MID: Record<string, [number, number]> = { body: [2, 3], head: [20.6, 5.6], ears: [15.4, 13], hind: [-15, -6], fore: [18, -6.6], tail: [-14.3, 6.5] }
let c: Ctx, stone: THREE.Mesh | null = null, busy = false
const bare = () => Object.values(giantParts()).filter(v => v >= ENOUGH).length, parts = Object.keys(MID).length
const scrubbed = () => bare() === parts, whole = () => eyeIn() && scrubbed(), held = () => has('ha-stone') && !eyeIn()
const near = (x: number, z: number) => Math.hypot(c.player.position.x - x, c.player.position.z - z)
/** The nearest limb that is still under grass. */
function turf(): Spot { const got = giantParts(); let q: Spot = { x: GIANT.x, z: GIANT.z, r: 20 }, d = 1e9; for (const [k, uv] of Object.entries(MID)) if ((got[k] ?? 0) < ENOUGH) { const [x, z] = giantPlace(...uv), e = near(x, z); if (e < d) { d = e; q = { x, z, r: 6 } } } return q }
const steps = (): Step[] => [
  { text: 'Pull the turf off the chalk', count: `${bare()} of ${parts}`, done: scrubbed(), at: turf() },
  ...(eyeIn() ? [] : [{ text: 'Find a round white stone', done: has('ha-stone'), at: { ...STONE, r: 14 } }]),
  { text: 'Put the eye in', done: eyeIn(), at: { x: EYE.x, z: EYE.z } },
  { text: 'Tell Pell that it can see', done: has('ha-told'), at: { x: pellTest.home.x, z: pellTest.home.z } }]

/** A round of chalk as wide as a cartwheel is high, worn smooth. On the beach it lies on a folded cloth. */
function make() {
  const b = new Batch(8720); b.use('plain', '#f4f0e4', { rough: 0.7, v: 0 }); b.lathe([[0, -0.1], [R * 0.8, -0.08], [R, 0.03], [R * 0.96, 0.11], [R * 0.7, 0.18], [R * 0.3, 0.21], [0, 0.215]], 0, 0, 0, 40, 0.012)
  stone = b.mesh(uber); stone.name = 'shop:the eye'; stone.castShadow = stone.receiveShadow = true; c.spaces.world.scene.add(stone)
  const q = new Batch(8721); q.use('plain', '#c9664f', { rough: 0.95, v: 0.02 }); for (const [w, y, a] of [[1.75, 0.02, 0.2], [1.62, 0.05, 0.24]] as const) q.box(w, 0.03, w * 0.92, 0, y, 0, a, 0, 0, 0.012, 0.02)
  const m = q.mesh(uber); m.name = 'shop:a cloth on the beach'; m.position.set(STONE.x, heightAt(STONE.x, STONE.z), STONE.z); m.receiveShadow = true; c.spaces.world.scene.add(m)
}
function lay() { if (!stone) return; const e = eyeIn(), q = e ? EYE : STONE; stone.visible = e || !has('ha-stone'); const y = heightAt(q.x, q.z); stone.position.set(q.x, y + (e ? 0.04 : 0.14), q.z)
  if (e) { const n = new THREE.Vector3(heightAt(q.x - 0.5, q.z) - heightAt(q.x + 0.5, q.z), 1, heightAt(q.x, q.z - 0.5) - heightAt(q.x, q.z + 0.5)).normalize(); stone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n) } else stone.quaternion.identity() }

function take() { did('ha-stone'); did('ha-seen'); c.audio.play('place'); c.ui.toast('It is lighter than it looks. Chalk is. Somebody has folded the cloth twice.', { kind: 'good', title: 'A round white stone' }); lay(); leads.refresh(); c.save.write() }
function put() { setEye(true); did('ha-seen'); c.audio.play('place'); lay(); leads.refresh(); c.save.write(); if (!whole()) c.ui.toast('It fits. Whatever it is, it can see you.', { kind: 'good' }) }

/** From behind its ears, along its nose, to the sea. A cut, not a swing. */
async function look() {
  if (busy) return; busy = true; const un = c.input.lock('hare'); style('.shop-hush .leadline, .shop-hush .mini, .shop-hush .hud-top, .shop-hush .menubar, .shop-hush .hint, .shop-hush .toasts { opacity: 0 !important }'); document.documentElement.classList.add('shop-hush')
  try {
    const at = (u: number, v: number, up: number) => { const [x, z] = giantPlace(u, v); return new THREE.Vector3(x, heightAt(x, z) + up, z) }, tall = c.cam.camera.aspect < 1
    await fade(true); did('ha-look'); if (!found.has('lw-hint')) found.add('lw-hint') /* its nose points at the boat: explore's lead opens */; c.cam.focus({ position: at(tall ? -68 : -58, 5, tall ? 31 : 28), target: at(14, 0, 1), fov: tall ? 62 : 48, soft: 0 }); await wait(0.3); await fade(false); await wait(5.2); await fade(true)
  } finally { c.cam.focus(null); document.documentElement.classList.remove('shop-hush'); un(); busy = false; await fade(false) }
  c.ui.toast('Fifty-six metres, going flat out. It is looking at something, over the dunes.', { kind: 'good', title: 'It can see' }); c.save.write()
}

/** Everybody has known for years what it is. */
const kinds = () => S.did.filter(k => k.startsWith('ha-a-')).map(k => k.slice(5)).filter(k => VIEWS[k]?.is), nameOf = (id: string) => PEOPLE.find(p => p.id === id)!.name
const UP = (s: string) => { const k = s.replace(/^(says it is|has it down as) /, ''); return k[0].toUpperCase() + k.slice(1) }
function opinions() {
  news.push((x, b) => {
    const id = b.v.id, v = VIEWS[id]; if (!v || !open() || !has('ha-seen') || !person(id).met) return null
    if (whole() && has('ha-look')) return has('ha-b-' + id) ? null : async () => { await speak(x, b, v.after.slice(0, -1)); did('ha-b-' + id); did('ha-a-' + id); warm(id, 3); return { line: v.after[v.after.length - 1], n: v.after.length - 1 } }
    return has('ha-a-' + id) ? null : async () => {
      const o = kinds().filter(k => k !== id).pop(), asks = [...(o ? [`${nameOf(o)} ${VIEWS[o].is}.`] : []), 'I will have a closer look.'], i = await speak(x, b, v.say, asks), l = o && i === 0 ? v.other(UP(VIEWS[o].is!)) : v.look
      did('ha-a-' + id); warm(id, 2); await speak(x, b, l.slice(0, -1)); return { line: l[l.length - 1], n: l.length - 1 }
    }
  })
  pellSays.push(() => {
    if (whole() && !has('ha-told')) return async (say: Tell) => { await bit(say, WHOLE); await say(NOSE); did('ha-told'); did('ha-custom'); leads.refresh() }
    return has('ha-seen') && !eyeIn() && !has('ha-custom') ? async (say: Tell) => { await bit(say, CUSTOM); did('ha-custom') } : null
  })
}

export function setupHare(ctx: Ctx) {
  c = ctx; if (!open()) return; opinions()
  leads.add({ id: 'hare', title: 'Something white in the grass', status: () => has('ha-told') ? 'done' : has('ha-seen') ? 'open' : 'hidden', at: () => ({ x: GIANT.x, z: GIANT.z }), steps })
  const use = (q: { x: number; z: number }, r: number, prompt: () => string | null, f: () => void) => ctx.interactables.add({ space: 'world', position: new THREE.Vector3(q.x, heightAt(q.x, q.z) + 0.2, q.z), radius: r, priority: 1.2, prompt, interact: f })
  use(STONE, 2, () => busy || has('ha-stone') || eyeIn() ? null : 'Take the round white stone', take)
  use(EYE, 2.4, () => busy || eyeIn() ? null : held() ? 'Put the eye in' : 'Look at the round hollow', () => held() ? put() : (did('ha-seen'), leads.refresh(), c.ui.toast('A shallow round, cut clean, and nothing in it. Something white has been lifted out here, with care.', { kind: 'info' })))
}
let slow = 0, was = ''
export function hareTick(dt: number) {
  if (!c || !open()) return; if ((slow += dt) < 0.4) return; slow = 0
  const k = `${eyeIn()}${has('ha-stone')}`; if (!stone) make(); if (k !== was) { was = k; lay() }
  if (c.space.id !== 'world') return; const d = near(GIANT.x, GIANT.z)
  if (!has('ha-seen') && (d < 42 || giantDone() > 0.01)) { did('ha-seen'); leads.refresh() }
  if (whole() && !has('ha-look') && d < 60 && !busy && !talking() && !c.input.locked && !c.ui.openPanel && c.player.state !== 'sit' && !c.player.carried) void look()
}
/** All the turf at once, for trying what comes after. */
const scour = () => { for (let u = -32; u < 32; u += 1.4) for (let v = -22; v < 22; v += 1.4) clearGiant(...giantPlace(u, v), 1.6) }
export const hareTest = { STONE, EYE, steps, scour, whole, take, put }
dev({ group: 'People', label: 'The chalk hare on the downs', find: 'giant chalk downs eye stone', state: () => !open() ? 'Only with the wide country' : `${bare()} of ${parts} bare, eye ${eyeIn() ? 'in' : has('ha-stone') ? 'with you' : 'on the beach'}`, actions: {
  Go: x => { const [u, v] = giantPlace(-6, -16); x.player.teleport(u, v, Math.PI) }, 'To the stone': x => x.player.teleport(STONE.x, STONE.z - 3, 0), 'All turf off': scour, Forget: () => { S.did = S.did.filter(k => !k.startsWith('ha-')); setEye(false); lay() } } })
