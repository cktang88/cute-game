import * as THREE from 'three'
import { rng } from '../../world/layout.ts'
import { Build, CLOTHS, S, WOODS, glow, flame, tint, type Surf, type V3 } from '../geo.ts'
export { Build, CLOTHS, S, WOODS, glow, flame, tint, rng, THREE }
export type { Surf, V3 }
export interface Opts { cloth: Surf; cloth2: Surf; wood: Surf; lit: boolean; /** ceiling height above it, for things that go all the way up */ top?: number; /** the next length of wall stands against its left, its right end */ next?: [boolean, boolean] }
export type Kind = 'floor' | 'wall' | 'small' | 'rug' | 'ceiling' | 'window'
export type Group = 'Seating' | 'Beds' | 'Tables' | 'Storage' | 'Lighting' | 'Rugs' | 'Textiles' | 'Plants' | 'Kitchen' | 'Bath' | 'Curios' | 'Paintings' | 'Fireside'
export type Collection = 'Hedgerow' | 'Harbour' | 'Midnight' | 'Orchard' | 'Atelier' | 'Wildwood' | 'Saltings' | 'Tearoom' | ''
/** Flat surface other things can stand on, in local space. */
export interface Top { y: number; x?: number; z?: number; hx: number; hz: number; /** clear height above */ h?: number }
export interface Hold { accept: string[]; spots: V3[]; scale: number; verb: string; lean?: number; what: string; /** finds that are the wrong size for it stay in the bag */ fits?(id: string): boolean; /** a slim thing may be this tall */ tall?: number }
export interface Furn {
  id: string; name: string; group: Group; col: Collection; kind: Kind; size: V3; price: number; desc: string
  /** what it needs on the floor, when the rest is leaves */ foot?: [number, number]; /** a way through its middle, this wide */ gap?: number; /** a length of wall: where two stand end to end, the ridge runs on */ run?: boolean; /** sold by one neighbour only, never out of the catalogue (wares.ts) */ from?: 'sable' | 'weaver'; /** grows to meet the ceiling */ tall?: boolean
  /** defaults; presence means it can be recoloured */ cloth?: string; cloth2?: string; wood?: string
  tops?: Top[]; seats?: { x: number; y: number; z: number; yaw?: number }[]; bed?: boolean; lamp?: { p: V3; c: string; e: number; r?: number }; fire?: V3; use?: 'gramophone' | 'piano' | 'mirror' | 'clock' | 'kettle' | 'globe' | 'telescope' | 'bath' | 'bench' | 'trays'
  /** water with live fish in it, made by src/fish */ tank?: 'tank' | 'bowl'; hold?: Hold; ghost?: boolean; /** drawn at this scale; sizes here already include it */ k?: number; /** flat front that pictures can hang on */ face?: { y0: number; y1: number; hx: number; z: number }; build(b: Build, o: Opts): void
}
export const FURN = new Map<string, Furn>()
export const def = (f: Furn) => { FURN.set(f.id, f) }
const WARM = '#ffc98a'; export const lampAt = (y: number, e = 1, x = 0, z = 0, c = WARM) => ({ p: [x, y, z] as V3, c, e })
// ---------------------------------------------------------------- shared parts
/** Turned leg: foot, ring, vase, ring, square block. Origin at the floor. */
export const turned = (b: Build, h: number, r = 0.035) => { const k = (a: number, y: number): [number, number] => [a * r, y * h]; b.lathe([[0, 0], k(0.55, 0), k(0.75, 0.04), k(0.5, 0.08), k(0.5, 0.1), k(0.85, 0.12), k(0.6, 0.16), k(0.7, 0.3), k(1.05, 0.55), k(0.95, 0.66), k(0.6, 0.72), k(1.05, 0.745), k(0.62, 0.77), k(0.8, 0.8)].map(q => q as [number, number]), 0, 0, 0, { seg: 14 }); b.box(r * 1.9, h * 0.2, r * 1.9, 0, h * 0.8, 0, { b: 0.004 }) }
/** Leg that tapers and splays outward by s. */
export const splay = (b: Build, h: number, s = 0.05, r = 0.022) => b.tube([[0, h, 0], [s * 0.5, h * 0.5, s * 0.5], [s, 0, s]], t => r * (1.05 - t * 0.5), { seg: 4, rad: 10 })
export const square = (b: Build, h: number, t = 0.05) => b.box(t, h, t, 0, 0, 0, { b: 0.005 })
export const knob = (b: Build, x: number, y: number, z: number, s: Surf = S.brass, r = 0.014) => { const o = b.s; b.mat(s).lathe([[0, 0], [r * 0.5, 0], [r * 0.45, r * 0.8], [r, r * 1.3], [r * 0.85, r * 2], [0, r * 2.2]], x, y, z, { rx: Math.PI / 2, seg: 10 }); b.mat(o) }
export const pull = (b: Build, x: number, y: number, z: number, w = 0.09, s: Surf = S.brass) => { const o = b.s; b.mat(s).tube([[x - w / 2, y, z], [x - w / 2, y - 0.004, z + 0.022], [x, y - 0.012, z + 0.028], [x + w / 2, y - 0.004, z + 0.022], [x + w / 2, y, z]], 0.005, { seg: 12, rad: 6 }); b.mat(o) }
/** Framed panel facing +z, centred on x, sitting on y. */
export const panel = (b: Build, w: number, h: number, x: number, y: number, z: number, f = 0.05, t = 0.022) => { b.box(w, f, t, x, y, z, { b: 0.009 }).box(w, f, t, x, y + h - f, z, { b: 0.009 }).box(f, h - f * 2, t, x - w / 2 + f / 2, y + f, z, { b: 0.009 }).box(f, h - f * 2, t, x + w / 2 - f / 2, y + f, z, { b: 0.009 }).box(w - f * 1.7, h - f * 1.7, t * 0.5, x, y + f * 0.85, z - t * 0.2, { b: 0.004 }) }
export const drawer = (b: Build, w: number, h: number, x: number, y: number, z: number, s: Surf = S.brass, two = w > 0.55) => { b.box(w, h, 0.022, x, y, z, { b: 0.007 }); if (two) { knob(b, x - w * 0.28, y + h / 2, z + 0.01, s); knob(b, x + w * 0.28, y + h / 2, z + 0.01, s) } else knob(b, x, y + h / 2, z + 0.01, s) }
const BOOK = ['#7a2f2a', '#2f4a46', '#c2a15c', '#3a4766', '#8a6a48', '#5d6a3f', '#d8cbb0', '#4a2f3f', '#a65d3a', '#26323a', '#93a08c', '#b98d86']
/** A row of real books along x, spines facing +z. */
export const books = (b: Build, w: number, x: number, y: number, z: number, h = 0.26, seed = 1, d = 0.16) => {
  const o = b.s, r = rng(seed * 131 + 7); let c = x - w / 2; const end = x + w / 2
  while (c < end - 0.02) {
    const t = 0.016 + r() * 0.028, bh = h * (0.68 + r() * 0.3), bd = d * (0.8 + r() * 0.2); if (c + t > end) break
    if (r() < 0.05) { c += 0.05; continue }
    if (r() < 0.06 && c + 0.2 < end) { let yy = y; for (let i = 0; i < 3 + r() * 2; i++) { const th = 0.018 + r() * 0.02; b.mat({ c: BOOK[Math.floor(r() * 12)], r: 0.7, l: 'leather' }).box(0.19 - r() * 0.03, th, bd, c + 0.1, yy, z, { b: 0.003 }); yy += th } c += 0.21; continue }
    const cl = BOOK[Math.floor(r() * 12)], lean = r() < 0.08 ? 0.12 : 0
    b.mat({ c: cl, r: 0.72, l: 'leather' }).box(t, bh, bd, c + t / 2 + lean * bh * 0.5, y, z, { b: 0.003, rz: -lean })
    if (r() < 0.6) { b.mat(tint(S.brass, r() < 0.7 ? '#d9b566' : '#ece0c2')); const q = c + t / 2 + lean * bh * 0.5; if (!lean) { b.box(t * 0.86, 0.006, 0.003, q, y + bh * 0.78, z + bd / 2, { b: 0.0005 }); b.box(t * 0.86, 0.006, 0.003, q, y + bh * 0.2, z + bd / 2, { b: 0.0005 }); if (r() < 0.5) b.box(t * 0.6, bh * 0.16, 0.003, q, y + bh * 0.52, z + bd / 2, { b: 0.0005 }) } }
    c += t + 0.001 + lean * bh
  }
  b.mat(o)
}
/** Pleated lampshade: cone with a lining, trims and a visible bulb glow. */
export const shade = (b: Build, y: number, r0: number, r1: number, h: number, c: string, lit: boolean, x = 0, z = 0, l: 'linen' | 'pages' | 'plain' = 'linen') => { const e = lit ? 1.15 : 0.04; b.mat2(glow(c, e, l)).lathe([[r0, y], [(r0 + r1) / 2 + 0.006, y + h / 2], [r1, y + h]], x, 0, z, { seg: 28 }); b.mat(tint(S.brass, '#b89058')).tube(ring(r0, y, x, z), 0.005, { closed: true, seg: 28, rad: 6 }).tube(ring(r1, y + h, x, z), 0.005, { closed: true, seg: 28, rad: 6 }); b.mat(glow('#ffe9c4', lit ? 3 : 0.1, 'plain')).ball(0.03, x, y + h * 0.4, z) }
export const ring = (r: number, y: number, x = 0, z = 0, n = 10): V3[] => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, y, z + Math.sin(i / n * 6.2832) * r])
/** Curved, creased leaf that starts at the origin and grows along +x. */
export const leafGeo = (len: number, w: number, droop = 0.3, fold = 0.14, sg = 4) => {
  const p: number[] = [], u: number[] = [], id: number[] = []
  for (let i = 0; i <= sg; i++) { const t = i / sg, W = w * Math.sin(Math.pow(t, 0.75) * 3.14159) * 0.5 + (i === 0 ? 0.002 : 0), y = -droop * len * t * t; for (const s of [-1, 0, 1]) { p.push(t * len * (1 - droop * 0.25 * t), y + Math.abs(s) * W * fold, s * W); u.push(t, 0.5 + s * 0.5) } }
  for (let i = 0; i < sg; i++) for (let s = 0; s < 2; s++) { const a = i * 3 + s; id.push(a, a + 1, a + 4, a, a + 4, a + 3) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); return g
}
export const leaf = (b: Build, len: number, w: number, x: number, y: number, z: number, yaw: number, pitch: number, droop = 0.3) => b.push(x, y, z, { ry: yaw }).geo(leafGeo(len, w, droop), 0, 0, 0, { rz: pitch }).pop()
export const pot = (b: Build, r: number, h: number, s: Surf = S.terracotta) => { b.mat(s).lathe([[0, 0], [r * 0.68, 0], [r * 0.72, h * 0.03], [r * 0.95, h * 0.78], [r * 1.05, h * 0.79], [r * 1.07, h * 0.98], [r * 1.02, h], [r * 0.9, h * 0.99], [r * 0.88, h * 0.88]], 0, 0, 0, { seg: 24 }); b.mat(S.soil).lathe([[r * 0.89, h * 0.88], [r * 0.5, h * 0.91], [0, h * 0.92]], 0, 0, 0, { seg: 16 }) }
/** Fabric panel hanging in folds, facing +z. */
export const drape = (b: Build, w: number, h: number, x: number, y: number, z: number, folds = 6, depth = 0.035, flare = 0, gather = 0) => {
  const N = folds * 6, K = gather ? 14 : 6, p: number[] = [], u: number[] = [], id: number[] = []
  for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) { const t = j / K, s = i / N, g = gather ? 1 - 0.42 * Math.exp(-Math.pow((t - 0.42) * 5, 2)) : 1, side = gather < 0 ? -1 : 1, X = gather ? (side > 0 ? -w / 2 + s * w * g : w / 2 - (1 - s) * w * g) : (s - 0.5) * w * (1 + flare * (1 - t)); p.push(x + X, y + t * h, z + Math.sin(s * folds * 6.2832 + Math.sin(t * 2) * 0.3) * depth * (0.75 + 0.25 * (1 - t))); u.push(s * w * 1.5, t * h) }
  for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; id.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); b.geo(g)
}
/** Draped blanket: a cloth strip following a polyline profile in (z, y), width along x. */
export const throwCloth = (b: Build, w: number, prof: [number, number][], x = 0, fringe = true) => {
  const c = new THREE.CatmullRomCurve3(prof.map(q => new THREE.Vector3(0, q[1], q[0])), false, 'catmullrom', 0.3), K = prof.length * 4, N = 10, L = c.getLength(), p: number[] = [], u: number[] = [], id: number[] = []
  for (let j = 0; j <= K; j++) { const q = c.getPoint(j / K); for (let i = 0; i <= N; i++) { const s = i / N - 0.5; p.push(x + s * w, q.y + Math.sin(i * 1.9 + j * 0.4) * 0.005, q.z + Math.sin(i * 2.3) * 0.006); u.push(s * w, j / K * L) } }
  for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; id.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); b.geo(g)
  if (fringe) for (const e of [prof[0], prof[prof.length - 1]]) for (let i = 0; i < 16; i++) { const X = x + (i / 15 - 0.5) * w * 0.98; b.tube([[X, e[1], e[0]], [X + (i % 3 - 1) * 0.004, e[1] - 0.045, e[0]]], 0.003, { rad: 4 }) }
}
export const steam = (_: Build) => {}
