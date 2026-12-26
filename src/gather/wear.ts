/** Small hollows in the grass round things worth finding, written into the one ground map that terrain and grass both read. */
import { HALF, WORLD_SIZE } from '../world/layout.ts'
import { groundTexture } from '../world/groundcolor.ts'
/** keep = how much grass stays at the centre (0..1); earth = how far the soil shows through. */
/** to = the colour underneath. Gives back a way to undo it. */
export function wear(x: number, z: number, r: number, keep: number, earth = 0.25, to = [96, 88, 52]) {
  const was: number[] = []
  const tex = groundTexture(), d = tex.image.data as Uint8Array, N = tex.image.width as number, c = N / WORLD_SIZE, u = (x + HALF) * c - 0.5, v = (z + HALF) * c - 0.5, R = r * c
  for (let j = Math.ceil(v - R); j <= v + R; j++) for (let i = Math.ceil(u - R); i <= u + R; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue; const t = 1 - Math.hypot(i - u, j - v) / R; if (t <= 0) continue
    const f = Math.min(1, t * 1.8), k = (j * N + i) * 4; was.push(k, d[k], d[k + 1], d[k + 2], d[k + 3]); d[k + 3] = Math.round(d[k + 3] * (1 - f * (1 - keep))); const e = f * earth; d[k] += (to[0] - d[k]) * e; d[k + 1] += (to[1] - d[k + 1]) * e; d[k + 2] += (to[2] - d[k + 2]) * e
  }
  tex.needsUpdate = true; return () => { for (let i = 0; i < was.length; i += 5) d.set(was.slice(i + 1, i + 5), was[i]); tex.needsUpdate = true }
}
