/** Three strands and the order they were crossed in: where each one lies, for the board and for the thing in the bag. */
export interface Cross { /** the outer strand that went over: from the back, or from the front */ side: -1 | 1; /** 0 lifted .. 1 lying across */ t: number }
const S = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
export const HALF = 1.42, FAT = 0.19
/** Which strand lies in which lane, back to front, before each crossing. */
export function lanes(l: Cross[]) { const now = [0, 1, 2], out: number[][] = [[...now]]; for (const c of l) { const i = c.side < 0 ? 0 : 2, q = now[i]; now[i] = now[1]; now[1] = q; out.push([...now]) } return out }
/** Middle and thickness of a strand at x. `tuck`: 0 loose ends lie apart .. 1 drawn together, end to end. */
export function strand(l: Cross[], L: number[][], s: number, x: number, tuck: number, plump: number, out: [number, number, number]) {
  const n = l.length, loose = 0.27, wide = (2 * HALF - 0.36) / Math.max(1, n), dx = loose + (wide - loose) * tuck, x0 = -HALF + 0.12 + 0.06 * tuck, last = x0 + n * dx, taper = Math.sqrt(Math.max(0, 1 - (Math.abs(x) / (HALF + 0.02)) ** 2.6)), end = x < 0 ? taper : 1 + (taper - 1) * tuck
  let lane = L[0].indexOf(s) - 1, h = 0
  for (let i = 0; i < n; i++) { const u = (x - x0 - i * dx) / dx, a = L[i].indexOf(s), b = L[i + 1].indexOf(s); if (a === b || u <= -0.15) continue; const t = l[i].t, over = a !== 1; lane += (b - a) * S(u, 0, 1) * t; if (u < 1.25) h += (over ? 0.150 : -0.030) * Math.sin(Math.PI * Math.min(1, Math.max(0, (u + 0.15) / 1.4))) ** 1.3 * t; if (over && t < 1) h += 0.42 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * S(u, 0, 1.4) }
  const gap = 0.222 + 0.05 * (plump - 1) + (1 - tuck) * 0.24 * S(x, last, last + 0.55), r = FAT * plump * (0.30 + 0.70 * end) * Math.sqrt(Math.max(0.02, 1 - (Math.abs(x) / HALF) ** 26))
  out[0] = r * 0.80 + h * (0.4 + 0.6 * end); out[1] = lane * gap * (0.25 + 0.75 * end); out[2] = r; return out
}
/** Back, front, back, front. */
export const even = (n: number): Cross[] => Array.from({ length: n }, (_, i) => ({ side: i % 2 ? 1 : -1, t: 1 }))
