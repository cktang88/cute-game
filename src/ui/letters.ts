/** Knowing what to do (docs/refs/guidance.md): the Letters page in the field notes, the letter that slides in when it arrives, and the line under the day. All of it is drawn from src/core/leads.ts. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { leads, type Lead } from '../core/leads.ts'
import { settings } from '../core/settings.ts'
import { openMap } from '../explore/map.ts'
import { btn, el, esc, touch } from './dom.ts'
import { face, hasFace } from './faces.ts'
import { indoors } from './homeward.ts'
import { roomAt } from '../house/plan.ts'
import { nextDoor } from './indoors.ts'
import { stairs, zoneNow } from '../house/light.ts'
import { heightAt, waterAt } from '../world/layout.ts'
import { uiIcon } from './icons.ts'

const stampOf = (l: Lead) => l.who && hasFace(l.who) ? `<img alt="" src="${face(l.who)}">` : uiIcon(l.state === 'open' ? 'lead' : 'letter')
const em = (s: string) => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>')
export const unread = () => leads.list().filter(l => l.unread)

// ---------------------------------------------------------------- how far, and which way
const F = new THREE.Vector3(), HOUSE = { x: -8, z: 62 }
/** Which side of a search area, once it is plain enough to say. North is up on every map. */
const side = (c: { x: number; z: number; r?: number }, p: { x: number; z: number }) => { const x = p.x - c.x, z = p.z - c.z, d = Math.hypot(x, z); return d < (c.r ?? 0) * 0.25 ? ', near the middle' : `, on the ${['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][(Math.round(Math.atan2(x, -z) / (Math.PI / 4)) + 8) % 8]} side` }
/** What to look for, once one is about there. */
const looking = (ctx: Ctx, l: Lead) => { const s = l.spot, k = s?.look; if (!s || !k || ctx.space.id !== (s.space ?? 'world')) return null; const p = ctx.player.position; return Math.hypot(p.x - s.x, p.z - s.z) < (s.r ?? 0) + 25 ? k : null }
/** Where the player comes out of the house, and goes in again. */
const PORCH = { x: -8, z: 66.6 }
/** Where to point while the thing itself is behind walls: the next doorway or stair on the way to it, or the front door. */
export function doorTo(ctx: Ctx, l: Lead): { x: number; z: number; far: number; porch?: boolean } | null {
  const s = l.spot, p = ctx.player.position, here = ctx.space.id; if (!s) return null; const there = s.space ?? 'world'
  if (here === 'world') return there === 'house' ? { ...PORCH, far: Math.hypot(PORCH.x - p.x, PORCH.z - p.z), porch: true } : null
  if (here !== 'house' || !indoors(ctx)) return null; if (there === 'house') return nextDoor(p, s)
  return there === 'world' && Math.hypot(s.x - HOUSE.x, s.z - HOUSE.z) >= 9 ? nextDoor(p, null) : null
}
const turnTo = (ctx: Ctx, x: number, z: number) => { ctx.cam.camera.getWorldDirection(F); const p = ctx.player.position, dx = x - p.x, dz = z - p.z; return Math.atan2(F.x * dz - F.z * dx, F.x * dx + F.z * dz) }
/** Metres and a direction on screen (0 = ahead, clockwise), or words where a distance would say nothing. */
export function way(ctx: Ctx, l: Lead): { text: string; turn: number | null } {
  const s = l.spot; if (!s) return { text: '', turn: null }; const here = ctx.space.id, there = s.space ?? 'world'
  if (here === 'house' && there === 'world' && indoors(ctx) && Math.hypot(s.x - HOUSE.x, s.z - HOUSE.z) < 9) return { text: 'Here, indoors', turn: null }
  if (here === 'house' && there === 'world' && zoneNow() === 'lighthouse' && stairs.to && Math.hypot(s.x - stairs.to.x, s.z - stairs.to.z) < 9) return { text: 'Up the stairs', turn: null }
  const door = doorTo(ctx, l), m = door ? door.far > 30 ? Math.round(door.far / 5) * 5 : Math.max(1, Math.round(door.far)) : 0
  if (here !== there) return { text: (there === 'house' ? 'At home' : here === 'house' ? 'Outside' : 'Elsewhere') + (door?.porch && m > 3 ? `, ${m} m` : ''), turn: door ? turnTo(ctx, door.x, door.z) : null }
  const p = ctx.player.position, dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz); if (l.step?.way) return { text: l.step.way, turn: turnTo(ctx, s.x, s.z) }; if (s.r && d < s.r) return { text: s.look ? `Somewhere here${s.look.at && leads.hint < 1 ? side(s, s.look.at) : ''}` : 'Somewhere here', turn: null }; const up = s.y === undefined ? 0 : s.y - p.y; if (d < 9 && Math.abs(up) > 1.8) return { text: up > 0 ? 'Above you' : 'Below you', turn: null }
  if (here === 'house') { const r = roomAt(s.x, s.z); if (r && r.id !== roomAt(p.x, p.z)?.id) return { text: `In the ${r.name.toLowerCase().replace(/^the /, '')}${door ? `, ${m} m` : ''}`, turn: door ? turnTo(ctx, door.x, door.z) : null } }
  if (d < 4) return { text: 'Here', turn: null }
  ctx.cam.camera.getWorldDirection(F); const rise = (s.y ?? (here === 'world' ? Math.max(heightAt(s.x, s.z), waterAt(s.x, s.z)) : p.y)) - p.y, lift = Math.abs(rise) > 9 && Math.abs(rise) > d * 0.09 ? rise > 0 ? ', up above' : ', down below' : ''
  return { text: `${d > 30 ? Math.round(d / 5) * 5 : Math.round(d)} m${lift}`, turn: Math.atan2(F.x * dz - F.z * dx, F.x * dx + F.z * dz) }
}

