/**
 * The developer panel (Settings, Developer mode; G in the game). It is drawn from `devEntries` and from entries.ts, keeps out of the way of
 * the game (it never locks movement and is not a page), and collects a verdict on whatever was last tried.
 */
import type { Ctx, ItemDef } from '../../core/types.ts'
import { DEV_GROUPS, devEntries, devMove } from '../../core/dev.ts'
import { store } from '../../core/store.ts'
import { btn, el, esc, TEST } from '../dom.ts'
import { uiIcon } from '../icons.ts'
import { catName, lazyIcon } from '../journal.ts'
import { focusables, moveFocus } from '../panels.ts'
import { again, build, clear, clockText, everything, goTo, mapGo, rich, setDay, setHour, wipe, type Entry, moreLeads } from './entries.ts'
import './dev.css'

const GROUPS = ['Try it', ...DEV_GROUPS] as const, NOTES = 'mosswick-dev-notes'
interface Note { v: -1 | 0 | 1; note: string; at: string; err?: string }
let ctx: Ctx, root: HTMLElement | null = null, body: HTMLElement, foot: HTMLElement, find: HTMLInputElement, head: HTMLElement, own: Entry[] = [], group: string = 'Try it', last: { e: Entry; a: string } | null = null, strip = false, amount = 1, cat = 'gem', slow = 0, fps = 0, frames = 0, since = 0, rate = 1
const notes: Record<string, Note> = {}, errors = new Map<string, string>(), key = (e: Entry) => `${e.group}: ${e.label}`
const live: (() => void)[] = [] // lines on show that follow the game
/** What a stream registers itself stands before ours of the same name. */
const all = (): Entry[] => { const l = devEntries as Entry[], has = new Set(l.map(e => key(e).toLowerCase())); return [...l, ...own.filter(e => !has.has(key(e).toLowerCase()))] }
const thumb = (up: boolean) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"${up ? '' : ' style="rotate:180deg"'}><path d="M2 10h4v11H2zM8 21V10l4-8c2 0 3 1.400 2.600 3.400L14 9h6c1.500 0 2.300 1.200 2 2.600l-1.800 7.800c-.3 1-1 1.600-2.200 1.600z"/></svg>`
const place = () => { const p = ctx.player.position; return `${ctx.space.id} ${p.x.toFixed(1)}, ${p.z.toFixed(1)}` }
const saveNotes = () => store.set(NOTES, JSON.stringify(notes))
const noteOf = (e: Entry) => notes[key(e)] ??= { v: 0, note: '', at: '' }

// ---------------------------------------------------------------- doing things
export async function run(e: Entry, a: string) {
  last = { e, a }; errors.delete(key(e)); if (matchMedia('(max-width: 640px), (max-height: 480px)').matches && group !== 'Bag') fold(true)
  try { await e.actions[a](ctx) } catch (x) { const m = (x as Error)?.message ?? String(x); errors.set(key(e), m); console.warn('[dev]', key(e), a, x); noteOf(e).err = m; saveNotes() }
  const n = notes[key(e)]; if (n) n.at = `day ${ctx.clock.day}, ${clockText(ctx.clock.hour)}, ${place()}`; refresh(); footer(); return !errors.has(key(e))
}
const refresh = () => { for (const f of live) f() }

