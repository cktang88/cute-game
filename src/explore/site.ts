/**
 * What a place with something to do does for whoever arrives there (docs/refs/guidance.md, section 3). One helper for every work and puzzle:
 * what can be handled now has a slow warm shimmer, and a card says what is to be done here; 45 s without progress brings the next step in other words,
 * 90 s a strong light, three minutes an offer to do that one step. The camera is never taken: the card has a key (V) for whoever wants to be shown.
 *   site(ctx, { id: 'wheel', x, z, r: 14, from, to, done, key, parts: [{ at, when, say, mesh?, go? }] })
 */
import * as THREE from 'three'
import type { Ctx, Interactable } from '../core/types.ts'
import { leads, type Step } from '../core/leads.ts'
import { settings } from '../core/settings.ts'
import { btn, esc } from '../ui/dom.ts'
import { uiIcon } from '../ui/icons.ts'
import { gaze } from './mend.ts'
import { found } from './state.ts'

type V = THREE.Vector3
export interface Part {
  /** where the hand goes, in the world */ at: () => V
  /** can it be handled now? The first part that can is the next step. */ when: () => boolean
  /** may be handled, but is it what comes next? Left out: yes */ due?: () => boolean
  /** the step in other words, for somebody who has been standing here a while */ say: string | (() => string)
  /** a second hint, for a riddle nobody does for you: said when the offer would have come */ more?: () => string
  /** what shimmers; without it only the glow at `at` */ mesh?: () => THREE.Object3D | null | undefined
  /** does the step for them; without it nobody offers */ go?: () => void
}
export interface Site {
  id: string; x: number; z: number; r: number
  /** the first look: from where, at what */ from: () => V; to: () => V; fov?: number
  /** nothing to do here (for now) */ done: () => boolean
  /** for `puzzle`: solved for good */ over?: () => boolean
  /** anything that changes when there is progress */ key: () => string | number
  parts: Part[]
  /** said while nothing here can be handled: what is missing and where it is */ wait?: () => string | null
  /** who offers: 'Marlow' */ who?: string
  /** the lead this belongs to; `id` by default */ lead?: string
  /** which one to touch is the riddle: the mark is a ring over the whole place until the strong hint */ riddle?: number; /** and what it is that one may touch there, in plain words */ look?: string
}
/** Within reach from any side: nobody should have to look for the one spot where the prompt comes. */
const REACH = 2.1
/** The step of an interactable, as a part. */
export const use = (i: Interactable, when: () => boolean, say: Part['say'], mesh?: Part['mesh'], go = true): Part => (i.radius = Math.max(i.radius, REACH), { at: () => i.position, when: () => when() && !!i.prompt(), say, mesh, go: go ? () => i.interact() : undefined })

const sites: Site[] = []
export const site = (s: Site) => { sites.push(s) }
/** A puzzle nobody writes a letter about: standing in front of it opens a lead of its own. Steps are plain, a verb first, 34 letters at most. */
export const puzzle = (s: Site, title: string, steps: () => Step[]) => { site(s); leads.add({ id: s.lead ?? s.id, title, status: () => s.over?.() ? 'done' : found.has('kn-' + s.id) ? 'open' : 'hidden', at: () => ({ x: s.x, z: s.z }), steps }) }
/** For tools and developer mode. */
export const helping = { site: null as Site | null, part: null as Part | null, idle: 0, sites, said: '' }

// ---- the shimmer: the thing's own shape drawn once more, thin and warm, with a slow band of light going up it
const U = { uT: { value: 0 }, uK: { value: 1 } }
const mat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { ...U, uS: { value: 0 } },
  vertexShader: 'varying vec3 vN, vP; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vec4 e = viewMatrix * w; vD = -e.z; gl_Position = projectionMatrix * e; }',
  fragmentShader: 'varying vec3 vN, vP; varying float vD; uniform float uT, uK, uS; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(cameraPosition - vP))); float b = fract(vP.y * .4 + (vP.x + vP.z) * .16 - uT * .3); b = smoothstep(.45, .75, b) * smoothstep(1., .8, b); float a = (.1 + .45 * f * f + 1.1 * b) * (.75 + .25 * sin(uT * 2.1)) * (1. + uS) * uK * smoothstep(19., 12., vD); gl_FragColor = vec4(vec3(1., .5, .08) * a, a); }' })
const soft = mat(), strong = mat(); strong.uniforms.uS.value = .55
const coats = new Map<THREE.Object3D, THREE.Mesh[]>()
function coat(o: THREE.Object3D) { let l = coats.get(o); if (!l) { l = []; const src: THREE.Mesh[] = []; o.traverse(q => { const m = q as THREE.Mesh; if (m.isMesh && !m.userData.coat) src.push(m) }); for (const m of src) { const k = new THREE.Mesh(m.geometry, soft); k.userData.coat = k.userData.noReflect = true; k.renderOrder = 3; k.raycast = () => {}; k.visible = false; m.add(k); l.push(k) } coats.set(o, l) } return l }

