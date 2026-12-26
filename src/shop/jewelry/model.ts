import * as THREE from 'three'
import { studioEnv } from '../painted.ts'
import { necks, type Line } from './forms/neck.ts'
import { wrists } from './forms/wrist.ts'
import { pins } from './forms/pin.ts'
import { hairs } from './forms/hair.ts'
import { belts, clasps } from './forms/belt.ts'
import { cuffs } from './forms/ear2.ts'
import { crowns } from './forms/crown.ts'
import { locks } from './forms/lock.ts'
import { rings } from './forms/ring.ts'
import { ears } from './forms/ear.ts'
import type { Hole } from './check.ts'
import { cutOf, hash, type Form, type Gem, type Piece } from './spec.ts'
import { Smith, V, WOOD, at, circle, jewelLightOverride, jewelTick, metalMaterial, type Stone } from './smith.ts'
export { studioEnv, metalMaterial, jewelTick, jewelLightOverride }

const cache = new Map<string, THREE.Object3D>()
/** A new object for a piece. ~1 unit on its longest side, origin at bottom centre, face to +z. Geometry is shared between copies. */
export function buildPiece(p: Piece, /** what hangs is a thing of its own, for swing.ts */ alive = false): THREE.Object3D {
  const key = JSON.stringify(p) + (alive ? '~' : ''); let o = cache.get(key)
  if (!o) { o = make(p, alive); o.userData.like = `jw ${p.form} ${p.design ?? ''}`; o.userData.front = true; cache.set(key, o); if (cache.size > 80) cache.delete(cache.keys().next().value!) }
  return o.clone()
}
/** While a piece is built to be worn: 'all', or the one earring. Its own small display chain is left off and it keeps its drawing's size. */
let body: '' | 'all' | 'L' | 'R' = ''
/** the neck a necklace is being made for */ let line: Line | undefined
export function buildWorn(p: Piece, part: 'all' | 'L' | 'R' = 'all', round?: Line) { return partsWorn(p, part, round)() }
/** worn things of which the drops are seen to swing */
export const SWAYS = new Set(['hairpin.sway', 'hairpin.blossom', 'hairpin.flutter', 'hairpin.bodkin'])
/** The first half of the work; what it gives back does the second. */
export function partsWorn(p: Piece, part: 'all' | 'L' | 'R' = 'all', round?: Line) { body = part; line = round; try { const s = forge(p); return () => { const o = s.done(p.quality, true, SWAYS.has(`${p.form}.${p.design}`)); if (p.design && p.form === 'earrings') o.userData.lobe = s.lobe.toArray(); return o } } finally { line = undefined; body = '' } }
/** Silk that flatters each stone. */
const THREAD: Record<Gem, string> = { quartz: '#2c7f78', amber: '#8a1f2b', amethyst: '#c79a2c', aquamarine: '#c8382f', emerald: '#c8262d', moonstone: '#28508f', sunopal: '#1f6f73', jade: '#c1272d', pearl: '#2b3a55', seaglass: '#c8382f', carnelian: '#1f6f73', malachite: '#c79a2c' }
const make = (p: Piece, alive: boolean) => forge(p).done(p.quality, !!body, alive)
/** Every part of a piece, before it is melted together. */
export function forge(p: Piece) {
  const stones: Stone[] = p.stones.map((g, i) => ({ g, cut: cutOf(p, i) })), s = new Smith(p.metal, p.setting, p.finish ?? 'bright', THREAD[p.stones[0]]), [a, b, c] = stones, n = stones.length, d = p.detail, F = V(0, 0, 1), side = hash(key(p)) % 2 ? 1 : -1
  s.worn = !!body; s.far = !!body && !!p.design
  if (p.design && p.form === 'earrings') { ears(s, p, stones, body); return s }
  if (p.design && p.form === 'ring') { rings(s, p, stones); return s }
  if (p.design && p.form === 'pendant') { necks(s, p, stones, line); return s }
  if (p.design && p.form === 'brooch') { pins(s, p, stones); return s }
  if (p.design && p.form === 'hairpin') { hairs(s, p, stones); return s }
  if (p.design && p.form === 'circlet') { crowns(s, p, stones); return s }
  if (p.design && p.form === 'lock') { locks(s, p, stones, line); return s }
  if (p.form === 'cuff') { cuffs(s, p, stones); return s }
  if (p.form === 'clasp') { clasps(s, p, stones); return s }
  if (p.form === 'belt') { belts(s, p, stones); return s }
  if (p.design && (p.form === 'bracelet' || p.form === 'anklet' || p.form === 'tail')) { wrists(s, p, stones); return s }
  const up = Math.PI / 2, down = -Math.PI / 2, sides = [0, Math.PI]
  /** an ornament growing out of the setting at angle `t`, from the end of its stub */
  const grow = (e: THREE.Vector3, L: number, t: number, r: number) => s.grow(d, e, L, t, r)
  if (p.form === 'ring') {
    const R = 0.36, top = (t: number) => p.metal === 'grass' ? R + 0.04 : R - 0.03 + 0.07 * (0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t))) - 0.004
    if (p.metal === 'grass') s.wire(circle(40, t => V(Math.cos(t) * R, Math.sin(t) * R, 0)), 0.042, { closed: true })
    else {
      // a comfortable band: rounded outside, wider at the shoulders
      const g = new THREE.TorusGeometry(R, 0.04, 12, 72), q = g.attributes.position
      for (let i = 0; i < q.count; i++) { const an = Math.atan2(q.getY(i), q.getX(i)), top = Math.max(0, Math.sin(an)), k = 1.25 + top * top * (n > 1 ? 0.9 : 0.35); const thin = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(an)), rr = Math.hypot(q.getX(i), q.getY(i)), n2 = R - 0.03 + (rr - R + 0.03) * thin; q.setXYZ(i, q.getX(i) / rr * n2, q.getY(i) / rr * n2, q.getZ(i) * k * thin) } g.computeVertexNormals(); s.put(g)
      // grain along both edges of the shoulders, and a cut line round the middle that stops short of the stone
      for (const z of [-1, 1]) for (let i = 0; i < 17; i++) for (const e of [-1, 1]) { const t = Math.PI / 2 + e * (0.3 + i * 0.062), w = 0.03 + 0.014 * Math.max(0, Math.sin(t)), q = top(t) - 0.0045; s.bead(V(Math.cos(t) * q, Math.sin(t) * q, z * w), 0.0095 * (1 - i * 0.022)) }
      if (d !== 'plain') for (const z of [-1, 1]) s.wire(circle(40, t => V(Math.cos(t) * (R + 0.012), Math.sin(t) * (R + 0.012), z * (0.046 + 0.02 * Math.max(0, Math.sin(t))))), 0.011, { closed: true })
    }
    /** a stone on its foot, `th` round from the top */
    const put = (g: Stone, th: number, r: number) => { const t = up - th, q = top(t) + s.seat(g, r); s.set(g, V(Math.cos(t) * q, Math.sin(t) * q, 0), V(Math.cos(t), Math.sin(t), 0), r, F, { foot: true }) }
    let edge = 0.5
    if (n === 2) { const w = s.reach(a, 0.15, 0) + s.reach(b, 0.135, Math.PI), th = s.fit(i => { const q = Math.max(0.5, w / (top(up) + 0.13)) + i * 0.05; put(a, -q * 0.5, 0.15); put(b, q * 0.5, 0.135); return q }); edge = th * 0.5 + 0.44 }
    else { put(a, 0, 0.21); if (n === 3) { const th = 0.6 + Math.max(0, s.reach(a, 0.21, 0) - 0.225) * 2.6 + Math.max(0, s.reach(b, 0.094, 0) - 0.1) * 1.4; edge = 0.32 + s.fit(i => { const q = th + i * 0.05; put(b, -q, 0.094); put(c, q, 0.094); return q }) } }
    if (d !== 'plain') for (const k of [-1, 1]) {
      s.fit(i => { const t = up - k * (edge + i * 0.05), O = V(Math.cos(t) * (top(t) - 0.004), Math.sin(t) * (top(t) - 0.004), 0), Y = F, X = V(k * Math.sin(t), -k * Math.cos(t), 0), Z = new THREE.Vector3().crossVectors(X, Y)
      s.ornament(d, 0.3, new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(O), 0.021) })
      if (d === 'filigree') s.ornament(d, 0.17, at(k * 0.2, R - 0.02, 0.04, k > 0 ? -1.0 : Math.PI + 1.0), 0.016)
    }
  } else if (p.form === 'pendant') {
    const big = n === 1 ? 0.15 : 0.12, y = 0.31 - big * 1.12, orn = d !== 'plain' && d !== 'knot', need = n === 3 ? s.reach(b, 0.062, 0) + s.reach(c, 0.052, 0) + 0.03 : 0
    let part = 0.35; while (part < (a.cut === 'gourd' ? 0.48 : 1.2) && 2 * s.eyeOut(a, big, down + part) * Math.sin(part) < need) part += 0.05
    const { eyes, ends } = s.set(a, V(0, y, 0), F, big, V(0, 1, 0), { lugs: [up, ...(n === 3 ? [down - part, down + part] : n === 2 || d === 'knot' ? [down] : [])], tips: n === 1 && d !== 'knot' ? [[down, 0.018]] : [], stubs: orn ? [0.12, Math.PI - 0.12] : [] })
    // the bail: a ring through the eye, and the chain through the ring
    const B = eyes[0].clone().add(V(0, 0.016 - 0.005 + 0.03 - 0.0085, 0)); s.eye(B, V(1, 0, 0), 0.03, 0.0085)
    if (!body) { const y0 = B.y + 0.03 - 0.0085 - 0.0142; s.chain(Array.from({ length: 25 }, (_, i) => { const t = i / 24 * Math.PI * 2; return V(Math.sin(t) * 0.2 * (1 - 0.32 * Math.sin(t / 2 + Math.PI / 2) ** 8), y0 + 0.19 - Math.cos(t) * 0.19, -0.05 * Math.sin(t / 2)) }), 0.0125, true) }
    let low = eyes[1]
    for (const [i, g, r] of [[1, b, 0.062], [2, c, 0.052]] as const) if (g && eyes[i]) { const e = eyes[i], q = V(0, -1, 0); s.hang(V(e.x, e.y - 0.016, e.z), () => { const E = s.jump(e, q, V(1, 0, 0), 0.016, 0.005, n === 3 && i === 2 ? a.cut === 'gourd' ? 0.04 : 0.026 : 0.0176, 0.005), m = V(E.x, E.y - s.eyeOut(g, r, up), E.z), k = s.set(g, m, F, r, V(0, 1, 0), d === 'knot' && i === 1 ? { lugs: [up, down] } : { lugs: [up] }); if (k.eyes[1]) low = k.eyes[1] }) }
    if (d === 'knot') s.silkDrop(low, 0.055, 0.26)
    else if (orn) { grow(ends[0], 0.17, 0.25, 0.015); grow(ends[1], 0.17, Math.PI - 0.25, 0.015) }
  } else if (p.form === 'earrings') {
    for (const k of [-1, 1]) {
      if (body === (k > 0 ? 'R' : 'L')) continue
      const x = k * 0.23, main = n === 1 ? 0.13 : 0.11, st = k === -side || n < 3 ? [a, b, c] : [a, c, b], X = V(1, 0, 0), q = V(0, -1, 0), orn = d !== 'plain' && d !== 'knot'
      // the ear wire ends in its own eye; everything under it hangs
      s.wire([V(x, 0.645, 0), V(x, 0.76, 0.03), V(x, 0.85, -0.01), V(x, 0.8, -0.085), V(x, 0.62, -0.1)], 0.012, { seg: 26 }); s.bead(V(x, 0.652, 0), 0.02); let e = V(x, 0.62, 0); s.eye(e, F, 0.016, 0.005)
      const down1 = (i: number): void => { s.hang(V(e.x, e.y - 0.016, 0), () => {
        const g = st[i], r = i ? 0.065 : main, last = i === n - 1, E = s.jump(e, q, X), y = E.y - s.eyeOut(g, r, up)
        const { eyes, ends } = s.set(g, V(x, y, 0), F, r, V(0, 1, 0), { lugs: last && d !== 'knot' ? [up] : [up, down], tips: last && d !== 'knot' ? [[down, 0.018]] : [], stubs: !i && orn ? [0.5, Math.PI - 0.5] : [] })
        if (!i && orn) { const L = d === 'moons' ? 0.08 : d === 'bamboo' ? p.setting === 'moongate' ? 0.068 : 0.084 : 0.105, L1 = p.setting === 'lotus' ? L * 0.72 : L; grow(ends[0], L1, 0.36, 0.011); grow(ends[1], L1, Math.PI - 0.36, 0.011) }
        if (eyes[1]) { e = eyes[1]; if (last) s.silkDrop(e, 0.045, 0.24); else down1(i + 1) }
      }) }
      down1(0)
    }
  } else if (p.form === 'brooch') {
    const O = 0.32
    s.wire(circle(44, t => V(Math.cos(t) * 0.42, O + Math.sin(t) * 0.29, 0)), 0.03, { closed: true }); s.wire(circle(44, t => V(Math.cos(t) * 0.35, O + Math.sin(t) * 0.225, 0.008)), 0.014, { closed: true })
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2; s.bead(V(Math.cos(t) * 0.3765, O + Math.sin(t) * 0.249, 0.013), 0.0165) }
    const pl = n === 1 ? [[0, 0, 0.165]] : n === 2 ? [[-0.09, 0.035, 0.12], [0.12, -0.035, 0.1]] : [[0, 0.02, 0.135], [-0.2, -0.045, 0.078], [0.2, -0.045, 0.078]]
    // bars across the open back carry the stones
    const half = (v: number, A: number, B: number) => A * Math.sqrt(1 - (v / B) ** 2), orn = d !== 'plain'
    let from: THREE.Vector3[] = []; s.fit(m => pl.forEach(([x0, y, r0], i) => {
      const x = x0 * (1 + m * (n > 2 ? 0.02 : 0.05)), r = r0 * (1 - m * 0.02)
      const w = n > 1 ? half(x, 0.225, 0.35) : 0, l = half(y, 0.35, 0.225); if (n < 3 || !i) s.wire([V(-l, O + y, 0), V(l, O + y, 0)], 0.012, { seg: 12, wood: true }); if (n > 1) s.wire([V(x, O - w, 0), V(x, O + w, 0)], 0.012, { seg: 12, wood: true })
      const long = n === 1 ? V(1, 0, 0) : V(0.4, 1, 0), lean = up - Math.atan2(long.y, long.x)
      const { ends } = s.set(stones[i], V(x, O + y, 0.008 + s.base(stones[i], r)), F, r, long, { back: true, stubs: orn && !i ? [0.62, Math.PI - 0.62, Math.PI + 0.62, -0.62].map(q => q + lean) : [] })
      if (!i) from = ends
    }))
    from.forEach(e => { const Q = V(e.x - pl[0][0], e.y - O - pl[0][1], 0), t = Math.atan2(Q.y, Q.x), flat = t > up ? Math.PI - 0.4 : t > 0 ? 0.4 : t > -up ? -0.4 : -Math.PI + 0.4; grow(e, n === 1 ? 0.2 : 0.16, flat, 0.014) })
    s.pin(V(0.39, O + 0.06, -0.012), V(-0.39, O + 0.06, -0.012), 0.05)
  } else if (p.form === 'hairpin') {
    // a long pin rising to the right; the head flowers at the top and two strings tremble under it
    const A = V(-0.56, 0.03, 0), H = V(0.26, 0.56, 0), D = H.clone().sub(A).normalize(), ang = Math.atan2(D.y, D.x), big = n === 1 ? 0.13 : 0.115, w = V(-D.y, D.x, 0), mid = H.clone().addScaledVector(D, 0.05), orn = d !== 'plain' && d !== 'knot'
    s.wire([A, A.clone().lerp(H, 0.35).add(V(0.006, -0.012, 0)), A.clone().lerp(H, 0.7).add(V(0.004, -0.008, 0)), H, mid.clone().addScaledVector(D, big * 0.5)], 0.02, { seg: 60, taper: 0.55 }); for (const t of [0.7, 0.74, 0.78]) { const g = new THREE.TorusGeometry(0.02, 0.0085, 8, 18).rotateY(Math.PI / 2).rotateZ(ang), q = A.clone().lerp(H, t); s.put(g.translate(q.x, q.y - 0.004, 0), WOOD[0]) }
    const { ends } = s.set(a, mid.clone().setZ(0.012 + s.base(a, big)), F, big, D, { back: true, stubs: orn ? [0.95 + up, up - 0.55, up + 2.3] : [] })
    // the side stones stand on arms that come out from under the middle one
    if (n > 1) for (const [g, k] of [[b, 1], [c, -1]] as const) if (g) s.fit(i => { const q = mid.clone().addScaledVector(w, k * (i * 0.01 + Math.max(0.17, s.reach(a, big, k > 0 ? Math.PI : 0) + s.reach(g, 0.075, 0) + 0.004))).addScaledVector(D, -0.09); s.wire([mid.clone().addScaledVector(D, -0.02).setZ(-0.022), mid.clone().lerp(q, 0.5).addScaledVector(D, -0.03).setZ(-0.016), q.clone().addScaledVector(w, -k * 0.031)], 0.013, { wood: true }); s.set(g, q.clone().setZ(0.002 + s.base(g, 0.075)), F, 0.075, w, { back: true }) })
    if (orn) { grow(ends[0], 0.27, ang + 0.95, 0.015); grow(ends[1], 0.27, ang - 0.55, 0.015); grow(ends[2], 0.2, ang + 2.3, 0.013) }
    if (d === 'knot') { const q = A.clone().lerp(H, 0.8), e = V(q.x, q.y - 0.036, 0); s.eye(e, F, 0.016, 0.005); s.silkDrop(e, 0.055, 0.25) }
    else [[0.76, 0.2], [0.9, 0.27]].forEach(([t, L], i) => {
      // each string begins at an eye under the pin; pearls are threaded on the same line
      const q = A.clone().lerp(H, t), x = q.x, y = q.y - 0.034, r = 0.0085; s.eye(V(x, y, 0), F, 0.016, 0.005)
      s.hang(V(x, y - 0.016, 0), () => { const E = s.jump(V(x, y, 0), V(0, -1, 0), V(1, 0, 0), 0.016, 0.005, 0.015, 0.005, 0.014, 0.0045), pr = i ? 0.031 : 0.026, end = E.y - L; s.eye(E, F, 0.014, 0.0045); s.wire([V(x, E.y - 0.013, 0), V(x, end - pr * 2 - 0.004, 0)], 0.0036, { seg: 16, wood: true }); s.chain([V(x, E.y - 0.02, 0), V(x, end, 0)], r); s.pearl(V(x, E.y - L * 0.5, 0), 0.017); s.bead(V(x, end - 0.002, 0), 0.013); s.pearl(V(x, end - pr - 0.004, 0), pr); s.bead(V(x, end - pr * 2 - 0.008, 0), 0.008) })
    })
  } else if (p.form === 'lock') {
    // a ruyi-headed lock on a fine chain, three little bells under it
    const O = 0.36, n0 = s.made.length, cs = [[-0.19, 0.075, 0.125], [0.19, 0.075, 0.125], [0, 0.13, 0.13], [-0.1, -0.02, 0.15], [0.1, -0.02, 0.15], [0, -0.13, 0.115]]; s.enamel(() => s.plate(cs, 0, 0, 0.055, 0.015, at(0, O, 0), true, 0.87)); s.made[n0].sawn = true; s.made[n0 + 2].sawn = true
    if (d === 'plain' || d === 'knot') for (const k of [-1, 1]) for (const [x, y, R, u] of [[0.2, 0.075, 0.055, 1], [0.16, -0.075, 0.04, -1]]) if (!(b && u > 0)) s.wire(Array.from({ length: 18 }, (_, i) => { const t = i / 17, q = 1.2 + t * Math.PI * 2.7, w = R * (1 - t * 0.82); return V(k * (x + Math.cos(q) * w), O + y + u * Math.sin(q) * w, 0.05) }), 0.0062, { taper: 0.4, wood: true })
    for (const k of [-1, 1]) { const e = V(k * 0.245, O + 0.2, 0); s.eye(e, F, 0.02, 0.0075); if (!body) { const q = V(k * 0.245, O + 0.2 + 0.02 - 0.0075 + 0.024 - 0.0075, 0); s.eye(q, V(1, 0, 0), 0.024, 0.0075); s.chain([V(q.x, q.y + 0.023, 0), V(k * 0.235, O + 0.38, -0.012), V(k * 0.15, O + 0.52, -0.018), V(0, O + 0.58, -0.02)], 0.0125) } }
    s.set(a, V(0, O + 0.0, 0.065), F, n === 1 ? 0.115 : 0.1, V(0, 1, 0)); if (b) { s.set(b, V(-0.215, O + 0.03, 0.05), F, 0.058); s.set(c ?? b, V(0.215, O + 0.03, 0.05), F, 0.058) }
    if (d !== 'plain' && d !== 'knot') { s.ornament(d, b ? 0.13 : 0.16, at(0.125, O + (b ? -0.075 : -0.01), 0.05, b ? -0.35 : 0.1), 0.011); s.ornament(d, b ? 0.13 : 0.16, at(-0.125, O + (b ? -0.075 : -0.01), 0.05, Math.PI + (b ? 0.35 : -0.1), 0, 0), 0.011) }
    for (const k of [-1, 0, 1]) {
      const x = k * 0.115, e = V(x, O - (k ? 0.177 : 0.263), 0); s.eye(e, F, 0.016, 0.0055); if (d === 'knot' && !k) { s.silkDrop(e, 0.05, 0.24); continue }
      s.hang(V(x, e.y - 0.016, 0), () => { const E = s.jump(e, V(0, -1, 0), V(1, 0, 0), 0.016, 0.0055, 0.02, 0.005, 0.012, 0.0045), y = E.y - 0.011; s.eye(E, F, 0.012, 0.0045); s.put(new THREE.LatheGeometry([[0, 0], [0.012, -0.002], [0.022, -0.018], [0.025, -0.04], [0.034, -0.058], [0.03, -0.06], [0.02, -0.04], [0.008, -0.012], [0, -0.01]].reverse().map(q => new THREE.Vector2(q[0], q[1])), 20).translate(x, y, 0)); s.wire([V(x, y - 0.008, 0), V(x, y - 0.06, 0)], 0.0035, { seg: 4, wood: true }); s.bead(V(x, y - 0.064, 0), 0.0125) })
    }
  } else if (p.form === 'circlet') {
    const R = 0.47, open = 0.55, fr = (t: number) => Math.pow(Math.max(0, Math.cos(t - up)), 3), lowY = (f: number) => 0.12 - f * 0.03, topY = (f: number) => 0.175 + f * 0.16, P = (t: number, y: number, r = R) => V(Math.cos(t) * r, y, Math.sin(t) * r), arc = (y: (f: number) => number) => Array.from({ length: 41 }, (_, i) => { const t = down + open + i / 40 * (Math.PI * 2 - open * 2); return P(t, y(fr(t))) })
    /** an upright between the two rails; whatever sits on the front is soldered to one */
    const rung = (t: number, r: number) => s.wire([P(t, lowY(fr(t))), P(t, topY(fr(t)))], r, { seg: 3, wood: r > 0.01 })
    s.wire(arc(lowY), 0.022); s.wire(arc(topY), 0.016)
    for (const e of [open, -open]) s.bead(V(Math.cos(down + e) * (R + 0.012), 0.145, Math.sin(down + e) * (R + 0.012)), 0.042)
    for (let i = 1; i < 16; i++) { const t = down + open + i / 16 * (Math.PI * 2 - open * 2); if (Math.abs(t - up) > 0.3) rung(t, 0.009) }
    const put = (g: Stone, th: number, y: number, r: number) => { const t = up - th; rung(t, 0.013); s.set(g, P(t, y, R + 0.01 + s.base(g, r)), V(Math.cos(t), 0, Math.sin(t)), r, V(0, 1, 0), { back: true }) }
    put(a, 0, 0.235, 0.115); if (b) { const th = Math.max(0.42, (s.reach(a, 0.115, 0) + s.reach(b, 0.068, 0)) / (R + 0.07)); s.fit(i => { put(b, -th - i * 0.04, 0.19, 0.068); put(c ?? b, th + i * 0.04, 0.19, 0.068) }) }
    if (d !== 'plain') for (const k of [-1, 1]) for (const [th, L] of [[b ? 0.72 : 0.42, 0.2], [b ? 1.1 : 0.86, 0.16]]) s.fit(i => { const t = up - k * (th + i * 0.05), X = V(k * Math.sin(t), 0.12, -k * Math.cos(t)).normalize(), Z = V(Math.cos(t), 0, Math.sin(t)), Y = new THREE.Vector3().crossVectors(Z, X); rung(t, 0.013); s.ornament(d, L, new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(P(t, 0.18, R + 0.008)), 0.014) })
    // white lavender, tucked through the bars on both sides and leaning back from the stone
    if (p.sprig) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const th = k * ((b ? 0.66 : 0.4) + i * 0.33), t0 = up - th, t1 = t0 - k * 0.3, r = R + 0.045, y = 0.2 - i * 0.012; s.lavender(P(t0, y - 0.02, r), P(t1, y + 0.12 - (i % 2) * 0.05, r + 0.03), 0.05, P(t0 + k * 0.06, lowY(fr(t0)) + 0.004, R + 0.008)) }
  } else {
    const R = 0.45, el = (t: number, y: number, r = R) => V(Math.cos(t) * r, 0.16 + y, Math.sin(t) * r * 0.86), face = p.metal === 'grass' ? 0.036 : 0.026
    if (p.metal === 'grass') s.wire(circle(48, t => el(t, 0)), 0.042, { closed: true })
    else { s.wire(circle(48, t => el(t, 0.05)), 0.02, { closed: true }); s.wire(circle(48, t => el(t, -0.05)), 0.02, { closed: true }); for (let i = 0; i < 30; i++) { const t = i / 30 * Math.PI * 2; i % 2 ? s.bead(el(t, 0), 0.031) : s.wire([el(t, 0.05), el(t, -0.05)], 0.011, { seg: 2 }) } }
    /** out from the oval, square to it */
    const out = (t: number) => V(Math.cos(t) * 0.86, 0, Math.sin(t)).normalize()
    const put = (g: Stone, th: number, r: number) => { const t = up - th, N = out(t); if (p.metal !== 'grass') s.wire([el(t, 0.05), el(t, 0.0).addScaledVector(N, 0.012), el(t, -0.05)], 0.014, { seg: 6 }); s.set(g, el(t, 0).addScaledVector(N, face - 0.004 + s.base(g, r)), N, r, V(0, 1, 0), { back: true }) }
    put(a, 0, 0.13); let edge = 0.4; if (b) { const th = Math.max(0.5, (s.reach(a, 0.13, 0) + s.reach(b, 0.082, 0)) / (R + 0.05)); edge = 0.26 + s.fit(i => { const q = th + i * 0.05; put(b, -q, 0.082); put(c ?? b, q, 0.082); return q }) }
    if (d !== 'plain') for (const k of [-1, 1]) s.fit(i => { const t = up - k * (edge + i * 0.05), Z = out(t), X = V(k * Z.z, 0, -k * Z.x), O = el(t, 0).addScaledVector(Z, face - 0.002); if (p.metal !== 'grass') s.wire([el(t, 0.05), el(t, 0.0).addScaledVector(Z, 0.012), el(t, -0.05)], 0.014, { seg: 6 }); s.ornament(d, 0.24, new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(Z, X), Z).setPosition(O), 0.017) })
  }
  return s
}
const key = (p: Piece) => p.form + p.stones.join() + p.detail
/** A millimetre, in the units a form is drawn in. A ring is 18 mm across the finger, a bracelet 60 across the wrist, and so on. */
const MM: Record<Form, number> = { ring: 0.04, pendant: 0.018, earrings: 0.019, brooch: 0.017, circlet: 0.0062, bracelet: 0.015, hairpin: 0.0105, lock: 0.0125, cuff: 0.019, clasp: 0.0145, belt: 0.013, anklet: 0.015, tail: 0.015 }
export const mmOf = (p: Piece) => MM[p.form]
/** Room that has to stay free for whoever wears it. */
export function holesOf(p: Piece): Hole[] {
  if (p.form === 'ring') return [{ axis: 'z', at: [0, 0, 0], r: p.metal === 'grass' ? 0.305 : 0.32, h: 0.2 }]
  if (p.form === 'bracelet' || p.form === 'anklet' || p.form === 'tail') return [{ axis: 'y', at: [0, 0.16, 0], r: p.metal === 'grass' ? 0.34 : 0.352, h: 0.3, k: 1 / 0.86 }]
  if (p.form === 'circlet') return [{ axis: 'y', at: [0, 0.2, 0], r: 0.435, h: 0.3 }]
  return []
}
