import { inside, lieOn } from './grip.ts'
import { shadowRule } from '../world/sun.ts'
import * as THREE from 'three'
import type { CritterLook, CritterRig, Quality, Carry, Ctx } from '../core/types.ts'
import { ACTS, CH, chan, sample, type Act } from './acts.ts'
import { castRough, getBody, pick, simplify, Pieces, trimmings, type Body } from './body.ts'
import { createFaceUniforms, eyeGeometry, eyeMaterial, mouthGeometry, mouthMaterial } from './face.ts'
import { createFurUniforms, furMaterial, setFurColors } from './fur.ts'
import { CUTE } from './cute.ts'
import { persona } from './personas.ts'
import { gliderFor, toolMesh, type Charm } from './props.ts'
import { KEEPERS, B, BONES } from './species.ts'
import { gearFor, IX, snowBody, type Gear } from './snow.ts'
import { dress, wearMaterial } from './wear.ts'; import { inTheWay, thinned } from './veil.ts'; import { skiGlasses, type Shades } from './shades.ts'

/** Things every critter shares: who is looking, and what they stand on. Filled in by the player system. */
export const env = { camera: null as THREE.PerspectiveCamera | null, quality: 'high' as Quality, ground: null as null | ((x: number, z: number, y: number) => number) }
/** Critters close by share one shell budget, so a market square costs about as much as four friends. Counts per rendered frame. */
const crowd = { here: 0, share: 1 }
/** How close the nearest other animal is to the player, for the camera. */
export const social = { d: 99, next: 99, x: 0, z: 0, /** seconds left of leaning round to see the tool in hand */ tool: 0, /** everybody else in this space, last frame: x, y, z, height */ all: [] as number[], fill: [] as number[] }
/** The camera calls this once a frame. The share eases, so nobody's coat thins at a stroke. */
/** Real jewellery, from whoever makes it (the shop). `worn` is called whenever a body has been built or rebuilt, with its bones by name and at rest. While it is set, the stock pendant is left off for `jw_` ids, and the hat for a circlet. The bones, and anything hung on them, are dropped at the next rebuild. */
export const adorn: { worn: null | ((root: THREE.Group, look: CritterLook, b: Body, /** builds this body anew: something it wears was not ready and now is */ again: () => void) => Body | void); /** what the mirror shows of your jewelry: a title and its buttons for each place you own something for */ row: null | ((ctx: Ctx, look: CritterLook, changed: () => void) => [string, HTMLElement][]) } = { worn: null, row: null }
/** Which bone each bone hangs from. */
export const BONE_OF: Record<string, string> = { chest: 'hips', head: 'chest', earL: 'head', earR: 'head', tipL: 'earL', tipR: 'earR', armL: 'chest', foreL: 'chest', handL: 'chest', armR: 'chest', foreR: 'chest', handR: 'chest', tail0: 'hips', tail1: 'tail0', tail2: 'tail1', tail3: 'tail2', tail4: 'tail3' }
/** The jewelry of a look. A single piece in `necklace` that is not among them has been put on instead of them. */
export const jewelsOf = (l: CritterLook): string[] => l.jewels && (!l.necklace || l.jewels.includes(l.necklace)) ? l.jewels : l.necklace?.startsWith('jw_') ? [l.necklace] : []
export const newFrame = () => { social.d = social.next; social.next = 99; { const a = social.all; social.all = social.fill; social.fill = a; a.length = 0 }; const want = Math.max(0.42, Math.sqrt(4 / Math.max(4, crowd.here))); crowd.share += (want - crowd.share) * 0.08; crowd.here = 0 }

/** Damped spring solved exactly, so it behaves the same at any frame rate. */
export class Spring {
  v = 0; x: number; w: number; z: number
  constructor(freq: number, damp: number, x = 0) { this.w = freq * Math.PI * 2; this.z = damp; this.x = x }
  to(t: number, dt: number) {
    const w = this.w, z = this.z, x0 = this.x - t, v0 = this.v
    if (z < 0.999) { const wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), s = Math.sin(wd * dt), b = (v0 + z * w * x0) / wd; this.x = t + e * (x0 * c + b * s); this.v = e * (v0 * c - (z * w * b + wd * x0) * s) }
    else { const e = Math.exp(-w * dt), b = v0 + w * x0; this.x = t + e * (x0 + b * dt); this.v = e * (v0 - w * b * dt) }
    return this.x
  }
  kick(v: number) { this.v += v }
}
export type RigEvent = 'step' | 'hand' | 'shake' | 'drip' | 'snore' | 'hit'
export interface CritterRigX extends CritterRig {
  /** `back`: against a backrest, the tail comes round the hip */ sit(on: boolean, back?: boolean): void
  sleep(on: boolean): void
  /** Shake the water out. */ shakeOff(): void
  wet: number
  onEvent: ((e: RigEvent, p: THREE.Vector3, act?: string) => void) | null
  /** where a hand should go during the current act, in world space */ actAt: THREE.Vector3 | null
  /** something else than the umbrella holds them up */ lifted: boolean; /** how far the paws are from what they should hold, in body measure */ miss: number
  /** what the arms carry: where the left and the right paw are, in the body's own space (feet at 0, front +z, before its size). The legs go on walking. */ arms: [THREE.Vector3 | null, THREE.Vector3 | null] | null
  /** the way the handle runs that each paw holds, left and right, in the body's own space: the paw closes round it. With `arms`, those are then the middle of the handle; without, ask `palm` where it lies */ bars: [THREE.Vector3 | null, THREE.Vector3 | null] | null
  /** the middle of what a closed paw holds, in the world: 0 left, 1 right */ palm(i: 0 | 1, out: THREE.Vector3): THREE.Vector3
  /** what the paws hold on to and the legs do while something carries the player, see Carry in core/types.ts */ hold: Pick<Carry, 'lie' | 'asleep' | 'push' | 'hands' | 'bars' | 'kick' | 'speed' | 'sport'> | null
  readonly acting: boolean
  /** flat studio floor: no foot placement, always full detail */ studio: boolean; /** the player: keeps more detail than the villagers */ hero: boolean
  /** never caught mid-blink, for portraits */ awake: boolean
  /** landing impact, m/s */ land(v: number): void
  crouch(on: boolean): void
  /** paws catch an edge and scramble over it, in this many seconds */ climb(d: number): void
  /** a gust fills the umbrella */ gust(): void
  /** gusts still in hand, shown as glowing leaves on the umbrella */ gusts: number
  vy: number
  dispose(): void
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, cl = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v
const sm = (a: number, b: number, v: number) => { const t = cl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), T3 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), HNL = new THREE.Vector3(), HNR = new THREE.Vector3(), W1 = new THREE.Vector3(), FT = new THREE.Vector3()
/** The umbrella is held at one side, past the cheek: in front of the face nobody saw the paws. `POLE`: where; `STAFF`: the way its handle runs. */
const POLE = new THREE.Vector3(-0.42, 0.6, 0.12), STEM = 0.3, STAFF = new THREE.Vector3(0, 1, 0), BAR = new THREE.Vector3(), LIE = [new THREE.Quaternion(), new THREE.Quaternion()], NOTURN = new THREE.Quaternion(), /** tools with a handle to close a paw round */ HANDLED = /trowel|pick|hammer/
const MOODS = {
  //        lidTop lidBot tilt pupil curve open ear headR
  neutral: [0.03, CUTE.low, 0.06, 0.49, 0.8, 0, 0, 0], happy: [0.02, 0.2, 0.1, 0.6, 1.5, 0.62, -0.12, 0], surprised: [0, 0, 0.1, 0.5, -0.1, 0.45, -0.3, 0], sad: [0.26, 0.14, 0.95, 0.7, -0.5, 0, 0.55, 0.08], sleepy: [0.48, 0.05, 0.22, 0.62, 0.3, 0, 0.35, 0.1], smug: [0.2, 0.36, 0.06, 0.56, 1.0, 0, 0.05, -0.1],
} as const
/** raise, tilt with the inner end up, strength. Never tilted the other way: that is a scowl. */
const BROWS = { neutral: [0, 0.05, 0], happy: [0.75, 0.12, 0.7], surprised: [1.25, 0.08, 0.95], sad: [0.55, 0.62, 0.95], sleepy: [0.25, 0.22, 0.45], smug: [0.5, 0.02, 0.7] } as const
/** A head this big on a body this short is what makes them read as young at any distance. */
const HEAD = 1.1, SIZE = 0.94, /** acts that bring something to the mouth or the eye; in all the others the paws stay clear of the face */ TOFACE = /^(eat|cup|lens)/
let serial = 0
/** every villager's body in being, for developer mode */
export const living = new Set<CritterRigX>()
const shadeGeo = new THREE.CircleGeometry(0.34, 28)
let shadeM: THREE.MeshBasicMaterial | null = null
function shadeMat() {
  if (shadeM) return shadeM
  const n = 64, px = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.hypot((i % n + 0.5) / n * 2 - 1, (Math.floor(i / n) + 0.5) / n * 2 - 1), a = Math.max(0, 1 - r); px[i * 4 + 3] = 255 * a * a * (3 - 2 * a) }
  const t = new THREE.DataTexture(px, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true
  return shadeM = new THREE.MeshBasicMaterial({ color: '#1a1420', map: t, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -1 })
}
const GOLD = new THREE.Color('#ffc861')
const lens = new THREE.MeshStandardMaterial({ color: '#dcecf2', roughness: 0.03, transparent: true, opacity: 0.02, depthWrite: false })
interface Limb { a: THREE.Vector3; d1: THREE.Vector3; d2: THREE.Vector3; l1: number; l2: number; pole: THREE.Vector3 }