// ---------------------------------------------------------------- drawing
function row(e: Entry) {
  const r = el('div', 'dv-row' + (Object.keys(e.actions).length === 1 ? ' one' : '')), names = Object.keys(e.actions), t = el('div', 'dv-t', `<b>${esc(e.label)}</b>`), s = el('small'), b = el('div', 'dv-b' + (names.length > 4 ? ' many' : '')); t.append(s); r.append(t, b)
  names.forEach(a => { const x = btn(esc(a), () => { ctx.audio.play('ui-click'); void run(e, a) }, 'dv-do'); x.setAttribute('aria-label', `${e.label}: ${a}`); b.append(x) })
  const f = () => { let q = ''; try { q = e.state?.() ?? '' } catch (x) { q = `? ${(x as Error).message}` } const er = errors.get(key(e)), n = notes[key(e)]; s.textContent = er ? `Failed: ${er}` : q; s.classList.toggle('bad', !!er); s.hidden = !s.textContent; r.dataset.v = String(n?.v ?? 0) }
  f(); live.push(f); return r
}
function range(label: string, min: number, max: number, step: number, get: () => number, set: (v: number) => void, fmt: (v: number) => string) {
  const w = el('label', 'dv-range', `<span>${label}</span>`), i = el('input', 'slider'), o = el('output', 'num'); i.type = 'range'; i.min = String(min); i.max = String(max); i.step = String(step); i.setAttribute('aria-label', label); let held = false
  const f = () => { if (!held) i.value = String(get()); o.textContent = fmt(+i.value); i.style.setProperty('--p', `${(+i.value - min) / (max - min) * 100}%`) }; f(); live.push(f)
  i.oninput = () => { held = true; set(+i.value); f() }; i.onchange = () => { held = false; set(+i.value); refresh() }; w.append(i, o); return w
}
const seg = (l: [string, () => boolean, () => void][]) => { const s = el('div', 'dv-seg'); for (const [t, on, go] of l) { const b = btn(t, () => { ctx.audio.play('ui-click'); go(); refresh() }, 'dv-do'), f = () => b.setAttribute('aria-pressed', String(on())); f(); live.push(f); s.append(b) } return s }
function time() {
  const w = el('div', 'dv-card'), D = 24 * 60; w.append(range('Hour', 0, 23.95, 0.05, () => ctx.clock.hour, setHour, clockText))
  const speed = (v: number) => () => { rate = v; ctx.clock.dayLength = v ? D / v : Infinity }
  w.append(seg([['Stop', () => rate === 0, speed(0)], ['As usual', () => rate === 1, speed(1)], ['x 20', () => rate === 20, speed(20)], ['x 200', () => rate === 200, speed(200)]]))
  const d = el('div', 'dv-seg'), o = el('b', 'num'), f = () => { o.textContent = `Day ${ctx.clock.day}` }; f(); live.push(f); d.append(o, btn('One back', () => { setDay(ctx.clock.day - 1); refresh() }, 'dv-do'), btn('Next day', () => { setDay(ctx.clock.day + 1); refresh() }, 'dv-do'), btn('A week on', () => { setDay(ctx.clock.day + 7); refresh() }, 'dv-do')); w.append(d); return w
}
function item(d: ItemDef) {
  const b = btn(`<img alt="" width="56" height="56"><i class="num"></i>`, () => { ctx.inventory.add(d.id, amount); ctx.audio.play('ui-click'); f() }, 'dv-item'), f = () => { const n = ctx.inventory.count(d.id); b.lastElementChild!.textContent = n ? String(n) : '' }; b.title = d.name; b.setAttribute('aria-label', d.name); lazyIcon(b.firstChild as HTMLImageElement, d.id); f(); live.push(f); return b
}
const things = () => ctx.items.list().filter(d => !d.id.startsWith('jw_'))
function bagTools() { const w = el('div', 'dv-card'); w.append(seg(([1, 10, 99] as const).map(n => [`x ${n}`, () => amount === n, () => { amount = n }]))); const m = el('div', 'dv-seg'), p = el('b', 'num'), f = () => { p.textContent = `${ctx.inventory.petals} petals` }; f(); live.push(f); m.append(p, btn('+ 100', () => { rich(100); refresh() }, 'dv-do'), btn('+ 5000', () => { rich(5000); refresh() }, 'dv-do'), btn('None', () => { rich(-ctx.inventory.petals); refresh() }, 'dv-do')); w.append(m)
  const q = el('div', 'dv-seg'); q.append(btn('One of everything', () => { everything(1); refresh() }, 'dv-do'), btn('Empty the bag', () => { for (const i of ctx.inventory.all()) ctx.inventory.remove(i.id, i.n); refresh() }, 'dv-do')); w.append(q); return w }
