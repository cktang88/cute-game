import { heightAt, pathCurves, type V2 } from '../world/layout.ts'
export interface Spot { x: number; z: number; yaw: number; /** seat height above the ground */ seat?: number }
/** Named spots villagers go to. `home` is per villager. */
export const PLACES: Record<string, Spot> = {
  green: { x: 95.4, z: 104.2, yaw: -1.2 }, greenbench: { x: 88.75, z: 107.2, yaw: 0.8, seat: 0.5 }, bettony: { x: 88.0, z: 95.2, yaw: 0.25 }, clock: { x: 99.7, z: 97.6, yaw: 2.4 }, board: { x: 96.9, z: 108.3, yaw: 0.84 },
  cart: { x: 72.7, z: 99.2, yaw: 0.5 }, nettle: { x: 74.9, z: 100.3, yaw: 3.1 }, table: { x: 77.3, z: 110.55, yaw: 3.14 }, sablewall: { x: 93.9, z: 113.65, yaw: 3.0, seat: 0.56 }, brambles: { x: 108, z: 88, yaw: 0.6 },
  mill: { x: 100.6, z: 169.5, yaw: 2.6 }, millview: { x: 108.5, z: 166.5, yaw: -2.6 }, homegate: { x: -4.4, z: 76.6, yaw: -2.5 }, pier: { x: 41.6, z: -18.6, yaw: 2.2 }, pierend: { x: 47.5, z: -25.5, yaw: 2.2 },
  stones: { x: -29, z: -176, yaw: -2.2 }, bridge: { x: 55.5, z: 101.8, yaw: -1.6 }, riverbank: { x: 51.5, z: 107.5, yaw: -1.6 }, springs: { x: 155.5, z: 138.5, yaw: 0.9 }, springs2: { x: 164.5, z: 137.5, yaw: -0.8 }, lavender: { x: 180.5, z: 31.5, yaw: 0.8 }, lavender2: { x: 176, z: 24, yaw: -2.2 },
}
/** Front doors of the houses the explore stream built, in world space. */
const door = (cx: number, cz: number, yaw: number, lx: number, lz: number): Spot => ({ x: 92 + cx + lx * Math.cos(yaw) + lz * Math.sin(yaw), z: 104 + cz - lx * Math.sin(yaw) + lz * Math.cos(yaw), yaw })
export const HOMES: Record<string, Spot> = {
  nettle: door(-10.5, -6.5, 1.03, 0, 3.4), bettony: door(-3.3, -12.6, 0.28, -0.9, 2.9), dorrit: door(9.8, -9.6, -0.72, 0, 3), fennimore: door(13.8, -2.2, -1.5, -1.4, 3.2), wick: door(7.2, 11.4, -2.6, 0.7, 2.7), sable: door(-8.2, 9.6, 2.45, 0, 2.4),
}
// ---------------------------------------------------------------- walking the paths
interface Node { x: number; z: number; to: number[] }
const N: Node[] = []; const near = (x: number, z: number, r: number) => N.findIndex(n => Math.hypot(n.x - x, n.z - z) < r)
for (const c of pathCurves) {
  let last = -1; c.forEach((p: V2, i) => {
    if (i % 2 && i !== c.length - 1) return; const end = i === 0 || i === c.length - 1, j = near(p[0], p[1], end ? 3.5 : 1.4), k = j >= 0 && j !== last ? j : N.push({ x: p[0], z: p[1], to: [] }) - 1
    if (last >= 0 && k !== last) { N[k].to.push(last); N[last].to.push(k) } last = k
  })
}
const closest = (x: number, z: number) => { let b = 0, d = 1e9; N.forEach((n, i) => { const q = (n.x - x) ** 2 + (n.z - z) ** 2; if (q < d) { d = q; b = i } }); return b }
/** Waypoints from a to b: across the grass when it is close, by the paths when it is not. */
export function route(ax: number, az: number, bx: number, bz: number): V2[] {
  if (Math.hypot(ax - bx, az - bz) < 17) return [[bx, bz]]
  const s = closest(ax, az), e = closest(bx, bz), D = new Float64Array(N.length).fill(1e9), P = new Int32Array(N.length).fill(-1), done = new Uint8Array(N.length); D[s] = 0
  for (;;) { let u = -1; for (let i = 0; i < N.length; i++) if (!done[i] && D[i] < 1e9 && (u < 0 || D[i] < D[u])) u = i; if (u < 0 || u === e) break; done[u] = 1; for (const v of N[u].to) { const d = D[u] + Math.hypot(N[u].x - N[v].x, N[u].z - N[v].z); if (d < D[v]) { D[v] = d; P[v] = u } } }
  const out: V2[] = [[bx, bz]]; for (let u = e; u >= 0; u = P[u]) out.unshift([N[u].x, N[u].z])
  // skip ahead to where it is sensible to join and leave the path
  while (out.length > 2 && Math.hypot(out[1][0] - ax, out[1][1] - az) < Math.hypot(out[0][0] - ax, out[0][1] - az) + 0.5) out.shift()
  while (out.length > 2 && Math.hypot(out[out.length - 3][0] - bx, out[out.length - 3][1] - bz) < 9) out.splice(out.length - 2, 1)
  return out
}
export const ground = heightAt
