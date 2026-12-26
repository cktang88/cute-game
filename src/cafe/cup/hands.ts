import type { Pour } from './sim.ts'
/** Pours that are already known: for "just make it", for hired neighbours, and for testing. Each is a path of (time, x, y, lifted, flow). */
type Key = [t: number, x: number, y: number, lift: number, flow: number]
export type Pattern = 'heart' | 'tulip' | 'rosetta' | 'swan' | 'layers' | 'dot' | 'waves'
export const wiggle = (t0: number, t1: number, y0: number, y1: number, n: number, w0: number, w1: number, flow: number, x0 = 0, x1 = 0): Key[] => Array.from({ length: n * 6 + 1 }, (_, i) => { const k = i / (n * 6); return [t0 + (t1 - t0) * k, x0 + (x1 - x0) * k + Math.sin(k * n * Math.PI * 2) * (w0 + (w1 - w0) * k), y0 + (y1 - y0) * k, 0, flow] })
/** The last stroke: lift, go back to the near side, and draw a line away through all of it. */
const cut = (t: number, y0: number, flow: number, y1 = 0.86, x = 0, T = 1): Key[] => [[t, x, y0, 1, 0], [t + 0.2, x, y0 - 0.02, 1, flow], [t + 0.2 + T, x * -0.5, y1, 1, flow], [t + 0.25 + T, x * -0.5, y1, 1, 0]]
export const PATTERNS: Record<Pattern, Key[]> = {
  dot: [[0, 0, -0.1, 0, 1], [2.6, 0, -0.1, 0, 1]],
  heart: [[0, 0, -0.02, 0, 0.8], [2.4, 0, -0.16, 0, 0.85], [2.45, 0, -0.16, 0, 0], [2.6, 0, -0.7, 1, 0], [2.75, 0, -0.85, 1, 0.35], [3.3, 0, 0, 1, 0.45], [4.6, 0, 0.6, 1, 0.8], [4.9, 0, 0.82, 1, 0.6], [4.95, 0, 0.82, 1, 0]],
  tulip: [...wiggle(0, 1.5, 0.2, 0.16, 5, 0.17, 0.2, 0.62), [1.55, 0, 0.16, 0, 0], [2.2, 0.01, -0.3, 0, 0], [2.25, 0.01, -0.3, 0, 0.8], [2.8, 0, -0.27, 0, 0.8], [2.85, 0, -0.27, 0, 0], [3.35, 0, -0.66, 0, 0], [3.4, 0, -0.66, 0, 0.75], [3.75, 0, -0.64, 0, 0.75], [3.8, 0, -0.64, 0, 0], ...cut(4.1, -0.9, 0.3, 0.72)],
  rosetta: [...wiggle(0, 1.4, 0.16, 0.14, 4, 0.22, 0.3, 0.6), ...wiggle(1.4, 4.2, 0.1, -0.72, 8, 0.34, 0.1, 0.34, 0, 0.05), [4.25, 0.05, -0.74, 0, 0], ...cut(4.4, -0.84, 0.5, 0.82, 0.05)],
  layers: [...wiggle(0, 3.6, 0.14, -0.12, 9, 0.2, 0.15, 0.5), [3.65, 0, -0.12, 0, 0], ...cut(3.9, -0.82, 0.45, 0.8)],
  waves: [...wiggle(0, 4, 0.1, -0.6, 6, 0.3, 0.25, 0.7)],
  swan: [...wiggle(0, 0.9, 0.14, 0.12, 3, 0.12, 0.17, 0.5, -0.12, -0.14), ...wiggle(0.9, 2.9, 0.08, -0.44, 7, 0.22, 0.08, 0.36, -0.14, -0.38), [2.95, -0.38, -0.46, 0, 0], [3.1, -0.42, -0.5, 1, 0.3], [3.85, -0.02, 0.38, 1, 0.3], [3.9, 0, 0.38, 1, 0], [4.1, 0.1, 0.34, 0, 0], [4.15, 0.1, 0.34, 0, 0.16], [4.4, 0.36, 0.26, 0, 0.14], [4.65, 0.54, 0.06, 0, 0.1], [4.9, 0.54, -0.18, 0, 0.1], [5.15, 0.44, -0.38, 0, 0.1], [5.35, 0.3, -0.48, 0, 0.07], [5.38, 0.3, -0.48, 0, 0], [5.6, 0.24, -0.46, 0, 0], [5.63, 0.24, -0.46, 0, 0.55], [5.83, 0.24, -0.46, 0, 0.55], [5.86, 0.24, -0.46, 0, 0], [6.05, 0.29, -0.51, 1, 0], [6.1, 0.29, -0.51, 1, 0.1], [6.4, 0.02, -0.32, 1, 0.1], [6.45, 0.02, -0.32, 1, 0]],
}
export const lengthOf = (p: Pattern) => PATTERNS[p][PATTERNS[p].length - 1][0]
/** Where the hand is at time t. Null once it is over. `shake` 0..1 is how unsteady it is. */
export function handAt(p: Pattern, t: number, dt: number, shake = 0): Pour | null {
  const K = PATTERNS[p], key = (s: number) => { let i = 1; while (i < K.length - 1 && K[i][0] < s) i++; const a = K[i - 1], b = K[i], k = Math.min(1, Math.max(0, (s - a[0]) / Math.max(1e-4, b[0] - a[0]))), w = (n: number) => a[n] + (b[n] - a[n]) * k; return [w(1) + shake * 0.05 * (Math.sin(s * 5.1) + Math.sin(s * 8.3 + 1)), w(2) + shake * 0.05 * Math.sin(s * 4.3 + 2), w(3), w(4)] }
  // a wrist rounds its corners
  const at = (s: number) => { const a = key(s); let x = 0, y = 0; for (let i = -2; i <= 2; i++) { const b = key(Math.max(0, s + i * 0.035)); x += b[0] / 5; y += b[1] / 5 } return [x, y, a[2], a[3]] }
  if (t > lengthOf(p)) return null; const a = at(t - dt), b = at(t); return { x: b[0], y: b[1], vx: (b[0] - a[0]) / dt, vy: (b[1] - a[1]) / dt, flow: b[3], float: 1 - b[2] }
}
