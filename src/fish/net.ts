/**
 * The shrimp net on the Long Flats: a wide net on a pole, pushed along the bottom where the water comes to the knee.
 * Shrimps sit in small crowds, seen as dimples and a glint of eyes. When the net comes near they jump aside, all together; whoever turns with them has them.
 * It gets heavier, and slower. Lift it when you like, look what is in it, and keep it or pour it back. Nothing can go wrong but an empty net.
 */
import * as THREE from 'three'
import type { Carry, Ctx } from '../core/types.ts'
import { quiet } from '../core/interact.ts'
import { settings } from '../core/settings.ts'
import { resolve } from '../core/space.ts'
import { bar } from '../play/bar.ts'
import { canGo, heightAt, rng, waterAt } from '../world/layout.ts'
import { ripple } from '../world/water.ts'
import { clearGround } from '../world/flora/api.ts'
import { bake } from './bake.ts'
import { FishHud } from './hud.ts'
import { fishLog } from './log.ts'
import { shrimpGeo } from './shrimp.ts'
import { makeSign, type Sign } from './sign.ts'
import { Splash } from './splash.ts'

const cl = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, wrap = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2, ss = (a: number, b: number, v: number) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const V = () => new THREE.Vector3(), A = V(), B = V(), H = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = V(), UP = new THREE.Vector3(0, 1, 0), OFF = new THREE.Matrix4().makeScale(0, 0, 0), E = new THREE.Euler()
/** Where the net leans, and the way the sea is. */ export const RACK = { x: -86, z: 613, yaw: 0.15 }
/** Metres of water where it works. */ const SHALLOW = 0.09, DEEP = 0.72
/** Half the mouth, and how far ahead of the feet it runs. */ const HALF = 0.62, AHEAD = 1.36, FULL = 46
/** The pole: how far it leans from upright, how long it is, and where the front and the back paw take it. Short arms want it flat and near, and it ends before the chest. */ const LEAN = 1.24, POLE = 1.32, FRONT = 1.03, BACK = 1.21
const CROWDS = 6, EACH = 13, N = CROWDS * EACH, IN = 40
interface Crowd { x: number; z: number; on: boolean; jumped: number; dx: number; dz: number; left: number; wait: number; /** 0..1, how plainly it is there */ show: number }
interface Shrimp { x: number; y: number; z: number; yaw: number; ox: number; oz: number; /** seconds into its jump, or -1 */ t: number; fx: number; fz: number; tx: number; tz: number; in: boolean; high: number }

