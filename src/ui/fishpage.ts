/** Field notes, "Fish": a wall chart. Everything caught, drawn to one scale at its largest, over a ruler; what is still in the water is a pale shape at its usual size, with where to look. */
import type { Ctx } from '../core/types.ts'
import { FISH, fishLog } from '../fish/log.ts'
import { btn, cap, dated, el, esc, partOfDay, word } from './dom.ts'
import { lazyIcon } from './journal.ts'
import { miniMap } from './labels.ts'

export const hasFish = () => fishLog.kinds > 0
/** An item picture has air round it: cut away, so that its width is the length of the fish. */
const cut = new Map<string, string>(), shape = new Map<string, string>()
function trim(img: HTMLImageElement, id: string) {
  const done = cut.get(id); if (done) { if (img.src !== done) img.src = done; return }
  const w = img.naturalWidth, h = img.naturalHeight; if (!w) return; const c = el('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0)
  const d = g.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  if (x1 <= x0) return; const o = el('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d')!.drawImage(c, -x0, -y0); const u = o.toDataURL(); cut.set(id, u); img.style.aspectRatio = shape.set(id, String(Math.max(1.6, o.width / o.height))).get(id)!; img.src = u
}
function picture(id: string) { const i = el('img'); i.alt = ''; const u = cut.get(id); if (u) { i.src = u; i.style.aspectRatio = shape.get(id)! } else { i.style.opacity = '0'; i.onload = () => { const u = cut.get(id); if (!u) trim(i, id); else if (i.src !== u) { i.style.aspectRatio = shape.get(id)!; i.src = u } else { i.style.opacity = ''; i.onload = null } }; lazyIcon(i, id) } return i }
export const long = (cm: number) => `${cm < 100 ? Math.round(cm * 2) / 2 /* the log keeps halves */ : (cm / 100).toFixed(2)} ${cm < 100 ? 'cm' : 'm'}`

export function fishPage(ctx: Ctx, page: HTMLElement, pick: string, choose: (id: string) => void) {
  const list = el('div', 'scroll sheet waters'), side = el('aside', 'jnote'); page.append(list, side)
  const size = (f: typeof FISH[number]) => fishLog.of(f.id)?.best ?? f.cm.usual, big = [...FISH].sort((a, b) => size(b) - size(a)), mine = big.filter(f => fishLog.of(f.id)), rest = big.filter(f => !fishLog.of(f.id)), on = FISH.find(f => f.id === pick) ?? mine[0] ?? FISH[0]
  const own = picture(on.id) // before the chart's: pictures are drawn one after another, and this one is looked at
  // one's own first, to their own scale: a sturgeon nobody has met must not push three small perch off the page
  const sheet = (l: typeof FISH, title: string, note: string) => {
    if (!l.length) return; const span = Math.max(56, ...l.map(size)) * 1.03; list.append(el('h3', 'h2 sect', `<span>${title}</span><span class="soft num">${note}</span>`)); const chart = el('div', 'chart'); list.append(chart)
    const every = span > 160 ? 50 : span > 70 ? 20 : span > 30 ? 10 : 5; const rule = el('div', 'rule'); for (let c = 0; c <= span; c += every) { const t = el('i', 'num', String(c)); t.style.left = `calc((100% - 144px) * ${(c / span).toFixed(3)})`; rule.append(t) } rule.style.setProperty('--tick', `calc(100% * ${(every / 5 / span).toFixed(4)})`); rule.append(el('span', '', 'cm'))
    for (const f of l) { // the largest first: a chart on a wall has the big one at the top
      const c = fishLog.of(f.id), b = btn('', () => { ctx.audio.play('ui-click'); choose(f.id) }, `swims${c ? '' : ' un'}${f === on ? ' on' : ''}`), i = picture(f.id); b.dataset.id = f.id; const s = el('span', 'body'); s.style.width = `max(26px, calc((100% - 116px) * ${(size(f) / span).toFixed(3)}))`; s.append(i)
      b.append(s, el('span', 'tag', c ? `<b>${esc(f.name)}</b> <span class="num">${long(c.best)}</span>` : '?')); if (!c) b.setAttribute('aria-label', 'Not caught yet'); chart.append(b)
    }
    chart.append(rule)
  }
  sheet(mine, 'Caught, all to one scale', `${fishLog.kinds} of ${FISH.length}`); sheet(rest, 'Still in the water', String(rest.length))
  const c = fishLog.of(on.id), kept = c ? [c.kept && `${word(c.kept)} kept`, c.freed && `${word(c.freed)} let go`].filter(Boolean).join(', ') : ''
  side.innerHTML = c ? `<div class="plate water"></div><h3 class="h1">${esc(on.name)}</h3><p class="latin">${esc(on.latin)}</p><p class="desc">${esc(on.desc)}</p><dl><dt>Largest</dt><dd><b class="num">${long(c.best)}</b>, ${esc(c.bestAt)}, ${dated(c.bestDay)}</dd><dt>First</dt><dd>${cap(dated(c.day))}, ${partOfDay(c.hour)}</dd>${miniMap(c.x, c.z)}<dt>Caught</dt><dd>${cap(word(c.n))}${kept ? `: ${kept}` : ''}</dd></dl>`
    : `<div class="plate water un"></div><h3 class="h1">Still in the water</h3><p class="desc">${esc(on.hint)}</p>`
  side.querySelector('.plate')!.append(own)
}
