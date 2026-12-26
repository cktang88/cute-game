/** Painted posts at the crossings outside the valley: white boards, dark letters, each pointing at the thing itself. One asked for its way sets a mark on the map. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { wideReady } from '../../world/wide/ground.ts'
import { type Site, SITES } from '../../world/wide/plan.ts'
import { OPEN } from '../../world/lands.ts'
import { clearGround } from '../../world/flora/api.ts'
import { btn, el, esc } from '../../ui/dom.ts'
import * as A from '../arch.ts'
import { Batch, Place } from '../kit.ts'
import { goTo } from '../marks.ts'

/** Where each stands (beside the road, not on it) and what it names, the nearest first. */
const POSTS: [at: string, dx: number, dz: number, to: string[]][] = [
  ['salt-way', -5.2, 3.4, ['salt-light', 'salt-pans', 'salt-stair', 'salt-red', 'salt-wreck', 'home']], ['salt-pans', 5.6, 4.6, ['salt-boats', 'salt-creek', 'salt-seals', 'salt-stair', 'salt-way']], ['salt-boats', 7.5, 5.5, ['salt-stair', 'salt-mirror', 'salt-flats', 'salt-pans']],
  ['salt-red', 9, 6.6, ['salt-down', 'salt-arch', 'salt-way']], ['salt-dunes', 5.4, -3.8, ['salt-wreck', 'salt-pines', 'salt-arch', 'salt-light']], ['salt-wreck', -5.4, -4.6, ['salt-cave', 'salt-yacht', 'salt-arch', 'salt-dunes', 'salt-light']],
]
/** Still only level ground: a board for one of these comes back when there is something to find. */
const EMPTY = new Set(['salt-cave', 'salt-seals', 'salt-yacht', 'salt-pines', 'salt-creek', 'salt-whale', 'salt-red', 'salt-down'])
const ROW = 32, W = 1024, H = 1024, CELL = [512, H / ROW * 2] as const, PER = 32, DIR = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], HOME = { id: 'home', name: 'The valley, home', x: 57, z: 288 }
const spot = (id: string) => id === 'home' ? HOME : EMPTY.has(id) ? undefined : SITES.find(s => s.id === id) as Site | undefined
/** The wreck lies out on the flats, forty metres past the end of her road. */
const true_ = (q: { id: string; x: number; z: number }) => q.id === 'salt-wreck' ? { x: q.x + 4, z: q.z + 40 } : q
export function fingerposts(ctx: Ctx) {
  if (!wideReady() || !OPEN.has('saltings')) return
  const names = [...new Set(POSTS.flatMap(p => p[3]))].filter(spot).slice(0, PER), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!, tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const draw = () => { g.fillStyle = '#efe7d3'; g.fillRect(0, 0, W, H); g.fillStyle = '#27393b'; g.textBaseline = 'middle'; g.textAlign = 'center'; const face = getComputedStyle(document.body).fontFamily || 'sans-serif'; names.forEach((n, i) => { let px = 56; do g.font = `600 ${px}px ${face}`; while (g.measureText(spot(n)!.name.replace(/^The /, '')).width > 440 && --px > 20); g.fillText(spot(n)!.name.replace(/^The /, ''), (i % 2 + .5) * CELL[0], (Math.floor(i / 2) + .5) * CELL[1] + 3) }); tex.needsUpdate = true }
  draw(); void document.fonts?.ready.then(draw); const paint = new THREE.MeshStandardMaterial({ map: tex, roughness: .8 })
  for (const [k, [id, dx, dz, to]] of POSTS.entries()) { const s = SITES.find(q => q.id === id)!, X = s.x + dx, Z = s.z + dz, p = new Place(ctx, 'post-' + id, X, Z, 9600 + k * 7, 260, 120), b = p.b, G = p.h(0, 0), arms = to.map(spot).filter(q => !!q) as { id: string; name: string; x: number; z: number }[], top = 1.5 + arms.length * .3, P: number[] = [], U: number[] = [], N: number[] = []
    clearGround(X, Z, 1.6); b.push(0, G, 0); b.use('wood', '#e9e2d0', { moss: .06, v: .04 }); b.lathe([[.1, -.4], [.085, .2], [.075, top], [.1, top + .03], [.1, top + .08], [.02, top + .2], [0, top + .2]], 0, 0, 0, 12); b.use('wood', '#c4463a'); b.lathe([[.088, .5], [.088, .68], [.08, .68]], 0, 0, 0, 12); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.use('stone', A.GREYSTONE[i % 5], { moss: .25 }); b.blob(.2, .14, .17, Math.sin(a) * .25, .03, Math.cos(a) * .25, { d: 3, amp: .14, ry: a, cuts: 5 }) }
    arms.forEach((q, i) => { const t = true_(q), a = Math.atan2(t.x - X, t.z - Z) - Math.PI / 2, y = top - .2 - i * .3, L = 1.34; b.push(0, y, 0, a); b.use('wood', '#efe7d3', { v: .02 }); b.prism([[.05, -.115], [L, -.115], [L + .16, 0], [L, .115], [.05, .115]], .045); b.pop()
      const c = Math.cos(a), n = Math.sin(a), cell = names.indexOf(q.id), u0 = cell % 2 * .5 + .02, u1 = u0 + .46, v1 = 1 - (Math.floor(cell / 2) + .08) * CELL[1] / H, v0 = 1 - (Math.floor(cell / 2) + .92) * CELL[1] / H
      for (const e of [1, -1]) { const at = (x: number, Y: number): void => { const z = e > 0 ? .004 : -.049 /* a prism goes back from its face */; P.push(x * c + z * n, G + y + Y, z * c - x * n); N.push(e * n, 0, e * c) }, l = e > 0 ? .1 : L - .02, r = e > 0 ? L - .02 : .1; at(l, -.1); at(r, -.1); at(r, .1); at(l, -.1); at(r, .1); at(l, .1); U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1) } })
    b.pop(); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const m = new THREE.Mesh(geo, paint); m.name = 'letters'; m.receiveShadow = true; p.attach(m, true)
    p.solo(0, 0, .14, G - 1, G + top); p.use(0, G + 1.1, 0, 2.2, 'Read the signpost', () => { const e = el('div', 'post-list'), rows = arms.map(q => { const t = true_(q), d = Math.hypot(t.x - X, t.z - Z), w = DIR[Math.round((Math.atan2(t.x - X, -(t.z - Z)) + Math.PI * 2) / (Math.PI / 4)) % 8]; return btn(`<span style="display:flex;gap:18px;justify-content:space-between;width:100%"><b>${esc(q.name)}</b><span>${w}, ${Math.round(d / 10) * 10} m</span></span>`, () => { goTo(t.x, t.z, q.name); ctx.audio.play('pin'); ctx.ui.close(); ctx.ui.toast(`Marked: ${q.name}.`, { kind: 'good' }) }, 'wide') })
      for (const r of rows) { r.style.cssText = 'display:flex;width:100%;margin:0 0 8px'; e.append(r) } const n = el('p', 'soft'); n.textContent = 'Choose one, and it is marked for you.'; e.prepend(n); ctx.ui.open({ id: 'signpost', title: 'The signpost', element: e, width: 'narrow' }) }, .1); p.finish() }
  dev({ group: 'Go', label: 'Signposts of the Saltings', find: 'waymark fingerpost cross', actions: Object.fromEntries(POSTS.map(([id, dx, dz]) => [SITES.find(s => s.id === id)!.name, (c: Ctx) => c.player.teleport(SITES.find(s => s.id === id)!.x + dx, SITES.find(s => s.id === id)!.z + dz + 2, Math.PI)])) })
}
