import * as THREE from 'three'
const L = THREE.MathUtils.lerp, S = THREE.MathUtils.smoothstep, N = 48, UP = new THREE.Vector3(0, 1, 0)
interface Leaf { /** hangs from the surface in the end, or stands on the floor */ top: boolean; a: number; r: number; y: number; vy: number; in: boolean; yaw: number; lean: number; up: number; len: number; late: number }
/** Flat green tea in a glass of water: it lies on the surface, drinks, dances when water falls on it from high up, and then stands: some of it hanging from the surface, some of it on the floor, and clear water between. */
export class Leaves {
  readonly mesh: THREE.InstancedMesh; readonly list: Leaf[] = []; /** 0..1 how far they have drunk */ wet = 0; /** how wild the water is */ wild = 0; landed = 0; private t = 0
  constructor() {
    // one bud and the leaf beside it, pressed flat: a spear, wider below its middle, from its foot at 0 to its tip at 1
    const p: number[] = [], ix: number[] = []; for (const [w, len, tilt, z] of [[0.115, 1, -0.05, 0], [0.095, 0.80, 0.24, 0.02]]) { const b = p.length / 3; for (let i = 0; i <= 8; i++) { const u = i / 8, h = w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.07 + u * 0.93)), 0.8) * (1.15 - 0.5 * u), x = tilt * u * len, bend = 0.07 * Math.sin(u * 2.6) + z; p.push(x - h, u * len, bend, x, u * len, bend + h * 0.35, x + h, u * len, bend); if (i < 8) { const q = b + i * 3; ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3, q + 1, q + 2, q + 4, q + 2, q + 5, q + 4) } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals()
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, side: THREE.DoubleSide, transparent: true, emissive: '#3d4a12', emissiveIntensity: 0.55 })
    /* the drink is one painted sheet on the glass's front: they are drawn after it, a little nearer than they are, and the further back the more tea is in the way */
    m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vZ;').replace('#include <project_vertex>', '#include <project_vertex>\nvZ=(modelMatrix*instanceMatrix*vec4(position,1.)).z; gl_Position.z-=.0036*gl_Position.w;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vZ;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.62,.63,.36),smoothstep(.45,-.75,vZ)*.42);') }
    this.mesh = new THREE.InstancedMesh(g, m, N); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6.2; this.mesh.castShadow = this.mesh.receiveShadow = false; this.mesh.count = 0; this.mesh.visible = false; const c = new THREE.Color(); for (let i = 0; i < N; i++) this.mesh.setColorAt(i, c.set(['#8fa23a', '#7b9433', '#a3ad4c', '#6d8a30', '#97a640'][i * 7 % 5]))
  }
  clear() { this.list.length = 0; this.wet = this.wild = 0; this.mesh.count = 0; this.mesh.visible = false }
  /** A pinch of them, from above the rim. */
  drop(from: number, n = 16) { for (let i = 0; i < n && this.list.length < N; i++) { const k = this.list.length, f = k * 0.618 % 1; this.list.push({ top: k % 7 < 3, a: Math.random() * 6.283, r: 0.12 + 0.74 * Math.sqrt(Math.random()), y: from + 0.3 + i * 0.07 + 0.2 * f, vy: -1, in: false, yaw: Math.random() * 6.283, lean: 0.06 + 0.42 * Math.random() ** 1.5, up: 0, len: 0.34 + 0.16 * (k * 0.71 % 1), late: Math.random() }) } }
  /** lv: the surface over the floor; force: how hard the water comes in, 0..1 */
  step(dt: number, lv: number, force: number) {
    this.t += dt; if (!this.list.length) return; const any = this.list.some(l => l.in) && lv > 0.05; if (any) this.wet = Math.min(1, this.wet + dt * (0.16 + 0.5 * force)); this.wild += (force - this.wild) * (1 - Math.exp(-dt * (force > this.wild ? 5 : 0.9))); const w = this.wild, t = this.t
    for (const [k, l] of this.list.entries()) {
      if (!l.in) { l.vy = Math.max(-2.6, l.vy - 7 * dt); l.y += l.vy * dt; l.yaw += dt * 5; if (l.y <= lv + 0.015) { l.y = lv + 0.015; l.in = true; if (k % 8 === 0) this.landed++ } continue }
      const ready = S(this.wet, 0.42 + 0.22 * l.late, 0.62 + 0.3 * l.late), calm = 1 - S(w, 0.05, 0.5), rest = ready < 0.05 ? lv + 0.012 - 0.02 * l.late : l.top ? Math.max(0.02, lv - l.len * L(0.1, 0.98, ready)) : 0.02 + 0.20 * l.late * l.late
      l.y += w * (1.5 * Math.sin(t * (3.1 + l.late) + k * 1.9) - 0.35 * Math.cos(t * 2.3 + k)) * ready * dt; l.y += (rest - l.y) * (1 - Math.exp(-dt * (ready < 0.05 ? 8 : (l.top ? 1.5 : 0.75 + 0.6 * l.late) * calm + 0.15))); l.y = Math.max(0.02, Math.min(lv + 0.02 - l.len * 0.55 * ready * l.up, l.y))
      l.a += dt * (0.05 + w * (2.2 + l.late)) * (0.6 + 0.7 * (k * 0.37 % 1)); l.yaw += dt * w * 3; l.up += (ready - l.up) * (1 - Math.exp(-dt * 1.6))
    }
  }
  /** Puts them where they are. wide(y): the inside radius up there. */
  pose(x: number, floor: number, wide: (y: number) => number) {
    this.mesh.visible = this.list.length > 0; this.mesh.count = this.list.length; if (!this.list.length) return; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Quaternion()
    for (const [i, l] of this.list.entries()) { const R = Math.max(0.05, wide(l.y) - 0.10) * l.r * (1 - 0.25 * (1 - l.up)), sway = this.wild * Math.sin(this.t * 4 + i * 1.3) * 0.9 + 0.05 * Math.sin(this.t * 0.8 + i), tilt = L(Math.PI / 2 * 0.97, l.lean, l.up) + sway * l.up; d.set(Math.sin(tilt) * Math.cos(l.yaw), Math.cos(tilt), Math.sin(tilt) * Math.sin(l.yaw)); q.setFromUnitVectors(UP, d).multiply(Y.setFromAxisAngle(UP, l.yaw * 1.3)); const fat = L(0.75, 1.15, this.wet); p.set(x + Math.cos(l.a) * R - d.x * l.len * 0.5, floor + l.y, Math.sin(l.a) * R - d.z * l.len * 0.5); this.mesh.setMatrixAt(i, M.compose(p, q, s.set(l.len * fat, l.len, l.len * fat))) } this.mesh.instanceMatrix.needsUpdate = true
  }
}
