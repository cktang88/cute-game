/** Castles that were built before are pressed again off to the side, so that walking up to one costs nothing. */
import { type Op, Field, HALF } from './field.ts'
export interface Ask { id: number; ops: Op[]; /** heights of the beach on a raster of n x n over the plot */ h: Float32Array; n: number; cell: number; far: number }
const post = (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage.bind(self)
self.onmessage = (e: MessageEvent<Ask>) => {
  const { id, ops, h, n, cell, far } = e.data, at = (x: number, z: number) => { const u = Math.min(n - 1.001, Math.max(0, (x + HALF) / (2 * HALF) * (n - 1))), v = Math.min(n - 1.001, Math.max(0, (z + HALF) / (2 * HALF) * (n - 1))), i = u | 0, k = v | 0, a = u - i, b = v - k, q = k * n + i; return (h[q] * (1 - a) + h[q + 1] * a) * (1 - b) + (h[q + n] * (1 - a) + h[q + n + 1] * a) * b }
  const skin = (c: number) => { const f = new Field(c, at); f.ops = ops.slice(); f.again(); f.skin(); return f }
  const a = skin(cell), near = a.gather(), hole = a.holes(), b = skin(far).gather(), l = [near, b].flatMap(q => [q.P.buffer, q.N.buffer, q.A.buffer, q.I.buffer]) as ArrayBuffer[]; if (hole) l.push(hole.buffer as ArrayBuffer); post({ id, near, far: b, hole, nx: a.nx, cell: a.cell }, l)
}
