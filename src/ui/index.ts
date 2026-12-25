import type { AudioApi, Ctx, System, UiApi } from '../core/types.ts'
import { interaction } from '../core/interact.ts'
// STUB: replaced by the UI + audio stream.
let promptEl: HTMLElement
export function createUi(_: Ctx): UiApi {
  const root = document.getElementById('ui')!; promptEl = document.createElement('div'); promptEl.className = 'stub-prompt'; root.append(promptEl)
  let cur: { id: string; el: HTMLElement; onClose?: () => void } | null = null
  const api: UiApi = {
    root, toast: m => console.info('[toast]', m), banner: (t, s) => console.info('[banner]', t, s),
    open(p) { api.close(); const el = document.createElement('div'); el.className = 'stub-panel'; const h = document.createElement('h2'); h.textContent = p.title; el.append(h, p.element); root.append(el); cur = { id: p.id, el, onClose: p.onClose } },
    close(id) { if (cur && (!id || cur.id === id)) { const c = cur; cur = null; c.el.remove(); c.onClose?.() } },
    get openPanel() { return cur?.id ?? null }, async dialogue(l) { l.forEach(x => console.info('[dialogue]', x.who, x.text)); return 0 },
    addMenu(m) { const b = document.createElement('button'); b.textContent = m.label; b.onclick = m.onClick; root.append(b) },
  }
  return api
}
export function createAudio(_: Ctx): AudioApi { return { play() {}, babble() {} } }
export const uiSystems: System[] = [{ name: 'ui', update(ctx) { promptEl.textContent = interaction.label ? `E  ${interaction.label}` : ''; if (ctx.input.pressed('cancel')) ctx.ui.close() } },
  // Must stay last: clears one-frame key presses.
  { name: 'input-end', update(ctx) { (ctx.input as any).endFrame?.() } }]
