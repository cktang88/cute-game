import * as THREE from 'three'
import { C, h } from '../state.ts'
import type { Pattern } from './hands.ts'
/** The book of patterns: what each one asks of the paw, one thing at a time. The milk decides the shape; the book only says where to go, and holds the wrist a little. */
export type P2 = [x: number, y: number]
export interface Stage {
  /** still: stay in one place. leaves: go backwards and wiggle. line: jug up, thin stream, through everything. draw: jug down, a thin line that lies on top */ kind: 'still' | 'leaves' | 'line' | 'draw'
  path: P2[]; /** seconds of milk */ time: number; /** how wide the wiggle is at its start and end */ wide?: [number, number]; flow?: number; say: string; title: string
}
const LINE = (a: P2, b: P2, say = 'Let go. Then hold again at the near edge, and draw away from you, right through the middle.', time = 1.3): Stage => ({ kind: 'line', path: [a, b], time, title: 'Now one thin line', say })
export interface Page { id: Pattern; name: string; how: string; does: Stage[] }
export const BOOK: Page[] = [
  { id: 'heart', name: 'Heart', how: 'Stay in one place, then one line through it.', does: [{ kind: 'still', path: [[0, -0.1]], time: 2.9, title: 'Now it floats', say: 'Keep holding, and stay in the middle. When it is big enough, the milk stops by itself.' }, LINE([0, -0.84], [0, 0.86])] },
  { id: 'layers', name: 'Layered heart', how: 'The same place, but let the wrist shake.', does: [{ kind: 'leaves', path: [[0, 0.14], [0, -0.12]], wide: [0.2, 0.15], time: 3.6, title: 'Now it floats', say: 'Keep holding, and shake the jug from side to side without going anywhere.' }, LINE([0, -0.84], [0, 0.86])] },
  { id: 'tulip', name: 'Tulip', how: 'Three small pours, each behind the last.', does: [{ kind: 'leaves', path: [[0, 0.2], [0, 0.15]], wide: [0.17, 0.17], time: 1.5, title: 'Now it floats', say: 'The first petal: keep holding, with a small shake.' }, { kind: 'still', path: [[0, -0.28]], time: 0.8, title: 'The second', say: 'Let go, come to the ring, and hold again. It pushes the first one ahead.' }, { kind: 'still', path: [[0, -0.64]], time: 0.55, title: 'The third', say: 'Let go. Then once more in the new ring. A short one.' }, LINE([0, -0.9], [0, 0.84])] },
  { id: 'rosetta', name: 'Fern', how: 'Wiggle while you go backwards.', does: [{ kind: 'leaves', path: [[0, 0.16], [0, 0.10], [0, -0.72]], wide: [0.32, 0.10], time: 4.3, title: 'Now it floats', say: 'Keep holding, wiggle from side to side, and come slowly back to the ring.' }, LINE([0, -0.88], [0, 0.88])] },
  { id: 'swan', name: 'Swan', how: 'A fern for the wing, then a neck.', does: [{ kind: 'leaves', path: [[-0.12, 0.14], [-0.15, 0.06], [-0.38, -0.46]], wide: [0.2, 0.08], time: 3, title: 'Now it floats', say: 'The wing first: keep holding, wiggle, and come slowly back along the dots to the ring.' }, { ...LINE([-0.42, -0.52], [0, 0.38], 'Let go. Then hold again at the big dot, and draw through the middle of the wing.', 0.9), title: 'The stem of the wing' }, { kind: 'draw', path: [[0.04, 0.37], [0.36, 0.27], [0.54, 0.06], [0.54, -0.18], [0.44, -0.38], [0.3, -0.48]], time: 1.3, flow: 0.10, title: 'The neck', say: 'Let go, go to the big dot, and hold. Then follow the dots round the bend.' }, { kind: 'still', path: [[0.27, -0.46]], time: 0.5, flow: 0.3, title: 'The head', say: 'Let go. Then hold in the ring for one drop.' }, { kind: 'line', path: [[0.34, -0.54], [0.0, -0.28]], time: 0.5, flow: 0.16, title: 'And a beak', say: 'Let go. Then hold at the big dot, and pull the drop out toward the wing.' }] },
]
export const page = (id: string) => BOOK.find(p => p.id === id)
const along = (p: P2[], u: number): P2 => { if (p.length === 1) return p[0]; const L = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), all = L.reduce((a, b) => a + b, 0); let d = Math.min(1, Math.max(0, u)) * all; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const k = L[i] ? d / L[i] : 0; return [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k] } d -= L[i] } return p[p.length - 1] }
const reach = (p: P2[]) => p.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v))
/** Follows the paw through one page. */
export class Guide {
  i = 0; /** seconds of milk in this stage */ milk = 0; /** how far along a line, and how far the paw asked to be */ s = 0; private want = 0; private free = true; private had = false; private mid = NaN; private y0 = 0; private o = new THREE.Vector2(NaN, 0); private side = 0; private last = new THREE.Vector2(); private rest = 0; private idle = 0
  readonly at = new THREE.Vector2(); flow = 0; lift = 0; done = false; /** it holds, but not where this begins */ lost = false; readonly page: Page
  constructor(p: Page) { this.page = p }
  get now(): Stage | null { return this.page.does[this.i] ?? null }
  /** let go in the middle of a bend: there is more of it */ get half() { return this.now?.kind === 'draw' && this.had }
  /** 0..1 of what this stage asks */ get part() { const n = this.now; return !n ? 1 : n.kind === 'line' || n.kind === 'draw' ? this.s : Math.min(1, this.milk / n.time) }
  private next() { this.i++; this.milk = this.s = this.want = this.side = this.rest = 0; this.free = this.had = false; this.mid = this.o.x = NaN; this.flow = 0; if (!this.now) this.done = true }
  /** hand: where the paw points on the coffee. here: where the stream is. */
  step(dt: number, hand: THREE.Vector2, held: boolean, here: THREE.Vector2, steady: boolean, busy: number) {
    const n = this.now; this.flow = 0; this.lost = false; if (!n) { this.at.copy(here); return } if (!held) this.free = true
    const a = n.path[0], hold = steady ? 0.55 : 0.9, far = steady ? 0.2 : 0.45; this.lift = n.kind === 'line' ? 1 : 0; this.rest += dt
    if (n.kind === 'line' || n.kind === 'draw') {
      // measured from where the paw starts, not from where the ring is: nobody has to hit the ring, and holding on from the step before does no harm
      const L = reach(n.path); if (!held && !this.had) { this.at.copy(hand); this.o.x = NaN; return }
      /* a bend begins where it begins: the jug waits for the paw, and does not fly there */ if (n.kind === 'draw' && !this.had && !(this.o.x === this.o.x) && Math.hypot(hand.x - a[0], hand.y - a[1]) > 0.22) { this.at.copy(hand); this.lost = held; return }
      if (!(this.o.x === this.o.x) || held && !this.had && this.rest < 0.25) { this.o.copy(hand); this.last.copy(hand) }
      const p = along(n.path, this.want), q = along(n.path, this.want + 0.03), tl = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, tx = (q[0] - p[0]) / tl, ty = (q[1] - p[1]) / tl, dx = hand.x - this.last.x, dy = hand.y - this.last.y, raw = dx * tx + dy * ty, /* a paw that only trembles is not going anywhere */ go = Math.abs(raw) < 0.12 * dt ? 0 : raw; this.last.copy(hand)
      if (held) { this.idle = go > 0 ? 0 : this.idle + dt; if (this.had || go > 0) this.want = Math.min(1, Math.max(this.s, this.want + go / L * 1.7)); this.side = clamp(this.side + (dy * tx - dx * ty) * (steady ? 0.7 : 1), steady ? 0.15 : 0.3) }
      /* a drawn line ends where the paw lets go. The one that cuts through may finish its stroke: a flick is how it is done */ if (!held && n.kind === 'draw') this.want = this.s
      const e = along(n.path, this.s); if (this.want > 0.05 && hand.distanceTo(this.o) > 0.07) this.had = true; this.at.set(e[0] - ty * this.side, e[1] + tx * this.side); const there = Math.hypot(here.x - this.at.x, here.y - this.at.y) < 0.12
      if (this.had && there) { const was = this.s; this.s += Math.min((this.want - this.s) * (n.kind === 'draw' ? 1 - Math.exp(-dt * 7) : 1), dt / n.time); if (n.kind === 'draw') this.flow = n.flow! * Math.min(1.2, (this.s - was) / (dt / n.time) * 1.3); else this.flow = this.s > was || held && this.idle < 0.6 ? (n.flow ?? /* the stream grows toward the end: that is what draws the point */ 0.34 + 0.5 * this.s) * (this.s > was ? 1 : 0.25) : 0; if (this.flow) this.milk += dt }
      if (this.s > 0.97 || this.s > 0.82 && this.idle > 0.7 || !held && this.s >= this.want - 0.02 && this.s > 0.55) this.next(); return
    }
    const near = Math.hypot(hand.x - a[0], hand.y - a[1]) < 0.16; if (held && !this.free && near && this.rest > 2) this.free = true
    /* a new pour begins near its ring, or not at all */ if (this.i && held && !this.milk && Math.hypot(hand.x - a[0], hand.y - a[1]) > 0.42) { this.at.copy(hand); this.lost = true; return }
    if (!held || !this.free) { this.at.copy(hand); if (!held && this.milk > n.time * 0.45) this.next(); return }
    const u = this.milk / n.time, g = along(n.path, u); if (!(this.mid === this.mid)) { this.mid = hand.x; this.y0 = hand.y }
    if (n.kind === 'still') this.at.set(a[0] + clamp((hand.x - a[0]) * hold, far), a[1] + clamp((hand.y - a[1]) * hold, far))
    else { this.mid += (hand.x - this.mid) * (1 - Math.exp(-dt * 1.6)); const w = n.wide!, m = (w[0] + (w[1] - w[0]) * u) * (steady ? 1.25 : 2); this.at.set(g[0] + clamp((hand.x - this.mid) * 1.5, m) + (steady ? 0 : this.mid * 0.5), g[1] + clamp((hand.y - this.y0 - (g[1] - a[1])) * hold * 0.8, far * 0.8)) }
    if (this.milk > 0 || Math.hypot(here.x - this.at.x, here.y - this.at.y) < 0.12) { this.milk += dt; this.flow = n.flow ?? (n.kind === 'still' ? 0.8 : 0.66 + (0.36 - 0.66) * busy) }
    if (this.milk >= n.time) this.next()
  }
  /** Where the jug should go in this stage, k 0..1 along it: for the dashes on the coffee. */
  ghost(k: number): P2 { const n = this.now!; if (n.kind === 'still') { const a = k * Math.PI * 2 + Math.PI / 2, r = 0.05 + 0.05 * Math.min(1.6, n.time); return [n.path[0][0] - Math.cos(a) * r, n.path[0][1] + Math.sin(a) * r] } const p = along(n.path, k); if (n.kind !== 'leaves') return p; /* a way back: one track, and a ring where it ends. The shaking is for the words to say; drawn, it was a cloud */ if (n.path.length > 2) { if (k < 0.6) return along(n.path, k / 0.6); const e = n.path[n.path.length - 1], b = n.path[n.path.length - 2], d = Math.atan2(e[1] - b[1], e[0] - b[0]), a = (k - 0.6) / 0.4 * Math.PI * 2, r = 0.08; return [e[0] + Math.cos(d) * r - Math.cos(a + d) * r, e[1] + Math.sin(d) * r - Math.sin(a + d) * r] } const w = n.wide!; return [p[0] + Math.sin(k * Math.PI * 2 * Math.round(n.time * 0.9)) * (w[0] + (w[1] - w[0]) * k), p[1]] }
}
let styled = false
const CSS = `.cf-book{position:absolute;inset:0;margin:auto;width:min(860px,94%);height:fit-content;max-height:94%;overflow:auto;padding:20px 24px 18px;border-radius:var(--radius);background:#f6ecd6;color:#33271d;box-shadow:0 18px 50px -12px #000c}.cf-book h3{margin:0 0 12px;font-size:26px}.cf-pages{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}.cf-pages button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:4px;padding:8px;border-radius:8px;line-height:1.25;font-size:15px}.cf-pages button:hover{background:#e9dabb}.cf-pages button:focus-visible{outline:3px solid #7a4a22}.cf-pages [aria-pressed=true]{background:#e3cfa6}.cf-pages b{font-size:17px}.cf-pages img,.cf-pages svg{width:100%;aspect-ratio:1;border-radius:50%;display:block;margin-bottom:4px}.cf-pages .old{filter:grayscale(1) sepia(.55) contrast(.8) brightness(1.12);opacity:.62}.cf-pages svg{background:#d9b98a}.cf-foot{display:flex;flex-wrap:wrap;align-items:center;gap:8px 24px;margin-top:14px}.cf-foot label{display:flex;gap:8px;align-items:center;min-height:44px;cursor:pointer}.cf-foot input{width:20px;height:20px}.cf-foot .btn{margin-left:auto}@media (max-width:760px){.cf-pages{grid-template-columns:repeat(3,1fr)}.cf-book{padding:14px}}`
/** How a page looks until somebody has made it: an old, faded picture. Vite must see each path in full. */
const FADED: Partial<Record<Pattern, string>> = { heart: new URL('./pages/heart.jpg', import.meta.url).href, layers: new URL('./pages/layers.jpg', import.meta.url).href, tulip: new URL('./pages/tulip.jpg', import.meta.url).href, rosetta: new URL('./pages/rosetta.jpg', import.meta.url).href, swan: new URL('./pages/swan.jpg', import.meta.url).href }
const SCRIBBLE = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M26 60C34 30 46 74 54 46S70 38 74 54" fill="none" stroke="#fff8ea" stroke-width="4" stroke-linecap="round"/></svg>'
/** Opens the book over the counter. `pick` gets the page that was chosen, or null if it was only closed. */
export function openBook(root: HTMLElement, pick: (id: string | null) => void) {
  if (!styled) { const s = h('style'); s.textContent = CSS; document.head.append(s); styled = true } root.querySelector('.cf-book')?.remove()
  const b = h('div', 'cf-book'), g = h('div', 'cf-pages'), f = h('div', 'cf-foot'), shut = (id: string | null) => { b.remove(); pick(id) }; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'The pattern book')
  for (const p of [...BOOK, null]) { const id = p?.id ?? 'free', mine = C.book[id], e = h('button'); e.setAttribute('aria-pressed', String(C.lesson === id)); if (mine || p) { const i = h('img', mine ? '' : 'old'); i.src = mine?.img ?? FADED[p!.id]!; i.alt = mine ? 'The last one you made' : 'Not made yet'; e.append(i) } else e.innerHTML = SCRIBBLE; e.append(h('b', '', p?.name ?? 'Free paw'), h('span', '', p?.how ?? 'No rings, no help. Shift lifts the jug.')); e.onclick = () => shut(id); g.append(e) }
  const tick = (t: string, k: 'guide' | 'steady') => { const l = h('label'), i = h('input'); i.type = 'checkbox'; i.checked = C[k]; i.onchange = () => { C[k] = i.checked }; l.append(i, t); return l }
  const x = h('button', 'btn', 'Close the book'); x.onclick = () => shut(null); f.append(tick('Show where the jug goes', 'guide'), tick('Steady my paw', 'steady'), x); b.append(h('h3', '', 'The pattern book'), g, f); root.append(b); (g.querySelector('[aria-pressed=true]') as HTMLElement | null)?.focus(); return () => b.remove()
}
