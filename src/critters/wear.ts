import { withGrip } from './grip.ts'
import type { Persona } from './personas.ts'
import * as THREE from 'three'
import type { CritterLook } from '../core/types.ts'
import { items } from '../core/items.ts'
import { ball, at, tube, type Body, type Pieces } from './body.ts'
import { coat } from './garb.ts'
import type { FurUniforms } from './fur.ts'
import type { P3 } from './sdf.ts'
import { B } from './species.ts'

/** Everything a critter can put on. Unknown ids fall back to the first of their kind, so other streams can pass anything. */
export const WARDROBE = {
  hat: { felt: 'Reading hat', beret: 'Beret', newsboy: 'Newsboy cap', beanie: 'Wool hat', straw: 'Straw hat', flowers: 'Daisy crown', acorn: 'Acorn cap', nightcap: 'Nightcap' },
  scarf: { rust: 'Rust', moss: 'Moss', cream: 'Oatmeal', ink: 'Ink stripe', plum: 'Plum stripe', mustard: 'Mustard' },
  glasses: { round: 'Round', half: 'Half-moon', square: 'Tortoiseshell', monocle: 'Monocle', goggles: 'Snow goggles' },
  bag: { satchel: 'Satchel', pack: 'Rucksack', basket: 'Foraging basket' },
} as const
const SCARF: Record<string, [string, string]> = { rust: ['#b4552f', '#b4552f'], moss: ['#66753f', '#66753f'], cream: ['#e4d6ba', '#e4d6ba'], ink: ['#33465f', '#d9cdb2'], plum: ['#6e3a52', '#caa07a'], mustard: ['#cf9a35', '#cf9a35'] }
const MITTENS: Record<string, [string, string]> = { red: ['#b9402f', '#f1e6cf'], blue: ['#3f6286', '#f1e6cf'], green: ['#5d7a4a', '#efe0b8'], cream: ['#eadfc6', '#b9402f'], plum: ['#6e3a52', '#e9c79a'] }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (c: string) => new THREE.Color(c)
type Bone = Parameters<Pieces['add']>[2]
/** Skin through a grid of points: rows[i][j]. */
function loft(rows: THREE.Vector3[][], closedU: boolean, closedV: boolean) {
  const n = rows.length, m = rows[0].length, pos: number[] = [], uv: number[] = [], idx: number[] = [], N = closedU ? n + 1 : n, M = closedV ? m + 1 : m; let lu = 0
  for (let i = 0; i < N; i++) { let lv = 0; if (i) lu += rows[i % n][0].distanceTo(rows[i - 1][0]); for (let j = 0; j < M; j++) { const p = rows[i % n][j % m]; if (j) lv += p.distanceTo(rows[i % n][j - 1]); pos.push(p.x, p.y, p.z); uv.push(lu, lv); if (i && j) { const q = i * M + j; idx.push(q - M - 1, q - M, q, q - M - 1, q, q - 1) } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  const nn = g.attributes.normal; const weld = (a: number, b: number) => { const v = V(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize(); nn.setXYZ(a, v.x, v.y, v.z); nn.setXYZ(b, v.x, v.y, v.z) }
  if (closedU) for (let j = 0; j < M; j++) weld(j, (N - 1) * M + j); if (closedV) for (let i = 0; i < N; i++) weld(i * M, i * M + M - 1)
  return g
}
/** Surface of revolution from a profile of [radius, height], bent over the skull. */
function lathe(prof: [number, number][], n: number, f?: (a: number, r: number, h: number) => [number, number]) {
  const rows: THREE.Vector3[][] = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; rows.push(prof.map(([r, h]) => { const [R, H] = f ? f(a, r, h) : [r, h]; return V(Math.sin(a) * R, H, Math.cos(a) * R) })) } return loft(rows, true, false)
}
const smoothProf = (p: [number, number][], n = 22) => new THREE.SplineCurve(p.map(q => new THREE.Vector2(...q))).getPoints(n).map(q => [Math.max(0.0005, q.x), q.y] as [number, number])
const rbox = (w: number, h: number, d: number, r: number, bulge = 0) => { const g = new THREE.BoxGeometry(w, h, d, 10, 10, 6), p = g.attributes.position, q = V(0, 0, 0), c = V(0, 0, 0); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); c.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, q.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, q.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, q.z))); q.sub(c).normalize().multiplyScalar(r).add(c); const k = Math.cos(q.x / w * Math.PI) * Math.cos(q.y / h * Math.PI); q.z += Math.sign(q.z) * bulge * Math.max(0, k); p.setXYZ(i, q.x, q.y, q.z) } g.computeVertexNormals(); return g }
const strap = (pts: THREE.Vector3[], out: (p: THREE.Vector3) => THREE.Vector3, w: number, th: number, closed: boolean, n = 60) => { // flat band following points
  const c = new THREE.CatmullRomCurve3(pts, closed), rows: THREE.Vector3[][] = []
  for (let i = 0; i < (closed ? n : n + 1); i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), o = out(p).addScaledVector(t, -out(p).dot(t)).normalize(), s = V(0, 0, 0).crossVectors(t, o); rows.push(([[-1, 0], [-0.9, 1], [0.9, 1], [1, 0], [0.9, -0.3], [-0.9, -0.3]] as const).map(([a, b]) => p.clone().addScaledVector(s, a * w / 2).addScaledVector(o, b * th))) }
  return loft(rows, closed, true)
}

