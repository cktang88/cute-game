/** Fishing itself: aim, cast, watch the float, strike, play the fish, hold it up, let it go or keep it. docs/refs/fishing.md */
import * as THREE from 'three'
import type { Ctx, Held } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { ACTS, chan, type Ch } from '../critters/acts.ts'
import type { Player } from '../critters/player.ts'
import { Splash } from './splash.ts'
import { treeList } from '../world/flora/api.ts'
import { heightAt, waterAt } from '../world/layout.ts'
import { ripple } from '../world/water.ts'
import { FishHud, key } from './hud.ts'
import { FINDS, kindOf, NOTES, type Kind } from './kinds.ts'
import { fishLog } from './log.ts'
import { buildFind } from './finds.ts'
import { buildFish, swim, type FishModel } from './model.ts'
import { Rod } from './rod.ts'
import { depthAt, pickKind, pickSize, reachable, WATER_NAME, waterOf } from './water.ts'

type Phase = 'ready' | 'cast' | 'wait' | 'bite' | 'play' | 'land' | 'show' | 'free' | 'away'
/** Where somebody fishes from. A seat and a direction, or just where they stand. */
export interface Spot { seat?: THREE.Vector3; yaw: number; /** how far round they may turn */ turn: number; far: number; /** well above the water */ high?: boolean; /** of the float */ color?: string; /** where the rod leans meanwhile */ rest?: { butt: THREE.Vector3; over: THREE.Vector3 }; onStart?(): void; onEnd?(): void }
const cl = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a: number, b: number, v: number) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t) }, mix = (a: number, b: number, t: number) => a + (b - a) * t, wrap = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2
// ---- poses: one entry in the critters' table whose key is rewritten every frame
type Pose = Partial<Record<Ch, number>>
const KEY: { t: number } & Pose = { t: 0, w: 1 }, KEY2 = KEY as typeof KEY
ACTS.fishing = { dur: 1e9, hit: 1e9, keys: [KEY, { ...KEY, t: 1e9 }] }
const LAST = ACTS.fishing.keys[1] as typeof KEY
/** Paws as they are written in acts.ts: left x is +, right x is -. */
const P = (Lx: number, Ly: number, Lz: number, Rx: number, Ry: number, Rz: number, x: Pose = {}): Pose => ({ Lx, Ly, Lz, Rx: -Rx, Ry, Rz, w: 1, ...x })
const POSE = {
  hold: P(0.05, 0.46, 0.3, 0.1, 0.4, 0.2, { pitch: 0.03 }), wind: P(0.0, 0.66, 0.16, 0.2, 0.68, 0.02, { twist: -0.32, pitch: -0.1, headP: -0.05, crouch: 0.02 }), throw: P(0.06, 0.56, 0.36, 0.09, 0.5, 0.3, { pitch: 0.16, twist: 0.12, headP: -0.08 }),
  pull: P(0.045, 0.56, 0.25, 0.09, 0.46, 0.16, { pitch: -0.34, crouch: 0.05 }), show: P(0.17, 0.25, 0.4, 0.17, 0.25, 0.4, { smile: 0.5, pitch: -0.1, headP: -0.06 }), free: P(0.13, 0.4, 0.34, 0.13, 0.4, 0.34, { pitch: 0.22, smile: 0.3 }),
}
const SMALL = P(0.12, 0.3, 0.45, 0.12, 0.3, 0.45, { smile: 0.5, pitch: 0.02, headP: 0.06 }), LARGE = P(0.2, 0.2, 0.38, 0.2, 0.2, 0.38, { smile: 0.5, pitch: -0.24, headP: 0.1 })
const V = () => new THREE.Vector3(), A = V(), B = V(), F = V(), R = V(), HR = V(), HL = V(), DIR = V(), BUTT = V(), AIM = V()
/** Length on screen in metres: small ones a good deal larger than life, large ones about as they are. */
const shown = (cm: number) => cm < 60 ? 0.42 + cm * 0.0075 : 0.87 + (cm - 60) * 0.004
const GEMS = ['quartz', 'amber', 'amethyst', 'aquamarine', 'moonstone', 'sunopal']
const LOST = ['You held, it pulled, and the line gave.', 'Gone. It would have liked more line.', 'It pulled harder than the line did.'], EARLY = ['A little early. It heard.', 'Not yet. That was only a look.'], LATE = ['It thought better of it.', 'Off it went. They do come back.']
/** The dark shape of a fish from above, soft at the edge. Nose towards +z. */
function makeShade() {
  const w = 48, h = 96, d = new Uint8Array(w * h * 4).fill(255); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = Math.abs((i + 0.5) / w * 2 - 1), t = (j + 0.5) / h, body = t > 0.2 ? 0.36 * Math.sin(Math.min(1, (t - 0.12) / 0.8) * Math.PI) ** 0.7 : 0, tail = t < 0.26 ? 0.08 + (0.26 - t) * 1.5 : 0, k = Math.max(body, t < 0.06 ? 0 : tail); d[(j * w + i) * 4 + 3] = 255 * ss(0.16, -0.16, x - k) * ss(0.02, 0.12, t) * ss(1, 0.88, t) }
  const tx = new THREE.DataTexture(d, w, h); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: '#06222b', map: tx, transparent: true, opacity: 0, depthWrite: false })); m.renderOrder = 2; return m
}
export class Play {
  phase: Phase | null = null; hud: FishHud; private rod = new Rod(); private water = new Splash(); private side = 0.62; private leap = -1; private leapY = 0; private sideTo = 0.62; private mouth = new THREE.Vector3(); private sideYaw = 0; private near: ReturnType<typeof treeList> = []; private fight = 0; private zoom = 0; private un: (() => void) | null = null; private t = 0; private spot!: Spot; private base = 0; private yaw = 0; private power = 0; private armed = false
  private pose: Pose = {}; private rodEl = 0.5; private rodAz = 0; private rodElV = 0; private spin = 0
  float = V(); private from = V(); private to = V(); private fy = 0; private fv = 0; private lay = 0; private wy = 0
  kind: Kind | null = null; private cm = 0; private len = 0.3; private gem = 'quartz'; private fish: FishModel | null = null; private fp = V(); private fyaw = 0; private come = 0; private nibbles: number[] = []; private biteAt = 0; private dBank = 1.5
  tension = 0; private dist = 0; private az = 0; private azTo = 0; private stam = 1; private run = 0; private runFor = 0; private rest = 0; private strain = 0
  private ptr = false; private ptrNew = false; private mouse = 0; private ring: THREE.Mesh; private shade = makeShade(); private reel: Held | null = null; private wire: Held | null = null; private quiet = 0; private note = ''; private noteT = 0; private choose = -1; private twitch = 0; private wake = 0; private wantBack = false; private view = -0.17; private look = V(); private rnd = Math.random
  /** developer mode */ force: { kind?: string; now?: boolean } = {}
  constructor(private ctx: Ctx) {
    { const m = this.rod.line.material as THREE.MeshBasicMaterial; this.rod.line.onBeforeRender = (_r, _s, cam) => { m.opacity = cam === ctx.cam.camera ? 0.8 : 0 } } // a hair-thin line only makes dots in the mirror of the lake
    this.hud = new FishHud(ctx); this.hud.onBack = () => { this.wantBack = true }; const m = new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.55, depthWrite: false, depthTest: false }); this.ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.345, 44).rotateX(-Math.PI / 2), m); this.ring.renderOrder = 4; this.ring.visible = false
    const cv = ctx.renderer.domElement; cv.addEventListener('pointerdown', e => { if (!this.phase || e.pointerType === 'mouse' && e.button !== 0) return; this.ptr = this.ptrNew = true }); addEventListener('pointerup', () => { this.ptr = false }); addEventListener('pointercancel', () => { this.ptr = false }); addEventListener('pointermove', e => { if (this.phase) this.mouse += Math.abs(e.movementX) < 200 ? e.movementX : 0 })
  }
  get busy() { return this.phase !== null }
  private get p() { return this.ctx.player as Player }
  start(s: Spot) {
    if (this.phase) return; const c = this.ctx, W = c.spaces.world.scene; this.spot = s; this.base = this.yaw = s.yaw; this.un = c.input.lock('fishing'); document.body.classList.add('fishing'); this.rod.paint(s.color ?? '#d23a32'); s.onStart?.(); c.cam.yaw = s.yaw + Math.PI; if (s.seat) c.player.sit(s.seat.clone(), s.yaw); else { c.player.velocity.set(0, 0, 0); c.player.yaw = s.yaw }
    this.pose = { ...POSE.hold, w: 0 }; this.apply(this.pose, 1); void this.p.rig.act('fishing'); W.add(this.rod.group, this.ring, this.shade, this.water.group); this.water.clear(); this.leap = -1; this.pickSide(); this.rodEl = 0.9; this.rodAz = 0; this.go('ready'); this.wake = this.power = 0; this.armed = false; this.choose = -1; this.noteT = 0; this.ptr = this.ptrNew = false
  }
  /** Rod down. Moving afterwards gets up from a seat, as always. */
  stop() { if (!this.phase || this.phase === 'away') return; this.drop(); this.hud.words(''); this.hud.line(null); this.hud.close(); this.hud.leave(null); this.ring.visible = false; this.reel?.stop(); this.wire?.stop(); this.reel = this.wire = null; this.go('away'); this.ctx.cam.focus(null); ACTS.fishing.dur = 1e9; if (this.p.rig.acting) void this.p.rig.act('fishing-end'); this.rod.group.removeFromParent(); this.ring.removeFromParent(); this.shade.removeFromParent(); this.water.group.removeFromParent(); document.body.classList.remove('fishing'); this.spot.onEnd?.() }
  private go(p: Phase) { this.phase = p; this.t = 0 }
  private drop() { if (this.fish) { this.fish.removeFromParent(); this.fish = null } this.kind = null }
  private tell(s: string, sec = 2.6) { this.note = s; this.noteT = sec }
  private apply(to: Pose, k: number) { for (const c in chan) { const n = c as Ch, v = (this.pose[n] ?? 0) + ((to[n] ?? 0) - (this.pose[n] ?? 0)) * k; this.pose[n] = v; KEY2[n] = v; LAST[n] = v } }
  /** The next fish makes up its mind. */
  private plan() {
    const c = this.ctx, w = waterOf(this.float.x, this.float.z), first = fishLog.total === 0; const odd = this.force.kind ? FINDS.find(f => f.id === this.force.kind) : fishLog.total > 1 && this.rnd() < 0.09 ? FINDS[!fishLog.finds()['fish-boot'] && this.rnd() < 0.5 ? 0 : this.rnd() < 0.6 ? 1 : 2] : null; this.kind = odd ?? (this.force.kind ? kindOf(this.force.kind) : pickKind(w, c.clock.hour, this.rnd(), first)); this.cm = pickSize(this.kind, this.rnd()); if (first) this.cm = Math.max(this.cm, this.kind.cm[1])
    const n = { dip: 1 + Math.floor(this.rnd() * 2), bob: 2 + Math.floor(this.rnd() * 2), lift: 1, slide: 1, run: 0 }[this.kind.bite]; this.biteAt = this.force.now ? 1.2 : (first ? 7 : 7 + this.rnd() * 10); this.nibbles = this.force.now ? [] : Array.from({ length: n }, (_, i) => this.biteAt - (n - i) * (1 + this.rnd() * 0.7) - 0.4); this.t = 0
    this.fish?.removeFromParent(); if (odd?.find === 'gem') this.gem = GEMS[Math.floor(this.rnd() ** 1.7 * GEMS.length)]; const f = this.fish = odd ? buildFind(odd.find!, this.ctx.items, this.gem) : buildFish(this.kind.id, this.kind.shape, this.kind.skin, 7); this.len = shown(this.cm); f.scale.setScalar(this.len); f.userData.lod = false; f.rotation.order = 'YXZ'; const a = this.yaw + (this.rnd() - 0.5) * 2.4; this.come = odd ? -1 : 6; if (odd) f.scale.setScalar(this.len = odd.find === 'boot' ? 0.36 : odd.find === 'gem' ? 0.3 : 0.4); this.fyaw = a + Math.PI; this.fp.set(this.float.x + Math.sin(a) * 6, 0, this.float.z + Math.cos(a) * 6); f.visible = false; this.ctx.spaces.world.scene.add(f)
  }
  private bed(x: number, z: number, y: number) { return Math.max(heightAt(x, z) + 0.1, Math.min(this.wy - 0.05, y)) }
  update(dt: number) {
    if (!this.phase) return; const c = this.ctx, I = c.input, pl = this.p; if (this.phase === 'away') { if ((this.t += dt) > 0.05) { this.un?.(); this.un = null; this.phase = null } return }
    this.t += dt; const press = I.pressed('interact') || this.ptrNew, hold = I.down('interact') || this.ptr, calm = settings.reducedMotion, easy = settings.easyFishing; this.ptrNew = false
    const back = this.wantBack; this.wantBack = false; if (back || I.pressed('cancel') || (I.pressed('back') && (this.phase === 'ready' || this.phase === 'wait'))) { if (this.phase === 'show') this.choose = 0; else if (this.phase === 'ready') { this.stop(); return } else if (this.phase !== 'land' && this.phase !== 'free') { this.drop(); this.go('ready'); this.power = 0; this.armed = false } }
    if (c.space.id !== 'world') { this.stop(); return }
    const H = pl.position; F.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); R.set(-F.z, 0, F.x); let want: Pose = POSE.hold, el = 0.42, az = 0, bend = 0.03, slack = 0.6, k = 9, reel = 0
    const mv = I.move.x; let words = '', now = false
    switch (this.phase) {
      case 'ready': {
        this.yaw = this.base + cl(wrap(this.yaw - mv * dt * 1.1 - this.mouse * 0.0025 * settings.sensitivity - this.base), -this.spot.turn, this.spot.turn); pl.yaw = this.yaw
        if (!hold) { if (this.power > 0.02 && this.armed) { const g = this.aimAt(); if (g) { this.to.set(g.x, waterAt(g.x, g.z), g.z); this.go('cast'); c.audio.play('cast', { at: H }); break } this.tell('There is not enough water that way.') } this.power = 0; this.armed = true } else if (this.armed) this.power = Math.min(1, this.power + dt / 1.25)
        const g = this.aimAt(); this.ring.visible = !!g; if (g) { this.wy = waterAt(g.x, g.z); AIM.set(g.x, this.wy + 0.03, g.z); this.ring.position.lerp(AIM, this.ring.position.distanceTo(AIM) > 6 ? 1 : 1 - Math.exp(-dt * 14)); const s = 1.25 - 0.35 * this.power + (calm ? 0 : 0.04 * Math.sin(c.time * 3)); this.ring.scale.set(s, 1, s); (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.45 * this.power }
        want = this.power > 0 ? this.lean(POSE.hold, POSE.wind, ss(0, 0.6, this.power)) : POSE.hold; el = mix(0.75, 2.25, ss(0, 0.8, this.power)); words = this.power > 0 ? `<span>Let go to cast</span>` : `<span>${key('use')} ${key('use') ? 'Hold' : 'Press and hold'}, then let go to cast</span>${fishLog.total < 2 ? `<span class="soft">${key('back') ? 'Look' : 'Swipe'} left or right to aim</span>` : ''}${key('back') ? `<span class="soft">${key('back')} Stop</span>` : ''}`
        this.float.copy(this.rod.tip); this.float.y -= 0.42; slack = 0; break }
      case 'cast': {
        const q = this.t; want = POSE.throw; k = 20; el = q < 0.12 ? 1.6 : 0.3; bend = q < 0.2 ? 0.55 : 0.05; this.ring.visible = q < 0.8; if (q < 0.17) { this.float.copy(this.rod.tip); this.from.copy(this.rod.tip); slack = 0; break }
        const u = cl((q - 0.17) / 0.8); this.float.lerpVectors(this.from, this.to, u); this.float.y += Math.sin(u * Math.PI) * (1.1 + this.from.distanceTo(this.to) * 0.1); slack = 0.25
        if (u >= 1) { this.float.copy(this.to); this.wy = this.to.y; this.fy = 0; this.fv = -1.6; this.lay = 0; ripple(this.to.x, this.to.z, 0.35); this.water.burst(this.to.x, this.wy, this.to.z, 0.35); c.audio.play('plop', { at: this.to }); fishLog.cast(); this.go('wait'); this.plan(); this.ring.visible = false } break }
      case 'wait': case 'bite': {
        const bite = this.phase === 'bite', b = this.kind!.bite; this.floatTick(dt); this.yaw = this.base + cl(wrap(this.yaw - this.base), -this.spot.turn, this.spot.turn)
        // who is coming to look
        const f = this.fish!; f.visible = this.t > this.biteAt - this.come || bite; if (f.visible) { const left = bite ? 0 : Math.max(0, this.biteAt - this.t), near = this.len * 0.5; const r = bite ? 0 : 0.12 + 5 * ss(0, this.come, left) ** 1.4; A.set(this.float.x + Math.sin(this.fyaw + Math.PI + Math.sin(left * 1.3) * 0.5) * (r + near), 0, this.float.z + Math.cos(this.fyaw + Math.PI + Math.sin(left * 1.3) * 0.5) * (r + near)); B.copy(this.fp); this.fp.x += (A.x - this.fp.x) * Math.min(1, dt * 3); this.fp.z += (A.z - this.fp.z) * Math.min(1, dt * 3); this.fp.y = this.bed(this.fp.x, this.fp.z, this.wy - 0.14 - this.len * 0.25); f.position.copy(this.fp); const aim = Math.atan2(this.float.x - this.fp.x, this.float.z - this.fp.z); f.rotation.y += wrap(aim - f.rotation.y) * Math.min(1, dt * 5); f.rotation.x = -0.12; swim(f, c.time, cl(B.distanceTo(this.fp) / dt / 1.5)) }
        if (!bite) {
          if (this.nibbles.length && this.t > this.nibbles[0]) { this.nibbles.shift(); this.fv -= b === 'dip' ? 0.75 : 1.05; ripple(this.float.x, this.float.z, 0.2); this.water.rings(this.float.x, this.wy, this.float.z, 1.1, 1); c.audio.play('nibble'); this.twitch = 0.6 }
          if (b === 'lift' && this.t > this.biteAt - 4 && Math.random() < dt * 5) ripple(this.float.x + (Math.random() - 0.5) * 0.8, this.float.z + (Math.random() - 0.5) * 0.8, 0.16)
          if (this.t > this.biteAt) { this.go('bite'); ripple(this.float.x, this.float.z, 0.6); this.water.burst(this.float.x, this.wy, this.float.z, 0.9); c.audio.play('bite'); break }
          if (press) { if (this.nibbles.length && this.t > this.biteAt - 5 || !this.nibbles.length && this.kind!.bite !== 'run' && this.t > this.biteAt - 2) { this.tell(EARLY[Math.floor(Math.random() * EARLY.length)]); this.shoo(); this.plan() } else { this.fv += 0.5; ripple(this.float.x, this.float.z, 0.3); if (this.biteAt - this.t > 7) this.biteAt -= 0.8 } }
          words = `<span>Watch the float</span>${key('back') ? `<span class="soft">${key('back')} Reel in</span>` : ''}`
        } else {
          words = `<span>${key('use')} ${key('use') ? 'Now' : 'Press now'}</span>`; now = true; if (press) { this.hook(); break }
          if (this.t > (easy ? 5 : 1.9)) { this.tell(LATE[Math.floor(Math.random() * LATE.length)]); this.shoo(); this.go('wait'); this.plan() }
        }
        bend = bite ? 0.22 : 0.03; el = this.spot.high && H.y - this.wy > 2.2 ? -0.12 : 0.4; az = wrap(Math.atan2(this.float.x - H.x, this.float.z - H.z) - this.yaw); slack = bite ? 0.12 : this.spot.high && H.y - this.wy > 2.2 ? 0.2 : 0.55; if (!words) words = ''; break }
      case 'play': {
        const f = this.fish!, [str, endure, often] = this.kind!.fight, tired = 1 - this.stam; const auto = easy, pulling = auto ? this.run < 0.4 || this.tension < 0.6 : hold
        if (this.runFor > 0) this.runFor -= dt; else if (!this.kind!.find && (this.rest -= dt) < 0) { this.rest = mix(4.6, 1.8, often) + this.rnd() * 1.6 + tired * 1.5; this.runFor = (1.3 + this.rnd() * 1.3 * (0.4 + 0.6 * often)) * (0.55 + 0.45 * this.stam); this.azTo = cl(this.azTo + (this.rnd() - 0.5) * 1.5, -0.75, 0.75); if (this.stam > 0.25) { c.audio.play('splash', { at: this.fp, volume: 0.2 + str * 0.25, pitch: 1.05 - str * 0.3 }); const deep = ['fish-tench', 'fish-eel', 'fish-bream'].includes(this.kind!.id) || !!this.kind!.find; if (!deep && this.rnd() < 0.45) { this.leap = 0; this.water.burst(this.fp.x, this.wy, this.fp.z, 1 + str * 0.6) } else this.water.burst(this.fp.x, this.wy, this.fp.z, 0.45 + str * 0.4) } }
        this.run += ((this.runFor > 0 ? 1 : 0) - this.run) * (1 - Math.exp(-dt * 6)); const force = this.run * (0.62 + 0.38 * str) * (0.6 + 0.4 * this.stam)
        const against = !auto && pulling && this.run > 0.35, give = fishLog.total ? mix(1.3, 0.8, str) : 2.4; const goal = against ? 0.7 + 0.3 * this.strain / give : pulling ? 0.4 + 0.3 * force : 0.13 + 0.25 * force; this.tension += cl(goal - this.tension, -dt * 2, dt * 0.95); const sp = pulling ? (0.45 + tired * 0.4) * (1 - (auto ? 0.9 : 1.7) * this.run) : -this.run * (0.6 + str * 1.3); this.dist = Math.min(this.spot.far + 4, this.dist - sp * dt); this.stam = Math.max(0, this.stam - dt * (0.03 + this.tension * 0.09 + (!pulling && this.run > 0.35 ? 0.14 : 0)) / (0.3 + endure)); reel = pulling ? sp : 0; this.spin += sp * dt * 1.5
        this.az += (this.azTo - this.az) * Math.min(1, dt * (0.5 + this.run * 1.6)); let a = this.yaw + this.az; let X = H.x + Math.sin(a) * this.dist, Z = H.z + Math.cos(a) * this.dist; if (depthAt(X, Z) < 0.2 && this.dist > this.dBank + 0.4) { this.azTo *= 0.8; this.az *= 1 - Math.min(1, dt * 3); a = this.yaw + this.az; X = H.x + Math.sin(a) * this.dist; Z = H.z + Math.cos(a) * this.dist }
        B.copy(this.fp); const top = tired > 0.55 || this.tension > 0.62; this.fp.set(X, 0, Z); this.fp.y = this.bed(X, Z, this.wy - mix(0.3, 0.07, top ? 1 : 0.4)) * 0.12 + B.y * 0.88; const vx = this.fp.x - B.x, vz = this.fp.z - B.z, away = this.run > 0.4 ? Math.atan2(vx, vz) : Math.atan2(H.x - X, H.z - Z); f.visible = true; f.position.copy(this.fp); f.rotation.y += wrap(away - f.rotation.y) * Math.min(1, dt * 6); f.rotation.z = tired > 0.6 ? 0.9 * ss(0.6, 1, tired) * Math.sin(c.time * 1.4) : 0; f.rotation.x = 0; swim(f, c.time, 0.3 + 0.7 * this.run); this.leapY = 0
        if (this.leap >= 0) { this.leap += dt / (0.78 + this.len * 0.25); const l = this.leap, up = 0.55 + this.len * 0.8; this.leapY = Math.sin(Math.min(1, l) * Math.PI) * up; f.position.y = this.wy - 0.06 + this.leapY; { const cy = Math.atan2(c.cam.camera.position.x - X, c.cam.camera.position.z - Z); f.rotation.y = cy + (wrap(away - cy) > 0 ? 1.35 : -1.35) } f.userData.glow(0.6); f.rotation.x = -0.95 * Math.cos(Math.min(1, l) * Math.PI); f.rotation.z = Math.sin(l * 5) * 0.5; f.userData.bend.x = 0.05; f.userData.bend.y = c.time * 26; f.userData.bend.z = 1.15 * Math.sin(l * 6 + 0.5); f.scale.setScalar(this.len * (1 + 0.7 * ss(0, 0.2, l) * ss(1, 0.85, l))); for (let i = 0; i < 3; i++) if (Math.random() < dt * 45) this.water.drip(B.set(0, 0, -0.55 + Math.random() * 0.5).multiplyScalar(f.scale.x).applyQuaternion(f.quaternion).add(f.position), this.wy); if (l >= 1) { this.leap = -1; f.userData.glow(0.12); f.userData.bend.z = 0; f.scale.setScalar(this.len); this.water.burst(X, this.wy, Z, 0.8 + this.len * 0.6); c.audio.play('splash', { at: this.fp, volume: 0.3, pitch: 0.95 }) } }
        { const g = 0.32 + this.len * 0.42; this.float.set(X + Math.sin(a + Math.PI) * g, this.wy + 0.02 - 0.12 * this.run * (this.leap < 0 ? 1 : 0) + this.leapY * 0.72, Z + Math.cos(a + Math.PI) * g); if (this.leap >= 0) { this.mouth.set(0, 0, 0.44).multiplyScalar(f.scale.x).applyQuaternion(f.quaternion).add(f.position); this.float.copy(this.mouth).lerp(this.rod.tip, Math.min(0.5, 1.1 / this.mouth.distanceTo(this.rod.tip))) } } this.lay = 0.22; if (this.leap < 0) this.water.wake(this.float.x, this.wy, this.float.z, f.rotation.y, cl(0.25 + Math.hypot(vx, vz) / Math.max(dt, 1e-3) * 0.5), 1.3 + this.len); if ((this.wake -= dt * (0.6 + this.run * 2 + Math.abs(sp) * 0.4)) < 0) { this.wake = 0.55; ripple(X, Z, 0.2 + 0.15 * this.run); this.water.foam(X, this.wy, Z, 0.4 + 0.5 * this.run, 0.7); if (top && this.run > 0.5) this.water.burst(X, this.wy, Z, 0.4) }
        this.strain = against ? this.strain + dt : Math.max(0, this.strain - dt * 1.1); if (this.strain > give) { this.tell(LOST[Math.floor(Math.random() * LOST.length)], 4); ripple(X, Z, 0.4); this.water.burst(X, this.wy, Z, 0.7); c.audio.play('ting', { volume: 0.25, pitch: 1.5 }); this.drop(); this.go('ready'); this.power = 0; this.armed = false; break }
        want = this.lean(POSE.hold, POSE.pull, 0.35 + this.tension * 0.7); if (reel > 0.1) { const q = this.spin * Math.PI * 2; want = { ...want, Lx: 0.055 + Math.cos(q) * 0.022, Ly: (want.Ly ?? 0.5) - 0.05 + Math.sin(q) * 0.026 } } el = mix(0.7, 1.02, this.tension); az = this.az * 0.8; bend = 0.12 + this.tension * 1.25 + 0.05 * Math.sin(c.time * 21) * this.run * str; slack = Math.max(0, 0.3 - this.tension)
        now = !auto && pulling && this.run > 0.35; words = auto ? '<span>It is on</span>' : pulling && this.run > 0.35 ? '<span>It pulls. Let go</span>' : this.run > 0.35 ? '<span>Let it run</span>' : pulling ? '<span>Bringing it in</span>' : `<span>${key('use')} Hold to reel in</span>`; if (this.dist < this.dBank) { this.go('land'); this.from.copy(this.fp); this.landed() } break }
      case 'land': {
        const f = this.fish!, u = cl(this.t / 0.85), e = ss(0, 1, u); want = this.lean(POSE.pull, this.showing(), ss(0.35, 1, u)); this.paws(A); f.position.lerpVectors(this.from, A, e); f.position.y += Math.sin(u * Math.PI) * 0.55; this.fp.copy(f.position); this.turn(e); this.lie(f, e); f.userData.bend.x += (0.075 * (1 - u) - f.userData.bend.x) * 0.3; f.userData.bend.y = c.time * 24; el = mix(1, 1.25, e); az = 0.5 * e; this.float.lerp(A.copy(this.rod.tip).setY(this.rod.tip.y - 0.5), Math.min(1, dt * 7)); slack = 0; this.lay = 0; if (u >= 1) { this.go('show'); this.card() } break }
      case 'show': {
        const f = this.fish!; want = this.showing(); this.turn(1); f.userData.glow(0.62 * (1 - 0.7 * c.clock.night)); this.paws(A); f.userData.droop(ss(0, 0.5, this.t)); f.userData.grip(ss(0, 0.3, this.t), HL.distanceTo(HR) * 0.5 / this.len); f.position.copy(A); this.fp.copy(A); this.lie(f, 1); if (!this.kind!.find && Math.random() < dt * 7 * Math.exp(-this.t * 0.35)) { const e = (Math.random() - 0.5) * this.len * 0.8, y = pl.yaw + Math.PI / 2; B.set(A.x + Math.sin(y) * e, A.y - this.kind!.shape.deep * this.len * 0.42, A.z + Math.cos(y) * e); this.water.drip(B, c.space.groundAt(A.x, A.z, H.y)) } const b = f.userData.bend, kick = Math.max(0, Math.sin(c.time * 0.9) - 0.86) / 0.14; b.x = 0.004 + 0.05 * kick; b.y = c.time * (3 + 16 * (kick > 0 ? 1 : 0)); b.z = -0.1; el = 1.3; az = 0.75; this.float.lerp(B.copy(this.rod.tip).setY(this.rod.tip.y - 0.5), Math.min(1, dt * 7)); slack = 0
        if (this.t > 0.45) { if (press && !this.ptrOnly) this.choose = 0; else if (I.pressed('secondary')) this.choose = 1 } if (this.choose >= 0) { const keep = this.choose === 1; this.choose = -1; this.decide(keep) } break }
      case 'free': {
        const f = this.fish, u = cl(this.t / 0.9); want = POSE.free; if (f) { f.position.lerpVectors(this.from, this.to, u); f.position.y += Math.sin(u * Math.PI) * 0.5; f.rotation.z *= 1 - Math.min(1, dt * 4); f.rotation.x = ss(0.3, 1, u) * 0.7; f.userData.bend.x = 0.05; f.userData.bend.y = c.time * 20; f.userData.bend.z *= 0.9 } this.turn(1 - ss(0.4, 1, u)); this.float.lerp(B.copy(this.rod.tip).setY(this.rod.tip.y - 0.4), Math.min(1, dt * 8)); slack = 0; el = 1; if (u >= 1) { if (f) { ripple(this.to.x, this.to.z, 0.4); this.water.burst(this.to.x, this.wy, this.to.z, 0.55 + this.len * 0.7); c.audio.play('fish-in', { at: this.to }) } this.drop(); this.go('ready'); this.power = 0; this.armed = false } break }
    }
    // its shadow on the water: seen from the bank long before the fish itself
    { const f = this.fish, m = this.shade.material as THREE.MeshBasicMaterial, on = f && f.visible && !this.kind!.find && (this.phase === 'wait' || this.phase === 'bite' || this.phase === 'play') ? (this.phase === 'play' ? (this.leap < 0 ? 0.5 : 0) : 0.55 * ss(this.come, this.come - 2.5, this.biteAt - this.t)) : 0; m.opacity += (on - m.opacity) * Math.min(1, dt * 5); this.shade.visible = m.opacity > 0.01; if (f && this.shade.visible) { this.shade.position.set(this.fp.x, this.wy + 0.015, this.fp.z); this.shade.rotation.y = f.rotation.y + Math.sin(c.time * 5) * 0.05; const l = this.len * 1.25; this.shade.scale.set(l * (0.7 + this.kind!.shape.deep), 1, l) } }
    this.mouse = 0; c.cam.yaw = this.yaw + Math.PI; if (!this.phase || (this.phase as Phase) === 'away') return
    if (!pl.rig.acting) void pl.rig.act('fishing'); this.apply(want, 1 - Math.exp(-dt * k))
    // the rod lies in the right paw and follows it
    pl.object.updateWorldMatrix(true, true); this.hand('handR', HR); this.hand('handL', HL); const acc = (el - this.rodEl) * (this.phase === 'cast' ? 420 : 90) - this.rodElV * (this.phase === 'cast' ? 26 : 15); this.rodElV += acc * Math.min(dt, 0.033); this.rodEl += this.rodElV * Math.min(dt, 0.033); this.rodAz += (az - this.rodAz) * (1 - Math.exp(-dt * 6)); this.twitch = Math.max(0, this.twitch - dt * 3)
    const Y = pl.yaw + this.rodAz, ce = Math.cos(this.rodEl); DIR.set(Math.sin(Y) * ce, Math.sin(this.rodEl), Math.cos(Y) * ce).normalize(); BUTT.copy(HR).addScaledVector(DIR, -0.2); if (this.phase === 'show' || this.phase === 'land' && this.t > 0.4 || this.phase === 'free') { const r = this.spot.rest; if (r) { BUTT.copy(r.butt); DIR.subVectors(r.over, r.butt).normalize() } else { A.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); BUTT.copy(H).addScaledVector(A, 0.15).addScaledVector(R, 0.6); BUTT.y = c.space.groundAt(BUTT.x, BUTT.z, H.y + 0.6) + 0.04; DIR.set(A.x * 0.9 + R.x * 0.3, 0.12, A.z * 0.9 + R.z * 0.3).normalize() } }
    bend += this.twitch * 0.06; this.rod.bend += (bend - this.rod.bend) * (1 - Math.exp(-dt * 14)); this.rod.pose(BUTT, DIR, this.float, this.rod.bend, this.spin); const end = this.phase === 'play' ? A.copy(this.leap >= 0 ? this.mouth : this.float) : A.copy(this.float).setY(this.float.y + 0.2); this.rod.string(end, slack, c.cam.camera.position, this.phase === 'wait' || this.phase === 'bite' || this.phase === 'play' ? this.wy : -1e9)
    const fl = this.rod.float; fl.position.copy(this.float); fl.visible = true; (fl.userData.wy as { value: number }).value = this.wy; fl.scale.setScalar(this.phase === 'play' ? 0.62 : 1); const body = fl.userData.body as THREE.Group; if (this.lay > 0) body.rotation.set(this.lay * 1.35, 0, 0); else { const w = this.phase === 'wait' || this.phase === 'bite' ? 1 : 0; body.rotation.set(w * Math.sin(c.time * 1.3) * 0.07, 0, w * Math.cos(c.time * 1.1) * 0.08) } fl.rotation.y = Math.atan2(this.rod.tip.x - this.float.x, this.rod.tip.z - this.float.z)
    // sound of the reel
    if (reel > 0.05) { this.reel ??= c.audio.held('reel'); this.reel.set(cl(reel / 0.9), 1); this.quiet = 0 } else if (this.reel) { this.reel.set(0, 1); if ((this.quiet += dt) > 1.5) { this.reel.stop(); this.reel = null } }
    if (this.phase === 'play') { this.wire ??= c.audio.held('line'); this.wire.set(this.tension, this.tension) } else if (this.wire) { this.wire.stop(); this.wire = null }
    this.water.tick(dt); this.hud.leave(this.phase === 'ready' ? 'Stop' : this.phase === 'wait' ? 'Reel in' : null); this.noteT -= dt; if (this.noteT > 0 && !now && this.phase !== 'play') words = `<span>${this.note}</span>`; this.hud.words(this.phase === 'show' || this.phase === 'land' || this.phase === 'free' || this.phase === 'cast' ? '' : words, now); this.hud.line(this.phase === 'play' ? this.tension : null, cl((this.dist - this.dBank) / this.spot.far), this.run); this.frame(dt)
  }
  private ptrOnly = false
  private pl() { return this.ctx.player as Player }
  private showing(): Pose { return this.kind?.find ? POSE.show : this.lean(SMALL, LARGE, ss(18, 58, this.cm)) }
  private lean(a: Pose, b: Pose, t: number): Pose { const o: Pose = {}; for (const c in chan) { const n = c as Ch; o[n] = mix(a[n] ?? 0, b[n] ?? 0, t) } return o }
  private hand(n: string, out: THREE.Vector3) { const o = this.p.object.getObjectByName(n); if (o) out.setFromMatrixPosition(o.matrixWorld); return out }
  private aimAt() { const H = this.p.position; return reachable(H.x, H.z, this.yaw, mix(this.spot.high ? 5.5 : 4.2, this.spot.far, this.power), this.spot.high ? 4 : 1.6) }
  private floatTick(dt: number) {
    const b = this.kind?.bite, bite = this.phase === 'bite', to = !bite ? 0 : b === 'lift' ? 0.05 : -0.34; this.fv += ((to - this.fy) * 62 - this.fv * (bite ? 9 : 5.2)) * dt; this.fy += this.fv * dt; this.lay += ((bite && b === 'lift' ? 1 : 0) - this.lay) * Math.min(1, dt * 5); if (this.lay < 0.01 && !bite) this.lay = 0
    if (bite && (b === 'slide' || b === 'run')) { const v = b === 'run' ? 1.3 : 0.5; A.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); const x = this.float.x + A.x * v * dt, z = this.float.z + A.z * v * dt; if (depthAt(x, z) > 0.5) { this.float.x = x; this.float.z = z } }
    this.float.y = this.wy + this.fy + (settings.reducedMotion ? 0 : 0.012 * Math.sin(this.ctx.time * 1.9)); if (!bite && Math.random() < dt * 0.22) ripple(this.float.x, this.float.z, 0.16); if (!bite && Math.random() < dt * 0.8) this.water.rings(this.float.x, this.wy, this.float.z, 0.55, 0.8)
  }
  private shoo() { if (this.fish?.visible) { ripple(this.fp.x, this.fp.z, 0.3); this.water.burst(this.fp.x, this.wy, this.fp.z, 0.45); this.ctx.audio.play('splash', { at: this.fp, volume: 0.2, pitch: 0.9 }) } }
  private hook() {
    const H = this.p.position; this.go('play'); this.tension = 0.3; this.stam = 1; this.run = 0; this.runFor = 0.5; this.rest = 1.2; this.strain = 0; this.dist = Math.hypot(this.fp.x - H.x, this.fp.z - H.z); this.az = this.azTo = wrap(Math.atan2(this.fp.x - H.x, this.fp.z - H.z) - this.yaw); let d = 1.2; while (d < 8 && depthAt(H.x + Math.sin(this.yaw) * d, H.z + Math.cos(this.yaw) * d) < 0.3) d += 0.2; this.dBank = Math.min(this.dist - 0.3, this.spot.high ? 3.4 : d + 0.9)
    this.ctx.audio.play('splash', { at: this.fp, volume: 0.45 }); ripple(this.fp.x, this.fp.z, 0.4); this.leap = -1; this.water.burst(this.fp.x, this.wy, this.fp.z, 0.9)
  }
  private landed() { this.findView(); ripple(this.fp.x, this.fp.z, 0.4); this.leap = -1; this.water.burst(this.fp.x, this.wy, this.fp.z, 0.8 + this.len * 0.7); this.ctx.audio.play('fish-out', { at: this.fp }) }
  /** How much free air there is between two points: trees and rising ground. */
  private air(ax: number, az: number, ay: number, bx: number, bz: number, by: number) {
    let room = 2; const L = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / L, dz = (bz - az) / L; for (const t of treeList()) { if (Math.abs(t.x - ax) + Math.abs(t.z - az) > 16) continue; const u = cl((t.x - ax) * dx + (t.z - az) * dz, 0, L); room = Math.min(room, Math.hypot(ax + dx * u - t.x, az + dz * u - t.z) - t.trunk * 1.8) }
    for (let u = 0; u <= 1; u += 0.12) room = Math.min(room, (mix(ay, by, u) - this.ctx.space.groundAt(mix(ax, bx, u), mix(az, bz, u), ay + 0.3)) * 2 + 0.2); return room
  }
  /** Three-quarters from behind, on whichever side has a clear view of both the hero and the water. */
  private pickSide(now = true) {
    this.sideYaw = this.yaw; const H = this.p.position; this.near = treeList().filter(t => Math.hypot(t.x - H.x, t.z - H.z) < 7); const y = H.y + 1.2; let best = -9; for (const s of this.spot.high ? [0.42, -0.42, 0.2, -0.2] : [0.66, -0.66, 0.42, -0.42, 0.2, -0.2, 1, -1]) { const a = this.yaw + Math.PI - s, x = H.x + Math.sin(a) * 2.8, z = H.z + Math.cos(a) * 2.8, fx = H.x + Math.sin(this.yaw) * 7, fz = H.z + Math.cos(this.yaw) * 7; const q = Math.min(0.5, this.air(x, z, y, fx, fz, H.y + 0.2), this.air(x, z, y, H.x, H.z, H.y + 0.7)) + (Math.abs(s) < 0.9 ? Math.abs(s) * 0.25 : -0.2) + (Math.sign(s) === Math.sign(this.sideTo) ? 0.08 : 0); if (q > best) { best = q; this.sideTo = s } } if (now) this.side = this.sideTo
  }
  /** From where to look at the catch: straight from the bank unless a tree or a rock is in the way. */
  private findView() {
    const H = this.p.position, s = cl(this.len / 0.42, 0.85, 1.7) * 1.78, near = treeList().filter(t => Math.hypot(t.x - H.x, t.z - H.z) < 7); let best = -9; for (const v of [-0.17, 0.2, -0.5, 0.5, -0.85, 0.85, -1.15, 1.15]) { const a = this.yaw + Math.PI + v, dx = Math.sin(a), dz = Math.cos(a); let room = 2; for (const t of near) { const u = cl((t.x - H.x) * dx + (t.z - H.z) * dz, 0.3, s + 0.25); room = Math.min(room, Math.hypot(H.x + dx * u - t.x, H.z + dz * u - t.z) - t.trunk * 2.1) }
      for (let u = 0.6; u <= s; u += 0.3) room = Math.min(room, (H.y + 0.45 - this.ctx.space.groundAt(H.x + dx * u, H.z + dz * u, H.y + 1)) * 2); const q = Math.min(0.6, room) - Math.abs(v) * 0.22; if (q > best) { best = q; this.view = v } }
  }
  /** Between the paws, a little above them. */
  private paws(o: THREE.Vector3) { this.hand('handL', HL); this.hand('handR', HR); o.addVectors(HL, HR).multiplyScalar(0.5); const y = this.p.yaw, k = this.kind, h = k ? k.shape.deep * this.len : 0; o.x += Math.sin(y) * 0.005; o.z += Math.cos(y) * 0.005; const sail = k && !k.find ? Math.max(0, h * 0.5 + Math.max(...k.shape.dorsal.map(d => Math.max(...d.h))) * this.len - 0.2) : 0; o.y += k?.find ? 0.08 : 0.02 + h * 0.24 - sail * 0.8; return o }
  /** Across the chest, nose to one side, tipped a little so that the light runs along it. */
  private lie(f: FishModel, e: number) { const y = this.p.yaw; f.rotation.y += wrap(y + Math.PI / 2 - 0.12 - f.rotation.y) * Math.min(1, e); f.rotation.x = mix(f.rotation.x, -0.1, e); f.rotation.z = mix(f.rotation.z, 0.24, e) }
  /** Round towards whoever is watching, with the water behind. */
  private turn(e: number) { this.p.yaw = this.yaw + (Math.PI + this.view + 0.05) * e }
  private card() {
    const c = this.ctx, k = this.kind!, H = this.p.position, w = waterOf(this.to.x, this.to.z); if (k.find) { const n = fishLog.finds()[k.id] ?? 0; fishLog.find(k.id); c.audio.play('discover', { volume: 0.5 }); this.p.rig.mood('happy'); this.hud.card({ name: k.name, text: k.find === 'bottle' ? NOTES[n % NOTES.length] : k.desc, a: 'Throw it back', b: 'Keep it' }, b => { this.choose = b ? 1 : 0 }); return }
    const r = fishLog.add(k.id, this.cm, { day: c.clock.day, hour: +c.clock.hour.toFixed(1), at: WATER_NAME[w], x: Math.round(H.x), z: Math.round(H.z) }); c.audio.play('pick', { volume: 0.5 }); if (r.first || r.best) c.audio.play('done', { volume: 0.6 }); this.p.rig.mood('happy')
    this.hud.card({ name: k.name, latin: k.latin, size: `${this.cm} cm`, mark: r.first ? 'The first' : r.best ? 'Your largest' : undefined, text: k.desc, a: 'Let it go', b: 'Keep it' }, keep => { this.choose = keep ? 1 : 0 })
  }
  private decide(keep: boolean) {
    const k = this.kind!, c = this.ctx, H = this.p.position; this.hud.close(); this.p.rig.mood('neutral'); if (!k.find) { fishLog.choose(k.id, keep); if (!keep) this.tell(`In the notes: ${k.name.toLowerCase()}, ${this.cm} cm`, 3.2) } this.from.copy(this.fish!.position)
    if (keep) { c.inventory.add(k.find === 'gem' ? this.gem : k.id, 1, this.fish!.position.clone()); this.fish!.removeFromParent(); this.fish = null }
    const d = this.dBank; this.to.set(H.x + Math.sin(this.yaw) * d, this.wy, H.z + Math.cos(this.yaw) * d); this.go('free')
  }
  /** Over the shoulder and towards the float; close and from the bank when there is something to look at. */
  private frame(dt: number) {
    const c = this.ctx, H = this.p.position, sit = this.p.state === 'sit' ? -0.12 : 0, close = this.phase === 'land' && this.t > 0.25 || this.phase === 'show'
    if (close) { // the fish is the picture: near the lens, and as much of the frame as its length has earned
      const wide = innerWidth > innerHeight, fov = wide ? 46 : 58, asp = innerWidth / innerHeight, part = this.kind?.find ? 0.3 : wide ? 0.44 + 0.1 * ss(18, 90, this.cm) : 0.8, d = cl(this.len / (part * 2 * Math.tan(fov * Math.PI / 360) * asp), 0.8, 2.2), va = this.yaw + Math.PI + this.view, w = 2 * Math.tan(fov * Math.PI / 360) * asp * d, fy = Math.max(H.y + 0.3 + sit, Math.min(H.y + 0.62, this.fp.y))
      A.copy(H); A.x += Math.sin(va) * (0.4 + d); A.z += Math.cos(va) * (0.4 + d); R.set(Math.cos(va), 0, -Math.sin(va)); A.y = Math.max(fy + 0.06, c.space.groundAt(A.x, A.z, H.y + 1) + 0.28); B.copy(H).addScaledVector(R, wide ? w * 0.13 : 0); B.x += Math.sin(va) * 0.4; B.z += Math.cos(va) * 0.4; B.y = fy + (wide ? 0.2 : -0.02 - 0.1 * d); c.cam.focus({ position: A, target: B, fov, sharp: d + 0.05, soft: 0.75 }); return }
    // the hero in three-quarter view at the edge, the float in the open middle, the far bank and some sky above
    const ready = this.phase === 'ready', q = ready ? A.set(this.ring.position.x, this.wy, this.ring.position.z) : A.copy(this.phase === 'play' ? this.fp : this.phase === 'free' ? this.to : this.float).setY(this.wy); if (this.phase !== 'cast') this.look.lerp(q, this.look.distanceTo(q) > 25 ? 1 : 1 - Math.exp(-dt * 2.4)); const bite = this.phase === 'bite' && !settings.reducedMotion, tall = innerWidth < innerHeight, high = this.spot.high
    if (Math.abs(this.yaw - this.sideYaw) > 0.12) this.pickSide(false); this.side += (this.sideTo - this.side) * Math.min(1, dt * 2.5); this.fight += ((this.phase === 'play' ? 1 : 0) - this.fight) * Math.min(1, dt * 1.6); this.zoom += ((this.leap >= 0 && !settings.reducedMotion ? 1 : 0) - this.zoom) * Math.min(1, dt * 8); const va = this.yaw + Math.PI - this.side * (tall ? 0.45 : 1), steep = high && H.y - this.wy > 2.2, sx = Math.sin(va), sz = Math.cos(va); let D = steep ? 1.45 : high ? 2.8 : 2.85; /* pass a trunk on the near side */ for (const t of this.near) { const dx = t.x - H.x, dz = t.z - H.z, al = dx * sx + dz * sz, la = Math.abs(dx * sz - dz * sx), m = t.trunk + 1.05; if (al > 0 && la < m) D = Math.min(D, Math.max(0.95, al - Math.sqrt(m * m - la * la))) } A.set(H.x + Math.sin(va) * D, 0, H.z + Math.cos(va) * D); A.y = Math.max(H.y + (steep ? 2.1 : high ? 1.75 : 1.4) + sit, c.space.groundAt(A.x, A.z, H.y + 1.2) + 0.7); const f = A.distanceTo(this.look); B.lerpVectors(H, this.look, tall ? 0.8 : steep ? 0.72 : mix(0.52, 0.56, this.fight) + 0.38 * this.zoom); B.y = mix(H.y, this.look.y, steep ? 0.82 : high ? 0.75 : 0.6) + (high ? 0.5 : 0.62) + this.leapY * 0.45 * this.zoom; c.cam.focus({ position: A, target: B, fov: (bite ? 34 : 39 - 4 * this.fight - 21 * this.zoom) * (tall ? 1.4 : 1), sharp: f, soft: 0.22 })
  }
}
ACTS['fishing-end'] = { dur: 0.05, hit: 0.01, keys: [{ t: 0 }, { t: 0.05 }] }
