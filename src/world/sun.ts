/**
 * The one key light: sun by day, moon by night, with texel-snapped shadow cascades that follow the camera.
 * `high` and `medium` have two cascades (the far one is redrawn every other frame unless the view jumps); `low` has one.
 *
 * What casts, for every stream. Set `castShadow` as usual, then if needed:
 *   shadowRule(obj, { far: false })     never drawn into the far cascade (use for anything that is not a building or a tree)
 *   shadowRule(obj, { within: 20 })     casts only while the camera is within 20 m of its bounds
 *   shadowProxy(mesh)                   mesh is drawn into shadow maps only, never on screen: give it a few-triangle geometry
 *                                       and turn castShadow off on the detailed mesh it stands for
 * Rules cover the object and everything under it at the time of the call. With no rule, things too small to leave a visible shadow are skipped by themselves.
 * Culling uses the mesh's bounds, so one merged mesh for a whole place is all or nothing, and `frustumCulled = false` skips all of this.
 */
import * as THREE from 'three'
import { SunLight } from 'three/addons/lights/SunLight.js'
import { SunLightShadow } from 'three/addons/lights/SunLightShadow.js'
import type { Ctx } from '../core/types.ts'
import type { Many } from '../core/many.ts'
import { day } from './daylight.ts'
import { giFade } from './gi.ts'
import { Receivers, reflectedView } from './receivers.ts'

export const SHADOW_LAYER = 3
export type ShadowRule = { far?: boolean; within?: number }
export function shadowRule<T extends THREE.Object3D>(o: T, rule: ShadowRule): T { o.traverse(c => { c.userData.shadow = rule }); return o }
export function shadowProxy<T extends THREE.Object3D>(o: T): T { o.traverse(c => { c.layers.set(SHADOW_LAYER); c.castShadow = true; c.receiveShadow = false; c.userData.noReflect = true; c.userData.lod = false }); return o }

