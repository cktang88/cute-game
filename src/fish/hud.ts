/** The little that has to be read while fishing: which key does what, how the line is doing, and the card at the catch. */
import type { Ctx } from '../core/types.ts'
import { btn, el, esc, touch } from '../ui/dom.ts'
import { padActive } from '../ui/hud.ts'
import './fish.css'
export const key = (a: 'use' | 'back' | 'second') => touch ? '' : `<kbd>${padActive() ? { use: 'X', back: 'B', second: 'Y' }[a] : { use: 'E', back: 'Esc', second: 'F' }[a]}</kbd>`
/** seconds */ const CALM = 0.5
export class FishHud {
  private box = el('div', 'fish-hud'); private say = el('div', 'fish-say'); private bar = el('div', 'fish-line'); private last = ''; private cardEl: HTMLElement | null = null
  /** touch has no Esc: this is it */ onBack: () => void = () => {}; private back = btn('Stop', () => this.onBack(), 'btn fish-back')
  constructor(ctx: Ctx) { if (touch) { this.back.hidden = true; ctx.ui.root.append(this.back) } this.box.append(this.bar, this.say); this.say.setAttribute('role', 'status'); ctx.ui.root.append(this.box); this.root = ctx.ui.root
    this.bar.innerHTML = '<svg viewBox="0 0 276 24" aria-hidden="true"><path class="l" fill="none" stroke-width="2.6" stroke-linecap="round"/><path d="M26 18.500q5-3 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0" fill="none" stroke="#14302f" stroke-opacity=".28" stroke-width="1.500"/><path d="M-6 21V11C0 9 5 10 9 13s8 6 14 8z" fill="#1c6440"/><path d="M-3 11l-1-6M0 10l1-8M4 11l3-6" stroke="#1c6440" stroke-width="1.800" stroke-linecap="round"/><g class="f"><path d="M0 0C5-7 15-7 21-1L29-6 27 0 29 6 21 1C15 7 5 7 0 0z" fill="#14302f"/><circle cx="6" cy="-1.400" r="1.300" fill="#dfeade"/></g></svg>' }
  private root: HTMLElement
  leave(label: string | null) { if (!touch) return; const h = label === null; if (this.back.hidden !== h) this.back.hidden = h; if (label && this.back.textContent !== label) this.back.textContent = label }
  /** words: html. now: this is the moment. */
  words(html: string, now = false) { const k = html + now; if (html && k !== this.last) { this.last = k; this.say.innerHTML = html; this.say.classList.toggle('now', now) } this.box.classList.toggle('on', !!html) }
  /** The line itself, drawn: it hangs when it is slack and is straight and red when it is about to give. far: 1 out .. 0 at the bank. */
  line(t: number | null, far = 0, run = 0) {
    this.bar.classList.toggle('on', t !== null); if (t === null) return; const x = 26 + far * 216, sag = Math.max(0, 0.55 - t) * 24, k = Math.max(0, (t - 0.72) / 0.28), sh = k * Math.sin(performance.now() * 0.09) * 1.5
    const p = this.bar.querySelector<SVGPathElement>('.l')!; p.setAttribute('d', `M2 9Q${x / 2} ${12 + sag * 1.6 + sh} ${x} 12`); p.setAttribute('stroke', k > 0.45 ? '#b42156' : k > 0 ? '#a35a12' : '#1c6440'); p.setAttribute('stroke-width', String(2.6 + k * 1.6)); this.bar.querySelector('.f')!.setAttribute('transform', `translate(${x} 12) rotate(${Math.sin(performance.now() * 0.02) * 10 * run})`)
  }
  card(o: { name: string; latin?: string; size?: string; mark?: string; text: string; /** both missing: there is only `on` to say */ keep?: string; let?: string; on?: string }) {
    this.close(); this.calm = 0; this.said = null; const e = el('div', 'fish-card', `<h2>${esc(o.name)}</h2>${o.latin ? `<i>${esc(o.latin)}</i>` : ''}${o.size ? `<div class="fish-size"><b class="num">${esc(o.size)}</b>${o.mark ? `<span class="fish-mark">${esc(o.mark)}</span>` : ''}</div>` : ''}<p>${esc(o.text)}</p>`), d = el('div', 'fish-do')
    const say = (keep: boolean) => () => { if (this.calm >= CALM) this.said = keep }; this.first = !!o.keep; d.append(btn(`${key('use')} ${esc(o.keep ?? o.let ?? o.on ?? 'Go on')}`, say(this.first), 'btn')); if (o.keep && o.let) d.append(btn(`${key('second')} ${esc(o.let)}`, say(false), 'btn')); this.both = !!(o.keep && o.let); d.classList.add('not-yet'); this.doEl = d; e.append(d); e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', o.name); this.root.append(this.cardEl = e)
  }
  private calm = 0; private said: boolean | null = null; private first = true; private both = false; private doEl: HTMLElement | null = null
  /** What was answered: true for keep, false for let go, null for nothing yet. Whoever still holds or taps the key they reeled with has not answered: first it has to be let alone for half a second. Keeping is what E does; letting go has a key of its own, so nothing goes back by mistake. */
  answer(I: Ctx['input'], dt: number, held = false): boolean | null {
    if (!this.cardEl) return null
    if (this.calm < CALM) { this.calm = held || I.down('interact') || I.pressed('interact') || I.down('secondary') || I.pressed('secondary') ? 0 : this.calm + dt; if (this.calm >= CALM) this.doEl?.classList.remove('not-yet'); return null }
    if (this.said !== null) return this.said; if (I.pressed('interact') || I.pressed('cancel')) return this.first; return this.both && I.pressed('secondary') ? false : null
  }
  close() { this.cardEl?.remove(); this.cardEl = null }
}
