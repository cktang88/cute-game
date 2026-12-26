import type * as THREE from 'three'
export interface GameEvents {
  /** critters: a moss-back has lain down again, here */ 'moss-back-settled': { mossback: unknown; x: number; z: number }
  /** critters: a snow owlet has been found */ 'owlet-found': { owlets: unknown; owlet: unknown; found: number; of: number }
  /** critters: an ember fox has woken */ 'fox-awake': { foxes: unknown; fox: unknown }
  /** critters: an ember fox has lit a wick */ 'fox-lit': { foxes: unknown; wick: { x: number; z: number }; lit: number; of: number }
  /** critters: one more thistle sheep has come into its fold */ 'sheep-home': { flock: unknown; home: number; of: number }
  /** critters: the bell frogs have sung their tune through, and every note was in its place */ 'frogs-in-tune': { frogs: unknown }
  /** critters: a row of lantern crabs has settled in a new order, dimmest light first */ 'crabs-lined': { crabs: unknown; order: { bright: number; kind: string }[] }
  'item:add': { id: string; n: number; total: number; from?: THREE.Vector3 }
  'item:remove': { id: string; n: number; total: number }
  'gather': { id: string; n: number }
  'poi:discover': { id: string; name: string }
  'crop:plant': { id: string }
  'crop:harvest': { id: string; n: number }
  'craft': { id: string }
  'sale': { id: string; petals: number; buyer: string }
  'house:place': { id: string; room: string }
  'house:expand': { room: string }
  'talk': { who: string }
  'day': { day: number }
  'space': { id: string }
  'petals': { total: number; delta: number }
  'valley:mend': { id: string; on: boolean }
  /** a lane has all its lamps burning: src/explore/lanes.ts */ 'lane:lit': { id: string }
  /** open the big map with this place in the middle: explore listens */ 'map:show': { x: number; z: number; lead?: string; /** what is there, said beside the mark */ name?: string }
  /** a lead has become new, open, done or hidden: src/core/leads.ts */ 'lead': { id: string; state: 'hidden' | 'new' | 'open' | 'done' }
  'quality': { quality: string }
}
export class Emitter {
  private m = new Map<string, Set<(d: any) => void>>()
  on<K extends keyof GameEvents>(k: K, f: (d: GameEvents[K]) => void) { if (!this.m.has(k)) this.m.set(k, new Set()); this.m.get(k)!.add(f); return () => { this.m.get(k)!.delete(f) } }
  emit<K extends keyof GameEvents>(k: K, d: GameEvents[K]) { this.m.get(k)?.forEach(f => { try { f(d) } catch (e) { console.error(`[event ${k}]`, e) } }) }
}
