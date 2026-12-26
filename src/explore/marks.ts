/** What stands on the maps besides the painting: leads (src/core/leads.ts) and the player's own pins. The light in the world is src/world/leadlight.ts. The brief is docs/refs/guidance.md. */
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
/** With a little help the exact place shows only from this near; before that it is a direction, or a ring somewhere round it. */
export const CLOSE = 22
/** A ring that has the place in it, but not in its middle. The same place always gets the same ring. */
export function around(x: number, z: number, r = 0) { if (r > 24) return { x, z, r }; const a = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 * 6.283, d = 13; return { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, r: 24 } }
/** Where the player has stood close by: only then does a bell post or a thing to do get its icon. */
export const been = (x: number, z: number) => !!state.tally[`b${Math.round(x)},${Math.round(z)}`]
export const stoodAt = (x: number, z: number) => { state.tally[`b${Math.round(x)},${Math.round(z)}`] = 1 }
const vague = (w: { x: number; z: number }) => settings.help === 'little' && !(ctx.space.id === 'world' && Math.hypot(w.x - ctx.player.position.x, w.z - ctx.player.position.z) < CLOSE)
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
export function letGo() { if (!state.way) return; state.way = null; leads.refresh() /* and what was followed before it is followed again */ }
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
  for (const l of [...shownLeads()].sort((a, b) => +(b === leads.now) - +(a === leads.now))) { if (l.id === 'pin' || settings.help === 'little' && l !== leads.now && l.id !== sel.lead) continue; const w = where(l.spot)!, k = kind(l)
    if (vague(w)) { const q = around(w.x, w.z, w.r), c = put(q.x, q.z, `mk-area ${k}`); c.style.setProperty('--r', String(q.r)); c.append(el('i')); all.push(c); continue }
    if (w.r > 8) { const c = put(w.x, w.z, `mk-area ${k}`); c.style.setProperty('--r', String(w.r)); c.append(el('i')); all.push(c) }
    const m = put(w.x, w.z, `mk-lead ${k}${sel.lead === l.id ? ' on' : ''}`), b = btn(uiIcon(l.state === 'new' ? 'letter' : 'lead'), () => { ctx.audio.play('ui-click'); pick(sel.lead === l.id ? {} : { lead: l.id }) }, ''); b.setAttribute('aria-label', l.title); m.append(b); spread(m, w.x, w.z); all.push(m) }
  return all
}
/** The page beside the map for a lead or a pin. */
export function sidePage(side: HTMLElement, sel: Sel, again: (s?: Sel) => void) {
  const q = ctx.player.position, out = ctx.space.id === 'world', far = (x: number, z: number) => out ? `<p class="soft num">${metres(Math.hypot(x - q.x, z - q.z))} from where you stand</p>` : ''
  if (sel.lead) { const l = leads.get(sel.lead); if (!l || !l.spot) return false; const w = where(l.spot)!, mine = leads.now === l
    side.append(el('div', `leadhead ${kind(l)}`, `${uiIcon(l.state === 'new' ? 'letter' : 'lead')}<div><small>${l.state === 'new' ? 'Not begun' : 'Under way'}${l.who ? `, ${esc(l.who)}` : ''}</small><h3 class="h1">${esc(l.title)}</h3></div>`))
    if (l.step) side.append(el('p', 'leadstep', `${esc(l.step.text)}${l.step.count ? ` <b class="num">${esc(l.step.count)}</b>` : ''}`)); side.insertAdjacentHTML('beforeend', w.r > 8 || vague(w) ? `<p class="soft">Somewhere in the ring.</p>` : far(w.x, w.z))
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
let host: HTMLElement, goal: HTMLElement, arrow: HTMLElement, dist: HTMLElement, by: HTMLElement; const pool: HTMLElement[] = [], keys: string[] = []
export function miniSetup(m: HTMLElement) { host = m; goal = el('div', 'mm now', `<u></u><span></span>`); arrow = goal.querySelector('u')!; dist = el('div', 'mm-far num'); by = el('div', 'mm-by'); m.append(goal, dist, by) }
/** `at(x, z)` gives pixels from the middle; R is how far the rim is. */
export function miniMarks(at: (x: number, z: number) => [number, number], R: number) {
  let n = 0; const p = ctx.player.position
  const small = (x: number, z: number, key: string, html: string, rim: boolean) => { let [a, b] = at(x, z); const l = Math.hypot(a, b), off = l > R; if (off && !rim) return; if (off) { a *= R / l; b *= R / l }
    let e = pool[n]; if (!e) { pool.push(e = el('div', 'mm')); host.insertBefore(e, goal) } const c = key + (off ? ' off' : ''), k = c + html; if (keys[n] !== k) { keys[n] = k; e.className = 'mm ' + c; e.innerHTML = html } e.style.display = ''; e.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`; n++ }
  for (const q of state.pins) if (!goalIs(q)) small(q.x, q.z, 'pn p' + q.i, pinArt(q.i), false)
  const now = settings.guide === 'off' && leads.now?.id !== 'pin' ? null : leads.now
  // the one flame is what is followed. Other jobs are a picture where they are, once that is on the map, and the nearest says its name
  const g = now ? where(now.spot) : null, near = (settings.help === 'exact' ? shownLeads() : []).flatMap(l => { const w = l !== now && !l.step?.short ? where(l.spot) : null; return w && !(g && Math.hypot(w.x - g.x, w.z - g.z) < 5) ? [{ l, w, d: Math.hypot(w.x - p.x, w.z - p.z) }] : [] }).sort((a, b) => a.d - b.d), said: { x: number; z: number }[] = []; let name = ''
  for (const { l, w, d } of near) { if (said.some(q => Math.hypot(q.x - w.x, q.z - w.z) < 7)) continue; small(w.x, w.z, `job ${l.state}`, uiIcon(l.state === 'new' ? 'letter' : 'star'), false); if (!said.length && d < 26) name = l.title; said.push(w) }
  if (by.textContent !== name) by.textContent = name
  for (let i = n; i < pool.length; i++) pool[i].style.display = 'none'
  const w = now ? where(now.spot) : null; goal.style.display = w ? '' : 'none'; if (!w) { dist.textContent = ''; return }
  let [a, b] = at(w.x, w.z); const l = Math.hypot(a, b) || 1, d = Math.hypot(w.x - p.x, w.z - p.z), off = l > R || settings.help === 'little' && now!.id !== 'pin' && d > Math.max(CLOSE, w.r) /* only which way */; if (off) { a *= R / l; b *= R / l }
  goal.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`; arrow.style.display = off ? '' : 'none'; if (off) arrow.style.transform = `rotate(${Math.atan2(a, -b).toFixed(3)}rad)`
  const pic = now!.id === 'pin' ? 'pin' : now!.state === 'new' ? 'letter' : 'lead', s = goal.lastElementChild as HTMLElement; if (s.dataset.k !== pic) { s.dataset.k = pic; s.innerHTML = uiIcon(pic) }
  const inside = w.r > 8 && d < w.r; goal.classList.toggle('ring', w.r > 8 && !off); if (w.r > 8 && !off) goal.style.setProperty('--ring', `${(w.r * R / 41).toFixed(0)}px`)
  const t = inside ? 'Somewhere here' : metres(d); if (dist.textContent !== t) dist.textContent = t
}

export function setupMarks(c: Ctx) {
  ctx = c
  leads.add({ id: 'pin', title: 'Your pin', status: () => state.way ? 'open' : 'hidden', at: () => state.way && { x: state.way[0], z: state.way[1] }, steps: () => [{ text: 'Go and see', done: false }] })
  addEventListener('keydown', e => { if (e.code !== 'KeyK' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element)?.matches?.('input,textarea')) return; if (c.space.id === 'world' && !c.input.locked && !c.ui.openPanel) pinHere() })
}
/** A game was loaded: the pin being followed gets its name back. */
export const marksLoaded = () => { const l = leads.get('pin'); if (l) l.title = state.wayName || 'Your pin' }