function bag() {
  const w = el('div'), cats = [...new Set(things().map(d => d.category as string))], g = el('div', 'dv-items'), draw = () => g.replaceChildren(...things().filter(d => d.category === cat).map(item)); if (!cats.includes(cat)) cat = cats[0]
  w.append(bagTools(), seg(cats.map(c => [catName(c), () => cat === c, () => { cat = c; draw() }])), g); draw(); return w
}
function checks() {
  const w = el('div', 'dv-card'), t = el('pre', 'num'), f = () => { t.textContent = report().trim() }; f(); live.push(f); w.append(t, btn('Copy this', () => { void copy(report()) }, 'dv-do')); return w
}
export function report() {
  const r = ctx.renderer.info.render, c = ctx.renderer.domElement, gl = ctx.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info')
  return `${fps ? fps.toFixed(0) : '..'} frames a second, ${ctx.quality} quality, ${c.width} x ${c.height}\n${(r.triangles / 1e6).toFixed(2)} million triangles, ${r.calls} draws\n${place()}, height ${ctx.player.position.y.toFixed(1)}, facing ${(ctx.player.yaw * 57.3).toFixed(0)}\nday ${ctx.clock.day}, ${clockText(ctx.clock.hour)}\n${gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)}\n`
}
/** "day 9" and "21:30" are understood too. */
function typed(q: string): Entry[] {
  const out: Entry[] = [], d = q.match(/^day (\d{1,3})$/), h = q.match(/^(\d{1,2})(?::(\d\d))?$/), p = q.match(/^(-?\d+(?:\.\d+)?)[ ,]+(-?\d+(?:\.\d+)?)$/)
  if (d) out.push({ group: 'Time', label: `Day ${+d[1]}`, state: () => `Now day ${ctx.clock.day}`, actions: { Go: () => setDay(+d[1]) } })
  if (h && +h[1] < 24) out.push({ group: 'Time', label: clockText(+h[1] + +(h[2] ?? 0) / 60), actions: { Set: () => setHour(+h[1] + +(h[2] ?? 0) / 60) } })
  if (p) out.push({ group: 'Go', label: `${+p[1]}, ${+p[2]}`, actions: { Go: () => goTo(+p[1], +p[2]) } }); return out
}
export function draw() {
  if (!root) return; live.length = 0; const q = find.value.trim().toLowerCase(); body.replaceChildren(); root.querySelectorAll('.dv-tabs button').forEach(b => b.setAttribute('aria-pressed', String(!q && b.textContent === group)))
  if (q) {
    const w = q.split(/\s+/), hit = (s: string) => { const t = s.toLowerCase(); return w.every(x => t.includes(x)) }, l = [...typed(q), ...all().filter(e => hit(`${e.group} ${e.label} ${e.find ?? ''} ${Object.keys(e.actions).join(' ')}`))].slice(0, 60), it = things().filter(d => hit(`${d.name} ${d.category} ${d.id}`)).slice(0, 40)
    l.sort((a, b) => +!a.label.toLowerCase().includes(q) - +!b.label.toLowerCase().includes(q)); const gs = [...new Set(l.map(e => e.group))]; l.sort((a, b) => gs.indexOf(a.group) - gs.indexOf(b.group)); let g = ''; for (const e of l) { if (e.group !== g) body.append(el('h4', '', esc(g = e.group))); body.append(row(e)) }
    if (it.length) { const g = el('div', 'dv-items'); g.append(...it.map(item)); body.append(el('h4', '', `For the bag, x ${amount}`), g) } if (!l.length && !it.length) body.append(el('p', '', 'Nothing by that name.'))
  } else { if (group === 'Time') body.append(time()); if (group === 'Bag') body.append(bag()); if (group === 'Checks') body.append(checks(), verdicts()); const l = all().filter(e => e.group === group); body.append(...l.map(row)); if (group === 'Try it') body.append(el('p', 'dv-help', 'Try something, then say below whether it works. Your verdicts are kept, and can be copied out from here or from Checks.')) }
  body.scrollTop = 0
}
function footer() {
  foot.replaceChildren(); const said = Object.values(notes).filter(n => n.v || n.note || n.err).length
  if (last) {
    const { e, a } = last, n = notes[key(e)], v = (k: 1 | -1) => { const b = btn(thumb(k > 0), () => { const m = noteOf(e); m.v = m.v === k ? 0 : k; m.at ||= `day ${ctx.clock.day}, ${clockText(ctx.clock.hour)}, ${place()}`; saveNotes(); refresh(); footer() }, `dv-v ${k > 0 ? 'up' : 'down'}`); b.setAttribute('aria-label', k > 0 ? 'This works well' : 'This does not work'); b.setAttribute('aria-pressed', String(n?.v === k)); return b }
    const t = el('div', 'dv-last'), r = btn(uiIcon('rotate'), () => { void run(e, a) }, 'dv-v'); r.setAttribute('aria-label', `Again: ${e.label}, ${a}`); t.append(el('b', '', esc(e.label)), r, v(1), v(-1)); foot.classList.toggle('said', !!n?.v); const i = el('input', 'dv-note'); i.placeholder = 'One line about it'; i.value = n?.note ?? ''; i.maxLength = 200; i.setAttribute('aria-label', `A note on ${e.label}`); i.onchange = () => { noteOf(e).note = i.value.trim(); saveNotes() }; foot.append(t, i)
  } else foot.append(el('p', 'dv-help', 'Nothing tried yet.'))
  if (said) foot.append(btn(`Copy my notes (${said})`, () => { void copy(verdictText()) }, 'dv-do dv-copy'))
}
const line = ([k, n]: [string, Note]) => `- ${k}${n.note ? `. ${n.note}` : ''}${n.err ? ` [failed: ${n.err}]` : ''}${n.at ? ` (${n.at})` : ''}`
export function verdictText() {
  const l = Object.entries(notes).filter(([, n]) => n.v || n.note || n.err), of = (v: number) => l.filter(([, n]) => n.v === v), part = (t: string, v: number) => of(v).length ? `\n${t}\n${of(v).map(line).join('\n')}\n` : ''
  return `Mosswick, what works and what does not: ${of(1).length} good, ${of(-1).length} not\n${part('DOES NOT WORK', -1)}${part('WORKS WELL', 1)}${part('ONLY NOTED', 0)}\n${report()}`
}
function verdicts() {
  const w = el('div', 'dv-card'), t = el('b'), f = () => { const l = Object.values(notes); t.textContent = `${l.filter(n => n.v > 0).length} good, ${l.filter(n => n.v < 0).length} not` }; f(); live.push(f); const c = btn('Forget my notes', () => { if (!c.dataset.sure) { c.dataset.sure = '1'; c.textContent = 'Really forget them?'; return } for (const k in notes) delete notes[k]; saveNotes(); draw(); footer() }, 'dv-do'), s = el('div', 'dv-seg'); s.append(t, btn('Copy my notes', () => { void copy(verdictText()) }, 'dv-do'), c); w.append(s); return w
}
/** To the clipboard; where that is not allowed, a box with the words already selected. */
async function copy(s: string) {
  try { if ((document as any).featurePolicy?.allowsFeature('clipboard-write') === false) throw 0; await navigator.clipboard.writeText(s); ctx.ui.toast('Copied. Paste it anywhere.', { icon: 'check' }); return } catch { /* not in this page */ }
  root!.querySelector('.dv-out')?.remove(); const w = el('div', 'dv-out'), t = el('textarea'); t.value = s; t.readOnly = true; w.append(el('p', '', 'This page may not copy by itself. It is selected: press Ctrl or Cmd and C.'), t, btn('Done', () => w.remove(), 'dv-do')); root!.append(w); t.focus(); t.select(); try { if (document.execCommand('copy')) { w.remove(); ctx.ui.toast('Copied. Paste it anywhere.', { icon: 'check' }) } } catch { /* by hand, then */ }
}

