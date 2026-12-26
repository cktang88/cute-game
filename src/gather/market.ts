/** The barrow by the gate: load what you cannot use, a whole kind at a time, and the mill cart takes it to market overnight. Pays less than your own stall, and asks nothing of you. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { heightAt } from '../world/layout.ts'
import { after, sound, tween } from './fx.ts'
import { hash1 } from './geo.ts'
import { buildItem, isPerfect } from './models.ts'
import { openWheel, wheelOpen } from './wheel.ts'

const X = -19.45, Z = 69.65, SHARE = 0.6, KINDS = new Set(['fruit', 'nut', 'mushroom', 'flower', 'crop']), load = new Map<string, number>(), at = new THREE.Vector3()
let ctx: Ctx, heap: THREE.Group
/** The first sixteen of a kind fetch the full price, the rest a sixth: a meadow is for vases, not for a living. Crops always sell. */
const MANY = 16, each = (id: string) => Math.max(1, Math.round(ctx.items.get(id).value * SHARE)), sum = (id: string, n: number) => ctx.items.get(id).category === 'crop' ? each(id) * n : Math.round(each(id) * (Math.min(n, MANY) + Math.max(0, n - MANY) / 6)), worth = () => [...load].reduce((a, [id, n]) => a + sum(id, n), 0)
/** What the market will have: anything that grows. Your best are left out, they do better on the stall. */
const spare = () => ctx.inventory.all().filter(i => { const d = ctx.items.get(i.id); return (KINDS.has(d.category) || d.tags?.includes('wild')) && d.value > 0 && !isPerfect(i.id) }).sort((a, b) => b.n - a.n)
function show() {
  heap.clear(); let k = 0; const l = [...load]; if (l.length) for (let i = 0; i < Math.min(12, [...load.values()].reduce((a, b) => a + b, 0)); i++) { const m = buildItem(l[k++ % l.length][0], 1), a = i * 2.4, r = 0.2 * Math.sqrt((i % 7 + 0.3) / 7); m.scale.setScalar(0.24); m.position.set(Math.sin(a) * r, (i > 6 ? 0.13 : 0) + 0.03 * hash1(i), Math.cos(a) * r * 1.5); m.rotation.set(0.5 * hash1(i + 3), a, 0.5 * hash1(i + 9)); heap.add(m) }
}
export const market = {
  setup(c: Ctx) {
    ctx = c; at.set(X, heightAt(X, Z) + 0.62, Z); heap = new THREE.Group(); heap.name = 'gather:market'; heap.position.copy(at); c.spaces.world.scene.add(heap)
    c.interactables.add({ space: 'world', position: at, radius: 1.7, priority: -0.03, prompt: () => wheelOpen() || !spare().length ? null : load.size ? `Load more for market (${worth()} petals so far)` : 'Load the barrow for market', interact: () => { fill() } }); const fill = () => openWheel(c, 'Send to market, Esc when done', spare().map(i => ({ id: i.id, n: i.n, note: `All ${i.n}, for ${sum(i.id, i.n + (load.get(i.id) ?? 0)) - sum(i.id, load.get(i.id) ?? 0)} petals tomorrow` })), id => {
      const n = c.inventory.count(id); if (!n || !c.inventory.remove(id, n)) return; load.set(id, (load.get(id) ?? 0) + n); const from = c.player.position.clone(); from.y += 0.6
      for (let i = 0; i < Math.min(6, n); i++) after(i * 0.07, () => { const m = buildItem(id, 1); c.spaces.world.scene.add(m); tween(0.34, k => { m.position.lerpVectors(from, at, k); m.position.y += Math.sin(k * Math.PI) * 0.6; m.scale.setScalar(0.26); m.rotation.y = k * 5 }, () => { m.removeFromParent(); sound('place', at, 1 + i * 0.07, 0.5) }) })
      after(0.45, show); c.ui.toast(`${n} ${c.items.get(id).name.toLowerCase()} on the barrow. The cart comes in the night`, { icon: c.items.icon(id), kind: 'good' }); if (spare().length) after(0.25, () => { if (c.space.id === 'world' && !c.input.locked) fill() })
    })
    c.events.on('day', () => { if (!load.size) return; const p = worth(), n = [...load.values()].reduce((a, b) => a + b, 0); load.clear(); show(); c.inventory.petals += p; after(2.5, () => { sound('gem', c.player.position, 0.9, 0.5); c.ui.toast(`The cart took ${n} things from your barrow to market: ${p} petals`, { kind: 'good' }) }) })
    c.save.slice<{ load: [string, number][] }>('barrow', { save: () => ({ load: [...load] }), load: d => { load.clear(); for (const [id, n] of d.load) load.set(id, n); show() } })
  },
}
