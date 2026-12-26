/** What is to be found in the Saltings (the downs' own things are shaped and sown in downs.ts). What the sea leaves, and where to look for it: oysters on the flats that only low tide shows, a line of frosted glass and shells where the last high water stopped, salt dried in the hollows above it, samphire on the mud. New every tide or two. Carnelian stands in the rock under the chalk (seams.ts). Elderwood's own things are in elder.ts. Only in the wide country. */
import { holdup } from './holdup.ts'
import * as THREE from 'three'
import type { Interactable, ItemDef, System, Ctx } from '../core/types.ts'
import { heightAt, rng, waterAt } from '../world/layout.ts'
import { land, WIDE } from '../world/lands.ts'
import { roadDist, tide, wideReady } from '../world/wide/ground.ts'
import { shoreZ } from '../world/wide/plan.ts'
import { landHere, soil, soilAt } from '../world/wide/soil.ts'
import { clearGround, isClear } from '../world/flora/api.ts'
import { Batch } from './batch.ts'
import { after, burst, chipBurst, collect, ease, sound, tween } from './fx.ts'
import { at, C, hash1, mix, n3, ring, Sculpt, ss, TAU, type RGB } from './geo.ts'
import { gemMat, plantMat, plantWindMat } from './materials.ts'
import { extraParts, type Part } from './models.ts'
import { extraGlints } from './wild.ts'
import { settings } from '../core/settings.ts'
import { flies, setFlies } from './flies.ts'
import { haloAdd } from './halo.ts'
import { BARE, ELDER, ELDER_DEFS, STAYS, sculptElder, sowElder, type Elder } from './elder.ts'
import { DOWNS_DEFS, inFlint, sculptDowns, sowDowns, type Downs } from './downs.ts'

const DEFS: [string, ItemDef['category'], string, number, number, string, string][] = [
  ['pearl', 'gem', 'Pearl', 92, 2, '#f2e8e4', 'A small complaint, beautifully put. For the bench, and for the great mirror.'],
  ['seaglass', 'gem', 'Sea glass', 26, 1, '#7fc7b2', 'Somebody\'s bottle, forgiven. The bench will set it, and lantern crabs collect it.'],
  ['carnelian', 'gem', 'Carnelian', 58, 2, '#d97a34', 'A sunset that stayed to see what happened. For the bench, and for the great mirror.'],
  ['shell', 'material', 'Scallop shell', 7, 0, '#eec3aa', 'You can hear the sea in it. The sea can hear you. For a shelf, or the stall.'],
  ['sea-salt', 'material', 'Sea salt', 14, 0, '#f4f6f4', 'What the tide forgot to take home. For loaves, and for the tearoom.'],
  ['samphire', 'crop', 'Samphire', 16, 1, '#4f9a5a', 'Seasoned at birth. For the only tart that is not sweet, or the stall.'],
  ...DOWNS_DEFS, ...ELDER_DEFS,
]
const fan = (s: Sculpt, m: THREE.Matrix4, R: number, dome: number, a: RGB, b: RGB, inside = false) => s.surface({ nu: s.seg(66, 11), nv: s.seg(20, 4), m, s: inside ? [0.85, 0.35, 0.03, 0.12] : [0.35, 0.3, 0, 0],
  p: (u, v) => { const t = (u * 2 - 1) * 1.16, rib = Math.cos((u * 2 - 1) * Math.PI * 9), r = R * (0.05 + 0.95 * v) * (1 - 0.07 * Math.abs(t) + 0.022 * rib * v); return [Math.sin(t) * r, dome * R * Math.sin(Math.min(1, v * 1.05) * Math.PI * 0.86) * (1 - 0.35 * t * t) + 0.018 * R * rib * v, Math.cos(t) * r] },
  c: (u, v) => { const rib = 0.5 + 0.5 * Math.cos((u * 2 - 1) * Math.PI * 9), band = 0.5 + 0.5 * Math.sin(v * 21 + 0.8 * Math.sin(u * 5)); return inside ? mix(C('#fff4ec'), C('#e8c6cf'), v * 0.6) : mix(mix(mix(a, b, rib * 0.6 + 0.2), C('#fff1e2'), band * 0.35 * v), C('#a5604c'), ss(0.25, 0, v) * 0.6) } })
