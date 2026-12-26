/**
 * Leads: what there is to do, where it starts, where to go now. One list for everybody (docs/refs/guidance.md).
 * Whoever owns a story registers it; ui draws the letters, the line on screen and the settings; explore draws the maps and the light in the world.
 *   leads.add({ id: 'wheel', title: 'The stopped waterwheel', who: 'Nettle', letter: '...', status, at, steps })
 *   leads.now            the one being followed, or null        leads.follow('wheel') / leads.follow(null)   only for the player's own choice; a scene or a place says leads.propose('wheel')
 *   leads.list('open')   'new' = can be started and has not been, 'open' = under way, 'done'
 *   leads.watch(f)       runs now and whenever anything about any lead has changed
 * Nothing is stored about progress: status, place and steps are functions of the game's own state, asked again twice a second.
 */
import type { Emitter, GameEvents } from './events.ts'
import { pace } from './pace.ts'
import type { SaveApi } from './types.ts'
export interface Spot { x: number; z: number; /** its height, where that is the question: on the bridge, not under it */ y?: number; /** metres: a search area rather than a point */ r?: number; /** another space than the valley, e.g. 'house' */ space?: string; /** what one is looking for there. Every search area has one */ look?: Look }
/** `say`: what it looks like and where it sits, 60 letters at most: 'Pale stones with a blue shine, low in grey rock'. `item`: its picture. `at`: where it really is; left out, the middle of the area. */
export interface Look { say: string; item?: string; at?: { x: number; z: number; y?: number } }
export interface Step { /** plain and short, a verb first: 'Clear the branches out of the race' */ text: string; done: boolean; /** '2 of 3' */ count?: string; at?: Spot | null; /** out of reach for now, and what is missing, with a way to come by it: '75 petals short. The stall, a notice, or Fennimore.' Such a lead is not picked for the player, and steps down when it gets so; empty once it can be done */ short?: string }
/** Set beside `at`: in place of the metres, where one is led by something to be seen: 'On to the next bow'. */
export interface Step { way?: string }
export type LeadStatus = 'hidden' | 'new' | 'open' | 'done'
export interface LeadDef {
  id: string; /** what it is, plainly: 'The stopped waterwheel' */ title: string; /** the neighbour it is about */ who?: string
  /** the message that announces it, in the neighbour's own words. It must name the place and the first thing to do. */ letter?: string
  /** a button in its letter that does the thing at once */ act?: { label: string; run(): void }
  /** the main story comes first in every list */ main?: boolean
  /** Its letter must come the day it is written. All others wait their turn: besides the story's own, one a day. */ urgent?: boolean
  status(): LeadStatus
  /** where it starts, and where to go when the current step has no place of its own */ at(): Spot | null
  /** all steps the player may know of by now, in order; the first that is not done is the current one */ steps?(): Step[]
}
export interface Lead extends LeadDef { state: LeadStatus; step: Step | null; spot: Spot | null; /** its letter has not been opened */ unread: boolean; /** when it last changed: the later, the higher */ turn: number; /** a riddle's own ring (explore/site.ts), which gives its hints itself */ riddle?: boolean }
const all = new Map<string, Lead>(), read = new Set<string>(), subs = new Set<() => void>()
let events: Emitter | null = null, followed: string | null = null, /** the player said: nothing, thank you */ none = false, /** chosen for the player, not by them */ auto = false, key = '', t = 0, ready = false
/** What the player picked themselves: it stays until it is done or they pick another. '' for nothing at all. A mark of their own on the map, or a job that is gone for an hour, only stands in front of it. */
let want: string | null = null
/** What the player has begun with their own hands, though nobody chose it: followed like the story, until something else is begun. */
/** Letters that have been let through, and the day of the last. */ let out = new Set<string>(), posted = 0, /** a save from before letters took turns */ old = false
let own: string | null = null, had = new Map<string, string>(), morning = false, since = 1e9
const did = (l: Lead) => l.state === 'done' ? 1e6 : l.steps?.().filter(s => s.done).length ?? 0
/** Seconds for which what one is busy with is not exchanged for something else one also did on the way. */ const HANDS = 60, /** and for which it stays on top after a step, though the next one is out of reach: its line says what is missing */ STAY = 600
const begun = (l: Lead) => !!l.steps?.().some(s => s.done), live = (l?: Lead | null) => !!l && (l.state === 'open' || l.state === 'new')
const can = (l: Lead) => !l.step?.short
const rank = (l: Lead) => (l.state === 'open' ? 0 : l.state === 'new' ? 10 : 20) + (l.main ? 0 : 5)
/** A search helps by itself: after 30 s inside the area it draws in around the thing, after 90 s it is the thing. Maps, light and card follow, for they all read `spot`. */
const NEARER = 30, PLAIN = 90
let sought = { key: '', t: 0 }
function seek(l: Lead, dt: number) {
  const s = l.spot, k = l.id + l.step?.text + l.step?.count; if (sought.key !== k) sought = { key: k, t: 0 }
  if (!s?.r || l.riddle) return; const p = leads.here?.(), e = s.look?.at ?? s; if (p && (s.space ?? 'world') === p.space && Math.hypot(p.x - s.x, p.z - s.z) < s.r + 6) sought.t += dt
  if (sought.t >= PLAIN) l.spot = { ...s, x: e.x, z: e.z, y: e.y, r: undefined }; else if (sought.t >= NEARER) l.spot = { ...s, x: e.x, z: e.z, r: Math.min(s.r, Math.max(5, s.r * 0.3)) }
}
let turns = 0
const tell = () => subs.forEach(f => { try { f() } catch (e) { console.error('[leads]', e) } })
function look(dt = 0) {
  const news: [string, LeadStatus][] = []
  for (const l of all.values()) try {
    let s = l.status(); if (s === 'new' && l.letter && !l.main && !out.has(l.id)) { const d = leads.clock?.(); if (!d || old || l.urgent || read.has(l.id) || followed === l.id || posted < d.day && (d.hour >= 7 || d.day < 2) && pace.may('post')) { out.add(l.id); if (d && !old) { posted = d.day; if (ready) pace.began() } } else s = 'hidden' }
    const steps = s === 'open' || s === 'new' ? l.steps?.() ?? [] : []; l.step = steps.find(q => !q.done) ?? null; l.spot = s === 'open' || s === 'new' ? l.step?.at ?? l.at() : null; if (l.spot) { const q = leads.nearer?.(l); l.riddle = !!q?.r; l.spot = q ?? l.spot }
    if (s !== l.state) { const was = l.state; l.state = s; if (ready) { l.turn = ++turns; if (l.id !== 'pin') { if (s === 'done') pace.ended(); else if (was === 'hidden') pace.began() } } news.push([l.id, s]) } l.unread = s === 'new' && !!l.letter && !read.has(l.id)
  } catch (e) { console.error('[lead]', l.id, e) }
  // something begun or carried on by hand is what the player is doing now, whatever was put forward before; not what the night or a ride has done
  const moved: Lead[] = []; since += dt
  for (const l of all.values()) try { const was = had.get(l.id), n = did(l); had.set(l.id, `${l.state},${n}`); if (!was || !live(l) || l.id === 'pin') continue; const [s, k] = was.split(','); if (n > (s === 'hidden' ? 0 : +k) && !(s === 'hidden' && l.state === 'new') /* its letter has only just come */) moved.push(l) /* only come upon is not begun: a place proposes itself (explore/site.ts) */ } catch (e) { console.error('[lead]', l.id, e) }
  if (ready && moved.length && !morning && !leads.led?.() && !none && want === null && (auto || !followed)) { const now = moved.find(l => l.id === followed); if (now) { own = now.id; since = 0 } else if (since > HANDS || followed !== own) { const l = moved.find(can); if (l) { followed = own = l.id; auto = true; since = 0 } } }
  if (ready && moved.length && !morning) pace.moved()
  morning = old = false; if (own && !live(all.get(own))) own = null
  const f = followed ? all.get(followed) : null; if (!live(f)) followed = null
  if (want && all.get(want)?.state === 'done') want = null
  if (want !== null && (auto || !followed) && (want === '' ? !followed : live(all.get(want)))) { followed = want || null; none = !want; auto = false }
  const warm = !!f && own === f.id && since < STAY // a key in the paw, and the card would be about somebody's waterwheel
  if (followed && f && auto && !can(f) && !warm && leads.list().some(l => l !== f && can(l) && (l.state === 'open' || l.state === 'new' && !l.unread))) followed = null // never on top while there is nothing to be done about it
  if (auto && !none && f && !f.main && !((begun(f) || own === f.id) && (can(f) || warm)) && leads.list().some(l => l.main && l.state !== 'done' && can(l))) followed = null // a side job was only ever a stand-in
  if (!followed && !none) { auto = true; followed = (leads.list().find(l => l.main && l.state !== 'done' && can(l)) /* the story before a side job, even if its letter is still shut */ ?? leads.list().find(l => can(l) && (l.state === 'open' || l.state === 'new' && !l.unread)) ?? leads.list().find(l => l.main && l.state !== 'done'))?.id ?? null }
  if (followed) seek(all.get(followed)!, dt)
  const k = [...all.values()].map(l => `${l.id},${l.state},${l.unread},${l.step?.text},${l.step?.count},${l.step?.short},${l.spot?.x},${l.spot?.z},${l.spot?.r},${l.spot?.space}`).join('|') + followed
  if (k === key) return; key = k; tell(); if (ready) for (const [id, state] of news) events?.emit('lead', { id, state })
}
export const leads = {
  /** The very thing to handle next, once the player is near enough to see it (explore/site.ts): the mark sits on it, not on the middle of its place. */
  nearer: null as null | ((l: Lead) => Spot | null),
  /** Where the player is while free to look about, or null. Set by ui. */
  here: null as null | (() => { x: number; z: number; space: string } | null),
  /** The player is being taken along, in the wagon or a basket: what is passed was not begun by hand. Set by ui. */
  led: null as null | (() => boolean),
  /** The day and the hour, for the post. Set by main. */
  clock: null as null | (() => { day: number; hour: number }),
  /** 0: only what it looks like. 1: nearer. 2: the place itself. */
  get hint() { return sought.t >= PLAIN ? 2 : sought.t >= NEARER ? 1 : 0 },
  add(d: LeadDef) { all.set(d.id, { ...d, state: all.get(d.id)?.state ?? 'hidden', step: null, spot: null, unread: false, turn: all.get(d.id)?.turn ?? 0 }) },
  get: (id: string) => all.get(id) ?? null,
  /** Under way first, then new; the main story before the rest. Without a state: everything that is not hidden. */
  list(state?: LeadStatus): Lead[] { return [...all.values()].filter(l => state ? l.state === state : l.state !== 'hidden').sort((a, b) => rank(a) - rank(b)) },
  /** The few that lie on top: what one is doing, the story, and then whatever came last. The rest is still there, for another day. */
  front(n = 3): Lead[] { const l = leads.list().filter(q => live(q) && q.id !== 'pin'), f = leads.now, m = l.find(q => q.main && can(q)); return l.sort((a, b) => +(b === f) - +(a === f) || +(b === m) - +(a === m) || +can(b) - +can(a) || b.turn - a.turn).slice(0, n) },
  /** Several letters can point to the same board. A specific letter must
   * never open another one's page, even if its own marker has disappeared. */
  forMap({ x, z, lead }: GameEvents['map:show']): Lead | undefined {
    return leads.list().find(l => (lead === undefined || lead === l.id) && l.id !== 'pin' && l.spot && Math.hypot(l.spot.x - x, l.spot.z - z) < 1)
  },
  /** what is followed was picked for the player, not by them */ get auto() { return auto },
  get now(): Lead | null { return followed ? all.get(followed) ?? null : null },
  follow(id: string | null) { if (id !== 'pin') want = id ?? ''; else if (followed !== 'pin') want = none ? '' : auto ? null : followed; auto = false; followed = id; none = id === null; look() },
  /** The place one has walked into proposes its own job. Never over a choice, never over something begun or the story; what a neighbour has just `told` in person only gives way to a choice. Says whether it is followed now. */
  propose(id: string, told = false): boolean {
    const l = all.get(id), n = leads.now; if (!l) return false; if (n === l) return true
    if (none || want !== null || n && (!auto || !told && (begun(n) || n.main))) return false
    followed = id; auto = true; look(); return leads.now === l
  },
  /** The letter was opened, or the neighbour has told it in person. */
  read(id: string) { read.add(id); if (!followed) none = false; look() },
  watch(f: () => void) { subs.add(f); f(); return () => { subs.delete(f) } },
  /** Ask everything again at once, instead of within half a second. */
  refresh: () => look(),
  setup(e: Emitter, save: SaveApi) {
    events = e; e.on?.('day', () => { morning = true })
    pace.busy = () => { const p = leads.here?.(), s = leads.now?.spot; return leads.led?.() || !!leads.here && !p || !!p && !!s && !s.r && (s.space ?? 'world') === p.space && Math.hypot(p.x - s.x, p.z - s.z) < 25 }
    save.slice<{ r: string[]; f: string | null; n: boolean; a?: boolean; w?: string | null; o?: string | null; u?: string[]; p?: number }>('leads', {
      save: () => ({ r: [...read], f: followed, n: none, a: auto, w: want, o: own, u: [...out], p: posted }),
      load: d => {
        read.clear(); for (const i of d.r) read.add(i); own = d.o ?? null; out = new Set(d.u); posted = d.p ?? 0; old = !d.u; had = new Map(); since = 1e9
        // Older saves did not distinguish an automatic suggestion from the player's choice.
        followed = d.f; none = d.n; auto = d.a ?? false
        want = d.w !== undefined ? d.w : none ? '' : auto || followed === 'pin' ? null : followed
      },
    })
  },
  /** Called by main once everything is loaded, then each frame. The first look is silent: a loaded game announces nothing again. */
  tick(dt: number) { pace.tick(dt); if (!ready) { look(); ready = true; return } if ((t += dt) > 0.5) { look(t); t = 0 } },
}
