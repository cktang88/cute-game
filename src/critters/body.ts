import { growLocks } from './locks.ts'
import * as THREE from 'three'
import type { CritterLook, Species } from '../core/types.ts'
import { rng } from '../world/layout.ts'
import { Field, type P3 } from './sdf.ts'
import { B, BONES, speciesDef, type Def, type Mask } from './species.ts'

const INNER: Record<Species, [number, number, number]> = { redpanda: [0.85, 0, 0.1], fox: [0.9, 0, 0], bunny: [0, 0.85, 0], otter: [0, 0.6, 0.2], hedgehog: [0.3, 0.7, 0], badger: [0, 0.8, 0], mouse: [0.1, 0.9, 0], squirrel: [0.5, 0.2, 0.1], frog: [0, 0, 0], owl: [0, 0, 0], deer: [0.85, 0, 0.08], cat: [0.9, 0, 0], puffin: [0, 0, 0], sloth: [0.6, 0, 0], beaver: [0.2, 0.5, 0], cow: [0.8, 0, 0], koala: [0.95, 0, 0], bear: [0.2, 0.7, 0] }
export interface Body {
  def: Def; field: Field
  /** trunk only, for fitting clothes */ torso: Field
  near: THREE.BufferGeometry; far: THREE.BufferGeometry
  /** near mesh wrapped for instanced shells */ furNear: THREE.InstancedBufferGeometry; furFar: THREE.InstancedBufferGeometry; locks: THREE.InstancedBufferGeometry | null; /** fine, middle and coarse skins, each with a rough stand-in at the end of its index that only shadows draw */ skins: THREE.BufferGeometry[]; furCoarse: THREE.InstancedBufferGeometry; furRough: THREE.InstancedBufferGeometry
  mask: THREE.DataTexture
  eyes: { p: THREE.Vector3; n: THREE.Vector3; r: number }[]
  nose: P3
}
const cache = new Map<Species, Body>()
/** The coat without the triangles that join an arm to the flank: a raised arm would stretch their hair into pale strips. */
const ARM = [B.foreL, B.handL, B.foreR, B.handR, B.armL, B.armR] as number[], TRUNK = [B.hips, B.chest] as number[]
const coat = (g: THREE.BufferGeometry) => { const I = g.index!, s = g.attributes.skinIndex, y = g.attributes.position, out: number[] = []; for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], b = v.map(i => s.getX(i)); if (!(v.some(i => y.getY(i) < 0.485) && b.some(q => ARM.includes(q)) && b.some(q => TRUNK.includes(q)))) out.push(...v) } return new THREE.BufferAttribute(new Uint32Array(out), 1) }
const wrapFur = (g: THREE.BufferGeometry) => { const f = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(coat(g)); f.instanceCount = 1; return f }

