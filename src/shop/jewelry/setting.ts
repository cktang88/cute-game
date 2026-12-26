/** The last step at the bench: a piece in its parts, the stones beside their seats, put together one after the other. The bench drives it; nothing here can go wrong. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { extra, metalMaterial, type Stuff } from './smith.ts'
import { forge } from './model.ts'
import type { Piece, Setting } from './spec.ts'

/** What the hands do for each way of holding a stone. */
export const HANDS: Record<Setting, { title: string; note: string }> = {
  claw: { title: 'Close the claws', note: 'One after the other, and the stone stops being a guest.' },
  unseen: { title: 'Press the stone in', note: 'Four small hands that will never be mentioned again.' },
  lotus: { title: 'Fold the petals up', note: 'A lotus does this every evening without being asked.' },
  rim: { title: 'Run the rim round', note: 'The metal leans in a little further each time you pass.' },
  pearls: { title: 'Thread the pearls', note: 'All the way round, until the last one finds the first.' },
  ruyi: { title: 'Lay the clouds round', note: 'Four of them. They like to be evenly spaced.' },
  moongate: { title: 'Close the moon gate', note: 'Round and round, and then there is a garden in it.' },
}
/** Kinds whose metal is bent over the stone; the others grow round it. */
const BENT = new Set<Setting>(['claw', 'unseen', 'lotus']), MAIN = 4, FEW = 4
const ease = (t: number) => { const q = Math.max(0, Math.min(1, t)); return q * q * (3 - 2 * q) }
interface Seat { stone: THREE.Mesh; at: THREE.Vector3; up: THREE.Vector3; lift: number; size: number; kind: Setting; metal: { mesh: THREE.Mesh; /** triangles that are there from the start, when it grows */ base: number; home?: Float32Array; /** per point: the way it leans out, and which claw it belongs to */ out?: Float32Array; claw?: Float32Array }[] }