function scallop(s: Sculpt) { fan(s, at(0, 0.1, -0.45, -0.34, 0, 0), 0.95, 0.3, C('#e07f5e'), C('#fbd9c0')); for (const q of [-1, 1]) s.leaf({ m: at(q * 0.02, 0.1, -0.46, 1.25, q * 1.25, 0), len: 0.26, w: 0.12, bend: 0.1, tip: 0.5, belly: 1.4, c: C('#d98a6c'), c2: C('#f6d3bb'), veins: 0 }) }
const GLASS: [string, string][] = [['#3f9c86', '#b5ead8'], ['#4d8fc4', '#cfe9fb'], ['#d6e6d2', '#ffffff'], ['#8a6a2c', '#e2c078']]
function glassBit(s: Sculpt, m: THREE.Matrix4, r: number, k: number, col: number) { const [a, b] = GLASS[col].map(C); s.ball(r, (_u, v, p) => mix(mix(a, b, 0.15 + 0.5 * v), C('#ffffff'), ss(0.55, 0.85, n3(p[0] / r * 5 + k, p[1] / r * 5, p[2] / r * 5)) * 0.4), { nu: 26, nv: 16, m, s: [0.22, 1, 0.07, 0], f: (x, y, z) => { const t = Math.atan2(x, z); return (0.8 + 0.2 * Math.cos(t * 3 + k) * (1 - y * y) + 0.1 * Math.cos(t * 2 + k * 2) * (1 - y * y)) * (1 - 0.1 * y * y) } }) }
const grey = (p: [number, number, number], k: number): RGB => mix(mix(C('#7d766c'), C('#d8cdb8'), n3(p[0] * 9 + k, p[1] * 14, p[2] * 9)), C('#a7a3a0'), (0.5 + 0.5 * Math.sin(Math.hypot(p[0], p[2]) * 60 + 4 * n3(p[0] * 6, 1, p[2] * 6 + k))) * 0.45)
/** One valve, longer than wide, its edge frilled in layers. */
const valve = (s: Sculpt, m: THREE.Matrix4, L: number, k: number, lid: boolean) => { for (const inside of [false, true]) s.surface({ nu: s.seg(40, 8), nv: s.seg(14, 4), m, close: true, s: inside ? [0.85, 0.2, 0.05, 0.1] : [0.4, 0, 0, 0],
  p: (u, v) => { const t = u * TAU, w = L * v * (0.42 + 0.05 * Math.sin(t * 3 + k) + 0.02 * Math.sin(t * 9 + k)), fr = 0.03 * L * Math.sin(t * 13 + k + v * 9) * v * v; return [Math.sin(t) * w * 0.72, (lid ? 1 : -1) * L * 0.13 * (1 - v * v) + fr + (inside ? (lid ? -1 : 1) * L * 0.025 * (1 - v) : 0), Math.cos(t) * w + L * 0.38] },
  c: (_u, v, p) => inside ? mix(C('#fbf4f0'), C('#a99fc4'), ss(0.5, 1, v) * 0.7) : mix(grey(p, k), C('#e6ddcb'), ss(0.85, 1, v) * 0.6) }) }