export const headDir = (d: Def, x: number, y: number, z: number): [number, number] => { const X = x - d.hc[0], Y = y - d.hc[1], Z = z - d.hc[2], l = Math.hypot(X, Y, Z) || 1; return [Math.abs(Math.atan2(X, Z)), Math.asin(Y / l)] }
const tailT = (d: Def, x: number, y: number, z: number) => {
  let bd = 9, bt = 0
  for (let i = 0; i < 5; i++) { const a = d.tailPts[i].p, b = d.tailPts[i + 1].p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = u[0] ** 2 + u[1] ** 2 + u[2] ** 2, t = Math.max(0, Math.min(i === 4 ? 1.5 : 1, ((x - a[0]) * u[0] + (y - a[1]) * u[1] + (z - a[2]) * u[2]) / l)), e = Math.hypot(x - a[0] - u[0] * t, y - a[1] - u[1] * t, z - a[2] - u[2] * t); if (e < bd) { bd = e; bt = (i + t) / 5 } }
  return bt
}
/** Skin weights, hair, and markings for a point on the skin. */
export function surface(d: Def, f: Field, x: number, y: number, z: number, n: ArrayLike<number>, i = 0) {
  const w = new Float32Array(BONES.length), ds = f.parts.map(c => c.p.cut ? 9 : Math.max(0, f.one(c, x, y, z))), min = Math.min(...ds)
  const mk: Mask = { belly: 0, accent: 0, dark: 0, len: 0 }, fl = [0, 0, 0]; let len = 0, tw = 0, head = 0
  const tags = new Map<string, number>(), tt = d.tailPts[0].r > 0 ? tailT(d, x, y, z) : 0
  // a raised arm must not take the flank with it, nor leave its own underside behind: below the shoulder the two part sharply
  const limb = (t?: string) => t === 'arm' || t === 'fore' || t === 'hand', own = limb(f.parts[ds.indexOf(min)]?.p.tag), low = 1 - Math.max(0, Math.min(1, (y - 0.475) / 0.045))
  f.parts.forEach((c, k) => {
    if (c.p.cut) return; const v = Math.exp(-(ds[k] - min) / (limb(c.p.tag) !== own ? (own ? 0.02 : 0.009) * (1 - low) + 0.0028 * low : c.p.tag === 'arm' ? 0.009 : 0.02)); if (v < 0.02) return
    w[c.p.bone] += v; tw += v; len += v * (c.p.len ?? 0); const t = c.p.tag!; tags.set(t, (tags.get(t) ?? 0) + v)
    if (t === 'head') { fl[0] += v * x * 1.1; fl[1] += v * ((y - d.nose.y) * 0.9 - 0.12); fl[2] += v * (z - 0.34) }
    else { const q = c.p.flow!, l = Math.hypot(...q) || 1; for (let a = 0; a < 3; a++) fl[a] += v * q[a] / l * (t === 'hand' ? 0.03 : 0.3) /* on a paw the hair stands: combed forward it hung over the toes like a brim */ }
  })
  len /= tw
  const tmp: Mask = { belly: 0, accent: 0, dark: 0, len: 1 }; let ml = 0
  for (const [t, v] of tags) {
    tmp.belly = tmp.accent = tmp.dark = 0; tmp.len = 1; const q = v / tw
    if (t === 'head') { head += q; d.headMask(...headDir(d, x, y, z), tmp) } else d.bodyMask(x, y, z, t, tmp, tt)
    if (t === 'chest' && !/skin|feather/.test(d.skin)) tmp.dark = Math.max(tmp.dark, 0.3 * Math.max(0, Math.min(1, (y - 0.52 - (d.long ?? 0)) / 0.05))) // the shade under the jaw
    mk.belly += q * tmp.belly; mk.accent += q * tmp.accent; mk.dark += q * tmp.dark; ml += q * tmp.len
  }
  let cut = 0; for (const c of f.parts) if (c.p.cut) cut = Math.max(cut, 1 - Math.abs(f.one(c, x, y, z)) / 0.008)
  if (cut > 0) { const q = INNER[d.id]; mk.belly += (q[0] - mk.belly) * cut; mk.accent += (q[1] - mk.accent) * cut; mk.dark += (q[2] - mk.dark) * cut; ml *= 1 - 0.55 * cut; head *= 1 - cut }
  const nx = n[i], ny = n[i + 1], nz = n[i + 2], dn = fl[0] * nx + fl[1] * ny + fl[2] * nz
  const c = [fl[0] - nx * dn, fl[1] - ny * dn, fl[2] - nz * dn], cl = Math.hypot(...c) || 1, amt = Math.min(1, cl / tw * 6)
  if (tags.has('hand')) { const near = f.parts.map((c, k) => c.p.tag === 'hand' && c.p.k === 0.006 ? ds[k] : 9).sort((a, b) => a - b); const gap = Math.max(0, 1 - (near[1] - near[0]) / 0.013) * Math.max(0, 1 - near[0] / 0.02); mk.dark += 0.2 * gap; ml *= 1 - 0.9 * gap } // a line of shade between two toes
  { let l = 9, t = 9; f.parts.forEach((c, k) => { if (limb(c.p.tag)) l = Math.min(l, ds[k]); else if (c.p.tag === 'chest' || c.p.tag === 'hips') t = Math.min(t, ds[k]) }); ml *= 1 - low * Math.max(0, Math.min(1, (0.055 - Math.abs(l - t)) / 0.02)) } // no hair in the armpit: raised, the arm would stretch it into pale strips
  // four strongest bones
  const o = [...w.keys()].filter(b => w[b] > 0.03 * tw).sort((a, b) => w[b] - w[a]).slice(0, 4); let s = 0; for (const b of o) s += w[b]
  return { bones: [0, 1, 2, 3].map(k => o[k] ?? 0), weights: [0, 1, 2, 3].map(k => o[k] === undefined ? 0 : w[o[k]] / s), comb: c.map(v => v / cl * amt), len: len * ml * (d.skin === 'fur' ? 1 + 0.26 * Math.sin(x * 37 + y * 11) * Math.sin(y * 31 - z * 23 + 1) + 0.12 * Math.sin(z * 53 + x * 41) : 1), mask: mk, head, tag: [...tags].sort((a, b) => b[1] - a[1])[0][0] }
}
function skin(d: Def, f: Field, cell: number) {
  const m = f.mesh(cell), n = m.position.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), fur = new Float32Array(n * 4), mk = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    const s = surface(d, f, m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2], m.normal, i * 3)
    si.set(s.bones, i * 4); sw.set(s.weights, i * 4); fur.set([...s.comb, s.len], i * 4); mk.set([s.mask.belly, s.mask.accent, s.mask.dark, s.head], i * 4)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(m.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3)); g.setIndex(m.index)
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('aFur', new THREE.BufferAttribute(fur, 4)); g.setAttribute('aMask', new THREE.BufferAttribute(mk, 4))
  return g
}
/** The mesh with a coarse copy of the animal after it. Only the first part is drawn; `castRough` switches to the second for shadows. */
function withShadow(g: THREE.BufferGeometry, rough: THREE.BufferGeometry) {
  const o = new THREE.BufferGeometry(), n = g.attributes.position.count, a = g.index!.count, b = rough.index!.count, ix = new Uint32Array(a + b)
  for (const k in g.attributes) { const p = g.attributes[k], q = rough.attributes[k], A = new (p.array.constructor as Float32ArrayConstructor)(p.array.length + q.array.length); A.set(p.array); A.set(q.array, p.array.length); o.setAttribute(k, new THREE.BufferAttribute(A, p.itemSize)) }
  ix.set(g.index!.array); for (let i = 0; i < b; i++) ix[a + i] = rough.index!.getX(i) + n
  o.setIndex(new THREE.BufferAttribute(ix, 1)); o.setDrawRange(0, a); o.userData = { body: a, rough: b }; return o
}
/** Adds a simpler copy of the first `n` indices at the end: vertices sharing a `cell` sized box become one, and what collapses is dropped. */
export function simplify(g: THREE.BufferGeometry, n: number, cell: number, parts: [number, boolean][] = [[0, false]]) {
  let at = 0; const ix = g.index!, p = g.attributes.position, seen = new Map<string, number>(), rep = (i: number) => { if (parts[at][1]) return i; const k = [at, p.getX(i), p.getY(i), p.getZ(i)].map((v, j) => j ? Math.round(v / cell) : v).join(); const h = seen.get(k); if (h !== undefined) return h; seen.set(k, i); return i }
  const all = Array.from(ix.array), out: number[] = []; for (let i = 0; i < n; i += 3) { while (at + 1 < parts.length && parts[at + 1][0] <= i) at++; const a = rep(all[i]), b = rep(all[i + 1]), c = rep(all[i + 2]); if (a !== b && b !== c && a !== c) out.push(a, b, c) }
  g.setIndex(all.concat(out)); g.userData.cover = n; g.userData.all = all.length; g.userData.simple = out.length; g.setDrawRange(0, all.length); return g
}
/** Draws the full or the simpler copy, with the first `k` indices' worth of quills or feathers. */
export const pick = (g: THREE.BufferGeometry, simple: boolean, k = 0) => { const u = g.userData; if (simple) g.setDrawRange(u.all - k, k + u.simple); else g.setDrawRange(0, u.cover + k) }
export const castRough = (m: THREE.Object3D) => {
  m.onBeforeShadow = (_r, _o, _c, _s, g) => { if (g.userData.rough) g.setDrawRange(g.userData.body, g.userData.rough) }
  m.onAfterShadow = (_r, _o, _c, _s, g) => { if (g.userData.rough) g.setDrawRange(0, g.userData.body) }
}
/** The slow half of a body: four skins, the locks, the markings of the head. Pure arithmetic, so a worker can do it ahead of time (body.worker.ts, started by grow.ts). */
export interface Grown { skins: THREE.BufferGeometry[]; locks: THREE.InstancedBufferGeometry | null; px: Uint8Array<ArrayBuffer> }
/** What the worker has sent and nobody has asked for yet. */
export const grown = new Map<string, Grown>()
export const has = (id: string) => cache.has(id as Species)
const W = 256, H = 128
export function grow(sp: Species): Grown {
  const d = speciesDef(sp), f = new Field(d.parts), skins = [0.021, 0.036, 0.053, 0.07].map(c => skin(d, f, c)), px = new Uint8Array(W * H * 4), m: Mask = { belly: 0, accent: 0, dark: 0, len: 1 }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    m.belly = m.accent = m.dark = 0; m.len = 1; d.headMask(Math.abs(((i + 0.5) / W - 0.5) * Math.PI * 2), Math.asin((j + 0.5) / H * 2 - 1), m)
    px.set([m.belly * 255, m.accent * 255, m.dark * 255, 255].map(v => Math.max(0, Math.min(255, v))), (j * W + i) * 4)
  }
  return { skins, locks: d.skin === 'fur' ? growLocks(skins[0], BONES, 4000) : null, px }
}
/** A coarse coat with the paws of the fine one: hair has to follow the toes. */
const HANDS = [B.handL, B.handR] as number[]
function graft(g: THREE.BufferGeometry, fine: THREE.BufferGeometry) {
  const o = new THREE.BufferGeometry(), hand = (q: THREE.BufferGeometry, i: number) => HANDS.includes(q.attributes.skinIndex.getX(i)), ix: number[] = [], add: number[] = [], to = new Map<number, number>(), n = g.attributes.position.count, tri = (q: THREE.BufferGeometry, f: (a: number, b: number, c: number) => void) => { const I = q.index!; for (let t = 0; t < I.count; t += 3) f(I.getX(t), I.getX(t + 1), I.getX(t + 2)) }
  tri(g, (a, b, c) => { if (!(hand(g, a) && hand(g, b) && hand(g, c))) ix.push(a, b, c) })
  tri(fine, (a, b, c) => { if (hand(fine, a) || hand(fine, b) || hand(fine, c)) for (const v of [a, b, c]) { let k = to.get(v); if (k === undefined) { k = n + add.length; to.set(v, k); add.push(v) } ix.push(k) } })
  for (const k in g.attributes) { const p = g.attributes[k], q = fine.attributes[k], s = p.itemSize, A = new (p.array.constructor as Float32ArrayConstructor)((n + add.length) * s); A.set(p.array); add.forEach((v, i) => { for (let c = 0; c < s; c++) A[(n + i) * s + c] = q.array[v * s + c] }); o.setAttribute(k, new THREE.BufferAttribute(A, s)) }
  o.setIndex(ix); return o
}
export function getBody(sp: Species): Body {
  const d = speciesDef(sp), hit = cache.get(d.id); if (hit) return hit
  const f = new Field(d.parts), { skins: [near, far, coarse, rough], locks, px } = grown.get(d.id) ?? grow(d.id); grown.delete(d.id)
  const mask = new THREE.DataTexture(px, W, H); mask.minFilter = mask.magFilter = THREE.LinearFilter; mask.wrapS = THREE.RepeatWrapping; mask.needsUpdate = true
  const eyes = [1, -1].map(s => {
    const e = d.eye, dir: P3 = [s * Math.sin(e.az) * Math.cos(e.el), Math.sin(e.el), Math.cos(e.az) * Math.cos(e.el)], h = f.out(d.hc, dir)!
    const n = new THREE.Vector3(...h.n); n.lerp(new THREE.Vector3(s * 0.12, 0.02, 1), e.face ?? 0.45).normalize()
    return { p: new THREE.Vector3(...h.p).addScaledVector(n, -(e.sink ?? e.r * 0.2)), n, r: e.r }
  })
  const nh = f.ray([0, d.nose.y, 0.8], [0, 0, -1])!
  const b: Body = { def: d, field: f, torso: new Field(d.parts.filter(p => p.tag === 'hips' || p.tag === 'chest')), near, far, furNear: wrapFur(near), furFar: wrapFur(graft(far, near)), furCoarse: wrapFur(coarse), furRough: wrapFur(rough), skins: [near, far, coarse].map(g => withShadow(g, rough)), locks, mask, eyes, nose: nh.p }
  cache.set(d.id, b); return b
}

