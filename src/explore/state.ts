/** What the player has found out so far. Saved. */
import type * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { POIS } from '../world/layout.ts'

/** Side of the fog grid: 4 m cells over 512 m. */
export const FOG = 128
/** One of the player's own marks: where, which of the six pictures, and what they call it. */
export interface Pin { x: number; z: number; i: number; n: string }
export const PINS = 24
export const state = {
  /** landmark id -> visited */ places: new Set<string>(),
  /** one-off things already done */ found: new Set<string>(),
  /** small counters (stones on a cairn, moves in a chess game) */ tally: {} as Record<string, number>,
  /** a Work's heart -> the piece of jewelry set in it */ gems: {} as Record<string, string>,
  fog: new Uint8Array(FOG * FOG),
  /** the place of their own the player is following, and its name */ way: null as [number, number] | null, wayName: '',
  pins: [] as Pin[],
  /** bumps when the fog changes */ rev: 0,
}
export const found = state.found
/** Give a one-time reward and remember it. */
export function reward(ctx: Ctx, key: string, item: string, at: THREE.Vector3, msg?: string, puzzle = false) {
  if (found.has(key)) return false
  found.add(key); ctx.inventory.add(item, 1, at); if (msg) ctx.ui.toast(msg, { kind: 'good' }); if (puzzle) { ctx.audio.play('solved'); setTimeout(() => ctx.audio.play('discover'), 1100) } else ctx.audio.play('discover'); return true
}
const pack = (a: Uint8Array) => { let s = ''; for (let i = 0; i < a.length; i += 8) { let v = 0; for (let k = 0; k < 8; k++) if (a[i + k]) v |= 1 << k; s += String.fromCharCode(v) } return btoa(s) }
const unpack = (s: string, a: Uint8Array) => { const b = atob(s); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i >> 3) >> (i & 7) & 1 }
export function saveState(ctx: Ctx, loaded: () => void) {
  ctx.save.slice('explore', {
    save: () => ({ p: [...state.places], f: [...found], t: state.tally, g: pack(state.fog), w: state.way, wn: state.wayName, pins: state.pins, gems: state.gems }),
    load: d => { state.places.clear(); for (const p of d.p) if (POIS.some(q => q.id === p)) state.places.add(p); found.clear(); for (const f of d.f) found.add(f); Object.assign(state.tally, d.t); unpack(d.g, state.fog); state.way = d.w; state.wayName = d.wn ?? ''; state.pins = Array.isArray(d.pins) ? d.pins.slice(0, PINS) : []; state.gems = d.gems ?? {}; state.rev++; loaded() },
  })
}