const eye = new THREE.Vector3(), sph = new THREE.Sphere()
class Cull extends THREE.Frustum {
  far = false; low = false; /** Draw nothing this frame. */ off = false
  private main = new Receivers()
  private mirror = new Receivers()
  private pad = 0
  receivers(view: THREE.Camera, toSun: THREE.Vector3, range: THREE.Vector4) {
    const from = Math.max(0, range.x)
    this.main.set(view, toSun, from, range.y)
    if (reflectedView.camera) this.mirror.set(reflectedView.camera, toSun, from, range.y)
    // Allow for PCF taps and normal bias. The far tile may serve one more
    // frame, up to 0.8 m and 0.057 radians from the view that drew it.
    const p = view.projectionMatrix.elements
    this.pad = this.far ? 2 + range.y * 0.06 * Math.hypot(1, 1 / p[0], 1 / p[5]) : 1
  }
  intersectsObject(o: THREE.Object3D) {
    if (this.off) return false
    if ((o as Many).isMany) { (o as Many).casts = this.piece; if (!o.castShadow) return false }
    const m = o as THREE.InstancedMesh, rule = (o.userData.shadow ?? (o.name === 'tile' ? o.parent?.userData.shadow : undefined)) as ShadowRule | undefined // core/lod.ts cuts big meshes into tiles
    if (this.far && rule?.far === false) return false
    if (m.boundingSphere !== undefined) { if (m.boundingSphere === null) m.computeBoundingSphere(); sph.copy(m.boundingSphere!) } else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); sph.copy(m.geometry.boundingSphere!) }
    sph.applyMatrix4(o.matrixWorld); return this.ball(sph, rule)
  }
  /** one piece of a mesh that holds many */ private piece = (w: THREE.Sphere, o: THREE.Object3D) => this.ball(w, (o.userData.shadow ?? o.parent?.userData.shadow) as ShadowRule | undefined)
  private ball(sph: THREE.Sphere, rule?: ShadowRule) {
    const gap = sph.center.distanceTo(eye) - sph.radius
    if (rule?.within !== undefined && gap > rule.within) return false
    // too small for its distance to leave a shadow anyone can see
    if (this.far ? sph.radius < 1.3 : sph.radius < Math.max(0.05, gap * (this.low ? 0.05 : 0.022))) return false
    if (!this.intersectsSphere(sph)) return false
    const { x, y, z } = sph.center, r = sph.radius + this.pad
    return this.main.sees(x, y, z, r) || (!!reflectedView.camera && this.mirror.sees(x, y, z, r))
  }
}
class Cascades extends SunLightShadow {
  one = false; private frame = 0; private hold = false; private q = new THREE.Quaternion(); private p = new THREE.Vector3(1e9, 0, 0)
  private keepM = new THREE.Matrix4(); private culls = [new Cull(), new Cull()]
  private projection = new THREE.Matrix4()
  private toSun = new THREE.Vector3()
  private keptSun = new THREE.Vector3()
  constructor(low: boolean) { super(); this.one = low; const s = this as any; this.culls[1].far = true; this.culls[0].low = low; s._frustums = this.culls; this.camera.layers.enable(SHADOW_LAYER) }
  updateMatrices(light: THREE.Light, view?: THREE.Camera) {
    if (!view) return
    const s = this as any, wp = eye.setFromMatrixPosition(view.matrixWorld), wq = Q.setFromRotationMatrix(view.matrixWorld), jump = wp.distanceTo(this.p) > 0.8 || Math.abs(wq.dot(this.q)) < 0.9996
    // hold the far cascade on odd frames: keep its tile and its matrix, clear and redraw only the near one
    this.toSun.setFromMatrixPosition(light.matrixWorld).normalize()
    this.hold = !this.one && !jump && this.projection.equals(view.projectionMatrix) && this.keptSun.dot(this.toSun) > 0.99999 && ++this.frame % 2 === 1
    if (this.hold) this.keepM.copy(s._matrices[1]); s.updateBase(light, view); if (this.hold) s._matrices[1].copy(this.keepM); else { this.p.copy(wp); this.q.copy(wq) }
    this.culls[1].off = this.one || this.hold; if (this.one) s._cascadeData[1].set(1e10, 1e10, 1e10, 0) // never sampled
    this.culls[0].receivers(view, this.toSun, s._cascadeData[0])
    if (!this.culls[1].off) {
      this.culls[1].receivers(view, this.toSun, s._cascadeData[1])
      this.projection.copy(view.projectionMatrix); this.keptSun.copy(this.toSun)
    }
    const map = this.map; if (map) { map.scissorTest = this.hold; map.scissor.set(0, 0, this.hold ? map.width / 2 : map.width, map.height) }
  }
}
const Q = new THREE.Quaternion(); (Cascades.prototype as any).updateBase = SunLightShadow.prototype.updateMatrices

let light: SunLight
export function createSun(ctx: Ctx) {
  const q = ctx.quality, low = q === 'low', n = q === 'high' ? 2048 : q === 'medium' ? 1536 : 1024, far = q === 'high' ? 130 : q === 'medium' ? 90 : 34
  light = new SunLight('#fff', 1); light.shadow = new Cascades(low) as any; light.castShadow = true
  // three splits a range in two near its lower third; on low we draw only that first part, so ask for a longer range
  light.shadow.mapSize.set(n, n); light.shadow.camera.far = low ? far * 3.6 : far; light.shadow.camera.near = 0.5; light.shadow.radius = low ? 1 : 1.7; light.shadow.bias = -0.00035; light.shadow.normalBias = 0.05
  giFade[0] = far * 0.78; giFade[1] = far * 0.97
  ctx.spaces.world.scene.add(light)
}
export function updateSun() { light.color.copy(day.key); light.intensity = day.keyI; if (light.shadow.mapSize.x > 1024) light.shadow.radius = 1.7 + (day.moonKey ? 1.3 : 0); light.position.copy(day.keyDir) }
