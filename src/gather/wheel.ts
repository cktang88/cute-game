/** A ring of pictures round the pointer: seeds to plant, or things to put on show. */
import type { Ctx } from '../core/types.ts'
import { sound } from './fx.ts'
import './gather.css'
export interface WheelItem { id: string; n?: number; note?: string }
let close: (() => void) | null = null
export const wheelOpen = () => !!close
export function openWheel(ctx: Ctx, title: string, items: WheelItem[], pick: (id: string) => void, start?: string) {
  close?.(); if (!items.length) return
  const el = document.createElement('div'); el.className = 'gw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title); const PER = 9, unlock = ctx.input.lock('wheel'); let sel = Math.max(0, items.findIndex(i => i.id === start)), page = Math.floor(sel / PER)
  el.innerHTML = '<div class="gw-ring"></div><div class="gw-mid"><b class="h2"></b><span class="soft"></span><small></small></div>'; const ringEl = el.querySelector<HTMLElement>('.gw-ring')!, [name, note, foot] = [...el.querySelector('.gw-mid')!.children] as HTMLElement[]
  const pages = Math.ceil(items.length / PER), done = () => { if (!close) return; close = null; removeEventListener('keydown', key, true); el.classList.add('out'); setTimeout(() => el.remove(), 160); setTimeout(unlock, 30) }
  const choose = (i: number) => { const it = items[i]; if (!it) return; sound('ui-click', ctx.player.position); done(); pick(it.id) }
  const focus = (i: number, quiet = false) => { sel = (i + items.length) % items.length; const p = Math.floor(sel / PER); if (p !== page) { page = p; draw() } const it = items[sel]; name.textContent = ctx.items.get(it.id).name; note.textContent = it.note ?? ''; [...ringEl.children].forEach((c, k) => c.classList.toggle('on', k + page * PER === sel)); if (!quiet) ctx.audio.play('ui-hover') }
  const draw = () => {
    ringEl.textContent = ''; items.slice(page * PER, page * PER + PER).forEach((it, k, a) => { const b = document.createElement('button'), t = k / Math.max(5, a.length) * Math.PI * 2 - Math.PI / 2, d = ctx.items.get(it.id); b.className = 'cell'; b.dataset.cat = d.category; if (d.rarity) b.dataset.r = String(d.rarity); b.style.cssText = `--x:${(Math.cos(t) * 168).toFixed(1)}px;--y:${(Math.sin(t) * 168).toFixed(1)}px;--d:${k * 14}ms`; b.setAttribute('aria-label', d.name); b.innerHTML = `<img alt="" src="${ctx.items.icon(it.id)}">${it.n ? `<span class="n">${it.n}</span>` : ''}`; b.onpointerenter = () => focus(k + page * PER); b.onclick = e => { e.stopPropagation(); choose(k + page * PER) }; ringEl.append(b) })
    foot.textContent = pages > 1 ? `${title} · ${page + 1} of ${pages}, scroll for more` : title
  }
  const key = (e: KeyboardEvent) => { const c = e.code; if (['KeyA', 'ArrowLeft', 'KeyW', 'ArrowUp'].includes(c)) focus(sel - 1); else if (['KeyD', 'ArrowRight', 'KeyS', 'ArrowDown'].includes(c)) focus(sel + 1); else if (['KeyE', 'Enter', 'Space'].includes(c)) { if (!e.repeat) choose(sel) } else if (['Escape', 'KeyF', 'Tab'].includes(c)) { ctx.audio.play('ui-close'); done() } else return; e.preventDefault(); e.stopImmediatePropagation() }
  el.onwheel = e => { if (pages > 1) { page = (page + (e.deltaY > 0 ? 1 : -1) + pages) % pages; draw(); focus(page * PER, true) } }; el.onclick = e => { if (e.target === el) { ctx.audio.play('ui-close'); done() } }
  close = done; addEventListener('keydown', key, true); ctx.ui.root.append(el); ctx.audio.play('ui-open'); draw(); focus(sel, true)
}
