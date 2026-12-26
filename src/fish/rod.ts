/** A cane rod that bends, a line that hangs, a float that sits in the water. Everything is moved on the processor, a few hundred points a frame. */
import * as THREE from 'three'
import { bake } from './bake.ts'
import { rng } from '../world/layout.ts'

export const LEN = 2.5
const SEG = 20, RAD = 7, LINE = 26, UP = new THREE.Vector3(0, 1, 0)
const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), E = new THREE.Vector3(), Q = new THREE.Vector3()
/** Radius and colour along the rod: cork, brass, honey-coloured cane with darker knots, whipped with red thread. */
function look(t: number): [number, string, number] {
  const m = t * LEN; if (m < 0.02) return [0.02, '#6b4a30', 0.6]; if (m < 0.27) return [0.0175 + 0.0025 * Math.sin(m * 24), '#c89f6c', 0.95]; if (m < 0.3) return [0.0155, '#c79a45', 0.3]
  const r = 0.0125 * (1 - (t - 0.12) * 0.86); for (const k of [0.36, 0.74, 1.12, 1.48, 1.8, 2.08, 2.3]) { if (Math.abs(m - k) < 0.018) return [r + 0.0014, '#a83a3c', 0.6] } const knot = Math.exp(-((((m * 4.1) % 1 - 0.5) / 0.05) ** 2)); return [r * (1 + knot * 0.14), knot > 0.35 ? '#8a5a2a' : '#c08a44', 0.38]
}
const rodMat = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 })
const RINGS = [0.74, 1.12, 1.48, 1.8, 2.08, 2.3, LEN]
export class Rod {
  group = new THREE.Group(); tip = new THREE.Vector3(); private rod: THREE.Mesh; private reel: THREE.Group; private crank: THREE.Group; private rings: THREE.InstancedMesh; private one = new THREE.Object3D(); line: THREE.Mesh; float: THREE.Group; private stations: number[] = []
  /** 0..1 */ bend = 0; private pts: THREE.Vector3[] = []; private dirs: THREE.Vector3[] = []
  constructor(readonly floatColor = '#d23a32') {
    // stations bunch up where the colour changes, so that thread and brass have clean edges
    const m = new Set<number>(); for (let i = 0; i <= SEG * 2; i++) m.add(i / SEG / 2 * LEN); for (const k of [0.02, 0.27, 0.3, ...[0.36, 0.74, 1.12, 1.48, 1.8, 2.08, 2.3].flatMap(q => [q - 0.018, q + 0.018])]) { m.add(k - 0.0015); m.add(k + 0.0015) } this.stations = [...m].filter(v => v >= 0).sort((a, b) => a - b).map(v => v / LEN)
    const n = this.stations.length, g = new THREE.BufferGeometry(), col: number[] = [], idx: number[] = [], c = new THREE.Color(); for (let i = 0; i < n; i++) { const [, h] = look(this.stations[i]); c.set(h); for (let k = 0; k <= RAD; k++) { const s = 0.92 + 0.08 * Math.sin(k * 5 + i); col.push(c.r * s, c.g * s, c.b * s) } if (i < n - 1) for (let k = 0; k < RAD; k++) { const a = i * (RAD + 1) + k, b = a + RAD + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) } this.pts.push(new THREE.Vector3()); this.dirs.push(new THREE.Vector3()) }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * (RAD + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * (RAD + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx)
    this.rod = new THREE.Mesh(g, rodMat()); this.rod.castShadow = true; this.rod.frustumCulled = false
    const brass = new THREE.MeshStandardMaterial({ color: '#c79a45', roughness: 0.32, metalness: 0.8 }), wood = new THREE.MeshPhysicalMaterial({ color: '#7a4526', roughness: 0.45, clearcoat: 0.5 })
    this.reel = new THREE.Group(); this.crank = new THREE.Group(); const drum = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.02], [0.05, -0.02], [0.053, -0.016], [0.053, -0.012], [0.034, -0.009], [0.034, 0.009], [0.053, 0.012], [0.053, 0.016], [0.05, 0.02], [0, 0.02]].map(p => new THREE.Vector2(p[0], p[1])), 26), wood), silk = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.019, 20), new THREE.MeshStandardMaterial({ color: '#e9e0c6', roughness: 0.8 }))
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.05, 14), brass), arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.036, 3, 8), brass), knob = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 12, 9), wood), foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.05, 3, 8), brass)
    arm.position.set(0.02, 0.027, 0); arm.rotation.z = Math.PI / 2; knob.position.set(0.042, 0.036, 0); this.crank.add(bake([drum, silk, boss, arm, knob])); this.crank.rotation.z = Math.PI / 2; foot.position.y = 0.05; const turn = new THREE.Group(); turn.add(this.crank); this.reel.add(turn, foot); this.reel.traverse(o => { o.castShadow = true })
    this.rings = new THREE.InstancedMesh(new THREE.TorusGeometry(0.0145, 0.0019, 6, 14), brass, RINGS.length); this.rings.frustumCulled = false; this.rings.userData.noReflect = true
    const lg = new THREE.BufferGeometry(), li: number[] = []; lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((LINE + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < LINE; i++) li.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); lg.setIndex(li); { const c = new Float32Array((LINE + 1) * 6); for (let i = 0; i <= LINE; i++) { const g = 0.42 + 0.75 * Math.max(0, Math.sin(i * 0.9 + 1) * Math.sin(i * 0.37 + 2)) ** 0.7; c.fill(g, i * 6, i * 6 + 6) } lg.setAttribute('color', new THREE.BufferAttribute(c, 3)) }
    this.line = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: '#fbf7ea', vertexColors: true, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })); this.line.frustumCulled = false; this.line.renderOrder = 3
    this.float = makeFloat(floatColor); this.group.add(this.rod, this.reel, this.rings, this.line, this.float); this.group.name = 'fish-rod'; /* bent and moved every frame: the automatic levels of detail must keep off */ this.group.userData.lod = false; this.line.userData.noReflect = true
  }
  paint(c: string) { ((this.float.userData.cap as THREE.Mesh).material as THREE.MeshPhysicalMaterial).color.set(c) }
  get kids(): THREE.Object3D[] { return [this.rod, this.reel, this.rings] }
  /** butt: end of the handle. dir: where it points, unit. pull: where the line drags the tip, world. spin: turns of the reel. */
  pose(butt: THREE.Vector3, dir: THREE.Vector3, pull: THREE.Vector3 | null, bend: number, spin: number) {
    const n = this.stations.length, P = this.rod.geometry.attributes.position as THREE.BufferAttribute, N = this.rod.geometry.attributes.normal as THREE.BufferAttribute
    D.copy(dir); if (pull) { E.copy(pull).sub(butt).normalize(); E.addScaledVector(D, -E.dot(D)); const l = E.length(); if (l > 1e-3) E.divideScalar(l); else E.set(0, -1, 0) } else E.set(0, -1, 0)
    A.copy(butt); let last = 0; for (let i = 0; i < n; i++) { const t = this.stations[i], a = (bend + 0.05) * 1.35 * Math.max(0, t - 0.14) ** 1.8; B.copy(D).multiplyScalar(Math.cos(a)).addScaledVector(E, Math.sin(a)); A.addScaledVector(B, (t - last) * LEN); last = t; this.pts[i].copy(A); this.dirs[i].copy(B) }
    for (let i = 0; i < n; i++) { const [r] = look(this.stations[i]), d = this.dirs[i]; X.crossVectors(d, UP); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Y.crossVectors(X, d); for (let k = 0; k <= RAD; k++) { const q = k / RAD * Math.PI * 2, c = Math.cos(q), s = Math.sin(q), j = i * (RAD + 1) + k; Z.copy(X).multiplyScalar(c).addScaledVector(Y, s); N.setXYZ(j, Z.x, Z.y, Z.z); P.setXYZ(j, this.pts[i].x + Z.x * r, this.pts[i].y + Z.y * r, this.pts[i].z + Z.z * r) } }
    P.needsUpdate = N.needsUpdate = true; this.tip.copy(this.pts[n - 1])
    const place = (o: THREE.Object3D, t: number, off: number) => { const m = this.stations.findIndex(s => s >= t - 1e-6), i = m < 0 ? n - 1 : m, d = this.dirs[i]; X.crossVectors(d, UP).normalize(); Y.crossVectors(X, d); o.position.copy(this.pts[i]).addScaledVector(Y, -off); M.makeBasis(X, Y, Q.copy(d).negate()); o.quaternion.setFromRotationMatrix(M) }
    place(this.reel, 0.4 / LEN, 0.066); (this.reel.children[0] as THREE.Group).rotation.x = spin * Math.PI * 2; RINGS.forEach((r, i) => { place(this.one, r / LEN, 0.014); this.one.scale.setScalar(1 - r * 0.19); this.one.updateMatrix(); this.rings.setMatrixAt(i, this.one.matrix) }); this.rings.instanceMatrix.needsUpdate = true
  }
  /** Line from the tip to a point. slack 0 = a straight wire, 1 = hanging. */
  string(to: THREE.Vector3, slack: number, cam: THREE.Vector3, floor = -1e9) {
    const P = this.line.geometry.attributes.position as THREE.BufferAttribute, L = this.tip.distanceTo(to); let sag = slack * L * 0.22; for (let i = 1; i < 12; i++) { const t = i / 12, room = mixf(this.tip.y, to.y, t) - (floor + 0.05), g = Math.sin(t * Math.PI) * (1 - 0.25 * t); if (floor > -1e8 && g * sag > room) sag = Math.max(0, room / g) }
    for (let i = 0; i <= LINE; i++) { const t = i / LINE; A.lerpVectors(this.tip, to, t); A.y = Math.max(A.y - Math.sin(t * Math.PI) * sag * (1 - 0.25 * t), Math.min(floor + 0.13, to.y)); D.subVectors(to, this.tip); E.subVectors(cam, A); const d = E.length(); X.crossVectors(D, E).normalize().multiplyScalar(Math.max(0.0013, d * 0.00056)); P.setXYZ(i * 2, A.x + X.x, A.y + X.y, A.z + X.z); P.setXYZ(i * 2 + 1, A.x - X.x, A.y - X.y, A.z - X.z) } P.needsUpdate = true
  }
  dispose() { this.group.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } }) }
}
const M = new THREE.Matrix4(), mixf = (a: number, b: number, t: number) => a + (b - a) * t
/** Painted cork on a quill, larger than life so that it can be read at fourteen metres. The waterline is y = 0. */
export function makeFloat(color: string) {
  const g = new THREE.Group(), body = new THREE.Group(), m = (c: string, r = 0.28) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 1, clearcoatRoughness: 0.08 }), lat = (p: number[][], mat: THREE.Material) => { const q = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(p.map(e => new THREE.Vector2(e[0], e[1]))).getPoints(p.length * 4), 22), mat); q.castShadow = true; body.add(q) }
  const S = 2.1, k = (p: number[][]) => p.map(e => [e[0] * S, e[1] * S]); lat(k([[0.0055, -0.13], [0.007, -0.07], [0.012, -0.05]]), m('#d9c9a0', 0.5)); lat(k([[0.012, -0.05], [0.03, -0.028], [0.041, 0.002]]), m('#f3ecd8')); lat(k([[0.041, 0.002], [0.0425, 0.008], [0.041, 0.014]]), m('#21363a')); lat(k([[0.041, 0.014], [0.034, 0.042], [0.016, 0.064], [0.009, 0.07]]), m(color)); g.userData.cap = body.children[body.children.length - 1]; lat(k([[0.009, 0.07], [0.007, 0.1], [0.007, 0.128], [0.0105, 0.137], [0.009, 0.147], [0, 0.151]]), m('#ff8a2a', 0.35))
  { const cap = g.userData.cap as THREE.Mesh, rest = body.children.filter(o => o !== cap); for (const o of rest) o.removeFromParent(); const low = bake(rest); body.add(low); const u = g.userData.wy = { value: -1e9 }; low.material = low.material.clone(); for (const q of [low, cap]) { const w = q.material as THREE.Material; w.onBeforeCompile = s => { s.uniforms.uWy = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWy;').replace('#include <project_vertex>', '#include <project_vertex>\nvWy = (modelMatrix * vec4(transformed, 1.)).y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWy; varying float vWy;').replace('#include <opaque_fragment>', 'float un = uWy - vWy; if (un > 0.) outgoingLight *= mix(vec3(.3, .5, .5), vec3(.03, .09, .1), smoothstep(0., .16, un)); else outgoingLight *= .62 + .38 * smoothstep(0., .018, -un);\n#include <opaque_fragment>') }; w.customProgramCacheKey = () => 'fish-float' } } g.add(body); g.userData.body = body; g.userData.lod = false; return g
}
/** What a rod leans on when nobody holds it: a forked hazel stick. */
export function makeRest(h: number, seed = 1) {
  const r = rng(seed), g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 0.9 }), t = (p: number[][], a: number) => { const q = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(e => new THREE.Vector3(e[0], e[1], e[2]))), 10, a, 7), m); q.castShadow = true; g.add(q) }
  t([[0.02, -0.25, 0], [0, h * 0.5, 0.01 * r()], [0, h - 0.08, 0]], 0.015); t([[0, h - 0.1, 0], [0.045, h - 0.03, 0], [0.055, h + 0.06, 0]], 0.0115); t([[0, h - 0.1, 0], [-0.04, h - 0.035, 0], [-0.052, h + 0.045, 0]], 0.0105); return g
}
/** A three-legged stool, a little worn on one side. */
export function makeStool() {
  const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: '#94704a', roughness: 0.8 }), l = new THREE.MeshStandardMaterial({ color: '#6f5238', roughness: 0.85 }), top = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.375], [0.17, 0.375], [0.205, 0.39], [0.212, 0.41], [0.205, 0.43], [0.19, 0.437], [0.1, 0.428], [0, 0.425]].map(p => new THREE.Vector2(p[0], p[1])), 26), w); g.add(top)
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, q = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(Math.cos(a) * 0.12, 0.39, Math.sin(a) * 0.12), new THREE.Vector3(Math.cos(a) * 0.2, -0.12, Math.sin(a) * 0.2)), 2, 0.019, 8), l); g.add(q) }
  g.traverse(o => { o.castShadow = true }); return g
}