export class Assembly {
  group = new THREE.Group(); /** how many touches it takes */ steps = 0; kind: Setting = 'claw'; private order: { from: number; long: number; seats: Seat[] }[] = []
  constructor(p: Piece) {
    const s = forge(p); s.patina(); s.depths(); const inner = new THREE.Group(), parts = new Map<string, THREE.BufferGeometry[]>(), seats = new Map<number, Seat>()
    for (const m of s.made) if (m.stone && m.seat) { const e = m.stone.m.elements, up = new THREE.Vector3(e[4], e[5], e[6]), size = up.length(); seats.set(m.seat.n, { stone: m.stone.mesh, at: m.stone.mesh.position.clone(), up: up.normalize(), lift: Math.max(0.16, size * 1.9), size, kind: m.seat.kind, metal: [] }) }
    for (const m of s.made) { if (m.stone) { inner.add(m.stone.mesh); continue } const k = `${m.seat && seats.has(m.seat.n) ? m.seat.n : 0}|${m.of}`; (parts.get(k) ?? parts.set(k, []).get(k)!).push(m.g.index ? m.g.toNonIndexed() : m.g) }
    for (const [k, l] of parts) {
      if (l.some(g => g.attributes.aPlain)) for (const g of l) if (!g.attributes.aPlain) g.setAttribute('aPlain', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1))
      const [n, of] = k.split('|') as [string, Stuff], mesh = new THREE.Mesh(mergeGeometries(l)!, of === 'metal' ? metalMaterial(p.metal, p.quality, p.finish ?? 'bright') : extra(of as 'pearl')); mesh.castShadow = true; inner.add(mesh); const seat = seats.get(+n); if (seat) this.ready(mesh, seat)
    }
    const b = new THREE.Box3().setFromObject(inner), f = 1 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); inner.scale.setScalar(f); inner.position.set(-(b.max.x + b.min.x) / 2 * f, -b.min.y * f, -(b.max.z + b.min.z) / 2 * f); this.group.add(inner)
    // the small ones first, several at a touch if there are many; the great one last, and slowly
    const all = [...seats.values()].sort((a, c) => a.size - c.size), big = all.at(-1)?.size ?? 0, twins = p.form === 'earrings' ? 2 : 1, main = all.filter(x => x.size > big * 0.97).slice(-twins), rest = all.filter(x => !main.includes(x)), per = Math.ceil(rest.length / FEW)
    for (let i = 0; i < rest.length; i += per) this.order.push({ from: this.steps++, long: 1, seats: rest.slice(i, i + per) }); this.kind = main[0]?.kind ?? 'claw'; if (main.length) { this.order.push({ from: this.steps, long: MAIN, seats: main }); this.steps += MAIN } this.at(0)
  }
  private ready(mesh: THREE.Mesh, seat: Seat) {
    const g = mesh.geometry, p = g.attributes.position as THREE.BufferAttribute, back = new THREE.Matrix4().copy(seat.stone.matrix).invert(), turn = new THREE.Matrix4().extractRotation(seat.stone.matrix), v = new THREE.Vector3()
    if (BENT.has(seat.kind)) {
      const out = new Float32Array(p.count * 3), claw = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(back); const a = Math.atan2(v.z, v.x), w = THREE.MathUtils.smoothstep(v.y, -0.4, 0.3) * seat.size; claw[i] = Math.floor((a / (Math.PI * 2) + 1) * MAIN) % MAIN; v.set(Math.cos(a) * 0.5, -0.06, Math.sin(a) * 0.5).multiplyScalar(w).applyMatrix4(turn); out.set([v.x, v.y, v.z], i * 3) }
      seat.metal.push({ mesh, base: 0, home: (p.array as Float32Array).slice(), out, claw }); return
    }
    // it grows: what is under the stone first, and then the rest by where it lies on the way round
    const n = p.count / 3, key = Array.from({ length: n }, (_, i) => { v.set(0, 0, 0); for (let j = 0; j < 3; j++) v.add(new THREE.Vector3().fromBufferAttribute(p, i * 3 + j)); v.divideScalar(3).applyMatrix4(back); return v.y < -0.3 ? -1 : (Math.atan2(-v.x, v.z) / (Math.PI * 2) + 1) % 1 }), by = key.map((_, i) => i).sort((a, c) => key[a] - key[c])
    for (const name of Object.keys(g.attributes)) { const a = g.attributes[name] as THREE.BufferAttribute, k = a.itemSize * 3, src = (a.array as Float32Array).slice(), dst = a.array as Float32Array; by.forEach((from, to) => { for (let j = 0; j < k; j++) dst[to * k + j] = src[from * k + j] }) }
    seat.metal.push({ mesh, base: key.filter(k => k < 0).length })
  }
  /** Shows it as it is after `t` touches; a fraction is a touch on its way. */
  at(t: number) {
    for (const o of this.order) for (const s of o.seats) {
      const u = t - o.from, down = ease(u / 0.7); s.stone.position.copy(s.at).addScaledVector(s.up, s.lift * (1 - down))
      for (const m of s.metal) {
        if (m.home) { const p = m.mesh.geometry.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array, open = Array.from({ length: MAIN }, (_, i) => 1 - ease(o.long > 1 ? (u - i - 0.45) / 0.55 : (u - 0.5) / 0.5)); for (let i = 0; i < p.count; i++) { const k = open[m.claw![i]]; for (let j = 0; j < 3; j++) a[i * 3 + j] = m.home[i * 3 + j] + m.out![i * 3 + j] * k } p.needsUpdate = true }
        else { const n = m.mesh.geometry.attributes.position.count / 3; m.mesh.geometry.setDrawRange(0, 3 * Math.round(m.base + (n - m.base) * Math.max(0, Math.min(1, (u - 0.5) / (o.long - 0.5))))) }
      }
    }
  }
  dispose() { this.group.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.ShaderMaterial).isShaderMaterial) m.geometry.dispose() }) }
}
