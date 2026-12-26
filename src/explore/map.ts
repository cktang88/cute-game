/** The map: a painting that comes up out of the paper wherever you have walked. Panel, corner map, discovery, waypoint, walking back. */
import { devMove } from '../core/dev.ts'
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import type { GameEvents } from '../core/events.ts'
import { clamp, fbm, HALF, heightAt, inBounds, noise, PATHS, pathCurves, POIS, poi, smooth, waterAt, type Poi } from '../world/layout.ts'
import { labelArt } from '../ui/labels.ts'
import { btn, el, esc, touch } from '../ui/dom.ts'
import { padActive } from '../ui/hud.ts'
import { uiIcon } from '../ui/icons.ts'
import { FogChanges, type Patch } from './fog.ts'
import { ART, INK, paint } from './mapart.ts'
import { paintWide, valleySheet } from './mapwide.ts'
import { arrive, MAP_HALF, spot, spotIcon, spots, wideSheet, type Spot } from '../ui/widemap.ts'
import { LANDS, WIDE, WIDE_HALF } from '../world/lands.ts'
import { journal } from '../ui/journal.ts'
import { doings } from '../core/doings.ts'
import { kiteIcon, PAW, placeIcon, youIcon } from './mapicons.ts'
import { reveal } from './places/farm.ts'
import { stops } from '../travel/road.ts'
import { open as rolling, w as wagon } from '../travel/wagon.ts'
import { balloonTest } from '../play/balloon.ts'
import { FOG, FOG_HALF, fogCell, PINS, state } from './state.ts'
import { addPin, around, been, bigMarks, CLOSE, stoodAt, goTo, letGo, marksLoaded, metres, miniMarks, miniSetup, movePin, type Sel, setupMarks, sidePage, where } from './marks.ts'
import { leads } from '../core/leads.ts'
import { settings } from '../core/settings.ts'
import { Place, places } from './kit.ts'
import * as A from './arch.ts'
import { lookForWays, pencil, waysOut } from './waysout.ts'
import './map.css'

let ctx: Ctx, art: HTMLCanvasElement | null = null, painter: Generator<void, HTMLCanvasElement> | null = null
const M = 384 // side of the wetness mask
const N0 = new Float32Array(M * M), F0 = new Float32Array(M * M), F1 = new Float32Array(M * M)
const mask = el('canvas'), rim = el('canvas'), shown = el('canvas'); mask.width = mask.height = rim.width = rim.height = M; shown.width = shown.height = ART
let wet = 1, fogRev = -1, shownWet = -1
const mg = mask.getContext('2d')!, rg = rim.getContext('2d')!, sg = shown.getContext('2d')!, mi = mg.createImageData(M, M), ri = rg.createImageData(M, M)

