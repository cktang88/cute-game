/** Hold B to go home: a ring fills round a little house, the umbrella goes up in a swirl of petals, and you are at your own door. Held again at home the same day, it takes you back to where you left off, once. A tap decorates at home, and explains itself outdoors. */
import type { Ctx } from '../core/types.ts'
import { decor, toggle as decorate } from '../house/decorate.ts'
import { zoneNow } from '../house/light.ts'
import { theirs } from '../house/plan.ts'
import { burst } from '../gather/fx.ts'
import { el, touch } from './dom.ts'
import { uiIcon } from './icons.ts'

/** On the path before the front door, looking at the house: home is what one sees first, and no porch is in the way. */
const DOOR = { x: -8, z: 69.5, yaw: Math.PI }, HOLD = 1.2, PINKS = ['#f6b4bf', '#fbe3e0', '#ffffff', '#f4b83a'], waits: [number, () => void][] = []
/** Counted in game time, so that the umbrella has opened even where frames are slow. */
const sleep = (s: number) => new Promise<void>(r => { waits.push([s, r]) })
let ctx: Ctx, ring: HTMLElement, arc: SVGCircleElement, say: HTMLElement, button: HTMLElement | null = null
/** seconds held, or -1 */ let held = -1, from = '', told = 0, away = false, shown = '', again = false
let back: { x: number; z: number; yaw: number; cam: number; day: number } | null = null
/** Set for good once the way home has been used: the hint then has nothing to say. */
export const homeward = { used: false, /** in the air on the way */ get away() { return away }, get back() { return trip() }, get far() { const p = ctx.player.position; return ctx.space.id === 'world' ? Math.hypot(p.x - DOOR.x, p.z - DOOR.z) : 0 } }

const trip = () => { if (back && back.day !== ctx.clock.day) back = null; return back }
/** The tearoom and the keeper's room are in the same space as the house, and are not home. */
export const indoors = (c: Ctx) => c.space.id === 'house' && zoneNow() !== 'cafe' && !theirs(zoneNow())
/** Where a tap decorates: at home, and in the tearoom once it is yours. */
/** Where one moves house: indoors in one's own house, or close to its front door. Nowhere else (the owner, 26 December). */
export const byHouse = (c: Ctx) => indoors(c) || c.space.id === 'world' && Math.hypot(DOOR.x - c.player.position.x, DOOR.z - c.player.position.z) < 22
export const decorates = (c: Ctx) => c.space.id === 'house' && !theirs(zoneNow())
const atHome = () => indoors(ctx) || ctx.space.id === 'world' && homeward.far < 24
/** Why not, in a line; '' when nothing is in the way; null when it is better to say nothing at all. */
function why(): string | null {
  if (ctx.ui.openPanel || document.documentElement.classList.contains('at-title') || document.documentElement.classList.contains('talking')) return null
  if (ctx.input.locked || ctx.player.state === 'action') return 'Not in the middle of this.'
  if (ctx.player.state === 'glide' || ctx.player.state === 'jump') return 'Not from up here. Feet on the ground first.'
  return atHome() && !trip() ? ctx.space.id === 'house' ? '' : 'This is home already. Go in, and B decorates.' : ''
}
const canHold = () => !atHome() || !!trip()