// ---------------------------------------------------------------- the page
const TICK = '<svg class="pen" viewBox="0 0 64 56" aria-hidden="true"><path pathLength="1" d="M7 31q6 3 12 17Q31 21 58 5"/></svg>'
/** The list shows this many; the rest lies under a button, so that nobody has to choose from twelve. */
const FEW = 3; let more = false
export function lettersPage(ctx: Ctx, page: HTMLElement, pick: string, choose: (id: string) => void) {
  const all = leads.list(), list = el('div', 'scroll sheet post'), side = el('aside', 'missive'); page.classList.add('letters'); page.append(list, side)
  if (!all.length) { list.append(el('p', 'blank', 'No post yet. Somebody is probably still looking for a pen.')); side.remove(); page.classList.add('one'); return }
  const on = all.find(l => l.id === pick) ?? unread()[0] ?? leads.now ?? all[0]; if (on.unread) leads.read(on.id)
  const part = (t: string, l: Lead[]) => {
    if (!l.length) return; if (t) list.append(el('h3', 'h2 sect', `<span>${t}</span>`))
    for (const q of l) {
      const b = btn(`<span class="stampy">${stampOf(q)}</span><span class="grow"><b>${esc(q.title)}</b><small>${q.unread ? `A letter${q.who ? ` from ${esc(q.who)}` : ''}` : q.state === 'done' ? 'Done' : esc(q.step?.text ?? '')}${q.step?.count && !q.unread ? ` <span class="num">${esc(q.step.count)}</span>` : ''}</small></span>${q === leads.now ? `<i class="flame">${uiIcon('lead')}</i>` : ''}`, () => { ctx.audio.play('ui-click'); choose(q.id) }, `env${q === on ? ' on' : ''}${q.unread ? ' sealed' : ''}${q.state === 'done' ? ' past' : ''}`); b.dataset.id = q.id; list.append(b)
    }
  }
  // the marked one first; then the letter being read, so that nobody loses their place; then whatever came last
  const live = all.filter(l => l.state === 'new' || l.state === 'open'), top = [...new Set([...live.filter(l => l === leads.now), ...live.filter(l => l === on && (!leads.now || !leads.front(FEW).includes(l))), ...leads.front(FEW)])].slice(0, FEW), under = live.filter(l => !top.includes(l)).sort((a, b) => b.turn - a.turn)
  part('', top)
  if (under.length) { const b = btn(more ? 'Put the others back' : 'Others, in the drawer', () => { ctx.audio.play('ui-click'); more = !more; choose(on.id) }, 'btn quiet post-more'); b.setAttribute('aria-expanded', String(more)); list.append(b); if (more) part('In the drawer', under) }
  part('Done', all.filter(l => l.state === 'done'))
  const w = way(ctx, on), steps = on.steps?.() ?? [], cur = steps.findIndex(s => !s.done)
  const read = el('div', 'scroll'); side.append(read); read.innerHTML = `<div class="paper"><span class="postage">${stampOf(on)}</span><h3 class="h1">${esc(on.title)}</h3>${on.letter ? on.letter.split('\n').map(p => `<p>${em(p)}</p>`).join('') : `<p class="soft">Nobody wrote to me about this one. ${on.who ? `${esc(on.who)} knows something about it.` : 'I found it myself.'}</p>`}</div>`
    + (on.state === 'done' ? `<p class="fin">${TICK}<b>Done.</b></p>` : steps.length ? `<ol class="steps">${steps.map((s, i) => `<li class="${s.done ? 'done' : i === cur ? 'now' : ''}"><i>${s.done ? TICK : ''}</i><span>${esc(s.text)}${s.count && !s.done ? ` <b class="num">${esc(s.count)}</b>` : ''}${s.short && i === cur ? `<small class="short">${esc(s.short)}</small>` : ''}</span></li>`).join('')}</ol>` : '')
  if (on.state === 'done') return
  const f = el('div', 'row pin sending'), act = on.act; if (act) f.append(btn(act.label, () => { ctx.audio.play('ui-click'); ctx.ui.close(); act.run() }, 'btn main')); const mine = leads.now?.id === on.id
  if (mine) f.append(el('span', 'btn small following', `${uiIcon('lead')}<span>Following</span>`), btn('Stop', () => { ctx.audio.play('ui-close'); leads.follow(null); choose(on.id) }, 'btn quiet')) /* two buttons: a second press on the first must not undo it */
  else f.append(btn('Follow this', () => { ctx.audio.play('set'); leads.follow(on.id); choose(on.id) }, act ? 'btn' : 'btn main'))
  if (on.spot && !on.spot.space) f.append(btn('Show on the map', () => {
    const look = { x: on.spot!.x, z: on.spot!.z, lead: on.id }
    ctx.audio.play('ui-click'); ctx.events.emit('map:show', look)
    if (ctx.ui.openPanel !== 'map') { ctx.ui.close(); openMap(undefined, look) }
  }, 'btn quiet'))
  if (w.text) f.append(el('span', 'soft num', w.text)); side.append(f)
}

