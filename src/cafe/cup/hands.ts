import type { Pour } from './sim.ts'
/** Pours that are already known: for "just make it", for hired neighbours, and for testing. Each is a path of (time, x, y, lifted, flow). */
type Key = [t: number, x: number, y: number, lift: number, flow: number]
export type Pattern = 'heart' | 'tulip' | 'rosetta' | 'swan' | 'dot' | 'waves'
const wiggle = (t0: number, t1: number, y0: number, y1: number, n: number, w0: number, w1: number, flow: number, x0 = 0, x1 = 0): Key[] => Array.from({ length: n * 6 + 1 }, (_, i) => { const k = i / (n * 6); return [t0 + (t1 - t0) * k, x0 + (x1 - x0) * k + Math.sin(k * n * Math.PI * 2) * (w0 + (w1 - w0) * k), y0 + (y1 - y0) * k, 0, flow] })
export const PATTERNS: Record<Pattern, Key[]> = {
  dot: [[0, 0, -0.1, 0, 1], [2.6, 0, -0.1, 0, 1]],
  heart: [...wiggle(0, 0.9, -0.22, -0.26, 3, 0.1, 0.08, 0.6), [1.1, 0, -0.3, 0, 0.9], [1.3, 0, -0.26, 0, 1], [3.5, 0, -0.26, 0, 1], [3.65, 0, -0.36, 0.4, 0.3], [3.85, 0, -0.7, 1, 0.35], [4.25, 0, -0.1, 1, 0.4], [4.7, 0, 0.34, 1, 0.75], [5.5, 0, 0.66, 1, 0.9], [5.6, 0, 0.68, 1, 0]],
  tulip: [...[0, 1, 2, 3].flatMap((i): Key[] => { const t = i * 1.1, y = 0.06 - i * 0.2, e = t + 0.72 - i * 0.08; return [[t, 0, y - 0.12, 0, 0], [t + 0.05, 0, y - 0.12, 0, 0.9], [e, 0, y + 0.12, 0, 0.9], [e + 0.05, 0, y + 0.12, 0, 0]] }), [4.8, 0, -0.78, 1, 0.7], [5.9, 0, 0.74, 1, 0.5]],
  rosetta: [[0, 0, 0.05, 0, 0.8], [0.15, 0, 0.05, 0, 0.8], ...wiggle(0.15, 1.3, 0, -0.04, 3, 0.2, 0.26, 0.6), ...wiggle(1.3, 4.0, -0.04, -0.7, 8, 0.27, 0.08, 0.5), [4.2, 0, -0.7, 0, 0.5], [4.4, 0, -0.76, 1, 0.6], [5.7, 0, 0.76, 1, 0.45]],
  waves: [...wiggle(0, 4, 0.1, -0.6, 6, 0.3, 0.25, 0.7)],
  swan: [...wiggle(0, 2.6, -0.02, -0.5, 6, 0.17, 0.08, 0.6, -0.2, -0.46), [2.75, -0.46, -0.62, 1, 0.7], [3.7, 0.0, 0.34, 1, 0.5], [3.75, 0.1, 0.36, 0, 0], [3.8, 0.12, 0.34, 0, 0.12], [4.05, 0.42, 0.16, 0, 0.1], [4.3, 0.5, -0.08, 0, 0.09], [4.55, 0.36, -0.3, 0, 0.09], [4.75, 0.26, -0.48, 0, 0.1], [4.85, 0.24, -0.5, 0, 0.6], [5.25, 0.24, -0.5, 0, 0.6], [5.3, 0.3, -0.62, 1, 0.5], [5.6, 0.12, -0.42, 1, 0.45], [5.65, 0.1, -0.4, 1, 0]],
}
export const lengthOf = (p: Pattern) => PATTERNS[p][PATTERNS[p].length - 1][0]
/** Where the hand is at time t. Null once it is over. `shake` 0..1 is how unsteady it is. */
export function handAt(p: Pattern, t: number, dt: number, shake = 0): Pour | null {
  const K = PATTERNS[p], key = (s: number) => { let i = 1; while (i < K.length - 1 && K[i][0] < s) i++; const a = K[i - 1], b = K[i], k = Math.min(1, Math.max(0, (s - a[0]) / Math.max(1e-4, b[0] - a[0]))), w = (n: number) => a[n] + (b[n] - a[n]) * k; return [w(1) + shake * 0.05 * (Math.sin(s * 5.1) + Math.sin(s * 8.3 + 1)), w(2) + shake * 0.05 * Math.sin(s * 4.3 + 2), w(3), w(4)] }
  // a wrist rounds its corners
  const at = (s: number) => { const a = key(s); let x = 0, y = 0; for (let i = -2; i <= 2; i++) { const b = key(Math.max(0, s + i * 0.035)); x += b[0] / 5; y += b[1] / 5 } return [x, y, a[2], a[3]] }
  if (t > lengthOf(p)) return null; const a = at(t - dt), b = at(t); return { x: b[0], y: b[1], vx: (b[0] - a[0]) / dt, vy: (b[1] - a[1]) / dt, flow: b[3], float: 1 - b[2] }
}
