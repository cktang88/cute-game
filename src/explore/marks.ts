/** What stands on the maps besides the painting: leads (src/core/leads.ts), the player's own pins, and the light in the world at the place being followed. The brief is docs/refs/guidance.md. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { type Lead, leads, type Spot } from '../core/leads.ts'
import { settings } from '../core/settings.ts'
import { btn, el, esc } from '../ui/dom.ts'
import { uiIcon } from '../ui/icons.ts'
import { heightAt, poi, waterAt } from '../world/layout.ts'
import { type Pin, PINS, state } from './state.ts'

let ctx: Ctx
/** Straight-line metres, as the line under the day says them: rounded to 5 above 30. */
export const metres = (d: number) => `${d > 30 ? Math.round(d / 5) * 5 : Math.round(d)} m`
/** Where a lead stands in the valley. What waits indoors waits at the door. */
export function where(s: Spot | null): { x: number; z: number; r: number } | null { if (!s) return null; if (s.space && s.space !== 'world') { const h = poi('home'); return { x: h.x, z: h.z + 5, r: 0 } } return { x: s.x, z: s.z, r: s.r ?? 0 } }
const shownLeads = () => settings.guide === 'off' ? leads.list('open').filter(l => l.id === 'pin') : leads.list().filter(l => (l.state === 'new' || l.state === 'open') && l.spot)

// ------------------------------------------------------------------ the player's own pins
/** Six pictures, in the order the buttons have them. */
export const PICS: [string, string][] = [['gem', '#7fb6c9'], ['flower', '#e58aa6'], ['fish', '#6fa8a0'], ['star', '#f4b83a'], ['house', '#c56a4c'], ['question', '#a58ac0']]
export const pinArt = (i: number, cls = '') => `<span class="pinart ${cls}" style="--c:${PICS[i]?.[1] ?? PICS[3][1]}">${uiIcon(PICS[i]?.[0] ?? 'star')}</span>`
const goalIs = (p: Pin) => !!state.way && Math.hypot(state.way[0] - p.x, state.way[1] - p.z) < .5
export const followed = goalIs
export const pinName = (p: Pin) => p.n || ({ gem: 'Something that glittered', flower: 'Flowers', fish: 'A good place to fish', star: 'A place to come back to', house: 'Somebody lives here', question: 'What was that?' } as Record<string, string>)[PICS[p.i][0]]
/** Follow a place of the player's own choosing: it becomes a lead like any other, with the kite over it. */
export function goTo(x: number, z: number, name: string) { state.way = [x, z]; state.wayName = name; const l = leads.get('pin')!; l.title = name; leads.refresh(); leads.follow('pin') }
export function letGo() { if (!state.way) return; const mine = leads.now?.id === 'pin'; state.way = null; leads.refresh(); if (mine) { const l = leads.list('open')[0] ?? leads.list('new').find(q => !q.unread); if (l) leads.follow(l.id) } }
export function addPin(x: number, z: number, i = 3): Pin | null {
  if (state.pins.length >= PINS) { ctx.ui.toast(`${PINS} pins are all there are. Take one out somewhere first.`, { kind: 'warn' }); ctx.audio.play('ui-close'); return null }
  const p: Pin = { x: +x.toFixed(1), z: +z.toFixed(1), i, n: '' }; state.pins.push(p); ctx.audio.play('pin'); return p
}
export function dropPin(p: Pin) { if (goalIs(p)) letGo(); const i = state.pins.indexOf(p); if (i >= 0) state.pins.splice(i, 1); ctx.audio.play('ui-close') }
/** Pin the spot the player stands on; pressed again in the same place, the picture changes. */
function pinHere() {
  const q = ctx.player.position, near = state.pins.find(p => Math.hypot(p.x - q.x, p.z - q.z) < 4)
  if (near) { near.i = (near.i + 1) % PICS.length; ctx.audio.play('ui-click'); ctx.ui.toast(`The pin is a ${PICS[near.i][0] === 'question' ? 'question mark' : PICS[near.i][0]} now.`, { icon: PICS[near.i][0] }); return }
  if (addPin(q.x, q.z)) ctx.ui.toast('A pin in the map, where you stand. Press again to change its picture.', { icon: 'pin' })
}