/** How far off what one is doing lies, to the edge of its place; through the door if it is behind one. Null: nowhere in particular. */
function farOff(ctx: Ctx, l: Lead): number | null {
  const s = l.spot; if (!s) return null; const p = ctx.player.position
  return (s.space ?? 'world') === ctx.space.id ? Math.max(0, Math.hypot(s.x - p.x, s.z - p.z) - (s.r ?? 0)) : doorTo(ctx, l)?.far ?? null
}
/** With no help on the map the card comes up only this near, metres; with a little, the number of metres does. */
const NEAR = 50

// ---------------------------------------------------------------- on screen
export class Post {
  line = btn('', () => this.open(leads.now?.id ?? unread()[0]?.id), 'leadline'); card = btn('', () => this.open(this.showing), 'arrival')
  private showing = ''; private left = 0; private rest = 4; private queue: string[] = []; private told = new Set<string>(); private last = ''; private ending: Lead | null = null; private endT = 0; private t = 0; private badge: HTMLElement | null = null; private count = -1; private first = 6; private close = false
  constructor(private ctx: Ctx, root: HTMLElement, private page: (id: string) => void, private signing: () => boolean) {
    root.append(this.line, this.card); this.card.setAttribute('role', 'status'); this.line.setAttribute('aria-label', 'What I am doing')
    ctx.events.on('lead', ({ id, state }) => { const l = leads.get(id); if (!l) return
      if (state === 'new' && l.unread) this.queue.push(id); if (state !== 'new') this.queue = this.queue.filter(q => q !== id)
      if (state === 'done') { this.ending = l; this.endT = 4.5; this.last = '' } })
  }
  private open(id?: string) { this.ctx.audio.play('ui-click'); this.hide(); this.page(id ?? '') }
  private hide() { this.left = 0; this.card.classList.remove('on'); this.rest = 1.5 }
  /** The one key: whatever has just come, or else the newest that is unopened. */
  read() { this.open(this.showing && this.left > 0 ? this.showing : unread()[0]?.id ?? leads.now?.id) }
  /** The other key: the next thing on the list, and round again. */
  next() {
    const l = leads.front().sort((a, b) => a.id < b.id ? -1 : 1) /* round the same three, whichever is on top */; if (!l.length) { this.ctx.ui.toast('Nothing that needs me just now.'); return }
    this.ending = null; const i = l.findIndex(q => q === leads.now); if (l.length === 1 && i === 0) { this.ctx.ui.toast('That is the only thing there is to do.'); return } leads.follow(l[(i + 1) % l.length].id); this.ctx.audio.play('ui-click'); this.t = 0
  }
  update(dt: number, key: { read: string; next: string }) {
    leads.here ??= () => { const c = this.ctx, p = c.player.position; return c.input.locked || c.ui.openPanel ? null : { x: p.x, z: p.z, space: c.space.id } }; leads.led ??= () => !!this.ctx.player.carried
    const free = !this.ctx.input.locked && !this.ctx.ui.openPanel, off = settings.guide === 'off'
    // an unopened letter from last time says so once, a little after the game is entered
    if (this.first > 0 && free && (this.first -= dt) <= 0 && !this.queue.length && !this.told.size) { const u = unread()[0]; if (u) this.queue.push(u.id) }
    if (this.left > 0) { if (!this.ctx.ui.openPanel) this.left -= dt; /* a rod or a talk does not keep it for later: the dot on the button does */ if (this.left <= 0 || !leads.get(this.showing)?.unread) this.hide() }
    else if (free && !this.ctx.player.carried /* nothing drops across a kite or a boat */ && !off && !this.signing() && (this.rest -= dt) < 0 && this.queue.length && (this.rest < -8 || !document.querySelector('.toasts > .toast'))) {
      const l = leads.get(this.queue.shift()!); if (l?.unread) { this.told.add(l.id); this.showing = l.id; this.left = 8; this.card.innerHTML = `<span class="stampy">${stampOf(l)}</span><span class="grow"><small>${l.who ? `A letter from ${esc(l.who)}` : 'A letter'}</small><b>${esc(l.title)}</b></span>${touch ? '<span class="tap">Read</span>' : `<kbd>${key.read}</kbd>`}`; void this.card.offsetWidth; this.card.classList.add('on') }
    }
    if ((this.t -= dt) > 0 && !this.ending) return; this.t = 0.1
    const n = unread().length; if (n !== this.count || !this.badge?.isConnected) { this.count = n; this.badge ??= el('em', 'badge num'); const b = document.querySelector('.menu-b[data-id=letters]'); if (b) { b.append(this.badge); this.badge.hidden = !n; b.setAttribute('aria-label', n ? 'Letters, one unopened' : 'Letters') } }
    if (this.ending && (this.endT -= dt) < 0) this.ending = null
    const now = leads.now, d = now && now.id !== 'pin' ? farOff(this.ctx, now) : null; this.close = d !== null && d < NEAR + (this.close ? 10 : 0) /* no flicker at the edge */
    const far0 = off && !this.close && now?.id !== 'pin' && !(this.ending && this.line.classList.contains('on'))
    const l = this.ending ?? now, u = off ? null : !l ? unread()[0] : null, idle = !off && !l && !u && this.ctx.clock.day < 4 && !this.signing() && leads.front(1).length > 0 /* somebody new, with nothing marked: where the list is, and no more than that */; if (far0 || !l && !u && !idle) { this.line.classList.remove('on'); this.last = ''; return }
    const many = leads.list().filter(q => q.state === 'open' || q.state === 'new').length > 1, cap1 = !touch && many && !this.ending && key.next ? `<kbd>${key.next}</kbd>` : ''
    const look = l && !this.ending ? looking(this.ctx, l) : null, id = this.ending ? 'end' + l!.id : l ? l.id + l.step?.text + l.step?.count + l.step?.short + cap1 + (look?.say ?? '') : u ? 'u' + u.id : 'idle'
    if (id !== this.last) {
      const same = l && this.line.dataset.lead === l.id; this.last = id; this.line.dataset.lead = l?.id ?? ''; this.line.classList.toggle('ending', !!this.ending)
      this.line.innerHTML = this.ending ? `<i>${TICK}</i><span class="grow"><small>${esc(l!.title)}</small><b>Done</b></span>` : l ? `<i>${uiIcon('lead')}</i><span class="grow"><small>${esc(l.title)}</small><b>${esc(l.step?.text ?? 'Go and see')}${l.step?.count ? ` <span class="num">${esc(l.step.count)}</span>` : ''}</b>${l.step?.short ? `<small class="short">${esc(l.step.short)}</small>` : ''}${look ? `<span class="lookfor">${look.item && this.ctx.items.has(look.item) ? `<img alt="" src="${this.ctx.items.icon(look.item)}">` : ''}<span>${esc(look.say)}</span></span>` : ''}<span class="far"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2l6 15-6-3.500L4 17z"/></svg><span class="num"></span></span></span>${cap1}`
        : !u ? `<i>${uiIcon('letter')}</i><span class="grow"><small>Nothing in particular</small><b>See what people have asked</b></span>${touch ? '' : `<kbd>${key.read}</kbd>`}`
        : `<i>${uiIcon('letter')}</i><span class="grow"><small>In the post</small><b>${u!.who ? `A letter from ${esc(u!.who)}` : 'A letter'}</b></span>${touch ? '' : `<kbd>${key.read}</kbd>`}`
      this.line.classList.remove('step', 'fresh'); void this.line.offsetWidth; this.line.classList.add(same ? 'step' : 'fresh')
    }
    this.line.classList.add('on'); const far = this.line.querySelector<HTMLElement>('.far'); if (far && l) { const w = way(this.ctx, l); far.hidden = !w.text; far.lastElementChild!.textContent = settings.help === 'little' && l.id !== 'pin' && !this.close ? w.text.replace(/^\d+ m/, 'That way') : w.text; const s = far.firstElementChild as SVGElement; s.style.display = w.turn === null ? 'none' : ''; if (w.turn !== null) s.style.transform = `rotate(${w.turn.toFixed(2)}rad)` }
  }
}
