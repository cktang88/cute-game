/** What the player has found out so far. Saved. */
import type * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { inwards, outwards } from '../world/lands.ts'
import { POIS } from '../world/layout.ts'

/** Side of the fog grid: 4 m cells over 512 m. */
/** The fog of the map: 4 m cells over the whole wide country, 1536 m across. */
export const FOG = 384, FOG_HALF = FOG * 2
/** Cell of a world coordinate, clamped to the sheet. */
export const fogCell = (v: number) => Math.min(FOG - 1, Math.max(0, Math.floor((v + FOG_HALF) / 4)))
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
export const pack = (a: Uint8Array) => { let s = ''; for (let i = 0; i < a.length; i += 8) { let v = 0; for (let k = 0; k < 8; k++) if (a[i + k]) v |= 1 << k; s += String.fromCharCode(v) } return btoa(s) }
/** A save from before the wide country holds 128 x 128 cells, the valley alone: it goes into the middle. */
export const unpack = (s: string, a: Uint8Array) => { const b = atob(s), n = Math.round(Math.sqrt(b.length * 8)), o = (FOG - n) / 2; a.fill(0); if (o < 0 || o % 1) return false
  // from the days when the country was 1024 m across: everything outside the valley has moved outwards since
  if (n === 256) { const q: [number, number] = [0, 0], at = (v: number) => Math.min(255, Math.max(0, Math.floor((v + 512) / 4))); for (let j = 0; j < FOG; j++) for (let i = 0; i < FOG; i++) { inwards(i * 4 + 2 - FOG_HALF, j * 4 + 2 - FOG_HALF, q); const k = at(q[1]) * 256 + at(q[0]); a[j * FOG + i] = b.charCodeAt(k >> 3) >> (k & 7) & 1 } return true }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; a[(j + o) * FOG + i + o] = b.charCodeAt(k >> 3) >> (k & 7) & 1 } return false }
export function saveState(ctx: Ctx, loaded: () => void) {
  ctx.save.slice('explore', {
    save: () => ({ p: [...state.places], f: [...found], t: state.tally, g: pack(state.fog), w: state.way, wn: state.wayName, pins: state.pins, gems: state.gems }),
    load: d => { state.places.clear(); for (const p of d.p) if (POIS.some(q => q.id === p)) state.places.add(p); found.clear(); for (const f of d.f) found.add(f); Object.assign(state.tally, d.t); const moved = unpack(d.g, state.fog); state.way = d.w; state.wayName = d.wn ?? ''; state.pins = Array.isArray(d.pins) ? d.pins.slice(0, PINS) : []; state.gems = d.gems ?? {}; if (moved) { if (state.way) state.way = outwards(...state.way); for (const q of state.pins) [q.x, q.z] = outwards(q.x, q.z) } state.rev++; loaded() },
  })
}

/** Where the jackdaw's nest really stands (places/small.ts puts it beside the path): for the mark of whoever sends the player there. */
export const nestAt = { x: 23.2, z: 82.6 }
