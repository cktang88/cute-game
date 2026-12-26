/** Your homes: the four houses, each as you left it, and moving between them whenever you like. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { uiIcon } from '../ui/icons.ts'
import { type Kept, type Placed, STYLES, byU, furn, home, kids, restyle, style, type StyleId } from './home.ts'
import { ROOMS, away, inRoom, owned, planChanged, room, roomAt, type RoomId } from './plan.ts'
import { giftFor, startFor } from './starts.ts'
import { makeWay, why } from './place.ts'
import { zoneNow } from './light.ts'
import { taken } from './mirror.ts'
import { did } from '../shop/state.ts'
import { Build, S, WOODS, type Surf } from './geo.ts'

const PICS = import.meta.glob('./pics/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>, stock = (id: StyleId) => PICS[`./pics/${id}.jpg`] ?? ''
export type How = 'bring' | 'house'
/** Filled in by the house itself: take the old one down, light it for a picture. */
export const hooks = { /** out of any work in progress */ still: () => {}, change: async (_id: StyleId, _how: How) => {}, lit: (_hour: number) => {} }
export const doorOf = (id: StyleId) => ({ bramble: '#b8433f', fernery: '#4f7a4c', stillwater: '#a35a34', hollow: '#5f7a34' })[id]
const name = (id: StyleId) => STYLES.find(s => s.id === id)!.name, copy = <T,>(o: T): T => JSON.parse(JSON.stringify(o)), shared = (p: Placed) => away(p.room)
/** Been lived in, or lived in now. */
export const known = (id: StyleId) => id === style.id || !!home.sets[id]
/** Into the bag, with its colours remembered and whatever was in it. */
export function bag(p: Placed) { const inv = home.ctx.inventory; inv.add(p.id, 1); if (p.cloth || p.cloth2 || p.wood) home.dye[p.id] = { cloth: p.cloth, cloth2: p.cloth2, wood: p.wood }; for (const [f] of p.fill ?? []) if (home.ctx.items.has(f)) inv.add(f, 1) }
const plan = (l: Iterable<RoomId>) => { owned.clear(); for (const r of l) owned.add(r); planChanged() }
const wrong = () => new Set(home.items.filter(p => why(p)).map(p => p.u))
/** The wall has a new opening: clear it, and say what was moved. */
export function clearWay(tell = true) {
  const { moved, out } = makeWay(); out.forEach(bag); for (const p of [...moved, ...out]) { home.dirty.add(p.room) } if (!moved.length && !out.length) return; home.relight = true; if (!tell) return
  const the = (l: Placed[]) => { const n = l.filter(p => !p.p).map(p => `the ${furn(p).name.toLowerCase()}`); return n.length > 2 ? `${n.length} things` : n.join(' and ') }
  home.ctx.ui.toast([moved.length ? `The builders moved ${the(moved)} out of the new doorway.` : '', out.length ? `${moved.length ? 'They' : 'The builders'} found no room for ${the(out)}: see Put away.` : ''].filter(Boolean).join(' '), { icon: 'home' })
}
/** Take out what cannot stay, and whatever stands on it. */
function out(bad: (p: Placed) => boolean): Placed[] { const o = new Set<Placed>(); for (const p of home.items) if (bad(p)) { o.add(p); for (const k of kids(p.u)) o.add(k) } home.items = home.items.filter(p => !o.has(p)); return [...o] }
const orphans = () => { const l: Placed[] = []; for (;;) { const o = out(p => !!p.p && !byU(p.p)); if (!o.length) return l; l.push(...o) } }
const paid = () => ROOMS.filter(r => r.cost && !away(r.id) && owned.has(r.id))
/**
 * Swap one house for another. Every house keeps its furniture where it stood. Things brought along are remembered by both:
 * whichever of the two you live in has them, each time as you left them there. Returns what had to go in the bag, and what stayed behind.
 */