/** The valley's part of the fog: so many cells across, and how far in it begins. */
const V = HALF / 2, V0 = (FOG - V) / 2
export function uncover(x: number, z: number, r: number) {
  let hit = false; const n = Math.ceil(r / 4), ci = fogCell(x), cj = fogCell(z)
  for (let j = Math.max(0, cj - n); j <= Math.min(FOG - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(FOG - 1, ci + n); i++) if ((i * 4 + 2 - FOG_HALF - x) ** 2 + (j * 4 + 2 - FOG_HALF - z) ** 2 < r * r && !state.fog[j * FOG + i]) { state.fog[j * FOG + i] = 1; hit = true }
  if (hit) state.rev++
}
/** Everybody who lives here knows their own house, the village and the road between: on the map from the first day. */
const homeGround = () => { const h = poi('home'), v = poi('village'); uncover(h.x, h.z, 44); uncover(v.x, v.z, 48); for (const [a, b] of PATHS[0].slice(1).map((q, i) => [PATHS[0][i], q])) for (let k = 0; k <= 4; k++) uncover(a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4, 17) }
/** Whoever has seen one bell post knows what to look for: from then on the map has them all. */
const bellsKnown = () => !!state.tally.bells || (stops.some(s => shownAt(s.px, s.pz)) && !!(state.tally.bells = 1))
const nearestBell = () => { const P = ctx.player.position; return [...stops].sort((a, b) => Math.hypot(a.px - P.x, a.pz - P.z) - Math.hypot(b.px - P.x, b.pz - P.z))[0] }
const shownAt = (x: number, z: number) => !!state.fog[fogCell(z) * FOG + fogCell(x)]
/** The wagon's bell posts, once you have been there, and the wagon while it is on its way to you or under you. */
const BELL = '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="11" fill="#f7f3e2" stroke="#1d2f52" stroke-width="1.6"/><path d="M12 5c-3 0-4 2.200-4 5 0 2.600-.8 3.700-1.800 4.800h11.600C16.800 13.700 16 12.600 16 10c0-2.800-1-5-4-5z" fill="#e0a63a" stroke="#1d2f52" stroke-width="1.4" stroke-linejoin="round"/><circle cx="12" cy="17" r="1.700" fill="#1d2f52"/></svg>'
const GONDOLA = '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="11" fill="#f7f3e2" stroke="#1d2f52" stroke-width="1.6"/><path d="M12 4.200c-3.300 0-5.200 2.200-5.200 4.800 0 2.500 2.200 4.200 3.700 6h3c1.500-1.800 3.700-3.500 3.700-6 0-2.600-1.900-4.800-5.200-4.800z" fill="#c0265a" stroke="#1d2f52" stroke-width="1.300"/><path d="M10.300 16.500h3.400V19h-3.400z" fill="#e0a63a" stroke="#1d2f52" stroke-width="1.200"/></svg>'
const CART = '<svg viewBox="0 0 32 32" width="34" height="34"><circle cx="16" cy="16" r="15" fill="#f4b83a" stroke="#1d2f52" stroke-width="2"/><path d="M7 12h18l-2 8H9z" fill="#b8563c" stroke="#1d2f52" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="22" r="3" fill="#f7f3e2" stroke="#1d2f52" stroke-width="1.8"/><circle cx="21" cy="22" r="3" fill="#f7f3e2" stroke="#1d2f52" stroke-width="1.8"/></svg>'
const pic = (svg: string) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); return i }, bellPic = pic(BELL), cartPic = pic(CART), rolls = () => wagon.mode === 'come' || wagon.mode === 'ride'
/** Smooth the fog grid into the target mask. */
const changes = new FogChanges(V), full = { x: 0, y: 0, w: V, h: V }
let patch: Patch | null = null, repaint = true
const tmp = new Float32Array(V * V), tm2 = new Float32Array(V * V)
function soak() {
  F0.set(F1); const f = state.fog
  // Two smoothing passes, interpolation and the final canvas filter.
  patch = changes.read(f, FOG, 4)
  if (shownWet !== 1) repaint = true // finish an interrupted transition as well
  fogRev = state.rev
  if (!patch) return
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const k = (j + V0) * FOG + i + V0; tmp[j * V + i] = (f[k] * 2 + (i ? f[k - 1] : 0) + (i < V - 1 ? f[k + 1] : 0)) / 4 }
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const k = j * V + i; tm2[k] = (tmp[k] * 2 + (j ? tmp[k - V] : 0) + (j < V - 1 ? tmp[k + V] : 0)) / 4 }
  const { x, y, w, h } = patch
  for (let j = y * 3; j < (y + h) * 3; j++) for (let i = x * 3; i < (x + w) * 3; i++) { const u = clamp((i + .5) / 3 - .5, 0, V - 1.001), v = clamp((j + .5) / 3 - .5, 0, V - 1.001), a = u | 0, b = v | 0, s = u - a, t = v - b, k = b * V + a; F1[j * M + i] = (tm2[k] * (1 - s) + tm2[k + 1] * s) * (1 - t) + (tm2[k + V] * (1 - s) + tm2[k + V + 1] * s) * t }
}
/** Paint the mask for a moment t of the bleed, then the visible sheet. */
function develop(t: number) {
  if (!art) return
  const part = repaint ? full : patch
  repaint = false; shownWet = t
  if (!part) return
  const x = part.x * 3, y = part.y * 3, w = part.w * 3, h = part.h * 3
  const a = mi.data, b = ri.data
  for (let j = y; j < y + h; j++) for (let k = j * M + x, end = k + w; k < end; k++) {
    const q = k * 4
    const v = F0[k] + (F1[k] - F0[k]) * t + (N0[k] - .5) * .62 * Math.min(1, F1[k] * 6), al = v < .3 ? 0 : v > .56 ? 1 : (v - .3) / .26, e = 1 - Math.abs(v - .36) / .1
    a[q + 3] = al * al * (3 - 2 * al) * 255; b[q] = 92; b[q + 1] = 150; b[q + 2] = 160; b[q + 3] = e > 0 ? e * 92 : 0
  }
  mg.putImageData(mi, 0, 0, x, y, w, h); rg.putImageData(ri, 0, 0, x, y, w, h)
  const scale = ART / M
  sg.save(); sg.beginPath(); sg.rect(x * scale, y * scale, w * scale, h * scale); sg.clip()
  sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, ART, ART); sg.imageSmoothingQuality = 'high'; sg.drawImage(mask, 0, 0, ART, ART)
  sg.globalCompositeOperation = 'source-in'; sg.drawImage(art, 0, 0, ART, ART); sg.globalCompositeOperation = 'source-over'; sg.drawImage(rim, 0, 0, ART, ART); sg.restore()
}
/** Blank sheet: cold-pressed paper with the surveyor's pencil still on it. */
function sheet() {
  const c = el('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!; g.fillStyle = '#e9efe0'; g.fillRect(0, 0, 1024, 1024)
  const im = g.getImageData(0, 0, 1024, 1024), d = im.data; for (let j = 0; j < 1024; j++) for (let i = 0; i < 1024; i++) { const v = (noise(i * .33, j * .33) - .5) * 7 + (noise(i * .02, j * .02 + 9) - .5) * 9, q = (j * 1024 + i) * 4; d[q] += v; d[q + 1] += v; d[q + 2] += v } g.putImageData(im, 0, 0)
  g.strokeStyle = '#3b6a68'; g.fillStyle = '#3b6a68'; g.lineWidth = 1; g.globalAlpha = .2; for (let i = 64; i < 1024; i += 64) { g.setLineDash([2, 7]); g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.moveTo(0, i); g.lineTo(1024, i); g.stroke() } g.setLineDash([])
  return c
}
/** Compass rose and scale, printed over the corners. */
const ROSE = `<svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="${INK}"><circle cx="60" cy="62" r="33" stroke-width="1.500"/><circle cx="60" cy="62" r="29" stroke-width="3.500" stroke-dasharray="1.200 4.500"/></g>${[45, 135, 225, 315].map(a => `<path d="M60 62l5-5L60 34l-5 23z" fill="${INK}" opacity=".55" transform="rotate(${a} 60 62)"/>`).join('')}${[90, 180, 270].map(a => `<path d="M60 62 53 55 60 22z" fill="#f3f0df" stroke="${INK}" stroke-width="1.500" transform="rotate(${a} 60 62)"/><path d="M60 62 67 55 60 22z" fill="${INK}" stroke="${INK}" stroke-width="1.500" transform="rotate(${a} 60 62)"/>`).join('')}<path d="M60 62 52 54 60 18z" fill="#f6b4bf" stroke="${INK}" stroke-width="1.500"/><path d="M60 62 68 54 60 18z" fill="#c0265a" stroke="${INK}" stroke-width="1.500"/><text x="60" y="13" text-anchor="middle" font-family="Dela Gothic One" font-size="13" fill="${INK}">N</text></svg>`

// ------------------------------------------------------------------ arrivals
/** Where walking to a landmark puts you down: beside its signpost, on the path. */
const posts = new Map<string, { x: number; z: number; yaw: number }>()
function signposts() {
  const p = new Place(ctx, 'signs', 0, 0, 4401, 1e9, 1e9), b = p.b
  for (const q of POIS) {
    let bd = 1e9, bx = q.x, bz = q.z, dx = 1, dz = 0; const want = q.flatR ? q.flatR * .72 : q.r * .4
    for (const c of pathCurves) for (let i = 1; i < c.length - 1; i++) { const d = Math.abs(Math.hypot(c[i][0] - q.x, c[i][1] - q.z) - want); if (d < bd && waterAt(...c[i]) === -Infinity) { bd = d; [bx, bz] = c[i]; const l = Math.hypot(c[i + 1][0] - c[i - 1][0], c[i + 1][1] - c[i - 1][1]); dx = (c[i + 1][0] - c[i - 1][0]) / l; dz = (c[i + 1][1] - c[i - 1][1]) / l } }
    posts.set(q.id, { x: bx, z: bz, yaw: Math.atan2(q.x - bx, q.z - bz) })
    let sx = 0, sz = 0, ok = false; for (const o of [2.9, -2.9, 3.4, -3.4]) { sx = bx - dz * o; sz = bz + dx * o; if (heightAt(sx, sz) > .7 && Math.abs(heightAt(sx, sz) - heightAt(bx, bz)) < 1.4 && ![...ctx.spaces.world.colliders].some(k => k.kind === 'circle' ? Math.hypot(k.x - sx, k.z - sz) < k.r + .5 : Math.hypot(k.x - sx, k.z - sz) < Math.max(k.hx, k.hz) + .5)) { ok = true; break } } if (!ok) continue
    const y = heightAt(sx, sz), face = Math.atan2(bx - sx, bz - sz); b.push(sx, y, sz, face)
    b.use('wood', '#8a7258', { moss: .3 }); b.push(0, 0, 0, .4, .03, .04); b.box(.14, 2.1, .14, 0, .95, 0, 0, 0, 0, .03, .008); b.lathe([[.13, 1.98], [.11, 2.04], [0, 2.14]], 0, 0, 0, 4); b.pop()
    // two arms, pointing along the path, and a painted lozenge in the place's colour
    for (const [k, s] of [[0, 1], [1, -1]] as const) { b.push(s * .07, 1.72 - k * .33, .09, s * .13 * (k ? 1 : -1)); b.use('wood', k ? '#a58a68' : '#b59a74', { moss: .1, v: .06 }); b.prism(s > 0 ? [[-.16, -.115], [.72, -.115], [.9, 0], [.72, .115], [-.16, .115]] : [[.16, .115], [-.72, .115], [-.9, 0], [-.72, -.115], [.16, -.115]], .05); b.use('plain', '#2c4a48'); for (let i = 0; i < 3; i++) b.box(.1 + (i * 7 + k * 3) % 5 * .02, .028, .012, s * (.12 + i * .19), .02 - i % 2 * .035, .004); b.pop() }
    b.use('plain', '#c0265a', { rough: .5 }); b.push(0, 1.18, .1, 0, 0, Math.PI / 4); b.box(.16, .16, .03, 0, 0, 0, 0, 0, 0, .01); b.pop(); b.pop()
    A.rock(p, sx + .25, sz + .1, .24, { solid: false }); p.add({ kind: 'circle', x: sx, z: sz, r: .2 })
    p.use(sx, y + 1.3, sz, 1.8, 'Look at the map', () => openMap(q.id), -1)
  }
  p.finish()
}
const moored = () => balloonTest.D as { x: number; z: number } | undefined
let busy = false
const postOf = (q: Poi | Spot) => posts.get(q.id) ?? arrive(q as Spot), known = (id: string): Poi | Spot => spot(id) ?? poi(id)
const minutes = (q: Poi | Spot) => { const to = postOf(q), p = ctx.player.position, d = ctx.space.id === 'world' ? Math.hypot(to.x - p.x, to.z - p.z) : 60, m = Math.max(5, Math.round(d / 4.5 * 24 * 60 / ctx.clock.dayLength / 5) * 5); return m < 60 ? `${m} minutes` : m < 90 ? 'an hour' : `${Math.round(m / 60)} hours` }
const hereIn = (q: Poi | Spot) => ctx.space.id === 'world' && Math.hypot(q.x - ctx.player.position.x, q.z - ctx.player.position.z) < q.r
async function walkTo(q: Poi | Spot) {
  if (busy || ctx.player.state === 'action') return; busy = true; const to = postOf(q), p = ctx.player.position, d = ctx.space.id === 'world' ? Math.hypot(to.x - p.x, to.z - p.z) : 60
  ctx.ui.close('map'); try { await ctx.enter('world', to.x, to.z, to.yaw); ctx.clock.hour += d / 4.5 * 24 / ctx.clock.dayLength; ctx.cam.yaw = to.yaw + Math.PI } finally { busy = false }
}

// ------------------------------------------------------------------ the panel
let view = { k: 1, x: 0, z: 0 }, pick: string | null = null, open: { cart: HTMLElement; root: HTMLElement; side: HTMLElement; inner: HTMLElement; sheet: HTMLElement; you: HTMLElement; way: HTMLElement; marks: Map<string, HTMLElement>; fresh: Set<string>; look?: { x: number; z: number; name?: string } } | null = null, sel: Sel = {}, laid: HTMLElement[] = []
const seenOnMap = new Set<string>(), SIZE = MAP_HALF * 2, /** closer than this and names are in the way less than they help */ ZMAX = 5 * MAP_HALF / 256, pct = (v: number) => `${((v + MAP_HALF) / SIZE * 100).toFixed(3)}%`
function finishArt() { if (art) return; painter ??= paint(); let r = painter.next(); while (!r.done) r = painter.next(); art = r.value; valleySheet(art) }
let sheetC: HTMLCanvasElement | null = null
export function openMap(at?: string, look?: GameEvents['map:show']) {
  if (open && !look) { ctx.ui.close('map'); return }
  if (open) ctx.ui.close('map'); finishArt(); if (fogRev !== state.rev) soak(); wet = 0; develop(0)
  const p = ctx.player.position, root = el('div', 'map'), sh = el('div', 'map-sheet'), inner = el('div', 'map-in'), side = el('aside', 'map-side'); root.append(sh, side); sh.append(inner); inner.append(sheetC ??= sheet()); if (WIDE) inner.insertAdjacentHTML('beforeend', pencil(MAP_HALF)); if (WIDE) { inner.classList.add('wide'); inner.append(wideSheet()) } inner.append(shown); shown.classList.add('map-valley'); shown.style.setProperty('--v', `${HALF * 2 / SIZE * 100}%`)
  const rose = el('i', '', ROSE); rose.style.cssText = 'position:absolute;left:2%;bottom:3%;width:11%;opacity:.85'; inner.append(rose)
  const mark = (x: number, z: number, cls: string, html = '') => { const m = el('div', 'mk ' + cls, html); m.style.left = pct(x); m.style.top = pct(z); inner.append(m); return m }
  const marks = new Map<string, HTMLElement>(), fresh = new Set<string>()
  for (const q of POIS) if (state.places.has(q.id) && placeShown(q.id) || q.id === 'village' && !state.places.has(q.id)) { const m = mark(q.x, q.z, 'mk-p'); m.append(btn(`${placeIcon(q.id)}<span>${esc(q.name)}</span>`, () => { ctx.audio.play('ui-click'); pick = pick === q.id ? null : q.id; sel = {}; draw() }, '')); if (!seenOnMap.has(q.id)) { m.classList.add('pop'); seenOnMap.add(q.id) } marks.set(q.id, m) }
  if (settings.help !== 'none') for (const q of spots()) { const m = mark(q.x, q.z, 'mk-p mk-far'); m.append(btn(`${spotIcon(q)}<span>${esc(q.name)}</span>`, () => { ctx.audio.play('ui-click'); pick = pick === q.id ? null : q.id; sel = {}; draw() }, '')); marks.set(q.id, m) }
  if (WIDE) for (const q of waysOut()) mark(q.tx, q.tz, 'mk-out', `<b>${esc(q.say)}</b>`)
  if (WIDE) { const met = journal.metLands(); for (const l of LANDS) if (l.id !== 'valley' && met[l.id]) mark(l.x, l.z, 'mk-land', `<b>${esc(l.name)}</b>`).dataset.x = String(l.x) }
  if (bellsKnown()) for (const s of stops) if (iconAt(s.px, s.pz)) mark(s.px, s.pz, 'mk-stop', `<i>${BELL}</i>`); const D = moored(); if (D && shownAt(D.x, D.z) && iconAt(D.x, D.z)) mark(D.x, D.z, 'mk-stop', `<i>${GONDOLA}</i>`); const cart = mark(0, 0, 'mk-cart', `<i>${CART}</i>`); cart.style.display = 'none'
  const you = mark(p.x, p.z, 'mk-you', `<i>${youIcon}</i>`), way = mark(0, 0, 'mk-way', `<i>${kiteIcon}</i>`)
  const tools = el('div', 'map-tools'); const z = (f: number) => () => { zoom(f); ctx.audio.play('ui-click') }; for (const [t, l, f] of [['+', 'Closer', z(1.45)], ['−', 'Further', z(1 / 1.45)]] as const) { const b = btn(t, f, ''); b.setAttribute('aria-label', l); tools.append(b) } const own = btn(youIcon, () => { const q = ctx.player.position, w = ctx.space.id === 'world'; view.x = w ? q.x : poi('home').x; view.z = w ? q.z : poi('home').z; view.k = Math.max(view.k, MAP_HALF / 256 * 1.6); place(); ctx.audio.play('ui-click') }, 'own'); own.setAttribute('aria-label', 'Where I am'); tools.append(own); sh.append(tools)
  open = { cart, root, side, inner, sheet: sh, you, way, marks, fresh }; pick = at && (state.places.has(at) || spot(at)) ? at : null; listing = false; sel = {}; laid = []
  const inWorld = ctx.space.id === 'world', h = poi('home'); view = { k: MAP_HALF / 256, x: inWorld ? p.x : h.x, z: inWorld ? p.z : h.z }; const me = open; if (look) { /* the place and oneself on one sheet, unless that is half the country away */ const you = inWorld ? p : h, far = Math.max(Math.abs(look.x - you.x), Math.abs(look.z - you.z)) + 40, both = far < 420; view = { k: Math.min(2.4 * MAP_HALF / 256, both ? SIZE / far * .8 : 9), x: both ? (look.x + you.x) / 2 : look.x, z: both ? (look.z + you.z) / 2 : look.z }; const l = look.name ? null : leads.forMap(look); if (l) sel = { lead: l.id }; else { mark(look.x, look.z, 'mk-here', `<i></i>${look.name ? `<b>${esc(look.name)}</b>` : ''}`); open.look = look } }
  // opened in the valley, it shows the whole ring: every way out is in sight
  if (!look && Math.hypot(view.x, view.z) < 236) view = { k: MAP_HALF / 256 * .84, x: 0, z: 0 }
  if (!inWorld) { you.style.left = pct(h.x); you.style.top = pct(h.z) }
  // drag, wheel, click
  const pts = new Map<number, [number, number]>(); let moved = 0, gap = 0; const px = () => inner.getBoundingClientRect().width / SIZE
  sh.addEventListener('pointerdown', e => { if ((e.target as Element).closest('button')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; gap = 0; try { sh.setPointerCapture(e.pointerId) } catch { /* synthetic */ } })
  sh.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (moved > 5) sh.classList.add('drag'); if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(g / gap); gap = g } else { view.x -= dx / px(); view.z -= dy / px(); place() } })
  const up = (e: PointerEvent) => { if (!pts.delete(e.pointerId)) return; sh.classList.remove('drag'); if (moved > 5 || e.type !== 'pointerup') return; const r = inner.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * SIZE - MAP_HALF, mz = (e.clientY - r.top) / r.height * SIZE - MAP_HALF; if (devMove.map) devMove.map(mx, mz); else click(mx, mz) }
  sh.addEventListener('pointerup', up); sh.addEventListener('pointercancel', up)
  sh.addEventListener('wheel', e => { e.preventDefault(); const r = inner.getBoundingClientRect(), wx = (e.clientX - r.left) / r.width * SIZE - MAP_HALF, wz = (e.clientY - r.top) / r.height * SIZE - MAP_HALF, k0 = view.k; view.k = clamp(k0 * Math.exp(-e.deltaY * .0016), 1, ZMAX); const f = 1 - k0 / view.k; view.x += (wx - view.x) * f; view.z += (wz - view.z) * f; place() }, { passive: false })
  const ro = new ResizeObserver(() => place()); ro.observe(sh)
  const off = leads.watch(() => { if (open === me && !root.contains(document.activeElement?.matches('input') ? document.activeElement : null)) draw() }); draw(); ctx.ui.open({ id: 'map', title: WIDE && Object.keys(journal.metLands()).length ? 'The country' : 'The valley', element: root, width: 'full', side: 'center', onClose: () => { off(); ro.disconnect(); if (open === me) open = null; F0.set(F1); wet = 1 } }); place()
}
function zoom(f: number) { view.k = clamp(view.k * f, 1, ZMAX); place() }
/** k = 1 fits the whole valley in the frame. */
function place() {
  if (!open) return; const w = open.sheet.clientWidth, h = open.sheet.clientHeight, S = Math.min(w, h) || 1, s = S / SIZE * view.k, hx = w / 2 / s, hz = h / 2 / s
  view.x = hx >= MAP_HALF ? 0 : clamp(view.x, -MAP_HALF + hx, MAP_HALF - hx); view.z = hz >= MAP_HALF ? 0 : clamp(view.z, -MAP_HALF + hz, MAP_HALF - hz)
  open.inner.style.transform = `translate(${(-(view.x + MAP_HALF) * s).toFixed(1)}px,${(-(view.z + MAP_HALF) * s).toFixed(1)}px) scale(${view.k.toFixed(4)})`; const near = view.k * 256 / MAP_HALF /* 1: the valley fills the frame */; open.inner.style.setProperty('--k', String(1 / view.k * (near < 1 ? .55 + near * .45 : 1 + (near - 1) * .16))); open.inner.style.setProperty('--size', String(SIZE)); open.sheet.classList.toggle('far', near < .8)
  // the names of the lands stay whole at the edge of the sheet, and are smaller on a small one
  const names = open.inner.querySelectorAll<HTMLElement>('.mk-land'); if (!names.length) return; open.inner.style.setProperty('--land', S < 480 ? '20px' : '30px'); const f = +open.inner.style.getPropertyValue('--k') * view.k
  for (const m of names) { const b = m.firstElementChild as HTMLElement, at = (+m.dataset.x! - view.x) * s + w / 2, half = b.offsetWidth / 2 * f + 12; b.style.marginLeft = near < .8 && at > 0 && at < w ? `${((clamp(at, half, Math.max(half, w - half)) - at) / f).toFixed(0)}px` : '' }
}
/** A click on the paper: puts a pin in, or sets down the one being moved. */
function click(x: number, z: number) {
  if (WIDE) { x = clamp(x, -MAP_HALF * .96, MAP_HALF * .96); z = clamp(z, -MAP_HALF * .96, MAP_HALF * .96) } else { const far = MAP_HALF * .9, l = Math.hypot(x, z); if (l > far) { x *= far / l; z *= far / l } }
  if (sel.pin && sel.moving) { movePin(sel.pin, x, z); sel = { pin: sel.pin } } else if (sel.pin || sel.lead || pick) { sel = {}; pick = null; ctx.audio.play('ui-close') } else { const p = addPin(x, z); if (p) sel = { pin: p } }
  if (sel.pin) pick = null; draw()
}
const key = (k: string, pad: string, finger: string) => touch ? finger : `<kbd>${padActive() ? pad : k}</kbd>`
/** Other ways of getting there, in words. Only those that are known and true. */
function ways(side: HTMLElement, title: string, l: [string, string][]) { if (l.length) side.append(el('div', 'ways', `<b>${title}</b>${l.map(([i, t]) => `<p><i>${i}</i><span>${t}</span></p>`).join('')}`)) }
let listing = false
/** For somebody who knows hardly any place yet: how one gets to know them, and the quickest way to the next. */
function few(side: HTMLElement) {
  side.append(el('p', 'soft', 'A place is on this list once you have been there and seen its name come up. The wagon also goes to a few that you have not seen yet: ring a bell post, and choose.'))
  const s = nearestBell(); if (s && ctx.space.id === 'world') { const on = state.way?.[0] === s.px && state.way[1] === s.pz; side.append(btn(on ? 'Stop following' : `Follow a kite to the nearest bell post, ${Math.round(Math.hypot(s.px - ctx.player.position.x, s.pz - ctx.player.position.z) / 10) * 10} m`, () => { state.tally.bells = 1; if (on) letGo(); else goTo(s.px, s.pz, 'the bell post'); ctx.audio.play('place'); draw() })) }
}
function draw() {
  const o = open; if (!o) return; const at = document.activeElement, kept = o.side.contains(at) ? [at!.textContent, [...o.side.querySelectorAll('button')].indexOf(at as HTMLButtonElement)] as const : null
  /** The keyboard stays on the button it was on, where that is still there. */
  const again = () => { if (!kept || o.side.contains(document.activeElement)) return; const l = [...o.side.querySelectorAll('button')]; (l[kept[1]]?.textContent === kept[0] ? l[kept[1]] : l.find(b => b.textContent === kept[0]) ?? l[0])?.focus({ preventScroll: true }) }
  for (const [id, m] of o.marks) m.classList.toggle('on', id === pick)
  o.way.style.display = state.way ? '' : 'none'; if (state.way) { o.way.style.left = pct(state.way[0]); o.way.style.top = pct(state.way[1]) }
  for (const m of laid) m.remove(); laid = bigMarks((x, z, c) => { const m = el('div', 'mk ' + c); m.style.left = pct(x); m.style.top = pct(z); o.inner.append(m); return m }, sel, q => { sel = q; pick = null; draw() })
  { const h = waiting(); if (h) { const m = el('div', 'mk mk-area hint', '<i></i>'); m.style.left = pct(h.x); m.style.top = pct(h.z); m.style.setProperty('--r', String(h.r)); o.inner.append(m); laid.push(m) } }
  for (const d of doings) if (iconAt(d.x, d.z) && (state.places.has(d.place) || spots().some(q => q.id === d.place)) && shownAt(d.x, d.z) && (!d.when || d.when())) { const m = el('div', 'mk mk-do', `<i>${PAW}</i>`); m.style.left = pct(d.x); m.style.top = pct(d.z); m.title = d.text; o.inner.append(m); laid.push(m) }
  o.side.innerHTML = ''; if (o.look?.name && !sel.lead && !sel.pin && !pick && !listing) { const q = o.look, p = ctx.player.position; o.side.append(el('h3', 'h2', esc(q.name!)), el('p', 'soft num', ctx.space.id === 'world' ? `In the ring on the map, ${metres(Math.hypot(q.x - p.x, q.z - p.z))} from where you stand` : 'In the ring on the map')); const on = state.way?.[0] === q.x && state.way[1] === q.z; o.side.append(btn(on ? 'Stop following' : 'Walk, and follow a kite', () => { if (on) letGo(); else goTo(q.x, q.z, q.name!); ctx.audio.play('place'); draw() }, on ? 'btn' : 'btn main')) } const n = state.places.size + spots().length
  if ((sel.lead || sel.pin) && sidePage(o.side, sel, q => { if (q) sel = q; draw() })) { /* its page is laid out */ } else if (pick) {
    const q = known(pick), here = hereIn(q), h = q.id === 'home', bell = stops.find(t => t.id === q.id), D = moored(), also: [string, string][] = []
    o.side.append(el('div', 'plate art', labelArt('land' in q ? 'land-' + q.land : q.id)), el('h3', 'h1', esc(q.name)), el('p', '', esc(q.blurb)))
    { const l = doings.filter(d => d.place === q.id && (!d.when || d.when())); if (l.length) ways(o.side, 'To do here', l.map(d => [PAW, d.text])) }
    if (here) o.side.append(el('p', 'soft', 'You are standing in it.')); else if ('land' in q || state.places.has(q.id)) o.side.append(btn('Go there now', () => { void walkTo(q) }, 'btn main'), el('p', 'soft map-tip', `You are there at once, and the clock moves on ${minutes(q)}.`))
    const mine = state.way && state.way[0] === q.x && state.way[1] === q.z; if (!here) o.side.append(btn(mine ? 'Stop following' : 'Walk, and follow a kite', () => { if (mine) letGo(); else goTo(q.x, q.z, q.name); ctx.audio.play('place'); draw() }))
    if (h && !here) also.push([uiIcon('house'), `Hold ${key('B', 'LB', 'the house button')}, wherever you are`]); if (bell) also.push([BELL, h ? 'The wagon brings you home for nothing' : 'The wagon comes here. Ring any bell post']); if (D && shownAt(D.x, D.z) && !('land' in q)) also.push([GONDOLA, 'The balloon flies here from its mooring'])
    if ('land' in q || state.places.has(q.id) || here) ways(o.side, here ? 'From here' : 'Other ways', here ? [...(bell ? [[BELL, 'Ring the bell post for the wagon'] as [string, string]] : [])] : also)
    o.side.append(btn(`${uiIcon('back')}<span>All places</span>`, () => { ctx.audio.play('ui-click'); pick = null; listing = true; draw() }, 'btn quiet small'))
  } else if (listing && n) {
    o.side.append(el('h3', 'h2 sect', `<span>Places I know</span><span class="soft num">${n}</span>`)); const box = el('div', 'maplist'); box.dataset.list = 'places'
    for (const q of [...POIS.filter(q => state.places.has(q.id)), ...spots()].sort((a, b) => +(b.id === 'home') - +(a.id === 'home') || a.name.localeCompare(b.name))) { const b = btn(`<i>${'land' in q ? spotIcon(q) : placeIcon(q.id)}</i><span class="grow">${esc(q.name)}</span><small class="soft">${hereIn(q) ? 'here' : minutes(q)}</small>`, () => { ctx.audio.play('ui-click'); pick = q.id; sel = {}; view.x = q.x; view.z = q.z; view.k = Math.max(view.k, MAP_HALF / 256 * .9); place(); draw() }, ''); box.append(b) }
    if (n < 3) few(o.side)
    o.side.append(box, btn(`${uiIcon('back')}<span>Back</span>`, () => { ctx.audio.play('ui-click'); listing = false; draw() }, 'btn quiet small')); again(); return
  } else {
    o.side.append(el('p', '', n ? 'Go straight to any place you have been to: choose it on the map, or from the list.' : 'Mostly paper, so far. It fills in where you walk, and you can come back at once to any place you have found.'))
    if (!n) few(o.side); else o.side.append(btn('Go to a place I know', () => { ctx.audio.play('ui-click'); listing = true; draw() }))
    if (settings.guide !== 'off') { const L = leads.list().filter(l => l.id !== 'pin' && l.spot && (l.state === 'open' || l.state === 'new')).slice(0, 5); if (L.length) { const box = el('div', 'maplist'); for (const l of L) box.append(btn(`${uiIcon(l.state === 'new' ? 'letter' : 'lead')}<span>${esc(l.title)}</span>`, () => { ctx.audio.play('ui-click'); sel = { lead: l.id }; const w = where(l.spot)!; if (view.k > 1.3) { view.x = w.x; view.z = w.z; place() } draw() }, leads.now === l ? 'now' : l.state)); o.side.append(box) } }
    o.side.append(el('p', 'soft', state.pins.length ? `${touch ? 'Tap' : 'Click'} the paper for another pin. ${PINS - state.pins.length} left in the box.` : (touch ? 'Tap' : 'Click') + ' the paper anywhere to put a pin in it.'))
    if (ctx.space.id === 'world' && state.pins.length < PINS) o.side.append(btn('Pin where I stand', () => { const q = ctx.player.position, p = addPin(q.x, q.z); if (p) sel = { pin: p }; draw() }))
    { const D = moored(), l: [string, string][] = [[uiIcon('house'), `Hold ${key('B', 'LB', 'the house button')}: home, and back`]]; if (bellsKnown()) l.push([BELL, rolling() ? 'Ring a bell post: the wagon comes' : 'The wagon sleeps until six']); if (D && shownAt(D.x, D.z)) l.push([GONDOLA, 'The balloon, from its mooring']); ways(o.side, 'Getting about', l) }
    if (state.way) o.side.append(btn('Reel the kite in', () => { letGo(); ctx.audio.play('ui-close'); draw() }))
  }
  again()
  /* no share of the valley walked, and no count of places: a map is not a list of duties */
}

