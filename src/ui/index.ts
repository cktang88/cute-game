import { held } from '../core/view.ts'
import { back } from '../core/lost.ts'
import type { AudioApi, Ctx, System, UiApi } from '../core/types.ts'
import { onSettings, settings } from '../core/settings.ts'
import './ui.css'
import { valley } from '../core/valley.ts'
import { RILL } from '../gather/rill.ts'
import { heightAt, poi } from '../world/layout.ts'
import { Post } from './letters.ts'
import { openHomes } from '../house/homes.ts'
import { decor } from '../house/decorate.ts'
import { tuneLine } from './songpage.ts'
import { songs } from './audio/songs.ts'
import { byHouse, decorates, press, release, setupHomeward, updateHomeward } from './homeward.ts'
import { soundAt } from './audio/works.ts'
import { makeAudio, type AudioExtra } from './audio/index.ts'
import { bag } from './bag.ts'
import { padKeys } from './padkeys.ts'
import { Dialogue } from './dialogue.ts'
import { TEST } from './dom.ts'
import { fitZoom, Hud, padActive, padUsed } from './hud.ts'
import { journal } from './journal.ts'
import { defs } from './labels.ts'
import { focusables, moveFocus, panels } from './panels.ts'
import { openPause, openSettings, Title } from './screens.ts'
import { tick } from './viewer.ts'
import { devKeys, devSetup, devTick } from './dev/panel.ts'
export { saveWithWarning } from './screens.ts'
export { registerItemAction, registerPerson } from './registry.ts'
export { soundAt } from './audio/works.ts'

let hud: Hud, talk: Dialogue, title: Title, post: Post
export function createUi(ctx: Ctx): UiApi {
  defs(); const root = document.getElementById('ui')!; hud = new Hud(ctx, root); talk = new Dialogue(ctx, root); title = new Title(ctx, root); setupHomeward(ctx, root); post = new Post(ctx, root, id => journal.open('letters', id), () => hud.signing)
  onSettings(() => { fitZoom(root); document.documentElement.classList.toggle('calm', settings.reducedMotion); document.documentElement.classList.toggle('guide-light', settings.guide === 'light') }); addEventListener('resize', () => fitZoom(root))
  return {
    root, toast: (m, o) => hud.toast(m, o), banner: (t, s) => hud.banner(t, s), open: p => panels.open(ctx, root, p),
    close(id) { const was = panels.id; panels.close(id); if (was && !panels.id) ctx.audio.play('ui-close') },
    get openPanel() { return panels.id }, dialogue: (l, c, o) => talk.start(l, c, o), addMenu: m => hud.addMenu(m),
  }
}
let audio: AudioExtra
export function createAudio(ctx: Ctx): AudioApi { return audio = makeAudio(ctx) }