export function swap(id: StyleId, how: How): { bagged: number; stayed: number } {
  const from = style.id, cafe = home.items.filter(shared), mine = home.items.filter(p => !shared(p)), Y = home.sets[id]; let bagged = 0, stayed = 0; if (id === from) return { bagged, stayed }
  const X: Kept = { items: mine, went: [], looks: copy(home.looks), rooms: [...owned] }, bad = wrong(); home.sets[from] = X; delete home.sets[id]; home.lifted.clear(); let here: Placed[] = []
  if (Y) { here = Y.items
    for (const w of Y.went) for (const K of Object.values(home.sets)) { const i = K.items.findIndex(q => q.u === w.u); if (i < 0) continue; const q = K.items.splice(i, 1)[0]; K.went.push(copy(q)); here.push({ ...w, fill: q.fill, off: q.off, snap: q.snap }); break }
  } else if (how === 'bring') { here = mine.map(copy); X.went = copy(mine); X.items = [] }
  const look = home.looks.cafe; restyle(id); if (Y) home.looks = { ...home.looks, ...Y.looks }; home.looks.cafe = look
  if (Y) { // it all stood here before, so only a room built since then can be in the way
    const now = [...owned]; home.items = here; plan(Y.rooms); const was = wrong(); plan(now); const way = makeWay(); for (const p of way.out) { bag(p); bagged++ } for (const p of orphans().concat(out(p => !was.has(p.u) && !!why(p)))) { bag(p); bagged++ }
    for (const r of paid()) if (!Y.rooms.includes(r.id) && !home.items.some(p => p.room === r.id)) giftFor(r.id)
  } else if (how === 'bring') {
    home.items = here; const left = out(p => !owned.has(p.room) || !bad.has(p.u) && !!why(p)); left.push(...orphans()); const u = new Set(left.map(p => p.u)); X.items = X.went.filter(p => u.has(p.u)); X.went = X.went.filter(p => !u.has(p.u)); stayed = left.length
    if (owned.has('terrace') && !home.items.some(p => p.room === 'terrace')) { const all = home.items; home.items = []; startFor(id); home.items = all.concat(home.items.filter(p => p.room === 'terrace')) }
  } else { home.items = []; startFor(id); makeWay().out.forEach(p => { bag(p); bagged++ }); for (const r of paid()) giftFor(r.id) }
  home.items = cafe.concat(home.items); home.setsRev++; home.chosen = true; return { bagged, stayed }
}
/** Furniture standing in the other houses. */
export function elsewhere() { const l: { id: string; at: StyleId; n: number }[] = []; for (const s of STYLES) for (const p of home.sets[s.id]?.items ?? []) { const e = l.find(q => q.id === p.id && q.at === s.id); if (e) e.n++; else l.push({ id: p.id, at: s.id, n: 1 }) } return l }
/** Send for one of them: it comes to the bag. */
export function fetchFrom(id: string, at: StyleId) { const K = home.sets[at], i = K?.items.findIndex(p => p.id === id) ?? -1; if (i < 0) return false; const p = K!.items.splice(i, 1)[0]; bag(p); home.setsRev++; return true }
export const homeName = name

// ---------------------------------------------------------------- pictures of the rooms as they are
const LENS: Record<StyleId, [number, number, number, number, number, number, number]> = { bramble: [-4.05, 1.8, 5.45, -7.7, 1.2, 1.0, 64], fernery: [-9.2, 1.75, 1.0, -4.6, 1.75, 6.2, 66], stillwater: [-9.2, 1.75, 1.0, -4.6, 1.75, 6.2, 66], hollow: [-9.2, 1.75, 1.0, -4.6, 1.75, 6.2, 66] }
/** what the last picture was of */ let shot = ''
const lens = new THREE.PerspectiveCamera(60, 1, 0.06, 420)
/** The living room by afternoon light, whatever the hour. Only from indoors, where the house is standing. */
export function picture(ctx: Ctx) {
  if (ctx.space.id !== 'house' || !home.ready || zoneNow() !== 'main') return; const now = style.id + '|' + home.items.map(p => `${p.u},${p.x.toFixed(2)},${p.z.toFixed(2)},${p.r.toFixed(2)},${p.off ? 1 : ''}${p.cloth ?? ''}${p.wood ?? ''}`).join(';') + JSON.stringify(home.looks.living); if (now === shot && home.pics[style.id]) return; shot = now
  const L = LENS[style.id], cv = ctx.renderer.domElement, W = 512, H = 288, s = document.createElement('canvas'); lens.position.set(L[0], L[1], L[2]); lens.fov = L[6]; lens.aspect = cv.width / cv.height; if (lens.aspect < W / H) lens.fov = 2 * Math.atan(Math.tan(L[6] * Math.PI / 360) * (W / H) / lens.aspect) * 180 / Math.PI; lens.lookAt(L[3], L[4], L[5]); lens.updateProjectionMatrix(); lens.updateMatrixWorld()
  try { hooks.lit(14.6); taken(ctx, () => { ctx.renderer.shadowMap.needsUpdate = true; ctx.pipeline.render(ctx.space.scene, lens, 0.016) }); s.width = W; s.height = H; const h = Math.min(cv.height, cv.width * H / W), w = h * W / H; s.getContext('2d')!.drawImage(cv, (cv.width - w) / 2, (cv.height - h) / 2, w, h, 0, 0, W, H); home.pics[style.id] = s.toDataURL('image/jpeg', 0.8) } catch (e) { console.error('[homes] picture', e) } finally { hooks.lit(-1) }
}
const pic = (id: StyleId) => home.pics[id] ?? stock(id)

