import type { Collider } from '../core/types.ts'
import { heightAt, pathCurves, waterAt, type V2 } from '../world/layout.ts'
export interface Spot { x: number; z: number; yaw: number; /** seat height above the ground */ seat?: number; /** round seat: centre x, z and radius */ at?: [number, number, number] }
/** Named spots villagers go to. `home` is per villager. */
export const PLACES: Record<string, Spot> = {
  green: { x: 95.4, z: 104.2, yaw: -1.2 }, greenbench: { x: 88.75, z: 107.2, yaw: 0.8, seat: 0.5, at: [87.6, 106.2, 1.45] }, bettony: { x: 87.9, z: 97.2, yaw: 0.6 }, clock: { x: 99.7, z: 97.6, yaw: 2.4 }, board: { x: 96.9, z: 108.3, yaw: 0.84 },
  cart: { x: 72.7, z: 99.2, yaw: 0.5 }, nettle: { x: 74.9, z: 100.3, yaw: 3.1 }, table: { x: 77.3, z: 110.55, yaw: 3.14 }, sablewall: { x: 93.9, z: 113.65, yaw: 3.0, seat: 0.56 }, brambles: { x: 108, z: 88, yaw: 0.6 },
  mill: { x: 100.6, z: 169.5, yaw: 2.6 }, millview: { x: 108.5, z: 166.5, yaw: -2.6 }, homegate: { x: -4.4, z: 76.6, yaw: -2.5 }, pier: { x: 41.6, z: -18.6, yaw: 2.2 }, pierend: { x: 47.5, z: -25.5, yaw: 2.2 },
  stones: { x: -29, z: -176, yaw: -2.2 }, bridge: { x: 55.5, z: 101.8, yaw: -1.6 }, riverbank: { x: 51.2, z: 109.3, yaw: -1.6 }, springs: { x: 151.8, z: 139.2, yaw: 0.9 }, springs2: { x: 164.5, z: 137.5, yaw: -0.8 }, lavender: { x: 180.5, z: 31.5, yaw: 0.8 }, lavender2: { x: 176, z: 24, yaw: -2.2 },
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
/** A way over that comes and goes: the nearest bits of path at both ends, joined by what is between. */
export function link(way: V2[], on: boolean) {
  const k = way.map(p => { const j = N.findIndex(n => n.x === p[0] && n.z === p[1]); return j >= 0 ? j : N.push({ x: p[0], z: p[1], to: [] }) - 1 }), ends = [k[0], k[k.length - 1]].map(i => { let b = -1, d = 1e9; N.forEach((n, j) => { if (k.includes(j)) return; const q = Math.hypot(n.x - N[i].x, n.z - N[i].z); if (q < d) { d = q; b = j } }); return b }), all = [ends[0], ...k, ends[1]]
  for (let i = 1; i < all.length; i++) { const a = N[all[i - 1]], b = N[all[i]]; a.to = a.to.filter(j => j !== all[i]); b.to = b.to.filter(j => j !== all[i - 1]); if (on) { a.to.push(all[i]); b.to.push(all[i - 1]) } }
}
const closest = (x: number, z: number) => { let b = 0, d = 1e9; N.forEach((n, i) => { const q = (n.x - x) ** 2 + (n.z - z) ** 2; if (q < d) { d = q; b = i } }); return b }
/** Waypoints from a to b: across the grass when it is close, by the paths when it is not. */
export function route(ax: number, az: number, bx: number, bz: number, cs: Iterable<Collider> = []): V2[] {
  if (Math.hypot(ax - bx, az - bz) < 24) return around(ax, az, bx, bz, cs)
  const s = closest(ax, az), e = closest(bx, bz), D = new Float64Array(N.length).fill(1e9), P = new Int32Array(N.length).fill(-1), done = new Uint8Array(N.length); D[s] = 0
  for (;;) { let u = -1; for (let i = 0; i < N.length; i++) if (!done[i] && D[i] < 1e9 && (u < 0 || D[i] < D[u])) u = i; if (u < 0 || u === e) break; done[u] = 1; for (const v of N[u].to) { const d = D[u] + Math.hypot(N[u].x - N[v].x, N[u].z - N[v].z); if (d < D[v]) { D[v] = d; P[v] = u } } }
  const out: V2[] = [[bx, bz]]; for (let u = e; u >= 0; u = P[u]) out.unshift([N[u].x, N[u].z])
  // skip ahead to where it is sensible to join and leave the path
  while (out.length > 2 && Math.hypot(out[1][0] - ax, out[1][1] - az) < Math.hypot(out[0][0] - ax, out[0][1] - az) + 0.5) out.shift()
  while (out.length > 2 && Math.hypot(out[out.length - 3][0] - bx, out[out.length - 3][1] - bz) < 9) out.splice(out.length - 2, 1)
  // through the village, walk the square rather than the line on the map
  const V = (x: number, z: number) => Math.hypot(x - 92, z - 104) < 21; if (V(ax, az)) while (out.length > 2 && V(...out[0])) out.shift(); if (V(bx, bz)) while (out.length > 2 && V(...out[out.length - 2])) out.splice(out.length - 2, 1)
  // around whatever stands between the door and the path, at both ends
  const j = out[0], q = out.length > 1 ? out[out.length - 2] : null, near = (x: number, z: number, u: number, v: number) => Math.hypot(x - u, z - v) < 48, head = near(ax, az, ...j) ? around(ax, az, ...j, cs) : [j]
  return q ? [...head, ...out.slice(1, -1), ...(near(...q, bx, bz) ? around(...q, bx, bz, cs) : [[bx, bz] as V2])] : head
}
const C = 0.5, PAD = 7
/** A short walk that goes round things: A* on a half-metre grid, then pulled tight. */
function around(ax: number, az: number, bx: number, bz: number, cs: Iterable<Collider>): V2[] {
  const x0 = Math.min(ax, bx) - PAD, z0 = Math.min(az, bz) - PAD, w = Math.ceil((Math.abs(ax - bx) + PAD * 2) / C) + 1, d = Math.ceil((Math.abs(az - bz) + PAD * 2) / C) + 1, near: Collider[] = []
  for (const c of cs) { const r = (c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz)) + 1; if (c.x > x0 - r && c.x < x0 + w * C + r && c.z > z0 - r && c.z < z0 + d * C + r) near.push(c) }
  const hit = (x: number, z: number, r: number) => { if (Math.hypot(x - ax, z - az) < 0.8 || Math.hypot(x - bx, z - bz) < 0.8) return false; const y = heightAt(x, z); for (const c of near) { if (y + 0.8 < (c.y0 ?? -1e9) || y > (c.y1 ?? 1e9) - 0.05) continue; if (c.kind === 'circle') { if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + r) ** 2) return true } else { const q = Math.cos(c.yaw ?? 0), s = Math.sin(c.yaw ?? 0), u = Math.abs((x - c.x) * q - (z - c.z) * s) - c.hx, v = Math.abs((x - c.x) * s + (z - c.z) * q) - c.hz; if (Math.hypot(Math.max(0, u), Math.max(0, v)) < r) return true } } return waterAt(x, z) > y + 0.1 }
  const free = (px: number, pz: number, qx: number, qz: number) => { const l = Math.hypot(qx - px, qz - pz), n = Math.ceil(l / 0.3); for (let i = 1; i < n; i++) if (hit(px + (qx - px) * i / n, pz + (qz - pz) * i / n, 0.38)) return false; return true }
  if (free(ax, az, bx, bz)) return [[bx, bz]]
  const T = new Int8Array(w * d), wall = (i: number) => T[i] || (T[i] = hit(x0 + (i % w) * C, z0 + Math.floor(i / w) * C, 0.42) ? 2 : 1), id = (x: number, z: number) => Math.round((z - z0) / C) * w + Math.round((x - x0) / C), s = id(ax, az), e = id(bx, bz), G = new Float32Array(w * d).fill(1e9), P = new Int32Array(w * d).fill(-1), ex = e % w, ez = Math.floor(e / w)
  // buckets by estimated length keep this a handful of lines and fast enough
  const B: number[][] = [], put = (i: number, g: number) => { G[i] = g; const f = Math.floor((g + Math.hypot(i % w - ex, Math.floor(i / w) - ez)) * 2); (B[f] ??= []).push(i) }; put(s, 0); let found = false
  for (let f = 0; f < B.length && f < 900 && !found; f++) { const b = B[f]; if (!b) continue; while (b.length) { const i = b.pop()!; if (i === e) { found = true; break } const x = i % w, z = Math.floor(i / w), g = G[i]; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { if (!q && !r) continue; const u = x + q, v = z + r; if (u < 0 || v < 0 || u >= w || v >= d) continue; const j = v * w + u, n = g + (q && r ? 1.414 : 1); if (n < G[j] - 1e-3 && wall(j) < 2) { P[j] = i; put(j, n) } } } }
  if (!found) return [[bx, bz]]
  const line: V2[] = [[bx, bz]]; for (let i = P[e]; i >= 0; i = P[i]) line.unshift([x0 + (i % w) * C, z0 + Math.floor(i / w) * C]); line[0] = [ax, az]
  const out: V2[] = []; for (let i = 0; i < line.length - 1;) { let k = Math.min(line.length - 1, i + 60); while (k > i + 1 && !free(line[i][0], line[i][1], line[k][0], line[k][1])) k--; out.push(line[k]); i = k } return out
}
