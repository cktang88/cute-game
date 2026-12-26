import * as THREE from 'three'
import type { Counter, Step } from '../counter.ts'
import { indoors, room, steelMaterial, V, woodMaterial } from '../cup/kit.ts'
import { lens } from '../cup/lens.ts'
import { paintWall, U, wall } from '../glass/look.ts'
import { Cut, type Eye } from './cut.ts'
/** A very close lens, and time let out a little: beans going into the hopper, ground coffee raining past the window. */
const BEANS = 120, DUST = 700
interface Bean { p: THREE.Vector3; v: THREE.Vector3; e: THREE.Euler; w: THREE.Vector3; rest: boolean }
export class Macro {
  s = new THREE.Scene(); cam = new THREE.PerspectiveCamera(20, 1, 0.1, 60); eye: Eye | null = null; what: 'beans' | 'dust' = 'beans'; t = 0; hits = 0
  private beans: THREE.InstancedMesh; private dust: THREE.InstancedMesh; private hopper = new THREE.Group(); private basket = new THREE.Group(); private B: Bean[] = []; private D = new Float32Array(DUST * 5); private seed = 5; private skin: THREE.MeshPhysicalMaterial; private out = 0; private heap: THREE.Mesh
  private rnd = () => (this.seed = this.seed * 16807 % 2147483647) / 2147483647
  constructor(private r: THREE.WebGLRenderer) {
    const s = this.s, hard = room(r, true), steel = steelMaterial(hard), brass = new THREE.MeshPhysicalMaterial({ color: '#d3b27a', metalness: 1, roughness: 0.22, envMapIntensity: 1.2, side: THREE.DoubleSide }), mk = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; p.add(o); return o }, turn = (l: number[][], n = 72) => new THREE.LatheGeometry(new THREE.SplineCurve(l.map(q => new THREE.Vector2(q[0], q[1]))).getPoints(36).map(q => new THREE.Vector2(Math.max(0.0001, q.x), q.y)), n); paintWall(r)
    s.environment = room(r); s.environmentIntensity = 0.8; s.background = new THREE.Color('#1c120c'); s.add(new THREE.HemisphereLight('#ffeeda', '#5a3a26', 0.4)); const key = new THREE.DirectionalLight('#ffe2b8', 3.2); key.position.set(-5.2, 5.4, -4.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 3; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 }); s.add(key, key.target)
    const w = mk(new THREE.PlaneGeometry(44, 22), wall(), s); w.position.set(0, 6, -9); w.castShadow = w.receiveShadow = false; w.renderOrder = 3; const top = mk(new THREE.PlaneGeometry(30, 16), woodMaterial(0.2, 0.4), s); top.rotation.x = -Math.PI / 2; top.position.set(0, U.uTable.value, -1.5); top.castShadow = false; top.renderOrder = 2
    mk(turn([[0.3, -0.3], [0.5, 0.1], [1.25, 0.95], [1.5, 1.25], [1.56, 1.3], [1.6, 1.27], [1.56, 1.2], [1.3, 0.88], [0.58, 0.05], [0.4, -0.3]]), brass, this.hopper); s.add(this.hopper)
    // one bean: flat below, a crooked seam above
    const g = new THREE.SphereGeometry(0.15, 26, 18), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), cut = y > 0 ? Math.exp(-(((x + 0.012 * Math.sin(z * 26)) / 0.016) ** 2)) * 0.045 : 0; q.setXYZ(i, x, (y > 0 ? y * 0.48 : y * 0.82) - cut, z * 1.36) } g.computeVertexNormals()
    this.skin = new THREE.MeshPhysicalMaterial({ color: '#4a2413', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 }); this.beans = new THREE.InstancedMesh(g, this.skin, BEANS); this.beans.castShadow = this.beans.receiveShadow = true; this.beans.frustumCulled = false; s.add(this.beans)
    mk(turn([[0.98, -0.66], [1.02, -0.6], [1.03, -0.04], [1.07, 0], [1.12, -0.02], [1.13, -0.14], [1.2, -0.17], [1.2, -0.3]]), steel, this.basket); this.heap = mk(turn([[1.02, -0.32], [0.7, -0.14], [0.35, 0.02], [0.12, 0.1], [0.0001, 0.11]], 48), new THREE.MeshStandardMaterial({ color: '#4a2715', roughness: 0.96 }), this.basket); this.basket.position.set(0, -0.1, 0); s.add(this.basket)
    this.dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.02, 0), new THREE.MeshStandardMaterial({ color: '#5a2f18', roughness: 0.9 }), DUST); this.dust.frustumCulled = false; this.dust.castShadow = false; s.add(this.dust); indoors(s); this.begin('beans')
  }
  roast(k: number) { this.skin.color.set('#7a4524').lerp(new THREE.Color('#26120a'), k); this.skin.clearcoat = 0.25 + 0.6 * k }
  begin(what: 'beans' | 'dust') {
    this.what = what; this.t = 0; this.out = 0; this.hits = 0; this.hopper.visible = this.beans.visible = what === 'beans'; this.basket.visible = this.dust.visible = what === 'dust'; this.B = Array.from({ length: BEANS }, (_, i) => { const a = i * 2.4, r = 1.02 * Math.sqrt((i % 60) / 60); const lying = i < 60; return { p: lying ? V(Math.cos(a) * r, 0.42 + 0.34 * r + (i % 3) * 0.07, Math.sin(a) * r) : V((this.rnd() - 0.5) * 0.6 - 0.15, 1.7 + (i - 60) * 0.062, (this.rnd() - 0.5) * 0.5), v: V((this.rnd() - 0.5) * 0.5, -2.6, (this.rnd() - 0.5) * 0.5), e: new THREE.Euler(this.rnd() * 6, this.rnd() * 6, lying ? 0 : this.rnd() * 6), w: V((this.rnd() - 0.5) * 9, (this.rnd() - 0.5) * 9, (this.rnd() - 0.5) * 9), rest: lying } })
    for (let i = 0; i < DUST; i++) { const r = 0.55 * Math.sqrt(this.rnd()), a = this.rnd() * 7; this.D.set([Math.cos(a) * r, this.rnd() * 3.4, Math.sin(a) * r * 0.7, 0.4 + Math.pow(this.rnd(), 3) * 1.5, this.rnd() * 6], i * 5) }
  }
  draw(dt: number, w: number, h: number, blind = false) {
    this.t += dt; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), one = V(1, 1, 1)
    if (this.what === 'beans') { const q = dt * 0.62; for (const [i, b] of this.B.entries()) { if (!b.rest) { b.v.y -= 9 * q; b.p.addScaledVector(b.v, q); b.e.x += b.w.x * q; b.e.y += b.w.y * q; b.e.z += b.w.z * q; const r = Math.hypot(b.p.x, b.p.z), floor = 0.56 + 0.36 * r + (i % 5) * 0.05; if (b.p.y < floor) { b.p.y = floor; if (Math.abs(b.v.y) > 1.6) { if (i % 4 === 0) this.hits++; const a = i * 2.4; b.v.set(Math.cos(a) * 0.9, 0.9 + (i % 3) * 0.5, Math.sin(a) * 0.9); b.w.multiplyScalar(0.5) } else b.rest = true } } M.compose(b.p, Q.setFromEuler(b.e), one); this.beans.setMatrixAt(i, M) } this.beans.instanceMatrix.needsUpdate = true }
    else { const D = this.D; for (let i = 0; i < DUST; i++) { const o = i * 5; D[o + 1] -= dt * (0.9 + D[o + 3] * 0.35); if (D[o + 1] < 0.02) D[o + 1] += 3.3; const k = D[o + 3]; M.compose(V(D[o] + Math.sin(this.t * 1.3 + i) * 0.02, D[o + 1] - 0.05, D[o + 2]), Q.setFromEuler(new THREE.Euler(D[o + 4] + this.t * 3, i, 0)), V(k, k * 0.8, k)); this.dust.setMatrixAt(i, M) } this.dust.instanceMatrix.needsUpdate = true; this.heap.scale.y = 1 + this.t * 0.35 }
    if (blind) return; const e = this.eye ?? WAYS[this.what][0][0]; lens.fit(this.r, w, h); const a = w / Math.max(1, h); this.cam.aspect = a; this.cam.fov = a < 1 ? Math.min(60, (e.fov ?? 24) / Math.max(0.55, a)) : e.fov ?? 24; this.cam.updateProjectionMatrix(); this.cam.position.set(...e.at); this.cam.lookAt(...e.to); this.cam.updateMatrixWorld(); lens.shoot(this.r, this.s, this.cam, V(...e.to), e.soft ?? 0.09, 0.03)
  }
}
/** The ways to look at each. */
export const WAYS: Record<'beans' | 'dust', [Eye, Eye][]> = {
  beans: [[{ at: [0.9, 2.1, 5.2], to: [-0.1, 1.55, 0], fov: 25, soft: 0.09 }, { at: [0.3, 2.3, 4.4], to: [-0.05, 1.15, 0], fov: 25, soft: 0.09 }], [{ at: [-1.6, 3.6, 3.0], to: [0, 0.95, 0], fov: 30, soft: 0.10 }, { at: [-0.8, 3.2, 2.7], to: [0, 0.8, 0], fov: 30, soft: 0.10 }]],
  dust: [[{ at: [0.6, 1.0, 5.0], to: [-0.05, 1.05, 0], fov: 23, soft: 0.10 }, { at: [0.3, 0.9, 4.4], to: [0, 0.65, 0], fov: 23, soft: 0.10 }], [{ at: [-1.2, 0.8, 3.6], to: [0, 0.5, 0], fov: 27, soft: 0.12 }, { at: [-0.7, 1.1, 3.6], to: [0, 0.3, 0], fov: 27, soft: 0.10 }]],
}
/** One of these by itself, as a step of the drink. */
export const macro = (what: 'beans' | 'dust', T: number, roast = 0.5) => (c: Counter): Step<void> => {
  const m = c.macro; let give = () => {}; const done = new Promise<void>(r => { give = r }), cut = new Cut(); m.roast(roast); m.begin(what); let heard = 0; if (!cut.play(what, T, WAYS[what], () => give(), c.same)) return { on: 'macro', done, tick() {} }; c.tools(['Skip', () => cut.stop()])
  return { on: 'macro', done, tick(dt, w, h) { const e = cut.tick(dt, c.hand); if (!e) return; m.eye = e; if (what === 'beans' && heard < m.hits) { heard = m.hits; if (heard % 3 === 1) c.ctx.audio.play('rustle', { pitch: 1.2 + (heard % 5) * 0.12, volume: 0.35 }) } if (w && h) m.draw(dt, w, h, (c as { blind?: boolean }).blind) } }
}
