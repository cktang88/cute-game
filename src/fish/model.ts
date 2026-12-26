/** Builds a fish from a few numbers: outline, cross-section, painted skin with real scale relief, folded fins, wet eyes. Length 1, nose towards +z. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rng } from '../world/layout.ts'

type RGB = [number, number, number]
export interface Fin { /** along the body, 0 nose .. 1 tail root */ a: number; b: number; /** height at the front, the middle and the back */ h: [number, number, number]; /** how far the edge leans back */ rake: number; /** spines stand out of the edge, 0..1 */ spiny?: number; /** only for paired fins: degrees down from the side, and out */ down?: number; out?: number; dots?: string }
export interface Shape {
  /** depth of the body at its deepest, as a share of its length, and where that is */ deep: number; at: number
  /** share of the depth above the middle line */ up: number; /** width as a share of depth */ wide: number; /** tail root depth */ root: number
  /** outline of the head: how blunt, 0.6 pointed .. 1.4 round */ blunt: number; /** duck bill: length of the flat snout */ bill?: number
  /** mouth: height on the snout -1 below .. 1 above, and size */ mouth: [number, number]; barbels?: [number, number][]
  eye: { t: number; v: number; r: number; iris: string }; gill: number
  tail: { len: number; high: number; fork: number; round?: number }
  dorsal: Fin[]; anal: Fin; pelvic: Fin; pectoral: Fin; adipose?: number
  /** scales along the body; 0 = bare skin */ scales: number; /** depth of their relief */ relief: number
}
export interface Skin {
  back: string; side: string; belly: string; head?: string; fin: string; finTip?: string; lowFin?: string; lip?: string
  /** dark edge of each scale 0..1, bright middle 0..1, colour play 0..1 */ edge: number; shine: number; pearl?: number; rough?: number
  /** rows of bony plates, at these heights */ plates?: number[]
  /** adds the pattern: u along, v 0 back .. 1 belly, n = noise(x, y, scale); returns a colour and its strength */
  mark?(u: number, v: number, n: (x: number, y: number) => number): [string, number] | null
}
const C = new Map<string, RGB>(), col = (h: string): RGB => { let c = C.get(h); if (!c) { const n = parseInt(h.slice(1), 16); C.set(h, c = [n >> 16 & 255, n >> 8 & 255, n & 255]) } return c }
const cl = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a: number, b: number, v: number) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t) }, mix = (a: number, b: number, t: number) => a + (b - a) * t
const lerp3 = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const h2 = (x: number, y: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v) }
/** A smooth curve through (t, value) pairs. */
function curve(p: [number, number][]) {
  return (t: number) => { let i = 0; while (i < p.length - 2 && t > p[i + 1][0]) i++; const a = p[i], b = p[i + 1], w = b[0] - a[0], m = (k: number) => k <= 0 || k >= p.length - 1 ? (p[Math.min(p.length - 1, Math.max(1, k))][1] - p[Math.max(0, Math.min(p.length - 2, k - 1))][1]) / (p[Math.min(p.length - 1, Math.max(1, k))][0] - p[Math.max(0, Math.min(p.length - 2, k - 1))][0]) * (k <= 0 ? 1 : 1) : (p[k + 1][1] - p[k - 1][1]) / (p[k + 1][0] - p[k - 1][0])
    const u = cl((t - a[0]) / w), u2 = u * u, u3 = u2 * u; return a[1] * (2 * u3 - 3 * u2 + 1) + m(i) * w * (u3 - 2 * u2 + u) + b[1] * (3 * u2 - 2 * u3) + m(i + 1) * w * (u3 - u2) }
}
const NOSE = 0.44
/** Body outline: top and bottom height and half width at t, in lengths. */
export function outline(s: Shape) {
  const L = NOSE + 0.38, B = s.blunt, bill = s.bill ?? 0, D = s.deep
  const H = curve([[0, 0.2 * B - bill * 0.1], [0.012, 0.29 * B - bill * 0.1], [0.045 + bill * 0.2, 0.45 * B - bill * 0.12], [0.11 + bill * 0.5, 0.68 * mix(1, B, 0.6)], [0.2 + bill * 0.4, 0.87 * mix(1, B, 0.25)], [Math.max(s.at, 0.3 + bill * 0.4), 1], [0.68, mix(0.72, 0.62, s.root)], [0.87, s.root * 1.12], [1, s.root * 1.02]])
  const W = curve([[0, 0.26 * B + bill * 0.4], [0.012, 0.36 * B + bill * 0.36], [0.045, 0.53 * B + bill * 0.2], [0.13, 0.82], [0.24, 0.98], [0.36, 1], [0.66, 0.6], [0.88, 0.22], [1, 0.09]])
  return { z: (t: number) => NOSE - t * L, L, top: (t: number) => H(t) * D * s.up, bot: (t: number) => H(t) * D * (1 - s.up), wid: (t: number) => W(t) * D * s.wide * 0.5 }
}
type Out = ReturnType<typeof outline>
/** Point on the skin: v 0 back .. 1 belly, side +1 / -1. */
function skinAt(o: Out, s: Shape, t: number, v: number, side: number, out = 0): THREE.Vector3 {
  const a = v * Math.PI, sn = Math.sin(a), cs = Math.cos(a), p = 0.88, w = o.wid(t) + out, y = (cs > 0 ? o.top(t) : o.bot(t)) + out, wedge = cs < 0 ? 1 - 0.16 * cs * cs * ss(0.25, 0.6, t) : 1 - 0.12 * cs * cs
  const mouth = s.mouth[0] * 0.028 * (1 - ss(0, 0.12, t)) * s.deep / 0.28
  return new THREE.Vector3(side * w * Math.sign(sn) * Math.abs(sn) ** p * wedge, Math.sign(cs) * y * Math.abs(cs) ** p + mouth, o.z(t))
}
const TW = 640, TH = 256
/** Paints one side: colour, relief and wetness. Both sides share it. */
function paint(s: Shape, k: Skin, seed: number) {
  const px = new Uint8ClampedArray(TW * TH * 4), hi = new Float32Array(TW * TH), rf = new Uint8ClampedArray(TW * TH * 4), nm = new Uint8Array(TW * TH * 4), wt = new Uint8Array(TW * TH * 4), o = outline(s)
  const back = col(k.back), side = col(k.side), belly = col(k.belly), head = col(k.head ?? k.side), N = s.scales, G = s.gill, n0 = (x: number, y: number) => noise(x + seed * 7.3, y + seed * 3.1), mrow = 0.52 + s.mouth[0] * -0.09
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const u = (i + 0.5) / TW, v = (j + 0.5) / TH, q = j * TW + i, f = n0(u * 14, v * 7), f2 = n0(u * 60, v * 34)
    // from the back to the belly, and never a line between
    const w = v + (f - 0.5) * 0.10, c1 = ss(0.14, 0.44, w), c2 = ss(0.52, 0.76, w); let c = lerp3(lerp3([back[0] * 0.78, back[1] * 0.78, back[2] * 0.8], side, c1), lerp3(belly, [250, 244, 226], 0.3 * ss(0.6, 0.85, w)), c2)
    const gv = Math.sin(cl((v - 0.12) / 0.86) * Math.PI), edge = G - 0.045 + 0.055 * gv, inHead = 1 - ss(-0.004, 0.006, u - edge); let h = 0, dark = 0, bright = 0, wet = 0
    if (N) { // rows of plates, each over the next, smaller towards the tail
      const g = u * N * (1 + 0.35 * u), girth = (o.top(u) + o.bot(u) + o.wid(u) * 2) * 0.8, rows = Math.max(5, N * 0.36 * mix(1, s.deep / 0.28, 0.75)), r = v * rows, gr = Math.floor(g), odd = gr & 1; void girth
      let best = 9, by = 0, bx = 0; for (let e = 0; e < 2; e++) { const gx = g - gr + e, ry = r + ((odd + e) & 1) * 0.5, dy = ry - Math.floor(ry) - 0.5, d = Math.hypot((gx - 0.36) * 0.92, dy * 1.22); if (d < 0.66 && (e === 1 || best === 9)) { best = d; bx = gx; by = dy } }
      const d = Math.min(best, 0.7), on = 1 - inHead, id = h2(gr * 3 + 1, Math.floor(r + odd * 0.5) + seed); dark = ss(0.47, 0.65, d) * on * (0.45 + 0.55 * ss(0.35, 0.8, bx)); bright = ss(0.62, 0.2, d) * (0.35 + 0.65 * ss(0.2, 0.7, bx)) * on * (0.12 + id * 0.55) * ss(0.2, 0.7, n0(u * 5 + v * 3, v * 4 - u * 2) + 0.12); h = ((Math.sqrt(Math.max(0, 0.5 - d * d)) - 0.35) * 0.35 + (bx - 0.4) * 0.55) * on * s.relief; wet = (id - 0.5) * on
    } else { h = (f2 - 0.5) * 0.12 * (1 - inHead); dark = ss(0.72, 0.9, f2) * 0.25 }
    for (const pv of k.plates ?? []) if (u > G + 0.01 && u < 0.95) { const x = u * (pv < 0.1 ? 15 : 34), e = Math.hypot((x - Math.floor(x) - 0.5) * 1.05, (v - pv) * (pv < 0.1 ? 11 : 17)); const on = ss(0.56, 0.4, e); h += on * (0.9 - e) * 1.6; bright = Math.max(bright, on * 0.9); dark = Math.max(dark, ss(0.4, 0.52, e) * ss(0.7, 0.56, e)) }
    // the line that feels the water
    const lat = 0.44 + 0.06 * Math.sin(u * 3), ll = u > G + 0.02 && u < 0.97 ? ss(0.013, 0.002, Math.abs(v - lat)) * (N ? 0.3 + 0.35 * ss(0.15, 0.5, Math.abs((u * N % 1) - 0.5)) : 0.45) : 0
    if (inHead > 0) { const hc = lerp3(lerp3(back, head, ss(0.1, 0.36, w)), belly, ss(0.62, 0.9, w)); c = lerp3(c, lerp3(c, hc, 0.6), inHead); const m = n0(u * 90, v * 40); c = lerp3(c, [c[0] * 0.78, c[1] * 0.8, c[2] * 0.8], inHead * ss(0.5, 0.85, m) * 0.5) }
    const mk = k.mark?.(u, v, n0); if (mk) c = lerp3(c, col(mk[0]), cl(mk[1]))
    c = lerp3(c, [c[0] * 0.36, c[1] * 0.38, c[2] * 0.42], dark * k.edge); c = lerp3(c, [255, 252, 240], bright * k.shine * mix(0.35, 1, c1)); c = lerp3(c, [c[0] * 0.5, c[1] * 0.5, c[2] * 0.52], ll * 0.8)
    // the gill cover: a plate of its own, with a second one in front of it
    const ge = u - edge; h += ss(0.045, 0.002, Math.abs(ge + 0.016)) * 0.55 * ss(0.03, 0.2, gv) - ss(0.012, 0.001, Math.abs(ge - 0.004)) * 0.6 * ss(0.05, 0.3, gv); c = lerp3(c, [c[0] * 0.25, c[1] * 0.22, c[2] * 0.24], (ss(0.009, 0.001, Math.abs(ge - 0.003)) * 0.3 + (ge > 0 ? ss(0.06, 0, ge) * 0.38 : 0)) * ss(0.15, 0.8, gv) * ss(-0.15, 0.35, v) * (0.7 + 0.5 * f))
    const pe = u - (G * 0.72 - 0.03 + 0.05 * gv); if (u > 0.05) { h += ss(0.018, 0.002, Math.abs(pe)) * 0.35 * ss(0.3, 0.7, gv); c = lerp3(c, [c[0] * 0.6, c[1] * 0.6, c[2] * 0.62], ss(0.009, 0.001, Math.abs(pe - 0.006)) * 0.5 * ss(0.3, 0.7, gv)) }
    // plates of the cheek: ridges that fan out over the gill cover, a jaw bone behind the mouth, pores under the eye
    if (inHead > 0.02) { const a = Math.atan2(v - 0.38, u - s.eye.t - 0.01), r1 = Math.hypot((u - s.eye.t - 0.01) * 1.3, (v - 0.38) * 0.42), fan = ss(s.eye.r * 2.2, G * 0.6, r1) * (u > s.eye.t ? 1 : 0) * inHead, rg = Math.sin(a * 15 + n0(u * 20, v * 9) * 1.6); h += rg * 0.16 * fan; c = lerp3(c, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.82], ss(0.1, 0.9, -rg) * 0.3 * fan); c = lerp3(c, [Math.min(255, c[0] * 1.28 + 8), Math.min(255, c[1] * 1.24 + 8), Math.min(255, c[2] * 1.15 + 5)], ss(0.55, 0.9, n0(u * 26 + 4, v * 9)) * fan * 0.6)
      const jx = s.mouth[1] * 1.15 + 0.012 + 0.03 * (v - 0.5), jd = Math.abs(u - jx - 0.02 * Math.sin(v * 9)); const jaw = ss(0.42, 0.52, v) * ss(0.86, 0.7, v); h -= ss(0.007, 0.001, jd) * 0.7 * jaw; c = lerp3(c, [c[0] * 0.5, c[1] * 0.5, c[2] * 0.52], ss(0.009, 0.001, jd) * 0.45 * jaw)
      const sub = Math.hypot(u - s.eye.t, (v - s.eye.v) * 0.42) / s.eye.r; c = lerp3(c, [c[0] * 0.55, c[1] * 0.56, c[2] * 0.6], ss(0.35, 0, Math.abs(sub - 2.1)) * ss(0, 0.05, v - s.eye.v) * 0.35) }
    // the corner of the mouth, and a nostril
    const ml = s.mouth[1] * (0.9 + (s.bill ?? 0)), my = mrow + 0.05 * ss(0, ml, u); if (u < ml) { const e = ss(0.02, 0.004, Math.abs(v - my)) * ss(ml, ml * 0.75, u); c = lerp3(c, [44, 26, 24], e * 0.9); h -= e * 1.4; h += ss(0.05, 0.02, Math.abs(v - my - 0.045)) * 0.35 * ss(ml, ml * 0.6, u) }
    const nd = Math.hypot((u - s.eye.t * 0.5) * 1.6, (v - s.eye.v + 0.07) * 0.6); c = lerp3(c, [26, 22, 24], ss(0.013, 0.006, nd)); h -= ss(0.016, 0.006, nd)
    const ed = Math.hypot(u - s.eye.t, (v - s.eye.v) * (o.top(s.eye.t) + o.bot(s.eye.t)) * 1.35) / (s.eye.r * EYE(s)); c = lerp3(c, [c[0] * 0.45, c[1] * 0.45, c[2] * 0.48], ss(1.5, 1.02, ed) * 0.7)
    c = lerp3(c, lerp3(c, col(k.fin), 0.6), ss(0.9 - 0.05 * Math.abs(v - 0.5) * 2 + 0.05 * f, 0.99, u)); const g1 = 0.95 + 0.1 * f2; px[q * 4] = c[0] * g1; px[q * 4 + 1] = c[1] * g1; px[q * 4 + 2] = c[2] * g1; px[q * 4 + 3] = 255; hi[q] = h
    const r0 = (k.rough ?? 0.34) + dark * 0.14 + wet * 0.1 + (f - 0.5) * 0.12 - inHead * 0.06 + (n0(u * 22 + 9, v * 12) - 0.5) * 0.42; rf[q * 4] = 255; rf[q * 4 + 1] = 255 * cl(r0, 0.1, 0.9); rf[q * 4 + 2] = 255 * cl(bright * 0.55 + ss(0.2, 0.5, v) * ss(0.95, 0.6, v) * k.shine * 0.35); rf[q * 4 + 3] = 255; wt[q * 4] = 255 * ss(0.4, 0.62, n0(u * 30 + 3, v * 9) * 0.6 + n0(u * 80, v * 26 + 5) * 0.4); wt[q * 4 + 3] = 255
  }
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const at = (x: number, y: number) => hi[cl(y, 0, TH - 1) * TW + cl(x, 0, TW - 1)], dx = (at(i + 1, j) - at(i - 1, j)) * 1.5, dy = (at(i, j + 1) - at(i, j - 1)) * 1.5, l = Math.hypot(dx, dy, 1), q = (j * TW + i) * 4; nm[q] = 127.5 - dx / l * 127; nm[q + 1] = 127.5 - dy / l * 127; nm[q + 2] = 127.5 + 127 / l; nm[q + 3] = 255 }
  const T = (d: Uint8Array | Uint8ClampedArray, srgb = false) => { const t = new THREE.DataTexture(new Uint8Array(d.buffer as ArrayBuffer), TW, TH); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t }
  return { map: T(px, true), normalMap: T(nm), rough: T(rf), wet: T(wt) }
}
/** Rays that fork towards the edge, with thin skin between them. */
let finTex: THREE.DataTexture | null = null
function rays() {
  if (finTex) return finTex; const w = 256, h = 128, d = new Uint8Array(w * h * 4)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, v = j / h, n = 13, a = Math.abs((u * n % 1) - 0.5) * 2, split = ss(0.35, 0.9, v), b = Math.abs(a - 0.34 * split), ray = ss(0.32, 0.06, b) , joint = 0.86 + 0.14 * Math.sin(v * 60 + Math.floor(u * n) * 2), g = 150 + 105 * ray * joint + (noise(u * 40, v * 16) - 0.5) * 30, q = (j * w + i) * 4; d[q] = d[q + 1] = d[q + 2] = cl(g, 0, 255); d[q + 3] = 255 * mix(0.74 - 0.22 * v, 1, ray) }
  finTex = new THREE.DataTexture(d, w, h); finTex.colorSpace = THREE.SRGBColorSpace; finTex.magFilter = THREE.LinearFilter; finTex.minFilter = THREE.LinearMipmapLinearFilter; finTex.generateMipmaps = true; finTex.wrapS = THREE.RepeatWrapping; finTex.needsUpdate = true; return finTex
}
/** small eyes get a little more than nature gave them */ const EYE = (s: Shape) => s.eye.r < 0.018 && s.deep > 0.15 ? 1.32 : 1.06
class Geo { p: number[] = []; u: number[] = []; c: number[] = []; i: number[] = []
  grid(nu: number, nv: number, f: (a: number, b: number) => [THREE.Vector3, number, number, RGB?], flip = false, wrap = false) {
    const o = this.p.length / 3; for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) { const [q, x, y, c] = f(a / nu, b / nv); this.p.push(q.x, q.y, q.z); this.u.push(x, y); const k = c ?? [255, 255, 255]; this.c.push(...k.map(e => ((e / 255) ** 2.2))) }
    for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const A = o + b * (nu + 1) + a, B = A + 1, D = A + nu + 1, E = D + 1; flip ? this.i.push(A, D, B, B, D, E) : this.i.push(A, B, D, B, E, D) } void wrap }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g } }