export function dress(b: Body, l: CritterLook, P: Pieces, glass: Pieces, who: Persona) {
  const d = b.def, t = b.torso, fl = 0.5 + l.fluff * 0.85, fluff = (d.skin === 'fur' ? 0.02 : d.skin === 'skin' ? 0.002 : 0.012) * fl
  const pick = <T extends object>(o: T, k: string) => (k in o ? k : Object.keys(o)[0]) as keyof T
  const ring = (c: P3, ux: P3, uz: P3, n: number, off: number) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, s = Math.sin(a), k = Math.cos(a), q: P3 = [ux[0] * s + uz[0] * k, ux[1] * s + uz[1] * k, ux[2] * s + uz[2] * k], e = t.exit(c, q); return V(e[0] + q[0] * off, e[1] + q[1] * off, e[2] + q[2] * off) })
  const neck: Bone = () => ({ bones: [B.chest, B.head, 0, 0], weights: [0.72, 0.28, 0, 0] })
  const trunk: Bone = (_x, y) => { const w = Math.max(0, Math.min(1, (y - 0.33) / 0.14)); return { bones: [B.chest, B.hips, 0, 0], weights: [w, 1 - w, 0, 0] } }

  coat(b, l, P)
  if (l.necklace) {
    const def = items.has(l.necklace) ? items.get(l.necklace) : null, gold = C('#e2b866'), gem = C(def?.color ?? '#5fb0a8')
    const pts = ring([0, 0.535, 0.01], [1, 0, 0], [0, -0.42, 0.91], 44, fluff * 1.1 + 0.006)
    P.add(tube(pts, 0.0045, 120, 5, true), gold, trunk, 0.28, 4); const f = pts[0]
    for (let i = 2; i < 44; i += 3) P.add(at(ball(0.0085, 1, 1, 1, 8), pts[i].x, pts[i].y, pts[i].z), gold, trunk, 0.25, 4)
    const g = new THREE.CylinderGeometry(0.021, 0.034, 0.012, 8, 1).toNonIndexed(), k = new THREE.ConeGeometry(0.034, 0.03, 8, 1).toNonIndexed(); k.rotateX(Math.PI); k.translate(0, -0.021, 0); g.computeVertexNormals(); k.computeVertexNormals()
    const y = f.y - 0.036, z = f.z + 0.02
    for (const q of [g, k]) { q.rotateX(Math.PI / 2); P.add(at(q, f.x, y, z + 0.006, -0.12), (_x, _y, _z, i) => gem.clone().multiplyScalar(0.7 + 0.75 * ((Math.floor(i / 3) * 7) % 5) / 4), B.chest, 0.06, 5) }
    P.add(at(new THREE.TorusGeometry(0.035, 0.0055, 10, 30), f.x, y, z + 0.002, -0.12), gold, B.chest, 0.25, 4); P.add(at(new THREE.TorusGeometry(0.009, 0.003, 8, 14), f.x, y + 0.042, z - 0.002), gold, B.chest, 0.25, 4)
  }
  if (l.scarf) {
    const [c1, c2] = (SCARF[l.scarf] ?? SCARF[/^#/.test(l.scarf) ? '' : 'rust'] ?? [l.scarf, l.scarf]).map(C), stripe = (q: number) => Math.sin(q * 62) > 0.25 ? c2 : c1, n = 56, m = 14
    for (const [y0, tip, R, H, tw] of [[0.538, -0.24, 0.019, 0.026, 0], [0.558, -0.14, 0.016, 0.022, 1.4]] as const) {
      const base = ring([0, y0, 0.004], [1, tw ? 0.05 : -0.04, 0], [0, tip, 0.98], n, fluff * 0.2 + R * 0.5)
      const rows = base.map((p, i) => { const a = i / n * Math.PI * 2, o = V(Math.sin(a), 0, Math.cos(a)), f = 1 + 0.14 * Math.sin(a * 5 + tw) + 0.08 * Math.sin(a * 11 + tw * 2); p.y -= 0.02 * Math.max(0, Math.cos(a - 0.35)) ** 2; return Array.from({ length: m }, (_, j) => { const q = j / m * Math.PI * 2, fold = 1 + 0.12 * Math.cos(q * 3 + a * 2); return p.clone().addScaledVector(o, Math.cos(q) * R * f * fold).add(V(0, Math.sin(q) * H * f * fold, 0)) }) })
      P.add(loft(rows, true, true), (x, _y, z) => stripe(Math.atan2(x, z) * 0.16), neck, 0.95, 1, 95)
    }
    const kn = t.exit([0, 0.53, 0.01], [0.42, -0.06, 0.9]), kx = kn[0], kz = kn[2] + fluff * 0.55 + 0.026
    P.add(at(ball(0.036, 1, 0.95, 0.75, 16), kx, 0.532, kz, 0, 0.35, 0.3), c1, B.chest, 0.95, 1, 7)
    for (const [dx, len, tilt] of [[-0.014, 0.1, -0.16], [0.03, 0.078, 0.3]] as const) {
      const rows: THREE.Vector3[][] = []; for (let i = 0; i <= 14; i++) { const q = i / 14, y = 0.528 - q * len, x = kx + dx * (0.4 + q) + tilt * q * len, w = 0.022 + 0.014 * q ** 0.6, e = t.exit([x * 0.4, y, 0], [x * 0.6, 0, 0.2].map((v, _, a) => v / Math.hypot(...a)) as unknown as P3), z = Math.max(e[2] + fluff * 0.75, kz - 0.012) + 0.03; rows.push(([[-1, 0], [-0.5, 0.7], [0.5, 0.7], [1, 0], [0.5, -0.6], [-0.5, -0.6]] as const).map(([a, c]) => V(x + a * w, y, z + c * 0.009 + 0.003 * Math.sin(q * 9 + a)))) }
      P.add(loft(rows, false, true), (_x, y) => stripe((0.56 - y) * 0.9), B.chest, 0.95, 1.25, 95)
      const e = rows[14]; for (let i = 0; i < 7; i++) { const u = i / 6, p = e[0].clone().lerp(e[3], u); P.add(tube([p, p.clone().add(V((u - 0.5) * 0.01, -0.016, 0.002)), p.clone().add(V((u - 0.5) * 0.016, -0.03, 0))], 0.0032, 4, 5), stripe((0.56 - p.y) * 0.9), B.chest, 0.95, 0.25) }
    }
  }
  if (l.bag) {
    const kind = pick(WARDROBE.bag, l.bag), hide = C('#a86d3c'), dark = C('#5b341f'), brass = C('#d6a956'), out = (p: THREE.Vector3) => V(p.x, 0, p.z)
    if (kind === 'satchel') {
      const u = V(-0.235, 0.27, 0).normalize(), pts = ring([0.02, 0.425, 0], [u.x, u.y, u.z], [0, 0, 1], 40, fluff * 0.75 + 0.003)
      P.add(strap(pts, p => V(p.x - 0.02, (p.y - 0.425) * 0.4, p.z), 0.026, 0.006, true, 90), hide, trunk, 0.6, 6, 60)
      const e = t.exit([0, 0.27, 0.0], [0.94, 0, 0.33]), x = e[0] + fluff * 0.6 + 0.02, z = e[2]; const bg = (g: THREE.BufferGeometry, x0: number, y0: number, z0: number, c: THREE.Color, r = 0.6, w = 6) => { g.translate(x0, y0, z0); g.rotateY(1.22); g.translate(x, 0.262, z); P.add(g, c, B.hips, r, w, 9) }
      bg(rbox(0.15, 0.115, 0.05, 0.018, 0.012), 0, 0, 0, hide); bg(rbox(0.156, 0.075, 0.03, 0.013, 0.012), 0, 0.026, 0.022, C('#a0673c')); bg(rbox(0.018, 0.07, 0.01, 0.004), 0, 0.0, 0.047, dark); bg(rbox(0.026, 0.022, 0.012, 0.005), 0, -0.012, 0.05, brass, 0.3, 4)
    } else {
      const e = t.exit([0, 0.45, 0], [0, 0, -1]), z = e[2] - fluff - 0.055, y = 0.43, wick = kind === 'basket', body = wick ? C('#c59a5c') : C('#7d6a46')
      for (const s of [1, -1]) P.add(strap([[0.55, 0.45, -0.9], [0.6, 0.55, -0.25], [0.66, 0.6, 0.3], [0.72, 0.555, 0.66], [0.8, 0.49, 0.62], [0.88, 0.45, 0.4], [0.95, 0.435, 0.1], [0.88, 0.42, -0.35], [0.5, 0.39, -0.9]].map(([x, y, z]) => { const e = t.exit([0, y - 0.03, 0], [s * x, 0.12, z].map((v, _, a) => v / Math.hypot(...a)) as unknown as P3), k = 1 + (fluff * 0.5 + 0.003) / Math.hypot(e[0], e[2]); return V(e[0] * k, e[1] + (y > 0.54 ? fluff * 0.5 : 0), e[2] * k) }), p => V(p.x, Math.max(0, p.y - 0.5) * 1.6, p.z), 0.024, 0.006, true, 60), hide, trunk, 0.6, 6, 60)
      if (wick) {
        const pr: [number, number][] = [[0.001, -0.1], [0.07, -0.1], [0.088, -0.06], [0.1, 0.02], [0.108, 0.075], [0.115, 0.08], [0.108, 0.086], [0.1, 0.075], [0.09, 0.05], [0.001, 0.045]]
        const g = lathe(smoothProf(pr, 34), 40, (a, r, h) => [r * (1 + 0.012 * Math.sin(a * 20)), h]); g.scale(1.12, 1, 0.68); P.add(at(g, 0, y, z), body, B.chest, 0.8, 3, 60)
        for (const [a, q, r, c] of [[-0.05, 0.06, 0.034, '#b5432e'], [0.02, 0.07, 0.038, '#c98a3a'], [0.065, 0.058, 0.03, '#8a3a4a'], [-0.01, 0.062, 0.03, '#7d8f4a']] as const) P.add(at(ball(r, 1, 0.92, 1, 14), a, y + q, z + (a > 0 ? 0.015 : -0.01)), C(c), B.chest, 0.4)
      } else {
        const g = (q: THREE.BufferGeometry, x0: number, y0: number, z0: number, c: THREE.Color, r = 0.85, w = 2) => P.add(at(q, x0, y + y0, z + z0), c, B.chest, r, w, 14)
        g(rbox(0.21, 0.2, 0.095, 0.034, 0.014), 0, 0, 0, body); g(rbox(0.216, 0.105, 0.1, 0.034, 0.016), 0, 0.06, -0.006, C('#93804f')); g(rbox(0.12, 0.075, 0.035, 0.014, 0.008), 0, -0.05, -0.058, C('#93804f'))
        for (const s of [1, -1]) { g(rbox(0.017, 0.13, 0.01, 0.004), s * 0.055, 0.005, -0.068, hide, 0.6, 6); g(rbox(0.024, 0.02, 0.012, 0.005), s * 0.055, -0.01, -0.073, brass, 0.3, 4) }
        const roll = new THREE.CylinderGeometry(0.037, 0.037, 0.24, 22, 8); roll.rotateZ(Math.PI / 2); g(roll, 0, 0.128, -0.005, C('#a9593c'), 0.95, 2); for (const s of [1, -1]) { const q = new THREE.TorusGeometry(0.039, 0.0055, 8, 24); q.rotateY(Math.PI / 2); g(q, s * 0.07, 0.128, -0.005, hide, 0.6, 6) }
      }
      void out
    }
  }
  if (l.mittens) for (const s of [1, -1]) { // knitted, with a thumb and a pale cuff
    const c = C(/^#/.test(l.mittens) ? l.mittens : MITTENS[l.mittens]?.[0] ?? MITTENS.red[0]), c2 = C(MITTENS[l.mittens]?.[1] ?? '#f1e6cf'), h = d.rest[s > 0 ? 'handL' : 'handR'], q = d.parts.find(p => p.bone === (s > 0 ? B.handL : B.handR)), r = q ? (q.r as readonly number[])[0] : 0.05, bone = s > 0 ? B.handL : B.handR, e = q?.a ?? h
    P.add(at(ball(r * 1.22, 1, 1.12, 1.02, 20), e[0], e[1], e[2]), (_x, y) => Math.abs(y - e[1] - r * 0.2) < r * 0.17 ? c2 : c, bone, 0.97, 1, 80); P.add(at(ball(r * 0.52, 0.85, 1.25, 0.9, 12), e[0] - s * r * 0.35, e[1] + r * 0.1, e[2] + r * 1.05), c, bone, 0.97, 1, 80)
    const f = d.rest[s > 0 ? 'foreL' : 'foreR'], dir = V(f[0] - h[0], f[1] - h[1], f[2] - h[2]).normalize(), g = new THREE.TorusGeometry(r * 0.92, r * 0.3, 10, 24); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir)); P.add(at(g, e[0] + dir.x * r * 1.05, e[1] + dir.y * r * 1.05, e[2] + dir.z * r * 1.05), c2, bone, 0.98, 1, 80)
  }
  if (l.glasses === 'goggles' && b.eyes.length) { // pushed up on the brow, or over the hat: nobody hides these eyes
    const hc = d.hc, eye = b.eyes[0], lift = Math.atan2(eye.p.y - hc[1], eye.p.z - hc[2]), hat = l.hat && l.hat !== 'flowers' ? 0.034 : 0, e0 = lift + eye.r * 6.4 + (hat || d.id === 'frog' ? 0.1 : d.id === 'bunny' ? 0.16 : 0.06), on = (a: number, e: number, off: number) => { const q: P3 = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], p = b.field.exit(hc, q); return V(p[0] + q[0] * off, p[1] + q[1] * off, p[2] + q[2] * off) }
    const w = 0.6, hgt = 0.2, shape = (u: number, v: number): [number, number] => { const k = Math.abs(u) ** 5; return [u * w, e0 + v * hgt * (1 - 0.35 * k) - (v < 0 ? 0.055 * Math.exp(-((u / 0.16) ** 2)) * v * -1 * -1 : 0)] }, base = fluff + hat + 0.012
    const rows: THREE.Vector3[][] = []; for (let i = 0; i <= 26; i++) { const u = i / 13 - 1, row: THREE.Vector3[] = []; for (let j = 0; j <= 10; j++) { const v = j / 5 - 1, edge = (1 - Math.abs(u) ** 6) * (1 - Math.abs(v) ** 4), [a, e] = shape(u, v * Math.sqrt(Math.max(0.0, 1 - Math.abs(u) ** 7))); row.push(on(a, e, base + 0.024 * edge)) } rows.push(row) }
    P.add(loft(rows, false, false), (_x, y) => C('#f0a24a').lerp(C('#c4567e'), Math.max(0, Math.min(1, (y - on(0, e0, 0).y) / 0.09 + 0.5))), B.head, 0.12, 5)
    const rim: THREE.Vector3[] = []; for (let i = 0; i < 56; i++) { const q = i / 56 * Math.PI * 2, c = Math.cos(q), s = Math.sin(q), k = (Math.abs(c) ** 4.5 + Math.abs(s) ** 4.5) ** (1 / 4.5), [a, e] = shape(c / k, s / k); rim.push(on(a, e, base + 0.004)) } P.add(tube(rim, 0.0125, 90, 8, true), C('#f3ead6'), B.head, 0.7)
    const band = [1, -1].map(s => Array.from({ length: 12 }, (_, i) => { const u = i / 11, a = w + (Math.PI - w) * u; return on(s * a, e0 * (1 - u * 0.55), fluff * 0.6 + hat * 0.9 + 0.008) })); P.add(strap([...band[0], ...band[1].slice(0, -1).reverse()], p => V(p.x - hc[0], p.y - hc[1], p.z - hc[2]), 0.024, 0.006, false, 80), C('#46536b'), B.head, 0.85, 2, 60)
  } else if (l.glasses && b.eyes.length) {
    P.fine = true
    const kind = pick(WARDROBE.glasses, l.glasses), up0 = kind === 'monocle' || kind === 'half' && b.def.nose.kind === 'beak' /* worn on a cord, against the chest: nothing may ring these eyes */, frame = kind === 'square' ? C('#5a3118') : C('#c99a4c'), w = kind === 'square' ? 0 : 4, r = kind === 'square' ? 0.0058 : 0.0034, ends: THREE.Vector3[] = [], inner: THREE.Vector3[] = []
    if (up0) for (const x of kind === 'monocle' ? [-0.075] : [0.041, -0.041]) {
      const q = t.exit([x, 0.395, 0], [0, 0, 1]), z = q[2] + fluff * 0.8 + 0.016, R = kind === 'monocle' ? 0.04 : 0.035, top = t.exit([x * 1.5, 0.53, 0], [0, 0, 1])[2] + fluff + 0.012
      P.add(tube(Array.from({ length: 32 }, (_, k) => V(x + Math.sin(k / 32 * Math.PI * 2) * R, 0.395 + Math.cos(k / 32 * Math.PI * 2) * R * (kind === 'half' ? 0.8 : 1), z)), 0.0055, 32, 6, true), frame, B.chest, 0.3, 4)
      P.add(tube([V(x, 0.395 + R * (kind === 'half' ? 0.8 : 1), z), V(x * 1.25, 0.47, (z + top) / 2 + 0.008), V(x * 1.5, 0.535, top)], 0.0028, 14, 5), frame, B.chest, 0.4, 4)
      if (x === 0.041) P.add(tube([V(0.008, 0.4, z), V(0, 0.407, z + 0.004), V(-0.008, 0.4, z)], 0.0045, 8, 5), frame, B.chest, 0.3, 4)
    } else b.eyes.forEach((e, i) => {
      const s = i ? -1 : 1
      const n = e.n.clone().lerp(V(0, 0, 1), 0.45).normalize(), rt = V(0, 1, 0).cross(n).normalize(), up = n.clone().cross(rt), R = e.r * (kind === 'half' ? 1.3 : 1.3), c = e.p.clone().addScaledVector(n, e.r * 0.6 + 0.02).addScaledVector(up, kind === 'half' ? -e.r * 0.06 : 0.004)
      const pt = (a: number) => { let x = Math.cos(a), y = Math.sin(a); if (kind === 'square') { const k = (Math.abs(x) ** 4 + Math.abs(y) ** 4) ** 0.25; x = x / k * 0.97; y = y / k * 0.84 + 0.05 * x * s } if (kind === 'half') y = y > 0 ? y * 0.16 : y * 0.85; return c.clone().addScaledVector(rt, x * R).addScaledVector(up, y * R) }
      const pts = Array.from({ length: 40 }, (_, k) => pt(k / 40 * Math.PI * 2)); P.add(kind === 'half' ? tube(Array.from({ length: 24 }, (_, k) => pt(Math.PI * (1 + k / 23))), r, 30, 5) /* only a rim under the eye: nothing crosses it */ : tube(pts, r, 40, 5, true), frame, B.head, kind === 'square' ? 0.25 : 0.3, w)
      const g = new THREE.BufferGeometry().setFromPoints([c.clone().addScaledVector(n, 0.004), ...pts]); g.setIndex(pts.flatMap((_, k) => [0, k + 1, (k + 1) % 40 + 1])); g.computeVertexNormals(); glass.add(g, '#ffffff', B.head)
      ends.push(pt(s > 0 ? 0.25 : Math.PI - 0.25)); inner.push(pt(s > 0 ? Math.PI - 0.35 : 0.35))
    })
    if (!up0) {
      const m = inner[0].clone().add(inner[1]).multiplyScalar(0.5); m.y += 0.012; m.z = Math.max(m.z, (b.field.ray([0, m.y, 0.8], [0, 0, -1])?.p[2] ?? -1) + 0.022) /* between a frog's eyes there is nothing but air */; P.add(tube([inner[0], m, inner[1]], r, 14, 6), frame, B.head, 0.3, w)
      ends.forEach((e, i) => { const s = i ? -1 : 1, pts = [e]; for (const z of [0.09, 0.02, -0.04]) { const q = b.field.ray([s * 0.7, e.y + 0.012, z], [-s, 0, 0]); if (q && Math.abs(q.p[0]) < Math.abs(pts[pts.length - 1].x) + (pts.length < 2 ? 0.04 : 0.03) /* the arm slips behind a big ear, never onto it */) pts.push(V(q.p[0] + s * (0.004 + fluff * 0.15), e.y + 0.012 - (z < 0 ? 0.014 : 0), z)) } if (pts.length > 1) P.add(tube(pts, r * 0.9, 24, 6), frame, B.head, 0.3, w) })
    }
    P.fine = false
  }
  if (l.hat) {
    const kind = pick(WARDROBE.hat, l.hat), hc = d.hc, k = d.id === 'frog' ? 0.9 : d.id === 'deer' ? (who.lashes ? 0.9 : 0.72) : d.id === 'bunny' ? 1.08 : d.id === 'hedgehog' ? 1.3 : 1.18, top = b.field.exit(hc, [0, 1, 0])[1] + (d.id === 'hedgehog' ? 0.012 : d.id === 'frog' ? 0.03 : d.id === 'bunny' ? 0.016 : l.hat === 'flowers' ? (who.lashes ? 0.012 : -0.01) : -0.014), o = V(0, top, d.id === 'frog' ? -0.1 : -0.022), pitch = -0.16
    const put = (g: THREE.BufferGeometry, c: Parameters<Pieces['add']>[1], rough = 0.95, weave = 0, uvs = 60, rz = 0) => { g.scale(k, k, k); g.rotateZ(rz); g.rotateX(pitch); g.translate(o.x, o.y, o.z); P.add(g, c, B.head, rough, weave, uvs) }
    const sag = (r: number) => -r * r * 1.15
    if (kind === 'felt' || kind === 'straw') {
      const st = kind === 'straw', R = st ? 0.215 : 0.18, c = C(who.hat ?? (st ? '#dcb873' : '#7d8a63')), band = C(who.band ?? (st ? '#9c4a3a' : '#33291f'))
      const pr: [number, number][] = st ? [[0.0005, 0.088], [0.05, 0.09], [0.088, 0.078], [0.108, 0.045], [0.114, 0.005], [0.13, -0.005], [0.17, -0.004], [R, 0.004], [R + 0.003, -0.001], [R, -0.007], [0.15, -0.016], [0.11, -0.022]] : [[0.0005, 0.088], [0.04, 0.094], [0.074, 0.103], [0.092, 0.08], [0.104, 0.03], [0.109, 0.002], [0.125, -0.006], [0.155, 0.0], [R, 0.012], [R + 0.003, 0.007], [R, 0.002], [0.14, -0.014], [0.105, -0.022]]
      put(lathe(smoothProf(pr, 60), 64, (a, r, h) => [r * (1 + (r > 0.12 ? 0.02 * Math.sin(a * 3 + 1) : 0)), h + sag(Math.min(r, 0.2)) * (st ? 0.8 : 0.6) - (st ? 0 : 0.016 * Math.exp(-((r / 0.05) ** 2)) + 0.02 * Math.max(0, Math.cos(a)) * (r > 0.13 ? 1 : 0) * (r - 0.12) / 0.06)]), st ? (_x, y) => c.clone().multiplyScalar(0.92 + 0.16 * Math.sin(y * 300)) : c, st ? 0.75 : 0.98, st ? 3 : 2, st ? 70 : 90)
      put(lathe([[0.108, -0.02], [0.1175, -0.018], [0.117, 0.004], [0.1115, 0.02], [0.104, 0.02]], 64, (_a, r, h) => [r, h]), band, 0.6, 0)
      if (!st) for (const [q, c2, L] of [[-0.35, '#e9dcc0', 0.13], [-0.52, '#b0603a', 0.1]] as const) { const rows: THREE.Vector3[][] = []; for (let i = 0; i <= 10; i++) { const u = i / 10, w = 0.013 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) ** 0.7; const p = V(0.112 + Math.sin(u * 1.2) * 0.02 - q * 0.0, 0.0 + u * L, 0.02 + q * L * u - u * u * 0.03); rows.push([p.clone().add(V(0.002, 0, -w)), p.clone().add(V(0.006, 0, 0)), p.clone().add(V(0.002, 0, w)), p.clone()]) } put(loft(rows, false, true), C(c2), 0.8) }
      else for (let i = 0; i < 3; i++) flower(put, V(0.085 - i * 0.032, 0.004, 0.083 + i * 0.022), V(0.6 - i * 0.25, 0.3, 0.75), ['#f2e6cc', '#e2a5a0', '#f2e6cc'][i], 0.022)
    } else if (kind === 'beret' || kind === 'newsboy') {
      const nb = kind === 'newsboy', c = C(who.hat ?? (nb ? '#8a755c' : '#a8404a')), c2 = who.hat ? c.clone().multiplyScalar(1.3) : C('#b39e80'), pr: [number, number][] = [[0.0005, 0.05], [0.07, 0.054], [0.13, 0.038], [0.158, 0.008], [0.145, -0.014], [0.118, -0.018], [0.112, -0.026], [0.106, -0.026]]
      put(lathe(smoothProf(pr, 40), 56, (a, r, h) => { const f = nb ? 1 - 0.035 * Math.abs(Math.cos(a * 4)) : 1 + 0.03 * Math.sin(a * 4 + 0.6); return [r * f, h + sag(r) * 0.7 + 0.014 * Math.sin(a + (nb ? 1.57 : 0.5)) * r / 0.15 * (nb ? -1 : 1)] }), nb ? (x, y, z) => (Math.sin(x * 190) * Math.sin(z * 190 + y * 90) > 0.55 ? c2 : c) : c, 0.98, 2, 100, nb ? 0 : -0.16)
      if (nb) { const rows: THREE.Vector3[][] = []; for (let i = 0; i <= 20; i++) { const a = (i / 20 - 0.5) * 2, r = 0.055 * Math.sqrt(Math.max(0, 1 - a * a)); rows.push([0, 0.5, 1, 1, 0.5, 0].map((u, j) => V(Math.sin(a * 0.95) * (0.115 + r * u * 0.5), -0.024 - u * 0.022 * (1 - a * a) - 0.02 * a * a + (j > 2 ? -0.006 : 0), Math.cos(a * 0.95) * 0.112 + r * u))) } put(loft(rows, false, true), c, 0.98, 2, 100); put(at(ball(0.011, 1, 0.6, 1, 10), 0, 0.052, 0), c) }
      else put(tube([V(0, 0.048, 0), V(0.002, 0.06, 0), V(0.008, 0.072, 0.002)], 0.004, 6, 6), c, 0.98, 0, 1, -0.16)
    } else if (kind === 'beanie') {
      const c = C(who.hat ?? '#b98a3c'), c2 = C('#efe3c8'), cb = who.band ? C(who.band) : c2, pr: [number, number][] = [[0.0005, 0.076], [0.05, 0.072], [0.1, 0.046], [0.132, 0.0], [0.142, -0.04]]
      put(lathe(smoothProf(pr, 26), 64, (a, r, h) => [r * (1 + 0.012 * Math.abs(Math.sin(a * 16))), h]), (_x, _y, _z) => c, 0.98, 1, 85); put(lathe(smoothProf([[0.134, -0.012], [0.153, -0.02], [0.157, -0.044], [0.148, -0.062], [0.134, -0.056]], 16), 72, (a, r, h) => [r * (1 + 0.022 * Math.abs(Math.sin(a * 18))), h]), cb, 0.98, 1, 85)
      const pom = new THREE.SphereGeometry(0.036, 26, 20), p = pom.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + 0.16 * (((i * 7919) % 97) / 97 - 0.4); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f) } put(at(pom, 0, 0.098, 0), c2, 1)
    } else if (kind === 'nightcap') { // long, soft, falling to one side, with a star at the end
      const c = C(who.hat ?? '#46558c'), c2 = C(who.band ?? '#f0e2b8'), mid = [V(0, -0.03, 0), V(0, 0.05, 0), V(0.03, 0.12, -0.01), V(0.1, 0.15, -0.02), V(0.175, 0.105, -0.01), V(0.215, 0.02, 0.01)]
      put(tube(mid, q => 0.142 * (1 - q) ** 0.75 + 0.012, 26, 26), (x, y) => Math.floor((x * 0.9 + y) * 26 + 100) % 2 ? c : c.clone().lerp(c2, 0.28), 0.98, 1, 85); put(lathe(smoothProf([[0.134, -0.012], [0.155, -0.02], [0.16, -0.044], [0.15, -0.064], [0.134, -0.056]], 14), 56, (a, r, h) => [r * (1 + 0.018 * Math.abs(Math.sin(a * 14))), h]), c2, 0.98, 1, 85)
      const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.02 : 0.042; st[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r) } put(at(new THREE.ExtrudeGeometry(st, { depth: 0.008, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 }), 0.218, -0.03, 0.03), C('#f2cf6a'), 0.6)
    } else if (kind === 'acorn') {
      const c = C('#7d5836'); put(lathe(smoothProf([[0.0005, 0.07], [0.06, 0.062], [0.11, 0.03], [0.134, -0.014], [0.132, -0.034], [0.118, -0.034]], 34), 60, (a, r, h) => { const n = Math.sin(a * 15 + h * 150) * Math.sin(a * 15 - h * 150); return [r * (1 + 0.035 * n), h + 0.004 * n] }), (x, y, z) => c.clone().multiplyScalar(0.8 + 0.35 * Math.abs(Math.sin(Math.atan2(x, z) * 15 + y * 150))), 0.85); put(tube([V(0, 0.06, 0), V(0.004, 0.09, 0), V(0.018, 0.115, 0.004)], u => 0.011 * (1 - 0.35 * u), 8, 8), C('#5c3f26'), 0.85)
    } else { // daisies
      const n = 11, vine: THREE.Vector3[] = []; for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; vine.push(V(Math.sin(a) * 0.137, sag(0.137) + 0.008 * Math.sin(a * 6), Math.cos(a) * 0.137)) } put(tube(vine, 0.006, 90, 6, true), C('#6d8544'), 0.8)
      if (who.lashes) for (let i = 0; i < 13; i++) { // a full garland, the largest bloom in front
        const a = i / 13 * Math.PI * 2, f = Math.max(0, Math.cos(a)), r = 0.046 + 0.026 * f * f - (i % 2) * 0.007, y = sag(0.137) + 0.014 + (i % 2) * 0.008
        flower(put, V(Math.sin(a) * 0.142, y, Math.cos(a) * 0.142), V(Math.sin(a), 0.55, Math.cos(a)), i ? ['#f8f1e0', '#b9a2e0', '#f0a9b4', '#b9a2e0'][i % 4] : '#c93a66', r); const lf = ball(0.036, 0.4, 0.12, 1, 8); lf.rotateY(a + 1.1); put(at(lf, Math.sin(a + 0.24) * 0.15, y - 0.012, Math.cos(a + 0.24) * 0.15), C('#5f8a4a'), 0.7) }
      else for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, h = V(Math.sin(a), 0.75, Math.cos(a)); flower(put, V(Math.sin(a) * 0.14, sag(0.137) + 0.008, Math.cos(a) * 0.14), h, i % 4 === 1 ? '#e6a7a0' : i % 4 === 3 ? '#b7a3d0' : '#f8f1e0', 0.03 - (i % 3) * 0.004); const lf = ball(0.022, 0.45, 0.12, 1, 8); lf.rotateY(a + 1.2); put(at(lf, Math.sin(a + 0.27) * 0.142, sag(0.137), Math.cos(a + 0.27) * 0.142), C('#7c9a4e'), 0.7) }
    }
  }
}
function flower(put: (g: THREE.BufferGeometry, c: Parameters<Pieces['add']>[1], r?: number) => void, p: THREE.Vector3, n: THREE.Vector3, c: string, r: number) {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n.clone().normalize()), col = C(c), pet: THREE.Vector3[][] = []
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, rows: THREE.Vector3[][] = []; for (let k = 0; k <= 4; k++) { const u = k / 4, w = r * 0.25 * Math.sin(Math.PI * (0.15 + u * 0.75)); rows.push([-1, 0, 1].map(s => V(Math.sin(a) * r * u + Math.cos(a) * w * s, r * (0.2 * u - 0.28 * u * u) + (s ? r * 0.05 : 0) + (i % 2) * r * 0.05, Math.cos(a) * r * u - Math.sin(a) * w * s).applyQuaternion(q).add(p))) } put(loft(rows, false, false), (_x, _y, _z, j) => col.clone().multiplyScalar(0.82 + 0.05 * Math.floor(j / 3)), 0.7); pet.push(rows[0]) }
  const b = ball(r * 0.3, 1, 0.6, 1, 10); b.translate(0, r * 0.1, 0); b.applyQuaternion(q); b.translate(p.x, p.y, p.z); put(b, C('#d9a233'), 0.9)
}

