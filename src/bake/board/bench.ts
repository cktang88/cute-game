/** What every baking picture shares: the table, the window's light, the oven it all goes into, a paw and some flour in the air. */
import * as THREE from 'three'
import { indoors, Paw, room, V, woodMaterial } from '../../cafe/cup/kit.ts'
import { settings } from '../../core/settings.ts'
import { Coals } from './oven.ts'
import { Dressing, Glow } from './set.ts'
import { lens } from '../../cafe/cup/lens.ts'
export class Bench {
  /** how far out from the middle the cloth and the knife have to stay */ clear = 1.6; /** how far the paw is behind what it holds: a spoon, not a pat */ protected reach = 0; /** how far a tall thing wants the eye up and back at the end */ protected tall = 0;
  s = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60); t = 0; at = new THREE.Vector2(0.8, 0.7); lean = 0; /** in the oven */ hot = false; /** finished: the paw goes away */ showing = false
  protected paw = new Paw(true, false, 7); protected k = 0; protected show = 0; protected pawY = 1.6; protected framed = false; protected u = { uBake: { value: 0 }, uT: { value: 0 } }
  protected oven: Coals; private key: THREE.DirectionalLight; private sky: THREE.HemisphereLight; private fire: THREE.PointLight[] = []
  constructor(protected r: THREE.WebGLRenderer, dark: [number, number], clear: [number, number]) {
    const s = this.s; s.environment = room(r); s.background = new THREE.Color('#1c120c'); s.add(this.sky = new THREE.HemisphereLight('#fff3e2', '#6b4a33', 0.5)); const key = this.key = new THREE.DirectionalLight('#fff0d8', 2.2); key.position.set(-4.6, 4.4, -2.8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 8; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.018; Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 16 }); s.add(key)
    for (const x of [-2.2, 2.2]) { const f = new THREE.PointLight('#ffab62', 0, 9, 1.4); f.position.set(x, 1.8, -1.7); s.add(f); this.fire.push(f) }
    const top = new THREE.Mesh(new THREE.PlaneGeometry(26, 44), woodMaterial(...dark)); top.rotation.x = -Math.PI / 2; top.position.y = -0.06; top.receiveShadow = true; s.add(top); this.oven = new Coals(...clear); this.oven.foot(1.30, 1.30); this.oven.o.position.y = -0.05; s.add(this.oven.o)
    this.paw.group.scale.setScalar(0.6); this.paw.group.children.forEach((q, i) => { if (i < 21 && i % 2) q.visible = false }); s.add(this.paw.group)
  }
  protected put(g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D = this.s) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; p.add(o); return o }
  protected ready() { this.s.add(this.set.g); indoors(this.s) }
  coat(a: string, b: string) { this.paw.coat(a, b) }
  /** Where the eye is: over the table, or lower down for the oven and the end. */
  protected eye(low: number) { this.cam.position.set(0.1 - 0.35 * low, 6.6 - 2.5 * low, 3.9 + 0.9 * low); this.cam.lookAt(0.03, 0.05 + 0.1 * low, 0.14) }
  private low = 0; private sink = 0; private set = new Dressing(); private glow = new Glow(this.s)
  private frame(w: number, h: number, dt: number) { const a = w / Math.max(1, h), c = this.cam; const go = settings.calmCamera || settings.reducedMotion ? 1 : 1 - Math.exp(-dt * 2.6); this.low += ((this.hot || this.showing ? 1 : 0) - this.low) * go; c.aspect = a; c.fov = a < 1.1 ? 2 * Math.atan(0.262 / a) * 57.2958 : 24; c.updateProjectionMatrix(); this.eye(this.low); this.sink += ((this.showing ? 1 : 0) - this.sink) * go; if (this.sink > 0.001) { c.position.y -= 0.95 * this.sink; c.position.z += (0.45 + 2.1 * this.tall) * this.sink; c.position.y += 0.25 * this.tall * this.sink; c.lookAt(0.03, 0.05 + 0.1 * this.low + (0.08 + 0.72 * this.tall) * this.sink, 0.14) } c.updateMatrixWorld(); this.framed = true }
  /** Pointer to a place on the table, at a height. */
  aim(nx: number, ny: number, out: THREE.Vector2, y = 0.35) { if (!this.framed) return out; const v = V(nx, ny, 0.5).unproject(this.cam).sub(this.cam.position), t = (y - this.cam.position.y) / v.y; return out.set(this.cam.position.x + v.x * t, this.cam.position.z + v.z * t) }
  /** Light, oven, paw and the picture itself. `rest`: how high the paw hangs over the table, up and pressed. */
  protected shoot(dt: number, w: number, h: number, rest: [number, number], blind: boolean, look = V(0, 0.3, 0.15)) {
    this.t += dt; this.u.uT.value = this.t; lens.fit(this.r, w, h); this.frame(w, h, dt)
    this.k += ((this.hot ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 3)); const e = this.k, fl = 1 + 0.06 * Math.sin(this.t * 7) + 0.04 * Math.sin(this.t * 17); this.oven.set(e, this.t); this.key.intensity = 2.2 - 1.5 * e; this.sky.intensity = 0.5 - 0.22 * e; this.s.environmentIntensity = 0.9 - 0.45 * e; this.glow.set(this.sink, this.key, this.sky, this.s); for (const f of this.fire) f.intensity = 9 * e * fl
    this.show += ((this.hot || this.showing ? 0 : 1) - this.show) * (1 - Math.exp(-dt * 7)); const P = this.paw.group, away = 1 - this.show; P.visible = this.show > 0.03; this.pawY += (rest[0] + (rest[1] - rest[0]) * this.lean + away * 1.6 - this.pawY) * (1 - Math.exp(-dt * 18)); P.position.set(this.at.x + 0.05 + away, this.pawY, this.at.y + 0.36 + this.reach + away * 2.2); P.rotation.set(0.26 - 0.1 * this.lean, 0.12 - this.at.x * 0.1, 0)
    if (this.showing && !this.set.g.visible) this.set.lay(-0.05, this.clear); this.set.g.visible = this.showing
    if (!blind) lens.shoot(this.r, this.s, this.cam, look, 0.03, 0.06)
  }
}

/** Colour in the oven: quick to gold, then a good quarter of a minute of gold, then slowly dark. A blind player lost the gold in six seconds, while reading. */
export const browned = (k: number, dt: number) => Math.min(1, k + dt * (k < 0.34 ? 0.075 : k < 0.78 ? 0.030 : 0.045))
