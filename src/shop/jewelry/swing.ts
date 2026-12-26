/** What hangs, swings: small damped pendulums that lag behind whatever carries them. Pieces built with `alive` say where (`userData.swing`). */
import * as THREE from 'three'

interface Bob { o: THREE.Object3D; long: number; w: number; /** what holds it, and where the end of it is now, both in the world */ at: THREE.Vector3; b: THREE.Vector3; v: THREE.Vector3 }
const S = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), R = new THREE.Vector3(), M = new THREE.Vector3(), OUT = new THREE.Vector3(), F = new THREE.Quaternion(), Q = new THREE.Quaternion(), U = new THREE.Quaternion(), J = new THREE.Vector3(), Y = new THREE.Vector3()
export class Swinging {
  private bobs: Bob[] = []; private new = true
  /** `frame` is the piece itself. Things hang straight down in the world. `wall`: something is behind it, so nothing hangs or swings back into that. */
  constructor(private frame: THREE.Object3D, private wall = false, /** how much of the carrier's own movement it feels: heads are quick, and these are small */ private feel = 1, private drag = 0.085) { frame.traverse(o => { const s = o.userData.swing as { long: number } | undefined; if (s) this.bobs.push({ o, long: s.long, w: Math.min(17, Math.max(6.5, 10 * Math.sqrt(0.2 / s.long))), at: new THREE.Vector3(), b: new THREE.Vector3(), v: new THREE.Vector3() }) }) }
  get count() { return this.bobs.length }
  /** A push sideways, as when a thing is hung up. */
  push(k = 1) { this.kick = k }
  private kick = 0
  /** Call when the frame's own matrixWorld is right; sets everything below it. */
  step(dt: number) {
    if (!this.bobs.length) return; this.frame.matrixWorld.decompose(P, F, S); const size = Math.abs(S.y); Y.set(0, -1, 0).applyQuaternion(F); OUT.set(0, 0, 1).applyQuaternion(F); D.set(0, -1, 0); if (this.wall) { const w = D.dot(OUT); if (w < 0) D.addScaledVector(OUT, -w); if (D.lengthSq() < 0.1) D.copy(Y); D.normalize() } const n = Math.min(6, Math.ceil(dt / 0.012)), h = Math.min(0.012, dt / Math.max(1, n))
    for (const q of this.bobs) {
      q.o.updateWorldMatrix(false, false); P.setFromMatrixPosition(q.o.matrixWorld); const L = q.long * size; R.copy(P).addScaledVector(D, L)
      if (this.new || P.distanceToSquared(q.at) > L * L * 16) { q.b.copy(R); q.v.set(0, 0, 0); q.at.copy(P) } // set down somewhere else
      if (this.kick) q.v.addScaledVector(M.set(1, 0, 0.35).applyQuaternion(F), this.kick * L * q.w * 0.3)
      // while it is a frame's time, what holds it goes evenly from where it was to where it is
      const vx = M.copy(P).sub(q.at), k0 = 1 - this.feel; q.b.addScaledVector(vx, k0); J.copy(q.at).addScaledVector(vx, k0).addScaledVector(D, L); vx.multiplyScalar(dt > 0 ? this.feel / (n * h) : 0)
      for (let i = 0; i < n; i++) { J.addScaledVector(vx, h); const k = q.w * q.w * h, c = Math.min(1, 2 * this.drag * q.w * h); q.v.x += (J.x - q.b.x) * k - (q.v.x - vx.x) * c; q.v.y += (J.y - q.b.y) * k - (q.v.y - vx.y) * c; q.v.z += (J.z - q.b.z) * k - (q.v.z - vx.z) * c; q.b.addScaledVector(q.v, h) }
      q.at.copy(P); M.copy(q.b).sub(R).divideScalar(L || 1); M.addScaledVector(D, -M.dot(D)); if (this.wall) { const w = M.dot(OUT); if (w < 0) M.addScaledVector(OUT, -w) }
      const a = M.length(), most = 0.5; if (a > 1e-5) M.multiplyScalar(most * Math.tanh(a / most) / a); M.add(D).normalize(); U.setFromUnitVectors(Y, M).multiply(F); q.o.parent!.matrixWorld.decompose(R, Q, S); q.o.quaternion.copy(Q.invert()).multiply(U).normalize()
      q.o.updateWorldMatrix(false, false); for (const c of q.o.children) c.updateMatrixWorld(true)
    }
    this.new = false; this.kick = 0
  }
}
/** The same for something worn: it goes with the bones, once a frame, by the game's own clock. */
export function swinging(o: THREE.Object3D, now: () => number) {
  const s = new Swinging(o, true, 0.3, 0.13), was = o.updateMatrixWorld; if (!s.count) return; let t = now()
  o.updateMatrixWorld = function (force?: boolean) { was.call(o, force); const n = now(), dt = n - t; if (dt === 0) return; t = n; if (dt > 0 && o.visible) s.step(Math.min(0.1, dt)) }
}