/** Collects little rigid and skinned pieces (nose, claws, quills, clothes) into one mesh. */
export class Pieces {
  pos: number[] = []; nor: number[] = []; col: number[] = []; si: number[] = []; sw: number[] = []; mat: number[] = []; uv: number[] = []; idx: number[] = []; /** where the quills or feathers start; they come last, shuffled, so fewer can be drawn */ cover = Infinity; /** first index of each piece, and whether it is too fine to simplify */ parts: [number, boolean][] = []; fine = false
  /** weave: 0 plain, 1 knit, 2 tweed, 3 straw, 4 metal, 5 gem, 6 leather. uv is in stitches once scaled. */
  add(g: THREE.BufferGeometry, color: THREE.ColorRepresentation | ((x: number, y: number, z: number, i: number) => THREE.Color), bone: number | ((x: number, y: number, z: number) => { bones: number[]; weights: number[] }), rough = 0.6, weave = 0, uvs = 1) {
    this.parts.push([this.idx.length, this.fine]); const tx = g.attributes.uv
    const p = g.attributes.position, n = g.attributes.normal, o = this.pos.length / 3, c0 = typeof color === 'function' ? null : new THREE.Color(color)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); this.pos.push(x, y, z); this.nor.push(n.getX(i), n.getY(i), n.getZ(i))
      const c = c0 ?? (color as Function)(x, y, z, i); this.col.push(c.r, c.g, c.b); this.mat.push(rough, weave); this.uv.push(tx ? tx.getX(i) * uvs : 0, tx ? tx.getY(i) * uvs : 0)
      if (typeof bone === 'number') { this.si.push(bone, 0, 0, 0); this.sw.push(1, 0, 0, 0) } else { const b = bone(x, y, z); this.si.push(...b.bones); this.sw.push(...b.weights) }
    }
    const ix = g.index; if (ix) for (let i = 0; i < ix.count; i++) this.idx.push(ix.getX(i) + o); else for (let i = 0; i < p.count; i++) this.idx.push(i + o)
    g.dispose(); return this
  }
  build() {
    const g = new THREE.BufferGeometry(), a = (n: string, v: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(v, s))
    a('position', this.pos, 3); a('normal', this.nor, 3); a('color', this.col, 3); a('aMat', this.mat, 2); while (this.uv.length < this.mat.length) this.uv.push(0); a('uv', this.uv, 2); a('skinWeight', this.sw, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setIndex(this.idx); return simplify(g, Math.min(this.cover, this.idx.length), 0.014, this.parts)
  }
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
export const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z))
export const ball = (r: number, sx = 1, sy = 1, sz = 1, seg = 12) => { const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)); g.scale(sx, sy, sz); g.computeVertexNormals(); return g }
export const tube = (pts: THREE.Vector3[], r: number | ((t: number) => number), n = 16, m = 6, closed = false) => {
  const c = new THREE.CatmullRomCurve3(pts, closed), g = new THREE.TubeGeometry(c, n, 1, m, closed), p = g.attributes.position, q = V(0, 0, 0)
  for (let i = 0; i <= n; i++) { c.getPointAt(closed && i === n ? 0 : i / n, q); const R = typeof r === 'number' ? r : r(i / n); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; p.setXYZ(k, q.x + (p.getX(k) - q.x) * R, q.y + (p.getY(k) - q.y) * R, q.z + (p.getZ(k) - q.z) * R) } }
  return g
}