/** One of these per fish on screen; swim() moves it. x: sway, y: phase, z: how curled, w: fins */
export interface FishModel extends THREE.Group { userData: { bend: THREE.Vector4; glow(k: number): void; /** paws press here: k, and half their distance in lengths */ grip(k: number, half: number): void; droop(k: number): void; [k: string]: unknown } }
const bendGlsl = `#include <begin_vertex>
  { float bz = position.z, bk = .16 + .84 * smoothstep(.35, -.6, bz); float off = uBend.x * bk * sin(bz * 5.2 + uBend.y) + uBend.z * (bz * bz * 1.6 - .12); transformed.x += off;
    float slope = uBend.z * 3.2 * bz + uBend.x * bk * 5.2 * cos(bz * 5.2 + uBend.y); transformed.z -= position.x * slope;
    transformed.y -= uDroop * (bz * bz * 1.5 - .1);
    #ifdef FIN
    transformed.x += uBend.w * .02 * sin(bz * 16. + uBend.y * 1.7 + position.y * 20.) * smoothstep(0., 1., uv.y);
    #endif
  }`
interface Parts { body: THREE.BufferGeometry; fins: THREE.BufferGeometry; eyes: THREE.BufferGeometry; both?: THREE.BufferGeometry; tex: ReturnType<typeof paint>; shape: Shape; skin: Skin }
const built = new Map<string, Parts>()
function make(id: string, s: Shape, k: Skin, seed: number): Parts {
  let r = built.get(id); if (r) return r; const o = outline(s), g = new Geo(), f = new Geo(), e = new Geo(), rn = rng(seed)
  // ---- body: rings along, closer together on the head
  const NT = 58, NV = 20, tt = (b: number) => b < 0.4 ? b * 0.75 : Math.min(1, 0.3 + (b - 0.4) / 0.54 * 0.7), end = (b: number) => cl((b - 0.94) / 0.06)
  for (const side of [1, -1]) g.grid(NV, NT, (a, b) => { const t = tt(b), G = s.gill - 0.045 + 0.055 * Math.sin(cl((a - 0.12) / 0.86) * Math.PI), lift = 0.006 * ss(G - 0.09, G - 0.012, t) * (1 - ss(G - 0.004, G + 0.014, t)) * Math.sin(a * Math.PI) * (s.deep / 0.25); const p = skinAt(o, s, t, a, side, lift), E = end(b); if (E) { p.x *= 1 - E; p.y *= 1 - 0.12 * E * E; p.z -= 0.035 * E * (1 - 0.4 * Math.cos((a - 0.5) * 6)) } return [p, t, a] }, side < 0)
  // ---- lips and the dark behind them
  { const m = s.mouth[1] * 0.8 + 0.006, w0 = o.wid(0), c0 = skinAt(o, s, 0, 0.5, 1), lip = col(k.lip ?? k.side); g.grid(18, 6, (a, b) => { const q = a * Math.PI * 2, th = Math.min(1, b / 0.67) * Math.PI * 0.8, R = b < 0.67 ? 1 - 0.5 * (1 - Math.cos(th)) * 0.62 : 0.44 - (b - 0.67) * 1.2, z = b < 0.67 ? Math.sin(th) * m * 0.2 : m * 0.1 - (b - 0.67) * 0.12; void lip
      const yy = (Math.cos(q) > 0 ? o.top(0) : o.bot(0)) * R; return [new THREE.Vector3(Math.sin(q) * w0 * R, c0.y + Math.cos(q) * yy, NOSE + z), 0.004 + b * 0.004, 0.5 - 0.35 * Math.cos(q) * (b < 0.67 ? 1 : 0), b > 0.7 ? [40, 20, 20] : undefined] }, true) }
  for (const [t, len] of s.barbels ?? []) for (const side of [1, -1]) { const b0 = skinAt(o, s, t, 0.6, side), dir = new THREE.Vector3(side * 0.6, -0.8, 0.25).normalize(); g.grid(5, 7, (a, b) => { const q = a * Math.PI * 2, R = 0.0048 * (1 - b * 0.75) * (s.deep / 0.28) ** 0.5, c = b0.clone().addScaledVector(dir, len * b); c.z -= b * b * len * 0.5; c.x += Math.cos(q) * R; c.z += Math.sin(q) * R; return [c, 0.06, 0.4] }) }
  // ---- fins
  const base = col(k.fin), tip = col(k.finTip ?? k.fin), low = col(k.lowFin ?? k.fin), root = lerp3(col(k.side), base, 0.35)
  const edgeOf = (F: Fin, a: number) => { const q = a < 0.5 ? mix(F.h[0], F.h[1], ss(0, 0.5, a)) : mix(F.h[1], F.h[2], ss(0.5, 1, a)); return q * ss(-0.05, 0.16, a) ** 0.6 * ss(1.04, 0.86, a) ** 0.6 * (1 - 0.035 * Math.abs(Math.sin(a * Math.PI * 13))) * (1 - (F.spiny ?? 0) * 0.24 * Math.abs(Math.sin(a * Math.PI * 12))) }
  const shade = (c0: RGB, c1: RGB, b: number, F?: Fin, a = 0): RGB => { let c = lerp3(lerp3(root, c0, ss(0, 0.3, b)), c1, ss(0.45, 1, b)); if (F?.dots) { const d = Math.hypot((a * 9 % 1) - 0.5, (b * 3.2 + Math.floor(a * 9) * 0.5) % 1 - 0.5); c = lerp3(c, col(F.dots), ss(0.36, 0.2, d) * 0.85) } return c }
  const upright = (F: Fin, up: boolean, c0: RGB, c1: RGB) => f.grid(26, 7, (a, b) => { const t = mix(F.a, F.b, a), h = edgeOf(F, a), p = skinAt(o, s, t, up ? 0 : 1, 1); p.y += (up ? 1 : -1) * (h * b - 0.008); p.z -= F.rake * h * b + a * b * 0.02; p.x = Math.sin(a * Math.PI * 13) * 0.0009 * b * (F.spiny ? 1.4 : 1) + 0.012 * b * b * Math.sin(a * 3.4 + 0.6); return [p, a, b, shade(c0, c1, b, F, a)] })
  for (const F of s.dorsal) upright(F, true, base, tip); upright(s.anal, false, low, k.lowFin ? low : tip)
  if (s.adipose) upright({ a: s.adipose, b: s.adipose + 0.045, h: [0.012, 0.035, 0.03], rake: 1.2 }, true, base, tip)
  const pair = (F: Fin, v: number, big = 1) => { for (const side of [1, -1]) { const d = (F.down ?? 40) * Math.PI / 180, out = (F.out ?? 35) * Math.PI / 180; f.grid(12, 6, (a, b) => { const h = edgeOf(F, a) * big, p = skinAt(o, s, F.a + (F.b - F.a) * a * 0.7, v + (a - 0.5) * 0.03 * big, side), th = cl(d, 0.45, 0.95) + (0.5 - a) * 1.05; const dir = new THREE.Vector3(side * Math.sin(out) * 0.8, -Math.sin(th), -Math.cos(th)).normalize(); p.addScaledVector(dir, h * b - 0.006); p.x += side * Math.sin(b * 2.4) * 0.008 + Math.sin(a * 30) * 0.0016 * b; return [p, a + 20, b, shade(low, k.lowFin ? low : tip, b)] }) } }
  pair(s.pectoral, 0.66, 1.55); pair(s.pelvic, 0.93)
  { const T = s.tail, z0 = o.z(1), rt = o.top(1), rb = o.bot(1); f.grid(34, 9, (a, b) => { const q = a * 2 - 1, y0 = -mix(rb, -rt, 1 - (q + 1) / 2) , yb = q < 0 ? rt * -q : -rb * q, lobe = T.round ? Math.sqrt(Math.max(0, 1 - (q * 0.86) ** 2)) * 1.05 : 1 - T.fork * (1 - Math.abs(q) ** 1.25) - 0.3 * ss(0.8, 1, Math.abs(q)) ** 2 - 0.02 * Math.abs(Math.sin(a * Math.PI * 17)), spread = mix(1, T.high * 0.5 / Math.max(rt, rb), ss(0, 1, b) ** 0.85); void y0
      const p = new THREE.Vector3(Math.sin(a * Math.PI * 17) * 0.001 * b + 0.014 * b * b * Math.sin(a * 5.2), yb * spread, z0 + 0.008 - T.len * lobe * b); return [p, a * 1.4, b, shade(base, k.lowFin && q > 0 ? low : tip, b)] }) }
  // ---- eyes: a flat metal ring, a black well, and a clear dome over both
  { const E = { ...s.eye, r: s.eye.r * EYE(s) }, iris = col(E.iris); for (const side of [1, -1]) { const c = skinAt(o, s, E.t, E.v, side), n = skinAt(o, s, E.t, E.v, side, 0.02).sub(c).normalize(); n.z = Math.max(n.z, 0.08); n.normalize(); const X = new THREE.Vector3(0, 1, 0).cross(n).normalize(), Y = n.clone().cross(X); c.addScaledVector(n, -E.r * 0.5)
      e.grid(22, 9, (a, b) => { const q = a * Math.PI * 2, R = b * E.r * 1.04, z = Math.sqrt(Math.max(0, 1 - b * b * 0.86)) * E.r * 0.98, p = c.clone().addScaledVector(X, Math.cos(q) * R).addScaledVector(Y, Math.sin(q) * R).addScaledVector(n, z), rad = b, ring = ss(0.46, 0.5, rad), fl = 0.75 + 0.4 * noise(a * 26, b * 4 + side); return [p, a, b, rad > 0.86 ? [18, 16, 18] : lerp3([5, 6, 9], [cl(iris[0] * fl, 0, 255), cl(iris[1] * fl, 0, 255), cl(iris[2] * fl, 0, 255)], ring)] }, true) } } void rn
  built.set(id, r = { body: g.build(), fins: f.build(), eyes: e.build(), tex: paint(s, k, seed), shape: s, skin: k })
  // the two halves meet along back and belly: one normal there, or a seam shows
  { const N = r.body.attributes.normal, P = r.body.attributes.position, row = NV + 1, off = row * (NT + 1); for (let b = 0; b <= NT; b++) for (const a of [0, NV]) { const i = b * row + a, j = off + i; if (Math.abs(P.getX(i)) < 1e-4) { const y = N.getY(i) + N.getY(j), z = N.getZ(i) + N.getZ(j), l = Math.hypot(y, z) || 1; for (const q of [i, j]) N.setXYZ(q, 0, y / l, z / l) } } }
  return r
}
export function buildFish(id: string, s: Shape, k: Skin, seed: number, /** two draw calls instead of three: the eyes go with the fins */ lite = false): FishModel {
  const p = make(id, s, k, seed), u = { uBend: { value: new THREE.Vector4(0, 0, 0, 0) }, uDroop: { value: 0 }, uKey: { value: 0 }, uGrip: { value: new THREE.Vector2() } }, o = new THREE.Group() as FishModel
  // a warm light from beside the viewer, on the fish alone: its glints break on the single scales
  const KEY = (fin: boolean) => `#include <lights_fragment_end>
    { vec3 L1 = normalize(vec3(-.42, .62, .66)), H1 = normalize(L1 + normalize(vViewPosition)); float nl = clamp(dot(normal, L1) * .8 + .2, 0., 1.), s1 = pow(clamp(dot(normal, H1), 0., 1.), 46.), s2 = pow(clamp(dot(normal, normalize(vec3(.5, .35, .8))), 0., 1.), 90.);
    reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1., .93, .82) * uKey * (${fin ? '.5 + 1.1 * vMapUv.y * vMapUv.y' : 'nl * nl * 1.15'}); reflectedLight.directSpecular += vec3(1., .96, .88) * uKey * (s1 * ${fin ? '.25' : '1.5'} + s2 * ${fin ? '.1' : '.7'}); }`
  const hook = (m: THREE.Material, fin = false) => { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = (fin ? '#define FIN\n' : '') + sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uBend; uniform float uDroop; varying vec3 vF;').replace('#include <begin_vertex>', 'vF = position;\n' + bendGlsl); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uKey; uniform vec2 uGrip; varying vec3 vF;').replace('#include <map_fragment>', '#include <map_fragment>\n{ vec2 e = vec2(vF.z - uGrip.y, vF.z + uGrip.y) / .11; \n#ifdef USE_MAP\n if (vMapUv.x > 10. && uGrip.x > .5) discard;\n#endif\n diffuseColor.rgb *= 1. - uGrip.x * .62 * smoothstep(.03, -.07, vF.y) * min(1., exp(-e.x * e.x) + exp(-e.y * e.y)); }').replace('#include <lights_fragment_end>', KEY(fin)) }; m.customProgramCacheKey = () => 'fish' + fin; return m }
  const body = hook(new THREE.MeshPhysicalMaterial({ map: p.tex.map, normalMap: p.tex.normalMap, roughnessMap: p.tex.rough, metalnessMap: p.tex.rough, roughness: 1, metalness: 0.4, vertexColors: true, emissive: '#ffffff', emissiveMap: p.tex.map, emissiveIntensity: 0, clearcoat: 0.42, clearcoatMap: p.tex.wet, clearcoatRoughness: 0.16, clearcoatNormalMap: p.tex.normalMap, clearcoatNormalScale: new THREE.Vector2(0.55, 0.55), iridescence: k.pearl ?? 0.25, iridescenceIOR: 1.35, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 380, normalScale: new THREE.Vector2(0.42, 0.42) }))
  const fins = hook(new THREE.MeshPhysicalMaterial({ map: rays(), vertexColors: true, side: THREE.DoubleSide, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.25, emissive: '#ffffff', emissiveMap: rays(), emissiveIntensity: 0 }), true)
  const eyes = hook(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02 }))
  if (lite && !p.both) { const e = p.eyes.clone(), uv = e.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 / 13, 0); p.both = mergeGeometries([p.fins, e]) }
  for (const [g, m] of lite ? [[p.body, body], [p.both!, fins]] as const : [[p.body, body], [p.eyes, eyes], [p.fins, fins]] as const) { const q = new THREE.Mesh(g, m); q.castShadow = m !== eyes; q.frustumCulled = false; o.add(q) }
  o.name = id; o.userData = { lod: false, bend: u.uBend.value, /** light in the hand, when the sun is behind it */ /** hangs over the paws at both ends, long ones most */ droop: (k: number) => { u.uDroop.value = k * Math.max(0.05, (0.24 - s.deep) * 3.4) }, grip: (k: number, half: number) => { u.uGrip.value.set(k, half) }, glow: (k: number) => { u.uKey.value = k * 1.5; (body as THREE.MeshPhysicalMaterial).emissiveIntensity = k * 0.25 } }; return o
}
/** Swimming, once a frame. speed 0 hanging still .. 1 fleeing. */
export function swim(m: FishModel, t: number, speed: number) { const b = m.userData.bend; b.x += (0.012 + 0.04 * speed - b.x) * 0.2; b.y += 0; b.y = t * (3 + 15 * speed); b.w = 1 }
