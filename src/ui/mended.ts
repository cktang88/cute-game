/** Field notes, "Mended": the valley as one large print, with a stamp where something works again and a pencilled ring where something does not yet. */
import type { Ctx } from '../core/types.ts'
import { valley, WORKS, type Work } from '../core/valley.ts'
import { riverCurve } from '../world/layout.ts'
import { btn, cap, el, esc, word } from './dom.ts'
import { valleyPrint } from './labels.ts'

const river = (x: number, z: number) => riverCurve.reduce((a, q) => Math.hypot(q[0] - x, q[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? q : a)
/** Where the stamp goes, moved a little where the village would be crowded. */
const AT: Record<Work, () => readonly [number, number]> = { footbridge: () => [60.5, 12.5], wheel: () => river(40, 116), mill: () => [104, 176], fountain: () => [26, -128], lost: () => [-66, -8], lamps: () => [-34, 122], bell: () => [122, 74], evening: () => [84, 134] }
/** What it is like now, as I would put it. */
const NOW: Record<Work, string> = {
  footbridge: 'A short way over the river. The post comes in the morning now, and Marlow sits in the middle of it and has nothing to say about bridges.',
  wheel: 'It goes round day and night, on a stone I cut. There is water in the channels, and the beds beside them see to themselves.',
  mill: 'You can see the sails from anywhere. There is bread, and there is the smell of bread, which is most of it.',
  fountain: 'The river runs along its shelf again and comes out in the middle of the village, where everybody has found some washing to do.',
  lost: 'He is home. There is a bench where I found him, in case it happens to anybody else.',
  lamps: 'Every lane has its lamps. It turns out a lot of people had been wanting to go out in the evening.',
  bell: 'It rings the hours, and they are the right hours. Nobody has said anything. Several people have been on time.',
  evening: 'There was a Long Evening. Nobody wanted to be the first to go home.',
}
const A = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"'
const MARK: Record<Work, string> = {
  footbridge: `<path ${A} d="M3 19q13-9 26 0M3 25h26M8 17v8M16 14.500v10.500M24 17v8"/>`, wheel: `<circle ${A} cx="16" cy="16" r="10"/><path ${A} d="M16 3v26M3 16h26M7 7l18 18M25 7L7 25"/>`,
  mill: `<path ${A} d="M12 29l2-13h4l2 13zM16 14L7 5M16 14l9-9M16 14l9 9M16 14l-9 9"/>`, fountain: `<path ${A} d="M5 24h22l-3 5H8zM16 24V11M16 11q-7-7-10 4M16 11q7-7 10 4M16 11q-3-5 0-8 3 3 0 8"/>`,
  lost: `<path ${A} d="M4 17h24M6 17v9M26 17v9M4 11h24M6 11v6M26 11v6"/>`, lamps: `<path ${A} d="M16 3v4M10 11l6-4 6 4zM11 11v11h10V11M9 22h14M16 14v5"/>`,
  bell: `<path ${A} d="M7 23q3-3 3-9a6 6 0 0 1 12 0q0 6 3 9zM16 5V3M14 27h4"/>`, evening: `<path ${A} d="M3 7q13 8 26 0M9 10v4M16 11v4M23 10v4"/><circle cx="9" cy="18" r="4" fill="currentColor"/><circle cx="16" cy="19.500" r="4" fill="currentColor"/><circle cx="23" cy="18" r="4" fill="currentColor"/>`,
}
const mark = (w: Work) => `<svg viewBox="0 0 32 32" aria-hidden="true">${MARK[w]}</svg>`
/** The page is there once there is something to put on it. */
export const anyMended = () => valley.count > 0
const seen = new Set<Work>()
export function mendedPage(ctx: Ctx, page: HTMLElement, pick: string, choose: (w: string) => void) {
  const all = Object.keys(WORKS) as Work[], done = all.filter(w => valley.has(w)).sort((a, b) => valley.since(b) - valley.since(a)), on = (all.includes(pick as Work) ? pick : done[0]) as Work, left = el('div', 'sheet mend'), side = el('aside', 'jnote'), print = el('div', 'mend-map', valleyPrint())
  for (const w of all) {
    const [x, z] = AT[w](), is = valley.has(w), b = btn(is ? mark(w) : '', () => { ctx.audio.play(is ? 'set' : 'ui-click'); choose(w) }, `stamp${is ? '' : ' un'}${w === on ? ' on' : ''}${is && !seen.has(w) ? ' fresh' : ''}`); if (is) seen.add(w); else seen.delete(w)
    b.style.left = `${((x + 256) / 512 * 200 - 4) / 1.92}%`; b.style.top = `${((z + 256) / 512 * 200 - 4) / 1.92}%`; b.setAttribute('aria-label', is ? WORKS[w] : 'Something here has stopped'); print.append(b)
  }
  left.append(print); page.append(left, side); const d = valley.since(on), days = ctx.clock.day - d
  side.innerHTML = valley.has(on) ? `<div class="plate mended">${mark(on)}</div><h3 class="h1">${esc(WORKS[on])}</h3><p class="desc">${esc(NOW[on])}</p><dl><dt>Since</dt><dd>Day ${d}${days > 0 ? `, ${days === 1 ? 'yesterday' : `${word(days)} days ago`}` : ', today'}</dd></dl>`
    : '<div class="plate mended un"><span class="ring"></span></div><h3 class="h1">Not yet</h3><p class="desc">Something here has stopped. Somebody will know what, if I am going that way.</p>'
  side.append(el('p', 'soft count', `${cap(word(done.length))} ${done.length === 1 ? 'thing works' : 'things work'} again.`))
}
