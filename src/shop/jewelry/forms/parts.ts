/** Findings: the small joints that every form is hung together with. Each returns where the next thing may be joined. */
import * as THREE from 'three'
import { outward, Smith, V, WOOD, at, circle, type Stone } from '../smith.ts'
import type { Detail } from '../spec.ts'

export const F = V(0, 0, 1), X = V(1, 0, 0), DOWN = V(0, -1, 0), UP = Math.PI / 2, LOW = -Math.PI / 2
/** The usual eye: middle of its wire to its middle, and the wire. */
export const EYE = 0.0115
export const lathe = (s: Smith, prof: number[][], k: number, p: THREE.Vector3, seg = 28, m?: THREE.Matrix4, /** left polished */ plain = false) => { const g = new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(q[0] * k, q[1] * k)), seg); if (plain) g.userData.plain = 1; outward(g); s.put(m ? g.applyMatrix4(m).translate(p.x, p.y, p.z) : g.translate(p.x, p.y, p.z), WOOD[s.n++ % 3]) }
export const flat = new THREE.Matrix4().makeRotationX(Math.PI / 2)

/** A french wire: over, down behind, and an eye at the front with a grain collar. The hole in the ear is `s.lobe`. Returns the eye. */
export function hook(s: Smith, x: number, y: number, k = 1) {
  const r = 0.0085, q = (a: number, b: number, z: number) => V(x + a * k, y + b * k, z * k); s.lobe = q(0, 0.17, -0.02)
  if (s.worn) { // the wire is behind the ear: what is seen is a gold button at the hole, and the drop close below it
    const h = y + 0.095; s.lobe = V(x, h, -0.012); s.bead(V(x, h, 0), 0.036); s.grains(circle(12, t => V(x + Math.cos(t) * 0.037, h + Math.sin(t) * 0.037, 0.004)), 0.0085, true)
    s.wire([V(x, h, -0.075), V(x, h, 0), V(x, h - 0.045, 0.012), V(x, y + 0.016, 0)], 0.0115, { seg: 18, wood: true }); s.bead(V(x, y + 0.0265, 0.0015), 0.0125); const e = V(x, y, 0); s.eye(e, F, EYE, 0.0052); return e
  }
  s.wire([q(0, 0.016 / k, 0), q(0, 0.09, 0.022), q(0, 0.155, 0.018), q(0, 0.185, -0.02), q(0, 0.15, -0.062), q(0, 0.05, -0.075), q(0, 0.0, -0.092)], r, { seg: 40, wood: true })
  s.grains(circle(14, t => V(x + Math.cos(t) * 0.0105, y + 0.034, 0.004 + Math.sin(t) * 0.0105)), 0.0048, true); s.bead(V(x, y + 0.0265, 0.0015), 0.0105); const e = V(x, y, 0); s.eye(e, F, EYE, 0.0046); return e
}
/** A stone's middle, when its washer is soldered on top of a wire of radius `w` that runs at height 0. */
export const over = (s: Smith, st: Stone, r: number, w = 0.0085) => s.base(st, r) + w * 0.85
/** Half the width of a set stone, measured across. */
export const wide = (s: Smith, st: Stone, r: number) => Math.max(...[-1.1, -0.8, -0.5, -0.25, 0, 0.25, 0.5, 0.8, 1.1].map(a => Math.max(s.reach(st, r, a), s.reach(st, r, Math.PI - a)) * Math.cos(a) + 0.02 * r))
/** The stone that sits on the ear itself: soldered to a pad with a post. Wires at height 0 can be soldered to the pad. */
export function top(s: Smith, st: Stone, r: number, y: number, o: { lugs?: number[]; stubs?: number[]; L?: number } = {}) { const k = s.set(st, V(0, y, over(s, st, r)), F, r, V(0, 1, 0), { back: true, lugs: o.lugs, stubs: o.stubs, eye: EYE }); post(s, V(0, y, 0), o.L, r * 0.44); return k }
/** A post with a scroll nut on it, straight back from `p`, a point on the back of the piece. */
export function post(s: Smith, p: THREE.Vector3, L = 0.17, pad = 0.022) {
  s.posted = true; s.lobe = V(p.x, p.y, p.z - (s.worn ? 0.016 : 0.05)); if (s.worn) L = Math.min(L, 0.08); const z = p.z - 0.105
  s.wire([V(p.x, p.y, p.z), V(p.x, p.y, p.z - L)], 0.0075, { seg: 6, wood: true }); s.put(new THREE.CylinderGeometry(Math.max(0.02, pad), Math.max(0.018, pad * 0.94), 0.0125, 28).rotateX(UP).translate(p.x, p.y, p.z + 0.0013), WOOD[0])
  if (s.worn) return // the nut is on the other side of the ear
  s.put(new THREE.CylinderGeometry(0.019, 0.019, 0.006, 24).rotateX(UP).translate(p.x, p.y, z), WOOD[0])
  for (const k of [-1, 1]) s.wire(Array.from({ length: 12 }, (_, i) => { const t = i / 11 * 5.2; return V(p.x + k * (0.019 - Math.cos(t) * 0.0125 * (1 - t * 0.08)), p.y, z - 0.015 - Math.sin(t - 0.6) * 0.0125 * (1 - t * 0.08)) }), 0.0062, { seg: 22, wood: true })
}
/** A stone hung by a jump ring from the eye `e`, as its own swinging thing. */
export function hangStone(s: Smith, e: THREE.Vector3, st: Stone, r: number, o: { lugs?: number[]; stubs?: number[]; tips?: number[][]; long?: THREE.Vector3; R?: number; eye?: number; then?: (k: { eyes: THREE.Vector3[]; ends: THREE.Vector3[]; at: THREE.Vector3 }) => void } = {}) {
  const R = o.R ?? EYE, w = R * 0.32, R2 = o.eye ?? R; let out = { eyes: [] as THREE.Vector3[], ends: [] as THREE.Vector3[], at: e }
  s.hang(V(e.x, e.y - R, e.z), () => { const E = s.jump(e, DOWN, X, R, w, R * 1.12, w, R2, R2 * 0.32), p = V(E.x, E.y - s.eyeOut(st, r, UP, R2), E.z), k = s.set(st, p, F, r, o.long ?? V(0, 1, 0), { lugs: [UP, ...(o.lugs ?? [])], stubs: o.stubs, tips: o.tips, eye: R2 }); out = { ...k, at: p }; o.then?.(out) }); return out
}
type Thread = ['pearl' | 'bead', number]
/** Pearls and beads threaded on a wire that hangs from `e`. With `more`, the wire ends in an eye and `more` is hung from it; without, it is balled over. Returns the lowest point. */
export function strand(s: Smith, e: THREE.Vector3, beads: Thread[], o: { R?: number; more?: (e: THREE.Vector3) => void; lead?: number } = {}) {
  const R = o.R ?? EYE * 0.8, w = R * 0.32; let low = 0
  s.hang(V(e.x, e.y - R, e.z), () => {
    const E = s.jump(e, DOWN, X, R, w, R * 1.1, w, R, w); s.eye(E, F, R, w); const top = E.y - R; let y = top - (o.lead ?? 0.004)
    for (const [k, r] of beads) { if (k === 'pearl') { s.bead(V(E.x, y - 0.0005, E.z), Math.min(0.007, r * 0.42)); s.pearl(V(E.x, y - r, E.z), r) } else s.bead(V(E.x, y - r, E.z), r); y -= r * 1.97 }
    if (o.more) { const N = V(E.x, y - R - 0.003, E.z); s.wire([V(E.x, top + w, E.z), V(E.x, y - 0.004, E.z)], 0.0034, { seg: 6, wood: true }); s.eye(N, F, R, w); low = N.y; o.more(N) }
    else { s.wire([V(E.x, top + w, E.z), V(E.x, y - 0.004, E.z)], 0.0034, { seg: 6, wood: true }); s.bead(V(E.x, y - 0.004, E.z), 0.0062); low = y - 0.01 }
  }); return low
}
/** A flower of stones: one in the middle, others round it, all on one wire frame at height `z` behind. Returns how far it reaches. */
export function flower(s: Smith, c: THREE.Vector3, main: Stone, r: number, round: Stone[], r2: number, o: { phase?: number; n?: number; pearls?: boolean } = {}) {
  const z = c.z, n = o.n ?? round.length; s.set(main, V(c.x, c.y, z + over(s, main, r)), F, r, V(0, 1, 0), { back: true }); if (!n) return s.reach(main, r, 0)
  return s.fit(i => {
    let d = 0; const ph = o.phase ?? UP; for (let j = 0; j < n; j++) { const a = ph + j / n * Math.PI * 2, st = round[j % Math.max(1, round.length)]; d = Math.max(d, s.reach(main, r, a) + (st ? s.reach(st, r2, LOW) : r2) + 0.004) }
    // neighbours in the ring need room for one another too
    const wide = round.length ? Math.max(...round.map(q => s.reach(q, r2, 0))) : r2; d = Math.max(d, n > 2 ? (wide + 0.002) / Math.sin(Math.PI / n) : 0) + i * 0.006
    s.wire(circle(48, t => V(c.x + Math.cos(t) * d, c.y + Math.sin(t) * d, z)), 0.0085, { closed: true, wood: true })
    for (let j = 0; j < n; j++) { const a = ph + j / n * Math.PI * 2, u = V(Math.cos(a), Math.sin(a), 0), p = c.clone().addScaledVector(u, d), st = round[j % Math.max(1, round.length)]; s.wire([c.clone().addScaledVector(u, r * 0.34), p], 0.0075, { seg: 5, wood: true }); if (st) s.set(st, V(p.x, p.y, z + over(s, st, r2)), F, r2, u, { back: true }); else { s.bead(V(p.x, p.y, z + 0.008), r2 * 0.5); s.pearl(V(p.x, p.y, z + 0.008 + r2 * 0.95), r2) } }
    const room = 2 * d * Math.sin(Math.PI / n) - 2 * wide; if (n > 2 && room > 0.009) for (let j = 0; j < n; j++) { const a = ph + (j + 0.5) / n * Math.PI * 2, q = Math.min(room * 0.46, r2 * 0.55), p = V(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, z + 0.004); s.bead(p, q); if (q > 0.012) s.grains(circle(16, t => V(p.x + Math.cos(t) * q * 0.98, p.y + Math.sin(t) * q * 0.98, z)), Math.max(0.0042, q * 0.2), true) }
    return d + (round.length ? Math.max(...round.map(q => s.reach(q, r2, UP))) : r2)
  }, 10)
}
/** Two rims round something: a rope and a row of grains, on spokes. */
export function halo(s: Smith, c: THREE.Vector3, R: number, r: number, spokes = 6, inner = R * 0.5) {
  s.twist(circle(48, t => V(c.x + Math.cos(t) * R, c.y + Math.sin(t) * R, c.z)), r, { closed: true }); s.grains(circle(64, t => V(c.x + Math.cos(t) * (R + r * 1.75), c.y + Math.sin(t) * (R + r * 1.75), c.z)), r * 0.86, true)
  for (let i = 0; i < spokes; i++) { const a = (i + 0.5) / spokes * Math.PI * 2; s.wire([V(c.x + Math.cos(a) * inner, c.y + Math.sin(a) * inner, c.z), V(c.x + Math.cos(a) * R, c.y + Math.sin(a) * R, c.z)], r * 0.75, { seg: 4, wood: true }) }
}
/** Most of a circle, drawn by hand: thick where `w(a)` is thick, with the ends closed. From angle `a0`, through `turn`. */
export function swell(s: Smith, c: THREE.Vector3, R: number, a0: number, turn: number, w: (a: number, t: number) => number, N = 96) {
  const ps: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + t * turn, q = w(a, t); for (let j = 0; j <= 14; j++) { const b = j / 14 * Math.PI * 2, d = R + Math.cos(b) * q; ps.push(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, c.z + Math.sin(b) * q) } } for (let i = 0; i < N; i++) for (let j = 0; j < 14; j++) { const q = i * 15 + j; ix.push(q, q + 15, q + 1, q + 1, q + 15, q + 16) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); g.computeVertexNormals(); s.put(g, WOOD[0])
}
export const carve = (d: Detail) => d !== 'plain' && d !== 'knot'
export { at, circle }