/** The element that currently owns arrow keys, Enter and the d-pad. */
const scope = () => panels.node ?? (talk.active ? talk.box : title.on ? document.querySelector('.title') : null)
function keys(ctx: Ctx) {
  // Capture phase: while something modal is up, navigation keys belong to it and never reach the game.
  addEventListener('keydown', e => {
    if (slide(e) || devKeys(e)) return
    if (e.code === 'KeyH' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) && (panels.id === 'homes' || !panels.id && (decor.on || !ctx.input.locked) && !document.querySelector('.shall.on:not(.glance)') /* that card has the H while it is up */)) { e.preventDefault(); e.stopImmediatePropagation(); if (panels.id === 'homes' || byHouse(ctx)) openHomes(ctx); else ctx.ui.toast('One moves house at home, by your own front door.', { icon: 'home' }); return }
    const s = scope(); if (!s) { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !ctx.input.locked && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) { if (e.code === 'KeyL') { e.preventDefault(); post.read(); return } if (e.code === 'KeyN') { post.next(); return } if (e.code === 'KeyT') { songs.skip(); return } } tools(e); return } const a = document.activeElement as HTMLElement | null, field = a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement, typing = field && a.type !== 'range'
    // the game does not hear keys pressed in a field, so leaving is seen to here
    if (e.code === 'Escape' && field && s.contains(a)) { e.preventDefault(); e.stopImmediatePropagation(); a.blur(); if (panels.id) ctx.ui.close(); return }
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.code]
    if (typing && e.code !== 'Tab') { e.stopImmediatePropagation(); if (d && d[1]) { e.preventDefault(); moveFocus(s, d[0], d[1]) } return }
    if (e.code === 'KeyL' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && panels.id === 'journal' && journal.tab === 'letters') { e.preventDefault(); e.stopImmediatePropagation(); ctx.ui.close('journal'); return } // the key that opened it
    if (panels.takes(e)) { e.preventDefault(); e.stopImmediatePropagation(); return }
    if (d) { e.preventDefault(); e.stopImmediatePropagation(); if (!(talk.active && !panels.node && !focusables(s).length)) moveFocus(s, d[0], d[1]) }
    else if (e.code === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); const l = focusables(s), i = l.indexOf(a!); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length]?.focus() }
    else if (['Enter', 'NumpadEnter', 'Space', 'KeyE'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && !(s === panels.node && performance.now() - panels.at < 400)) activate(s, a) }
  }, true)
  addEventListener('keyup', settle, true); addEventListener('focusout', settle, true)
}
/** A slider under the arrows: one step, ten with Shift, and it keeps going while held. It counts as let go when the key comes up. */
let slid: HTMLInputElement | null = null
function slide(e: KeyboardEvent) {
  const a = document.activeElement, d = e.code === 'ArrowLeft' ? -1 : e.code === 'ArrowRight' ? 1 : 0; if (!d || !(a instanceof HTMLInputElement) || a.type !== 'range') return false
  e.preventDefault(); e.stopImmediatePropagation(); const was = a.value; a.value = String(+a.value + d * (+a.step || 1) * (e.shiftKey ? 10 : 1)); if (a.value !== was) { slid = a; a.dispatchEvent(new Event('input', { bubbles: true })) } return true
}
function settle(e: Event) { if (!slid || e instanceof KeyboardEvent && !e.code.startsWith('Arrow')) return; const a = slid; slid = null; a.dispatchEvent(new Event('change', { bubbles: true })) }
/** Controls laid over the view rather than in a panel (decorating, the camera). The arrows still steer the view there, but Tab goes round the buttons and Enter presses one. */
function tools(e: KeyboardEvent) {
  const s = document.querySelector('.house-deco, .house-snapmode'); if (!s || e.ctrlKey || e.metaKey || e.altKey) return; const l = focusables(s), a = document.activeElement as HTMLElement, i = l.indexOf(a)
  if (e.code === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); const t = l[i < 0 ? (e.shiftKey ? l.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + l.length) % l.length]; t?.focus(); t?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }
  else if (i >= 0 && ['Enter', 'NumpadEnter', 'Space'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; a.click(); requestAnimationFrame(() => { if (!scope() && s.isConnected && !s.contains(document.activeElement)) { const n = focusables(s); (a.isConnected ? a : n.find(b => b.textContent === a.textContent) ?? n[Math.min(i, n.length - 1)])?.focus() } }) }
}
function activate(s: Element, a: HTMLElement | null) { if (talk.active && !panels.node && !(a?.classList.contains('opt'))) talk.advance(); else if (a && s.contains(a)) {
    // a panel that redraws itself throws away the button that was pressed: carry on from the same place
    const i = focusables(s).indexOf(a); a.click(); requestAnimationFrame(() => { if (!a.isConnected && scope() === s && !s.contains(document.activeElement)) { const l = focusables(s); (s.querySelector<HTMLElement>('[data-nopick]') && s instanceof HTMLElement ? s : l[Math.min(i, l.length - 1)])?.focus() } })
  }
}
const padWas: boolean[] = [], padNew = new Set<number>(); let padRep = 0
const padTap = (i: number) => padNew.has(i); let shoulder = -1, /** this frame's press has just closed the camera or the like, and is used up */ left = false
function pad(ctx: Ctx, dt: number) {
  const g = navigator.getGamepads?.().find(p => p?.connected); left = padKeys(g ?? undefined, ctx.renderer.domElement, dt, !!scope()); if (!g) return
  const b = (i: number) => !!g.buttons[i]?.pressed, hit = (i: number) => b(i) && !padWas[i], s = scope()
  if (g.buttons.some(x => x.pressed) || g.axes.some(x => Math.abs(x) > 0.5)) padUsed()
  if (s) {
    const dx = b(14) || g.axes[0] < -0.6 ? -1 : b(15) || g.axes[0] > 0.6 ? 1 : 0, dy = b(12) || g.axes[1] < -0.6 ? -1 : b(13) || g.axes[1] > 0.6 ? 1 : 0, a = document.activeElement as HTMLElement
    if (dx || dy) { if ((padRep -= dt) <= 0) { padRep = padRep < -0.5 ? 0.35 : 0.14; if (dx && a instanceof HTMLInputElement && a.type === 'range') { dx > 0 ? a.stepUp() : a.stepDown(); a.dispatchEvent(new Event('input')); a.dispatchEvent(new Event('change')) } else moveFocus(s, dx, dy) } } else padRep = -1
    if (hit(0) && !panels.takes(new KeyboardEvent('keydown', { code: 'Space' }))) activate(s, a)
    for (const [i, d] of [[4, -1], [5, 1]] as const) if (hit(i)) { const t = [...s.querySelectorAll<HTMLElement>('.tabs > button')], k = t.findIndex(x => x.getAttribute('aria-selected') === 'true'); t[(k + d + t.length) % t.length]?.click() }
    const sc = s.querySelector('.scroll') ?? s.querySelector('.panel-body'); if (sc && Math.abs(g.axes[3] ?? 0) > 0.2) sc.scrollTop += g.axes[3] * 900 * dt
  }
  padNew.clear(); g.buttons.forEach((x, i) => { if (x.pressed && !padWas[i]) padNew.add(i); padWas[i] = x.pressed })
}
export const uiSystems: System[] = [{
  name: 'ui',
  setup(ctx) {
    journal.setup(ctx); bag.setup(ctx); keys(ctx); ctx.events.on('item:add', d => audio.collect(d.from))
    // every button gives a little under the paw
    document.getElementById('ui')!.addEventListener('pointerover', e => { const b = (e.target as Element).closest('button'); if (b && e.pointerType === 'mouse' && !b.contains(e.relatedTarget as Node | null) && !(b as HTMLButtonElement).disabled) audio.play('ui-hover', { volume: 0.5 }) })
    ctx.ui.addMenu({ id: 'bag', label: 'Bag', key: 'I', icon: 'bag', onClick: () => bag.open() }); ctx.ui.addMenu({ id: 'letters', label: 'Letters', key: 'L', icon: 'letter', onClick: () => post.read() }); ctx.ui.addMenu({ id: 'journal', label: 'Field notes', key: 'J', icon: 'journal', onClick: () => journal.open() }); ctx.ui.addMenu({ id: 'homes', label: 'Move house', key: 'H', icon: 'homes', onClick: () => openHomes(ctx) }); ctx.ui.addMenu({ id: 'pause', label: 'Pause', key: 'Esc', icon: 'gear', onClick: () => openPause(ctx) })
    const q = new URLSearchParams(location.search); let begin = false; try { begin = !!sessionStorage.getItem('mosswick-begin'); sessionStorage.removeItem('mosswick-begin') } catch { /* ignore */ } begin ||= !!back?.begin
    if (q.has('title') || (!TEST && !begin && !settings.dev && !q.has('play'))) title.show()
    if (settings.dev) devSetup(ctx)
    // what already stands where it will stay; whoever builds a wheel, a fountain or another channel adds it with soundAt
    soundAt('channel', [0, 0.25, 0.5, 0.75, 1].map(k => { const x = RILL.x0 + (RILL.x1 - RILL.x0) * k; return [x, heightAt(x, RILL.z), RILL.z] as const }), () => valley.has('wheel')); const mill = poi('windmill'); soundAt('mill', [[mill.x, 20, mill.z]], () => valley.has('mill'))
    ;(window as any).__ui = { post, hud, talk, title, bag, journal, openPause: () => openPause(ctx), openSettings: () => openSettings(ctx) }
  },
  update(ctx, dt) {
    const I = ctx.input; pad(ctx, dt)
    if (I.pressed('cancel') && !left) { if (talk.active && !panels.id) { if (!talk.leave()) talk.skip() } else if (panels.id) ctx.ui.close(); else if (held.end) held.end(); else if (!I.locked && !title.on) openPause(ctx) }
    const free = !talk.active && !title.on && (!I.locked || !!panels.id)
    if (free) for (const [a, id, open] of [['inventory', 'bag', bag.open], ['journal', 'journal', journal.open]] as const) if (I.pressed(a)) { if (panels.id === id) ctx.ui.close(id); else { hud.markUsed(id); open() } }
    // letters, and the next thing to do; on a gamepad the left shoulder
    // tapped: the next lead. Held: home
    if (free && !panels.id && padTap(4)) { shoulder = 0; press('pad') } if (shoulder >= 0) { shoulder += dt; if (!padWas[4]) { const home = decorates(ctx); release('pad', home); if (!home && shoulder < 0.4 && free && !panels.id) post.next(); shoulder = -1 } }
    updateHomeward(dt); tuneLine(ctx, dt); journal.lands(dt)
    talk.update(dt); hud.update(dt); post.update(dt, padActive() ? { read: 'Up', next: decorates(ctx) ? '' : 'LB' } : { read: 'L', next: 'N' }); tick(dt); title.update(dt); devTick(dt); audio.update(ctx, dt)
  },
},
// Must stay last: clears one-frame key presses.
{ name: 'input-end', update(ctx) { (ctx.input as any).endFrame?.() } }]