// ---- the glow where the hand goes, and the strong light of 90 seconds
const MAX = 8, P = new Float32Array(MAX * 4); let glow: THREE.Points | null = null
function setupGlow(ctx: Ctx) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(P, 4))
  glow = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: 'attribute vec4 aP; varying float vK; uniform float uT; void main(){ vec4 e = viewMatrix * vec4(aP.xyz, 1.); float d = -e.z; e.xyz *= 1. - min(.5, .55 / max(d, .6)); gl_Position = projectionMatrix * e; float s = aP.w > 1. ? 1.7 : 1.; vK = min(aP.w, 1.6) * (.72 + .28 * sin(uT * 2.1 + aP.x)) * smoothstep(20., 13., d) * smoothstep(.6, 1.6, d); gl_PointSize = aP.w <= 0. ? 0. : clamp(.62 * s * projectionMatrix[1][1] * 600. / max(d, .5), 4., 260.); }',
    fragmentShader: 'varying float vK; uniform float uT; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = length(q); if (d > 1.) discard; float c = exp(-d * d * 60.), h = pow(1. - d, 2.6) * .42, r = exp(-pow((d - fract(uT * .32) * .9) * 11., 2.)) * (1. - fract(uT * .32)) * .3, s = (exp(-abs(q.x) * 34.) + exp(-abs(q.y) * 34.)) * pow(1. - d, 3.) * .5; float a = (c + h + r + s) * vK; gl_FragColor = vec4(vec3(1., .74, .36) * a, a); }' }))
  glow.frustumCulled = false; glow.renderOrder = 6; glow.userData.noReflect = true; glow.name = 'site glow'; ctx.spaces.world.scene.add(glow)
}

// ---- the offer, on screen
let card: HTMLButtonElement | null = null, offer: (() => void) | null = null
function ask(ctx: Ctx, s: Site, p: Part | null) {
  offer = p?.go ? () => { offer = null; helping.idle = 0; card?.classList.remove('on'); p.go!(); ctx.audio.play('done') } : null
  if (!card) { card = btn('', () => offer?.(), 'shall'); ctx.ui.root.append(card); addEventListener('keydown', e => { if (e.code === 'KeyH' && !e.repeat && offer && !ctx.ui.openPanel && !ctx.input.locked) offer() }) }
  if (offer) card.innerHTML = `${uiIcon('hand')}<span><b>"Shall I?"</b><small>${esc(s.who ? `${s.who} does this one step with you` : 'Have this one step done')}</small></span><kbd>H</kbd>`; card.classList.toggle('on', !!offer)
}
// ---- the card that says what is to be done, and shows it to whoever asks
let sign: HTMLButtonElement | null = null, view: (() => void) | null = null, gone = 0
function point(ctx: Ctx, s: Site | null, line = '', show?: () => void) {
  view = s && show ? () => { point(ctx, null); show() } : null; gone = 16
  if (!sign) { if (!s) return; sign = btn('', () => view?.(), 'shall glance'); ctx.ui.root.append(sign); addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && view && !ctx.player.carried && !ctx.ui.openPanel && !ctx.input.locked) view() }) }
  if (s) sign.innerHTML = `${uiIcon('lead')}<span><b>${esc(line)}</b><small>Look at it</small></span><kbd>V</kbd>`; sign.classList.toggle('on', !!view)
}
/** The step now asked for lies somewhere else (the tide table hangs at the lighthouse, not on the ship). */
const afar = (s: Site) => { const l = leads.get(s.lead ?? s.id), q = l?.steps?.().find(q => !q.done)?.at, at = typeof q === 'function' ? null : q; return !!at && (!!at.space && at.space !== 'world' || Math.hypot(at.x - s.x, at.z - s.z) > s.r + 8) }
/** The step as its lead says it: short, a verb first. */
const brief = (s: Site) => { const l = leads.get(s.lead ?? s.id); return s.look ?? (afar(s) ? l?.title : undefined) ?? l?.step?.text ?? l?.steps?.().find(q => !q.done)?.text ?? l?.title ?? '' }
const text = (p: Part) => typeof p.say === 'function' ? p.say() : p.say

