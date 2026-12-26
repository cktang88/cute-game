/** Talking. The text is laid out whole and revealed, so lines never jump; the pace breathes with the punctuation. */
import type { Ctx, DialogueLine } from '../core/types.ts'
import { el, esc, seedOf, touch } from './dom.ts'
import { padActive } from './hud.ts'
import { portrait } from './journal.ts'
import { ownMood } from './faces.ts'
import { people } from './registry.ts'
import { settings } from '../core/settings.ts'
const PAUSE: Record<string, number> = { '.': 0.3, '!': 0.28, '?': 0.32, '…': 0.5, ',': 0.13, ';': 0.2, ':': 0.2, '—': 0.2 }
interface Talk { lines: DialogueLine[]; choices: string[]; done(i: number): void; i: number; shown: number; wait: number; text: string; em: boolean[]; full: boolean; asked: boolean; sel: number; leave: boolean }
/** A line without a mood gets one from its punctuation. */
const guess = (t: string) => /sorry|miss(ed)? |lost|alone|never came/i.test(t) ? 'sad' : /!/.test(t) ? 'happy' : /\?\s*$/.test(t) ? 'surprised' : 'neutral'
export class Dialogue {
  box = el('div', 'dlg'); private who = el('div', 'who'); private say = el('p', 'say'); private opts = el('div', 'opts'); private bust = el('div', 'sitter'); private more = el('div', 'more'); private out = el('button', 'dlg-leave'); private queue: Talk[] = []; private t: Talk | null = null; private unlock: (() => void) | null = null
  constructor(private ctx: Ctx, root: HTMLElement) {
    const card = el('div', 'dlg-card'); card.append(this.bust, this.who, this.say, this.more, this.out); this.out.type = 'button'; this.out.tabIndex = -1; this.out.onclick = e => { e.stopPropagation(); this.leave() }; this.box.append(this.opts, card); this.box.setAttribute('role', 'dialog'); this.box.setAttribute('aria-live', 'polite'); root.append(this.box)
    card.onclick = () => this.advance()
    this.say.addEventListener('scroll', () => this.reached())
    addEventListener('keydown', e => { if (!this.t || this.ctx.ui.openPanel) return; const n = +e.key; if (this.t.asked && n >= 1 && n <= this.t.choices.length) { e.preventDefault(); this.choose(n - 1) } })
  }
  /** How much of a long line is still out of sight below. */
  private get below() { const s = this.say; return s.scrollHeight - s.clientHeight - s.scrollTop }
  /** The answers wait until the end of the line has been on screen. */
  private reached() { const t = this.t, more = this.below > 6; this.box.classList.toggle('under', more); if (t && t.full && !t.asked && !more && t.i === t.lines.length - 1 && t.choices.length) this.ask() }
  get active() { return !!this.t }
  /** Breaks the talk off, where it may be. False where it may not. */
  leave() { if (!this.t?.leave) return false; this.ctx.audio.play('ui-close'); this.end(-1); return true }
  start(lines: DialogueLine[], choices: string[] = [], o: { leave?: boolean } = {}) {
    return new Promise<number>(done => { const t: Talk = { lines, choices, done, i: -1, shown: 0, wait: 0, text: '', em: [], full: true, asked: false, sel: 0, leave: !!o.leave }; this.t ? this.queue.push(t) : this.begin(t) })
  }
  private begin(t: Talk) { this.t = t; this.box.classList.toggle('may-leave', t.leave); if (t.leave) this.out.innerHTML = touch ? 'Leave' : `<kbd>${padActive() ? 'B' : 'Esc'}</kbd>Leave`; document.exitPointerLock?.(); this.unlock ??= this.ctx.input.lock('dialogue'); this.box.classList.add('on'); document.documentElement.classList.add('talking'); this.opts.innerHTML = ''; if (!t.lines.length) this.end(); else this.line() }
  private line() {
    const t = this.t!; t.i++; this.pushes = 0; const l = t.lines[t.i]; t.shown = 0; t.wait = 0.08; t.full = false; t.text = ''; t.em = []
    let em = false; for (const c of l.text) { if (c === '*') { em = !em; continue } t.text += c; t.em.push(em) }
    this.who.textContent = l.who; this.who.classList.toggle('none', !l.who); const src = l.who ? portrait(l.who, (l.mood !== 'sad' && ownMood(l.who, l.text)) || (l.mood ?? guess(l.text))) : ''; this.box.classList.toggle('faced', !!src); if (src) { if (this.bust.dataset.w !== l.who) { this.bust.dataset.w = l.who; this.bust.dataset.cat = ['fruit', 'gem', 'jewelry', 'flower'][Math.max(0, [...people.keys()].indexOf(l.who)) % 4]; this.bust.innerHTML = '<i></i><img alt="">' } const im = this.bust.querySelector('img')!; if (im.src !== src) { im.src = src; im.classList.remove('hop'); void im.offsetWidth; im.classList.add('hop') } } this.box.classList.remove('full'); this.say.style.maxHeight = `${Math.round(this.box.parentElement!.clientHeight * 0.4 - 64)}px`; this.draw(); this.say.scrollTop = 0
  }
  private html(a: number, b: number) { const t = this.t!; let s = '', on = false; for (let i = a; i < b; i++) { if (t.em[i] !== on) { s += on ? '</em>' : '<em>'; on = t.em[i] } s += esc(t.text[i]) } return s + (on ? '</em>' : '') }
  private draw() { const t = this.t!; this.say.innerHTML = this.html(0, t.shown) + `<span class="off">${this.html(t.shown, t.text.length)}</span>` }
  private complete() { const t = this.t!; t.full = true; t.shown = t.text.length; this.draw(); this.box.classList.add('full'); this.reached() }
  private ask() {
    this.since = performance.now(); this.frames = 0; this.down = true // until whatever hurried the line has been let go
    const t = this.t!; t.asked = true; this.opts.innerHTML = ''; this.box.classList.add('asking')
    t.choices.forEach((c, i) => { const b = el('button', 'opt', `<span class="k">${i + 1}</span><span>${esc(c)}</span>`); b.type = 'button'; b.style.animationDelay = `${i * 0.05}s`; b.onclick = e => { e.stopPropagation(); this.choose(i) }; b.onmouseenter = () => b.focus(); this.opts.append(b) })
    requestAnimationFrame(() => { this.since = performance.now(); (this.opts.firstChild as HTMLElement)?.focus() }) // counted from when they are seen
  }
  /** presses spent on scrolling this line: never without end */ private pushes = 0
  private since = 0; private frames = 0; private down = false
  /** A press meant to hurry the line must not answer it: replies count only once they have been up a moment. */
  private choose(i: number) { if (!this.t?.asked || performance.now() - this.since < 400 || this.frames < 4 || this.down) return; this.ctx.audio.play('ui-click'); this.end(i) }
  advance() { const t = this.t; if (!t) return; if (!t.full) this.complete(); else if (this.below > 6 && this.pushes++ < 12) { this.say.scrollBy({ top: Math.max(26, this.say.clientHeight - 40), behavior: settings.reducedMotion ? 'auto' : 'smooth' }) } else if (t.asked) return; else if (t.i < t.lines.length - 1) { this.ctx.audio.play('ui-hover'); this.line() } else this.end() }
  /** Jump to the last line, or to the question. */
  skip() { const t = this.t; if (!t || t.asked) return; if (t.choices.length) { if (t.i < t.lines.length - 1) { t.i = t.lines.length - 2; this.line() } this.complete(); this.say.scrollTop = 1e5; this.reached(); return } if (t.i < t.lines.length - 1) { t.i = t.lines.length - 2; this.line(); this.complete() } else if (!t.full) this.complete(); else this.end() }
  private end(i = 0) {
    const t = this.t!; this.t = null; this.box.classList.remove('asking', 'full'); t.done(i)
    // Give the caller a moment to continue the conversation before the box leaves.
    setTimeout(() => { if (this.t) return; const n = this.queue.shift(); if (n) this.begin(n); else { this.box.classList.remove('on'); this.opts.innerHTML = ''; document.documentElement.classList.remove('talking'); this.unlock?.(); this.unlock = null } }, 30)
  }
  update(dt: number) { this.frames++; if (this.down && !this.ctx.input.down('interact') && !this.ctx.input.down('jump')) this.down = false;
    // a panel that lay over the question took the keyboard with it: give it back, or Enter would do nothing
    if (this.t?.asked && this.frames > 4 && document.activeElement === document.body && !this.ctx.ui.openPanel) (this.opts.firstChild as HTMLElement | null)?.focus()
    const t = this.t; if (!t || t.full) return; if ((t.wait -= dt) > 0) return
    let moved = false
    while (t.wait <= 0 && t.shown < t.text.length) {
      const c = t.text[t.shown], prev = t.text[t.shown - 1]
      if (t.shown === 0 || (/[.!?…,;:—]/.test(prev ?? '') || /[.!?…,;:—]/.test(t.text[t.shown - 2] ?? '')) && /\w/.test(c) && !/\w/.test(prev ?? '')) this.ctx.audio.babble(seedOf(t.lines[t.i].who), t.text.slice(t.shown).match(/^[^.!?…,;:—]+[.!?…]?/)?.[0] ?? '')
      t.shown++; moved = true; const next = t.text[t.shown], stop = PAUSE[c] && (!next || /[\s"'’]/.test(next)) ? PAUSE[c] : 0
      t.wait += (t.em[t.shown - 1] ? 0.034 : 0.021) + (settings.reducedMotion ? 0 : stop)
    }
    if (moved) { this.draw(); const s = this.say, o = s.lastElementChild as HTMLElement, d = o.offsetTop + 38 - s.clientHeight; if (d > s.scrollTop) s.scrollTop = d } if (t.shown >= t.text.length) this.complete()
  }
}