/** Cloth, metal, horn and quills: vertex colour plus a small procedural weave with real relief. */
export function wearMaterial(u: FurUniforms) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })
  m.onBeforeCompile = s => { s.uniforms.uHat = u.uHat; s.uniforms.uPuff = u.uPuff; s.uniforms.uWind = u.uWind; s.uniforms.uGrip = u.uGrip; s.uniforms.uPaw = u.uPaw; s.vertexShader = withGrip(s.vertexShader)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uHat; uniform vec2 uWind; uniform float uPuff; attribute vec2 aMat; varying vec2 vMat; varying vec2 vSt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat; vSt = uv; if (uHat.y > .1 && uHat.y < .165 && aMat.y < -.5) transformed.y = min(transformed.y, uHat.x - .012 + .1 * smoothstep(.24, .3, length(position.xz)));\nif (aMat.y > 6.5) transformed += vec3(position.x * .25, .105, .06) * uPuff * uv.y * uv.y;\nif (fract(aMat.y) > .2 && aMat.y > 0. && uWind.y > .002) { float d = max(0., .528 - position.y), k = smoothstep(.0, .55, uWind.y); vec3 w = vec3(.02 + .15 * smoothstep(0., .07, d) + d * .5, .018 + d * .12 + sin(uWind.x * 13. - d * 38.) * .22 * d, -.02 - d * 1.75 + .1 * smoothstep(0., .05, d)); transformed = mix(transformed, vec3(position.x + w.x, .528 + w.y + (position.x - .08) * .35, position.z + w.z), k); }') // quills lie flat under a brim
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      varying vec2 vMat; varying vec2 vSt;
      float weave(vec2 p, float k){
        if (k < 1.5) { vec2 q = vec2(p.x, p.y + abs(fract(p.x) - .5) * 1.1); vec2 f = fract(q) - .5; return 1. - smoothstep(.1, .52, abs(f.y)) * .8 - smoothstep(.3, .5, abs(fract(p.x) - .5)) * .5; } // knit
        if (k < 2.5) { float a = sin(p.x * 6.283) , b = sin(p.y * 6.283); return .5 + .25 * a * step(0., b) + .25 * b * step(0., -a) ; } // tweed
        if (k < 3.5) { vec2 f = fract(p) - .5; float o = mod(floor(p.x) + floor(p.y), 2.); return 1. - smoothstep(.15, .5, abs(o > .5 ? f.x : f.y)) * .8; } // straw
        return .5; }
      float hsh(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float wk = vMat.y, wh = .5, wf = 0.; if (wk > .5 && wk < 3.5) { wf = smoothstep(.75, .25, max(fwidth(vSt.x), fwidth(vSt.y))); wh = mix(.62, weave(vSt, wk), wf); diffuseColor.rgb *= .55 + .72 * wh; if (wk > 1.5 && wk < 2.5) diffuseColor.rgb *= .88 + .24 * hsh(floor(vSt)); }
        if (wk > 6.5) { float lk = floor(vSt.x * 7.); if (vSt.y > .74 + .26 * hsh(vec2(lk, 3.))) discard; float st = hsh(vec2(floor(vSt.x * 21.), 1.)); wf = 0.; diffuseColor.rgb *= mix(1., .78 + .44 * st, smoothstep(.5, .15, fwidth(vSt.x * 21.))); } else if (wk > 5.5) { wh = hsh(floor(vSt * 3.)); diffuseColor.rgb *= .9 + .14 * wh; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMat.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y > 3.5 && vMat.y < 4.5 ? .35 : 0.;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (vMat.y < -.5) normal = normalize(vNormal);')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        if (wf > 0.) { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition); float hx = dFdx(wh), hy = dFdy(wh); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (hx * r1 + hy * r2); normal = normalize(abs(dt) * normal - gr * .0016 * wf); }`)
      .replace('#include <opaque_fragment>', /* glsl */`
        if (vMat.y > 3.5 && vMat.y < 5.5) { float nv = saturate(dot(normal, normalize(vViewPosition))); vec3 amb = reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(.05)); vec3 r = reflect(-normalize(vViewPosition), normal); float sky = smoothstep(-.1, .9, r.y); outgoingLight += diffuseColor.rgb * amb * (sky * .9 + pow(1. - nv, 3.)) + (vMat.y > 4.5 ? diffuseColor.rgb * .5 * smoothstep(.2, .9, fract(nv * 5.)) : vec3(0.)); }
        #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'critter-wear7'; return m
}