let now: Site | null = null, key: string | number = '', t = 0, stage = 0, led = false, woken = false
const shown = new Set<THREE.Mesh>()
export function updateSites(ctx: Ctx, dt: number) {
  if (!glow) setupGlow(ctx); U.uT.value = ctx.time; const c = ctx.player.position, guide = settings.guide, out = ctx.space.id === 'world', calm = !ctx.input.locked && !ctx.ui.openPanel && ctx.player.state !== 'action'
  if (view && ((gone -= dt) < 0 || !now || !out)) point(ctx, null) // the card's time runs whatever else is going on, and it never follows anybody home
  if ((t -= dt) < 0) { t = .25
    let best: Site | null = null, bd = 1e9; if (out) for (const s of sites) { if (s.over && !found.has('kn-' + s.id) && !s.over() && Math.hypot(c.x - s.x, c.z - s.z) < s.r) found.add('kn-' + s.id); if (s.done()) continue; let d = Math.hypot(c.x - s.x, c.z - s.z) - s.r; for (const p of s.parts) { const v = p.at(), q = Math.hypot(c.x - v.x, c.z - v.z); if (q < 13 && p.when()) d = Math.min(d, q < 7 ? q - 30 : -.1) } if (d < 0 && d < bd) { bd = d; best = s } }
    if (best !== now) { now = best; point(ctx, null); stage = 0; helping.idle = 0; key = now?.key() ?? ''; ask(ctx, now ?? sites[0], null)
      led = !woken && !!leads.now && !leads.auto /* a game opened again right here: what you chose to follow stays */ }
    woken = true
    if (now && !led && guide !== 'off' && !ctx.player.carried /* only driving past */) { const l = leads.get(now.lead ?? now.id); if (l && (l.state === 'open' || l.state === 'new')) { led = true; if (leads.now !== l && leads.now?.id !== 'pin' && leads.propose(l.id)) leads.read(l.id) } } // the story opens its lead a moment after we arrive
    if (now && calm && Math.hypot(c.x - now.x, c.z - now.z) < now.r && !found.has('at-' + now.id)) { found.add('at-' + now.id); const s = now, line = brief(s); if (guide !== 'off' && line) point(ctx, s, line, () => gaze(ctx, s.from(), s.to(), 6, s.fov ?? 40, { turn: true })) }
    helping.site = now; leads.nearer ??= l => { const s = now, p = helping.part; if (!s || (s.lead ?? s.id) !== l.id || afar(s)) return null; if (s.riddle && stage < 2) return { x: s.x, z: s.z, r: s.riddle, ...(s.look ? { look: { say: s.look } } : {}) }; const v = p?.at(); return v ? { x: +v.x.toFixed(1), z: +v.z.toFixed(1) } : null }
  }
  // ---- what shines
  let n = 0; const next = now?.parts.find(p => p.when() && (p.due?.() ?? true)) ?? null; helping.part = next; const want = new Set<THREE.Mesh>()
  if (out && guide === 'full') for (const s of sites) if (Math.hypot(s.x - c.x, s.z - c.z) < 110 && !s.done()) for (const p of s.parts) { if (n >= MAX) break; const v = p.at(); if (Math.hypot(v.x - c.x, v.z - c.z) > 17 || !p.when()) continue; const big = stage > 1 && p === next; P.set([v.x, v.y, v.z, big ? 1.6 : 1], n * 4); n++
    const m = p.mesh?.(); if (m) for (const k of coat(m)) { k.visible = true; k.material = big ? strong : soft; want.add(k); shown.add(k) } }
  for (const k of shown) if (!want.has(k)) { k.visible = false; shown.delete(k) }
  for (let i = n; i < MAX; i++) P[i * 4 + 3] = 0; glow!.visible = n > 0; if (n) glow!.geometry.attributes.aP.needsUpdate = true; U.uK.value = 1 - ctx.clock.night * .35
  // ---- how long nothing has moved
  if (!now) return; const k = now.key(); if (k !== key) { key = k; helping.idle = 0; stage = 0; ask(ctx, now, null); point(ctx, null); return } if (!calm || guide !== 'full') return
  helping.idle += dt; const s = helping.idle
  if (stage === 0 && s > 45) { stage = 1; const line = next ? text(next) : now.wait?.(); if (line) { helping.said = line; ctx.ui.toast(line, { icon: 'lead' }) } else stage = 9 }
  else if (stage === 1 && s > 90) { stage = 2; if (next) { point(ctx, now, brief(now), () => { const v = next.at(), a = Math.atan2(c.x - v.x, c.z - v.z); gaze(ctx, new THREE.Vector3(v.x + Math.sin(a) * 4.2, v.y + 1.5, v.z + Math.cos(a) * 4.2), v, 6, 40, { turn: true }) }); gone = 60 } }
  else if (stage === 2 && s > 180) { stage = 3; point(ctx, null); if (next?.more && !next.go) ctx.ui.toast(helping.said = next.more(), { icon: 'lead' }); else ask(ctx, now, next) }
  else if (stage === 3 && s > 260) { stage = 2; helping.idle = 100 }
}
/** Developer mode and tools: pretend so many seconds have passed. */
export const wait = (s: number) => { helping.idle += s }
/** A site's first look is shown again, and its clock starts over. */
export const forgetSite = (id: string) => { found.delete('at-' + id); if (now?.id === id) { now = null; t = 0 } }
