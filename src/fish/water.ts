/** Which water is this, how deep, and who is feeding there now. */
import { heightAt, lakeDistAt, rng, waterAt } from '../world/layout.ts'
import { shoreZ } from '../world/wide/plan.ts'
import { tide } from '../world/wide/ground.ts'
import { KINDS, type Kind, type Water } from './kinds.ts'
export const depthAt = (x: number, z: number) => { const w = waterAt(x, z); return w > -1e3 ? w - heightAt(x, z) : -1 }
/** Metres of water a float needs. A beach is shallow for a long way out, so less will do there. */
export const deepAt = (z: number) => z > 300 ? 0.34 : 0.55
const FALLS = { x: 128, z: -112 }
export function waterOf(x: number, z: number): Water { if (z > 300) return x < -262 && x > -400 && z > 660 ? 'strand' : z < shoreZ(x) - 30 ? 'creek' : 'sea'; if (heightAt(x, z) > 20 || Math.hypot(x - FALLS.x, z - FALLS.z) < 34) return 'falls'; return lakeDistAt(x, z) < -1 ? 'lake' : 'river' }
export const WATER_NAME: Record<Water, string> = { river: 'the river', lake: 'the lake', falls: 'below the falls', creek: 'the tideway', sea: 'the sea', strand: 'the water off the Long Jetty' }
/** The tide is out: always, until the Tide Mirror is mended, and twice a day afterwards. */
export const isLow = () => tide.level < -0.75
const feeding = (k: Kind, h: number) => { const [a, b] = k.hours, inside = a < b ? h >= a && h < b : h >= a || h < b; if (inside) return 1; if (k.strict) return 0; const d = Math.min(...[a, b].map(q => { const e = Math.abs(h - q); return Math.min(e, 24 - e) })); return d < 1 ? 0.35 : 0.06 }
/** How likely each kind is, at this place and hour. */
export const chances = (w: Water, hour: number) => KINDS.map(k => ({ k, w: k.low && !isLow() ? 0 : (k.water[w] ?? 0) * feeding(k, hour) })).filter(q => q.w > 0)
export function pickKind(w: Water, hour: number, r: number, easy = false) { let l = chances(w, hour); if (easy) { const e = l.filter(q => q.k.rarity === 0); if (e.length) l = e } let s = r * l.reduce((a, q) => a + q.w, 0); for (const q of l) if ((s -= q.w) <= 0) return q.k; return l[0]?.k ?? KINDS[0] }
/** Most are about the usual size, a few are small, and very few are very large. */
export function pickSize(k: Kind, r: number, luck = 0) { const [a, b, c] = k.cm, q = Math.min(1, r + luck); return Math.round((q < 0.72 ? a + (b * 1.12 - a) * (q / 0.72) ** 0.7 : b * 1.12 + (c - b * 1.12) * ((q - 0.72) / 0.28) ** 2.4) * 2) / 2 }
/** Looking from a point: the farthest good spot not beyond `far`, or null. */
export function reachable(x: number, z: number, yaw: number, far: number, near = 1.6) { for (let d = far; d >= near; d -= 0.25) { const X = x + Math.sin(yaw) * d, Z = z + Math.cos(yaw) * d; if (depthAt(X, Z) >= deepAt(Z)) return { x: X, z: Z, d } } return null }
/** The direction with the most water in front of somebody, searched outward from where they already look. */
export function bestYaw(x: number, z: number, yaw: number) { let best = yaw, bs = 0; for (let k = 0; k <= 16; k++) for (const s of k ? [1, -1] : [1]) { const y = yaw + s * k * 0.14; let n = 0; for (const d of z > 300 ? [4, 6, 8, 10, 12, 13.5] : [3, 4.5, 6, 8, 10]) if (depthAt(x + Math.sin(y) * d, z + Math.cos(y) * d) >= deepAt(z)) n++; const q = n - k * 0.16; if (q > bs) { bs = q; best = y } } return bs > 0 ? best : null }
void rng
