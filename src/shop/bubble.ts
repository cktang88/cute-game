/** Small paper speech labels that float over a villager, or over nothing in particular. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { zoom } from '../ui/hud.ts'
import { h } from './state.ts'
import { athome } from './talk.ts'
import { style } from './jewelry/bench.ts'
interface B { el: HTMLElement; x: number; y: number; w: number; hh: number; at: () => THREE.Vector3; t: number; key: string; shown: boolean; /** seconds it may still be kept for you */ keep: number; d: number }
const all: B[] = [], v = new THREE.Vector3(); let layer: HTMLElement | null = null
const CSS = `
.vb-layer { position: absolute; inset: 0; pointer-events: none !important; overflow: hidden; transition: opacity .2s } .talking .vb-layer, .panel-open .vb-layer { opacity: 0 }
.vb { position: absolute; left: 0; top: 0; max-width: 250px; width: max-content; will-change: transform; pointer-events: none }
.vb > div { translate: -50% calc(-100% - 12px); background: var(--paper); color: var(--ink); padding: 8px 13px 9px; border-radius: 10px; font: 500 16px/1.28 var(--font); text-align: center; text-wrap: balance; box-shadow: 0 6px 18px -6px #0a1c1b90; scale: 0; opacity: 0; transform-origin: 50% 100%; transition: scale .34s var(--spring), opacity .14s; position: relative }
.vb.on > div { scale: 1; opacity: 1 } .vb > div::after { content: ''; position: absolute; left: 50%; bottom: -6px; width: 14px; height: 14px; margin-left: -7px; background: inherit; rotate: 45deg; border-radius: 0 0 3px 0; z-index: -1 }
.vb.dot > div { font-weight: 800; letter-spacing: .14em; padding: 3px 13px 7px } .vb.coin > div { background: var(--marigold); font-weight: 800; color: var(--ink) } .vb em { font-style: italic }`
export function bubble(ctx: Ctx, key: string, at: () => THREE.Vector3, text: string, sec = 0, cls = '') {
  if (!layer) { style(CSS); layer = h('div', 'vb-layer'); ctx.ui.root.prepend(layer) }
  hush(key); const el = h('div', 'vb ' + cls), d = h('div'); d.innerHTML = athome(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*([^*]+)\*/g, '<em>$1</em>'); el.append(d); layer.append(el)
  all.push({ x: 0, y: 0, w: el.offsetWidth, hh: el.firstElementChild!.clientHeight, el, at, key, t: cls === 'dot' ? sec : Math.max(sec, 2 + text.length * 0.06), shown: false, keep: 5, d: 99 })
}
export const hush = (key: string) => { for (const b of all) if (b.key === key && b.t > 0) b.t = 0 }
export const saying = (key: string) => all.some(b => b.key === key && b.t > 0)
/** The card, the clock, the corner map and a place's sign: words said in the air go below them. */
let over: { l: number; r: number; b: number }[] = [], lookT = 0
export function bubbleTick(ctx: Ctx, dt: number) {
  if (all.length && (lookT -= dt) < 0) { lookT = 0.2; over = [...ctx.ui.root.querySelectorAll('.hud-top, .leadline.on, .mini, .deck.on, .stage > .banner:not(.out), .toasts > .toast:not(.out)')].map(e => e.getBoundingClientRect()).filter(r => r.width && r.top < innerHeight * 0.4).map(r => ({ l: r.left / zoom, r: r.right / zoom, b: r.bottom / zoom })) }
  for (let i = all.length - 1; i >= 0; i--) {
    const b = all[i]; v.copy(b.at()); const d = v.distanceTo(ctx.cam.camera.position), p = v.distanceTo(ctx.player.position), hid = ctx.input.locked || !!ctx.ui.openPanel
    // out of the picture, or you are on your way over to hear it: it waits a little
    if (b.t > 0 && b.keep > 0 && d < 26 && ctx.space.id === 'world' && (!b.shown || hid || b.t < 1 && p < b.d - dt * 0.5)) b.keep -= dt; else b.t -= dt; b.d = p; v.project(ctx.cam.camera)
    const on = b.t > 0 && v.z < 1 && d < 22 && ctx.space.id === 'world' && Math.abs(v.x) < 1.05; if (on !== b.shown) { b.shown = on; b.el.classList.toggle('on', on) }
    if (on) { const W = innerWidth / zoom, H = innerHeight / zoom; b.x = Math.max(b.w / 2 + 8, Math.min(W - b.w / 2 - 8, (v.x + 1) / 2 * W)); let y = Math.max(70, (1 - v.y) / 2 * H); for (let k = 0; k < 3; k++) for (const o of over) if (b.x - b.w / 2 < o.r + 6 && b.x + b.w / 2 > o.l - 6 && y - b.hh - 12 < o.b + 6 && y - b.hh - 12 > o.b - 260) y = Math.min(H * 0.7, o.b + b.hh + 20); for (let j = i + 1; j < all.length; j++) { const o = all[j]; if ( o.shown && Math.abs(o.x - b.x) < (o.w + b.w) / 2 + 6 && Math.abs(o.y - y) < (o.hh + b.hh) / 2 + 8) y = o.y - (o.hh + b.hh) / 2 - 8 } b.y += (y - b.y) * (b.y ? Math.min(1, dt * 14) : 1); b.el.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)` }
    if (b.t < -0.4) { b.el.remove(); all.splice(i, 1) }
  }
}
