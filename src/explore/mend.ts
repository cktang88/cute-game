/**
 * Tools for mending the valley (docs/refs/valley-mends.md): the camera looks at what woke up, dust where something heavy lands,
 * things that move with weight, and the steps each work is made of. `valley` itself says only whether a work is done.
 */
import { held } from '../core/view.ts'
import { look as hand } from '../critters/input.ts'
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { type Lamp, lamps, Place, places } from './kit.ts'
import { uber } from './material.ts'
import { lampsChanged } from './lanes.ts'
import { found, state } from './state.ts'

/**
 * For shop. `step(work)` counts what has been done by hand so far. Put a function in `wait[work]` that returns a line while the last,
 * finishing touch must wait for somebody (Marlow ties the knot himself): it is shown in place of the prompt. Then call valley.mend(work).
 */
export const mending = { step: (_w: string) => 0 as number, wait: {} as Record<string, (() => string | null) | undefined> }
const steps: Record<string, () => number> = {}
mending.step = w => steps[w]?.() ?? 0
export const countSteps = (w: string, f: () => number) => { steps[w] = f }

type Job = (dt: number) => boolean
const jobs = new Set<Job>()
/** Run each frame until it returns true. */
export const job = (f: Job) => { jobs.add(f); return () => jobs.delete(f) }
/** k goes 0..1 over `s` seconds; `end` runs once at the end. */
export const over = (s: number, f: (k: number) => void, end?: () => void) => { let t = 0; return job(dt => { t += dt; f(Math.min(1, t / s)); if (t < s) return false; end?.(); return true }) }
export const later = (s: number, f: () => void) => over(s, () => {}, f)
export const updateMending = (ctx: Ctx, dt: number) => { for (const j of [...jobs]) if (j(dt)) jobs.delete(j); dust(ctx) }
/** Comes down fast and knocks twice before it lies still: 0..1. */
export const thump = (t: number) => t < .55 ? (t / .55) ** 2 : t < .82 ? 1 - .09 * Math.sin((t - .55) / .27 * Math.PI) : 1 - .02 * Math.sin((t - .82) / .18 * Math.PI)
export const ease = (t: number) => t * t * (3 - 2 * t)

/** Look at something for a few seconds, then back to the player. Any key to walk cuts it short after the first second. Only for what the player has just done or asked for: the lens is never taken from somebody who did neither.
 *  `turn`: moving the view ends it as well. `after`: the second picture of a pair, which does not come if the first was cut short. */
let look = 0, short = -99
export function gaze(ctx: Ctx, from: THREE.Vector3, to: THREE.Vector3, secs: number, fov = 42, o: { turn?: boolean; after?: boolean } = {}) {
  if (o.after && ctx.time - short < 12) return
  // never out of somebody's run, jump or glide: it waits until they stand, and is let go if they do not
  const me = ++look, where = ctx.space.id, still = () => Math.hypot(ctx.input.move.x, ctx.input.move.y) < .3 && !['glide', 'jump', 'swim', 'run', 'walk'].includes(ctx.player.state); let t = 0, wait = 0, on = false; const was = hand.turned
  let away = false; const end = () => { away = true }, start = () => { on = true; held.end = end; ctx.cam.focus({ position: from, target: to, fov }) }, quit = () => { if (held.end === end) held.end = null; ctx.cam.focus(null) }; if (still()) start()
  job(dt => { if (me !== look) { if (held.end === end) held.end = null; return true } if (ctx.space.id !== where) { if (on) quit(); return true } /* a shot of the valley is no use indoors, and must not lie in wait outside */ if (!on) { wait += dt; if (still()) start(); return !on && wait > 1.5 /* later than that it is no answer any more */ } t += dt; const walks = t > 1.2 && Math.hypot(ctx.input.move.x, ctx.input.move.y) > .3, cut = away || walks || !!o.turn && t > .2 && Math.abs(hand.turned - was) > .04; if (t < secs && !cut) return false; if (cut) short = ctx.time; quit(); return true })
}

