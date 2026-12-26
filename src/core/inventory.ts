import type { InventoryApi, SaveApi } from './types.ts'
import { items } from './items.ts'
import type { Emitter } from './events.ts'
export function createInventory(ev: Emitter, save: SaveApi): InventoryApi {
  const m = new Map<string, number>(); let petals = 60
  save.slice('inventory', { save: () => ({ items: [...m], petals }), load: d => { m.clear(); d.items.forEach(([k, v]) => m.set(k, v)); petals = d.petals; ev.emit('petals', { total: petals, delta: 0 }) } })
  return {
    count: id => m.get(id) ?? 0,
    add(id, n = 1, from) { const t = (m.get(id) ?? 0) + n; m.set(id, t); ev.emit('item:add', { id, n, total: t, from }) },
    remove(id, n = 1) { const h = m.get(id) ?? 0; if (h < n) return false; h === n ? m.delete(id) : m.set(id, h - n); ev.emit('item:remove', { id, n, total: h - n }); return true },
    /** What a save holds that this game does not know (a thing from the wide country) stays in the save and is not shown. */
    all: () => [...m].filter(([id]) => items.has(id)).map(([id, n]) => ({ id, n })),
    get petals() { return petals }, set petals(v) { const delta = v - petals; petals = v; ev.emit('petals', { total: v, delta }) },
  }
}
