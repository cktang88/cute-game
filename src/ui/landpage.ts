/** Field notes, "Lands": the six round the valley. A page of its own once the first has been stood in; the others are bare paper until then. */
import type { Ctx } from '../core/types.ts'
import { landAt, LANDS, type LandId, type LandWeights } from '../world/lands.ts'
import { btn, cap, el, esc } from './dom.ts'
import { uiIcon } from './icons.ts'
import { type SignId, signPath, SIGNS } from '../explore/makers.ts'
import { knows } from '../explore/places/signs.ts'
import { found } from '../explore/state.ts'
import { nightPages } from './registry.ts'
import { labelArt, miniMap } from './labels.ts'

export type Met = Partial<Record<LandId, { d: number; h: number }>>
export const SIX = LANDS.filter(l => l.id !== 'valley')
/** What one says of it afterwards. Never what there is to do there: that is for the letters. */
const SAYS: Record<LandId, string> = {
  valley: '', saltings: 'Where the river stops being a river. The sea went out one evening, and is taking its time.', drowned: 'Black water, very still. Everything here stands on one leg or on stilts.',
  elderwood: 'Nobody has ever cut a tree here. One lowers one\u2019s voice without being asked.', whitecap: 'All our water starts up here, and takes its time about leaving.',
  heath: 'Mostly sky. Hold on to your hat, and to any sheep.', amber: 'Warm stone, gold grass, and a smell of figs. The rain goes round.',
}
/** The old mark of a land: not a word about it before it has been learnt, and never how it is read. */
const MARK: Partial<Record<LandId, SignId>> = { saltings: 'water', drowned: 'stone', elderwood: 'seed', whitecap: 'star', heath: 'wind', amber: 'sun' }
/** The tide comes and goes again once the mirror is awake. */
const says = (id: LandId) => id === 'saltings' && found.has('work-tide') ? 'Where the river stops being a river. The sea has the last word, twice a day.' : SAYS[id]
/** Something more for a land's page, from whoever makes it: a line with a heading, or null while there is nothing to tell. */
export interface LandNote { title: string; text: string }
const notes: ((id: LandId) => LandNote | null)[] = []
export function registerLandNote(f: (id: LandId) => LandNote | null) { notes.push(f) }

const w = { valley: 1, saltings: 0, drowned: 0, elderwood: 0, whitecap: 0, heath: 0, amber: 0 } as LandWeights; let t = 0
/** Stood in for the first time, and well inside it, not on the border: noted, with its name on a label. */
export function meetLands(ctx: Ctx, met: Met, dt: number) {
  if ((t -= dt) > 0) return; t = 0.7; if (ctx.space.id !== 'world') return; const p = ctx.player.position; if (landAt(p.x, p.z, w).valley > 0.3) return
  const l = SIX.find(l => w[l.id] > 0.7); if (!l || met[l.id]) return; met[l.id] = { d: ctx.clock.day, h: ctx.clock.hour }; ctx.ui.banner(l.name, says(l.id))
}
const way = (x: number, z: number) => `${Math.abs(z) > Math.abs(x) * 0.5 ? z < 0 ? 'north' : 'south' : ''}${Math.abs(x) > Math.abs(z) * 0.5 ? x < 0 ? 'west' : 'east' : ''}`
export function landPage(ctx: Ctx, page: HTMLElement, met: Met, when: (s: { d: number; h: number }) => string, pick: string, choose: (id: string) => void) {
  const list = el('div', 'scroll sheet'), side = el('aside', 'jnote'), n = SIX.filter(l => met[l.id]).length, at = SIX.find(l => l.id === pick) ?? SIX.find(l => met[l.id]) ?? SIX[0]; page.append(list, side)
  list.append(el('h3', 'h2 sect', `<span>Round the valley</span><span class="soft num">${n} of ${SIX.length}</span>`)); const g = el('div', 'album six')
  for (const l of SIX) { const s = met[l.id], b = btn(s ? `${labelArt('land-' + l.id)}<b>${esc(l.name)}</b>` : `<span class="gone">${uiIcon('pin')}</span>`, () => { ctx.audio.play('ui-click'); choose(l.id) }, `lab${s ? '' : ' un'}${l === at ? ' on' : ''}`); if (!s) b.setAttribute('aria-label', `Not seen yet, ${way(l.x, l.z)}`); g.append(b) } list.append(g)
  const got = nightPages(); if (got.length) { list.append(el('h3', 'h2 sect', `<span>One Thursday</span><span class="soft num">${got.length} of ${SIX.length}</span>`)); const box = el('div', 'nights')
    SIX.forEach((l, i) => { const q = got.find(n => n.land === l.id); box.append(q ? el('blockquote', `n${i}`, `<p>${esc(q.text)}</p><cite>${esc(q.who)}, ${esc(l.name.replace(/^The /, 'the '))}</cite>`) : el('span', 'gap')) }); list.append(box) }
  const mark = MARK[at.id], s = met[at.id], more = s ? notes.map(f => f(at.id)).filter((x): x is LandNote => !!x) : []
  side.innerHTML = s ? `<div class="plate art">${labelArt('land-' + at.id)}</div><h3 class="h1">${esc(at.name)}</h3><p class="desc">${esc(says(at.id))}</p><dl><dt>First seen</dt><dd>${cap(when(s))}</dd><dt>From the house</dt><dd>${cap(way(at.x, at.z))}, over the rim</dd>${mark && knows(mark) ? `<dt>The old mark</dt><dd class="oldmark"><svg viewBox="-1.05 -1.05 2.1 2.1" aria-hidden="true"><path d="${signPath(mark)}"/></svg>${esc(SIGNS[mark].name)}</dd>` : ''}${more.map(m => `<dt>${esc(m.title)}</dt><dd>${esc(m.text)}</dd>`).join('')}</dl>${miniMap(at.x, at.z)}`
    : `<div class="plate un"><span class="gone">${uiIcon('pin')}</span></div><h3 class="h1">Bare paper</h3><p class="desc">There is something ${way(at.x, at.z)} of the valley. Nobody has written it down here yet.</p>`
}