/** The net at rest, the bar on the ground along x, the pole going back and up (-z). Bag behind the bar. */
function netParts() {
  const wood = new THREE.MeshStandardMaterial({ color: '#9a7448', roughness: 0.7 }), dark = new THREE.MeshStandardMaterial({ color: '#6b4a2c', roughness: 0.75 }), cord = new THREE.MeshStandardMaterial({ color: '#d8c79c', roughness: 0.9 }), m = (g: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); return o }
  const pole = m(new THREE.CylinderGeometry(0.021, 0.025, POLE, 10).translate(0, POLE / 2, 0), wood); pole.rotation.x = -LEAN; pole.position.y = 0.03
  const list: THREE.Object3D[] = [pole, m(new THREE.CapsuleGeometry(0.032, HALF * 2, 4, 10).rotateZ(Math.PI / 2), dark, 0, 0.035, 0)], hoop: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; hoop.push(new THREE.Vector3(Math.cos(a) * HALF, 0.04 + Math.sin(a) ** 0.8 * 0.44, -0.12 * Math.sin(a))) }
  list.push(m(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoop), 26, 0.013, 7), wood)); for (const q of [0.92, 1.12, 1.29]) list.push(m(new THREE.TorusGeometry(0.026, 0.006, 6, 12).rotateX(Math.PI / 2 - LEAN), cord, 0, 0.03 + Math.cos(LEAN) * q, -Math.sin(LEAN) * q))
  const g = new THREE.Group(), solid = bake(list); g.add(solid)
  // the bag: a sheet of knotted cord, open in front, hanging down behind
  const U = 22, W = 12, pos: number[] = [], uv: number[] = [], idx: number[] = []; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const a = i / U * Math.PI, t = j / W, k = Math.sqrt(1 - t * t * 0.96), x = Math.cos(a) * HALF * (0.35 + 0.65 * k), y = 0.035 + Math.sin(a) ** 0.8 * 0.44 * k * (1 - 0.25 * t); pos.push(x, y, -0.12 * Math.sin(a) - t * 0.62); uv.push(i / U * 26, t * 15) } for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + U + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) }
  const bag = new THREE.BufferGeometry(); bag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bag.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bag.setIndex(idx); bag.computeVertexNormals()
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!; x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.moveTo(-8, -8); x.lineTo(72, 72); x.moveTo(72, -8); x.lineTo(-8, 72); x.stroke(); x.fillStyle = '#fff'; for (const [a, b] of [[32, 32], [0, 0], [64, 0], [0, 64], [64, 64]]) { x.beginPath(); x.arc(a, b, 8, 0, 7); x.fill() } const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8
  const mesh = new THREE.Mesh(bag, new THREE.MeshStandardMaterial({ color: '#d9c593', alphaMap: tx, transparent: true, alphaTest: 0.12, side: THREE.DoubleSide, roughness: 0.9, depthWrite: false })); mesh.renderOrder = 3; mesh.userData.lod = false; g.add(mesh); return g
}
/** What else comes up, now and then. The weight is how often. */
const EXTRAS: [number, string, string?][] = [
  [5, 'And one very small crab, who has taken charge.'], [4, 'And a flatfish the size of a stamp. It looked up with both its eyes.'], [4, 'And some weed, which was already spoken for.'], [3, 'And a bit of green glass that the sea has finished with.', 'jw-none'], [2, 'And a sea horse. You both stood quite still until it had gone.'], [3, 'And a hermit crab, between houses.'],
]
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'], TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty']
const say = (n: number) => n <= 20 ? COUNT[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + COUNT[n % 10].toLowerCase() : '')
export const SHRIMPS_EACH = 6
export const depth = (x: number, z: number) => { const w = waterAt(x, z); return w > -1e3 ? w - heightAt(x, z) : 0 }