function oysters(s: Sculpt, v: number, full: boolean) {
  s.ball(0.3, (_u, _h, p) => mix(mix(C('#6f675c'), C('#b9ab92'), n3(p[0] * 7, p[1] * 7, p[2] * 7 + v)), C('#5f8046'), ss(0.5, 0.7, n3(p[0] * 5, p[1] * 5, p[2] * 5 + v)) * 0.7), { nu: 28, nv: 16, m: at(0, -0.04, 0, 0, v, 0, [1.35, 0.5, 1.1]), s: [0.35, 0, 0, 0], f: (x, y, z) => 0.8 + 0.4 * n3(x * 2 + v, y * 2, z * 2) })
  // a crust of small ones, each grown on its neighbour, and the big one on top, tipped back
  for (let i = 0; i < 15; i++) { const k = hash1(v * 11 + i), a = i * 2.4 + v, q = 0.12 + 0.3 * Math.sqrt(i / 15), L = 0.2 + k * 0.13, m = ring(a, q, 0.15 - q * 0.32, 0.25 + k * 0.7, 1, k * 2 - 1); valve(s, m, L, i + v, false); valve(s, m.clone().multiply(at(0, 0.02 * L, 0, -0.04 - 0.1 * hash1(i + 9), 0, 0)), L, i + v + 2, true) }
  const m = at(0, 0.2, -0.2, 0.12, 0.4 + v, 0.05), L = 0.52, o = full ? 0.55 : 0.13; valve(s, m, L, v, false); valve(s, m.clone().multiply(at(0, 0.02 * L, 0, -o, 0, 0)), L, v + 2, true)
  if (full) s.ball(0.055, (_u, h) => mix(C('#e8d8e6'), C('#fffdf8'), h), { nu: 16, nv: 11, m: m.clone().multiply(at(0, 0.045, 0.27)), s: [1, 0.4, 0.22, 0.1] })
}
function saltPan(s: Sculpt, v: number) {
  // a dried puddle: plates of crust curling at their edges, frost between them
  const cr = (x: number, z: number) => { let a = 9, b = 9; for (let i = 0; i < 19; i++) { const q = i * 2.4 + v, r = 0.6 * Math.sqrt((i + 0.4) / 19), e = Math.hypot(Math.sin(q) * r - x, Math.cos(q) * r - z); if (e < a) { b = a; a = e } else if (e < b) b = e } return ss(0, 0.05, b - a) }
  const edge = (a: number) => 1 + 0.15 * Math.sin(a * 3 + v) + 0.07 * Math.sin(a * 7 + v) + 0.03 * Math.sin(a * 17)
  s.surface({ nu: s.seg(120, 14), nv: s.seg(34, 5), close: true, s: (_u, t) => [0.5 - 0.3 * t, 0.25, 0.03 * (1 - t), 0],
    p: (u, t) => { const a = u * TAU, r = 0.6 * t * edge(a), x = Math.sin(a) * r, z = Math.cos(a) * r, c = cr(x, z); return [x, 0.035 + 0.02 * (1 - c) - 0.05 * ss(0.85, 1, t) + 0.008 * n3(x * 30, v, z * 30), z] },
    c: (_u, t, p) => { const c = cr(p[0], p[2]), g = n3(p[0] * 44, v, p[2] * 44); return mix(mix(mix(C('#e6e4da'), C('#ffffff'), g), C('#ffffff'), 1 - c), C('#cbb98e'), ss(0.8, 1, t + (g - 0.5) * 0.2) * 0.85) } })
  if (s.d > 0.3) for (let i = 0; i < 70; i++) { const k = hash1(i + v * 7), a = hash1(i + 60) * TAU, r = 0.5 * Math.sqrt(hash1(i + 3)), q = 0.004 + k * k * 0.009; s.facets(cube(q), (_i, f) => f > 3 && f < 6 ? C('#ffffff') : C('#e6eef0'), [0.95, 0.4, 0.05, 0], at(Math.sin(a) * r, 0.045 + q * 0.5, Math.cos(a) * r, k, k * 6, k * 0.8)) }
}
type V = [number, number, number]
const cube = (r: number): V[][] => { const f: V[][] = []; for (let ax = 0; ax < 3; ax++) for (const q of [-1, 1]) { const P = (a: number, b: number): V => { const p: V = [0, 0, 0]; p[ax] = q * r; p[(ax + 1) % 3] = a * r; p[(ax + 2) % 3] = b * r * q; return p }; f.push([P(-1, -1), P(1, -1), P(1, 1)], [P(-1, -1), P(1, 1), P(-1, 1)]) } return f }
function samphire(s: Sculpt, v: number, sprig = false) {
  // jointed, see-through, upright like small candlesticks
  const twig = (m: THREE.Matrix4, L: number, r: number, red: number) => { const j = Math.max(2, Math.round(L / (r * 6))); s.tube([[0, 0, 0], [0.04 * L, L * 0.5, 0], [0.02 * L, L, 0]], t => r * (1.05 - t * 0.35) * (0.84 + 0.16 * Math.abs(Math.sin(t * j * Math.PI))) * Math.min(1, (1.02 - t) * 14), (_u, t) => mix(mix(C('#2c7a3c'), C('#8fd05a'), 0.2 + t * 0.8), mix(C('#e0563c'), C('#c22a4a'), red), ss(0.55, 1, t) * red), { nu: 8, nv: Math.min(26, j * 4), m, s: [0.6, 0.9, 0.03, 0] }) }
  const N = sprig ? 5 : s.d > 0.3 ? 20 : 11; for (let i = 0; i < N; i++) { const k = hash1(i + v * 5), a = i * 2.4, L = sprig ? 0.8 + k * 0.2 : 0.22 + k * 0.16, r = sprig ? 0.034 : 0.012, red = hash1(i + 40 + v) * 0.9, m = sprig ? at((i - 2) * 0.07, 0, (k - 0.5) * 0.1, 0, i, (2 - i) * 0.14) : ring(a, 0.34 * Math.sqrt(i / N), 0, 0.05 + k * 0.3, 1, a); twig(m, L, r, red)
    for (let j = 1; j < 5; j++) for (const q of [-1, 1]) twig(m.clone().multiply(at(0.03 * L, L * (0.12 + j * 0.16), 0, 0, j * 1.57, 0)).multiply(at(0, 0, 0, 0, 0, q * 0.55)), L * (0.44 - j * 0.06), r * 0.8, red) }
}
const parts = new Map<string, Part[]>(), D = [1, 0.5, 0.25, 0.12]
/** `id` is an item, or `oyster0`, `oyster1` (with a pearl), `pan`, `patch`, `glass0..3`. */
function shoreParts(id: string, lod: 0 | 1 | 2 | 3, v = 0): Part[] | null {
  const key = `${id}:${v}:${lod}`, had = parts.get(key); if (had) return had; const s = new Sculpt(D[lod]); let mat: THREE.Material = plantMat, wind: THREE.Material | undefined
  if (id === 'pearl') s.ball(0.5, (_u, h, p) => mix(mix(C('#dcc6d6'), C('#fffaf2'), h), C('#c4dbe0'), ss(0.45, 0.75, n3(p[0] * 2.4, p[1] * 3, p[2] * 2.4)) * 0.45), { nu: 40, nv: 28, m: at(0, 0.5, 0), s: [1, 0.35, 0.05, 0.12], f: (x, y, z) => 1 + 0.012 * Math.sin(x * 3 + y * 2) * z })
  else if (id === 'seaglass') { glassBit(s, at(-0.16, 0.13, 0, 0.1, 0.3, 0.08, [1.1, 0.42, 1]), 0.42, 1, 0); glassBit(s, at(0.33, 0.12, 0.2, 0, 1.2, -0.12, [1, 0.45, 0.9]), 0.26, 4, 1); glassBit(s, at(0.12, 0.34, -0.12, 0.2, 2, 0.1, [1.1, 0.5, 0.9]), 0.2, 7, 2) }
  else if (id === 'carnelian') { mat = gemMat; for (const [x, y, z, r, k] of [[-0.12, 0.3, 0, 0.4, 1], [0.34, 0.2, 0.14, 0.25, 5], [0.1, 0.16, -0.32, 0.2, 9]]) s.ball(r, (_u, h, p) => mix(mix(C('#a8490f'), C('#ee9440'), h * 0.7 + 0.15), C('#fff0d4'), ss(0.45, 0.95, Math.sin(p[1] / r * 13 + n3(p[0] * 5, p[1] * 5, p[2] * 5) * 6)) * 0.7), { nu: 40, nv: 28, m: at(x, y, z, k, k * 2, 0, [1.1, 0.85, 0.95]), s: [1, 0.3, 0.2, 0], f: (a, b, c) => 0.86 + 0.26 * n3(a * 1.7 + k, b * 1.7, c * 1.7) }) }
  else if (id === 'shell') s.with(at(0, 0.5, 0, 1.15, 0, 0.12), () => scallop(s)); else if (id === 'scallop') scallop(s); else if (id === 'sea-salt') { for (let i = 0; i < 46; i++) { const k = hash1(i), a = i * 2.4, r = 0.44 * Math.sqrt(i / 46), q = 0.05 + k * 0.075; s.facets(cube(q), (_i, f) => f % 3 ? C('#ffffff') : C('#cfe0e8'), [0.95, 0.35, 0.04, 0], at(Math.sin(a) * r, 0.05 + 0.34 * (1 - (r / 0.44) ** 1.4) * (0.4 + 0.6 * k), Math.cos(a) * r, k * 0.7, k * 6, (k - 0.5) * 0.8)) } }
  else if (id === 'samphire') samphire(s, 1, true); else if (id === 'oyster0' || id === 'oyster1') oysters(s, v, id === 'oyster1'); else if (id === 'pan') saltPan(s, v); else if (id === 'patch') { samphire(s, v); wind = plantWindMat }
  else if (id.startsWith('glass')) { const n = +id[5]; glassBit(s, at(0, 0.03, 0, 0.12, v, 0.1, [1.15, 0.42, 1]), 0.13, v + 1, n); if (v) glassBit(s, at(0.2, 0.02, 0.1, 0, v * 2, 0.1, [1, 0.45, 0.85]), 0.075, v + 6, (n + 1) % 4) } else { const m = sculptDowns(s, id, v) ?? sculptElder(s, id, v); if (!m) return null; if (m === plantWindMat) wind = m; else mat = m }
  if (DEFS.some(d => d[0] === id)) s.fit(1); const g = s.geometry(); g.name = `shore:${key}`; const r: Part[] = [{ geo: g, mat, wind } as Part]; if (id === 'at-resin') r.push(...shoreParts('gold-resin', lod, v)!); parts.set(key, r); return r
}
const model = (id: string, lod: 0 | 1 = 0) => { const g = new THREE.Group(); for (const p of shoreParts(id, lod)!) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = m.receiveShadow = true; g.add(m) } return g }