export function createRig(look: CritterLook, hero = false): CritterRigX {
  const seed = ++serial, rnd = (() => { let s = seed * 7919 + 13; return () => (s = (s * 16807) % 2147483647) / 2147483647 })()
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body)
  // the soft dark patch a body makes on the ground, which the sun's shadow alone never gives
  const shade = new THREE.Mesh(shadeGeo, shadeMat()); shade.position.y = 0.012; shade.rotation.x = -Math.PI / 2; shade.renderOrder = 1; root.add(shade)
  const fu = createFurUniforms(), fa = createFaceUniforms(), thin = { value: 0 }, mSkin = thinned(furMaterial(fu, false), thin), mFur = thinned(furMaterial(fu, true), thin), mLock = thinned(furMaterial(fu, false, true), thin), mEye = thinned(eyeMaterial(fa), thin), mBits = thinned(wearMaterial(fu), thin)
  let who = persona(look, hero), mMouth = thinned(mouthMaterial(fa, false), thin), b!: Body, bones: THREE.Bone[] = [], skel!: THREE.Skeleton, L = { ...look }
  const WRIST = [new THREE.Quaternion(), new THREE.Quaternion()]
  let skin!: THREE.SkinnedMesh, fur: THREE.SkinnedMesh | null = null, locks: THREE.SkinnedMesh | null = null, bits!: THREE.SkinnedMesh, eyes!: THREE.SkinnedMesh, mouth: THREE.SkinnedMesh | null = null, shades: Shades | null = null, visor = 0, glass: THREE.SkinnedMesh | null = null
  let limbs: Record<'aL' | 'aR' | 'lL' | 'lR', Limb>, restF: THREE.Vector3
  const sphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 1.5)
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, shadow: boolean) => { const s = new THREE.SkinnedMesh(g, m); s.bind(skel, new THREE.Matrix4()); s.boundingSphere = sphere; s.castShadow = shadow; s.receiveShadow = true; body.add(s); return s }
  const v3 = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2])
  /** something worth seeing on the chest, or on the left arm: the paws keep out of its way */ let front = false, wrist = false
  let gone = false; const closed = [0, 0], /** a raised tool leans away from the head */ leanOut = () => (toolKind === 'hammer' ? 1.2 : 0.6) * cl(-g('tool') * 1.4 - 0.2, 0, 1); let glider: THREE.Object3D | null = null, tool: THREE.Object3D | null = null, toolKind = ''

  function rebuild() {
    shades?.dispose(); shades = null; for (const o of [skin, fur, locks, bits, eyes, mouth, glass]) if (o) { body.remove(o); if (o === bits || o === eyes || o === mouth || o === glass) o.geometry.dispose() }
    for (const o of bones) if (o.parent === body) body.remove(o); skel?.dispose()
    if (glider) { body.remove(glider); glider = null } if (tool) { tool.removeFromParent(); tool = null; toolKind = '' }
    b = getBody(L.species); const d = b.def, R = d.rest, on = adorn.worn ? jewelsOf(L) : [], has = (r: RegExp) => on.some(id => r.test(id)), W = on.length ? { ...L, necklace: undefined, hat: has(/^jw_circlet/) ? undefined : L.hat, scarf: has(/^jw_(pendant|lock|clasp)/) ? undefined : L.scarf } : L; front = has(/^jw_(pendant|lock|clasp|brooch|belt)/); wrist = has(/^jw_(ring|bracelet)/)
    body.scale.setScalar(1); root.updateMatrixWorld(true)
    bones = BONES.map(n => { const o = new THREE.Bone(); o.name = n; return o })
    const parent: Record<string, string> = BONE_OF
    BONES.forEach((n, i) => { const p = parent[n]; bones[i].position.copy(v3(R[n])); if (p) { bones[i].position.sub(v3(R[p as 'hips'])); bones[B[p as 'hips']].add(bones[i]) } else body.add(bones[i]) })
    const save = root.matrix.clone(), par = root.parent; par?.remove(root); const op = root.position.clone(), or = root.rotation.clone(), os = root.scale.clone(); root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.set(1, 1, 1); root.updateMatrixWorld(true)
    skel = new THREE.Skeleton(bones); root.position.copy(op); root.rotation.copy(or) /* the angles, not the quaternion: read back from one, a turn past 90 degrees comes as x and z upside down, and then yaw alone makes them walk backwards */; root.scale.copy(os); root.matrix.copy(save); par?.add(root)
    skin = mesh(b.skins[0], mSkin, true); castRough(skin); shadowRule(skin, { far: false }); fur = d.skin === 'skin' ? null : mesh(b.furNear, mFur, false); locks = b.locks ? mesh(b.locks, mLock, false) : null
    { const g = eyeGeometry(b, who); eyes = mesh(simplify(g, g.index!.count, 0.011, g.userData.parts), mEye, false) } if (!d.mouth.hidden) { mMouth.dispose(); mMouth = thinned(mouthMaterial(fa, !!d.mouth.wide), thin); const mg = mouthGeometry(b); mouth = mesh(simplify(mg, mg.index!.count, 0.009), mMouth, false); mouth.renderOrder = 1 } else mouth = null
    const P = new Pieces(), G = new Pieces(); dress(b, W, P, G, who); trimmings(b, L, P); bits = mesh(P.build(), mBits, true); shadowRule(bits, { far: false }); { let a = 0, n = 0; bits.onBeforeShadow = (_r, _o, _c, _s, g) => { a = g.drawRange.start; n = g.drawRange.count; pick(g, true) }; bits.onAfterShadow = (_r, _o, _c, _s, g) => g.setDrawRange(a, n) } glass = G.idx.length ? mesh(G.build(), lens, false) : null; if (glass) { glass.renderOrder = 2; glass.receiveShadow = false }
    { const h = d.parts.find(q => q.bone === B.handL && q.tag === 'hand'), k = h ? (h.r as readonly number[])[0] / 0.05 : 0; if (!h || d.antlers || d.horns || d.skin === 'feather') fu.uToe.value.set(9, 0, 0); else fu.uToe.value.set(R.handL[0] + 0.041 * k, R.handL[1] - 0.02, 0.0143 * k); fu.uPaw.value.set(R.handL[0], R.handL[1], R.handL[2], !h || d.antlers || d.horns || d.skin === 'feather' ? 0 : k) }
    fu.uMaskTex.value = b.mask; { const e = b.eyes[0]; fu.uEyeP.value.set(Math.abs(e.p.x), e.p.y, e.p.z, e.r * who.eye); fu.uBrowP.value.set(who.cock ?? 0, who.thick ?? 1); fa.uWho.value.set(who.flat, who.slit ?? 0, who.glow ?? 1); fu.uBrow.value.w = d.id === 'redpanda' || d.id === 'fox' ? 1 : d.id === 'sloth' || d.id === 'bear' ? -2 : (KEEPERS as string[]).includes(d.id) ? -1 : 0 } { const e = b.eyes[0]; fu.uCheek.value.set(e.p.x * 1.08, e.p.y - e.r * 1.75, e.p.z - 0.01) } if (W.hat) fu.uHat.value.set(d.top - 0.012, W.hat === 'flowers' ? 0.17 : 0.16); else fu.uHat.value.set(9, 0); fu.uWrap.value.set(W.scarf ? 1 : 0, !L.bag ? 0 : L.bag === 'pack' || L.bag === 'basket' ? 2 : 1); fu.uHeadC.value.set(...d.hc); fu.uDens.value = 18 * (d.dens ?? 1); fu.uPattern.value = d.pattern === 'spots' ? 1 : d.pattern === 'tabby' ? 2 : 0; fu.uSkin.value = d.skin === 'skin' ? 1 : 0
    const m = { belly: 0, accent: 0, dark: 0, len: 1 }; d.headMask(d.eye.az + 0.1, d.eye.el + 0.5, m); if (d.id === 'owl') { m.belly = 0.9; m.accent = 0.05 } else if (d.id !== 'badger') { m.accent = 0; m.belly *= 0.4 }
    setFurColors(fu, L); fa.uLid.value.copy(fu.uBase.value).lerp(fu.uBelly.value, m.belly).lerp(fu.uAccent.value, m.accent); fa.uTeeth.value = L.species === 'beaver' ? 1.55 : /squirrel|bunny|mouse/.test(L.species) ? 1 : 0; fa.uIris.value.set(L.eyes); { const c = fa.uIris.value, l = c.r * 0.3 + c.g * 0.6 + c.b * 0.1; c.multiplyScalar(l < 0.07 ? Math.min(5, 0.07 / Math.max(l, 0.004)) : l > 0.24 ? 0.24 / l : 1) } // even dark eyes need some light in them
     fa.uLip.value.copy(fu.uBase.value).multiplyScalar(0.1).lerp(new THREE.Color('#2a1212'), 0.6)
    const limb = (a: readonly number[], m: readonly number[], e: readonly number[], pole: THREE.Vector3, o: readonly number[]): Limb => { const A = v3(a), Mi = v3(m), E = v3(e); return { a: A.clone().sub(v3(o)), l1: A.distanceTo(Mi), l2: Mi.distanceTo(E), d1: Mi.clone().sub(A).normalize(), d2: E.clone().sub(Mi).normalize(), pole } }
    for (const s of [1, -1]) WRIST[s > 0 ? 0 : 1].setFromUnitVectors(T1.set(s * b.def.wrist[0], b.def.wrist[1], b.def.wrist[2]).normalize(), T2.set(s * (R.handL[0] - R.foreL[0]), R.handL[1] - R.foreL[1], R.handL[2] - R.foreL[2]).normalize())
    limbs = { aL: limb(R.armL, R.foreL, R.handL, new THREE.Vector3(0.75, -0.6, -0.35), R.chest), aR: limb(R.armR, R.foreR, R.handR, new THREE.Vector3(-0.75, -0.6, -0.35), R.chest), lL: limb(R.legL, R.shinL, R.footL, new THREE.Vector3(0.25, 0, 1), R.hips), lR: limb(R.legR, R.shinR, R.footR, new THREE.Vector3(-0.25, 0, 1), R.hips) }
    restF = v3(R.footL); api.height = d.top * L.size * d.phys.size * d.phys.tall; shade.scale.setScalar(L.size * d.phys.size * d.phys.wide); body.scale.setScalar(L.size * SIZE * b.def.phys.size)
    { const p = adorn.worn?.(root, W === L ? L : { ...L, scarf: W.scarf }, b, () => { if (!gone) rebuild() }); if (p) { b = p; skin.geometry = b.skins[0]; if (fur) fur.geometry = b.furNear; if (locks && b.locks) locks.geometry = b.locks } }
  }
  const solve = (l: Limb, from: THREE.Vector3, to: THREE.Vector3, up: THREE.Bone, lo: THREE.Bone, end: THREE.Bone, stretch: number) => {
    T1.subVectors(to, from); let d = T1.length() || 1e-4; T1.divideScalar(d)
    const max = (l.l1 + l.l2) * stretch; if (d > max) d = max; const full = l.l1 + l.l2, k = d > full * 0.995 ? d / (full * 0.995) : 1, a = l.l1 * k, c = l.l2 * k
    const x = (a * a - c * c + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x))
    T2.copy(l.pole).addScaledVector(T1, -l.pole.dot(T1)).normalize()
    T3.copy(from).addScaledVector(T1, x).addScaledVector(T2, h) // joint
    up.position.copy(from); lo.position.copy(T3); end.position.copy(from).addScaledVector(T1, d)
    up.quaternion.setFromUnitVectors(l.d1, T2.subVectors(T3, from).normalize()); lo.quaternion.setFromUnitVectors(l.d2, T2.subVectors(end.position, T3).normalize())
  }
  // ---- state
  const S = (f: number, z: number, x = 0) => new Spring(f, z, x)
  const sp = { crouch: S(3.2, 0.5), pitch: S(3, 0.7), roll: S(2.6, 0.55), hy: S(3, 0.75), hp: S(3.4, 0.62), hr: S(2.6, 0.6), squash: S(4.2, 0.32), earA: S(4.6, 0.26), earB: S(4.2, 0.24), earY: S(4, 0.3), lid: S(14, 1), brR: S(5, 0.6), brT: S(5, 0.8), brS: S(4, 1), lidB: S(7, 0.9), tilt: S(6, 1), pupil: S(3, 0.8, 0.5), curve: S(5, 0.8, 0.65), open: S(9, 0.7), gx: S(11, 0.95), gy: S(11, 0.95), run: S(2.2, 1), walk: S(4.5, 1), air: S(6, 1), swim: S(2.4, 0.9), glide: S(2.6, 0.75), sit: S(2, 0.75), sleep: S(1, 1), lie: S(1.6, 1), lagX: S(3, 0.35), lagY: S(3.2, 0.35), lagZ: S(3, 0.35), sway: S(1.1, 0.25), wide: S(6, 0.8, 1), ear: S(4, 0.5), gL: S(9, 1), gR: S(9, 1) }
  let hug = false, hugK = 0
  /** The tail laid round one hip and along the thigh: the turn of each of its bones, for a backrest that leaves no room behind. */
  let wrapT: THREE.Quaternion[] | null = null, wrapOf: unknown = null
  const wrapTail = () => {
    if (wrapOf === b) return wrapT; wrapOf = b; wrapT = null; const T = b.def.tailPts, P = T.map(q => new THREE.Vector3(...q.p)), len = P.slice(1).reduce((a, q, i) => a + q.distanceTo(P[i]), 0); if (P.length < 5 || len < 0.26) return null
    const s = P[2].x < -0.02 ? -1 : 1, hx = Math.max(0.17, ...b.def.parts.filter(q => q.bone === B.hips && !q.cut).map(q => Math.abs(q.a[0]) + q.r[0])), bed = b.def.rest.hips[1] - 0.15, at = (u: number, r: number, o: THREE.Vector3) => { const w = hx + r * 0.12, a = Math.min(u / w, 2.9), front = Math.cos(a) < 0; return o.set(s * w * Math.sin(a), lerp(lerp(P[0].y, bed + r * 0.8, cl(a / 1.2, 0, 1)), bed + 0.1 + r * 0.75, cl((a - 1.5) / 0.9, 0, 1)), -(front ? hx + 0.03 + r * 0.6 : Math.max(0.12, hx * 0.7)) * Math.cos(a)) } // behind, past the hip, over the lap
    const here = P[0].clone(), to = new THREE.Vector3(), d = new THREE.Vector3(), turned = new THREE.Quaternion(), last = new THREE.Quaternion(), out: THREE.Quaternion[] = []; let u = 0
    for (let i = 0; i < 5; i++) { d.copy(P[i + 1] ?? P[i]).sub(P[i + 1] ? P[i] : P[i - 1]); const l = d.length(); do { u += 0.01; at(u, T[Math.min(4, i + 1)].r, to) } while (to.distanceTo(here) < l && u < 1.2)
      d.normalize().applyQuaternion(last); to.sub(here).normalize(); turned.setFromUnitVectors(d, to).multiply(last); out.push(last.clone().invert().multiply(turned)); here.addScaledVector(to, l); last.copy(turned) }
    return wrapT = out
  }
  const tailY = [0, 1, 2, 3, 4].map(i => S(2.6 - i * 0.25, 0.32)), tailP = [0, 1, 2, 3, 4].map(i => S(2.8 - i * 0.25, 0.34))
  let phase = rnd(), t = rnd() * 50, mood: keyof typeof MOODS = 'neutral', talking = false, look3: THREE.Vector3 | null = null, act: Act | null = null, actName = '', actT = 0, actDone: (() => void) | null = null
  let gestIn = 0.25, lastGest = ''; const brow = fu.uBrow.value
  let stance = seed % 4, stanceIn = 6 + rnd() * 10, weight = 0; const stF = S(1.6, 0.9), stB = S(1.6, 0.9), stS = S(1.1, 0.8), joyS = S(3, 0.8), peekS = S(1.6, 0.9)
  let climbK = 9, climbD = 1, gustT = 9; const gustS = S(2.4, 0.6), climbS = S(6, 1)
  const reach = new THREE.Vector3(), /** what the paws hold and the arms do not reach: the body leans over to it, comes up on its toes, or sways */ want = new THREE.Vector3(), toward = new THREE.Vector3(), snow = snowBody(), skS = S(2.6, 1), SF = { x: 0, y: 0, z: 0, toe: 0, yaw: 0, roll: 0 }, SQ = new THREE.Quaternion(), SE = new THREE.Euler(0, 0, 0, 'YXZ'), POLES = [new THREE.Vector3(), new THREE.Vector3()]; let gear: Gear | null = null, gearOf = '', sk = 0
  const waves = () => Math.max(act && actName === 'wave' ? A[chan.w] : 0, !api.hero && !act && seen > 0.7 && seen < 1.9 ? sm(0.7, 0.9, seen) * sm(1.9, 1.65, seen) : 0); let heave = 0, gripL = 0, gripR = 0; const GRL = new THREE.Vector3(), GRR = new THREE.Vector3()
  let glee = 0.02, seen = 99, away = 99, tiltIn = 3, hop = 9, tiltFor = 0, stillT = 0, backIn = 0, peekT = 0, joy0 = 0, blinkIn = 1 + rnd() * 3, blinkT = -1, glanceIn = 1, gx = 0, gy = 0, hy = 0, hp = 0, tiltR = 0, flickIn = 2, sitting = false, sleeping = false, shakeT = -1, wasSwim = false, lastYaw = NaN, lastV = 0, shut = 0, low = false, breath = 0, lastDrip = 0, sniff = 0
  const lastP = new THREE.Vector3(NaN), A = new Float32Array(CH.length), g = (c: keyof typeof chan) => A[chan[c]]
  const emit = (e: RigEvent, bone?: number, name?: string) => { if (!api.onEvent) return; if (bone === undefined) W1.setFromMatrixPosition(root.matrixWorld); else { bones[bone].updateWorldMatrix(true, false); W1.setFromMatrixPosition(bones[bone].matrixWorld) } api.onEvent(e, W1, name) }

  const api: CritterRigX = {
    root, height: 1.05, wet: 0, onEvent: null, actAt: null, hold: null, arms: null, bars: null, palm(i, out) { const q = bones[i ? B.handR : B.handL]; q.updateWorldMatrix(true, false); return inside(out, NOTURN, i ? -1 : 1, fu.uPaw.value.w).applyMatrix4(q.matrixWorld) }, lifted: false, miss: 0, studio: false, hero, awake: false, vy: 0, gusts: 3,
    climb(d) { climbK = 0; climbD = d; void api.act('climb') }, gust() { gustT = 0; sp.earA.kick(-6); sp.earB.kick(-6); sp.squash.kick(1.6) },
    get acting() { return act !== null },
    sit(on, back = false) { sitting = on; if (on) hug = back }, sleep(on) { sleeping = on }, land(v) { sp.squash.kick(-Math.min(6, v * 0.42)); sp.crouch.kick(Math.min(1.7, v * 0.13)); sp.earA.kick(v * 0.9); sp.earB.kick(v * 0.9); sp.hp.kick(v * 0.22); tailP.forEach(s => s.kick(-v * 0.35)) }, crouch(on) { low = on },
    shakeOff() { if (shakeT < 0) shakeT = 0 },
    act(kind) {
      actDone?.(); actDone = null; const a = ACTS[kind]; if (!a) return Promise.resolve()
      act = a; actName = kind; actT = 0
      if (a.tool !== toolKind) { tool?.removeFromParent(); tool = null; toolKind = a.tool ?? ''; if (a.tool) { tool = toolMesh(a.tool); tool.scale.setScalar(a.tool === 'hammer' ? 1.3 : 1.6); bones[B.chest].add(tool) } }
      return new Promise<void>(r => { actDone = r })
    },
    mood(m) { mood = m }, talk(on) { talking = on }, lookAt(p) { look3 = p }, 
    setLook(l) { L = { ...l }; who = persona(L, hero); rebuild() },
    dispose() { gone = true; living.delete(api); gear?.group.removeFromParent(); shades?.dispose(); skel.dispose(); for (const o of [bits, eyes, mouth, glass]) o?.geometry.dispose(); for (const m of [mSkin, mFur, mLock, mEye, mBits, mMouth]) m.dispose() },
    update(dt, s) {
      if (dt <= 0) return; dt = Math.min(dt, 0.1); t += dt
      const sport = api.hold?.sport ?? null, speed = sport ? 0 : s.speed, swim = !!s.swimming, gliding = !!s.gliding, ground = s.grounded && !swim; sk = cl(skS.to(sport ? 1 : 0, dt), 0, 1)
      if (sport) { const kind = sport.kind === 'lift' ? sport.gear ?? null : sport.kind, key = kind ? kind + (sport.bare ? '-' : '') + sport.paint : ''; if (key !== gearOf) { gearOf = key; gear?.group.removeFromParent(); gear = null; if (kind) { const f = b.def.parts.find(q => q.tag === 'foot'); gear = gearFor(kind, f ? f.r as readonly number[] : [0.06, 0.05, 0.09], sport.paint?.[0], sport.paint?.[1]); if (sport.bare || sport.kind === 'lift') for (const q of gear.poles.splice(0)) q.removeFromParent(); gear.group.traverse(o => { o.userData.always = o.userData.alone = true }); body.add(gear.group) } } }
      { // ski glasses: theirs, or lent to whoever skis with bare eyes; down on the slope, up on the brow at all other times
        const own = L.glasses === 'goggles', slope = !!sport && (sport.kind === 'ski' || sport.kind === 'board'), want = slope && (sport.don === undefined || sport.don > 0.9) ? 1 : 0, need = own || slope && !L.glasses && sport.don === undefined || !own && visor > 0.02 && !L.glasses
        visor += (want - visor) * (1 - Math.exp(-dt * 7)); if (want && visor > 0.995) visor = 1
        if (need && !shades && b.eyes.length) { shades = skiGlasses(b, (b.def.skin === 'fur' ? 0.55 * (b.def.parts.find(q => q.tag === 'head')?.len ?? 0) : 0.008) * (0.5 + L.fluff * 0.85), L.hat && L.hat !== 'flowers' ? 0.03 : 0); bones[B.head].add(shades.group) } else if (!need && shades) { shades.dispose(); shades = null }
        if (shades) { shades.set(visor); shades.group.scale.setScalar(own ? 1 : Math.max(0.02, Math.min(1, visor * 3))) } }
      if (!sport && gear && sk < 0.5) { gear.group.removeFromParent(); gear = null; gearOf = '' }
      const e = root.matrixWorld.elements; root.updateWorldMatrix(true, false); const wx = e[12], wy = e[13], wz = e[14], yaw = Math.atan2(e[8], e[10])
      if (Number.isNaN(lastYaw)) lastYaw = yaw; let dy = yaw - lastYaw; dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2; lastYaw = yaw; const turn = cl(dy / dt, -9, 9)
      let vy = Number.isNaN(lastP.x) ? 0 : (wy - lastP.y) / dt; if (Math.abs(vy) > 25) vy = 0; lastP.set(wx, wy, wz)
      const acc = cl((speed - lastV) / dt, -40, 40); lastV = speed
      // ---- blends
      const lies = !!api.hold?.lie, ly = sp.lie.to(lies ? 1 : 0, dt), doze = lies ? api.hold!.asleep ?? 1 : 0
      const run = sp.run.to(ground || !swim ? sm(5.2, 7.4, speed) : 0, dt), walk = sp.walk.to(ground ? sm(0.05, 1.2, speed) : 0, dt), air = sp.air.to(!s.grounded && !swim && !gliding ? 1 : 0, dt), sw = sp.swim.to(swim ? 1 : 0, dt), gl = sp.glide.to(gliding ? 1 : 0, dt), sl = sp.sleep.to(sleeping ? 1 : 0, dt), st = sp.sit.to(sitting || sleeping ? 1 : 0, dt) 
      if (wasSwim && !swim && shakeT < 0 && s.grounded) { shakeT = -2 } wasSwim = swim; if (swim) { api.wet = Math.min(1, api.wet + dt * 3); if (shakeT === -2) shakeT = -1 }
      if (shakeT === -2 && speed < 6.5 && s.grounded) shakeT = 0
      // ---- act
      A.fill(0)
      if (act) { actT += dt; sample(act, actT, A); if (actDone && actT >= act.hit) { const f = actDone; actDone = null; emit('hit', B.handR, actName); f() } if (actT >= act.dur) { act = null; api.actAt = null } }
      if (tool) { const on = act !== null && actT > 0.03; tool.visible = on }
      // ---- gait, always on two legs. The pace is counted in steps a second that an eye can follow: a waddle, a bouncy trot, a run
      const amp = sm(0.8, 4, speed), ru = walk * run * (1 - sw), w1 = walk * (1 - sw), p0 = phase, pace = lerp(lerp(2.9, 3.9, amp), 4.9, run) * sm(0, 0.5, speed)
      if (ground) phase = (phase + pace / 2 * dt) % 1
      const ph = phase * Math.PI * 2, up1 = Math.abs(Math.cos(ph)), fly = w1 * amp * sm(0.72, 1, up1) // both feet leave the ground between steps
      if (ground && speed > 0.3) { const cross = (q: number) => (p0 < q && phase >= q) || (p0 > phase && (p0 < q || phase >= q)); if (cross(0.07)) { emit('step', B.footL); sp.squash.kick(-0.45 * amp) } if (cross(0.57)) { emit('step', B.footR); sp.squash.kick(-0.45 * amp) } }
      if (sport) { snow.step(sport, dt, restF.y); if (snow.shake) { if (shakeT < 0) shakeT = 0 } } else if (sk < 0.01) snow.reset()
      // ---- shake off
      let sh = 0, shTw = 0; if (shakeT >= 0) { shakeT += dt; const q = shakeT / 0.95; if (q >= 1) { shakeT = -1; sp.earA.kick(5); sp.earB.kick(-5) } else { sh = Math.sin(Math.min(1, q) * Math.PI) ** 0.6; shTw = shakeT * 47; api.wet = Math.max(0.12, api.wet - dt * 1.25); if (t - lastDrip > 0.035) { lastDrip = t; emit('shake', rnd() < 0.45 ? B.head : rnd() < 0.6 ? B.chest : B.tail2) } } } else if (!swim) api.wet = Math.max(0, api.wet - dt * 0.05)
      // ---- face and attention
      if (talking && !act && ACTS.talkA) { if ((gestIn -= dt) < 0) { const opts = mood === 'sad' ? ['talkC'] : mood === 'happy' || mood === 'surprised' ? ['talkA', 'talkB', 'talkD'] : ['talkA', 'talkB', 'talkC', 'talkD'], o = opts.filter(n => n !== lastGest), n = (o.length ? o : opts)[Math.floor(rnd() * (o.length || 1))]; lastGest = n; act = ACTS[n]; actName = n; actT = 0; gestIn = 0.5 + rnd() * 1.3 } }
      else if (!talking) { gestIn = 0.25; if (act && actName.startsWith('talk') && actT < act.dur * 0.6) actT = act.dur * 0.6 }
      { const w = BROWS[mood], k = talking ? 1 : 0; const wake = seen > 0.25 && seen < 1.7 ? 1 : 0; brow.x = sp.brR.to(Math.max(w[0], who.brow[0], wake * 0.9) + k * (0.25 + 0.55 * Math.max(0, Math.sin(t * 2.7 + seed) * Math.sin(t * 1.1))), dt); brow.y = sp.brT.to(Math.max(w[1], who.brow[1]), dt); brow.z = b.def.id === 'owl' ? 0 : sp.brS.to(Math.max(w[2], k * 0.6, wake * 0.7, who.brow[2]), dt) }
      const Md = MOODS[mood], idle = ground && speed < 0.2 && !act && shakeT < 0 && !sleeping && !sport && !lies
      if ((glanceIn -= dt) < 0) { const far = rnd() < 0.55; gx = (rnd() * 2 - 1) * (far ? 0.9 : 0.35); gy = (rnd() * 2 - 1) * 0.28 - 0.04; if (rnd() < 0.35) { gx = 0; gy = 0 } glanceIn = (0.7 + rnd() * 3.2) * (who.glance ?? 1); if (rnd() < 0.12) blinkIn = 0; if (rnd() < 0.25) sniff = 0.55 }
      let ex = 0, ey = 0, turnB = 0; hy = 0; hp = 0
      // noticing somebody: eyes, then head, ears, brows, and only then the smile. Not again until they have been gone a while
      if (look3) { if (away > 18) seen = 0; away = 0; const s0 = seen; seen += dt; if (s0 < 0.15 && seen >= 0.15) { sp.earA.kick(-9); sp.earB.kick(-9); if (blinkT < 0) blinkT = 0; blinkIn = 3.4 } if (s0 < 0.42 && seen >= 0.42) { sp.squash.kick(1.3); hop = 0 } } else { away += dt; seen = 99 }
      const aware = sm(0.12, 0.4, seen), fresh = seen < 3 ? 1 : 0
      // a head to one side: soon after noticing, and now and then while listening or idling
      if ((tiltIn -= dt) < 0 || (seen > 1.1 && seen - dt <= 1.1)) { tiltR = (rnd() < 0.5 ? -1 : 1) * (0.21 + rnd() * 0.06); tiltFor = 1.3 + rnd() * 0.8; tiltIn = (look3 ? 4 : 7) + rnd() * 6 } if ((tiltFor -= dt) < 0) tiltR = 0
      // the player looks back at you after standing a while
      stillT = idle && !talking ? stillT + dt : 0; let peek = 0; if (api.hero && !look3 && env.camera) { backIn -= dt; if (stillT > 4 && backIn < 0) { backIn = 20 + rnd() * 10; peekT = 2.4; blinkIn = 1 } peekT = stillT > 0 ? peekT - dt : 0; peek = peekT > 0 ? 1 : 0 }
      if (look3) { T1.copy(look3); root.worldToLocal(T1); const d = b.def; T1.x /= L.size; T1.y = T1.y / L.size - d.hc[1]; T1.z /= L.size; const a = Math.atan2(T1.x, T1.z), h = Math.hypot(T1.x, T1.z); if (Math.abs(a) < 2.3) { ex = cl(a, -1.15, 1.15); ey = cl(-Math.atan2(T1.y, h), -0.6, 0.55) } hy = ex * 0.85 * aware; hp = ey * 0.8 * aware }
      else if (peek) { T1.setFromMatrixPosition(env.camera!.matrixWorld); root.worldToLocal(T1); const a = cl(Math.atan2(T1.x, T1.z), -1.25, 1.25); hy = a * 0.75; ex = a; turnB = Math.sign(a) * Math.min(0.6, Math.abs(a) * 0.55); hp = -0.08; ey = -0.1 }
      else if (idle) { ex = gx; ey = -gy; hy = gx * 0.75; hp = -gy * 0.7 } else { hy = cl(turn * 0.075, -0.5, 0.5); ex = hy * 1.5 }
      const k = sm(1.6, 0, speed); hy = lerp(cl(turn * 0.075, -0.5, 0.5), hy, look3 ? 0.85 : k)
      if (sl > 0.3) { hy = 0; hp = 0; ex = 0; ey = 0 }
      const HY = sp.hy.to(hy + g('headY'), dt), HP = sp.hp.to(hp + (mood === 'sad' ? 0.12 : 0) + (sl > 0.3 ? 0 : who.pitch ?? 0), dt), HR = sp.hr.to((idle ? tiltR : 0) + (sl > 0.3 ? 0 : who.roll ?? 0) + Md[7] - turn * 0.012, dt); fu.uSmile.value = cl(fa.uLids.value.y * 1.7 - 0.1, 0, 1)
      ey += cl(g('crouch') * 6, 0, 0.7) // eyes on what the paws are doing
      fa.uGaze.value.set(sp.gx.to(cl((ex - HY) * 1.5, -1, 1), dt), sp.gy.to(cl(-(ey - HP) * 1.5 - (mood === 'sad' ? 0.45 : 0), -0.8, 0.8), dt))
      if (ru > 0.3) blinkIn = Math.max(blinkIn, 0.6); if ((blinkIn -= dt) < 0) { blinkT = 0; blinkIn = rnd() < 0.18 ? 0.22 : 4.6 + rnd() * 4.4 } if (blinkT >= 0) { blinkT += dt * 0.17 / (who.blink ?? 0.17); if (blinkT > 0.17) blinkT = -1 }
      const bl = blinkT >= 0 ? sm(0, 0.04, blinkT) * (1 - sm(0.11, 0.17, blinkT)) : 0; shut = Math.max(sl, doze, sh, api.awake ? 0 : bl)
      const squint = Math.max(g('lid'), sk * snow.now[IX.squint]); fa.uLids.value.set(Math.min(1, Math.max(sp.lid.to(lerp(Math.max(Md[0], Math.min(/cat|fox|frog/.test(b.def.id) ? CUTE.sly : CUTE.lid, who.lid) * ({ neutral: 1, happy: 0.55, surprised: 0, sad: 1.1, sleepy: 1.4, smug: 1.15 })[mood]) + (b.def.id === 'frog' && !who.lid ? 0.07 : 0), 0.06, squint), dt), shut * 1.02)), cl(sp.lidB.to(lerp(Math.max(Md[1] * (b.def.id === 'owl' ? 0.6 : 1), mood === 'surprised' ? 0 : who.low + (fresh && seen > 0.7 && seen < 2.6 ? 0.07 : 0)), 0.75, squint), dt), 0, 1) * (1 - shut) + shut * 0.05, sp.tilt.to(Math.max(Md[2], who.tilt ?? 0), dt))
      { if (mood !== 'happy') glee = 0.02; else if (glee > 0 && (glee -= dt) <= 0) glee = -1.1 - rnd() * 0.4; else if (glee < 0 && (glee += dt) >= 0) glee = 3 + rnd() * 4; fa.uRound.value = shut > 0.3 ? 2 : glee < 0 || g('lid') > 0.55 ? 1 : 0 } // delight comes in moments, not on every line
      fa.uPupil.value = sp.pupil.to(Md[3] + 0.2 + (who.pupil ? who.pupil - 0.49 : 0) + (look3 ? 0.05 : 0), dt)
      const yap = talking ? Math.max(0, Math.sin(t * 19) * 0.5 + Math.sin(t * 11.3 + seed) * 0.5) * 0.75 + 0.08 : 0
      fa.uMouth.value.set(sp.curve.to(Md[4] + (mood === 'neutral' || mood === 'smug' ? who.curve ?? 0 : 0) + g('smile') + (ru > 0.5 || peek || seen > 0.6 && fresh ? 0.5 : 0), dt), cl(sp.open.to(Math.max(Md[5], yap, joy0 * 0.4, fresh && seen > 0.7 && seen < 2.2 ? 0.45 * (who.grin ?? 1) : 0, g('open'), ru * 0.42, gl * 0.4), dt) * (1 - sl) * (1 - doze), 0, 1), sp.wide.to((mood === 'sad' ? 0.62 : 1) * (who.wide ?? 1) + (talking ? Math.sin(t * 7.3) * 0.08 : 0), dt), mood === 'smug' ? 1 : mood === 'sad' ? 0 : who.smirk ?? 0)
      if (sniff > 0) sniff -= dt
      shade.visible = ground && !sleeping && !lies
      // ---- body
      breath += dt * lerp(lerp(3.1, 5, walk), 1.6, Math.max(sl, doze)); const br = Math.sin(breath), calmB = (1 - walk) * (1 - sw)
      const lean = cl(acc * 0.007, -0.16, 0.16), leanRun = ru * 0.2
      let crouch = sp.crouch.to((low ? 0.075 : 0) + g('crouch') * 0, dt) + g('crouch') + w1 * (-0.012 + lerp(-0.03 * (1 - up1), 0.045 - lerp(0.105, 0.135, run) * up1, amp))
      climbK += dt; gustT += dt; const cb = climbS.to(climbK < climbD * 0.8 ? 1 : 0, dt), gu = gustS.to(gustT < 0.75 ? 1 : 0, dt)
      let pitch = sp.pitch.to(w1 * 0.1 * amp + lean + st * -0.04, dt) + leanRun + sw * 0.98 + gl * (0.12 + speed * 0.018) + g('pitch') + air * cl(-api.vy * 0.03, -0.18, 0.24)
      let roll = sp.roll.to(cl(-turn * speed * 0.0075, -0.3, 0.3), dt) + w1 * -Math.sin(ph) * lerp(0.29, 0.1, amp) + g('roll') + joy0 * Math.sin(t * 7.6) * 0.16 + sw * Math.sin(t * 5) * 0.06 + Math.sin(shTw) * sh * 0.16 + gl * Math.sin(t * 1.9) * 0.1
      hop += dt; const leap = 0.1 * Math.sin(cl(hop / 0.3, 0, 1) * Math.PI); const joy = joy0 = joyS.to(glee < 0 && idle ? 1 : 0, dt), joyY = joy * 0.18 * Math.max(0, Math.abs(Math.sin(t * 7.6)) * 1.25 - 0.25), up2 = (leap + joyY) * 0.9; let y = 0.27 + g('lift') + leap + joyY, z = 0
      const sitK = st * (1 - sl); y -= crouch; y = lerp(y, 0.15 + br * 0.002, sitK); z -= sitK * 0.03
      if (sl > 0) { y = lerp(y, 0.165 + br * 0.006, sl); pitch = lerp(pitch, 0.98, sl) } // a loaf: belly down, chin on paws
      if (sk > 0.001) { const n = snow.now; y = lerp(y, n[IX.y], sk); z = lerp(z, n[IX.sz], sk); pitch = lerp(pitch, n[IX.pitch], sk); roll = lerp(roll, n[IX.roll], sk) }
      toward.add(want); toward.multiplyScalar(want.lengthSq() > 1e-8 ? 1 : Math.exp(-dt * 1.2)); toward.set(cl(toward.x, -0.05, 0.05), cl(toward.y, -0.11, 0.06), cl(toward.z, -0.05, 0.16)); want.set(0, 0, 0); api.miss = 0; { const p = heave = lerp(heave, cl(api.hold?.push ?? 0, 0, 1), 1 - Math.exp(-dt * 6)); pitch += 0.36 * p; y -= 0.035 * p; z -= 0.03 * p } pitch += toward.z / 0.25; y += toward.y
      const kick = swim ? speed : 0; if (sw > 0.01) y += sw * Math.sin(t * 3.1) * 0.015
      const hips = bones[B.hips], chest = bones[B.chest], head = bones[B.head]
      const sway = stS.to(idle && st < 0.05 ? weight : 0, dt); hips.position.set(w1 * Math.sin(ph) * lerp(0.05, 0.03, amp) + sway * 0.022 + toward.x, y - Math.abs(sway) * 0.004, z); hips.rotation.set(pitch * 0.62, w1 * Math.cos(ph) * 0.13 + Math.sin(shTw - 1.4) * sh * 0.3 - g('twist') * 0.3, roll - sway * 0.045)
      const R = b.def.rest; chest.position.set(0, R.chest[1] - R.hips[1], 0); chest.rotation.set(pitch * 0.38 + (b.def.phys.slouch ?? 0) * (1 - sl), -w1 * Math.cos(ph) * 0.3 + Math.sin(shTw) * sh * 0.34 + g('twist') + peekS.to(turnB, dt), -roll * 0.35 + sway * 0.06)
      const puff = 1 + br * 0.008 * (1 - walk * 0.6) + Math.max(sl, doze) * br * 0.022; chest.scale.set(puff, 1, puff * 1.004)
      head.position.set(0, R.head[1] - R.chest[1] - 0.042 + calmB * 0.009 * Math.sin(breath - 0.35) - fly * 0.012, R.head[2] + 0.008); { const f = b.def.phys, w = f.wide ** 0.75; head.scale.set(HEAD * f.head / puff / w, HEAD * f.head / f.tall, HEAD * f.head / puff / w) }
      const sn = sniff > 0 ? Math.sin(t * 34) * 0.022 : 0, nod = talking ? Math.sin(t * 5.1) * 0.035 + Math.sin(t * 8.7) * 0.02 : 0
      head.rotation.set(HP - (b.def.phys.slouch ?? 0) * (1 - sl) + g('headP') - pitch * lerp(0.9, 0.8, sl) + w1 * Math.sin(ph * 2 + 0.9) * 0.06 + sn + nod - air * cl(api.vy * 0.03, -0.25, 0.2) + sl * 0.12 + ly * 0.1, HY * (1 - ly) + w1 * Math.cos(ph) * 0.13 + Math.sin(shTw + 1.2) * sh * 0.55, HR + g('headR') - 0.17 * waves() /* makes room for the paw */ - roll * 0.5 * (1 - 1.3 * w1 * (1 - amp)) + w1 * Math.sin(ph - 0.9) * lerp(0.34, 0.15, amp) + Math.sin(shTw + 1.2) * sh * 0.16)
      if (sk > 0.001) { const n = snow.now; hips.position.x += n[IX.sx] * sk; chest.rotation.y += n[IX.twist] * sk; head.rotation.y += n[IX.headY] * sk; head.rotation.x += n[IX.headP] * sk; head.rotation.z -= n[IX.bRoll] * 0.62 * sk }
      hips.updateMatrix(); chest.updateMatrix(); M1.multiplyMatrices(hips.matrix, chest.matrix); M2.copy(M1).invert()
      // squash and stretch, keeping volume
      const sq = cl(sp.squash.to(air * cl(Math.abs(api.vy) * 0.012, 0, 0.09) + (low ? -0.1 : 0), dt) + g('squash') + w1 * amp * Math.cos(ph * 2 - 0.25) * 0.05 + calmB * br * 0.013 * (1 + sl * 0.9), -0.34, 0.28); const f = b.def.phys, K = L.size * SIZE * f.size, kw = K * f.wide / Math.sqrt(1 + sq); body.scale.set(kw, K * f.tall * (1 + sq), kw)
      body.position.set(0, sw * -0.02, 0); body.rotation.set(0, 0, 0)
      if (sk > 0.001) { // the whole of them goes over onto the edge, and round and round in the snow
        const n = snow.now, kh = body.scale.y; body.rotation.order = 'ZYX'; body.rotation.set(snow.over, n[IX.bYaw] * sk, n[IX.bRoll] * sk); body.position.y += sk * kh * (n[IX.up] + (gear ? gear.kind === 'skate' ? 0.045 : sport?.kind === 'lift' ? 0 : 0.024 : 0) * (snow.lie(0, SF) + snow.lie(1, SF)) * 0.5)
        if (snow.over) { T1.set(0, 0.3 * kh, 0); T2.copy(T1).applyQuaternion(body.quaternion); body.position.add(T1).sub(T2) }
      }
      // ---- feet
      for (const side of [1, -1] as const) {
        const Lft = side > 0, q = ph + (Lft ? 0 : Math.PI), foot = bones[Lft ? B.footL : B.footR]
        FT.set(side * restF.x, restF.y, restF.z)
        const lift = Math.max(0, Math.sin(q - Math.PI)), zz = Math.cos(q) // on the ground while sin(q) > 0, sweeping back
        FT.y += w1 * lift * lerp(0.15, 0.21, amp) + fly * 0.075 + up2; FT.z += w1 * zz * (lerp(0.17, 0.29, amp) + ru * 0.02) - ru * 0.05; let toe = w1 * (-Math.max(0, -Math.sin(q + 0.7)) * lerp(0.4, 0.75, amp) + Math.max(0, Math.cos(q)) * lerp(0.35, 0.25, amp)); FT.x += side * w1 * 0.014
        if (air > 0.01) { FT.y += air * (0.05 + (Lft ? 0.05 : 0) + cl(api.vy * 0.008, -0.04, 0.05)); FT.z += air * (Lft ? 0.07 : -0.07) - air * cl(api.vy * 0.01, -0.06, 0.08); toe += air * 0.45 }
        if (sitK > 0.01) { FT.lerp(T1.set(side * 0.13, 0.075, 0.2), sitK); toe = lerp(toe, -1.05, sitK); const kk = api.hold?.kick; if (kk !== undefined) { const f = cl(kk * 0.5 + 0.5, 0, 1); FT.lerp(T1.set(side * 0.12, lerp(-0.13, 0.13, f), lerp(-0.02, 0.36, f)), sitK); toe = lerp(toe, lerp(0.5, -0.5, f), sitK) } }
        if (sl > 0.01) { FT.lerp(T1.set(side * 0.15, 0.06, 0.03), sl) }
        const dang = Math.max(sw, gl, cb)
        if (dang > 0.01) { // legs trail from the hips
          const kk = cb > Math.max(sw, gl) ? Math.sin(t * 24 + (Lft ? 0 : Math.PI)) * 1.5 : sw > gl ? Math.sin(t * lerp(5, 11, cl(kick / 4, 0, 1)) + (Lft ? 0 : Math.PI)) : Math.sin(t * 2.3 + (Lft ? 0 : 0.9)) * 0.45
          T1.set(side * 0.1, sw > gl ? -0.2 : -0.2, sw > gl ? 0.02 + kk * 0.07 : 0.0 + kk * 0.05).applyQuaternion(hips.quaternion).add(hips.position); FT.lerp(T1, dang); toe = lerp(toe, sw > gl ? 1.7 : 0.75 + kk * 0.3, dang)
        }
        if (sk > 0.001) { snow.foot(Lft ? 0 : 1, SF); FT.lerp(T1.set(SF.x, SF.y, SF.z), sk); toe = lerp(toe, SF.toe, sk) }
        // stand on the actual slope
        const gs = Lft ? sp.gL : sp.gR; let off = 0
        if (env.ground && !(api.hold && !api.hold.speed) && !api.studio && s.grounded && !swim && speed < 6) { T1.copy(FT).multiplyScalar(L.size).applyAxisAngle(T2.set(0, 1, 0), yaw); off = cl((env.ground(wx + T1.x, wz + T1.z, wy + 0.2) - wy) / L.size, -0.16, 0.16) }
        FT.y += gs.to(off, dt); 
        T1.copy((Lft ? limbs.lL : limbs.lR).a).applyQuaternion(hips.quaternion).add(hips.position); W1.copy(T1)
        solve(Lft ? limbs.lL : limbs.lR, W1, FT, bones[Lft ? B.legL : B.legR], bones[Lft ? B.shinL : B.shinR], foot, 1.35)
        foot.rotation.set(toe, side * 0.16, 0); if (sk > 0.001) { SQ.setFromEuler(SE.set(SF.toe, SF.yaw, SF.roll)); foot.quaternion.slerp(SQ, sk) }
      }
      if (ground && speed < 6) { const lowf = Math.min(sp.gL.x, sp.gR.x); if (lowf < 0) hips.position.y += lowf * 0.75 }
      // ---- standing about: paws clasped in front, or behind the back, or just hanging; weight shifts from foot to foot
      if ((stanceIn -= dt) < 0) { stanceIn = 5 + rnd() * 9; stance = /otter|mouse|squirrel|bunny|hedgehog/.test(b.def.id) && rnd() < 0.7 ? 1 : Math.floor(rnd() * 4); weight = rnd() < 0.4 ? 0 : rnd() < 0.5 ? 1 : -1 } if (front && stance === 1 || wrist && stance === 2) stance = 0
      const calm = idle && st < 0.05 && sw < 0.05 && gl < 0.05, cF = stF.to(calm && (stance === 1 || mood === 'sad' && !front) ? 1 : 0, dt), cB = stB.to(calm && stance === 2 ? 1 : 0, dt)
      // ---- hands: gait in chest space, ground contact and acts on top
      const cr = R.chest[1], lg = b.def.long ?? 0, cu = cr - lg
      for (const side of [1, -1] as const) {
        const Lft = side > 0, h = Lft ? HNL : HNR, q = ph + (Lft ? Math.PI : 0)
        h.set(side * (0.193 + w1 * lerp(0.075, 0.03, amp)), 0.42 + (b.def.long ?? 0) - w1 * 0.035 - cr + br * 0.006, 0.175 - w1 * lerp(0.075, 0.12, amp)) // paws rest a little forward, on the sides of the tummy
        h.z += w1 * Math.cos(q) * lerp(0.13, 0.15, amp) + w1 * 0.03; h.y += w1 * (0.07 * lerp(1, 0.3, amp) + Math.max(0, Math.cos(q)) * lerp(0.04, 0.1, amp)) /* a marching swing: up in front, down behind */
        if (front) h.x += side * 0.035 * cl(1 - w1, 0, 1); if (wrist && Lft && calm) h.lerp(T1.set(0.262, 0.35 - cu, 0.12), 1 - cF)
        if (cF > 0.01) h.lerp(T1.set(side * 0.034, 0.41 - cu, 0.236 + (Lft ? 0.018 : 0)), cF); if (cB > 0.01) { h.lerp(T1.set(side * 0.235, 0.36 - cu, -0.09), cB) }
        if (ru > 0.01) h.lerp(T1.set(side * (0.37 + 0.02 * up1), 0.47 - cu + 0.045 * up1, -0.15 + 0.03 * Math.cos(q)), ru) // arms swept back and out like wings
        if (air > 0.01) h.lerp(T1.set(side * 0.32, 0.53 - cu + cl(-api.vy * 0.022, -0.1, 0.2), 0.07), air * 0.85)
        if (joy > 0.01) h.lerp(T1.set(side * (0.19 + joyY * 0.75), 0.53 - cu + joyY * 0.9, 0.2 - joyY * 0.4), joy) // paws up under the chin
        if (!api.hero && !Lft && idle && seen > 0.7 && seen < 1.9) h.lerp(T1.set(-0.45 + 0.025 * Math.sin(seen * 17), 0.585 - cu, 0.1), sm(0.7, 0.9, seen) * sm(1.9, 1.65, seen)) // a small wave
        if (!api.hero && Lft && idle && seen > 0.7 && seen < 1.9) h.lerp(T1.set(0.27, 0.37 - cu, 0.09), sm(0.7, 0.9, seen) * sm(1.9, 1.65, seen)) // the other one hangs easy, off the tummy
        if (sitK > 0.01) h.lerp(T1.set(side * 0.115, 0.31 - cu, 0.17), sitK)
        if (ly > 0.01) h.lerp(T1.set(side * 0.085, 0.43 - cu + br * 0.004, 0.235), ly)
        if (sl > 0.01) h.lerp(T1.set(side * 0.1, 0.05, 0.33 + lg).applyMatrix4(M2), sl)
        if (sw > 0.01) { const a = t * lerp(4.5, 9, cl(kick / 4, 0, 1)) + (Lft ? 0 : Math.PI); h.lerp(T1.set(side * 0.13, 0.27 + Math.sin(a) * 0.08, 0.36 + lg + Math.cos(a) * 0.1).applyMatrix4(M2), sw) }
        if (gl > 0.01) h.lerp((Lft ? T1.set(0.37, 0.52 + 0.03 * Math.sin(t * 2.3), 0.1 + 0.03 * Math.sin(t * 1.7)) /* out for balance */ : T1.copy(POLE)).applyMatrix4(M2), gl)
        if (sk > 0.001) { snow.hand(Lft ? 0 : 1, SF); h.lerp(T1.set(SF.x, SF.y + lg, SF.z).applyMatrix4(M2), sk) }
        if (sh > 0.01) h.x += side * 0.04 * sh
        const own = api.hold ? null : api.arms?.[Lft ? 0 : 1], grip = api.hold?.hands?.[Lft ? 0 : 1] ?? own, gk = Lft ? (gripL += ((grip ? 1 : 0) - gripL) * (1 - Math.exp(-dt * 9))) : (gripR += ((grip ? 1 : 0) - gripR) * (1 - Math.exp(-dt * 9)))
        if (grip) { root.updateWorldMatrix(true, false); if (own) T2.copy(own); else root.worldToLocal(T2.copy(grip)).divideScalar(L.size); (Lft ? GRL : GRR).copy(T2.applyMatrix4(M2)) } if (gk > 0.01) h.lerp(Lft ? GRL : GRR, gk)
        // what runs through the paw: a bar somebody names, the handle of a tool, the umbrella's
        const i = Lft ? 0 : 1, world = api.hold ? api.hold.bars?.[i] : null, mine = api.hold ? null : api.bars?.[i], swung = !Lft && !!tool && !!act && HANDLED.test(toolKind), hung = !Lft && gl > 0.5 && !api.lifted && !api.hold; const poling = !!gear?.poles.length && !grip && snow.poles > 0.5; let bar: THREE.Vector3 | null = null
        if (poling) { POLES[i].set(side * -0.1, 0.8, 0.52 + 0.3 * snow.now[IX.wind]).normalize(); bar = BAR.copy(POLES[i]).transformDirection(M2) } else if (world) { root.updateWorldMatrix(true, false); bar = BAR.copy(world).transformDirection(M3.copy(root.matrixWorld).invert()).transformDirection(M2) } else if (mine) bar = BAR.copy(mine).transformDirection(M2); else if (swung) bar = BAR.set(-Math.sin(leanOut()), Math.cos(leanOut()) * Math.cos(g('tool')), Math.cos(leanOut()) * Math.sin(g('tool'))); else if (hung) bar = BAR.copy(STAFF).transformDirection(M2)
        const shut = (closed[i] += ((bar && fu.uPaw.value.w ? 1 : 0) - closed[i]) * (1 - Math.exp(-dt * 11))); if (Lft) fu.uGrip.value.x = shut; else fu.uGrip.value.y = shut
        const w = g('w'); if (act && w > 0.001) {
          const o = Lft ? HAND.L : HAND.R; T1.set(A[o], A[o + 1], A[o + 2]); if (act.body) T1.applyMatrix4(M2); else T1.y -= cr
          if (api.actAt && act.reach && (act.reach === 'LR' || !Lft)) { const near = Math.exp(-(((actT - act.hit) / 0.085) ** 2)); T2.copy(api.actAt); root.worldToLocal(T2); T2.divideScalar(L.size).applyMatrix4(M2); if (act.reach === 'LR') T2.x += side * 0.05; const lb = Lft ? limbs.aL : limbs.aR; W1.subVectors(T2, lb.a); const mx = (lb.l1 + lb.l2) * 1.3; if (W1.length() > mx) W1.setLength(mx); if (W1.z > 0.02) T1.lerp(T2.copy(lb.a).add(W1), near * 0.85) }
          h.lerp(T1, w)
        }
        const lb = Lft ? limbs.aL : limbs.aR, hand = bones[Lft ? B.handL : B.handR]
        if (!grip && !(act && TOFACE.test(actName)) && gl < 0.5 && sw < 0.5 && sl < 0.3) { // short arms: no further than they go (stretched, the fur comes in strips), and never into the cheek or the eye
          const hr = b.def.headR, cx = head.position.x, cy = head.position.y + (b.def.hc[1] - R.head[1]) * head.scale.y, cz = head.position.z + (b.def.hc[2] - R.head[2]) * head.scale.z, rx = hr[0] * head.scale.x + 0.045, ry = hr[1] * head.scale.y + 0.045, rz = hr[2] * head.scale.z + 0.05, most = lb.l1 + lb.l2 + 0.035 /* the shoulder comes along */
          for (let n = 0; n < 4; n++) { W1.subVectors(h, lb.a); if (W1.length() > most) h.copy(lb.a).add(W1.setLength(most)); const qx = (h.x - cx) / rx, qy = (h.y - cy) / ry, qz = (h.z - cz) / rz, q = qx * qx + qy * qy + qz * qz; if (q >= 1) break; if (Math.abs(h.x) > 0.2) h.x = cx + side * rx * Math.sqrt(Math.max(0, 1 - qy * qy - qz * qz)); else h.y = cy - ry * Math.sqrt(Math.max(0, 1 - qx * qx - qz * qz)); if (n > 0) h.y -= 0.03 }
        }
        // an arm never grows: what is out of reach the shoulder goes to meet, four centimetres and no more
        reach.subVectors(h, lb.a); { const d = reach.length(), over = d - (lb.l1 + lb.l2) * 1.01; if (grip) { const m = Math.max(0, over - 0.02); want.addScaledVector(reach, m / d * 0.5 * (1 - Math.exp(-dt * 9))); api.miss = Math.max(api.miss, over - 0.045) } reach.multiplyScalar(over > 0 ? Math.min(0.045, over) / d : 0).add(lb.a) }
        solve(lb, reach, h, bones[Lft ? B.armL : B.armR], bones[Lft ? B.foreL : B.foreR], hand, 1.01)
        const fore = bones[Lft ? B.foreL : B.foreR], held = !!bar && !!fu.uPaw.value.w; if (held) { // across the handle, and the handle in the bend of the paw
          T1.copy(lb.d2).applyQuaternion(fore.quaternion); lieOn(LIE[i], bar!, T1, side); if (!swung && (grip || hung || poling)) { h.addScaledVector(inside(T2, LIE[i], side, fu.uPaw.value.w), -shut); solve(lb, reach, h, bones[Lft ? B.armL : B.armR], fore, hand, 1.01) } }
        hand.quaternion.copy(fore.quaternion)
        // palms face back when the arms hang, forward when raised
        const face = cl(1 - (h.y - (0.355 + lg - cr)) * 4, 0, 1) * (1 - g('w') * 0.7) * (1 - sw); hand.quaternion.multiply(Q1.setFromAxisAngle(lb.d2, side * face * 2.4)).multiply(WRIST[Lft ? 0 : 1])
        if (!Lft) { // a wave comes from the wrist: toes up, palm to whoever it is for, and to and fro
          const hi = waves(); if (hi > 0.01) hand.quaternion.premultiply(Q1.setFromAxisAngle(T1.set(0, 0, 1), -hi * (0.85 + 0.34 * Math.sin((act ? actT : seen) * 17)))) }
        if (shut > 0.01) hand.quaternion.slerp(LIE[i], shut)
        if (gear?.poles.length) { const q = gear.poles[i]; q.visible = snow.poles > 0.02; q.scale.setScalar(Math.max(0.02, snow.poles)); q.position.copy(hand.position); if (held) q.position.addScaledVector(inside(T2, hand.quaternion, side, fu.uPaw.value.w), shut); q.position.applyMatrix4(M1); q.quaternion.setFromUnitVectors(T1.set(0, 1, 0), POLES[i]) }
        if (sl > 0.01) { Q2.setFromUnitVectors(lb.d2, T1.set(0, -0.55, 0.83)); Q1.setFromRotationMatrix(M3.extractRotation(M2)).multiply(Q2); hand.quaternion.slerp(Q1, sl) }
      }
      if (tool && act) { tool.position.copy(bones[B.handR].position); if (closed[1] > 0.01 && HANDLED.test(toolKind)) tool.position.addScaledVector(inside(T1, bones[B.handR].quaternion, -1, fu.uPaw.value.w), closed[1]); tool.rotation.set(g('tool'), 0, HANDLED.test(toolKind) ? leanOut() : 0); if (toolKind === 'can') { tool.position.y -= 0.05 } }
      // ---- what is on the feet
      if (gear) { const g0 = gear; g0.feet.forEach((q, i) => { const f = bones[i ? B.footR : B.footL]; q.quaternion.copy(f.quaternion); q.position.set(0, -restF.y, 0).applyQuaternion(f.quaternion).add(f.position); const on = snow.lie(i ? 1 : 0, SF); if (on < 1) { q.position.lerp(T1.set(SF.x, -0.03, SF.z), 1 - on); q.quaternion.slerp(SQ.setFromEuler(SE.set(0, SF.yaw, 0)), 1 - on) } }); g0.group.scale.setScalar(Math.max(0.01, snow.shown))
        if (g0.board) { T1.subVectors(g0.feet[0].position, g0.feet[1].position).normalize(); snow.foot(0, SF); g0.board.quaternion.setFromUnitVectors(T2.set(1, 0, 0), T1).multiply(SQ.setFromAxisAngle(T2, SF.toe)).multiply(Q1.setFromAxisAngle(T3.set(0, 1, 0), Math.PI / 2)); g0.board.position.addVectors(g0.feet[0].position, g0.feet[1].position).multiplyScalar(0.5) } }
      // ---- glider
      if (gl > 0.02 && !glider) { glider = gliderFor(L, STEM); body.add(glider) }
      if (glider) { glider.visible = gl > 0.02 && !api.lifted; if (glider.visible) { { const k = Math.max(0.02, gl); glider.scale.set(k * (1 - gu * 0.1), k * (1 + gu * 0.32), k * (1 - gu * 0.1)) } (glider.userData.charms as Charm[]).forEach((c, i) => { const on = i < api.gusts ? 1 : 0; c.lit += (on - c.lit) * Math.min(1, dt * (on ? 5 : 3)); c.m.emissiveIntensity = 0.03 + c.lit * (1.5 + 0.35 * Math.sin(t * 3 + i * 1.7)); c.m.color.set('#6d665c').lerp(GOLD, c.lit); const p = c.lit > 0.03 && c.lit < 0.97 ? Math.sin(c.lit * Math.PI) * 0.7 : 0; c.k.scale.setScalar(0.85 + c.lit * 0.25 + p); c.o.rotation.set(-0.35 - gu * 0.9 + Math.sin(t * 2.6 + i) * 0.12, 0, Math.sin(t * 2.1 + i * 2) * 0.16) }); glider.rotation.set(-0.1 + Math.sin(t * 2.3) * 0.05, t * 0.0, roll * 0.8 - 0.12 + Math.sin(t * 1.9) * 0.05); glider.position.set(0, STEM * glider.scale.y, 0).applyQuaternion(glider.quaternion).add(POLE); STAFF.set(0, 1, 0).applyQuaternion(glider.quaternion) } }
      // ---- ears: springs driven by what the head just did
      if ((flickIn -= dt) < 0) { flickIn = 1.5 + rnd() * 5; if (!sleeping || rnd() < 0.4) (rnd() < 0.5 ? sp.earA : sp.earB).kick((rnd() < 0.5 ? -1 : 1) * (5 + rnd() * 4)) }
      const back = sp.ear.to(Md[6] + (sl > 0.3 ? 0 : who.ear ?? 0) + g('ear') + ru * 0.5 - (seen > 0.15 && seen < 1.6 ? 0.3 : 0) + sw * 0.4 + sl * 0.35 + gl * 0.3 + gu * 0.7 + sh * 0.3 + sk * snow.now[IX.ear], dt), eTarget = cl(-vy * 0.05, -0.45, 0.5) + w1 * Math.sin(ph * 2 - 0.9) * lerp(0.24, 0.42, run) * amp + calmB * Math.sin(breath - 0.5) * 0.05
      const ea = sp.earA.to(eTarget, dt), eb = sp.earB.to(eTarget, dt), eY = sp.earY.to(cl(-turn * 0.06, -0.35, 0.35) + Math.sin(shTw + 0.4) * sh * 0.8, dt)
      for (const side of [1, -1] as const) { const v = side > 0 ? ea : eb, E = bones[side > 0 ? B.earL : B.earR], Tp = bones[side > 0 ? B.tipL : B.tipR]; E.rotation.set(-back * 0.75 - v * 0.35, eY * 0.3, -side * (back * 0.3 + v * 0.35) + eY * 0.55); Tp.rotation.set((b.def.id === 'bunny' && side < 0 ? 1.15 : 0) /* one ear never quite stands up */ - v * 0.9 - back * 0.3, 0, eY * 0.7 - side * v * 0.3) }
      // ---- tail follows through, one joint after another
      const D = b.def, wag = D.tailWag * (mood === 'happy' ? 1.7 : 1), live = 1 - sl, plume = D.id === 'redpanda' || D.id === 'fox' // a tail this big is carried to one side (its shape in species.ts), so that the back, the scarf and the feet can be seen, and the tail from the front
      hugK += ((sitting && hug || lies ? 1 : 0) - hugK) * (1 - Math.exp(-dt * 5)); const round = hugK > 0.004 ? wrapTail() : null
      for (let i = 0; i < 5; i++) {
        const q = t * (mood === 'happy' ? 5 : 1.35) - i * 0.75, tb = bones[B.tail0 + i]
        const ty = (Math.sin(q) * wag * (plume ? 0.6 : 1) * (0.22 + i * 0.07) * (idle || sitting ? 1 : 0.5)) * live - cl(turn * 0.075, -0.45, 0.45) * (0.5 + i * 0.16) - w1 * Math.sin(ph - i * 0.6) * (plume ? 0.075 : 0.13) + Math.sin(shTw - 2 - i * 0.5) * sh * 0.3 + sl * 0.42 + sk * snow.now[IX.tailY] * (0.45 + i * 0.12)
        const drag = cl(vy * 0.028, -0.3, 0.3) - gu * 0.28, tp = (ru * (i === 0 ? -0.18 : 0.06) + drag * (0.6 + i * 0.1) + sw * (i === 0 ? -0.6 : 0.0) + w1 * Math.sin(ph * 2 - i * 0.7) * lerp(0.06, 0.2, amp) + cl(acc * 0.006, -0.12, 0.12) + sk * snow.now[IX.tailP] * (i ? 0.2 : 1) + sitK * (i === 0 ? 0.25 : 0.0) - sl * (i === 0 ? 0.5 : 0))
        if (plume && !i) tb.scale.setScalar(0.88)
        tb.rotation.set(tailP[i].to(tp, dt), tailY[i].to(ty, dt), 0); if (round) { const k = hugK * hugK * (3 - 2 * hugK); tb.quaternion.slerp(round[i], k); if (i > 2) { tb.rotation.y += Math.sin(q * 0.7) * 0.09 * k * live } }
      }
      // ---- hair lags behind the body
      { const on = act && actName === 'blow' && actT > 0.7 && actT < 1.35; fu.uPuff.value += ((on ? 1 + 0.16 * Math.sin(actT * 34) : 0) - fu.uPuff.value) * (1 - Math.exp(-dt * (on ? 16 : 7))) }
      fu.uLag.value.set(sp.lagX.to(cl(-turn * 0.05, -0.5, 0.5) + Math.sin(shTw - 0.5) * sh * 0.9, dt), sp.lagY.to(cl(-vy * 0.06, -0.5, 0.5), dt), sp.lagZ.to(cl(-speed * 0.035 - acc * 0.012 - sk * snow.now[IX.wind] * 0.5, -0.6, 0.4), dt)); fu.uWind.value.set(t, sk * snow.now[IX.wind]); fu.uWet.value = api.wet
      if (!api.hero && !api.studio && Math.abs(wx - social.x) + Math.abs(wz - social.z) < 12 && root.visible) social.fill.push(wx, root.position.y, wz, api.height)
      { const g = api.hero || api.studio ? 0 : inTheWay(wx, root.position.y, wz, api.height); thin.value += (g - thin.value) * (1 - Math.exp(-dt * 7)); if (thin.value < 0.004) thin.value = 0 }
      if (!api.hero && !api.studio) social.next = Math.min(social.next, Math.hypot(wx - social.x, wz - social.z))
      // ---- detail by size on screen
      let d = 3; if (env.camera && !api.studio) { T1.setFromMatrixPosition(env.camera.matrixWorld); d = Math.hypot(T1.x - wx, T1.y - wy, T1.z - wz) * Math.tan(env.camera.fov * 0.00873) / 0.466 }
      const Q = api.studio || env.quality === 'high' ? 2 : env.quality === 'medium' ? 1 : 0, main = api.hero || d < 3 /* someone you are talking to */, few = api.studio ? 1 : crowd.share * (main ? 1 : [0.3, 0.38, 0.45][Q])
      const n = d > 46 || Q === 0 && !main ? 0 : Math.max(!main && Q < 2 ? 2 : 3, Math.round([5, 8, 11][Q] * lerp(1, 0.25, sm(4, 18, d)) * few)), lod = api.studio || Q === 2 && main && d < 5 ? 0 : d < (main ? [9, 11, 13] : [0, 6, 8])[Q] ? 1 : 2; if (d < 16) crowd.here++
      skin.geometry = b.skins[lod]; fu.uShells.value = fur ? n : 0
      if (fur) { fur.visible = n > 0; fur.geometry = api.studio ? b.furNear : d < 6 && main && Q > 0 ? b.furFar : main || Q > 0 && d < 14 ? b.furCoarse : b.furRough; fur.userData.n = n }
      if (locks) { const k = Q === 0 && !main ? 0.13 * lerp(1, 0.5, sm(8, 24, d)) : [0.32, 0.62, 0.95][Q] * lerp(1, 0.2, sm(4, 22, d)) * few * (main || Q === 0 ? 1 : 1.25); locks.visible = d < 34; locks.userData.n = Math.round(4000 * k); fu.uLockW.value = Math.min(1.9, 1 / Math.sqrt(k)) }
      if (mouth) mouth.visible = d < 28
      bits.castShadow = Q > 0 && d < (main ? 9 : 6); skin.castShadow = main || d < [13, 24, 46][Q]
      { const g = bits.geometry, u = g.userData, plain = !api.studio && d > (main ? 9 : [0, 4, 5][Q]); pick(g, plain, Math.floor((u.all - u.cover) / 18 * (api.studio ? 1 : (main ? [0.35, 0.6, 1] : [0.14, 0.26, 0.36])[Q] * lerp(1, 0.16, sm(5, 18, d)))) * 18); pick(eyes.geometry, plain); if (mouth) pick(mouth.geometry, plain) }
    },
  }
  const HAND = { L: chan.Lx, R: chan.Rx }
  rebuild()
  // geometry is shared between critters, so each sets its own shell count just before it is drawn
  const hook = () => { if (fur) fur.onBeforeRender = (_r, _s, _c, geo) => { (geo as THREE.InstancedBufferGeometry).instanceCount = fur!.userData.n ?? 12 }; if (locks) locks.onBeforeRender = (_r, _s, _c, geo) => { (geo as THREE.InstancedBufferGeometry).instanceCount = locks!.userData.n ?? 1600 } }
  hook(); const set0 = api.setLook; api.setLook = l => { set0(l); hook(); api.update(1 / 60, { speed: 0, grounded: true }) }
  api.update(1 / 60, { speed: 0, grounded: true }); if (!hero) living.add(api)
  return api
}
