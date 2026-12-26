/** Developer mode: every design there is on one page, to look at, to change the size of, and to put on. */
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { uiIcon } from '../../ui/icons.ts'
import { lazyIcon } from '../../ui/journal.ts'
import { h, S, wear } from '../state.ts'
import { lendStage, style } from './bench.ts'
import { DESIGNS, SIZE_INFO, designOf } from './designs.ts'
import { designSample } from './eye.ts'
import { nameOf } from './names.ts'
import { decode, encode, FORM_INFO, FORMS, METAL_INFO, SIZES, type Form, type Metal, type Piece, type Size } from './spec.ts'

const CSS = `.try-all{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(300px,1fr);gap:var(--s4);height:min(640px,100%);min-height:480px}.try-all .left,.try-all .right{display:flex;flex-direction:column;gap:10px;min-height:0}.try-all .all{overflow:auto;flex:1;min-height:0;padding:2px}.try-all .sb-stage{flex:1;min-height:240px;cursor:grab;touch-action:none}
@media (max-width:820px){.try-all{grid-template-columns:minmax(0,1fr);height:auto}.try-all .right{order:-1}.try-all .sb-stage{flex:none;height:280px}}`
let styled = false, form: Form = 'ring', id = DESIGNS.ring[0].id, size: Size = 'm', metal: Metal | '' = ''
export function openTryAll(ctx: Ctx) {
  if (!styled) { style(CSS); styled = true }
  const root = h('div', 'try-all'), left = h('div', 'left'), right = h('div', 'right'), forms = h('div', 'sb-opts'), all = h('div', 'all scroll'), box = h('div', 'sb-stage'), say = h('div'), sizes = h('div', 'sb-opts'), metals = h('div', 'sb-opts'), acts = h('div', 'row'), wait = h('div', 'sb-draw')
  wait.innerHTML = uiIcon('jewelry'); box.append(wait); left.append(forms, all); right.append(box, say, sizes, metals, acts); root.append(left, right)
  const lent = lendStage(box), st = lent.st, order = FORMS.flatMap(f => DESIGNS[f].map(d => [f, d.id] as const)); let drag = false
  box.addEventListener('pointerdown', e => { drag = true; st.sway = 0; box.setPointerCapture(e.pointerId) }); box.addEventListener('pointerup', () => { drag = false }); box.addEventListener('pointercancel', () => { drag = false }); box.addEventListener('pointermove', e => { if (drag) { st.turn += e.movementX * 0.012; st.lean = Math.max(-0.6, Math.min(2.2, st.lean + e.movementY * 0.008)) } })
  const piece = (): Piece => ({ ...decode(designSample(form, id))!, size, ...(metal ? { metal, finish: 'bright' as const } : {}) })
  const chip = (box: HTMLElement, t: string, on: boolean, f: () => void) => { const b = h('button', 'chip' + (on ? ' on' : ''), t); b.setAttribute('aria-pressed', String(on)); b.onclick = () => { ctx.audio.play('ui-click'); f() }; box.append(b) }
  function show() {
    const p = piece(), D = designOf(form, id)!; st.show(p); say.replaceChildren(h('div', 'h1', nameOf(p)), h('div', 'soft', `${FORM_INFO[form].label}, ${D.label}. ${order.findIndex(q => q[0] === form && q[1] === id) + 1} of ${order.length}`))
    sizes.replaceChildren(); for (const k of SIZES) chip(sizes, SIZE_INFO[k].label, k === size, () => { size = k; show() }); metals.replaceChildren(); chip(metals, 'As drawn', !metal, () => { metal = ''; show() }); for (const m of ['grass', 'silver', 'gold'] as Metal[]) chip(metals, METAL_INFO[m].label, m === metal, () => { metal = m; show() })
    for (const b of all.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.k === id))
  }
  function fill() {
    forms.replaceChildren(); for (const f of FORMS) chip(forms, `${FORM_INFO[f].label} ${DESIGNS[f].length}`, f === form, () => { form = f; id = DESIGNS[f][0].id; fill() })
    const g = h('div', 'sb-cards'); for (const d of DESIGNS[form]) { const b = h('button'), im = h('img'); im.alt = ''; lazyIcon(im, designSample(form, d.id)); b.dataset.k = d.id; b.append(im, d.label); b.onclick = () => { ctx.audio.play('ui-click'); id = d.id; show() }; g.append(b) } all.replaceChildren(g); all.scrollTop = 0; show()
  }
  const step = (k: number) => { const i = order.findIndex(q => q[0] === form && q[1] === id), n = order[(i + k + order.length) % order.length], other = n[0] !== form; form = n[0]; id = n[1]; if (other) fill(); else show() }
  const act = (t: string, f: () => void, cls = '') => { const b = h('button', 'btn ' + cls, t); b.onclick = () => { ctx.audio.play('ui-click'); f() }; acts.append(b) }
  act('Wear it', () => { const k = encode(piece()); ctx.inventory.add(k); wear(ctx, k); ctx.ui.close('try-all') }, 'main'); act('Next', () => step(1)); act('Back', () => step(-1), 'quiet')
  ctx.ui.open({ id: 'try-all', title: 'Every design', element: root, width: 'full', onClose: lent.back }); fill()
}
dev({ group: 'Jewelry', label: 'Try every design', find: 'jewelry all designs forms sizes wear earrings rings', state: () => `${Object.values(DESIGNS).reduce((a, l) => a + l.length, 0)} designs, ${S.worn ? 'something worn' : 'nothing worn'}`, actions: { Open: ctx => openTryAll(ctx), 'Take it off': ctx => wear(ctx, '') } })
