/** The compost heap by the gate: where armfuls of the meadow go. A night turns them into something your beds are glad of. Greens want something dry with them, and then it takes less. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { heightAt } from '../world/layout.ts'
import { after, burst, chipBurst, hands, sound, tween } from './fx.ts'
import { at, C, GOLDEN, hash1, mix, n3, Sculpt, ss } from './geo.ts'
import { plantMat } from './materials.ts'
import { buildItem, isPerfect } from './models.ts'
import { GREY, plank, post } from './props.ts'
import { openWheel, wheelOpen } from './wheel.ts'

export const HEAP = { x: -19.6, z: 64.75, yaw: -Math.PI / 2 }
/** How much makes one load, of one sort only, and of green and dry together. A load feeds eight plants. */
const PLAIN = 24, MIXED = 16, DRY = new Set(['twig', 'pinecone', 'reed', 'seedhead', 'acorn', 'fern', 'wheat', 'oats'])
let ctx: Ctx, mound: THREE.Mesh, top: THREE.Group, green = 0, dry = 0, ready = 0, last: string[] = []; const pos = new THREE.Vector3()
const need = () => green && dry ? MIXED : PLAIN, held = () => green + dry
/** Growing things you can spare, cheap ones: nobody means to put a moon melon on the heap. */
const fits = () => ctx.inventory.all().filter(i => { const d = ctx.items.get(i.id); return !isPerfect(i.id) && (d.tags?.includes('wild') || i.id === 'pinecone' || ['flower', 'mushroom', 'crop', 'fruit', 'nut'].includes(d.category) && d.value <= 8 && !d.tags?.includes('cross')) }).sort((a, b) => +!!ctx.items.get(b.id).tags?.includes('wild') - +!!ctx.items.get(a.id).tags?.includes('wild') || b.n - a.n)
function bay() {
  const s = new Sculpt(0.8), W = 0.66, D = 0.56; for (const [x, z] of [[-W, -D], [W, -D], [-W, D], [W, D]]) post(s, at(x, -0.12, z), 0.94, 0.085, GREY, x * 9 + z)
  for (let i = 0; i < 4; i++) { const y = 0.13 + i * 0.185; plank(s, at(0, y, -D - 0.03, 0, 0, (hash1(i) - 0.5) * 0.03), W * 2 + 0.12, 0.145, 0.03, GREY, i, { moss: 0.5 }); for (const q of [-1, 1]) plank(s, at(q * (W + 0.03), y, 0, 0, Math.PI / 2, (hash1(i + q * 5) - 0.5) * 0.04), D * 2 + 0.1, 0.145, 0.03, GREY, i + q * 7, { moss: 0.4 }) }
  plank(s, at(0, 0.11, D + 0.03), W * 2 + 0.1, 0.15, 0.03, GREY, 21, { moss: 0.5 }); return s.geometry()
}
function pile() {
  const s = new Sculpt(0.8); s.ball(1, (_u, v, p) => { const g = n3(p[0] * 13, p[1] * 13, p[2] * 13); return mix(mix(C('#2f1f14'), C('#7a5434'), g), C('#8f9a4a'), ss(0.62, 0.8, n3(p[0] * 7 + 4, p[1] * 7, p[2] * 7)) * ss(0.4, 0.8, v) * 0.8) }, { nu: 46, nv: 26, s: [0.06, 0.1, 0, 0], m: at(0, 0, 0, 0, 0, 0, [0.62, 0.5, 0.52]), f: (x, y, z) => 0.92 + 0.16 * n3(x * 4 + 2, y * 4, z * 4) + 0.06 * n3(x * 13, y * 13, z * 13) })
  for (let i = 0; i < 120; i++) { const a = i * GOLDEN, r = Math.sqrt((i + 0.5) / 120), x = Math.sin(a) * r * 0.58, z = Math.cos(a) * r * 0.48, y = 0.5 * Math.sqrt(Math.max(0, 1 - r * r)); s.leaf({ m: at(x, y + 0.005, z, 1.2 + hash1(i) * 0.6, a * 3, 0), len: 0.08 + hash1(i + 3) * 0.09, w: 0.018 + hash1(i + 7) * 0.03, bend: 0.5, c: mix(C('#6b4a2c'), C('#7f9a4a'), hash1(i + 9)), c2: mix(C('#b98f52'), C('#b4c96a'), hash1(i + 11)), veins: 0, nu: 2, nv: 4, s: [0.1, 0.4, 0, 0] }) }
  return s.geometry()
}
/** 0.35 when empty: there is always something at the bottom of a heap. */
function show(pop = false) {
  const k = 0.35 + 0.95 * Math.min(1, (held() / PLAIN + ready) * 0.75), from = mound.scale.y; if (pop) tween(0.35, q => mound.scale.set(1 + 0.06 * Math.sin(q * Math.PI), from + (k - from) * q, 1 + 0.06 * Math.sin(q * Math.PI))); else mound.scale.set(1, k, 1)
  top.clear(); for (let i = 0; i < Math.min(11, held()) && last.length; i++) { const m = buildItem(last[i % last.length], 1), a = i * GOLDEN, r = Math.sqrt((i + 0.4) / 11); m.scale.setScalar(0.27); m.position.set(Math.sin(a) * r * 0.42, 0.08 + 0.5 * k * Math.sqrt(1 - r * r * 0.8), Math.cos(a) * r * 0.36); m.rotation.set(1.2 + hash1(i) * 0.5, a, 0); top.add(m) }
}
function add(id: string) {
  const n = ctx.inventory.count(id); if (!n || !ctx.inventory.remove(id, n)) return; if (DRY.has(id)) dry += n; else green += n; last = [id, ...last.filter(q => q !== id)].slice(0, 4); const from = ctx.player.position.clone(); from.y += 0.6; const to = pos.clone(); to.y += 0.25
  for (let i = 0; i < Math.min(7, n); i++) after(i * 0.06, () => { const m = buildItem(id, 1); ctx.spaces.world.scene.add(m); tween(0.34, k => { m.position.lerpVectors(from, to, k); m.position.y += Math.sin(k * Math.PI) * 0.6; m.scale.setScalar(0.26); m.rotation.set(k * 4, k * 5, 0) }, () => { m.removeFromParent(); sound('step-grass', to, 1 + i * 0.05, 0.6); burst('leaf', to, { n: 2, speed: 0.8, up: 0.8, size: 0.07, life: 0.5, colors: ['#8ab84e', '#b98f52'] }) }) })
  after(0.45, () => show(true)); const loads = Math.floor(held() / need())
  ctx.ui.toast(loads ? `Enough for ${loads === 1 ? 'a load' : `${loads} loads`} of compost by morning` : `${held()} of ${need()} on the heap${dry ? green ? '' : '. Something green with it makes it quicker' : '. Something dry with it, twigs or fern, makes it quicker'}`, { icon: ctx.items.icon(id), kind: loads ? 'good' : undefined })
  if (fits().length) after(0.25, () => { if (ctx.space.id === 'world' && !ctx.input.locked) fill() })
}
const fill = () => openWheel(ctx, 'Onto the heap, Esc when done', fits().map(i => ({ id: i.id, n: i.n, note: `All ${i.n}, ${DRY.has(i.id) ? 'dry' : 'green'}` })), add)
/** For the tests. */
export const heapState = () => ({ green, dry, ready })
export const compost = {
  /** `feed` gives one load to up to eight plants and says how many took it. */
  setup(c: Ctx, feed: (from: THREE.Vector3) => number) {
    ctx = c; const y = heightAt(HEAP.x, HEAP.z), g = new THREE.Group(); pos.set(HEAP.x, y + 0.35, HEAP.z); g.name = 'gather:compost'; g.position.set(HEAP.x, y, HEAP.z); g.rotation.y = HEAP.yaw
    const b = new THREE.Mesh(bay(), plantMat); mound = new THREE.Mesh(pile(), plantMat); for (const m of [b, mound]) m.castShadow = m.receiveShadow = true; top = new THREE.Group(); g.add(b, mound, top); c.spaces.world.scene.add(g); c.spaces.world.colliders.add({ kind: 'box', x: HEAP.x, z: HEAP.z, hx: 0.62, hz: 0.72, y1: y + 0.9 }); show()
    c.interactables.add({ space: 'world', position: pos, radius: 1.9, priority: 0.02, prompt: () => wheelOpen() || c.time < hands.worked + 4 ? null : ready ? `Fork compost onto your beds${ready > 1 ? ` (${ready} loads)` : ''}` : fits().length ? held() ? `Add to the heap (${held()} of ${need()})` : 'Put wild things on the compost heap' : null, interact: () => {
      if (!ready) { fill(); return } const n = feed(pos); if (!n) { c.ui.toast('Nothing is growing that has not had some. It keeps'); if (fits().length) fill(); return }
      ready--; void c.player.act('dig', pos); sound('dig', pos, 0.9, 0.7); chipBurst(pos, '#4a3020', { n: 16, speed: 2.2, up: 3, size: 0.07 }); show(true); c.ui.toast(`${n} plants fed. They come up sooner, and are likelier to be perfect`, { kind: 'good' })
    } })
    c.events.on('day', () => { const n = Math.floor(held() / need()); if (!n) return; const left = held() - n * need(), k = held() ? green / held() : 1; ready += n; green = Math.round(left * k); dry = left - green; show(); after(3.5, () => c.ui.toast(`The heap has worked. ${n === 1 ? 'A load' : `${n} loads`} of compost for your beds`, { kind: 'good' })) })
    c.save.slice<{ green: number; dry: number; ready: number; last: string[] }>('compost', { save: () => ({ green, dry, ready, last }), load: d => { ({ green, dry, ready } = d); last = d.last.filter(i => c.items.has(i)); show() } })
  },
}
