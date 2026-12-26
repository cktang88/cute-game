import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { snapshot } from '../ui/viewer.ts'
import type { Drink } from './drink.ts'
import { MENU, type MenuId } from './menu/recipes.ts'
import { cupModel } from './tearoom.ts'
import { C, h } from './state.ts'
/** The tiles behind the counter: what a drink looks like, and what was made before and can be made again with one press. */
export interface Ask { kind: Drink['kind']; milk: boolean; menu?: MenuId }
/** What is remembered of the last one of each kind: enough to put it on a table again. */
export type Same = Pick<Drink, 'menu' | 'kind' | 'art' | 'mixed'> & { n: number }
export const keyOf = (o: Ask) => o.menu ?? o.kind + (o.milk ? '+' : '')
export const nameOf = (o: Ask) => o.menu ? MENU[o.menu].name : o.kind === 'milk' ? 'Milk and honey' : o.kind === 'matcha' ? o.milk ? 'Green tea latte' : 'Green tea' : o.milk ? 'Milk coffee' : 'Black coffee'
/** Whoever made it by hand once can make it again. */
export const remember = (d: Drink) => { const k = keyOf({ ...d, milk: !!d.art }); C.same[k] = { menu: d.menu, kind: d.kind, art: d.art, mixed: d.mixed, n: (C.same[k]?.n ?? 0) + 1 } }
export const askOf = (s: Same): Ask => ({ kind: s.kind, milk: !!s.art || !!s.menu && MENU[s.menu].milk, menu: s.menu })
const LOOK: Partial<Record<MenuId, [low: string, high: string, ice: number]>> = { americano: ['#5a2f16', '#8a5228', 0], longblack: ['#4a2511', '#b07a40', 0], icedlatte: ['#f1e4cf', '#7a4522', 1], icedamericano: ['#6b3718', '#4a2410', 1], coldbrew: ['#4a2814', '#3a1d0e', 1], cortado: ['#a8713f', '#d9b183', 0], longjing: ['#a9b04f', '#c9cb84', 0] }
const pics = new Map<string, string>()
/** Printed from the same small cup that stands on their table. */
function picture(o: Ask) {
  const k = keyOf(o), was = pics.get(k); if (was) return was; const look = o.menu && LOOK[o.menu], c = h('canvas'); c.width = c.height = 128
  /* a plain heart, drawn: a photograph would come too late, and would not print */ const x = c.getContext('2d')!; x.fillStyle = o.kind === 'matcha' ? '#8fae52' : o.kind === 'milk' ? '#f6ecd6' : '#9a5a34'; x.fillRect(0, 0, 128, 128); x.fillStyle = o.kind === 'milk' ? '#d99a2b' : '#f8efdd'; x.beginPath(); x.moveTo(64, 104); x.bezierCurveTo(8, 66, 26, 22, 64, 48); x.bezierCurveTo(102, 22, 120, 66, 64, 104); x.fill()
  const g = cupModel(look ? { kind: o.kind, menu: o.menu, mixed: { name: '', note: '', low: look[0], high: look[1], ice: look[2] } } : { kind: o.kind, ...(o.milk ? { art: { name: '', note: '', img: c.toDataURL() } } : {}) }); let own: THREE.Texture | null = null
  if (o.milk && !look) { own = new THREE.CanvasTexture(c); own.colorSpace = THREE.SRGBColorSpace; const m = (g.children.at(-1) as THREE.Mesh).material as THREE.MeshStandardMaterial; m.map = own; m.emissiveMap = null; m.emissive.set('#000000'); m.color.set('#ffffff') }
  const b = new THREE.Box3().setFromObject(g), r = b.getSize(new THREE.Vector3()).length() / 2, u = snapshot(g, b.getCenter(new THREE.Vector3()), r * (look ? 4 : 3), 192, -0.3, look ? 0.42 : 0.95); own?.dispose(); pics.set(k, u); return u
}
let queue: (() => void)[] = []
/** One picture a frame, so that the page is there at once. */
const later = (f: () => void) => { queue.push(f); if (queue.length === 1) { const go = () => { queue.shift()?.(); if (queue.length) requestAnimationFrame(go) }; requestAnimationFrame(go) } }
export interface Tile { o: Ask; under: string; tell: string; go: () => void; off?: boolean; label?: string; own?: string; focus?: boolean }
/** A row of them under its heading. The line beside the heading says more about the one the paw is on. */
export function tiles(ctx: Ctx, title: string, line: string, list: Tile[]) {
  const box = h('div', 'cfp'), top = h('div', 'cfp-head'), say = h('span', 'soft', line), g = h('div', 'cfp-grid'); top.append(h('b', '', title), say); box.append(top, g)
  for (const t of list) {
    const b = h('button', 'cfp-tile' + (t.off ? ' off' : '')), cell = h('span', 'cell'), i = h('img', t.own ? 'own' : ''); i.alt = ''; cell.append(i); b.append(cell, h('b', '', nameOf(t.o)), h('small', '', t.under)); if (t.label) b.setAttribute('aria-label', t.label); if (t.focus) b.dataset.focus = ''
    if (t.own) i.src = t.own; else { const was = pics.get(keyOf(t.o)); if (was) i.src = was; else later(() => { if (b.isConnected) i.src = picture(t.o) }) }
    const on = () => { say.textContent = t.tell }, out = () => { if (document.activeElement !== b) say.textContent = line }; b.onmouseenter = b.onfocus = on; b.onmouseleave = out; b.onblur = () => { say.textContent = line }
    if (t.off) b.setAttribute('aria-disabled', 'true'); b.onclick = () => { if (t.off) { on(); ctx.audio.play('ui-hover'); return } ctx.audio.play('ui-click'); t.go() }; g.append(b)
  } return box
}
export const CSS = `.cfp-head{display:flex;flex-direction:column;gap:2px;margin-bottom:8px}.cfp-head span{min-height:2.7em;font-size:.86em}.cfp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:12px 10px}.cfp-tile{display:flex;flex-direction:column;align-items:stretch;gap:2px;text-align:left;line-height:1.15;border-radius:6px}.cfp-tile .cell{--f:#f2d3a8;aspect-ratio:1;display:grid;place-items:center;overflow:hidden}.cfp-tile .cell img{width:88%;height:88%;object-fit:contain}.cfp-tile .cell img.own{width:100%;height:100%;object-fit:cover}.cfp-tile .cell img:not([src]){visibility:hidden}.cfp-tile b{margin-top:4px;font-size:16px}.cfp-tile small{font-size:14px;color:var(--ink-soft)}.cfp-tile:hover img,.cfp-tile:focus-visible img{transform:scale(1.07)}.cfp-tile.off .cell img{filter:saturate(.35) opacity(.6)}`
