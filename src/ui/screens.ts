/** Title over the living valley, pause, settings, controls. */
import { byHouse } from './homeward.ts'
import { openHomes } from '../house/homes.ts'
import { howOften } from './songpage.ts'
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { REAL_SAVE, SAVE_KEY } from '../core/save.ts'
import { store } from '../core/store.ts'
import { DEV_SAVE } from '../core/dev.ts'
import { DEFAULT_SETTINGS, onSettings, setSettings, settings, type Settings } from '../core/settings.ts'
import { heightAt, POIS } from '../world/layout.ts'
import { speciesDef } from '../critters/species.ts'
import { WARDROBE } from '../critters/wear.ts'
import { btn, cap, el, esc, touch, dated } from './dom.ts'
import { padActive } from './hud.ts'
import { CREDITS, type Credit } from './audio/credits.ts'
import { journal } from './journal.ts'
import { uiIcon } from './icons.ts'
import { labelArt } from './labels.ts'
import { panels } from './panels.ts'
const KEY = SAVE_KEY, hasSave = () => !!store.get(KEY)
const nosave = () => { (window as any).__nosave = true }
/** The wordmark: the i in wick is a wick. */
export const logo = () => `<span class="logo" role="img" aria-label="Mosswick"><span aria-hidden="true">Mossw</span><span class="wick" aria-hidden="true">ı<svg viewBox="0 0 24 34"><path d="M12 0c1 7 9 11 9 20a9 9 0 0 1-18 1C3 15 6.500 13 8 9c1 2 1.500 3 2.500 3.500C12 9 11 4 12 0z"/><path class="in" d="M12 15c.8 3 4 4.500 4 8a4 4 0 0 1-8 0c0-3 3-4.500 4-8z"/></svg></span><span aria-hidden="true">ck</span></span>`
export class Title {
  on = false; private e: HTMLElement | null = null; private t = 0; private unlock: (() => void) | null = null; private p = new THREE.Vector3(); private a = new THREE.Vector3(); private leave = 0; private fresh = false; private hour = 9.5
  constructor(private ctx: Ctx, private root: HTMLElement) {}
  show() {
    this.on = true; this.t = 0; this.ctx.clock.paused = true; this.fresh = !hasSave() || new URLSearchParams(location.search).has('fresh'); if (this.fresh) { this.hour = this.ctx.clock.hour; this.ctx.clock.hour = 18.4; nosave() } this.unlock = this.ctx.input.lock('title'); document.documentElement.classList.add('at-title')
    const e = this.e = el('div', 'title', `<div class="box"><div class="pic">${labelArt('hero')}</div><div class="in">${logo()}<p>A small house in a large valley</p></div></div>`), menu = el('div', 'title-menu list'), saved = hasSave() && !new URLSearchParams(location.search).has('fresh')
    if (saved) menu.append(btn('Continue', () => this.begin(), 'li'))
    const ng = btn('New game', () => { if (!saved) return this.begin(); if (ng.dataset.sure) { nosave(); this.ctx.save.clear(); store.remove('mosswick-hints'); try { sessionStorage.setItem('mosswick-begin', '1') } catch { /* ignore */ } location.reload() } else { ng.dataset.sure = '1'; ng.textContent = 'Start over? The old valley goes.'; setTimeout(() => { delete ng.dataset.sure; ng.textContent = 'New game' }, 5000) } }, 'li')
    menu.append(ng, btn('Settings', () => openSettings(this.ctx), 'li')); e.querySelector('.in')!.append(menu); this.root.append(e)
    setTimeout(() => menu.querySelector('button')?.focus({ preventScroll: true }), 60)
  }
  begin() {
    if (!this.on) return; const c = this.ctx; c.clock.paused = false
    // a fade, not a flight: somebody who left off at the springs would be thrown 150 m through the trees in two seconds
    const first = this.fresh, p = c.player.position; if (first || settings.calmCamera || settings.reducedMotion || c.space.id !== 'world' || Math.hypot(p.x - 3, p.z - 92.5) > 30) {
      this.fresh = false; if (first) (window as any).__nosave = false; const f = document.getElementById('fade')!; f.classList.add('on'); this.close(); this.on = true
      setTimeout(() => { if (first) c.clock.hour = this.hour; this.on = false; this.leave = 0; setTimeout(() => { f.classList.remove('on'); this.unlock?.() }, 500) }, 420); return
    }
    this.on = false; this.leave = 1; this.unlock?.(); this.close()
  }
  private close() { this.ctx.audio.play('ui-open'); const e = this.e!; e.classList.add('out'); e.inert = true; setTimeout(() => e.remove(), 900); document.documentElement.classList.remove('at-title'); (document.activeElement as HTMLElement)?.blur?.() }
  /** Runs after the player camera, so it has the last word. Eases back to the player when leaving. */
  update(dt: number) {
    if (!this.on && this.leave <= 0) return; this.t += settings.reducedMotion ? 0 : dt; if (!this.on) this.leave = Math.max(0, this.leave - dt / (settings.reducedMotion ? 0.01 : 2.4))
    const c = this.ctx.cam.camera, u = this.t * 0.02, x = 3 + Math.sin(u * 3) * 2.6, z = 92.5 + Math.cos(u * 2) * 1.4, k = this.on ? 1 : this.leave * this.leave * (3 - 2 * this.leave)
    this.p.set(x, Math.max(heightAt(x, z), heightAt(x - 4, z - 6)) + 4, z); this.a.set(-18.5, 10.2, 58)
    if (k >= 1) { c.position.copy(this.p); c.lookAt(this.a) } else { const q = c.quaternion.clone(), f = c.position.clone(); c.position.copy(this.p); c.lookAt(this.a); c.position.lerp(f, 1 - k); c.quaternion.slerp(q, 1 - k) }
    c.updateMatrixWorld()
  }
}
function row(label: string, note: string, ctl: HTMLElement) { const r = el('label', 'set', `<span class="grow"><b>${label}</b>${note ? `<small class="soft">${note}</small>` : ''}</span>`); r.append(ctl); return r }
function slider(k: keyof Settings, min: number, max: number, step: number, fmt: (v: number) => string) {
  const w = el('div', 'row sl'), i = el('input', 'slider'), o = el('span', 'num'); i.type = 'range'; i.min = String(min); i.max = String(max); i.step = String(step); i.value = String(settings[k])
  const p = () => { i.style.setProperty('--p', `${(+i.value - min) / (max - min) * 100}%`); o.textContent = fmt(+i.value) }; p(); i.oninput = () => { p(); if (k !== 'textScale') setSettings({ [k]: +i.value }) }; if (k === 'textScale') i.onchange = () => setSettings({ textScale: +i.value }); w.append(i, o); return w
}
function toggle(k: 'invertY' | 'calmCamera' | 'reducedMotion' | 'hints' | 'easyFishing' | 'fps') { const b = el('button', 'switch'); b.type = 'button'; b.setAttribute('aria-pressed', String(settings[k])); b.onclick = e => { e.preventDefault(); setSettings({ [k]: !settings[k] }); b.setAttribute('aria-pressed', String(settings[k])) }; return b }
// The dusk scene behind a first-time title is not a game to save.
export function saveWithWarning(ctx: Ctx) {
  if ((window as any).__nosave || ctx.save.write()) return true
  ctx.ui.toast('Could not save. Keep this tab open, check browser storage and try again.', { kind: 'warn' })
  return false
}
function saveAndLeave(ctx: Ctx) {
  if (!saveWithWarning(ctx)) return
  nosave(); location.reload()
}
/** Into developer mode, out of it, or round again. Each side keeps its own save, so nothing done in one is seen in the other. */
export function switchDev(ctx: Ctx, on: boolean, from: 'copy' | 'fresh' | '' = '') {
  if (!saveWithWarning(ctx)) return
  if (from === 'copy') {
    const s = store.get(REAL_SAVE)
    if (s && !store.set(DEV_SAVE, s)) { ctx.ui.toast('Could not copy the save. Check browser storage and try again.', { kind: 'warn' }); return }
    if (!s) store.remove(DEV_SAVE)
  } else if (from === 'fresh') store.remove(DEV_SAVE)
  setSettings({ dev: on }); nosave(); try { sessionStorage.setItem('mosswick-begin', '1') } catch { /* the title it is */ } location.reload()
}
/** Who made what we did not make ourselves. The audio stream keeps its own list. */
const MADE: Credit[] = [{ what: 'Alegreya Sans', by: 'The Alegreya Sans Project Authors', licence: 'SIL Open Font License 1.1', link: 'https://github.com/huertatipografica/Alegreya-Sans', group: 'Letters' }, { what: 'Dela Gothic One', by: 'The Dela Gothic Project Authors', licence: 'SIL Open Font License 1.1', link: 'https://github.com/syakuzen/DelaGothic', group: 'Letters' }, { what: 'La Belle Aurore', by: 'Kimberly Geswein', licence: 'SIL Open Font License 1.1', link: 'https://fonts.google.com/specimen/La+Belle+Aurore', group: 'Letters' }, { what: 'three.js', by: 'three.js authors', licence: 'MIT', link: 'https://threejs.org', group: 'Drawing' }]
export function openCredits(ctx: Ctx, back?: () => void) {
  const e = el('div', 'credits'), l = [...CREDITS, ...MADE]; e.append(el('p', '', 'Things other people made, and let us use. Thank you.'))
  for (const g of new Set(l.map(c => c.group))) { e.append(el('h3', 'h2 sect', `<span>${esc(g)}</span>`)); for (const c of l.filter(c => c.group === g)) e.append(el('p', 'credit', `<b>${c.link ? `<a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.what)}</a>` : esc(c.what)}</b><span>${esc(c.by)}</span><small class="soft">${esc(c.licence)}${c.changed ? `. ${esc(c.changed)}` : ''}</small>`)) }
  const f = el('div', 'row foot pin'); f.append(el('span', 'grow'), btn('Done', () => ctx.ui.close(), 'btn main')); e.append(f); ctx.ui.open({ id: 'credits', title: 'Credits', element: e, width: 'narrow', side: 'right', onClose: () => { if (back) setTimeout(() => { if (!panels.id) back() }); letGo(ctx) } })
}
/** Time waits for as long as the pause page, or a page reached from it, is up, and runs on once none of them is: whichever way one leaves. */
let held = false; const WAITS = ['pause', 'settings', 'controls', 'credits']
const letGo = (ctx: Ctx) => { setTimeout(() => { if (held && !WAITS.includes(panels.id ?? '')) { held = false; ctx.clock.paused = false } }) }
function devRow(ctx: Ctx) {
  const w = el('div', 'dev-set'), sw = el('button', 'switch'), ask = el('div', 'reload'); sw.type = 'button'; sw.setAttribute('aria-pressed', String(settings.dev))
  const starts = () => { ask.replaceChildren(el('span', 'soft grow', 'It opens in a save of its own. Your game waits exactly as you leave it.')); const real = !!store.get(REAL_SAVE) || !settings.dev; if (store.get(DEV_SAVE) && !settings.dev) ask.append(btn('Carry on testing', () => switchDev(ctx, true), 'btn small main')); if (real) ask.append(btn('A copy of my game', () => switchDev(ctx, true, 'copy'), 'btn small')); ask.append(btn('Start fresh', () => switchDev(ctx, true, 'fresh'), 'btn small')) }
  sw.onclick = e => { e.preventDefault(); ctx.audio.play('ui-click'); if (settings.dev) { switchDev(ctx, false); return } const open = sw.getAttribute('aria-pressed') !== 'true'; sw.setAttribute('aria-pressed', String(open)); if (open) { starts(); ask.scrollIntoView({ block: 'nearest' }) } else ask.replaceChildren() }
  if (settings.dev) starts(); w.append(row('Developer mode', settings.dev ? 'This is the test save. Off goes back to your real game.' : 'Go anywhere, have anything, try any part at once', sw), ask)
  if (settings.dev) { const o = el('button', 'switch'); o.type = 'button'; o.setAttribute('aria-pressed', String(settings.openLands)); o.onclick = e => { e.preventDefault(); ctx.audio.play('ui-click'); if (!saveWithWarning(ctx)) return; setSettings({ openLands: !settings.openLands }); nosave(); try { sessionStorage.setItem('mosswick-begin', '1') } catch { /* the title it is */ } location.reload() }; w.append(row('Open the unfinished lands', 'Rough ground, few manners. The game loads again', o)) }
  return w
}
const MET_VIEW = 'mosswick-met-view'
export function openSettings(ctx: Ctx) {
  const e = el('div', 'settings'), pct = (v: number) => `${Math.round(v * 100)}%`, sec = (t: string, i: string) => e.append(el('h3', 'h2 sect', `${uiIcon(i)}<span>${t}</span>`))
  // How the view behaves. Whoever opens the settings from the title for the first time meets it before anything else, since a stomach decides early.
  const first = document.documentElement.classList.contains('at-title') && !store.get(MET_VIEW)
  const view = () => {
    sec('Looking about', 'camera'); if (first) e.append(el('p', 'soft tells', 'First of all, since it matters most if games make you queasy. Everything here can be changed at any time.'))
    const says = { firm: 'It swings round behind you as soon as you turn', gentle: 'It drifts round behind you as you walk', off: 'It stays where you point it. C looks ahead once' }, tell = el('small', 'soft tells', says[settings.follow]), fol = el('div', 'tabs seg')
    for (const [v, n] of [['firm', 'Firm'], ['gentle', 'Gentle'], ['off', 'Off']] as const) { const b = btn(n, () => { ctx.audio.play('ui-click'); setSettings({ follow: v }); tell.textContent = says[v]; fol.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', String(x === b))) }, ''); b.setAttribute('aria-selected', String(settings.follow === v)); fol.append(b) }
    e.append(row('Steady camera', 'No zoom, sway or bounce by itself. Easier on the stomach', toggle('calmCamera')), row('Camera follows', '', fol), tell, row('Field of view', 'How much of the valley fits in the picture', slider('fov', 45, 75, 1, v => v.toFixed(0) + '°')), row('Camera speed', '', slider('sensitivity', 0.3, 2.5, 0.1, v => v.toFixed(1))), row('Invert up and down', '', toggle('invertY')))
  }
  if (first) { store.set(MET_VIEW, '1'); view() }
  sec('Picture', 'eye'); const seg = el('div', 'tabs seg'), note = el('div', 'reload')
  for (const [q, n] of [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']] as const) { const b = btn(n, () => { ctx.audio.play('ui-click'); setSettings({ quality: q }); seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', String(x === b))); note.innerHTML = ''; if (q !== 'auto' && q !== ctx.quality) note.append(el('span', 'soft grow', 'Needs a moment to redraw the valley.'), btn('Redraw now', () => saveAndLeave(ctx), 'btn small')) }, ''); b.setAttribute('aria-selected', String(settings.quality === q)); seg.append(b) }
  e.append(row('Quality', '', seg), note, row('Text and interface size', '', slider('textScale', 0.85, 1.5, 0.05, pct)), row('Reduced motion', 'No drift, springs or flourishes', toggle('reducedMotion')), row('Control hints', '', toggle('hints')), row('Frames per second', 'A small number at the bottom left. Click it for more', toggle('fps')))
  sec('Finding things', 'lead'); const gd = el('div', 'tabs seg'), what = el('small', 'soft'), tells = { none: 'The compass, your own house and your own pins. Your task shows only once you are near it: letters and neighbours tell you the rest', little: 'One thing at a time: which way your task lies, and now and then a wash of colour where something is waiting', exact: 'Every job, bell post and thing to do, right where it is' }
  for (const [v, n] of [['none', 'None'], ['little', 'A little'], ['exact', 'Exact places']] as const) { const b = btn(n, () => { ctx.audio.play('ui-click'); setSettings({ help: v }); what.textContent = tells[v]; gd.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', String(x === b))) }, ''); b.setAttribute('aria-selected', String(settings.help === v)); gd.append(b) }
  what.textContent = tells[settings.help]; what.className = 'soft tells'; e.append(row('Help on the map', '', gd), what)
  sec('Sound', 'sound'); e.append(row('Everything', '', slider('master', 0, 1, 0.05, pct)), row('Music', '', slider('music', 0, 1, 0.05, pct)), row('The valley', 'Wind, water, birds', slider('ambience', 0, 1, 0.05, pct)), row('Effects', '', slider('effects', 0, 1, 0.05, pct)), row('Voices', '', slider('voices', 0, 1, 0.05, pct)))
  e.append(row('Music comes', 'The quiet between two pieces', howOften(ctx)));
  if (!first) view()
  e.append(row('Simple fishing', 'One press at the bite, the rest happens by itself', toggle('easyFishing'))); sec('Behind the curtain', 'eye'); e.append(devRow(ctx))
  const f = el('div', 'row foot pin'); f.append(btn('Back to defaults', () => { setSettings({ ...DEFAULT_SETTINGS, dev: settings.dev }); openSettings(ctx) }, 'btn quiet small'), btn('Credits', () => { ctx.audio.play('ui-click'); openCredits(ctx, () => openSettings(ctx)) }, 'btn quiet small'), el('span', 'grow'), btn('Done', () => panels.close(), 'btn main')); e.append(f)
  ctx.ui.open({ id: 'settings', title: 'Settings', element: e, width: 'narrow', side: 'right', onClose: () => letGo(ctx) })
}
/** What does what, for each thing you might be holding. */
const KEYS: Record<'keys' | 'pad' | 'touch', [string, [string, string][]][]> = {
  keys: [
    ['Out and about', [['W A S D', 'Walk (or the arrows)'], ['Shift', 'Run'], ['Space', 'Jump, at a ledge to climb it. Hold it on the way down: umbrella'], ['Mouse', 'Look'], ['C', 'Look straight ahead'], ['Wheel', 'Nearer, further'], ['E', 'Pick, use, talk'], ['F', 'The other thing'], ['I Tab', 'Bag'], ['L', 'Letters: the newest one'], ['N', 'The next thing to do'], ['T', 'Another tune'], ['J', 'Field notes'], ['M', 'Map'], ['K', 'Pin this place on the map. Again: another picture'], ['P', 'Photograph'], ['B', 'Hold: home, and back again the same day. Tap at home: decorate'], ['H', 'At home or by your front door: move into any of the four houses'], ['Esc', 'Pause, or leave']]],
    ['Under the umbrella', [['Space', 'Let go to drop. Or tap in the air to stay up, and again to drop'], ['W A S D', 'Steer'], ['Shift', 'A warm gust, straight up. Three to a flight']]],
    ['Pages and lists', [['Arrows', 'Move about'], ['Tab', 'The next button'], ['Enter', 'Choose (E and Space do too)'], ['Left Right', 'Move a slider; with Shift, by tens'], ['1 2 3', 'Answer somebody'], ['Esc', 'Close']]],
    ['Beside a bed', [['E', 'Dig, pick, water, or choose what to plant'], ['1 to 9', 'Plant that seed in this square'], ['R', 'Look from above. So does a click on the bed'], ['Mouse', 'From above: click or draw to mark squares, then choose a crop'], ['Esc', 'Back, or not now']]],
    ['Decorating', [['Tab', 'The next piece, then the buttons'], ['Enter', 'Pick up, and put down'], ['Arrows', 'Move it a step; with Shift, 5 cm'], ['Q E', 'Turn it'], ['F', 'Its colours, and back'], ['PgUp PgDn', 'Another shelf'], ['N', 'The next room'], ['C', 'Catalogue'], ['T', 'Look from above'], ['X', 'Put away'], ['Shift R', 'Turn it a little'], ['H', 'Hide everything but the room'], ['Ctrl Z', 'Undo; with Shift, redo'], ['B', 'Done']]],
    ['Taking a photograph', [['W A S D', 'Move the camera'], ['Q E', 'Down, up'], ['Wheel', 'Lens'], ['Space', 'Take it'], ['P', 'Done']]],
  ],
  pad: [
    ['Out and about', [['L', 'Walk'], ['R', 'Look. Press it to look straight ahead'], ['RB', 'Run (RT, or press the left stick)'], ['A', 'Jump. Hold it on the way down: umbrella'], ['X', 'Pick, use, talk'], ['Y', 'The other thing'], ['LT', 'Further away'], ['Left', 'Nearer'], ['Up', 'Field notes, and letters'], ['LB', 'The next thing to do; at home: decorate. Hold: home, and back again'], ['Down', 'Bag'], ['Right', 'Photograph'], ['Back', 'Map'], ['Start', 'Pause, and your homes']]],
    ['Under the umbrella', [['A', 'Let go to drop. Or tap in the air to stay up, and again to drop'], ['L', 'Steer'], ['RB', 'A warm gust, straight up. Three to a flight']]],
    ['Beside a bed', [['X', 'Dig, pick, water, or choose what to plant'], ['L', 'Through the seeds'], ['LB', 'Look from above'], ['B', 'Back']]],
    ['Pages and lists', [['L', 'Move about'], ['A', 'Choose'], ['B', 'Back']]],
    ['Decorating', [['X', 'The next piece, then the buttons'], ['A', 'Pick up, and put down'], ['L', 'Move it a step'], ['R', 'Look'], ['LB RB', 'Turn it'], ['Y', 'Its colours, and back'], ['Back', 'Catalogue, and with something small in hand another shelf'], ['L3', 'Put away'], ['LT', 'Undo'], ['RT', 'The next room'], ['B', 'Back'], ['Start', 'Done']]],
    ['Taking a photograph', [['L', 'Move the camera'], ['R', 'Look'], ['LB RB', 'Down, up'], ['A', 'Take it'], ['B', 'Done']]],
  ],
  touch: [
    ['Out and about', [['Left side', 'Drag to walk. Drag further to run'], ['Right side', 'Drag to look'], ['Two fingers', 'Nearer, further'], ['Arrow', 'Jump. Hold it on the way down: umbrella'], ['Paw', 'Pick, use, talk. Or tap the label itself'], ['Cross', 'The other thing']]],
    ['Under the umbrella', [['Arrow', 'Let go to drop. Or tap in the air to stay up, and again to drop'], ['Left side', 'Steer'], ['Wind', 'A warm gust, straight up. Three to a flight']]],
  ],
}
export function openControls(ctx: Ctx, on: keyof typeof KEYS = padActive() ? 'pad' : touch ? 'touch' : 'keys') {
  const e = el('div', 'controls'), tabs = el('div', 'tabs seg'), k = el('div', 'keys'); tabs.setAttribute('role', 'tablist')
  const show = (w: keyof typeof KEYS) => { tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === w))); k.innerHTML = KEYS[w].map(([t, l]) => `<h3 class="h2">${t}</h3>` + l.filter(r => ctx.player.gusts !== undefined || !r[1].startsWith('A warm gust')).map(([a, b]) => `<div>${(w === 'touch' ? [a] : a.split(' ')).map(x => `<kbd>${x}</kbd>`).join('')}</div><span>${b}</span>`).join('')).join('') }
  for (const [w, n] of [['keys', 'Keyboard'], ['pad', 'Gamepad'], ['touch', 'Touch']] as const) { const b = btn(n, () => { ctx.audio.play('ui-click'); show(w) }, ''); b.dataset.k = w; b.setAttribute('role', 'tab'); if (w === on) b.dataset.focus = ''; tabs.append(b) }
  show(on); e.append(tabs, k); ctx.ui.open({ id: 'controls', title: 'Controls', element: e, width: 'narrow', side: 'center', onClose: () => letGo(ctx) })
}
export function openPause(ctx: Ctx, again = false) {
  const e = el('div', 'pause'), go = (f: () => void) => () => { ctx.audio.play('ui-click'); f() }; held = ctx.clock.paused = true
  // who you are, as a label: your colours and clothes, and a name if you care to give one
  const l = ctx.player.look, sp = speciesDef(l.species), coat = sp.coats.find(c => c.base === l.base && c.belly === l.belly && c.accent === l.accent)?.name, worn = (['hat', 'scarf', 'glasses', 'bag'] as const).flatMap(k => { const w = (WARDROBE[k] as Record<string, string>)[l[k] ?? '']; return w ? [w.toLowerCase() + (k === 'scarf' ? ' scarf' : k === 'glasses' && !/monocle|tortoise/i.test(w) ? ' glasses' : '')] : [] })
  const me = el('div', 'me', `<i></i><img alt="" src="${journal.self(l, 'neutral')}"><div class="tag"></div>`), nm = el('input', 'myname'); nm.placeholder = 'No name yet'; nm.maxLength = 14; nm.value = journal.me; nm.setAttribute('aria-label', 'Your name'); const fit = () => nm.classList.toggle('long', nm.value.length > 9); fit(); nm.oninput = () => { journal.me = nm.value; fit() }; nm.onchange = () => ctx.save.write(); nm.onfocus = () => nm.select()
  me.querySelector('.tag')!.append(nm, el('p', '', esc(`${sp.name}${coat ? `, ${coat.toLowerCase()}` : ''}. ${worn.length ? cap(worn.join(', ')) + '.' : 'Nothing on but fur.'}`))); e.append(me)
  const first = btn('Carry on', () => ctx.ui.close(), 'li'); first.dataset.focus = ''
  const m = el('div', 'list dark'); m.append(first, ...(byHouse(ctx) ? [btn('Move house', () => { ctx.audio.play('ui-click'); ctx.ui.close(); openHomes(ctx) }, 'li')] : []), btn('Settings', go(() => openSettings(ctx)), 'li'), btn('Controls', go(() => openControls(ctx)), 'li'),
    btn('Save and leave', () => saveAndLeave(ctx), 'li'))
  e.append(m, el('p', 'soft', `${dated(ctx.clock.day)}. It saves by itself; this is only for peace of mind.`)); { const t = (window as unknown as { __load?: { last: string } }).__load?.last; if (t) { const w = el('p', 'soft waslast', `<small>While it was loading</small><br>${t}`); e.append(w) } } ctx.ui.open({ id: 'pause', title: 'Paused', element: e, width: 'narrow', side: 'center', onClose: () => letGo(ctx) }); void again
}
export { onSettings }
