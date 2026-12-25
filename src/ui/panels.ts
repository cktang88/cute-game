/** Panels slide out of their sleeve like a matchbox tray. One at a time; input is locked while one is open. */
import type { Ctx, PanelSpec } from '../core/types.ts'
import { btn, el } from './dom.ts'
import { uiIcon } from './icons.ts'
interface Open { id: string; el: HTMLElement; onClose?: () => void; unlock: () => void; back: Element | null }
let cur: Open | null = null
export const panels = {
  get id() { return cur?.id ?? null }, get node() { return cur?.el ?? null },
  open(ctx: Ctx, root: HTMLElement, p: PanelSpec) {
    const swap = !!cur; if (cur) panels.close()
    document.exitPointerLock?.()
    const side = p.side ?? (p.width === 'narrow' ? 'right' : 'center'), s = el('section', `panel ${p.width ?? 'narrow'} ${side}${swap ? ' swap' : ''}`)
    s.setAttribute('role', 'dialog'); s.setAttribute('aria-label', p.title); s.dataset.id = p.id
    const tray = el('div', 'tray'), body = el('div', 'panel-body'); body.append(p.element); tray.append(body)
    const sleeve = el('header', 'sleeve'), t = el('h2', '', ''); t.textContent = p.title
    const x = btn(uiIcon('close'), () => panels.close(p.id), 'sleeve-close'); x.setAttribute('aria-label', 'Close')
    sleeve.append(x, t); s.append(tray, sleeve); root.append(s)
    cur = { id: p.id, el: s, onClose: p.onClose, unlock: ctx.input.lock('panel:' + p.id), back: document.activeElement }
    document.documentElement.classList.add('panel-open'); if (!swap) ctx.audio.play('ui-open')
    requestAnimationFrame(() => { if (cur?.el === s && !s.contains(document.activeElement)) (s.querySelector<HTMLElement>('[data-focus]') ?? focusables(body)[0] ?? x).focus({ preventScroll: true }) })
  },
  close(id?: string) {
    if (!cur || (id && cur.id !== id)) return
    const c = cur; cur = null; c.unlock(); document.documentElement.classList.remove('panel-open'); c.el.classList.add('out'); c.el.inert = true
    setTimeout(() => c.el.remove(), 260); (document.activeElement as HTMLElement | null)?.blur?.(); c.onClose?.()
  },
}
export const focusables = (r: Element) => [...r.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, textarea, [tabindex="0"]')].filter(e => e.offsetParent !== null)
/** Arrow-key and gamepad focus: the nearest control in that direction. */
export function moveFocus(scope: Element, dx: number, dy: number) {
  const all = focusables(scope), a = document.activeElement as HTMLElement
  if (!all.includes(a)) { all[0]?.focus(); return }
  const r = a.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; let best: HTMLElement | null = null, bs = 1e9
  for (const e of all) {
    if (e === a) continue; const q = e.getBoundingClientRect()
    const ox = Math.max(q.left - cx, 0, cx - q.right), oy = Math.max(q.top - cy, 0, cy - q.bottom)
    const along = dx ? (q.x + q.width / 2 - cx) * dx : (q.y + q.height / 2 - cy) * dy, off = dx ? oy : ox
    if (along < 4 || (dx ? q.left + q.width / 2 === cx : false)) continue
    const s = along + off * 3; if (s < bs) { bs = s; best = e }
  }
  best?.focus(); best?.scrollIntoView({ block: 'nearest' })
}