type Shore = 'oyster' | 'glass' | 'shell' | 'salt' | 'samphire'
type Kind = Shore | Downs | Elder
const elder = (k: Kind) => ELDER[k as Elder] as (typeof ELDER)[Elder] | undefined, each = (f: (e: (typeof ELDER)[Elder]) => number | string) => Object.fromEntries(Object.entries(ELDER).map(([k, e]) => [k, f(e)])) as never
interface Find { kind: Kind; key: string; x: number; y: number; z: number; yaw: number; s: number; v: number; back: number; it?: Interactable; pop: number; /** far from any road */ deep?: boolean; /** how it lies on the slope */ q: THREE.Quaternion }
const UP = new THREE.Vector3(0, 1, 0), finds: Find[] = [], REACH = 75, AGAIN: Record<Kind, number> = { oyster: 2, glass: 1, shell: 1, salt: 2, samphire: 2, ring: 2, flint: 3, feather: 1, berry: 2, ...each(e => e.again) as Record<Elder, number> }
let ctx: Ctx, batch: Batch, last = new THREE.Vector3(1e9, 0, 0), dirty = true, wet = 9
const full = (f: Find) => hash1(f.v * 131 + ctx.clock.day * 17 + Math.round(f.x * 7)) < 0.36, dry = (f: Find) => f.y > tide.level - 0.04, out = (f: Find) => ctx.clock.day >= f.back
const lie = ({ x, z, yaw, q }: Find) => q.setFromUnitVectors(UP, new THREE.Vector3(heightAt(x - 0.6, z) - heightAt(x + 0.6, z), 1.2, heightAt(x, z - 0.6) - heightAt(x, z + 0.6)).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw))
function add(kind: Kind, key: string, x: number, y: number, z: number, r: () => number, face?: number) {
  if (kind === 'flint') for (let i = 0; i < 6; i++) y = Math.min(y, heightAt(x + 0.35 * Math.sin(i * 1.05), z + 0.35 * Math.cos(i * 1.05))) /* bedded, on a slope too */
  const any = r() * TAU, yaw = face ?? any, s = 0.85 + r() * 0.4, v = Math.floor(r() * 3), f: Find = { kind, key, x, y, z, yaw, s, v, back: 0, pop: 1, q: new THREE.Quaternion() }; lie(f); finds.push(f)
}
function place() {
  const r = rng(9241), g = soil(), w = {} as ReturnType<typeof landHere>, beds: [number, number][] = [], want: Record<Shore, number> = { oyster: 26, glass: 44, shell: 0, salt: 16, samphire: 26 }, n: Record<Shore, number> = { oyster: 0, glass: 0, shell: 0, salt: 0, samphire: 0 }, gap: Record<Shore, number> = { oyster: 2.2, glass: 3, shell: 4, salt: 7, samphire: 5 }
  const L = land('saltings'), all = (Object.keys(want) as Shore[]); for (let i = 0; i < 60000 && !all.every(k => n[k] >= want[k]); i++) {
    const x = L.x + (r() - 0.5) * 620, z = shoreZ(x) - 100 + r() * 240 /* along the coast, wherever the country puts it */, roll = r(), h = heightAt(x, z); if (h < -1.2 || h > 1.7 || isClear(x, z)) continue; soilAt(x, z, g); if (g.road < 2.4 || g.slope > 0.16 || (landHere(x, z, w), w.saltings < 0.6) || g.site > 0.3) continue
    const soft = g.sand + g.shingle + g.mud, k: Shore | '' = soft < 0.4 ? '' : h < -0.45 && (n.oyster < 5 && beds.length < 5 || beds.some(b => Math.hypot(b[0] - x, b[1] - z) < 9)) ? 'oyster' : h > -0.05 && h < 0.42 && g.sand + g.shingle > 0.4 ? roll < 0.6 ? 'glass' : 'shell' : h > -0.9 && h < 0 && g.sand > 0.3 && roll < 0.12 ? 'shell' : g.mud > 0.25 && h > 0 && h < 0.7 ? 'samphire' : h > 0.5 && h < 1.6 && g.grass < 0.12 && roll < 0.1 ? 'salt' : ''
    if (!k || n[k] >= want[k] || finds.some(f => Math.hypot(f.x - x, f.z - z) < (f.kind === k ? gap[k] : 1.6))) continue; if (k === 'oyster' && !beds.some(b => Math.hypot(b[0] - x, b[1] - z) < 9)) { if (beds.some(b => Math.hypot(b[0] - x, b[1] - z) < 40)) continue; beds.push([x, z]) }
    n[k]++; add(k, `${k}${n[k]}`, x, h, z, r)
  }
}
const look = (f: Find, lod: 0 | 1 | 2 | 3) => elder(f.kind) ? shoreParts(`at-${f.kind}`, lod, out(f) ? f.v : f.v + BARE)! : f.kind === 'oyster' ? shoreParts(full(f) ? 'oyster1' : 'oyster0', lod, f.v)! : f.kind === 'glass' ? shoreParts('glass' + Math.round(f.x * 3 + 900) % 4, lod, f.v)! : f.kind === 'ring' ? shoreParts('clump', lod, f.v)! : f.kind === 'flint' ? shoreParts(out(f) ? 'nodule' : `split${held(f)}`, lod, f.v)! : f.kind === 'feather' ? shoreParts('plume', lod, f.v)! : f.kind === 'berry' ? shoreParts('bank', lod, f.v)! : f.kind === 'shell' ? shoreParts('scallop', lod)! : f.kind === 'salt' ? shoreParts('pan', lod, f.v)! : shoreParts('patch', lod, f.v)!
const SIZE: Record<Kind, number> = { oyster: 1.15, glass: 1.35, shell: 0.36, salt: 0.95, samphire: 1.25, ring: 1.35, flint: 0.62, feather: 0.95, berry: 1.35, ...each(e => e.size) as Record<Elder, number> }, SAY: Record<Kind, string> = { oyster: 'Open the oyster', glass: 'Pick up the sea glass', shell: 'Pick up the shell', salt: 'Scrape up the salt', samphire: 'Pick samphire', ring: 'Pick field mushrooms', flint: 'Tap the flint', feather: 'Pick up the feather', berry: 'Pick wild strawberries', ...each(e => e.say) as Record<Elder, string> }
/** Held up, if it is the first one. */
const first = (id: string, p: THREE.Vector3) => { const m = ctx.items.model(id); m.position.copy(p); m.scale.setScalar(0.4); ctx.spaces.world.scene.add(m); if (holdup.first(id, m, p.clone(), id === 'pearl' ? 0.36 : 0.5)) return true; m.removeFromParent(); return false }
function gain(f: Find, id: string, n = 1) { const p = new THREE.Vector3(f.x, f.y + 0.15, f.z); if (id === 'pearl' && first(id, p)) return; for (let i = 0; i < n; i++) collect(id, p.clone(), { delay: i * 0.12, model: model(id, 1), size: id === 'pearl' ? 0.3 : 0.34, up: 0.5, hang: 0.22 }) }
/** What the flint held on the day it was opened. */
const held = (f: Find) => inFlint(f.x, f.z, f.back)
let busy = false
/** What each of Elderwood's gives, and how it sounds and flies. */
function gift(k: Elder, f: Find, id: string, n: number, p: THREE.Vector3) {
  if (k === 'truffle') { sound('dig', p, 0.8, 0.8); burst('dust', p, { n: 7, speed: 1, up: 1, size: 0.35, colors: ['#8d6a48'] }); chipBurst(p, '#5b3f2b', { n: 12, speed: 1.7, up: 2.6, size: 0.06 }) }
  else if (k === 'resin') { sound('mine', p, 1.7, 0.6); sound('gem', p, 1.1, 0.6); chipBurst(p, '#ffb431', { n: 10, speed: 1.8, up: 2.6, size: 0.05 }); chipBurst(p, '#8c4a2e', { n: 6, speed: 1.4, up: 2, size: 0.07 }); burst('spark', p, { n: 9, speed: 1.2, up: 1.6, size: 0.12, life: 0.6, colors: ['#ffe39a', '#ffffff'] }) }
  else if (k === 'tile') { sound('mine', p, 1.9, 0.5); sound('ting', p, 1.3, 0.7); burst('dust', p, { n: 6, speed: 0.9, up: 0.8, size: 0.3, colors: ['#cfc4ac'] }) }
  else if (k === 'foxfire') { sound('mine', p, 1.8, 0.35); sound('ting', p, 1.5, 0.5); burst('spark', p, { n: 14, speed: 1.1, up: 1.8, size: 0.12, life: 0.9, colors: ['#8ff2f4', '#ffffff', '#3fb4e6'] }) }
  else if (k === 'cone') { sound('rustle', p, 0.8, 0.8); chipBurst(p, '#a8693a', { n: 8, speed: 1.4, up: 2, size: 0.06 }) }
  else if (k === 'hoard') { sound('rustle', p, 0.7, 0.8); sound('discover', p, 1.1, 0.5); burst('leaf', p, { n: 9, speed: 1.4, up: 2.2, size: 0.09, colors: ['#a8693a', '#7fb548'] }); burst('spark', p, { n: 12, speed: 1.4, up: 2, size: 0.12, life: 0.7, colors: ['#ffe39a', '#ffffff'] })
    // nuts, and under them whatever else somebody could not do without
    const also = ['malachite', 'amber', 'blue-eggshell', 'moonstone', 'city-tile'].filter(q => ctx.items.get(q)), one = also[Math.floor(hash1(f.v * 31 + Math.round(f.x) + ctx.clock.day * 7) * also.length)]; after(0.45, () => { if (DEFS.some(d => d[0] === one)) gain(f, one); else collect(one, p.clone(), { size: 0.38, up: 0.7, hang: 0.4 }); ctx.ui.toast('Somebody hid this and forgot. Somebody always does.') }) }
  else if (k === 'nest') { sound('rustle', p, 1.4, 0.6); sound('ting', p, 1.8, 0.35) }
  else { sound('pluck', p, k === 'crook' ? 1.35 : 1.1, 0.8); burst('leaf', p, { n: 6, speed: 1, up: 1.4, size: 0.08, colors: k === 'crook' ? ['#c8ea6e', '#8fbf3c'] : k === 'shelf' ? ['#f59a34', '#ffe67a'] : ['#7fb548', '#d8843a'] }) }
  if (id === 'amber' && first(id, p)) return; if (DEFS.some(d => d[0] === id)) gain(f, id, n); else for (let i = 0; i < n; i++) collect(id, p.clone(), { delay: i * 0.12, size: 0.36, up: 0.55, hang: 0.2 })
}
function use(f: Find) {
  if (busy || !out(f)) return; busy = true; const p = new THREE.Vector3(f.x, f.y + 0.15, f.z), done = () => { f.back = ctx.clock.day + AGAIN[f.kind]; dirty = true; busy = false }
  const e = elder(f.kind), pay = () => { if (e) { gift(f.kind as Elder, f, e.item, e.n, p); done(); return } if (f.kind === 'oyster') { const has = full(f); sound('mine', p, 1.5, 0.5); chipBurst(p, '#a9a094', { n: 8, speed: 1.8, up: 2.4, size: 0.06 }); burst('dust', p, { n: 4, speed: 0.8, up: 0.8, size: 0.2, colors: ['#e8f4f4'] }); if (has) { sound('gem', p, 1.2, 0.8); burst('spark', p, { n: 16, speed: 1.6, up: 2, size: 0.13, life: 0.7, colors: ['#ffffff', '#f6d9e4', '#cfe6ea'] }); gain(f, 'pearl') } else { gain(f, 'shell'); ctx.ui.toast('Nobody at home. You keep the door.') } }
    else if (f.kind === 'salt') { sound('dig', p, 1.5, 0.6); burst('spark', p, { n: 9, speed: 1.1, up: 1.4, size: 0.08, colors: ['#ffffff'] }); chipBurst(p, '#ffffff', { n: 12, speed: 1.5, up: 2.2, size: 0.05 }); gain(f, 'sea-salt', 2) }
    else if (f.kind === 'samphire') { sound('pluck', p, 1.3, 0.8); chipBurst(p, '#5fae5c', { n: 7, speed: 1.4, up: 2, size: 0.05 }); gain(f, 'samphire', 2) } else if (f.kind === 'ring') { sound('pluck', p, 0.9, 0.9); chipBurst(p, '#6a4a30', { n: 5, speed: 1.1, up: 1.8, size: 0.045 }); gain(f, 'field-mushroom', 2) } else if (f.kind === 'berry') { sound('pluck', p, 1.2, 0.8); burst('leaf', p, { n: 6, speed: 1, up: 1.4, size: 0.08, colors: ['#63a83e', '#ff5a40'] }); for (let i = 0; i < 3; i++) collect('strawberry', p.clone(), { delay: i * 0.1, size: 0.3, up: 0.55 }) } else if (f.kind === 'feather') { sound('rustle', p, 1.8, 0.5); gain(f, 'lark-feather') } else { sound('pick', p, f.kind === 'glass' ? 1.5 : 1.1, 0.8); if (f.kind === 'glass') sound('ting', p, 1.6, 0.4); gain(f, f.kind === 'glass' ? 'seaglass' : 'shell') } done() }
  if (f.kind === 'flint') { // two taps: the first only rings, the second finds the line
    let k = 0; const tap = () => { void ctx.player.act('strike', p); after(0.3, () => { k++; sound('mine', p, 1.5 + k * 0.25, 0.7); chipBurst(p, k > 1 ? '#3a4149' : '#efe7d6', { n: 5 + k * 5, speed: 1.6 + k * 0.7, up: 2.4 + k * 0.6, size: 0.05 }); burst('spark', p, { n: 5 * k, speed: 2, up: 1.6, size: 0.09, life: 0.3, colors: ['#fff2b8', '#ffb45a'] })
      if (k < 2) { tween(0.35, t => { f.pop = 1 + 0.09 * Math.sin(t * 26) * (1 - t); dirty = true }, () => { f.pop = 1; after(0.12, tap) }); return }
      f.back = ctx.clock.day + AGAIN.flint; const h = held(f); f.q.setFromAxisAngle(UP, Math.atan2(ctx.player.position.x - f.x, ctx.player.position.z - f.z)); /* it opens towards you */ dirty = true; busy = false; if (f.it) { ctx.interactables.delete(f.it); f.it = undefined } tween(0.3, t => { f.pop = ease.back(0.6 + 0.4 * t); dirty = true }, () => { f.pop = 1; dirty = true })
      if (h) { sound('gem', p, h === 1 ? 1.2 : 0.8, 0.9); sound('discover', p, 1.2, 0.5); burst('spark', p, { n: 22, speed: 1.9, up: 2.6, size: 0.15, life: 0.8, colors: ['#ffffff', h === 1 ? '#cfe4f6' : '#ffe2a8'] }); const id = h === 1 ? 'quartz' : 'shepherds-crown'; if (!first(id, p)) collect(id, p.clone(), { size: 0.4, up: 0.8, hang: 0.55, model: h === 1 ? undefined : model(id) }) } else gain(f, 'flint') }) }
    tap(); return }
  ctx.player.act(f.kind === 'salt' || f.kind === 'truffle' ? 'dig' : f.kind === 'resin' || f.kind === 'tile' ? 'pull' : f.kind === 'oyster' ? 'pull' : 'pick', p); if (f.kind === 'oyster') tween(0.62, t => { f.pop = 1 + 0.07 * Math.sin(t * 40) * t; dirty = true }, () => { f.pop = 1; pay() }); else after(0.32, pay)
}
const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3()
/** Once everything stands: nothing lies under what others have built. */
let looked = false
function clearOfWalls() {
  looked = true; const W = ctx.spaces.world, near = [...W.colliders].filter(c => Math.max(Math.abs(c.x), Math.abs(c.z)) > 250); for (let i = finds.length; i--;) { const f = finds[i]; const own = f.kind === 'ring' || f.kind === 'flint' || f.kind === 'feather' || f.kind === 'berry' || !!elder(f.kind); if (!own && isClear(f.x, f.z) || Math.abs(W.groundAt(f.x, f.z, f.y + 8) - f.y) > 0.25 || near.some(c => c.kind === 'circle' ? Math.hypot(c.x - f.x, c.z - f.z) < c.r + 0.8 : Math.hypot(c.x - f.x, c.z - f.z) < Math.hypot(c.hx, c.hz) + 0.5)) finds.splice(i, 1) } /* one stands beside an oyster, not in it */ for (const f of finds) if (f.kind === 'oyster') W.colliders.add({ kind: 'circle', x: f.x, z: f.z, r: 0.46 * f.s, y0: f.y - 1, y1: f.y + 0.4, noClimb: true })
  // Only clear the salt crusts that survived the placement checks. Doing it
  // earlier would make each crust look like an obstacle to its own site.
  // The coast's grass mask has metre-wide cells.
  for (const f of finds) if (f.kind === 'salt') clearGround(f.x, f.z, 0.75 * SIZE.salt * f.s + 0.9)
}
/** The wood is sown as you walk, so a trunk may come to stand where something lies: then that rolls out to where it can be seen. */
let looks = 0
function rollOut() {
  const p = ctx.player.position, near = finds.filter(f => elder(f.kind) && Math.hypot(f.x - p.x, f.z - p.z) < 60); if (!near.length) return; const W = ctx.spaces.world, solid = [...W.colliders].filter(c => c.kind === 'circle' && Math.hypot(c.x - p.x, c.z - p.z) < 74) as { x: number; z: number; r: number }[]
  const free = (x: number, z: number) => solid.every(c => Math.hypot(c.x - x, c.z - z) > (c.r > 1 ? c.r * 2.4 + 0.5 /* roots */ : c.r + 0.75)) && Math.abs(W.groundAt(x, z, heightAt(x, z) + 6) - heightAt(x, z)) < 0.2
  for (const f of near) { if (free(f.x, f.z)) continue; for (let k = 1; k < 420; k++) { const a = k * 2.39996, R = 0.55 * Math.sqrt(k), x = f.x + Math.sin(a) * R, z = f.z + Math.cos(a) * R; const far = roadDist(x, z); if (far < 2.8 || !f.deep && far > 9 /* what lies by the road stays by the road */ || waterAt(x, z) > heightAt(x, z) - 0.2 || !free(x, z) || finds.some(o => o !== f && Math.hypot(o.x - x, o.z - z) < 4)) continue
    f.x = x; f.z = z; f.y = heightAt(x, z); lie(f); clearGround(x, z, elder(f.kind)!.clear); if (f.it) { ctx.interactables.delete(f.it); f.it = undefined } dirty = true; break } }
}
function refresh() {
  const p = ctx.player.position, q = ctx.quality === 'low' ? 0.5 : ctx.quality === 'medium' ? 0.75 : 1, R = REACH * q; batch.begin()
  for (const f of finds) {
    const d = Math.hypot(f.x - p.x, f.z - p.z), up = out(f), here = up || f.kind === 'flint' /* its halves stay lying */ || STAYS.has(f.kind as Elder), on = up && dry(f) && d < 12 && Math.abs(f.y - p.y) < 4
    if (on && !f.it) ctx.interactables.add(f.it = { space: 'world', position: new THREE.Vector3(f.x, f.y + 0.2, f.z), radius: elder(f.kind)?.reach ?? (f.kind === 'ring' || f.kind === 'feather' ? 2.3 : 1.8), priority: 0.02, prompt: () => busy ? null : SAY[f.kind], interact: () => use(f) }); else if (!on && f.it) { ctx.interactables.delete(f.it); f.it = undefined }
    if (!here || d > R) continue; const k = SIZE[f.kind] * f.s * f.pop * ease.out(Math.min(1, (R - d) / 8)); M.compose(P.set(f.x, f.y - 0.02, f.z), f.q, S.setScalar(k)); const l = look(f, d < 4.5 * q ? 0 : d < 11 * q ? 1 : d < 26 * q ? 2 : 3); batch.add(l, M); if (d < 16 * q) batch.shade(look(f, 3)[0].geo, M)
  }
  const lit = p.x > -180 ? [] : finds.filter(f => elder(f.kind) && out(f) && (f.deep || f.kind !== 'resin')).map(f => ({ x: f.x, y: f.y, z: f.z, high: !!f.deep, far: f.deep ? 80 : 50, d: Math.hypot(f.x - p.x, f.z - p.z) })).filter(f => f.d < f.far).sort((a, b) => a.d - b.d); setFlies(lit, settings.reducedMotion)
  batch.end(); last.copy(p); dirty = false; wet = tide.level
}
extraParts.push((id, lod) => WIDE && DEFS.some(d => d[0] === id) ? shoreParts(id, lod) : null)
export const shoreList = finds
export const shoreSystem: System = {
  name: 'gather-shore',
  setup(c) {
    ctx = c; if (!WIDE) return; c.items.register(DEFS.filter(d => !c.items.has(d[0])).map(([id, category, name, value, rarity, color, desc]) => ({ id, category, name, value, rarity, color, desc, build: () => model(id), tags: category === 'gem' ? ['gem', 'shore'] : ['shore'] }) as ItemDef)); if (!wideReady()) return
    place(); const rngD = rng(733); for (const q of sowDowns()) { const k = finds.filter(f => f.kind === q.kind).length + 1; add(q.kind, `${q.kind}${k}`, q.x, heightAt(q.x, q.z), q.z, rngD) } const rngE = rng(377); sowElder().forEach((q, i) => { add(q.kind, `elder${i}`, q.x, heightAt(q.x, q.z), q.z, rngE, q.yaw); finds[finds.length - 1].deep = q.deep }); batch = new Batch('gather:shore', true); c.spaces.world.scene.add(batch.group); c.events.on('day', () => { dirty = true })
    // a pearl gleams between the lips of its oyster, for those who look before they open
    extraGlints.add(() => { const p = c.player.position; for (const f of finds) if (f.kind === 'oyster' && Math.hypot(f.x - p.x, f.z - p.z) < 30 && out(f) && dry(f) && full(f)) haloAdd(f.x, f.y + 0.24, f.z, 0.5, '#ffeef4', 0.55); else if (f.kind === 'resin' && Math.hypot(f.x - p.x, f.z - p.z) < 60 && out(f)) haloAdd(f.x, f.y + 0.38, f.z, 0.6, '#ffc14d', 0.28) })
    // it is dark in the wood: a few fireflies keep company with whatever lies there
    c.spaces.world.scene.add(flies); extraGlints.add(() => { const p = c.player.position; if (p.x > -180) return; for (const f of finds) if (elder(f.kind) && f.kind !== 'resin' && out(f) && Math.hypot(f.x - p.x, f.z - p.z) < 45) f.kind === 'foxfire' ? haloAdd(f.x, f.y + 0.35, f.z, 1.7, '#3fc4e6', 0.3) : haloAdd(f.x, f.y + 0.4, f.z, 0.7, '#e6d58a', 0.16) })
    c.save.slice<[string, number][]>('shore', { save: () => finds.filter(f => f.back > c.clock.day).map(f => [f.key, f.back]), load: l => { for (const f of finds) f.back = 0; for (const [k, b] of l) { const f = finds.find(q => q.key === k); if (f) f.back = b } dirty = true } })
  },
  update(c) { if (!finds.length || c.space.id !== 'world') return; if (!looked) clearOfWalls(); if (c.time > looks) { looks = c.time + 1; rollOut() } const p = c.player.position; if (p.z < 180 && p.x > -180) { flies.visible = false; return } if (dirty || Math.abs(wet - tide.level) > 0.06 || Math.hypot(p.x - last.x, p.z - last.z) > 1.5) refresh() },
}
