/**
 * Leads: what there is to do, where it starts, where to go now. One list for everybody (docs/refs/guidance.md).
 * Whoever owns a story registers it; ui draws the letters, the line on screen and the settings; explore draws the maps and the light in the world.
 *   leads.add({ id: 'wheel', title: 'The stopped waterwheel', who: 'Nettle', letter: '...', status, at, steps })
 *   leads.now            the one being followed, or null        leads.follow('wheel') / leads.follow(null)
 *   leads.list('open')   'new' = can be started and has not been, 'open' = under way, 'done'
 *   leads.watch(f)       runs now and whenever anything about any lead has changed
 * Nothing is stored about progress: status, place and steps are functions of the game's own state, asked again twice a second.
 */
import type { Emitter } from './events.ts'
import type { SaveApi } from './types.ts'
export interface Spot { x: number; z: number; /** its height, where that is the question: on the bridge, not under it */ y?: number; /** metres: a search area rather than a point */ r?: number; /** another space than the valley, e.g. 'house' */ space?: string }
export interface Step { /** plain and short, a verb first: 'Clear the branches out of the race' */ text: string; done: boolean; /** '2 of 3' */ count?: string; at?: Spot | null; /** out of reach for now, and what is missing, with a way to come by it: '75 petals short. The stall, a notice, or Fennimore.' Such a lead is not picked for the player, and steps down when it gets so; empty once it can be done */ short?: string }
export type LeadStatus = 'hidden' | 'new' | 'open' | 'done'
export interface LeadDef {
  id: string; /** what it is, plainly: 'The stopped waterwheel' */ title: string; /** the neighbour it is about */ who?: string
  /** the message that announces it, in the neighbour's own words. It must name the place and the first thing to do. */ letter?: string
  /** the main story comes first in every list */ main?: boolean
  status(): LeadStatus
  /** where it starts, and where to go when the current step has no place of its own */ at(): Spot | null
  /** all steps the player may know of by now, in order; the first that is not done is the current one */ steps?(): Step[]
}
export interface Lead extends LeadDef { state: LeadStatus; step: Step | null; spot: Spot | null; /** its letter has not been opened */ unread: boolean }
const all = new Map<string, Lead>(), read = new Set<string>(), subs = new Set<() => void>()
let events: Emitter | null = null, followed: string | null = null, /** the player said: nothing, thank you */ none = false, /** chosen for the player, not by them */ auto = false, key = '', t = 0, ready = false
/** Those that were out of reach at the last look: one the player picks even so is left alone. */
const stuck = new Set<string>(), can = (l: Lead) => !l.step?.short
const rank = (l: Lead) => (l.state === 'open' ? 0 : l.state === 'new' ? 10 : 20) + (l.main ? 0 : 5)
const tell = () => subs.forEach(f => { try { f() } catch (e) { console.error('[leads]', e) } })
function look() {
  const news: [string, LeadStatus][] = []
  for (const l of all.values()) try {
    const s = l.status(), steps = s === 'open' || s === 'new' ? l.steps?.() ?? [] : []; l.step = steps.find(q => !q.done) ?? null; l.spot = s === 'open' || s === 'new' ? l.step?.at ?? l.at() : null; if (l.spot) l.spot = leads.nearer?.(l) ?? l.spot
    if (s !== l.state) { l.state = s; news.push([l.id, s]) } l.unread = s === 'new' && !!l.letter && !read.has(l.id)
  } catch (e) { console.error('[lead]', l.id, e) }
  const f = followed ? all.get(followed) : null; if (!f || f.state === 'done' || f.state === 'hidden') followed = null
  if (followed && f && !can(f) && (auto || !stuck.has(f.id)) && leads.list().some(l => l !== f && can(l) && (l.state === 'open' || l.state === 'new' && !l.unread))) followed = null // never on top while there is nothing to be done about it
  stuck.clear(); for (const l of all.values()) if (!can(l)) stuck.add(l.id)
  if (auto && !none && f && !f.main && leads.list().some(l => l.main && l.state !== 'done' && can(l))) followed = null // a side job was only ever a stand-in
  if (!followed && !none) { auto = true; followed = (leads.list().find(l => l.main && l.state !== 'done' && can(l)) /* the story before a side job, even if its letter is still shut */ ?? leads.list().find(l => can(l) && (l.state === 'open' || l.state === 'new' && !l.unread)) ?? leads.list().find(l => l.main && l.state !== 'done'))?.id ?? null }
  const k = [...all.values()].map(l => `${l.id},${l.state},${l.unread},${l.step?.text},${l.step?.count},${l.step?.short},${l.spot?.x},${l.spot?.z},${l.spot?.r},${l.spot?.space}`).join('|') + followed
  if (k === key) return; key = k; tell(); if (ready) for (const [id, state] of news) events?.emit('lead', { id, state })
}
export const leads = {
  /** The very thing to handle next, once the player is near enough to see it (explore/site.ts): the mark sits on it, not on the middle of its place. */
  nearer: null as null | ((l: Lead) => Spot | null),
  add(d: LeadDef) { all.set(d.id, { ...d, state: 'hidden', step: null, spot: null, unread: false }) },
  get: (id: string) => all.get(id) ?? null,
  /** Under way first, then new; the main story before the rest. Without a state: everything that is not hidden. */
  list(state?: LeadStatus): Lead[] { return [...all.values()].filter(l => state ? l.state === state : l.state !== 'hidden').sort((a, b) => rank(a) - rank(b)) },
  /** what is followed was picked for the player, not by them */ get auto() { return auto },
  get now(): Lead | null { return followed ? all.get(followed) ?? null : null },
  follow(id: string | null) { auto = false; followed = id; none = id === null; look() },
  /** The letter was opened, or the neighbour has told it in person. */
  read(id: string) { read.add(id); if (!followed) none = false; look() },
  watch(f: () => void) { subs.add(f); f(); return () => { subs.delete(f) } },
  /** Ask everything again at once, instead of within half a second. */
  refresh: look,
  setup(e: Emitter, save: SaveApi) {
    events = e
    save.slice<{ r: string[]; f: string | null; n: boolean; a?: boolean }>('leads', {
      save: () => ({ r: [...read], f: followed, n: none, a: auto }),
      load: d => {
        read.clear(); for (const i of d.r) read.add(i)
        // Older saves did not distinguish an automatic suggestion from the player's choice.
        followed = d.f; none = d.n; auto = d.a ?? false
        // If they chose a task while short of supplies, the first look must respect it too.
        stuck.clear(); if (followed && !auto) stuck.add(followed)
      },
    })
  },
  /** Called by main once everything is loaded, then each frame. The first look is silent: a loaded game announces nothing again. */
  tick(dt: number) { if (!ready) { look(); ready = true; return } if ((t += dt) > 0.5) { t = 0; look() } },
}
