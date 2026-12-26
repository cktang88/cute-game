/** The collection as a page: velvet trays on one side, and the chosen piece large on the bench's own stage. `trayPage` fills any element; `openTrays` is a panel of its own. */
import type { Ctx } from '../core/types.ts'
import { btn, cap, dated, word } from '../ui/dom.ts'
import { uiIcon } from '../ui/icons.ts'
import { lazyIcon } from '../ui/journal.ts'
import { bestId, trays, type Kept } from './collection.ts'
import { draft, lendStage, openBench, style } from './jewelry/bench.ts'
import { nameOf, descOf } from './jewelry/names.ts'
import { decode, encode, FORM_INFO, FORMS, GEM_INFO, GEMS, QUALITY, type Form } from './jewelry/spec.ts'
import { designOf } from './jewelry/designs.ts'
import { knows } from './jewelry/eye.ts'
import { PEOPLE } from './people/index.ts'
import { h, S } from './state.ts'
import { hintCard, hintFor } from './unlock.ts'

const CSS = `.shop-trays{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;height:100%;min-height:0;grid-column:1/-1}.shop-trays .rows{overflow:auto;padding:2px 6px 12px 2px;display:flex;flex-direction:column;gap:12px;min-height:0}
.shop-trays .rows>*{flex:none}.shop-trays .by{display:flex;gap:6px;flex-wrap:wrap}.shop-trays .by .chip{cursor:pointer;padding:6px 12px}.shop-trays .shop-tray h3{display:flex;justify-content:space-between;margin-bottom:5px}.shop-trays .shop-tray h3 span{font-weight:500;color:var(--ink-soft);font-size:var(--t-s)}
.shop-trays .velvet{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:7px;padding:10px;border-radius:var(--radius-s);background:#4c1a33;box-shadow:inset 0 0 0 3px #8a5a2c,inset 0 5px 14px #0007}.shop-trays .well{position:relative;aspect-ratio:1;border-radius:9px;background:#371024;box-shadow:inset 0 3px 7px #0009,inset 0 -1px 0 #c86a9640;display:grid;place-items:center;padding:5px;color:#f3dfe6;font-size:13px;font-weight:600;line-height:1.1;text-align:center}
.shop-trays .well:hover{background:#451630}.shop-trays .well.on{box-shadow:inset 0 3px 7px #0009,0 0 0 2.5px var(--marigold)}.shop-trays .well img:not([src]){opacity:0}.shop-trays .well img{width:100%;height:100%;object-fit:contain}.shop-trays .well .n{position:absolute;right:5px;bottom:4px;padding:0 5px;border-radius:4px;background:#f3dfe6;color:#371024;font-size:13px;font-weight:800}.shop-trays .well .hh{position:absolute;left:5px;top:5px;width:9px;height:9px;border-radius:50%;background:var(--marigold);box-shadow:0 0 0 1.25px #371024}.shop-trays .well.none{background:none;box-shadow:inset 0 0 0 1.5px #c86a9680;cursor:help}
.shop-trays .look{display:flex;flex-direction:column;gap:11px;min-height:0;overflow:auto}.shop-trays .sb-stage{flex:1 1 280px;min-height:240px;height:auto;touch-action:none;cursor:grab}.shop-trays .say p{line-height:1.35}.shop-trays .say .h1{font-size:25px}.shop-trays dl{display:grid;grid-template-columns:max-content 1fr;gap:3px 14px;margin-top:7px}.shop-trays dt{color:var(--ink-soft)}.shop-trays .row{gap:7px;flex-wrap:wrap}.shop-trays input{font:inherit;padding:6px 10px;border-radius:var(--radius-s);border:1.25px solid var(--ink-faint);background:var(--panel-2);color:var(--ink);min-width:0;flex:1}
@media (max-width:820px){.shop-trays{grid-template-columns:minmax(0,1fr);height:auto}.shop-trays .rows,.shop-trays .look{overflow:visible}.shop-trays .look{order:-1}.shop-trays .sb-stage{flex:none;height:260px}}`
let styled = false, by: 'form' | 'stone' | 'day' | 'heart' = 'form', on = '', candle = false, seen: IntersectionObserver | null = null
const BY = { form: 'By form', stone: 'By stone', day: 'Newest first', heart: 'Favourites' } as const
const who = (id: string) => PEOPLE.find(v => v.id === id)?.name ?? (id ? cap(id) : 'somebody passing')
export const titleOf = (k: Kept) => k.name || nameOf({ ...decode(k.id)!, quality: k.q })
/** Where they all are now, in a sentence or two. */
function fate(ctx: Ctx, k: Kept) {
  const p = decode(k.id)!, have = ([0, 1, 2] as const).reduce<number>((a, quality) => a + ctx.inventory.count(encode({ ...p, quality })), 0), to = k.to ?? []
  return [...to.slice(-3).reverse().map(([w, n]) => n > 0 ? `Sold to ${who(w)} for ${n} petals.` : n === 0 ? `Given to ${who(w)}.` : `${who(w)} has one.`), have ? `${have === 1 ? 'One is' : `${cap(word(have))} are`} still in your bag.` : ''].filter(Boolean).join(' ') || 'It is about somewhere.'
}
export function trayPage(ctx: Ctx, page: HTMLElement) {
  if (!styled) { style(CSS); styled = true }
  const root = h('div', 'shop-trays'), rows = h('div', 'rows scroll'), look = h('div', 'look'), box = h('div', 'sb-stage'), say = h('div', 'say'); page.append(root); root.append(rows, look)
  const all = trays.all(); let drag = 0; const draftPic = h('div', 'sb-draw'); draftPic.innerHTML = uiIcon('jewelry'); box.append(draftPic); const lent = lendStage(box), st = lent.st
  seen?.disconnect(); seen = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { const im = e.target as HTMLImageElement; seen!.unobserve(im); lazyIcon(im, im.dataset.id!) } }, { root: null, rootMargin: '160px' })
  box.addEventListener('pointerdown', e => { drag = 1; st.sway = 0; box.setPointerCapture(e.pointerId) }); box.addEventListener('pointerup', () => { drag = 0 }); box.addEventListener('pointercancel', () => { drag = 0 }); box.addEventListener('pointermove', e => { if (drag) { st.turn += e.movementX * 0.012; st.lean = Math.max(-0.6, Math.min(2.2, st.lean + e.movementY * 0.008)) } }); box.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 0.9) }, { passive: false })
  const zoom = (k: number) => { st.zoom = Math.max(0.45, Math.min(1.25, st.zoom * k)) }
  const small = (t: string, f: () => void, cls = 'btn small quiet') => { const b = btn(t, () => { ctx.audio.play('ui-click'); f() }, cls); return b }
  function choose(k: Kept) {
    on = k.id; for (const w of rows.querySelectorAll('.well')) w.classList.toggle('on', (w as HTMLElement).dataset.id === on)
    const p = { ...decode(k.id)!, quality: k.q }; box.hidden = false; st.show(p); st.turn = st.lean = 0; st.sway = 1; st.zoom = 1; st.light(candle); words(k)
  }
  function words(k: Kept) {
    const p = { ...decode(k.id)!, quality: k.q }, D = designOf(p.form, p.design), can = S.forms.includes(p.form) && S.details.includes(p.detail) && (!D || knows(p.form, D)), dl = h('dl'), put = (a: string, b: string) => dl.append(h('dt', '', a), h('dd', '', b))
    put('Made', k.d ? `${cap(dated(k.d))}${k.l && k.l !== k.d ? `, and last on day ${k.l}` : ''}` : 'Before anybody wrote it down'); if (k.n > 1) put('How many', cap(word(k.n))); put(k.n > 1 ? 'The best' : 'The work', QUALITY[k.q]); put('And now', fate(ctx, k))
    const tools = h('div', 'row'), light = small(candle ? 'By daylight' : 'By candle', () => { candle = !candle; st.light(candle); light.textContent = candle ? 'By daylight' : 'By candle' })
    tools.append(small('Closer', () => zoom(0.8)), small('Further', () => zoom(1.25)), small('Turn it', () => { st.sway = 0; st.turn += 0.8 }), light)
    const heart = small(k.heart ? 'A favourite' : 'Make it a favourite', () => { if (k.heart) delete k.heart; else k.heart = 1; heart.textContent = k.heart ? 'A favourite' : 'Make it a favourite'; heart.setAttribute('aria-pressed', String(!!k.heart)); fill() }, 'btn small'); heart.setAttribute('aria-pressed', String(!!k.heart))
    const more = h('div', 'row'); more.append(heart, small('Another name', () => {
      const i = h('input'), ok = small('Keep the name', () => { const t = i.value.trim().slice(0, 40); if (t && t !== nameOf(p)) k.name = t; else delete k.name; words(k) }, 'btn small'), r = h('div', 'row', '', [i, ok]); i.value = titleOf(k); i.maxLength = 40; i.setAttribute('aria-label', 'Its name'); i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ok.click(); else if (e.key === 'Escape') { e.preventDefault(); words(k) } }; more.replaceWith(r); i.focus(); i.select() }))
    if (can) more.append(small('Make another like it', () => { draft(p); if (ctx.ui.openPanel === 'trays') { ctx.ui.close(); openBench(ctx) } else ctx.ui.toast('It is laid out ready, the next time you sit down at a bench.', { kind: 'good', icon: bestId(k) }) }))
    say.replaceChildren(h('div', 'h1', titleOf(k)), h('p', 'soft', descOf(p)), dl); look.replaceChildren(box, tools, say, more)
  }
  function gap(f: Form) { const x = hintFor(ctx, 'form', f); if (!x) return; const p = encode({ form: f, metal: 'silver', stones: ['moonstone'], detail: 'plain', quality: 1 }); st.show(decode(p)!); st.sway = 1; look.replaceChildren(box, hintCard(ctx, x)) }
  function fill() {
    const y = rows.scrollTop, bar = h('div', 'by'); for (const k of Object.keys(BY) as (typeof by)[]) { const b = h('button', 'chip' + (k === by ? ' on' : ''), BY[k]); b.setAttribute('aria-pressed', String(k === by)); b.onclick = () => { by = k; ctx.audio.play('ui-click'); rows.scrollTop = 0; fill(); rows.querySelector<HTMLElement>('.chip.on')?.focus() }; bar.append(b) } rows.replaceChildren(bar)
    const tray = (t: string, l: Kept[], empty: Node[] = []) => {
      const e = h('section', 'shop-tray'), v = h('div', 'velvet'), head = h('h3', 'h2', t); head.append(h('span', '', l.length ? String(l.length) : '')); e.append(head, v)
      for (const k of l) { const b = h('button', 'well' + (k.id === on ? ' on' : '')), im = h('img'), id = bestId(k); b.dataset.id = k.id; b.setAttribute('aria-label', titleOf(k)); b.title = titleOf(k); im.alt = ''; im.dataset.id = id; b.append(im); seen!.observe(im); if (k.n > 1) b.append(h('span', 'n', String(k.n))); if (k.heart) b.append(h('span', 'hh')); b.onclick = () => { ctx.audio.play('gem', { pitch: 1.1, volume: 0.6 }); choose(k); if (matchMedia('(max-width:820px)').matches) box.scrollIntoView({ block: 'nearest' }) }; v.append(b) }
      v.append(...empty); rows.append(e)
    }
    const recent = [...all].sort((a, b) => (b.l ?? b.d) - (a.l ?? a.d)), of = (k: Kept) => decode(k.id)!
    if (by === 'form') for (const f of FORMS) { const l = recent.filter(k => of(k).form === f), shut = !S.forms.includes(f), g = h(shut ? 'button' : 'div', 'well none', shut ? 'Not yet' : 'Room for one'); if (shut) { g.setAttribute('aria-label', `${FORM_INFO[f].label}, not yet`); g.onclick = () => { ctx.audio.play('ui-click'); gap(f) } } tray(FORM_INFO[f].label, l, l.length && !shut ? [] : [g]) }
    else if (by === 'stone') { for (const g of GEMS) { const l = recent.filter(k => of(k).stones[0] === g); if (l.length) tray(cap(GEM_INFO[g].label), l) } }
    else { const l = by === 'heart' ? recent.filter(k => k.heart) : recent; if (l.length) tray(by === 'heart' ? 'The ones you like best' : 'As they were made', l); else rows.append(h('p', 'soft', by === 'heart' ? 'None yet. They would like to know where they stand.' : 'Nothing yet.')) }
    rows.scrollTop = y
  }
  fill(); const first = all.find(k => k.id === on) ?? [...all].sort((a, b) => (b.l ?? b.d) - (a.l ?? a.d))[0]; if (first) choose(first); else look.append(h('div', 'card', '', [h('div', 'h2', 'Empty velvet'), h('p', '', 'Whatever you make at the bench leaves a copy of itself here, for good. The other one is yours to sell.')]))
  return () => { lent.back(); seen?.disconnect() }
}
export function openTrays(ctx: Ctx) { const root = h('div'); root.style.height = '100%'; const back = trayPage(ctx, root); ctx.ui.open({ id: 'trays', title: 'Your trays', element: root, width: 'full', onClose: back }) }