/** Everything on the animal that is not hair: nose, pads, whiskers, antlers, quills, feathers. */
const cl01 = (x: number) => Math.max(0, Math.min(1, x))
export function trimmings(b: Body, l: CritterLook, P: Pieces) {
  const d = b.def, f = b.field, r = rng(5), base = new THREE.Color(l.base), belly = new THREE.Color(l.belly), accent = new THREE.Color(l.accent), dark = base.clone().multiplyScalar(0.12)
  const [, ny, nz] = b.nose, no = d.nose, padC = new THREE.Color(d.pads)
  if (no.kind === 'nose') {
    const g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.exp(-(((Math.abs(x) - 0.42) / 0.2) ** 2) - (((y + 0.28) / 0.22) ** 2)) * Math.max(0, z); p.setXYZ(i, x * (1 + 0.32 * y) * no.w, (y - 0.12 * Math.abs(x)) * no.h, (z * 0.75 - n * 0.28) * no.w * 0.9) }
    g.computeVertexNormals(); const c = new THREE.Color(no.color); P.add(at(g, 0, ny, nz + no.w * 0.12, -0.2), (_x, y) => c.clone().lerp(new THREE.Color('#ffffff'), 0.06 * Math.max(0, (y - ny) / no.h)), B.head, 0.22)
    if (d.horns) for (const s of [1, -1]) P.add(at(ball(0.011, 1.25, 0.8, 0.5, 12), s * no.w * 0.5, ny - no.h * 0.02, nz + no.w * 0.66, 0, s * 0.5, s * 0.35), new THREE.Color('#5a302c'), B.head, 0.6)
  } else if (no.kind === 'beak') {
    const c = new THREE.Color(no.color), top = new THREE.SphereGeometry(1, 16, 12), p = top.attributes.position
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (1 - y) / 2; p.setXYZ(i, x * no.w * (1 - 0.92 * t * t), y * no.h, z * no.w * 1.1 * (1 - 0.5 * t) + Math.sin(t * 2.4) * no.w * 0.7) }
    top.computeVertexNormals(); P.add(at(top, 0, ny - 0.006, nz + 0.002), (_x, y) => c.clone().multiplyScalar(0.75 + 0.35 * (y - ny + no.h) / no.h / 2), B.head, 0.35)
  } else if (no.kind === 'bill') { // deep at the face, an arched ridge, a blunt tip a little below; rings run along it, so every stripe has a clean edge
    const bar = ['#4d6a9c', '#ffdb6e', '#f4532c', '#ffdb6e', '#f4532c'].map(h => new THREE.Color(h)), cut = [0.3, 0.43, 0.7, 0.79, 1.01], len = 0.122, z0 = nz + 0.004, S = 28, pos: number[] = [], idx: number[] = [], rows: number[] = []
    let t0 = 0; for (const c of cut) { for (const t of [t0, (t0 * 2 + c) / 3, (t0 + c * 2) / 3, c]) rows.push(Math.min(1, t)); t0 = c }
    rows.forEach((t, i) => { const round = Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.8) / 0.2) ** 2)), h = no.h * (1 - 0.62 * t) * round, w = no.w * (1 - 0.62 * t) * round, y = ny - no.h * 0.2 * t * t; for (let k = 0; k <= S; k++) { const a = k / S * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); pos.push(Math.sign(c) * Math.abs(c) ** 0.8 * w, y + q * h * (q > 0 ? 1 : 0.82), z0 + len * t); if (i && k < S) { const u = i * (S + 1) + k, v = u - S - 1; idx.push(v, v + 1, u, u, v + 1, u + 1) } } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); { const n = g.attributes.normal, r0 = new THREE.Vector3(), r1 = new THREE.Vector3(); for (let i = 0; i < rows.length; i++) { const e = i * (S + 1), f1 = e + S; r0.fromBufferAttribute(n, e).add(r1.fromBufferAttribute(n, f1)).normalize(); n.setXYZ(e, r0.x, r0.y, r0.z); n.setXYZ(f1, r0.x, r0.y, r0.z) } for (let i = 3; i + 1 < rows.length; i += 4) for (let k = 0; k <= S; k++) { const e = i * (S + 1) + k, f1 = e + S + 1; n.setXYZ(f1, n.getX(e), n.getY(e), n.getZ(e)) } }
    P.add(g, (_x, y, _z, i) => bar[Math.min(4, Math.floor(Math.floor(i / (S + 1)) / 4))].clone().multiplyScalar(0.9 + 0.2 * Math.max(-1, Math.min(1, (y - ny) / no.h))), B.head, 0.5)
    // the line between the halves, and where it ends a smile in the cheek
    for (const s of [1, -1]) { const side = [0.72, 0.5, 0.3, 0.12].map(t => V(s * (no.w * (1 - 0.62 * t) + 0.004), ny - no.h * (0.2 * t * t + 0.16), z0 + len * t)), face = [[0.95, -0.25], [1.35, -0.34], [1.75, -0.31], [2.1, -0.17]].map(([x, y]) => { const h = f.ray([s * no.w * x, ny + no.h * y, 0.7], [0, 0, -1])!; return V(h.p[0], h.p[1], h.p[2] + 0.022) }); P.add(tube(side, t => 0.0026 * (0.5 + 0.5 * t), 12, 5), new THREE.Color('#5a2616'), B.head, 0.6); P.add(tube(face, t => 0.0052 * (0.5 + 0.6 * Math.sin(t * 2.8)), 14, 6), new THREE.Color('#5a2a1c'), B.head, 0.6) }
  } else for (const s of [1, -1]) P.add(at(ball(0.005, 1, 0.8, 0.5, 8), s * 0.017, ny, nz - 0.001), dark, B.head, 0.4)
  // paw pads
  for (const s of [1, -1]) {
    const L = s > 0, F = L ? B.footL : B.footR, H = L ? B.handL : B.handR, hr = d.rest.handL
    if (d.antlers || d.horns) { // neat little hooves
      for (const [bone, x, y, z, k] of [[F, s * 0.11, 0.028, 0.075, 1], [H, s * (hr[0] + 0.07), hr[1] - 0.037, hr[2] + 0.01, 1.1]] as const) for (const q of [1, -1]) P.add(at(ball(0.034 * k, 0.72, 0.9, 1.0, 14), x + q * 0.0195 * k, y, z), new THREE.Color('#7a5c4a'), bone, 0.6)
    } else if (d.skin !== 'feather') {
      P.add(at(ball(0.03, 1.1, 0.35, 1, 10), s * 0.11, 0.004, 0.04), padC, F, 0.5)
      for (const t of [-1, 0, 1]) P.add(at(ball(0.0115, 1, 0.4, 1, 8), s * 0.11 + t * 0.03, 0.004, 0.1 - Math.abs(t) * 0.01), padC, F, 0.5)
      const hp = d.parts.find(q => q.bone === H && q.tag === 'hand')!, [cx, cy, cz] = hp.a, R = hp.r as readonly number[], on = (u: number, v: number, k: number) => at(ball(R[0] * k, 1, 1, 0.42, 10), cx + s * R[0] * (u * 0.95 + v * 0.3), cy + R[0] * (v * 0.95 - u * 0.3), cz + R[2] * 0.97 * Math.sqrt(Math.max(0.1, 1 - u * u - v * v)))
      P.add(on(-0.12, 0, 0.36), padC, H, 0.5); for (const t of [-1, 0, 1]) P.add(on(0.6 - 0.1 * Math.abs(t), t * 0.46, 0.15), padC, H, 0.5)
    } else for (const t of [-1, 0, 1]) P.add(tube([V(s * 0.11 + t * 0.012, 0.03, 0.05), V(s * 0.11 + t * 0.03, 0.026, 0.1), V(s * 0.11 + t * 0.036, 0.004, 0.13)], q => 0.015 * (1 - q * 0.75), 8, 6), padC, F, 0.5)
  }
  if (d.whiskers) for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
    const h = f.ray([s * 0.6, ny - 0.03 - i * 0.008, nz - 0.055 - (i % 2) * 0.012], [-s, 0, 0]); if (!h || Math.abs(h.p[0]) < 0.02) continue
    const [x, y, z] = h.p, q = 0.15 * d.whiskers * (0.85 + 0.3 * r()), up = 0.35 - i * 0.24
    P.add(tube([V(x, y, z), V(x + s * q * 0.55, y + up * q * 0.6, z + 0.018), V(x + s * q, y + up * q * 0.6 - 0.025, z - 0.012)], t => 0.0017 * (1 - t * 0.8), 6, 3), lerpC(belly, new THREE.Color('#fff8ee'), 0.5), B.head, 0.5)
  }
  if (d.claws) for (const s of [1, -1]) { const hr = d.rest.handL, H = s > 0 ? B.handL : B.handR, F = s > 0 ? B.footL : B.footR, c = new THREE.Color('#e9dcc0'), w = (_x: number, y: number) => c.clone().multiplyScalar(y > 0.2 ? 1 : 0.95); for (const t of [-1, 0, 1]) { const x = s * (hr[0] + 0.062), y = hr[1] - 0.03 + t * 0.03, z = hr[2] + 0.012; P.add(tube([V(x, y, z), V(x + s * 0.03, y - 0.006, z + 0.006), V(x + s * 0.052, y - 0.022, z + 0.012)], q => 0.0165 * (1 - q * 0.55), 8, 8), w, H, 0.4); P.add(tube([V(s * 0.11 + t * 0.032, 0.036, 0.125), V(s * 0.11 + t * 0.035, 0.03, 0.155), V(s * 0.11 + t * 0.036, 0.012, 0.172)], q => 0.018 * (1 - q * 0.55), 8, 8), w, F, 0.4) } }
  if (d.horns) { // the fringe: flat locks laid over the brow, long in the middle and swept aside before the eyes
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], cols: THREE.Color[] = [], N = 8, eyes = b.eyes
    const lock = (id: number, a: number, len: number, w: number, lift: number, k: number, bend: number) => { const o0 = pos.length / 3
      for (let i = 0; i <= N; i++) { const t = i / N, az = a * (0.25 + 0.75 * t) + bend * t * t, e = 1.74 - t * (len + 0.39), D: [number, number, number] = [Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)], q = f.out(d.hc, D, 0.6) ?? f.out(d.hc, [0, 1, 0], 0.6)!, n = V(...q.n), p = V(...q.p).addScaledVector(n, 0.013 + lift * Math.min(1, t * 2.5) + 0.014 * Math.sin(t * Math.PI))
        for (const E of eyes) { const g = p.distanceTo(E.p), R = E.r * 1.2; if (g < R) p.addScaledVector(p.clone().sub(E.p).normalize(), R - g) } // over the eye, never into it
        const side = V(Math.cos(az), 0, -Math.sin(az)), W = w * (0.55 + 0.6 * Math.sin(Math.min(1, t * 0.9 + 0.2) * Math.PI)) * (1 - 0.35 * t); for (const u of [-1, 0, 1]) { const v = p.clone().addScaledVector(side, u * W).addScaledVector(n, u ? -W * 0.35 : 0), m = n.clone().addScaledVector(side, u * 0.55).normalize(); pos.push(v.x, v.y, v.z); nor.push(m.x, m.y, m.z); uv.push(id + 0.5 + u * 0.49, t); cols.push(base.clone().multiplyScalar(k * (0.72 + 0.42 * t)).lerp(belly, 0.3 * t * t)) }
        if (i) for (const c of [0, 1]) { const x = o0 + i * 3 + c; idx.push(x - 3, x, x - 2, x - 2, x, x + 1) } } }
    let id = 0; for (const [n, spread, len, w, lift, k] of [[15, 1.3, 1.08, 0.031, 0.006, 0.82], [14, 1.05, 1.3, 0.027, 0.018, 0.98], [13, 0.86, 1.4, 0.022, 0.03, 1.12], [9, 0.6, 1.26, 0.016, 0.04, 1.25]] as const) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n * 2 - 1) * spread + (r() - 0.5) * 0.1, out = Math.max(0, Math.abs(a) - 0.75); lock(id++, a, len * (0.88 + 0.24 * r()) - out * 0.5, w * (0.85 + 0.3 * r()), lift, k * (0.92 + 0.16 * r()), (r() - 0.35) * 0.22) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); P.fine = true; P.add(g, (_x, _y, _z, i) => cols[i], B.head, 0.92, 7); P.fine = false
  }
  if (d.horns) for (const s of [1, -1]) { const c = new THREE.Color('#e8d8b8'), tip = new THREE.Color('#6b5546'); P.add(tube([V(s * 0.15, 0.965, -0.02), V(s * 0.245, 0.99, -0.015), V(s * 0.33, 1.015, 0.0), V(s * 0.382, 1.075, 0.012), V(s * 0.398, 1.145, 0.012)], t => 0.036 * (1 - t) ** 0.7 + 0.004, 16, 9), (x, y) => lerpC(c, tip, Math.max(0, (Math.abs(x) - 0.3) * 4 + (y - 1.06) * 5)), B.head, 0.55) }
  if (d.thinTail) {
    P.fine = true
    const pts = d.tailPts.map(p => V(...p.p)), T = [B.tail0, B.tail1, B.tail2, B.tail3, B.tail4], c = tube(pts, t => 0.017 * (1 - t * 0.7), 28, 6), cu = new THREE.CatmullRomCurve3(pts), sm = Array.from({ length: 41 }, (_, i) => cu.getPointAt(i / 40))
    P.add(c, accent, (x, y, z) => { let k = 0, bd = 9; sm.forEach((q, i) => { const e = (q.x - x) ** 2 + (q.y - y) ** 2 + (q.z - z) ** 2; if (e < bd) { bd = e; k = i } }); const t = Math.max(0, Math.min(3.999, k / 40 * 5 - 0.5)), i = Math.floor(t); return { bones: [T[i], T[i + 1], 0, 0], weights: [1 - t + i, t - i, 0, 0] } }, 0.6)
    P.fine = false
  }
  if (d.antlers) for (const s of [1, -1]) {
    const c = new THREE.Color('#a8896a'), tipC = new THREE.Color('#efe2c8'), o = V(s * 0.095, 1.015, -0.015), col = (_x: number, y: number) => lerpC(c, tipC, (y - 1.05) * 4.5)
    // a youngster's first buds, still in velvet
    P.add(tube([o, V(s * 0.1, 1.04, -0.02), V(s * 0.108, 1.062, -0.022), V(s * 0.113, 1.08, -0.02)], t => 0.027 * (1 - t * 0.35), 14, 10), col, B.head, 0.95)
    P.add(tube([V(s * 0.107, 1.058, -0.02), V(s * 0.122, 1.072, 0.0), V(s * 0.126, 1.085, 0.008)], t => 0.014 * (1 - t * 0.25), 8, 8), col, B.head, 0.95); P.add(at(ball(0.0108, 1, 1, 1, 10), s * 0.1262, 1.085, 0.008), col(0, 1.11), B.head, 0.95)
    P.add(at(ball(0.0178, 1, 0.95, 1, 14), s * 0.1132, 1.08, -0.02), col(0, 1.11), B.head, 0.95)
  }
  if (d.skin === 'spines' || d.skin === 'feather') { P.cover = P.idx.length; cover(b, P, base, belly, accent) }
}
const lerpC = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)))
/** Quills or feathers over the skin, each following the lie of the coat. */
function cover(b: Body, P: Pieces, base: THREE.Color, belly: THREE.Color, accent: THREE.Color) {
  const d = b.def, g = b.near, p = g.attributes.position, n = g.attributes.normal, fu = g.attributes.aFur, mk = g.attributes.aMask, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, r = rng(9)
  const ord = Array.from({ length: p.count }, (_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]] }
  const N = V(0, 0, 0), C = V(0, 0, 0), S = V(0, 0, 0), D = V(0, 0, 0), q = V(0, 0, 0), spine = d.skin === 'spines', lob = [0.35, 0.95, 1, 0.55]
  for (const i of ord) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), bone = BONES[si.getX(i)], isLimb = /arm|fore|hand|leg|shin|foot|ear/.test(bone), [az, e] = headDir(d, x, y, z), head = mk.getW(i) > 0.5
    N.set(n.getX(i), n.getY(i), n.getZ(i)); C.set(fu.getX(i), fu.getY(i), fu.getZ(i)); if (C.lengthSq() < 1e-4) C.set(0, -1, 0.01); C.normalize(); S.crossVectors(N, C).normalize()
    const o = P.pos.length / 3, sk = () => { P.si.push(si.getX(i), si.getY(i), si.getZ(i), si.getW(i)); P.sw.push(sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)) }
    if (spine) {
      const cover = head ? az > 1.3 || e > 0.56 - 0.1 * Math.cos(az * 5) : z < 0.035 && y > 0.12; if (isLimb || !cover || r() > 0.8) continue
      const L = (head ? 0.06 : 0.074) * (0.8 + r() * 0.4), R = 0.0074; D.copy(N).multiplyScalar(0.8).addScaledVector(C, 0.55).addScaledVector(S, (r() - 0.5) * 0.35).normalize()
      const v = 0.85 + r() * 0.3
      for (let k = 0; k < 4; k++) for (let a = 0; a < 3; a++) {
        const t = [0, 0.45, 0.8, 1][k], w = R * [0.9, 1, 0.7, 0.05][k], th = a * 2.094; q.copy(S).multiplyScalar(Math.cos(th)).addScaledVector(C, Math.sin(th)); P.nor.push(q.x * 0.6 + N.x * 0.6, q.y * 0.6 + N.y * 0.6, q.z * 0.6 + N.z * 0.6)
        P.pos.push(x + D.x * L * t + q.x * w, y + D.y * L * t + q.y * w, z + D.z * L * t + q.z * w); const c = k === 0 ? base.clone().multiplyScalar(0.4) : k === 1 ? base.clone().multiplyScalar(v) : k === 2 ? lerpC(base, belly, 0.8).multiplyScalar(v) : belly
        P.col.push(c.r, c.g, c.b); P.mat.push(0.55, -1); sk()
      }
      for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) { const u = o + k * 3 + a, w = o + k * 3 + (a + 1) % 3; P.idx.push(u, w, u + 3, w, w + 3, u + 3) }
    } else {
      if (/foot|shin/.test(bone)) continue
      const disc = head ? Math.hypot((az - 0.5) / 1.02, e + 0.05) : 9; if (disc < 0.66) continue
      const wing = /hand/.test(bone), tail = bone.startsWith('tail'); if (!tail) continue /* down everywhere else, like an owlet: the wings end in soft mittens */; if (r() > (wing || !head ? 0.85 : 0.65)) continue
      const m0 = mk.getX(i), L = (wing ? 0.088 : tail ? 0.09 : head ? 0.034 : m0 > 0.5 ? 0.042 : 0.05) * (0.85 + r() * 0.3), W = L * (wing || tail ? 0.34 : m0 > 0.5 ? 0.33 : 0.36), a0 = mk.getY(i), v = 0.92 + r() * 0.16
      const c0 = lerpC(lerpC(base, belly, m0), accent, a0).multiplyScalar(v), tip = m0 > 0.5 ? (r() < 0.3 ? lerpC(accent, belly, 0.55) : belly.clone().multiplyScalar(1.08)) : lerpC(base, belly, 0.25)
      for (let k = 0; k < 4; k++) for (const s of [-1, 0, 1]) {
        const t = k / 3, lift = 0.004 + (wing ? 0.003 : 0.008) * Math.sin(t * 1.9) + (s === 0 ? 0.004 : 0), w = W * lob[k] * s; q.set(x, y, z).addScaledVector(C, L * (t - 0.25) + (s && k === 3 ? -L * 0.12 : 0)).addScaledVector(N, lift).addScaledVector(S, w)
        P.pos.push(q.x, q.y, q.z); P.nor.push(N.x + S.x * s * 0.45 + C.x * 0.15, N.y + S.y * s * 0.45 + C.y * 0.15, N.z + S.z * s * 0.45 + C.z * 0.15); const c = k === 3 || (k === 2 && s) ? tip : s ? c0 : c0.clone().multiplyScalar(0.82); P.col.push(c.r, c.g, c.b); P.mat.push(0.75, -1); sk()
      }
      for (let k = 0; k < 3; k++) for (let a = 0; a < 2; a++) { const u = o + k * 3 + a; P.idx.push(u, u + 1, u + 3, u + 1, u + 4, u + 3) }
    }
  }
}