/** Dust, spray or petals thrown up where something lands. */
const N = 96, puffs = { at: new Float32Array(N * 4), v: new Float32Array(N * 4), c: new Float32Array(N * 3), i: 0, last: -99, mesh: null as THREE.Points | null }
export function burst(ctx: Ctx, x: number, y: number, z: number, o: { n?: number; reach?: number; up?: number; col?: string } = {}) {
  const c = new THREE.Color(o.col ?? '#cdb892'), r = o.reach ?? 1; for (let k = 0; k < (o.n ?? 22); k++) { const i = puffs.i++ % N, a = Math.random() * 6.283, q = (.3 + .7 * Math.random()) * r; puffs.at.set([x + Math.cos(a) * .45 * q, y + Math.random() * .1, z + Math.sin(a) * .45 * q, ctx.time], i * 4); puffs.v.set([Math.cos(a) * q * 1.6, (.3 + Math.random()) * (o.up ?? .9), Math.sin(a) * q * 1.6, .05 + Math.random() * .09], i * 4); puffs.c.set([c.r, c.g, c.b], i * 3) }
  puffs.last = ctx.time; if (puffs.mesh) for (const k of ['aP', 'aV', 'aC']) puffs.mesh.geometry.attributes[k].needsUpdate = true
}
const uT = { value: 0 }, uL = { value: 1 }
function dust(ctx: Ctx) {
  if (!puffs.mesh) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(puffs.at, 4)); g.setAttribute('aV', new THREE.BufferAttribute(puffs.v, 4)); g.setAttribute('aC', new THREE.BufferAttribute(puffs.c, 3)); puffs.at.fill(-99)
    const m = puffs.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT, uL },
      vertexShader: 'attribute vec4 aP, aV; attribute vec3 aC; varying vec4 vC; uniform float uT, uL; void main(){ float t = uT - aP.w, k = (1.-exp(-t*3.))/3.; vec3 q = aP.xyz + vec3(aV.x*k, aV.y*k*1.6 - .16*t*t, aV.z*k); vec4 e = viewMatrix*vec4(q,1.); gl_Position = projectionMatrix*e; float a = smoothstep(0.,.06,t)*smoothstep(1.7,.2,t); vC = vec4(aC*uL, a*.34); gl_PointSize = clamp(aV.w*(1.+t*1.6)*projectionMatrix[1][1]*600./max(-e.z,.4), 1., 120.); if (t > 1.7 || t < 0.) gl_Position = vec4(2.,2.,2.,1.); }',
      fragmentShader: 'varying vec4 vC; void main(){ float d = length(gl_PointCoord-.5)*2.; if (d > 1.) discard; gl_FragColor = vec4(vC.rgb, vC.a*(1.-d*d)); }' })); m.frustumCulled = false; m.renderOrder = 5; m.name = 'dust'; m.visible = false; ctx.spaces.world.scene.add(m) }
  uT.value = ctx.time; uL.value = 1 - ctx.clock.night * .6; puffs.mesh.visible = ctx.time - puffs.last < 1.8 && ctx.space.id === 'world'
}

/** Part of a place that comes and goes: built in the place's own coordinates, with its lamps. `show(false)` hides it and puts them out. */
export function part(p: Place, seed: number, f: (q: Place) => void, at?: THREE.Vector3) {
  const q = new Place(p.ctx, 'k', at ? 0 : p.ox, at ? 0 : p.oz, seed); places.pop(); const n = lamps.length; q.b.m.copy(at ? new THREE.Matrix4() : p.b.m); q.b.scale(1, 1, 1); f(q)
  const mine: Lamp[] = lamps.slice(n), grp = new THREE.Group(), hold = new THREE.Group(); if (q.b.idx.length) grp.add(q.b.mesh(uber)); if (q.l.idx.length) grp.add(q.l.mesh()); if (at) grp.position.copy(at); hold.add(grp); p.attach(hold)
  return { grp, lamps: mine, show(on: boolean) { grp.visible = on; for (const l of mine) l.on = on ? 1 : 0; lampsChanged() } }
}
/** Forget the steps of a work: its keys in `found` and `tally` all begin with this. */
export function forget(prefix: string) { for (const k of [...found]) if (k.startsWith(prefix)) found.delete(k); for (const k in state.tally) if (k.startsWith(prefix)) delete state.tally[k] }
/** The stone the wheel turns on. shop may replace this: name what the player would set (null: they have nothing that will do), and take it. */
export const bearing = {
  has: (ctx: Ctx): { name: string; colour: string } | null => { for (const id of ['amethyst', 'aquamarine', 'emerald', 'amber', 'quartz', 'moonstone', 'sunopal']) if (ctx.inventory.count(id)) return { name: id === 'sunopal' ? 'sun opal' : id === 'quartz' ? 'rose quartz' : id, colour: ({ amethyst: '#9a63d6', aquamarine: '#79d0dc', emerald: '#2fa56e', amber: '#e99a2c', quartz: '#f0a9bd', moonstone: '#dfe8f7', sunopal: '#ffb27a' } as Record<string, string>)[id] }; return null },
  take: (ctx: Ctx) => { for (const id of ['amethyst', 'aquamarine', 'emerald', 'amber', 'quartz', 'moonstone', 'sunopal']) if (ctx.inventory.count(id)) { ctx.inventory.remove(id, 1); return } },
  /** Said when they have nothing. */ none: 'An empty socket, no bigger than a hazelnut. It wants a stone: something hard, cut smooth. There is a bench at home for that.',
}
/** The four mended sails. shop may replace this: may they be hung yet, and what is said while they may not. */
export const cloth = { ready: (_ctx: Ctx): boolean => true, none: 'Four bare arms and a few grey rags. It wants cloth: a lot of it, and strong. Somebody in the valley must have a very large pair of curtains.' }
