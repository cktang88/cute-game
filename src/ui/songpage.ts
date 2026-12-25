/** Field notes, "Songbook": every piece heard so far, to put on, to love or to be rid of; and the small line when a piece begins. */
import type { Ctx } from '../core/types.ts'
import { songs } from './audio/songs.ts'
import { btn, el, esc, seedOf } from './dom.ts'
import { uiIcon } from './icons.ts'
import { settings, setSettings, type Settings } from '../core/settings.ts'

type Song = ReturnType<typeof songs.list>[number]
export const hasSongs = () => songs.list().some(s => s.found)
const INKS = [['#c0265a', '#f6b4bf'], ['#1b4a45', '#6fcabb'], ['#2b7f95', '#fbe3e0'], ['#f4b83a', '#14302f'], ['#5b3f7d', '#f4b83a'], ['#e4eee2', '#c0265a']]
/** A gramophone record with a label of its own. */
export function disc(s: { id: string }) { const [a, b] = INKS[seedOf(s.id) % INKS.length], k = seedOf(s.id + 'k') % 3
  return `<svg class="disc" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#122826"/>${[43, 38, 33, 28].map(r => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="#e4eee2" stroke-width=".7" opacity=".22"/>`).join('')}<path d="M50 6A44 44 0 0 1 88 28L62 43A14 14 0 0 0 50 36z" fill="#e4eee2" opacity=".1"/><circle cx="50" cy="50" r="19" fill="${a}"/>${k === 0 ? `<path d="M31 50a19 19 0 0 0 38 0z" fill="${b}"/>` : k === 1 ? `<circle cx="50" cy="50" r="11" fill="${b}"/>` : `<path d="M50 31v38M36.600 36.600l26.800 26.800M63.400 36.600 36.600 63.400M31 50h38" stroke="${b}" stroke-width="3.500"/>`}<circle cx="50" cy="50" r="2.600" fill="#e4eee2"/></svg>` }
/** How long the quiet between pieces is; the same three words in Settings. */
export function howOften(ctx: Ctx) { const t = el('div', 'tabs seg'); for (const [v, n] of [['often', 'Often'], ['sometimes', 'Sometimes'], ['rarely', 'Rarely']] as [Settings['musicHow'], string][]) { const b = btn(n, () => { ctx.audio.play('ui-click'); setSettings({ musicHow: v }); t.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', String(x === b))) }, ''); b.setAttribute('aria-selected', String(settings.musicHow === v)); t.append(b) } return t }

export function songPage(ctx: Ctx, page: HTMLElement) {
  const list = el('div', 'scroll sheet tunes'), side = el('aside', 'player'); page.append(list, side); page.classList.add('songbook'); let sig = '', now: string | undefined = 'none'
  const row = (s: Song) => {
    const r = el('div', `tune${s.id === now ? ' on' : ''}${s.never ? ' crossed' : ''}`); r.dataset.id = s.id
    const p = btn(`${disc(s)}<span class="grow"><b>${esc(s.title)}</b><small>${esc(s.by)}${s.where ? ` · ${esc(s.where)}` : ''}</small></span>`, () => songs.play(s.id), 'put'); p.setAttribute('aria-label', `Play ${s.title}`)
    const h = btn(uiIcon('keepsake'), () => { ctx.audio.play('set'); songs.love(s.id, !s.loved) }, 'ico heart'), x = btn(uiIcon('close'), () => { ctx.audio.play('ui-close'); songs.never(s.id, !s.never) }, 'ico nay')
    h.setAttribute('aria-pressed', String(s.loved)); h.setAttribute('aria-label', 'Play this one more'); h.dataset.tip = s.loved ? 'Comes round more often' : 'Play this one more'; x.setAttribute('aria-pressed', String(s.never)); x.setAttribute('aria-label', 'Never by itself'); x.dataset.tip = s.never ? 'Never comes by itself' : 'Never again'; r.append(p, h, x); return r
  }
  const draw = () => {
    const all = songs.list(), f = all.filter(s => s.found), n = songs.now, k = JSON.stringify([f.map(s => [s.id, s.loved, s.never]), n?.id]); if (k === sig) return; sig = k; now = n?.id
    const a = document.activeElement as HTMLElement | null, at = a?.closest<HTMLElement>('.tune')?.dataset.id, cls = a?.classList[a.classList.length - 1], y = list.scrollTop, rest = all.filter(s => !s.found); list.innerHTML = ''
    list.append(el('h3', 'h2 sect', `<span>Heard so far</span><span class="soft num">${f.length} of ${all.length}</span>`), ...f.map(row))
    if (rest.length) { const w = [...new Set(rest.map(s => s.where).filter(Boolean))]; list.append(el('p', 'soft unheard', `${rest.length === 1 ? 'One is' : 'Others are'} still out there${w.length ? `: ${esc(w.slice(0, 5).join(', ').toLowerCase())}` : ''}.`)) }
    list.scrollTop = y; if (at && cls) list.querySelector<HTMLElement>(`[data-id="${at}"] .${cls}`)?.focus()
    side.innerHTML = ''; side.append(el('div', 'gram' + (n ? ' going' : ''), n ? disc(n) : disc({ id: 'quiet' })), el('h3', 'h1', n ? esc(n.title) : 'Quiet, just now'), el('p', 'soft', n ? esc(n.by) : 'The next one comes when it is ready. Or put one on.'))
    const b = btn(`${uiIcon('next')}<span>${n ? 'Another one' : 'Play something'}</span>`, () => songs.skip(), 'btn main'); if (n) side.append(el('div', 'along', '<i></i>')); side.append(b, el('div', 'gap', '<b>Music comes</b>')); side.lastElementChild!.append(howOften(ctx))
  }
  let stop: (() => void) | null = null; stop = songs.watch(() => { if (!page.isConnected && sig) stop?.(); else draw() })
  const tick = setInterval(() => { if (!page.isConnected) { clearInterval(tick); stop?.(); return } const n = songs.now, b = side.querySelector<HTMLElement>('.along i'); if (n && b && n.secs) b.style.width = Math.min(100, n.at / n.secs * 100) + '%' }, 500)
}

/** A piece begins: its name for a few seconds, bottom left, where things picked up are told as well. */
let was: string | undefined, line: HTMLElement | null = null, left = 0, t = 0
export function tuneLine(ctx: Ctx, dt: number) {
  if (left > 0 && (left -= dt) <= 0) { const l = line!; line = null; l.classList.add('out'); setTimeout(() => l.remove(), 500) }
  if ((t -= dt) > 0) return; t = 0.5; const n = songs.now; if (n?.id === was) return; was = n?.id; if (!n || ctx.ui.openPanel || document.documentElement.classList.contains('at-title') || document.documentElement.classList.contains('talking')) return
  line?.remove(); line = el('div', 'tuneline', `${disc(n)}<span><b>${esc(n.title)}</b><small>${esc(n.by)}</small></span>`); document.querySelector('#ui > .ticker')?.prepend(line); left = 6
}