// ------------------------------------------------------------------ on the big map
export interface Sel { lead?: string; pin?: Pin; moving?: boolean }
const kind = (l: Lead) => leads.now === l ? 'now' : l.state === 'new' ? 'new' : 'open'
/** All marks, laid into the sheet; those that would lie on top of each other step aside. */
export function bigMarks(put: (x: number, z: number, cls: string) => HTMLElement, sel: Sel, pick: (s: Sel) => void) {
  const all: HTMLElement[] = [], taken: [number, number, number][] = []
  const spread = (m: HTMLElement, x: number, z: number) => { const t = taken.find(q => Math.hypot(q[0] - x, q[1] - z) < 7), n = t ? ++t[2] : (taken.push([x, z, 0]), 0); (m.firstElementChild as HTMLElement).style.marginLeft = `${(n % 2 ? 1 : -1) * Math.ceil(n / 2) * 30}px` }
  for (const p of state.pins) { const m = put(p.x, p.z, `mk-pin${sel.pin === p ? ' on' : ''}${sel.pin === p && sel.moving ? ' lift' : ''}`), b = btn(pinArt(p.i) + (p.n ? `<em>${esc(p.n)}</em>` : ''), () => { ctx.audio.play('ui-click'); pick(sel.pin === p ? {} : { pin: p }) }, ''); b.setAttribute('aria-label', pinName(p)); m.append(b); all.push(m) }
  for (const l of [...shownLeads()].sort((a, b) => +(b === leads.now) - +(a === leads.now))) { if (l.id === 'pin') continue; const w = where(l.spot)!, k = kind(l)
    if (w.r > 8) { const c = put(w.x, w.z, `mk-area ${k}`); c.style.setProperty('--r', String(w.r)); c.append(el('i')); all.push(c) }
    const m = put(w.x, w.z, `mk-lead ${k}${sel.lead === l.id ? ' on' : ''}`), b = btn(uiIcon(l.state === 'new' ? 'letter' : 'lead'), () => { ctx.audio.play('ui-click'); pick(sel.lead === l.id ? {} : { lead: l.id }) }, ''); b.setAttribute('aria-label', l.title); m.append(b); spread(m, w.x, w.z); all.push(m) }
  return all
}
/** The page beside the map for a lead or a pin. */
export function sidePage(side: HTMLElement, sel: Sel, again: (s?: Sel) => void) {
  const q = ctx.player.position, out = ctx.space.id === 'world', far = (x: number, z: number) => out ? `<p class="soft num">${metres(Math.hypot(x - q.x, z - q.z))} from where you stand</p>` : ''
  if (sel.lead) { const l = leads.get(sel.lead); if (!l || !l.spot) return false; const w = where(l.spot)!, mine = leads.now === l
    side.append(el('div', `leadhead ${kind(l)}`, `${uiIcon(l.state === 'new' ? 'letter' : 'lead')}<div><small>${l.state === 'new' ? 'Not begun' : 'Under way'}${l.who ? `, ${esc(l.who)}` : ''}</small><h3 class="h1">${esc(l.title)}</h3></div>`))
    if (l.step) side.append(el('p', 'leadstep', `${esc(l.step.text)}${l.step.count ? ` <b class="num">${esc(l.step.count)}</b>` : ''}`)); side.insertAdjacentHTML('beforeend', w.r > 8 ? `<p class="soft">Somewhere in the ring.</p>` : far(w.x, w.z))
    side.append(btn(mine ? 'You are following this' : 'Follow this', () => { leads.read(l.id); leads.follow(l.id); ctx.audio.play('place'); again() }, mine ? 'btn' : 'btn main')); return true }
  const p = sel.pin; if (!p || !state.pins.includes(p)) return false
  const name = el('input', 'field'); name.value = p.n; name.placeholder = pinName(p); name.maxLength = 28; name.setAttribute('aria-label', 'What is here'); name.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') name.blur() }; name.onchange = () => { p.n = name.value.trim(); if (goalIs(p)) goTo(p.x, p.z, pinName(p)); again() }
  const row = el('div', 'pics'); PICS.forEach(([n], i) => { const b = btn(pinArt(i), () => { p.i = i; ctx.audio.play('ui-click'); again() }, p.i === i ? 'on' : ''); b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', String(p.i === i)); row.append(b) })
  side.append(el('h3', 'h2', 'Your pin'), name, row); side.insertAdjacentHTML('beforeend', far(p.x, p.z))
  const on = goalIs(p); side.append(btn(on ? 'Stop following' : 'Follow it', () => { if (on) letGo(); else goTo(p.x, p.z, pinName(p)); ctx.audio.play('place'); again() }, on ? 'btn' : 'btn main'))
  side.append(btn(sel.moving ? 'Click where it should go' : 'Move it', () => again({ pin: p, moving: !sel.moving }), sel.moving ? 'btn on' : 'btn'), btn('Take it out', () => { dropPin(p); again({}) }, 'btn quiet')); return true
}
export function movePin(p: Pin, x: number, z: number) { const on = goalIs(p); p.x = +x.toFixed(1); p.z = +z.toFixed(1); if (on) goTo(p.x, p.z, pinName(p)); ctx.audio.play('pin') }

// ------------------------------------------------------------------ on the corner map
let host: HTMLElement, goal: HTMLElement, arrow: HTMLElement, dist: HTMLElement; const pool: HTMLElement[] = [], keys: string[] = []
export function miniSetup(m: HTMLElement) { host = m; goal = el('div', 'mm now', `<u></u><span></span>`); arrow = goal.querySelector('u')!; dist = el('div', 'mm-far num'); m.append(goal, dist) }
/** `at(x, z)` gives pixels from the middle; R is how far the rim is. */
export function miniMarks(at: (x: number, z: number) => [number, number], R: number) {
  let n = 0; const p = ctx.player.position
  const small = (x: number, z: number, key: string, html: string, rim: boolean) => { let [a, b] = at(x, z); const l = Math.hypot(a, b), off = l > R; if (off && !rim) return; if (off) { a *= R / l; b *= R / l }
    let e = pool[n]; if (!e) { pool.push(e = el('div', 'mm')); host.insertBefore(e, goal) } const k = key + (off ? ' off' : ''); if (keys[n] !== k) { keys[n] = k; e.className = 'mm ' + k; e.innerHTML = html } e.style.display = ''; e.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`; n++ }
  for (const q of state.pins) if (!goalIs(q)) small(q.x, q.z, 'pn p' + q.i, pinArt(q.i), false)
  const now = settings.guide === 'off' && leads.now?.id !== 'pin' ? null : leads.now
  for (const l of shownLeads()) if (l !== now) { const w = where(l.spot); if (w) small(w.x, w.z, l.state, uiIcon(l.state === 'new' ? 'letter' : 'lead'), true) }
  for (let i = n; i < pool.length; i++) pool[i].style.display = 'none'
  const w = now ? where(now.spot) : null; goal.style.display = w ? '' : 'none'; if (!w) { dist.textContent = ''; return }
  let [a, b] = at(w.x, w.z); const l = Math.hypot(a, b), off = l > R, d = Math.hypot(w.x - p.x, w.z - p.z); if (off) { a *= R / l; b *= R / l }
  goal.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`; arrow.style.display = off ? '' : 'none'; if (off) arrow.style.transform = `rotate(${Math.atan2(a, -b).toFixed(3)}rad)`
  const pic = now!.id === 'pin' ? 'pin' : now!.state === 'new' ? 'letter' : 'lead', s = goal.lastElementChild as HTMLElement; if (s.dataset.k !== pic) { s.dataset.k = pic; s.innerHTML = uiIcon(pic) }
  const inside = w.r > 8 && d < w.r; goal.classList.toggle('ring', w.r > 8 && !off); if (w.r > 8 && !off) goal.style.setProperty('--ring', `${(w.r * R / 41).toFixed(0)}px`)
  const t = inside ? 'Somewhere here' : metres(d); if (dist.textContent !== t) dist.textContent = t
}

// ------------------------------------------------------------------ in the world: a soft standing light with petals going up in it
let beam: THREE.Mesh, petals: THREE.Points, lit = 0, bx = 1e9, bz = 1e9; const U = { uT: { value: 0 }, uA: { value: 0 }, uC: { value: new THREE.Color('#ffd27a') } }
function setupBeam() {
  const g = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true); g.translate(0, .5, 0)
  beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: U,
    vertexShader: 'varying vec2 vU; varying float vF; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vec3 n = normalize(vec3(position.x, 0., position.z)), v = normalize(vec3(cameraPosition.x - w.x, 0., cameraPosition.z - w.z)); vF = abs(dot(n, v)); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec2 vU; varying float vF; uniform float uT, uA; uniform vec3 uC; void main(){ float s = .8 + .2 * sin(vU.x * 37.7 + uT * .5) * sin(vU.x * 62.8 - uT * .33); float a = pow(vF, 3.4) * s * smoothstep(0., .03, vU.y) * pow(1. - vU.y, 1.5); gl_FragColor = vec4(uC, a * uA); }' }))
  const n = 26, A = new Float32Array(n * 3); for (let i = 0; i < n; i++) A.set([Math.random(), Math.random(), Math.random()], i * 3); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(A, 3))
  petals = new THREE.Points(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: 'uniform float uT, uA; varying float vA; varying float vR; void main(){ float t = fract(position.y + uT * (.035 + .02 * position.z)), a = position.x * 6.283 + uT * (.35 + .3 * position.z) , r = .35 + .75 * position.z; vec4 e = modelViewMatrix * vec4(cos(a) * r, t * .55, sin(a) * r, 1.); vA = smoothstep(0., .06, t) * smoothstep(1., .55, t) * min(1., uA * 3.); vR = position.x * 6.283 + uT * (1. + position.z); gl_Position = projectionMatrix * e; gl_PointSize = clamp(.17 * projectionMatrix[1][1] * 600. / max(-e.z, .5), 2.5, 26.); }',
    fragmentShader: 'varying float vA, vR; void main(){ vec2 q = gl_PointCoord - .5; float c = cos(vR), s = sin(vR); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); q.y *= 1.9; if (dot(q, q) > .22) discard; gl_FragColor = vec4(mix(vec3(.93, .36, .5), vec3(1., .78, .82), q.x + .5), vA); }' }))
  for (const o of [beam, petals]) { o.frustumCulled = false; o.renderOrder = 4; o.visible = false; o.userData.noReflect = true; o.name = 'lead light'; ctx.spaces.world.scene.add(o) }
}
function updateBeam(dt: number) {
  const l = settings.guide === 'full' && ctx.space.id === 'world' ? leads.now : null, w = l && l.id !== 'pin' ? where(l.spot) : null, c = ctx.player.position; let want = 0
  if (w) { const d = Math.hypot(w.x - c.x, w.z - c.z), near = Math.max(12, w.r); want = Math.max(0, Math.min(1, (d - near) / 14)); if (Math.hypot(w.x - bx, w.z - bz) > .5) { if (lit < .02) { bx = w.x; bz = w.z } else want = 0 } }
  lit += (want - lit) * Math.min(1, dt * 2.5); const on = lit > .012 && ctx.space.id === 'world'; beam.visible = petals.visible = on; if (!on) return
  const cam = ctx.cam.camera.position, d = Math.hypot(cam.x - bx, cam.z - bz), y = Math.max(heightAt(bx, bz), waterAt(bx, bz)) - .1, r = Math.min(6, 1.15 + d * .011), night = ctx.clock.night
  U.uT.value = ctx.time; U.uA.value = lit * (.6 - night * .2); U.uC.value.set('#ffd98c').multiplyScalar(1.5 - night * .7); beam.position.set(bx, y, bz); beam.scale.set(r, 17 + d * .1, r); petals.position.copy(beam.position); petals.scale.set(r, 13, r)
}

export function setupMarks(c: Ctx) {
  ctx = c; setupBeam()
  leads.add({ id: 'pin', title: 'Your pin', status: () => state.way ? 'open' : 'hidden', at: () => state.way && { x: state.way[0], z: state.way[1] }, steps: () => [{ text: 'Go and see', done: false }] })
  addEventListener('keydown', e => { if (e.code !== 'KeyK' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element)?.matches?.('input,textarea')) return; if (c.space.id === 'world' && !c.input.locked && !c.ui.openPanel) pinHere() })
}
/** A game was loaded: the pin being followed gets its name back. */
export const marksLoaded = () => { const l = leads.get('pin'); if (l) l.title = state.wayName || 'Your pin' }
export function updateMarks(dt: number) { updateBeam(dt) }