// ---------------------------------------------------------------- the page
const E = (t: string, c = '', h = '') => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e }
let busy = false
/** True while one house is being swapped for another. */
export const moving = () => busy
/** The four houses, side by side. Works anywhere, at any time. */
export function openHomes(ctx: Ctx) {
  const cl = document.documentElement.classList; if (busy || cl.contains('at-title') || cl.contains('talking') || document.getElementById('fade')?.classList.contains('on')) return
  if (ctx.ui.openPanel === 'homes') { ctx.ui.close('homes'); return }
  hooks.still(); picture(ctx); const el = E('div', 'col homes'), first = !home.chosen; let asked = false; if (!first || ctx.clock.day >= 3) did('homes-seen')
  const go = (id: StyleId, how: How) => { ctx.ui.close('homes'); void move(ctx, id, how) }
  const card = (cls: string, img: string, title: string, text: string, label: string, on: (() => void) | null, tag = '') => { const c = E('article', 'home-card ' + cls, `<div class="home-pic"><img alt="" src="${img}">${tag ? `<span class="home-here">${tag}</span>` : ''}</div><div class="home-text"><b>${title}</b><p>${text}</p></div>`), b = E('button', 'btn' + (on ? ' main' : ''), label) as HTMLButtonElement; b.type = 'button'; if (on) { const f = () => { ctx.audio.play('ui-click'); on() }; b.onclick = f; b.setAttribute('aria-label', `${label}: ${title}`); const p = c.querySelector<HTMLElement>('.home-pic')!; p.onclick = f; c.classList.add('can') } else b.disabled = true; c.querySelector('.home-text')!.append(b); return c }
  const all = () => { asked = false; const g = E('div', 'home-grid'); for (const s of STYLES) { const here = s.id === style.id, been = known(s.id); g.append(card(here ? 'here' : '', pic(s.id), s.name, s.blurb, here ? first ? 'Stay in this one' : 'You live here now' : 'Move in here', here ? first ? () => { home.chosen = true; ctx.ui.close('homes') } : null : () => { if (been) go(s.id, 'bring'); else if (first && asItCame()) go(s.id, 'house'); else ask(s.id) }, here ? 'You live here' : been ? 'As you left it' : '')) }
    el.replaceChildren(E('p', 'soft', first ? 'All four are yours, each with its own furniture. Moving is free, you can always go back, and nothing you own is lost.' : `You live in ${style.name}. All four houses are yours: pick one and it stands here instead. It is free, you can go back whenever you like, and nothing you own is lost.`), g) }
  const ask = (id: StyleId) => { asked = true; const g = E('div', 'home-grid two'); g.append(card('', pic(style.id), 'Bring my things', 'Everything comes along and stands where it stood. Go back, and it goes back with you.', 'Bring them', () => go(id, 'bring')), card('', stock(id), 'Furnished by the house', `${name(id)} has its own furniture. Yours stays in ${style.name}, just as it is.`, 'Leave them', () => go(id, 'house'))); const b = E('button', 'btn small', `${uiIcon('back')}All four houses`) as HTMLButtonElement; b.type = 'button'; b.onclick = () => { ctx.audio.play('ui-click'); all() }
    const r = E('div', 'row'); r.append(b); el.replaceChildren(E('p', 'soft', `Your first time in ${name(id)}. This is only asked once.`), g, r); el.closest('.panel')?.querySelector('.body, .scroll')?.scrollTo?.(0, 0); g.querySelector('button')?.focus({ preventScroll: true }) }
  all(); ctx.ui.open({ id: 'homes', title: first ? 'Pick your house' : 'Move house', element: el, width: 'wide', keys: e => { if (asked && e.code === 'Escape') { all(); return true } return false }, onClose: () => { home.chosen = true; if (first) { const say = () => { if (busy || ctx.input.locked || ctx.ui.openPanel) setTimeout(say, 800); else ctx.ui.toast('All four houses stay yours. Move whenever you like: press H when you are at home, or take a key from the board by the front door.', { icon: 'home' }) }; setTimeout(say, 900) } } })
}
/** Nothing has been touched since the day you got the key. */
function asItCame() { const have = home.items.map(p => p.id).sort().join(), keep = home.items, n = home.next; home.items = []; startFor(style.id); const was = home.items.map(p => p.id).sort().join(); home.items = keep; home.next = n; return have === was }