// ------------------------------------------------------------------ the corner map
let mini: HTMLElement, mc: HTMLCanvasElement, mx: CanvasRenderingContext2D, north: HTMLElement, me: HTMLElement, mway: HTMLElement, tick = 0
const MS = 296, VIEW = 44 // metres from middle to edge
/** For tools/mapscale.mjs. */
export const MINI_VIEW = VIEW, valleyPainting = () => shown
const imgs = new Map<string, HTMLImageElement>()
function setupMini() {
  mini = btn('', () => openMap(), 'mini'); mini.setAttribute('aria-label', 'Open the map'); mc = el('canvas'); mc.width = mc.height = MS; mx = mc.getContext('2d')!; north = el('b', '', 'N'); me = el('div', 'mm-you', youIcon); mway = el('i', ''); mini.append(mc, north, me, mway); miniSetup(mini); ctx.ui.root.append(mini); document.documentElement.classList.add('has-mini')
  for (const q of POIS) { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(placeIcon(q.id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')); imgs.set(q.id, i) }
}
/** Which icons the player's one setting lets through (settings.help). A little: only where one has stood. */
const iconAt = (x: number, z: number) => settings.help === 'exact' || settings.help === 'little' && been(x, z), placeShown = (id: string) => settings.help !== 'none' || id === 'home', cartShown = () => settings.help === 'exact' || settings.help === 'little' && stops.some(s => been(s.px, s.pz))
let washed: { x: number; z: number; r: number } | null = null
/** With a little help: the nearest thing not found yet, as an area and not as a point. What one follows is shown already. */
function waiting(): { x: number; z: number; r: number } | null {
  if (settings.help !== 'little' || ctx.space.id !== 'world') return null; const P = ctx.player.position, now = where(leads.now?.spot ?? null); let b: { x: number; z: number; r: number } | null = null, bd = 75
  const see = (x: number, z: number) => { const d = Math.hypot(x - P.x, z - P.z); if (d < bd && d > CLOSE && !(now && Math.hypot(now.x - x, now.z - z) < 30)) { bd = d; b = around(x, z) } }
  for (const d of doings) if (!been(d.x, d.z) && (!d.when || d.when())) see(d.x, d.z)
  for (const q of POIS) if (!state.places.has(q.id)) see(q.x, q.z)
  for (const l of leads.list('open')) if (l !== leads.now && l.id !== 'pin') { const w = where(l.spot); if (w) see(w.x, w.z) }
  return b
}
function drawMini() {
  const p = ctx.player.position, a = ctx.cam.yaw, s = MS / 2 / VIEW, c = Math.cos(a), n = Math.sin(a), W = mini.clientWidth || 148, R = W / 2 - 8, f = W / MS
  mx.setTransform(1, 0, 0, 1, 0, 0); mx.fillStyle = '#e9efe0'; mx.fillRect(0, 0, MS, MS)
  // up on the little map is the way the camera looks
  if (art) {
    mx.setTransform(c * s, n * s, -n * s, c * s, MS / 2, MS / 2); const out = WIDE && Math.hypot(p.x, p.z) > 150
    if (out) { mx.drawImage(wideSheet(), -WIDE_HALF - p.x, -WIDE_HALF - p.z, WIDE_HALF * 2, WIDE_HALF * 2); mx.save(); mx.beginPath(); mx.arc(-p.x, -p.z, 226, 0, 7); mx.clip() }
    mx.drawImage(shown, -HALF - p.x, -HALF - p.z, 512, 512); if (out) mx.restore()
  }
  mx.setTransform(1, 0, 0, 1, 0, 0)
  const pos = (x: number, z: number) => { const dx = x - p.x, dz = z - p.z; return [(dx * c - dz * n) * s, (dx * n + dz * c) * s] }
  // now and then a wash of colour over an area where something waits: it comes, stays a while and goes
  { const T = ctx.time % 70, k = Math.min(smooth(6, 10, T), 1 - smooth(24, 28, T)); if (k <= 0) washed = null; else { if (T < 7 || !washed) washed ??= waiting(); if (washed) { const [x, y] = pos(washed.x, washed.z), X = MS / 2 + x, Y = MS / 2 + y, r = washed.r * s, g = mx.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(192,38,90,${(.42 * k).toFixed(3)})`); g.addColorStop(.6, `rgba(192,38,90,${(.3 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(192,38,90,0)'); mx.fillStyle = g; mx.beginPath(); mx.arc(X, Y, r, 0, 7); mx.fill() } } }
  const put = (i: HTMLImageElement, X: number, Z: number, r: number) => { const [x, y] = pos(X, Z); if (Math.hypot(x, y) < MS / 2 - 10 && i.complete && i.naturalWidth) mx.drawImage(i, MS / 2 + x - r, MS / 2 + y - r, r * 2, r * 2) }; if (bellsKnown()) for (const s of stops) if (iconAt(s.px, s.pz)) put(bellPic, s.px, s.pz, 14)
  for (const q of POIS) if (state.places.has(q.id) && placeShown(q.id)) { const [x, y] = pos(q.x, q.z); if (Math.hypot(x, y) < MS / 2 - 14) { const i = imgs.get(q.id)!; if (i.complete && i.naturalWidth) mx.drawImage(i, MS / 2 + x - 25, MS / 2 + y - 25, 50, 50) } }
  if (rolls() && cartShown()) put(cartPic, wagon.x, wagon.z, 20)
  north.style.transform = `translate(${(n * R).toFixed(1)}px,${(-c * R).toFixed(1)}px)`
  me.style.transform = `rotate(${(Math.PI - ctx.player.yaw + a).toFixed(3)}rad)`
  if (state.way) { let [x, y] = pos(state.way[0], state.way[1]); const l = Math.hypot(x, y) * f, k = Math.min(1, R / (l || 1)) * f; mway.style.display = ''; mway.style.transform = `translate(${(x * k).toFixed(1)}px,${(y * k).toFixed(1)}px)` } else mway.style.display = 'none'
  miniMarks((x, z) => { const q = pos(x, z); return [q[0] * f, q[1] * f] }, R)
}

// ------------------------------------------------------------------ the kite you fly over a spot
let kite: THREE.Group, line: THREE.Line, kx = 0, kz = 0
function setupKite() {
  const q = new Place(ctx, 'waykite', 0, 0, 77), b = q.d; places.pop(); const s = 1.9
  for (const e of [1, -1]) { b.use('cloth', e > 0 ? '#e8a92c' : '#f6c95a', { v: 0 }); b.tri([0, s, 0], e > 0 ? [0, -s * 1.1, 0] : [-s * .8, s * .3, -.15], e > 0 ? [s * .8, s * .3, -.15] : [0, -s * 1.1, 0]) } b.use('cloth', '#c0265a', { v: 0 }); for (let i = 0; i < 5; i++) { const y = -s * 1.1 - .55 - i * .7, x = Math.sin(i * 1.3) * .3; b.tri([x - .3, y + .16, 0], [x, y, 0], [x - .3, y - .16, 0]); b.tri([x + .3, y + .16, 0], [x, y, 0], [x + .3, y - .16, 0]) }
  kite = new THREE.Group(); kite.add(b.mesh(uberDouble, false)); kite.visible = false; ctx.spaces.world.scene.add(kite)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 3), 3)); line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#f3ead2', transparent: true, opacity: .7 })); line.frustumCulled = false; line.visible = false; ctx.spaces.world.scene.add(line)
}
import { uberDouble } from './material.ts'
function flyKite() {
  const w = state.way, on = !!w; kite.visible = line.visible = on; if (!w) return
  if (kx !== w[0] || kz !== w[1]) { kx = w[0]; kz = w[1] } const g = Math.max(heightAt(kx, kz), 0), t = ctx.time, x = kx + 5 + Math.sin(t * .5) * 1.6, y = g + 26 + Math.sin(t * .83) * 1.2, z = kz + 2 + Math.cos(t * .37) * 1.5
  kite.position.set(x, y, z); const c = ctx.cam.camera.position; kite.rotation.set(-.35, Math.atan2(c.x - x, c.z - z) * .6 + .3, Math.sin(t * .9) * .22, 'YXZ'); const d = c.distanceTo(kite.position); kite.scale.setScalar(clamp(d / 60, 1, 4))
  const a = line.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i <= 16; i++) { const q = i / 16, s = q * (1 - q) * 3.4; a.setXYZ(i, kx + (x - kx) * q + s, g + (y - g) * q - s * 1.4, kz + (z - kz) * q) } a.needsUpdate = true
  if (ctx.space.id === 'world' && Math.hypot(ctx.player.position.x - kx, ctx.player.position.z - kz) < 5) { letGo(); ctx.audio.play('done') }
}

export function setupMap(c: Ctx) {
  ctx = c
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) N0[j * M + i] = fbm(i * .07 + 3, j * .07 + 8, 3)
  homeGround(); setupMarks(c); signposts(); setupMini(); setupKite(); c.events.on('map:show', q => openMap(undefined, q))
  c.ui.addMenu({ id: 'map', label: 'Map', key: 'M', icon: 'map', onClick: () => openMap() })
  reveal.now = r => { const p = c.player.position; uncover(p.x, p.z, r) }
  c.events.on('space', d => document.documentElement.classList.toggle('indoors', d.id !== 'world'))
}
/** Everything already known when a save is opened should not pop. */
export const mapLoaded = () => { homeGround(); for (const p of state.places) seenOnMap.add(p); soak(); F0.set(F1); shownWet = -1; marksLoaded() }
let lx = 1e9, lz = 1e9
export function updateMap(c: Ctx, dt: number) {
  tick++
  if (!art) { painter ??= paint(); const t0 = performance.now(); do { const r = painter.next(); if (r.done) { art = r.value; valleySheet(art); if (fogRev !== state.rev) soak(); F0.set(F1); develop(1); break } } while (performance.now() - t0 < 7) } else if (WIDE) paintWide(4)
  const p = c.player.position, out = c.space.id === 'world'
  if (out && Math.hypot(p.x - lx, p.z - lz) > 3) { lx = p.x; lz = p.z; lookForWays(p); for (const s of stops) if (Math.hypot(s.px - p.x, s.pz - p.z) < 9) stoodAt(s.px, s.pz); for (const d of doings) if (Math.hypot(d.x - p.x, d.z - p.z) < 9) stoodAt(d.x, d.z); { const D = moored(); if (D && Math.hypot(D.x - p.x, D.z - p.z) < 14) stoodAt(D.x, D.z) } uncover(p.x, p.z, 24 + clamp((p.y - 14) * .9, 0, 22)); for (const q of POIS) if (!state.places.has(q.id) && Math.hypot(p.x - q.x, p.z - q.z) < q.r) discover(q) }
  if (c.input.pressed('map') && (open || (!c.input.locked && !c.ui.openPanel) || c.ui.openPanel)) openMap()
  if (open) { if (wet < 1) { wet = Math.min(1, wet + dt / 2.2); develop(smooth(0, 1, wet)) } const y = open.you.firstElementChild as HTMLElement; y.style.transform = `rotate(${(Math.PI - c.player.yaw).toFixed(3)}rad)`; const k = open.cart.style; k.display = rolls() && cartShown() ? '' : 'none'; if (rolls()) { k.left = pct(wagon.x); k.top = pct(wagon.z) } }
  else if (art && fogRev !== state.rev && tick % 20 === 0) { soak(); develop(1) } else if (art && shownWet !== 1) develop(1)
  if (!open && out && tick % 2 === 0) drawMini()
  flyKite()
}
function discover(q: Poi) { state.places.add(q.id); uncover(q.x, q.z, q.r + 8); ctx.events.emit('poi:discover', { id: q.id, name: q.name }); ctx.ui.banner(q.name, q.blurb) }
