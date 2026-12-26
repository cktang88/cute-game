/** What the paws can do right now, along the lower edge: one button for each act, with its key. For anything that has hold of the player. */
import type { Action, Ctx } from '../core/types.ts'
import { el, touch } from '../ui/dom.ts'
import { padActive } from '../ui/hud.ts'
export interface Act { a: Action; label: string; /** kept down rather than pressed */ hold?: boolean }
const KEY: Partial<Record<Action, [string, string]>> = { jump: ['Space', 'A'], interact: ['E', 'X'], secondary: ['F', 'Y'], rotate: ['R', 'LB'], run: ['Shift', 'RB'], forward: ['W', 'Up'], back: ['S', 'Down'] }
const CSS = `.pl-bar{position:fixed;left:50%;bottom:calc(26px + env(safe-area-inset-bottom));translate:-50% 0;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px 10px;width:max-content;max-width:min(900px,calc(100vw - 32px));z-index:5;font-size:var(--t-m,16px);opacity:0;transition:opacity .25s;pointer-events:none}.pl-bar.on{opacity:1}.pl-bar button{pointer-events:auto;display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 14px 6px 8px;border:0;border-radius:4px;background:var(--paper,#dfe9dc);color:var(--ink,#1d3533);font:inherit;box-shadow:0 5px 14px -8px #000a;touch-action:none;cursor:pointer}.pl-bar button.down{background:var(--plum,#b5215a);color:#fff}.pl-bar b{min-width:30px;padding:3px 7px;border-radius:3px;background:var(--ink,#1d3533);color:var(--paper,#dfe9dc);font-size:.82em;text-align:center}.pl-bar em{font-style:normal;font-weight:700;color:var(--plum,#b5215a);margin-right:-3px}.pl-bar button.down em{color:inherit}.pl-bar span{color:#fff;background:#10211fb0;border-radius:4px;padding:9px 12px}.panel-open .pl-bar,.talking .pl-bar,.at-title .pl-bar{opacity:0}.panel-open .pl-bar button,.talking .pl-bar button{pointer-events:none}.carried .tc-b{display:none}.carried .hint{visibility:hidden}@media (max-width:1500px){.pl-bar{bottom:calc(92px + env(safe-area-inset-bottom))}}@media (pointer:coarse){.pl-bar{bottom:calc(20px + env(safe-area-inset-bottom));justify-content:flex-end;left:auto;right:14px;translate:0;max-width:62vw}.pl-bar button{min-height:54px;padding:6px 16px}.pl-bar b{display:none}}`
let root: HTMLElement | null = null, key = ''
/** Shows these acts, or nothing. Cheap to call every frame. `move`: what walking keys do meanwhile. */
export function bar(ctx: Ctx, acts: readonly Act[] | null, move = '') {
  const pad = padActive(), k = acts ? acts.map(a => a.a + a.label).join('|') + move + pad : ''; if (root && acts) for (const b of root.querySelectorAll<HTMLElement>('button')) b.classList.toggle('down', ctx.input.down(b.dataset.a as Action))
  if (k === key) return; key = k
  if (!root) { const s = el('style'); s.textContent = CSS; document.head.append(s); root = el('div', 'pl-bar'); document.body.append(root) }
  root.classList.toggle('on', !!acts); document.documentElement.classList.toggle('carried', !!acts); if (!acts) { root.replaceChildren(); return }
  root.replaceChildren(...(move ? [el('span', '', touch ? `Drag on the left: ${move}` : `${pad ? 'Left stick' : 'W A S D'}: ${move}`)] : []), ...acts.map(a => {
    const b = el('button', '', `<b>${KEY[a.a]?.[pad ? 1 : 0] ?? ''}</b>${a.hold ? '<em>Hold</em> ' : ''}${a.label}`); b.type = 'button'; b.tabIndex = -1; b.dataset.a = a.a; b.setAttribute('aria-label', a.hold ? 'Hold: ' + a.label : a.label)
    const set = (on: boolean) => (e: Event) => { e.preventDefault(); ctx.input.simulate(a.a, on) }; b.addEventListener('pointerdown', set(true)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, set(false)); return b
  }))
}