function draw() {
  const pad = from === 'pad', key = from === 'button' || touch ? 'Hold the house' : `Hold <kbd>${pad ? 'LB' : 'B'}</kbd>`, t = atHome() && trip() ? `${key} to go back to where you were` : `${key} to go home`
  if (t !== shown) { shown = t; say.innerHTML = t } ring.classList.toggle('on', held > 0.12 || told > 0); ring.classList.toggle('back', atHome()); arc.style.strokeDashoffset = String(1 - Math.min(1, Math.max(0, held) / HOLD))
}
/** A press begins, from the key, the button in the bar or the gamepad. */
export function press(by: string) { if (away || held >= 0 || decor.on) return; from = by; held = 0; again = false }
/** And ends. Short enough, it was a tap. */
export function release(by: string, tap = true) {
  if (held < 0 || from !== by) return; const short = held < 0.4 && !again; held = -1; if (!short || !tap) return
  if (decorates(ctx)) { if (!ctx.input.locked && !ctx.ui.openPanel) decorate(); return }
  const w = why(); if (w === null) return; if (w) ctx.ui.toast(w); else told = 2.6
}
async function go() {
  const p = ctx.player.position, there = atHome() ? trip() : null, inside = ctx.space.id === 'house', to = there ?? DOOR, d = Math.hypot(to.x - (inside ? DOOR.x : p.x), to.z - (inside ? DOOR.z : p.z)), left = { x: p.x, z: p.z, yaw: ctx.player.yaw, cam: ctx.cam.yaw, day: ctx.clock.day }
  away = true; homeward.used = true; told = 0
  const swirl = (n: number) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = ctx.player.position.clone(); q.x += Math.cos(a) * 0.8; q.z += Math.sin(a) * 0.8; q.y += 0.2 + i % 3 * 0.45; burst('petal', q, { n: 5, speed: 0.5, up: 1.7, vx: -Math.sin(a) * 1.7, vz: Math.cos(a) * 1.7, size: 0.13, life: 1.5, gravity: 0.5, spread: 0.3, colors: PINKS }) } }
  try {
    ctx.audio.play('gust'); if (!inside) { swirl(12); await ctx.player.act('lift'); swirl(8); await sleep(0.22) }
    await ctx.enter('world', to.x, to.z, to.yaw); const down = ctx.player.act('land') // the last metre and a half, as the picture opens
    ctx.clock.hour += d / 4.5 * 24 / ctx.clock.dayLength; ctx.cam.yaw = there ? there.cam : to.yaw + Math.PI; back = there || inside ? null : left; swirl(10); ctx.save.write(); await Promise.race([down, sleep(1.5)])
  } finally { away = false }
}

// Before anybody else's listener, so that a hold at home is not taken for a tap by the decorating mode.
addEventListener('keydown', e => {
  if (e.code !== 'KeyB' || !ctx || e.ctrlKey || e.metaKey || e.altKey || decor.on || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
  if (document.documentElement.classList.contains('house-raising')) return; e.stopImmediatePropagation(); if (!e.repeat) press('key')
}, true)
addEventListener('keyup', e => { if (e.code === 'KeyB') release('key') }, true)
addEventListener('blur', () => { held = -1 })

export function setupHomeward(c: Ctx, root: HTMLElement) {
  ctx = c; ring = el('div', 'homeward', `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bed" cx="50" cy="50" r="44"/><circle class="arc" cx="50" cy="50" r="44" pathLength="1"/></svg><i>${uiIcon('house')}</i><p></p>`); ring.setAttribute('role', 'status'); arc = ring.querySelector('.arc')!; say = ring.querySelector('p')!; root.append(ring)
}
export function updateHomeward(dt: number) {
  for (let i = waits.length; i--;) if ((waits[i][0] -= dt) <= 0) waits.splice(i, 1)[0][1]()
  const b = button ??= document.querySelector<HTMLElement>('.menu-b[data-id=decorate]')
  if (b && !b.dataset.home) { b.dataset.home = '1'; let mine = false
    b.addEventListener('pointerdown', () => { mine = true; press('button') }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, e => { if (mine) { mine = false; release('button', e.type === 'pointerup') } })
    b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', e => { e.stopImmediatePropagation(); if (!e.detail) { if (decor.on) decorate(false); else { press('button'); release('button') } } }, true) }
  if (b) { const out = !decorates(ctx) ? 'out' : 'in'; if (b.dataset.at !== out) { b.dataset.at = out; b.querySelector('svg')!.outerHTML = uiIcon(out === 'out' ? 'house' : 'furniture'); const t = out === 'out' ? 'Home' : 'Decorate'; b.querySelector('span')!.textContent = t; b.setAttribute('aria-label', out === 'out' ? 'Go home, hold' : 'Decorate') } }
  if (told > 0) { told -= dt; if (ctx.ui.openPanel || ctx.input.locked) told = 0 }
  if (held >= 0 && !away) {
    const was = held; held += dt; if (was < 0.4 && held >= 0.4 || !canHold()) { const w = why(); if (w !== '' || !canHold()) { if (held >= 0.4) { if (w) ctx.ui.toast(w); else if (w === '' && ctx.space.id === 'house') ctx.ui.toast('Home already. Go out, and this brings you back.'); again = true; held = -1 } } }
    if (held >= HOLD) { const w = why(); held = -1; again = true; if (w === '') void go() }
  }
  draw()
}
