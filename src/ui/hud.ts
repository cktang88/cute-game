/** Everything that floats over the world: prompt, pickups, petals, clock, menu bar, toasts, hints, banner. */
import { weekday } from '../core/week.ts'
import { byHouse, homeward } from './homeward.ts'
import { LANDS } from '../world/lands.ts'
import { store } from '../core/store.ts'
import * as THREE from 'three'
import type { Ctx, Interactable, UiApi } from '../core/types.ts'
import { interaction } from '../core/interact.ts'
import { settings } from '../core/settings.ts'
import { POIS } from '../world/layout.ts'
import { btn, cap, el, esc, partOfDay, touch, word } from './dom.ts'
import { iconHtml, uiIcon } from './icons.ts'
import { hasLabel, cutArt } from './labels.ts'
import { journal } from './journal.ts'
import { leads } from '../core/leads.ts'
import { way, doorTo } from './letters.ts'

export let zoom = 1
/** Big screens get a bigger interface; the text-size setting multiplies it. */
export function fitZoom(root: HTMLElement) {
  const f = Math.min(innerWidth / 1440, innerHeight / 820), floor = innerHeight < 520 ? 0.62 : 0.84
  zoom = Math.min(3, Math.max(floor, f < 1 ? 1 - (1 - f) * 0.75 : f)) * settings.textScale
  // Never so large that a wide panel cannot fit.
  const least = floor * Math.min(1.2, Math.max(1, settings.textScale)) // a phone has no room to spare, but whoever asks for larger letters gets some
  zoom = Math.min(zoom, Math.max(least, innerWidth / 900), Math.max(least, innerHeight / 540)); (root.style as any).zoom = String(zoom)
}
const v = new THREE.Vector3()
/** One short word under each picture in the bar; the four houses are named by what one does there. */
const WORD: Record<string, string> = { journal: 'Notes', homes: 'Move house' }
export class Hud {
  /** The button for moving house: only there by one's own house. */ private moving?: HTMLElement | null
  top = el('div', 'hud-top'); bar = el('nav', 'menubar'); prompt = el('button', 'prompt'); ticker = el('div', 'ticker'); toasts = el('div', 'toasts'); hint = el('div', 'hint'); stage = el('div', 'stage')
  private sky!: HTMLElement; private orb!: SVGGElement; private when!: HTMLElement; private roll: HTMLElement; private wallet: HTMLElement
  private lastPart = ''; private quiet = 0; private shown = 0; private target = 0; private px = 0; private py = 0; private label = ''; private rows = new Map<string, { e: HTMLElement; n: number; t: number }>()
  private flip = false; private wide = 150; private banners: [string, string?][] = []; private bannerT = 0; private bannerAge = 0; private bannerEl: HTMLElement | null = null; private hintOn = ''; private known = false; private hintT = 3; private used = new Set<string>()
  constructor(private ctx: Ctx, root: HTMLElement) {
    this.sky = el('div', 'dial', `<svg viewBox="0 0 76 44"><rect class="s" width="76" height="44"/><path d="M8 40A31 31 0 0 1 68 40" fill="none" stroke="currentColor" stroke-width="1.200" stroke-dasharray="1 4" stroke-linecap="round"/><g class="orb"><circle r="6.500"/><circle class="bite" cx="3.400" cy="-2" r="5.600"/></g><path class="h1x" d="M0 37Q18 28 38 36T76 33V44H0z"/></svg>`)
    this.orb = this.sky.querySelector('.orb')!; this.when = el('div', 'when'); this.roll = el('span', 'roll num'); this.wallet = el('div', 'wallet', uiIcon('petal')); this.wallet.append(this.roll); this.wallet.title = 'Petals'
    this.top.append(this.sky, this.when, this.wallet)
    this.prompt.type = 'button'; this.prompt.innerHTML = `<span class="key"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="ring" cx="22" cy="22" r="19" pathLength="1"/></svg><b></b></span><span class="what"></span>`
    const press = (on: boolean) => (e: Event) => { e.preventDefault(); ctx.input.simulate('interact', on) }
    this.prompt.addEventListener('pointerdown', press(true)); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) this.prompt.addEventListener(n, press(false))
    this.toasts.setAttribute('role', 'status'); this.stage.setAttribute('role', 'status')
    root.append(this.top, this.bar, this.pin, this.prompt, this.ticker, this.toasts, this.hint, this.stage)
    this.target = this.shown = ctx.inventory.petals; this.drawRoll()
    ctx.events.on('petals', d => { this.target = d.total; if (d.delta) { this.wallet.classList.remove('bump'); void this.wallet.offsetWidth; this.wallet.classList.add('bump'); this.wake() } else { this.shown = d.total; this.drawRoll() } }) // loaded, not earned: no counting up
    ctx.events.on('item:add', d => queueMicrotask(() => this.pickup(d.id, d.n))) // after the journal has noted it
    addEventListener('pointermove', () => { if (!document.pointerLockElement) this.wake(2.5) })
  }
  wake(t = 5) { this.quiet = Math.max(this.quiet, t) }
  addMenu(m: Parameters<UiApi['addMenu']>[0]) {
    if (this.bar.querySelector(`[data-id="${m.id}"]`)) return
    const b = btn(`${iconHtml(m.icon)}<span>${esc(WORD[m.id] ?? m.label)}</span>${m.key ? `<kbd>${esc(m.key)}</kbd>` : ''}`, () => { this.ctx.audio.play('ui-click'); m.onClick() }); b.className = 'menu-b'; b.dataset.id = m.id; b.setAttribute('aria-label', m.label)
    const last = this.bar.querySelector('[data-id=pause]'); last ? last.before(b) : this.bar.append(b)
  }
  pickup(id: string, n: number) {
    if (!this.ctx.items.has(id)) return
    let r = this.rows.get(id); const d = this.ctx.items.get(id)
    if (r) { r.n += n; r.t = 3.4; r.e.querySelector('.plus')!.textContent = '+' + r.n; r.e.querySelector('.own')!.textContent = `${this.ctx.inventory.count(id)} in the bag`; r.e.classList.remove('bump'); void r.e.offsetWidth; r.e.classList.add('bump'); return }
    const first = journal.firstTime(id), e = el('div', 'pick' + (first ? ' first' : ''), `<div class="pic" data-cat="${d.category}"><img alt=""></div><div class="grow"><b>${esc(d.name)}</b><span class="own">${first ? 'New to the journal' : this.ctx.inventory.count(id) + ' in the bag'}</span></div><span class="plus num">+${n}</span>`)
    const img = e.querySelector('img')!; setTimeout(() => { img.src = this.ctx.items.icon(id) })
    this.ticker.append(e); this.rows.set(id, { e, n, t: first ? 5.5 : 3.4 })
  }
  private held = 0; private soon = 0
  toast(msg: string, o: Parameters<UiApi['toast']>[1] = {}) {
    const k = o.kind ?? 'info', key = (o.title ?? '') + msg, same = [...this.toasts.children].find(c => c.getAttribute('data-m') === key && !c.classList.contains('out')); if (same) return
    const icon = o.icon && this.ctx.items.has(o.icon) ? this.ctx.items.icon(o.icon) : o.icon ?? { item: 'bag', info: 'leaf', good: 'check', warn: 'warn' }[k]
    const t = el('div', 'toast ' + k + (o.title ? ' learnt' : ''), `<i>${iconHtml(icon)}</i><span>${o.title ? `<b>${esc(o.title)}</b>` : ''}${esc(msg).replace(/\*([^*]+)\*/g, '<em>$1</em>')}</span>`); t.dataset.m = key; this.toasts.append(t); while (this.toasts.children.length > 8) this.toasts.firstChild!.remove()
    this.said.set(t, ((o.title ? 5600 : 2600) + msg.length * 45) / 1000)
  }
  /** How long each notice still stays, in the game's own time: on a slow machine nobody misses one. */
  private said = new Map<HTMLElement, number>()
  /** A place sign is up or about to be: an arriving letter waits for it, and it for the letter. */
  get signing() { return !!this.bannerEl || this.banners.length > 0 }
  /** While riding nothing covers the view or the driver's words: the sign of where one gets out is the one that is shown. */
  banner(title: string, sub?: string) { if (this.ctx.player.carried) this.banners.length = 0; this.banners.push([title, sub]) }
  private showBanner([title, sub]: [string, string?]) {
    const p = POIS.find(q => q.name === title), far = LANDS.find(l => l.name === title), pic = p?.id ?? (far ? 'land-' + far.id : ''), art = hasLabel(pic), n = p ? journal.placeCount() : 0, e = el('div', 'banner' + (art ? ' art' : ''))
    const letters = title.split(' ').map(w => `<span class="w">${[...w].map(c => `<i>${esc(c)}</i>`).join('')}</span>`).join(' ')
    e.innerHTML = `${art ? `<div class="pic">${cutArt(pic)}</div>` : ''}<div class="txt">${n ? `<small>${cap(word(n))} of sixteen</small>` : ''}<h2 aria-label="${esc(title)}">${letters}</h2>${sub || p ? `<p>${esc(sub ?? p!.blurb)}</p>` : ''}</div>${art ? '' : '<div class="side"></div>'}`
    e.querySelectorAll<HTMLElement>('h2 i').forEach((c, i) => { c.style.animationDelay = `${0.5 + i * 0.035}s` })
    this.stage.append(e); this.bannerEl = e; this.bannerAge = 0; this.bannerT = 5.2 + (sub?.length ?? 30) * 0.02; this.ctx.audio.play('discover')
  }
  private drawRoll() {
    const s = Math.round(this.shown).toLocaleString('en'), old = this.roll.dataset.v; if (s === old) return; this.roll.dataset.v = s; this.roll.textContent = s
  }
  /** Teaches by watching: each hint waits until it is relevant and leaves once you have done the thing. */
  /** First-time hints. Each goes for good once the thing is done, whether or not it was showing, or after it has been shown twice, six seconds each. */
  private hints(dt: number) {
    const c = this.ctx, I = c.input, off = () => this.hint.classList.remove('on'), pad = padActive(), K = (k: string, p: string) => `<kbd>${pad ? p : k}</kbd>`
    if (!this.known) { this.known = true; try { this.used = new Set(JSON.parse(store.get('mosswick-hints') ?? '[]')) } catch { /* ignore */ } }
    const open = c.ui.openPanel; if (open === 'bag' || open === 'journal') this.markUsed(open)
    if (!settings.hints || I.locked || c.clock.day >= 3 /* whoever has lived here for two days knows how to walk */) { off(); return }
    const list: [id: string, text: string, done: boolean, ready?: boolean][] = [
      ['move', touch ? 'Drag on the left to walk, on the right to look' : pad ? 'Left stick to walk, right stick to look around' : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to walk, mouse to look around', Math.abs(I.move.x) + Math.abs(I.move.y) > 0 || c.player.velocity.length() > 1],
      ...(touch ? [] : [['run', `Hold ${K('Shift', 'RB')} to run`, I.down('run')], ['jump', `${K('Space', 'A')} to jump. Hold it on the way down and see`, I.down('jump')],
        ['bag', `${K('I', 'Down')} opens your bag`, false, c.inventory.all().length > 0], ['journal', `${K('J', 'Up')} opens your journal`, false]] as [string, string, boolean, boolean?][])]
    // two that are only any use at one moment, so they go ahead of the rest and need no pause before them
    const up = c.player.state === 'glide' && !homeward.away, key = touch ? 'the arrow' : K('Space', 'A'), now: typeof list = [
      ['umbrella', `Jump, then hold ${key}: umbrella`, up, !up && (this.hintOn === 'umbrella' || this.atEdge(dt))],
      ['gust', `${touch ? 'The wind button' : K('Shift', 'RB')}: a warm gust`, up && c.player.gusts !== undefined && c.player.gusts < this.gusts, up && !!c.player.gusts],
      ['home', `Hold ${touch ? 'the house button' : K('B', 'LB')} to go home`, homeward.used, !up && homeward.far > 120 && (c.clock.hour >= 15 || c.inventory.all().length > 40)]]
    this.gusts = up ? c.player.gusts ?? 0 : 0
    for (const h of [...list, ...now]) if (h[2]) this.markUsed(h[0])
    const at = now.find(h => h[3] && !this.used.has(h[0])); if (at && this.hintOn !== at[0]) { this.hintOn = at[0]; this.hintT = 9 }
    const mine = now.find(h => h[0] === this.hintOn)
    if (mine) { this.hintT -= dt; if (this.hintT < 5.5) this.markUsed(mine[0]); if (mine[2] || this.hintT < 0 || mine[0] === 'gust' && !up) { this.hintOn = ''; this.hintT = 7; off() } else { if (this.hint.innerHTML !== mine[1]) this.hint.innerHTML = mine[1]; this.hint.classList.add('on') } return }
    this.hintT -= dt
    if (this.hintOn) { const h = list.find(x => x[0] === this.hintOn); if (!h || this.used.has(h[0]) || this.hintT < 0) { this.hintT = !h || this.used.has(h[0]) ? h?.[0] === 'jump' ? 25 : 7 : 40; this.hintOn = ''; off() } else { if (this.hint.innerHTML !== h[1]) this.hint.innerHTML = h[1]; this.hint.classList.add('on') } return }
    if (this.hintT > 0) return; const h = list.find(x => !this.used.has(x[0]) && !this.used.has(x[0] + 2) && x[3] !== false); if (!h) return
    const n = [1, 2].find(k => !this.used.has(h[0] + k)); this.markUsed(h[0] + n); this.hintOn = h[0]; this.hintT = 6
  }
  /** The hint goes above whatever lies in its place: the bar, the buttons for the thumb, what was just picked up. */
  private clearHint() {
    const h = this.hint, r = h.getBoundingClientRect(); if (!r.width) return; const W = innerHeight, all = [...document.querySelectorAll('.menu-b, .tc-b, .pick')].map(e => e.getBoundingClientRect()).filter(q => q.width && q.left < r.right + 6 && q.right > r.left - 6); let low = 26 * zoom
    for (let k = 0; k < 6; k++) for (const q of all) if (q.bottom > W - low - r.height - 6 && q.top < W - low + 6) low = W - q.top + 10
    if (low + r.height > W * 0.6) low = 26 * zoom; h.style.bottom = `${(low / zoom).toFixed(0)}px`
  }
  private gusts = 0; private edgeT = 0; private edge = false
  /** Standing with a good drop in front. Looked at three times a second, and only while it is still news. */
  private atEdge(dt: number) {
    if (this.used.has('umbrella') || (this.edgeT -= dt) > 0) return this.edge; this.edgeT = 0.33; const { player: p, space } = this.ctx, at = p.position; this.edge = false
    if (space.id !== 'world' || at.y - space.groundAt(at.x, at.z, at.y + 0.4) > 0.3) return false
    for (const d of [2.5, 4]) if (at.y - space.groundAt(at.x + Math.sin(p.yaw) * d, at.z + Math.cos(p.yaw) * d, at.y + 0.4) > 3.5) this.edge = true
    return this.edge
  }
  private inWay: DOMRect[] = []; private look = 0
  private pin = el('div', 'hud-flame', uiIcon('lead')); private pinT = 0; private pinWay: DOMRect[] = []; private pinAt: THREE.Vector3 | null = null; private pinOf: Interactable | null = null
  /** "Here" is said on the thing itself: within twelve metres of what is followed, where the light in the world has gone out, a small flame stands over it, or at the edge it lies behind. */
  private point(dt: number) {
    const c = this.ctx, l = leads.now, s = l?.spot, door = l && s && settings.guide !== 'off' && this.pinT - dt < 0 ? doorTo(c, l) : null
    if ((this.pinT -= dt) < 0) { this.pinT = 0.2; this.pinWay = this.pinAt ? this.boxes() : []; this.pinAt = null; this.pinOf = null; const p = c.player.position
      if (door && (!door.porch || door.far < 12)) this.pinAt = new THREE.Vector3(door.x, c.space.groundAt(door.x, door.z, p.y + 1) + (door.porch ? 2 : 1.9), door.z) // the way there leads through this door
      else if (l && s && !s.r && settings.guide !== 'off' && (s.space ?? 'world') === c.space.id && Math.hypot(s.x - p.x, s.z - p.z) < 12 && !/^In the|indoors/.test(way(c, l).text)) {
        let best = 2.2; for (const i of c.interactables) if (i.space === c.space.id) { const d = Math.hypot(i.position.x - s.x, i.position.z - s.z) + (s.y === undefined ? 0 : Math.abs(i.position.y - s.y) * 0.5); if (d < best && i.prompt()) { best = d; this.pinOf = i } }
        const g = this.pinOf?.position; this.pinAt = new THREE.Vector3(g?.x ?? s.x, (g?.y ?? s.y ?? c.space.groundAt(s.x, s.z, p.y + 3)) + 0.85, g?.z ?? s.z) } }
    const at = this.pinAt, on = !!at && !c.input.locked && !c.ui.openPanel && !(interaction.current && interaction.label && (interaction.current === this.pinOf || interaction.current.position.distanceTo(at) < 2.4)); this.pin.classList.toggle('on', on); if (!on) return
    v.copy(at!).project(c.cam.camera); const W = innerWidth / zoom, H = innerHeight / zoom, back = v.z > 1; let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H; if (back) { x = v.x > 0 ? 0 : W; y = H * 0.55 }
    const off = back || x < 40 || x > W - 40; x = Math.min(W - 40, Math.max(40, x)); y = Math.min(H * 0.8, Math.max(150, y)); for (const q of this.pinWay) if (q.left < x + 26 && q.right > x - 26 && q.top < y + 4 && q.bottom > y - 54 && q.bottom < H * 0.5) y = q.bottom + 58 /* below the card or the corner map, not over them */; this.pin.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; this.pin.dataset.side = !off ? '' : x < W / 2 ? 'l' : 'r'
  }
  private gave: Element[] = []
  /** The prompt wins: it steps aside where it can, and whatever card or notice touches it all the same is gone until it no longer does. */
  private yields(on: boolean) {
    const cards = on ? [this.bannerEl, this.hint.classList.contains('on') ? this.hint : null, ...this.toasts.children, ...this.ticker.children, ...this.ctx.ui.root.querySelectorAll(':scope > .arrival.on, :scope > .deck.on, :scope > .shall.on')].filter((e): e is Element => !!e) : []
    const p = cards.length ? [...this.prompt.children].map(e => e.getBoundingClientRect()).filter(r => r.width) : [], now = cards.filter(e => { const r = e.getBoundingClientRect(); return p.some(q => r.left < q.right + 4 && r.right > q.left - 4 && r.top < q.bottom + 4 && r.bottom > q.top - 4) })
    for (const e of this.gave) if (!now.includes(e)) e.classList.remove('hud-yield'); for (const e of now) e.classList.add('hud-yield'); this.gave = now
  }
  /** Everything on screen just now that a prompt must keep clear of: notices, cards, the bar, the corner map, whatever other parts of the game put there, and the thumb's buttons. */
  private lying() {
    const W = innerWidth, H = innerHeight, seen = (e: Element) => { if (e.classList.contains('out')) return false; if (e.classList.contains('hud-yield') || e.matches('.leadline.on') /* also while it fades: it is back at the first standstill */) return true; const r = e.getBoundingClientRect(); return r.width > 12 && r.height > 8 && !(r.width > W * 0.92 && r.height > H * 0.5) && +getComputedStyle(e).opacity > 0.15 }
    const own = [...this.ctx.ui.root.children].filter(e => e !== this.prompt && e !== this.pin && e !== this.toasts && e !== this.ticker && !e.matches('.stage, .panel, .dlg, .title, .homeward:not(.on)'))
    return [...own, ...this.toasts.children, ...this.ticker.children, ...(this.bannerEl ? [this.bannerEl] : []), ...document.querySelectorAll('.tc-b')].filter(seen)
  }
  private boxes() { return this.lying().map(e => { const r = e.getBoundingClientRect(); return new DOMRect(r.x / zoom, r.y / zoom, r.width / zoom, r.height / zoom) }) }
  /** Notices never lie over the prompt: it steps above or below whichever is in the way. */
  private clear(x: number, y: number, H: number, dt: number) {
    if ((this.look -= dt) < 0) { this.look = 0.15; this.inWay = this.boxes() }
    const l = this.flip ? x - this.wide - 24 : x - 30, r = this.flip ? x + 30 : x + this.wide + 24, hits = (v: number) => this.inWay.find(q => q.left < r && q.right > l && q.top < v + 28 && q.bottom > v - 28)
    let up = y, down = y; for (let i = 0; i < 8; i++) { const q = hits(up); if (!q) break; up = q.top - 30 } for (let i = 0; i < 8; i++) { const q = hits(down); if (!q) break; down = q.bottom + 30 }
    const okU = up > 28, okD = down < H - 28; this.aside = okU || okD ? 0 : Math.max(...this.inWay.filter(q => q.left < r && q.right > l && q.left < 60).map(q => q.right), 0); return okD && (!okU || down - y <= y - up) ? down : okU ? up : y
  }
  private aside = 0
  /** Where the prompt goes; where a whole edge is taken from top to bottom, it stands beside it. */
  private spot(x: number, y: number, H: number, dt: number): [number, number] { const v = this.clear(x, y, H, dt); if (!this.aside) return [x, v]; this.flip = false; const a = this.aside + 30; return [a, this.clear(a, y, H, dt)] }
  markUsed(k: string) { if (this.used.has(k)) return; this.used.add(k); store.set('mosswick-hints', JSON.stringify([...this.used])) }
  update(dt: number) {
    const c = this.ctx, h = c.clock.hour
    { const m = this.moving ??= this.bar.querySelector<HTMLElement>('[data-id=homes]'), near = byHouse(c); if (m && m.hidden === near) m.hidden = !near }
    // clock: sun crosses the arc from first light into the blue hour, moon the rest
    const day = h >= 4.5 && h < 19.75, t = day ? (h - 4.5) / 15.25 : ((h - 19.75 + 24) % 24) / 8.75, a = Math.PI * (1 - t)
    this.orb.setAttribute('transform', `translate(${(38 + Math.cos(a) * 30).toFixed(1)} ${(40 - Math.sin(a) * 30).toFixed(1)})`)
    const part = `${weekday(c.clock.day)}|Day ${c.clock.day}, ${partOfDay(h).toLowerCase()}`; if (part !== this.lastPart) { const [d, w] = part.split('|'); this.when.innerHTML = `<b>${d}</b><span>${cap(w)}</span>`; this.sky.dataset.t = ({ 'the small hours': 'night', night: 'night', 'first light': 'dawn', 'golden hour': 'gold', dusk: 'dusk' } as Record<string, string>)[w] ?? 'day'; if (this.lastPart) this.wake(4); this.lastPart = part }
    if (this.shown !== this.target) { const g = this.target - this.shown; this.shown = Math.abs(g) < 0.6 ? this.target : this.shown + g * (1 - Math.exp(-dt * 7)); this.drawRoll() }
    // quiet while exploring
    const v0 = c.player.velocity, moving = Math.hypot(v0.x, v0.z) > 1; if (!moving) this.wake(1.2); this.quiet -= dt
    const root = document.documentElement; root.classList.toggle('exploring', this.quiet < 0 && !touch)
    let spare = this.rows.size - (innerHeight / zoom < 620 ? 3 : 5); for (const r of this.rows.values()) if (spare-- > 0) r.t = 0 // the oldest make room
    const pan = c.ui.openPanel ? document.querySelector('#ui > .panel')?.getBoundingClientRect() : null, under = (t: HTMLElement) => { if (!pan || t.classList.contains('warn')) return false; const r = t.getBoundingClientRect(); return r.left < pan.right && r.right > pan.left && r.top < pan.bottom && r.bottom > pan.top }
    // over a talk no notice, over a scene one, elsewhere three; the rest wait their turn and lose nothing of their time
    let room = root.classList.contains('talking') ? 0 : c.input.locked && !c.ui.openPanel ? 1 : 3
    for (const [t, left] of this.said) if (t.classList.toggle('hud-later', !t.classList.contains('warn') && room-- <= 0)) continue; else if (t.classList.toggle('hud-waits', under(t))) continue /* half of it would be behind the panel: it is said when that closes */; else if (left - dt > 0) this.said.set(t, left - dt); else { this.said.delete(t); t.classList.add('out'); setTimeout(() => t.remove(), 300) }
    for (const [k, r] of this.rows) if ((r.t -= dt) < 0) { this.rows.delete(k); r.e.classList.add('out'); setTimeout(() => r.e.remove(), 300) }
    this.hints(dt); if (this.hint.classList.contains('on')) this.clearHint()
    if (this.bannerEl && (this.bannerAge += dt) > (settings.reducedMotion ? 1.2 : 1.9)) this.bannerEl.classList.add('kept') // seen: now it gets out of the view's way
    if ((homeward.away || c.player.carried) && this.bannerEl) this.bannerT = 0 // the sign of a place one has left
    if (this.bannerEl) { if ((this.bannerT -= dt) < 0) { const b = this.bannerEl; this.bannerEl = null; b.classList.add('out'); setTimeout(() => b.remove(), 700); this.bannerT = 0.8 } }
    else if (this.banners.length && (this.bannerT -= dt) < 0 && !c.input.locked && !c.player.carried && !document.querySelector('.arrival.on')) this.showBanner(this.banners.shift()!)
    if (this.stage.childElementCount) { const q = this.ctx.ui.root.querySelector<HTMLElement>(':scope > .leadline.on'); this.stage.style.top = q ? `${Math.max(172, q.offsetTop + q.offsetHeight + 14)}px` : '' } // below the task, however tall it has grown
    this.point(dt)
    // prompt, by the thing itself
    const cur = interaction.current, on = !!cur && !!interaction.label && !c.input.locked
    if (on) {
      // the words first, so the place is worked out from their full width
      const key = touch ? '' : padActive() ? 'X' : 'E', id = key + interaction.label + (cur!.hold ? 'h' : '') + (interaction.tells ? 't' : '')
      if (id !== this.label) { this.label = id; this.prompt.querySelector('b')!.innerHTML = key || uiIcon('hand'); this.prompt.querySelector('.what')!.innerHTML = (cur!.hold && !interaction.tells ? '<em>Hold</em>' : '') + esc(cur!.hold ? interaction.label.replace(/^hold to (.)/i, (_, a: string) => a.toUpperCase()) : interaction.label); this.prompt.classList.toggle('hold', !!cur!.hold); this.prompt.classList.toggle('tells', interaction.tells); this.wide = this.prompt.querySelector<HTMLElement>('.what')!.offsetWidth }
      v.copy(cur!.position); v.y += 0.55; v.project(c.cam.camera); const W = innerWidth / zoom, H = innerHeight / zoom
      let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H; if (v.z > 1) { x = W / 2; y = H * 0.72 }
      // Speak from the thing's far side, so the words never lie across the player.
      w.copy(c.player.position); w.y += 0.6; w.project(c.cam.camera); const me = (w.x * 0.5 + 0.5) * W; if (Math.abs(x - me) > 26) this.flip = x < me; const gap = 104 - Math.abs(x - me); if (w.z < 1 && gap > 0) x += this.flip ? -gap : gap
      const far = this.wide + 34; if (this.flip && x < far) this.flip = false; else if (!this.flip && x > W - far) this.flip = true; this.prompt.classList.toggle('flip', this.flip)
      x = Math.min(W - (this.flip ? 40 : far), Math.max(this.flip ? far : 40, x)); y = Math.min(H - 90, Math.max(90, y))
      if (!this.prompt.classList.contains('on')) this.look = 0 // nothing remembered from before it was there
      ;[x, y] = this.spot(x, y, H, dt); this.prompt.classList.toggle('flip', this.flip)
      const l = this.flip ? this.px - this.wide - 24 : this.px - 30, r = this.flip ? this.px + 30 : this.px + this.wide + 24, over = this.inWay.some(q => q.left < r && q.right > l && q.top < this.py + 24 && q.bottom > this.py - 24) // it glides, but never across a card
      const k = this.prompt.classList.contains('on') && !over ? 1 - Math.exp(-dt * 16) : 1; this.px += (x - this.px) * k; this.py += (y - this.py) * k
      this.prompt.style.transform = `translate(${this.px.toFixed(1)}px,${this.py.toFixed(1)}px)`
      this.prompt.style.setProperty('--h', String(interaction.progress))
      // let go too soon: the word Hold speaks up
      if (cur!.hold && this.held > 0 && this.held < 0.9 && !interaction.progress) this.soon = 1.8; this.held = interaction.progress; this.soon -= dt; this.prompt.classList.toggle('longer', !!cur!.hold && this.soon > 0)
    }
    this.prompt.classList.toggle('on', on); this.yields(on)
  }
}
const w = new THREE.Vector3()
let padT = -1e9
/** What was in the hands last, for the loading screen of the next visit: it names keys or buttons before any of this runs. */
let hands = -1; const inHand = (v: number) => { if (v !== hands) { hands = v; store.set('mosswick-pad', String(v)) } }
addEventListener('keydown', e => { if (e.isTrusted) inHand(0) })
export const padUsed = () => { padT = performance.now(); inHand(1) }
export const padActive = () => performance.now() - padT < 20000
