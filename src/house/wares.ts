/** Pieces that one neighbour sells and nobody else: Sable's garden (asked for in a talk), and the weaver's baskets, which stand on the beach beside a tin for the petals. */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { services } from '../shop/talk.ts'
import { uiIcon } from '../ui/icons.ts'
import { lazyIcon } from '../ui/journal.ts'
import { WIDE } from '../world/lands.ts'
import { buy } from './back.ts'
import { FURN } from './items/index.ts'
import { Build, S } from './geo.ts'
const CSS = `.house-from { display: grid; grid-template-columns: 76px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1.25px solid var(--line) } .house-from:last-child { border: 0 } .house-from .cell { width: 76px } .house-from p { font-size: 15px; line-height: 1.28 } .house-from .btn { min-width: 84px }`
let styled = false
const el = (t: string, c = '', x = '') => { const e = document.createElement(t); e.className = c; e.textContent = x; return e }, price = (n: number) => { const p = el('span', 'price'); p.innerHTML = uiIcon('petal'); p.append(String(n)); return p }
const YARN = ['yarn-cream', 'yarn-madder', 'yarn-sage'], SKEIN = 12
/** Pays, and puts it in the bag. False when the purse says no. */
export function sell(ctx: Ctx, id: string) { const f = FURN.get(id), cost = f?.price ?? SKEIN; if (ctx.inventory.petals < cost) return false; ctx.inventory.petals -= cost; ctx.inventory.add(id, 1); if (f) buy(id, ctx.clock.day, cost); ctx.audio.play('coin'); ctx.save.write(); return true }
export function openWares(ctx: Ctx, from: 'sable' | 'weaver') {
  if (!styled) { styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s) }
  const e = el('div', 'col'); e.dataset.nopick = ''; const ids = [...[...FURN.values()].filter(f => f.from === from).map(f => f.id), ...(from === 'weaver' ? YARN : [])]
  const draw = () => { const purse = el('div', 'row soft', 'In your purse'); purse.append(price(ctx.inventory.petals)); e.replaceChildren(purse, el('p', 'soft', from === 'sable' ? 'You buy it, Sable has it sent. It waits in your storage until you say where it goes.' : 'A card in the tin: Take what you like, leave what it says. Back when the grass is dry.'))
    for (const id of ids) { const d = ctx.items.get(id), cost = FURN.get(id)?.price ?? SKEIN, b = el('button', 'btn small') as HTMLButtonElement, short = cost - ctx.inventory.petals, have = ctx.inventory.count(id); b.append(price(cost)); b.disabled = short > 0; b.setAttribute('aria-label', `Buy ${d.name} for ${cost}`); b.onclick = () => { if (sell(ctx, id)) draw() }
      const c = el('div', 'cell'), im = document.createElement('img'), t = el('div'); im.alt = ''; c.dataset.cat = d.category; c.append(im); lazyIcon(im, id); t.append(el('div', 'h2', d.name), el('p', 'soft', d.desc + (short > 0 ? ` You are ${short} petals short.` : have ? ` You have ${have === 1 ? 'one' : have}.` : ''))); const r = el('div', 'house-from'); r.append(c, t, b); e.append(r) } }
  draw(); ctx.ui.open({ id: 'wares', title: from === 'sable' ? 'Out of Sable\'s garden' : 'The weaver\'s baskets', element: e, width: 'narrow', side: 'right' })
}
/** On the sand to the left of the weaver's seat (src/gather/coast.ts, WEAVE). */
export const STALL = { x: 354.4, z: 500.2, yaw: 2.6 }
let put: THREE.Object3D | null = null
function stall(ctx: Ctx) {
  const b = new Build(), W = ctx.spaces.world, y0 = W.groundAt(STALL.x, STALL.z), C = Math.cos(STALL.yaw), Q = Math.sin(STALL.yaw), y = (x: number, z: number) => W.groundAt(STALL.x + x * C + z * Q, STALL.z - x * Q + z * C) - y0, o = { cloth: S.porcelain, cloth2: S.porcelain, wood: S.porcelain, lit: false }
  const DRIFT = { c: '#b9ad99', c2: '#8f8370', r: 0.95, l: 'drift' as const }, top = Math.max(y(-0.7, 0), y(0.7, 0)) + 0.3; b.mat(DRIFT); for (const x of [-0.72, 0.7]) b.box(0.2, top - y(x, 0) + 0.1, 0.36, x, y(x, 0) - 0.1, 0, { b: 0.03, ry: x * 0.2 }); b.box(1.9, 0.05, 0.42, 0, top, 0, { b: 0.014, rz: 0.008 })
  const at = (id: string, x: number, z: number, h: number, r: number) => { b.push(x, h, z, { ry: r }); FURN.get(id)!.build(b, o); b.pop() }; at('dune-basket-lid', -0.55, 0, top + 0.05, 0.3); at('dune-basket-low', 0.12, 0, top + 0.05, 1); at('dune-basket-tall', 1.32, 0.12, y(1.32, 0.12) - 0.02, 0.4)
  b.push(0.66, top + 0.052, 0.02); b.mat({ c: '#4f7f8c', c2: '#38606c', r: 0.45, l: 'paint' }).lathe([[0, 0], [0.062, 0], [0.064, 0.006], [0.064, 0.094], [0.068, 0.098], [0.066, 0.102], [0.06, 0.1], [0.058, 0.03], [0, 0.03]], 0, 0, 0, { seg: 22 }); b.mat({ c: '#f0a9b4', c2: '#e58b9c', r: 0.8 }); for (let i = 0; i < 7; i++) b.ball(0.014, Math.sin(i * 2.4) * 0.034, 0.04 + i * 0.003, Math.cos(i * 2.4) * 0.034, { seg: 7, sy: 0.35 }); b.mat({ c: '#f3ead2', c2: '#e4d7b6', r: 0.9, l: 'pages' }).box(0.1, 0.075, 0.003, 0, 0.09, -0.045, { rx: -0.12, rz: 0.06 }); b.pop()
  const g = b.done(); g.position.set(STALL.x, y0, STALL.z); g.rotation.y = STALL.yaw; g.name = 'weaver\'s baskets'; return g
}
export const waresSystem: System = { name: 'house-wares',
  setup(ctx) {
    services.sable = { label: 'Is anything from the garden for sale?', run: c => openWares(c, 'sable') }; if (!WIDE) return
    ctx.interactables.add({ space: 'world', position: new THREE.Vector3(STALL.x, ctx.spaces.world.groundAt(STALL.x, STALL.z) + 0.6, STALL.z), radius: 1.9, priority: 0.8, prompt: () => put ? 'Look at the baskets' : null, interact: () => openWares(ctx, 'weaver') })
  },
  update(ctx, _dt) { if (!WIDE || ctx.space.id !== 'world') return; const p = ctx.player.position, d = Math.hypot(p.x - STALL.x, p.z - STALL.z); if (!put && d < 52) ctx.spaces.world.scene.add(put = stall(ctx)); if (put) put.visible = d < 58 } }