// ---------------------------------------------------------------- one door shuts, another opens
const door = (id: StyleId) => `<div class="hc-sign"><i></i><i></i><b>${name(id)}</b></div><div class="hc-arch"><div class="hc-light"></div><div class="hc-leaf" style="--door:${doorOf(id)}"><u></u></div></div>`
const rest = (ms: number) => new Promise(r => setTimeout(r, ms))
export async function move(ctx: Ctx, id: StyleId, how: How) {
  if (busy || id === style.id) return; busy = true; const un = ctx.input.lock('move-house'), c = E('div', 'house-change'), quick = settings.reducedMotion || new URLSearchParams(location.search).has('test'), T = quick ? 0 : 1
  c.innerHTML = `<div class="hc-door">${door(style.id)}</div>`; document.body.append(c); void c.offsetWidth; c.classList.add('shut'); ctx.audio.play('place', { pitch: 0.55 })
  try { await rest(360 * T); picture(ctx); await hooks.change(id, how); c.firstElementChild!.innerHTML = door(id); void c.offsetWidth; ctx.audio.play('ting'); await rest(120 * T); c.classList.add('open'); await rest(520 * T); c.classList.add('gone'); await rest(230 * T) } catch (e) { console.error('[homes] move', e) } finally { c.remove(); un(); busy = false }
}

// ---------------------------------------------------------------- four keys on a board
/** The one you live in is in your pocket, so its hook is bare. */
export function keyBoard(b: Build, wood: Surf = WOODS.oak) {
  const paint = (c: string): Surf => ({ c, c2: c, r: 0.5, l: 'paint' }), dark: Surf = { ...wood, c: wood.c2 ?? wood.c }
  b.mat(wood).box(0.4, 0.3, 0.022, 0, 0, 0.011, { b: 0.006 }).mat(dark); for (const s of [-1, 1]) { b.push(s * 0.115, 0.36, 0.028, { rz: s * -0.5 }); b.box(0.29, 0.022, 0.075, 0, -0.011, 0, { b: 0.005 }); b.pop() }
  STYLES.forEach((s, i) => { const x = (i - 1.5) * 0.094, y = 0.235, k = s.id === style.id
    b.mat(paint(doorOf(s.id))).box(0.066, 0.042, 0.008, x, y + 0.014, 0.026, { b: 0.003 }); b.mat(S.brass).tube([[x, y - 0.004, 0.02], [x, y - 0.012, 0.045], [x, y + 0.004, 0.052]], 0.0035, { seg: 8, rad: 6 }); if (k) return
    const ring: [number, number, number][] = []; for (let a = 0; a <= 16; a++) ring.push([x + Math.sin(a / 16 * 6.283) * 0.019, y - 0.028 + Math.cos(a / 16 * 6.283) * 0.019, 0.045]); b.mat(i % 2 ? S.brass : S.iron).tube(ring, 0.0042, { seg: 20, rad: 6 }).tube([[x, y - 0.046, 0.045], [x, y - 0.135, 0.045]], 0.0052, { seg: 2, rad: 6 }).box(0.022, 0.012, 0.005, x + 0.012, y - 0.13, 0.045, { b: 0.001 }).box(0.017, 0.01, 0.005, x + 0.01, y - 0.11, 0.045, { b: 0.001 })
    b.mat(paint(doorOf(s.id))).box(0.03, 0.045, 0.005, x - 0.012, y - 0.1, 0.053, { b: 0.002 }) })
}
/** The same board outside, on a post by the path. */
export function keyPost(): THREE.Group { const b = new Build(); b.mat(WOODS.oak).box(0.09, 1.36, 0.09, 0, -0.25, -0.05, { b: 0.012 }); b.push(0, 0.86, 0); b.push(0, 0, 0); keyBoard(b); b.pop(); b.pop(); const g = b.done(); g.name = 'house:keys'; g.traverse(o => { o.castShadow = o.receiveShadow = true }); return g }
void inRoom; void roomAt; void room; void furn
