import * as THREE from 'three'
import { linocut } from './linocut.ts'
import { cutStone } from './cutstone.ts'
import type { ItemCategory, ItemDef, ItemsApi } from './types.ts'
const defs = new Map<string, ItemDef>(), icons = new Map<string, string>(), families: [string, (id: string) => ItemDef | null][] = []
function find(id: string) {
  let d = defs.get(id); if (d) return d
  for (const [p, make] of families) if (id.startsWith(p) && (d = make(id) ?? undefined)) { defs.set(id, d); return d }
}
/** Pictures from an earlier visit, and somebody who keeps new ones. */
export const iconShelf = { /** cut from a sheet that came with the game */ ready: null as ((id: string) => string) | null, keep: null as ((id: string, url: string) => void) | null, put(id: string, url: string) { if (!icons.has(id) && !redrawn.has(id)) icons.set(id, url) } }
const redrawn = new Set<string>()
let r: THREE.WebGLRenderer | null = null
export const items: ItemsApi = {
  register(l) { for (const d of l) defs.set(d.id, { ...defs.get(d.id), ...d }) },
  family(p, f) { families.push([p, f]) },
  get(id) { const d = find(id); if (!d) throw new Error(`Unknown item "${id}"`); return d },
  has: id => !!find(id),
  list: (c?: ItemCategory) => [...defs.values()].filter(d => !c || d.category === c),
  model(id) {
    const d = items.get(id); if (d.build) return d.build()
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 2), new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.6 })); m.position.y = 0.4; m.castShadow = true
    return new THREE.Group().add(m)
  },
  redraw(id) { icons.delete(id); redrawn.add(id) },
  icon(id) {
    if (icons.has(id)) return icons.get(id)!
    const got = redrawn.has(id) ? '' : iconShelf.ready?.(id); if (got) { icons.set(id, got); return got }
    const gem = cutStone(id); if (gem) { icons.set(id, gem); return gem }
    r ??= new THREE.WebGLRenderer({ alpha: true }); const u = linocut(r, items.model(id), items.get(id).color, id); icons.set(id, u); if (u && !redrawn.has(id)) iconShelf.keep?.(id, u); return u
  },
}
