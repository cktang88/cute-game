/** A ball while it is still one: a round skin that is moved out where snow has stuck to it. */
import * as THREE from 'three'
import { type Ball, CELLS, outAt, pack, rough, unpack } from './shape.ts'
import { snowMaterial } from './look.ts'

const round = (() => { const made = new Map<number, { d: Float32Array; i: Uint32Array }>(); return (n: number) => { let o = made.get(n); if (o) return o; // a cube blown up, so that points are shared
  const id = new Map<string, number>(), d: number[] = [], I: number[] = [], at = (x: number, y: number, z: number) => { const k = `${x},${y},${z}`; let v = id.get(k); if (v === undefined) { v = d.length / 3; id.set(k, v); const f = (q: number) => Math.tan((q / n * 2 - 1) * Math.PI / 4), a = f(x), b = f(y), c = f(z), l = Math.hypot(a, b, c); d.push(a / l, b / l, c / l) } return v }
  for (const [u, v, w] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [0, n]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = (a: number, b: number) => { const q = [0, 0, 0]; q[u] = a; q[v] = b; q[w] = s; return at(q[0], q[1], q[2]) }, a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), e = p(i, j + 1); if (s) I.push(a, b, c, a, c, e); else I.push(a, c, b, a, e, c) }
  o = { d: new Float32Array(d), i: new Uint32Array(I) }; made.set(n, o); return o } })()

export class Rolling {
  w = new Float32Array(CELLS).fill(1); r: number; readonly s: number; readonly g = new THREE.Group(); private mesh: THREE.Mesh; readonly pos: THREE.Vector3; readonly q: THREE.Quaternion; private n: number; private was = 0
  constructor(b: Pick<Ball, 'r' | 's'> & Partial<Ball>, fine: number) {
    this.r = b.r; this.s = b.s; if (b.w) this.w = unpack(b.w); this.n = fine; const o = round(fine), geo = new THREE.BufferGeometry(), v = o.d.length / 3; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(v * 3), 3)); geo.setAttribute('aSnow', new THREE.BufferAttribute(new Float32Array(v * 2).fill(1), 2)); geo.setIndex(new THREE.BufferAttribute(o.i, 1))
    this.mesh = new THREE.Mesh(geo, snowMaterial()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.userData.lod = false; this.g.add(this.mesh); this.g.name = 'snowball'; this.pos = this.g.position; this.q = this.mesh.quaternion; if (b.q) this.q.fromArray(b.q); this.shape(true)
  }
  /** Draws it as it is now; only when it has changed enough to be seen. */
  shape(now = false) {
    if (!now && Math.abs(this.r - this.was) < Math.max(0.0012, this.r * 0.006)) return; this.was = this.r; const { d } = round(this.n), p = this.mesh.geometry.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array, sn = this.mesh.geometry.attributes.aSnow as THREE.BufferAttribute, k = Math.min(1, this.r / 0.16)
    for (let i = 0; i < d.length; i += 3) { const x = d[i], y = d[i + 1], z = d[i + 2], R0 = this.r * outAt(this.w, x, y, z), n = rough(x * R0, y * R0, z * R0, this.s) * k, R = R0 + n; a[i] = x * R; a[i + 1] = y * R; a[i + 2] = z * R; sn.array[i / 3 * 2] = Math.min(1, 0.90 + n * 9) }
    p.needsUpdate = sn.needsUpdate = true; this.mesh.geometry.computeVertexNormals()
  }
  /** Metres from its middle to the skin, in a direction of the world. */
  out(v: THREE.Vector3) { const l = tmp.copy(v).applyQuaternion(tq.copy(this.q).invert()); return this.r * outAt(this.w, l.x, l.y, l.z) }
  down() { const l = tmp.set(0, -1, 0).applyQuaternion(tq.copy(this.q).invert()); return [l.x, l.y, l.z] }
  shadow(on: boolean) { this.mesh.receiveShadow = on }
  ball(x: number, y: number, z: number): Ball { const f = (v: number) => +v.toFixed(3); return { x: f(x), y: f(y), z: f(z), r: f(this.r), q: this.q.toArray().map(f), s: this.s, w: pack(this.w) } }
  free() { this.g.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose() }
}
const tmp = new THREE.Vector3(), tq = new THREE.Quaternion()