// ---------------------------------------------------------------- opening, folding, keys
export function show(on = !root) {
  if (!on) { root?.remove(); root = null; live.length = 0; document.documentElement.classList.remove('dev-on'); return } if (root) return
  root = el('aside', 'dev'); root.setAttribute('aria-label', 'Developer panel'); head = el('div', 'dv-head'); const say = el('span', 'num'), f = btn(uiIcon('minus'), () => fold(), 'dv-v dv-fold'), x = btn(uiIcon('close'), () => show(false), 'dv-v'); f.setAttribute('aria-label', 'Narrow or full'); x.setAttribute('aria-label', 'Close, or G'); head.append(say, f, x)
  find = el('input', 'dv-find'); find.type = 'search'; find.placeholder = 'Find anything: jade, kitchen, day 9'; find.setAttribute('aria-label', 'Find anything'); find.oninput = draw
  const tabs = el('div', 'dv-tabs'); for (const g of GROUPS) tabs.append(btn(g, () => { group = g; find.value = ''; ctx.audio.play('ui-click'); draw() }, '')); body = el('div', 'dv-body'); foot = el('div', 'dv-foot'); root.append(head, find, tabs, body, foot)
  // pressed with the mouse, a button does not keep the keys: Space goes on being a jump
  root.addEventListener('mousedown', e => { if ((e.target as Element).closest('button')) e.preventDefault() }); for (const t of ['wheel', 'pointerdown'] as const) root.addEventListener(t, e => e.stopPropagation())
  ctx.ui.root.append(root); document.documentElement.classList.add('dev-on'); fold(strip); headline(); draw(); footer()
}
/** Folded by itself while a page, a talk or the decorating tools are up, and unfolded after, unless you said otherwise meanwhile. */
let tucked = false
const busy = () => !!ctx.ui.openPanel || document.documentElement.classList.contains('talking') || !!document.querySelector('.house-deco')
function tuck() { const b = busy(); if (b === tucked) return; tucked = b; if (b && !strip) { fold(true); selfFolded = true } else if (!b && selfFolded) fold(false) }
let selfFolded = false
function fold(on = !strip) { strip = on; selfFolded = false; if (!root) return; root.classList.toggle('strip', on); root.querySelector('.dv-fold')!.innerHTML = uiIcon(on ? 'plus' : 'minus') }
const headline = () => { head.firstElementChild!.textContent = `Day ${ctx.clock.day}, ${clockText(ctx.clock.hour)}${fps ? `, ${fps.toFixed(0)} fps` : ''}` }
const typing = (a: Element | null) => a instanceof HTMLInputElement && a.type !== 'range' || a instanceof HTMLTextAreaElement
/** G opens and closes it, / goes to the search box. While the panel has the keys, the arrows and Enter are for it alone. */
export function devKeys(e: KeyboardEvent) {
  if (!ctx) return false; const a = document.activeElement as HTMLElement, mine = !!root && root.contains(a), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); return true }
  if (!mine) {
    if (typing(a) || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return false
    if (e.code === 'KeyG') { if (root && document.pointerLockElement) document.exitPointerLock(); else { if (!root) document.exitPointerLock?.(); show() } return eat() }
    if (e.key === '/' && root) { fold(false); find.focus(); find.select(); return eat() } return false
  }
  if (e.code === 'Escape') { a.blur(); return eat() } const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.code]
  if (d && !(typing(a) && d[0])) { if (a === find && d[1] > 0) (body.querySelector('button') as HTMLElement | null)?.focus(); else moveFocus(root!, d[0], d[1]); return eat() }
  if (e.code === 'Tab') { const l = focusables(root!), i = l.indexOf(a); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length]?.focus(); return eat() }
  if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (a === find) { (body.querySelector('button') as HTMLElement | null)?.click(); a.blur() } else if (typing(a)) a.blur(); else a.click(); return eat() }
  if (typing(a)) { e.stopImmediatePropagation(); return true } if (e.code === 'Space') { a.click(); return eat() } if (e.code === 'KeyG') { show(false); return eat() } a.blur(); return false
}
export function devSetup(c: Ctx) {
  ctx = c; try { Object.assign(notes, JSON.parse(store.get(NOTES) ?? '{}')) } catch { /* start again */ } own = build(c); devMove.map = mapGo
  c.ui.addMenu({ id: 'dev', label: 'Developer', key: 'G', icon: 'eye', onClick: () => show() })
  ;(window as any).__dev = { all, run, show, draw, notes, errors, report, verdictText, again, wipe, clear, find: (q: string) => { find.value = q; draw() }, tab: (g: string) => { group = g; find.value = ''; draw() }, fold }
  if (!TEST) setTimeout(() => show(true), 700)
}
export function devTick(_dt: number) {
  if (!ctx || !root) return; tuck(); frames++; const t = performance.now(); if (t - since > 1000) { fps = since && t - since < 5000 ? frames * 1000 / (t - since) : 0; frames = 0; since = t } if (t - slow > 500) { slow = t; moreLeads(); headline(); if (!strip && !body.contains(document.activeElement)) refresh() }
}