export class Net {
  on = false; /** 'push' or 'look' */ state: 'push' | 'look' = 'push'; n = 0; yaw = 0; v = 0; lift = 0; group = netParts(); private still = new THREE.Group(); private x = 0; private z = 0; private t = 0; private step = 0; private hud: FishHud; private water = new Splash(); private hands: [THREE.Vector3, THREE.Vector3] = [V(), V()]; private bars: [THREE.Vector3, THREE.Vector3] = [V(), V()]; private told = 0; private tip = 0; private at = V(); private body: THREE.InstancedMesh; private caught: THREE.InstancedMesh; private swims: { x: number; y: number; z: number; r: number }[] = []; crowds: Crowd[] = []; shrimps: Shrimp[] = []; private sign: Sign | null = null; private rnd = rng(7); private un: (() => void) | null = null; private slide: number[] = []; private extra = ''; /** the dark stain a crowd makes in the water */ private stain: THREE.InstancedMesh; private out = -1; private sound = 0
  constructor(private ctx: Ctx) {
    const W = ctx.spaces.world, y = W.groundAt(RACK.x, RACK.z), g = shrimpGeo(), m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.15, transparent: true, opacity: 0.86, emissive: '#3a2a16', emissiveIntensity: 0.35 })
    this.hud = new FishHud(ctx); this.body = new THREE.InstancedMesh(g, m, N); { const q = m.clone(); q.color.set('#c9785a'); q.opacity = 1; q.transparent = false; q.emissive.set('#5a2414'); this.caught = new THREE.InstancedMesh(g, q, IN) } for (const b of [this.body, this.caught]) { b.frustumCulled = false; b.userData.lod = false; b.userData.noReflect = true; b.instanceMatrix.setUsage(THREE.DynamicDrawUsage); b.visible = false } W.scene.add(this.body); this.group.add(this.caught); this.group.name = 'shrimp-net'
    for (let i = 0; i < CROWDS; i++) this.crowds.push({ x: 0, z: 0, on: false, jumped: 0, dx: 0, dz: 0, left: 0, wait: i * 0.3, show: 0 }); for (let i = 0; i < N; i++) { const a = this.rnd() * 6.283, r = 0.12 + Math.sqrt(this.rnd()) * 0.5; this.shrimps.push({ x: 0, y: -99, z: 0, yaw: a, ox: Math.cos(a) * r, oz: Math.sin(a) * r, t: -1, fx: 0, fz: 0, tx: 0, tz: 0, in: true, high: 0 }) }
    for (let i = 0; i < IN; i++) this.swims.push({ x: (this.rnd() - 0.5) * 0.8, y: this.rnd(), z: this.rnd(), r: this.rnd() * 6.283 })
    { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d')!; for (let k = 0; k < 90; k++) { const a = k * 2.4, q = Math.sqrt(k / 90) * 42; const G = x.createRadialGradient(64 + Math.cos(a) * q, 64 + Math.sin(a) * q, 0, 64 + Math.cos(a) * q, 64 + Math.sin(a) * q, 15); G.addColorStop(0, 'rgba(255,255,255,.4)'); G.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = G; x.fillRect(0, 0, 128, 128) }
      this.stain = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4a2412', map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.8, depthWrite: false }), CROWDS); this.stain.frustumCulled = false; this.stain.userData.noReflect = true; this.stain.renderOrder = 1; this.stain.visible = false; W.scene.add(this.stain) }
    // two forked posts with a crosspiece, a bucket, and the net leaning on them
    const wood = new THREE.MeshStandardMaterial({ color: '#8d7355', roughness: 0.85 }), tin = new THREE.MeshStandardMaterial({ color: '#8fa0a4', roughness: 0.4, metalness: 0.6 }), rope = new THREE.MeshStandardMaterial({ color: '#cdb98a', roughness: 0.9 }), M2 = (q: THREE.BufferGeometry, a: THREE.Material, X = 0, Y = 0, Z = 0) => { const o = new THREE.Mesh(q, a); o.position.set(X, Y, Z); return o }
    clearGround(RACK.x, RACK.z, 1.6); const rack: THREE.Object3D[] = []; for (const s of [-0.62, 0.62]) { rack.push(M2(new THREE.CylinderGeometry(0.036, 0.05, 1.5, 9), wood, s, 0.55, 0)); for (const e of [-1, 1]) { const f = M2(new THREE.CylinderGeometry(0.018, 0.026, 0.24, 7), wood, s, 1.38, e * 0.06); f.rotation.x = e * 0.5; rack.push(f) } rack.push(M2(new THREE.TorusGeometry(0.05, 0.012, 6, 12).rotateX(Math.PI / 2), rope, s, 1.24, 0)) } rack.push(M2(new THREE.CylinderGeometry(0.03, 0.034, 1.6, 9).rotateZ(Math.PI / 2), wood, 0, 1.33, 0))
    const pail = M2(new THREE.LatheGeometry([[0, 0.01], [0.13, 0], [0.17, 0.3], [0.182, 0.305], [0.182, 0.32], [0.16, 0.315], [0.125, 0.03], [0, 0.03]].map(p => new THREE.Vector2(p[0], p[1])), 20), tin, 0.98, 0.02, 0.18); rack.push(pail, M2(new THREE.TorusGeometry(0.172, 0.006, 6, 20, Math.PI), tin, 0.98, 0.32, 0.18)); const r = new THREE.Group(); r.add(bake(rack)); this.still = r; r.position.set(RACK.x, y, RACK.z); r.rotation.y = RACK.yaw; r.name = 'net-rack'; W.scene.add(r); this.lean()
    W.colliders.add({ kind: 'box', x: RACK.x, z: RACK.z, hx: 0.75, hz: 0.12, yaw: RACK.yaw, y0: y - 1, y1: y + 1.4 }); this.sign = makeSign(ctx, RACK.x - 1.5, W.groundAt(RACK.x - 1.5, RACK.z - 0.4), RACK.z - 0.4, 3)
    ctx.interactables.add({ space: 'world', position: new THREE.Vector3(RACK.x, y + 0.4, RACK.z), radius: 2.4, priority: 1, prompt: () => this.on ? null : 'Take the shrimp net', interact: () => this.start() })
  }
  /** Back on the rack. */
  private lean() { const W = this.ctx.spaces.world; W.scene.add(this.group); this.group.position.set(RACK.x + Math.sin(RACK.yaw) * 0.34, this.still.position.y + 0.05, RACK.z + Math.cos(RACK.yaw) * 0.34); this.group.rotation.set(0.62, RACK.yaw + Math.PI, 0, 'YXZ'); this.group.rotation.set(-0.42, RACK.yaw, 0, 'YXZ'); this.caught.visible = false }
  start() {
    if (this.on) return; const c = this.ctx, p = c.player.position; this.on = true; this.state = 'push'; this.n = 0; this.v = this.lift = 0; this.t = this.told = 0; this.x = p.x; this.z = p.z; this.yaw = c.player.yaw; c.audio.play('pick', { at: p, volume: 0.5 }); this.body.visible = this.stain.visible = true; this.out = -1; c.spaces.world.scene.add(this.water.group); this.water.clear(); quiet.hides = () => true; for (const q of this.crowds) q.on = false; this.hold()
    const k: Carry = { sit: false, speed: 0, hands: this.hands, bars: this.bars, off: () => this.end(), at: (dt, o) => this.go(dt, o) }; this.carry = k; c.player.carry(k)
  }
  private carry: Carry | null = null
  private end() { if (!this.on) return; this.on = false; this.carry = null; quiet.hides = null; bar(this.ctx, null); this.hud.words(''); this.hud.close(); this.hud.leave(null); this.un?.(); this.un = null; this.body.visible = this.stain.visible = false; document.body.classList.remove('fishing'); this.water.group.removeFromParent(); this.ctx.player.object.rotation.z = 0; this.ctx.cam.focus(null); this.lean() }
  stop() { if (this.on) this.ctx.player.carry(null) }
  /** A new crowd somewhere ahead, in water of the right depth. */
  private settle(q: Crowd, i: number) {
    const near = this.crowds.some(o => o.on && Math.hypot(o.x - this.x, o.z - this.z) < 7), face = this.ctx.cam.yaw + Math.PI; for (let k = 0; k < 18; k++) { /* in front of the lens; and one of them always near */ const a = face + (this.rnd() - 0.5) * (k < 9 ? 1.3 : 2.4), r = near ? 6 + this.rnd() * 6 : 4.2 + this.rnd() * 2.2, x = this.x + Math.sin(a) * r, z = this.z + Math.cos(a) * r, d = depth(x, z); if (d < 0.18 || d > 0.55 || depth(x + 0.6, z) < 0.1 || depth(x - 0.6, z) < 0.1 || depth(x, z + 0.6) < 0.1 || depth(x, z - 0.6) < 0.1 || !canGo(x, z) || this.crowds.some(o => o !== q && o.on && Math.hypot(o.x - x, o.z - z) < 2.6)) continue
      q.x = x; q.z = z; q.on = true; q.show = 0; q.jumped = 0; q.left = EACH; for (let e = 0; e < EACH; e++) { const s = this.shrimps[i * EACH + e]; s.in = false; s.t = -1; s.x = x + s.ox; s.z = z + s.oz; s.yaw = this.rnd() * 6.283 } return }
    q.wait = 0.6
  }
  private leapTo(q: Crowd, i: number, dx: number, dz: number) {
    const far = 1.25 + this.rnd() * 0.5; let X = q.x + dx * far, Z = q.z + dz * far; const d = depth(X, Z); if (d < 0.1 || d > 0.62) { X = q.x - dx * far; Z = q.z - dz * far } q.x = X; q.z = Z; q.jumped++; q.wait = 0.5
    for (let e = 0; e < EACH; e++) { const s = this.shrimps[i * EACH + e]; if (s.in) continue; s.t = -this.rnd() * 0.16; s.fx = s.x; s.fz = s.z; s.tx = X + s.ox * 1.15; s.tz = Z + s.oz * 1.15; s.high = 0.12 + this.rnd() * 0.3; s.yaw = Math.atan2(dx, dz) + Math.PI + (this.rnd() - 0.5) * 0.7 } this.ctx.audio.play('nibble', { at: A.set(X, waterAt(X, Z), Z), volume: 0.5 })
  }
  private go(dt: number, o: THREE.Vector3): number {
    const c = this.ctx, I = c.input, W = c.spaces.world, here = depth(this.x, this.z); this.t += dt; if (this.un && this.state === 'push' && this.t > 0.05) { this.un(); this.un = null } /* a frame later, or Esc would open the pause as well */ const mx = I.move.x, my = I.move.y, mag = this.state === 'push' ? Math.min(1, Math.hypot(mx, my)) : 0, busy = this.t < 0.35 || !!c.ui.openPanel
    // it goes where it points, and turning it takes a moment: that is the whole art
    if (mag > 0.1 && !busy) { const cy = c.cam.yaw, want = Math.atan2(-Math.sin(cy) * my + Math.cos(cy) * mx, -Math.cos(cy) * my - Math.sin(cy) * mx), d = wrap(want - this.yaw); this.yaw += cl(d, -dt * 2.3, dt * 2.3); this.v += ((1.95 - 0.75 * cl(this.n / FULL)) * mag * (here > SHALLOW ? 1 : 1.35) * (Math.abs(d) > 1.6 ? 0.45 : 1) - this.v) * (1 - Math.exp(-dt * 5)) } else this.v *= Math.exp(-dt * 6)
    const X = this.x, Z = this.z; if (this.v > 0.2 && depth(X + Math.sin(this.yaw) * (AHEAD + 0.3), Z + Math.cos(this.yaw) * (AHEAD + 0.3)) > DEEP - 0.04) { /* it turns along the shore by itself, to whichever side is shallower */ const d = (e: number) => depth(X + Math.sin(this.yaw + e) * (AHEAD + 0.3), Z + Math.cos(this.yaw + e) * (AHEAD + 0.3)); this.yaw += (d(0.7) < d(-0.7) ? 1 : -1) * dt * 3.6 }
    H.set(X + Math.sin(this.yaw) * this.v * dt, 0, Z + Math.cos(this.yaw) * this.v * dt); H.y = W.groundAt(H.x, H.z, o.y); resolve(H, 0.3, W.colliders); const y1 = W.groundAt(H.x, H.z, o.y), ax = H.x + Math.sin(this.yaw) * AHEAD, az = H.z + Math.cos(this.yaw) * AHEAD, dNow = depth(X + Math.sin(this.yaw) * AHEAD, Z + Math.cos(this.yaw) * AHEAD), dNext = depth(ax, az)
    if (canGo(H.x, H.z) && Math.abs(y1 - o.y) < 0.35 && !(dNext > DEEP && dNext > dNow)) { this.x = H.x; this.z = H.z } else { this.v *= Math.exp(-dt * 12); if (dNext > DEEP && this.told < c.time) { this.told = c.time + 5; this.note('It gets deep there. Along the shore is better.') } }
    o.set(this.x, W.groundAt(this.x, this.z, o.y), this.z); this.carry!.speed = this.v; this.at.copy(o)
    const wet = dNow > SHALLOW; this.lift += ((this.state === 'look' ? 1 : wet ? 0 : 0.28) - this.lift) * (1 - Math.exp(-dt * (this.state === 'look' ? 4 : 7))); this.pose(dt); this.shoals(dt, wet); this.water.tick(dt)
    if (this.state === 'push') {
      if (wet && this.v > 0.4) { A.copy(this.group.position); this.water.wake(A.x, waterAt(A.x, A.z), A.z, this.yaw, 0.5 + this.v * 0.25, 1.5); if ((this.step -= dt * this.v) < 0) { this.step = 0.8; ripple(A.x, A.z, 0.22); this.water.foam(A.x + Math.cos(this.yaw) * (this.rnd() - 0.5), waterAt(A.x, A.z), A.z - Math.sin(this.yaw) * (this.rnd() - 0.5), 0.5, 0.6) } if ((this.sound -= dt * this.v) < 0) { this.sound = 1.5; c.audio.play('splash', { at: A, volume: 0.1, pitch: 0.75 }) } } else this.water.wake(this.x, -99, this.z, 0, 0, 1)
      if (!busy) { if (I.pressed('interact')) { if (wet || this.n) this.raise(); else this.note('Down to the water with it first.') } else if (I.pressed('secondary')) { this.stop(); return this.yaw } }
      const full = this.n >= FULL * 0.8, first = fishLog.shrimps === 0; this.tip -= dt; this.hud.words(this.tip > 0 ? `<span>${this.words}</span>` : !wet ? `<span>${here > 0.02 || dNow > 0.02 ? 'A little deeper' : 'Push it down into the shallows'}</span>` : full ? '<span>Heavy. Lift it and look</span>' : first && !this.n ? '<span>Dark patches are shrimps. Push into one, and when it jumps, turn with it</span>' : this.n ? `<span>${this.n < 7 ? 'Something is moving in it' : this.n < 11 ? 'A few are in it' : this.n < 17 ? 'A dozen or so in it' : 'It is getting heavy'}</span>` : '<span>Look for dark patches in the water</span>', full && this.tip <= 0)
      if (this.state === 'push') bar(c, [{ a: 'interact', label: 'Lift the net' }, { a: 'secondary', label: 'Put it away' }], 'push')
    } else if (this.out > 0) { this.look(); if ((this.out -= dt) <= 0) { for (const h of this.shrimps) h.in = true; this.back(); this.note('They have gone back to what they were doing.') } } else { this.hud.words('');  if (Math.random() < dt * 16 * Math.exp(-this.t * 0.9)) this.water.drip(A.set(this.group.position.x + (Math.random() - 0.5) * 0.6, this.group.position.y + 0.05, this.group.position.z + (Math.random() - 0.5) * 0.4), waterAt(this.x, this.z)); this.look(); const a = this.hud.answer(I, dt); if (a !== null) this.pour(a) }
    return this.yaw
  }
  private words = ''; private note(s: string) { this.words = s; this.tip = 2.8 }
  /** The net in front, the pole under both paws. Lifted it comes up to the chest and lies level. */
  private hold() { this.group.rotation.order = 'YXZ'; this.pose(0) }
  private pose(_dt: number) {
    const g = this.group, k = this.lift, s = Math.sin(this.yaw), q = Math.cos(this.yaw), f = AHEAD + 0.03 * k, o = 0.11, x = this.x + s * f + q * o, z = this.z + q * f - s * o, bed = this.ctx.spaces.world.groundAt(x, z, this.at.y + 0.5), low = Math.max(bed, this.at.y - 0.25); g.position.set(x, low + 0.02 + (this.at.y + 0.56 - low) * ss(0, 1, k) + (settings.reducedMotion ? 0 : 0.008 * Math.sin(this.t * 9) * Math.min(1, this.v)), z); g.rotation.set(/* tipped back, and all of it slides into the bag */ -0.45 * ss(0, 0.8, k), this.yaw, 0)
    g.updateMatrixWorld(true); for (const [i, r] of [[0, FRONT], [1, BACK]] as const) { this.hands[i].set(0, 0.03 + Math.cos(LEAN) * r, -Math.sin(LEAN) * r).applyMatrix4(g.matrixWorld); /* which way the pole runs, for the paws to close round it */ this.bars[i].set(0, Math.cos(LEAN), -Math.sin(LEAN)).transformDirection(g.matrixWorld) }
    // those in it: a heap in the bag that will not lie still
    const m = Math.min(IN, this.n); this.caught.visible = m > 0; if (!m) return; this.caught.count = m; const t = this.ctx.time; for (let i = 0; i < m; i++) { const w = this.swims[i], hop = Math.max(0, Math.sin(t * 5 + w.r * 7)) ** 8 * 0.1; ONE.setScalar(0.135); M.compose(A.set(w.x * (1 - 0.35 * w.z), 0.07 + w.y * 0.05 * (m / IN) + hop, -0.1 - w.z * 0.4), Q.setFromEuler(E.set(0.3 * Math.sin(w.r * 3), w.r + hop * 9, 0.5 * Math.sin(w.r * 5))), ONE); this.caught.setMatrixAt(i, M) } this.caught.instanceMatrix.needsUpdate = true
  }
  private shoals(dt: number, wet: boolean) {
    const s = Math.sin(this.yaw), q = Math.cos(this.yaw), nx = this.x + s * AHEAD, nz = this.z + q * AHEAD, t = this.ctx.time
    this.crowds.forEach((c, i) => {
      if (!c.on) { if ((c.wait -= dt) < 0) this.settle(c, i); return } c.wait -= dt; const dx = c.x - nx, dz = c.z - nz, along = dx * s + dz * q, side = dx * q - dz * s
      if (Math.hypot(dx, dz) > 16 || !c.left || (c.jumped && c.wait < -0.8 && along < -0.45 && this.v > 0.4) /* passed: they have gone */ || depth(c.x, c.z) < 0.08) { c.on = false; c.wait = 0.4 + this.rnd(); for (let e = 0; e < EACH; e++) this.shrimps[i * EACH + e].in = true; return }
      // twice they get out of the way; the third time they are too tired
      if (wet && this.state === 'push' && this.v > 0.35 && c.jumped < 2 && c.wait < 0 && along > 0 && along < 1.15 && Math.abs(side) < 1.1) { const cy = this.ctx.cam.yaw + Math.PI, off = wrap(this.yaw - cy), o = /* never round behind the lens, where nobody sees them */ Math.abs(off) > 0.9 ? -Math.sign(off) : side === 0 ? (this.rnd() < 0.5 ? 1 : -1) : Math.sign(side), a = 0.72 + this.rnd() * 0.35; this.leapTo(c, i, s * Math.cos(a) + q * o * Math.sin(a), q * Math.cos(a) - s * o * Math.sin(a)) }
      else if (this.rnd() < dt * 3) { const h = this.shrimps[i * EACH + Math.floor(this.rnd() * EACH)]; if (!h.in && h.t <= -1 && this.rnd() < 0.6) { h.t = 0; h.fx = h.x; h.fz = h.z; h.tx = h.x + (this.rnd() - 0.5) * 0.4; h.tz = h.z + (this.rnd() - 0.5) * 0.4; h.high = 0.2 + this.rnd() * 0.22 } ripple(c.x + (this.rnd() - 0.5) * 0.6, c.z + (this.rnd() - 0.5) * 0.6, 0.16); this.water.rings(c.x + (this.rnd() - 0.5) * 0.7, waterAt(c.x, c.z), c.z + (this.rnd() - 0.5) * 0.7, 0.75, 1.6) }
    })
    for (let i = 0; i < N; i++) { const h = this.shrimps[i]; if (h.in || depth(h.x, h.z) < 0.05 && h.t <= -1) { this.body.setMatrixAt(i, OFF); continue } const w = waterAt(h.x, h.z), bed = heightAt(h.x, h.z), rest = bed + Math.max(0.03, (w - bed) * 0.6); let y = rest, pitch = 0
      if (h.t > -1) { h.t += dt; const u = cl(h.t / 0.55); h.x = h.fx + (h.tx - h.fx) * u; h.z = h.fz + (h.tz - h.fz) * u; y = rest + (w + h.high - rest) * Math.sin(u * Math.PI); if (this.out > 0) y = this.group.position.y + (rest - this.group.position.y) * u * u + h.high * 0.6 * Math.sin(u * Math.PI); pitch = -0.9 * Math.cos(u * Math.PI); if (u >= 1) { h.t = -1; if (this.rnd() < 0.3) this.water.rings(h.x, w, h.z, 0.35, 0.8) } } else h.yaw += Math.sin(t * 0.7 + i) * dt * 0.5
      const dx = h.x - nx, dz = h.z - nz, along = dx * s + dz * q, side = dx * q - dz * s; if (wet && this.state === 'push' && this.v > 0.25 && Math.abs(along) < 0.24 && Math.abs(side) < HALF && y < w + 0.3 && this.n < FULL) { h.in = true; this.n++; this.crowds[Math.floor(i / EACH)].left--; if (this.n % 4 === 1) this.ctx.audio.play('nibble', { at: A.set(h.x, w, h.z), volume: 0.35, pitch: 1.2 + this.n * 0.012 }); this.body.setMatrixAt(i, OFF); continue }
      ONE.setScalar(0.19); M.compose(A.set(h.x, y, h.z), Q.setFromAxisAngle(UP, h.yaw).multiply(Q2.setFromEuler(E.set(pitch, 0, 0))), ONE); this.body.setMatrixAt(i, M) } this.body.instanceMatrix.needsUpdate = true
    this.crowds.forEach((c, i) => { c.show += ((c.on && !(c.jumped && c.wait > 0.1) ? 0.35 + 0.65 * c.left / EACH : 0) - c.show) * Math.min(1, dt * 5); if (c.show < 0.02) { this.stain.setMatrixAt(i, OFF); return } const z = (1.95 + 0.08 * Math.sin(t * 2.3 + i)) * Math.sqrt(c.show); M.makeRotationY(t * 0.12 + i); M.scale(ONE.set(z, 1, z)); M.setPosition(c.x, waterAt(c.x, c.z) + 0.06, c.z); this.stain.setMatrixAt(i, M) }); this.stain.instanceMatrix.needsUpdate = true
  }
  private raise() {
    const c = this.ctx, n = this.n; this.state = 'look'; document.body.classList.add('fishing'); this.t = 0; this.v = 0; bar(c, []); /* the button under the finger is gone, and with it the news that the finger was lifted */ c.input.simulate('interact', false); const p = this.group.position; this.water.burst(p.x, waterAt(p.x, p.z), p.z, 0.7); c.audio.play('fish-out', { at: p, volume: 0.6 }); this.extra = ''; if (n >= 6 && this.rnd() < 0.55) { let r = this.rnd() * EXTRAS.reduce((a, e) => a + e[0], 0); for (const e of EXTRAS) if ((r -= e[0]) <= 0) { this.extra = e[1]; break } }
    const best = n > 0 && fishLog.net(n), rig = (c.player as unknown as { rig: { mood(m: string): void } }).rig; if (n) rig.mood('happy'); this.un = c.input.lock('net')
    this.hud.card({ name: n ? `${say(n)} shrimp${n === 1 ? '' : 's'}` : 'Water, mostly', latin: n ? 'Crangon crangon' : undefined, size: n ? `${n}` : undefined, mark: best && fishLog.shrimps > n ? 'The most so far' : undefined, text: n ? (this.extra || (n >= 30 ? 'All of them talking at once.' : n >= 12 ? 'You can see right through them, which they do not seem to know.' : 'A small audience.')) : 'It ran out again, quite politely. They are the dark patches.', keep: n >= SHRIMPS_EACH ? 'Keep' : undefined, let: n ? 'Pour back' : undefined, on: 'Go on' })
  }
  /** From the side and above, into the mouth of the net, with whoever holds it on the left and the card on the right. */
  private look() { const s = Math.sin(this.yaw), q = Math.cos(this.yaw), p = this.group.position, wide = innerWidth > innerHeight, f = 1.05, d = 1.75; A.set(p.x + s * f - q * d, this.at.y + 1.95, p.z + q * f + s * d); B.set(p.x - s * (wide ? 0.12 : 0.4), this.at.y + (wide ? 0.6 : 0.4), p.z - q * (wide ? 0.12 : 0.4)); if (wide) { B.x += s * 0.3; B.z += q * 0.3 } if (this.t > 0.25) this.ctx.cam.focus({ position: A, target: B, fov: innerWidth > innerHeight ? 44 : 58, soft: 0.5 }) }
  private pour(keep: boolean) {
    const c = this.ctx, n = this.n, p = this.group.position; this.hud.close(); if (keep && n < SHRIMPS_EACH) keep = false; if (keep) c.inventory.add('shrimps', Math.floor(n / SHRIMPS_EACH), p.clone()); else if (n) { // out they go, over the bar and in all directions, and the picture stays until they are in
      this.water.burst(p.x + Math.sin(this.yaw) * 0.6, waterAt(p.x, p.z), p.z + Math.cos(this.yaw) * 0.6, 0.8); c.audio.play('fish-in', { at: p, volume: 0.6 }); let k = 0; for (let i = 0; i < CROWDS && k < n; i++) { const o = this.crowds[i]; o.on = false; o.wait = 2.5; for (let e = 0; e < EACH && k < n; e++, k++) { const h = this.shrimps[i * EACH + e], a = this.yaw + (this.rnd() - 0.5) * 1.8, l = 0.7 + this.rnd() * 1.1; h.in = false; h.t = -0.28 * this.rnd(); h.fx = p.x + (this.rnd() - 0.5) * 0.6; h.fz = p.z + (this.rnd() - 0.5) * 0.6; h.tx = p.x + Math.sin(a) * l; h.tz = p.z + Math.cos(a) * l; h.x = h.fx; h.z = h.fz; h.high = 0.55 + this.rnd() * 0.25; h.yaw = a } } this.out = 1.25 }
    this.n = 0; if (this.out > 0) return; this.back()
    if (keep) this.note(`${Math.floor(n / SHRIMPS_EACH) === 1 ? 'One portion' : `${say(Math.floor(n / SHRIMPS_EACH))} portions`} in the bucket. Fish like them, too.`)
  }
  /** On with the pushing. */
  private back() { this.state = 'push'; this.t = 0; this.out = -1; document.body.classList.remove('fishing'); this.ctx.cam.focus(null); (this.ctx.player as unknown as { rig: { mood(m: string): void } }).rig.mood('neutral') }
  /** Every frame, whether somebody has it or not. */
  tick() { this.sign?.tick(); if (this.on && this.ctx.space.id !== 'world') this.stop(); if (!this.on) { const c = this.ctx.cam.camera.position, near = Math.hypot(c.x - RACK.x, c.z - RACK.z) < 120; this.still.visible = this.group.visible = near } else this.group.visible = true }
}
