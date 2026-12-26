import type { CritterLook, Keeper, Species } from '../core/types.ts'
import type { P3, Part } from './sdf.ts'
import { CUTE } from './cute.ts'

/** Bone order. Feet and legs hang off the body group, not the hips, so they can stay planted while the hips sway. */
export const BONES = ['hips', 'chest', 'head', 'earL', 'earR', 'tipL', 'tipR', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR', 'tail0', 'tail1', 'tail2', 'tail3', 'tail4'] as const
export type BoneName = typeof BONES[number]
export const B = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<BoneName, number>

/** Colour slots at a point: how much belly, accent, dark; the remainder is base. `len` scales the hair. */
export interface Mask { belly: number; accent: number; dark: number; len: number }
export type Coat = Pick<CritterLook, 'base' | 'belly' | 'accent' | 'eyes'> & { name: string }

export interface Def {
  id: Species; name: string
  parts: Part[]
  rest: Record<BoneName, P3>; /** the way the left forearm ran when the paw was shaped */ wrist: P3
  /** head centre, and half its breadth, height and depth */ hc: P3; headR: P3
  eye: { az: number; el: number; r: number; asp?: number; face?: number; sink?: number }
  nose: { y: number; w: number; h: number; kind: 'nose' | 'beak' | 'bill' | 'none'; color: string }
  mouth: { y: number; w: number; wide?: number; hidden?: boolean }
  /** direction-space markings on the head; az is |azimuth| from the front, el elevation */
  headMask(az: number, el: number, m: Mask): void
  bodyMask(x: number, y: number, z: number, bone: string, m: Mask, t: number): void
  skin: 'fur' | 'feather' | 'skin' | 'spines'
  pattern?: 'spots' | 'tabby'
  /** strand density multiplier */ dens?: number
  whiskers?: number
  thinTail?: boolean
  ears: { spread: number }
  tailPts: { p: P3; r: number }[]
  /** how the tail carries itself: idle sway, lift when running */ tailWag: number
  coats: Coat[]
  pads: string
  antlers?: boolean; /** wide, with hooves */ horns?: boolean; /** three to a paw */ claws?: boolean
  top: number
  /** extra length in the back, in metres: everything from the chest up is raised by this */ long?: number
  /** build: overall size, head against body, breadth, height */ phys: { size: number; head: number; wide: number; tall: number; /** forward slouch at rest, radians */ slouch?: number }
}

const ss = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Soft ellipse in (az, el). */
const el = (az: number, e: number, ca: number, ce: number, ra: number, re: number, soft = 0.25) => 1 - ss(1 - soft, 1 + soft, Math.hypot((az - ca) / ra, (e - ce) / re))
const mir = (p: P3): P3 => [-p[0], p[1], p[2]]

interface Shape {
  head?: P3; hc?: P3; cheek?: number; cheekX?: number; cheekY?: number; /** jaw tufts that end in a point */ jowl?: boolean; /** how far head runs into shoulders */ ruff?: number; muz?: { y: number; z: number; r: P3 }
  hip?: P3; chest?: P3; arm?: number; leg?: number; foot?: P3
  furBody?: number; furHead?: number; furTail?: number; furLimb?: number
  hand?: P3; /** how far the muzzle reaches, in place of the common figure */ snout?: number
  tail: { p: P3; r: number }[]
}
/** The shared little body: a big head on a pear, with short limbs. Species change its numbers. */
function build(s0: Shape, ears: (p: Part[], hc: P3) => { base: P3; tip: P3 }) {
  const Cu = CUTE, F = Cu.fur, m0 = s0.muz, s: Shape = { ...s0, furHead: (s0.furHead ?? 0.036) * F.head, furBody: (s0.furBody ?? 0.042) * F.body, furLimb: (s0.furLimb ?? 0.026) * F.limb, furTail: (s0.furTail ?? 0.05) * F.tail, arm: (s0.arm ?? 1) * Cu.limb, leg: (s0.leg ?? 1) * Cu.limb,
    hip: (s0.hip ?? [0.2, 0.17, 0.185]).map((v, i) => i === 1 ? v : v * Cu.hip) as unknown as P3, chest: (s0.chest ?? [0.148, 0.16, 0.135]).map((v, i) => i === 1 ? v : v * Cu.chest) as unknown as P3,
    muz: m0 && { y: m0.y, z: 0.17 + (m0.z - 0.17) * (s0.snout ?? Cu.snout), r: [m0.r[0] * Cu.muzzle, m0.r[1] * Cu.muzzle, m0.r[2] * (s0.snout ?? Cu.snout)] } }
  const hc = s.hc ?? [0, 0.815, 0.005], h = s.head ?? [0.285, 0.245, 0.24], H0 = s.hip ?? [0.2, 0.17, 0.185], C0 = s.chest ?? [0.148, 0.16, 0.135], hip: P3 = [H0[0] * 1.16, H0[1] * 1.03, H0[2] * 1.18], ch: P3 = [C0[0] * 1.14, C0[1] * 1.04, C0[2] * 1.12]
  const a = (s.arm ?? 1) * 1.22, l = (s.leg ?? 1) * 1.08, fb = s.furBody ?? 0.042, fh = s.furHead ?? 0.036, fl = s.furLimb ?? 0.026, ck = s.cheek ?? 1, cy = (s.cheekY ?? 0.735) - 0.014
  /* The body is made with its arms straight out, a little above level: clear of the flank all the way in, or a raised arm pulls a sheet of tummy skin up with it. `drop` is how much lower they were when the paws were shaped; the wrist makes up for it (rig.ts). */
  const drop = 0.095, h0: P3 = s.hand ?? [0.342, 0.425, 0.035], sh: P3 = [0.1, 0.5, 0], eb: P3 = [0.231, 0.507, 0.012], hd: P3 = [h0[0] + 0.003, h0[1] + drop, h0[2]], wrist: P3 = [h0[0] - 0.232, h0[1] - 0.462, h0[2] - 0.012]
  const P: Part[] = [
    { bone: B.hips, a: [0, 0.285, 0.008], r: hip, len: fb, flow: [0, -1, -0.3], tag: 'hips' },
    { bone: B.chest, a: [0, 0.47, 0.0], r: ch, k: 0.12, len: fb * 1.15, flow: [0, -1, 0], tag: 'chest' },
    { bone: B.chest, a: [0, 0.572, 0.0], r: [ch[0] * 1.0 * (s.ruff ?? 1.1), 0.098, ch[2] * 1.1 * (s.ruff ?? 1.1)], k: 0.1, len: fb * 1.45, flow: [0, -1, 0.35], tag: 'chest' }, // the ruff
    { bone: B.head, a: hc, r: h, k: 0.05, len: fh, flow: [0, 0, 0], tag: 'head' },
  ]
  for (const x of [1, -1]) P.push({ bone: B.head, a: [x * (s.cheekX ?? 0.15) * 0.86, cy + 0.024, 0.055], r: [0.132 * ck, 0.094 * ck, 0.128 * ck], k: 0.11, len: fh, flow: [0, 0, 0], tag: 'head' })
  if (s.jowl) for (const x of [1, -1]) P.push({ bone: B.head, a: [x * 0.16, cy + 0.02, 0.02], b: [x * 0.27, cy - 0.03, 0.0], r: [0.1, 0.05], k: 0.06, len: fh * 1.1, flow: [0, 0, 0], tag: 'head' })
  if (s.muz) P.push({ bone: B.head, a: [0, s.muz.y, s.muz.z], r: s.muz.r, k: 0.055, len: fh * 0.3, flow: [0, 0, 0], tag: 'head' })
  if (s.muz) {
    const { y, z, r } = s.muz, w = r[0]
    for (const x of [1, -1]) P.push({ bone: B.head, a: [x * w * 0.4, y - r[1] * 0.3, z + r[2] * 0.5], r: [w * 0.5, r[1] * 0.56, r[2] * 0.58], k: 0.016, len: fh * 0.3, flow: [0, 0, 0], tag: 'head' })
    P.push({ bone: B.head, a: [0, y - r[1] * 0.92, z + r[2] * 0.22], r: [w * 0.42, r[1] * 0.42, r[2] * 0.5], k: 0.024, len: fh * 0.35, flow: [0, 0, 0], tag: 'head' })
  }
  const e = ears(P, hc)
  for (const x of [1, -1] as const) {
    const L = x > 0, m = (p: P3) => L ? p : mir(p)
    P.push({ bone: L ? B.armL : B.armR, a: m(sh), b: m(eb), r: [0.044 * a, 0.046 * a], k: 0.026, len: fl, flow: [x * 0.6, -1, 0], tag: 'arm' })
    P.push({ bone: L ? B.foreL : B.foreR, a: m(eb), b: m(hd), r: [0.045 * a, 0.045 * a], k: 0.014, len: fl, flow: [x * 0.6, -1, 0], tag: 'fore' })
    // One round furry bun, hardly wider than the wrist. The toes are short: grooves at the front of it, not fingers (cats, red pandas, every loved plush)
    P.push({ bone: L ? B.handL : B.handR, a: m([hd[0] + 0.004, hd[1] - 0.016, hd[2] + 0.004]), r: [0.05 * a, 0.053 * a, 0.053 * a], k: 0.034, len: fl * 0.55, flow: [x, -0.5, 0], tag: 'hand' })
    for (const t of [-1, 0, 1]) P.push({ bone: L ? B.handL : B.handR, a: m([hd[0] + 0.014 * a, hd[1] - 0.018 + a * t * 0.025, hd[2] + 0.008 * a]), b: m([hd[0] + a * (0.05 - Math.abs(t) * 0.013), hd[1] - 0.02 + a * t * 0.0295, hd[2] + 0.014 * a]), r: [0.022 * a, 0.0225 * a], k: 0.006, len: fl * 0.2, flow: [x, -0.4, 0], tag: 'hand' })
    const f = s.foot ?? [0.066, 0.046, 0.092]
    P.push({ bone: L ? B.legL : B.legR, a: [x * 0.09, 0.225, 0], b: [x * 0.102, 0.14, 0.006], r: [0.09 * l, 0.076 * l], k: 0.05, len: fl * 1.2, flow: [0, -1, 0], tag: 'leg' })
    P.push({ bone: L ? B.shinL : B.shinR, a: [x * 0.102, 0.14, 0.006], b: [x * 0.105, 0.07, 0.012], r: [0.076 * l, 0.058 * l], k: 0.04, len: fl, flow: [0, -1, 0], tag: 'shin' })
    P.push({ bone: L ? B.footL : B.footR, a: [x * 0.11, f[1], 0.045], r: f, k: 0.03, len: fl * 0.5, flow: [0, 0, 1], tag: 'foot' })
    for (const t of [-1, 0, 1]) P.push({ bone: L ? B.footL : B.footR, a: [x * 0.11 + t * f[0] * 0.55, f[1] * 0.8, 0.045 + f[2] * (0.86 - Math.abs(t) * 0.12)], r: [f[0] * 0.38, f[1] * 0.72, f[2] * 0.32], k: 0.012, len: fl * 0.4, flow: [0, 0, 1], tag: 'foot' })
  }
  const T = s.tail, tb = [B.tail0, B.tail1, B.tail2, B.tail3, B.tail4], ft = s.furTail ?? 0.05
  for (let i = 0; i < 5; i++) {
    const p = T[i], q = T[i + 1], d: P3 = [q.p[0] - p.p[0], q.p[1] - p.p[1], q.p[2] - p.p[2]]
    if (p.r > 0 && q.r > 0) P.push({ bone: tb[i], a: p.p, b: q.p, r: [p.r, q.r], k: i ? 0.02 : 0.035, len: ft * (i ? 1 : 0.6), flow: d, tag: 'tail' + i })
  }
  const rest = {
    hips: [0, 0.27, 0], chest: [0, 0.43, 0], head: [0, 0.61, -0.01], earL: e.base, earR: mir(e.base), tipL: e.tip, tipR: mir(e.tip),
    armL: sh, foreL: eb, handL: hd, armR: mir(sh), foreR: mir(eb), handR: mir(hd),
    legL: [0.09, 0.225, 0], shinL: [0.102, 0.14, 0.006], footL: [0.105, 0.06, 0.012], legR: [-0.09, 0.225, 0], shinR: [-0.102, 0.14, 0.006], footR: [-0.105, 0.06, 0.012],
    tail0: T[0].p, tail1: T[1].p, tail2: T[2].p, tail3: T[3].p, tail4: T[4].p,
  } as Record<BoneName, P3>
  return { parts: P, rest, wrist, hc, headR: h, tailPts: T, top: hc[1] + h[1] }
}
/** Cupped ear: a leaf of flesh with the front scooped out. */
function ear(P: Part[], o: { x: number; y: number; z?: number; w: number; h: number; d?: number; tilt: number; fwd?: number; turn?: number; len?: number; point?: number; scoop?: number }) {
  o = { ...o, w: o.w * CUTE.ear, h: o.h * CUTE.ear, d: Math.max(o.d ?? 0.032, o.w * 0.34) * CUTE.ear }; const z = o.z ?? -0.02, d = o.d ?? 0.032, up = [Math.sin(o.tilt), Math.cos(o.tilt)]
  const c: P3 = [o.x + up[0] * o.h * 0.75, o.y + up[1] * o.h * 0.75, z], base: P3 = [o.x, o.y, z], tip: P3 = [o.x + up[0] * o.h, o.y + up[1] * o.h, z]
  for (const s of [1, -1]) {
    const m = (p: P3) => s > 0 ? p : mir(p), rot: P3 = [o.fwd ?? 0, s * (o.turn ?? 0.35), -s * o.tilt], bone = s > 0 ? B.earL : B.earR, flow: P3 = [s * up[0], up[1], -0.2]
    P.push({ bone, a: m(c), r: [o.w, o.h, d], rot, k: 0.035, len: o.len ?? 0.022, flow, tag: 'ear' })
    if (o.point) P.push({ bone, a: m([c[0] + up[0] * o.h * 0.3, c[1] + up[1] * o.h * 0.3, z]), b: m([c[0] + up[0] * o.h * (1 + o.point), c[1] + up[1] * o.h * (1 + o.point), z - 0.005]), r: [o.w * 0.5, 0.014], k: 0.045, len: o.len ?? 0.022, flow, tag: 'ear' })
    if (o.scoop !== 0) P.push({ bone, a: m([c[0] + Math.sin(s * 0) , c[1] - o.h * 0.04, z + d * 1.62]), r: [o.w * (o.scoop ?? 0.68), o.h * 0.76, d * 1.2], rot, k: 0.018, cut: true, tag: 'earcut' })
  }
  return { base, tip }
}
const chain = (...v: [number, number, number, number][]) => v.map(([x, y, z, r]) => ({ p: [x, y, z] as P3, r }))
/** Countershading: pale underneath, smoothly. */
const under = (x: number, y: number, z: number) => ss(0.02, 0.1, z) * ss(0.135, 0.07, Math.abs(x)) * ss(0.62, 0.5, y) * ss(0.14, 0.24, y)
const limb = (b: string) => /arm|fore|hand|leg|shin|foot/.test(b)
/** Short velvet round the eyes and mouth so the hair never covers them; long at the cheeks. */
const groom = (m: Mask, az: number, e: number, eye: { az: number; el: number; r: number }, cheek0 = 1.7) => {
  const cheek = 1 + (cheek0 - 1) * 0.28
  const R = eye.r / 0.25
  m.len *= 1 + (cheek - 1) * el(az, e, 1.25, -0.5, 0.62, 0.5, 0.6)
  m.len *= 1 - el(az, e, eye.az, eye.el, R * 1.5, R * 1.6, 0.3)
  m.len *= 1 - 0.85 * el(az, e, 0, -0.42, 0.42, 0.32, 0.4)
  m.len *= 1 - 0.5 * ss(-0.62, -0.95, e) // trimmed under the chin: a fringe there makes the jaw a flat shelf
}
/** A thin soft lash line, heavier above. Never a ring: a dark ring reads as a socket. */
const liner = (m: Mask, az: number, e: number, eye: { az: number; el: number; r: number }) => { const R = eye.r / 0.25; m.dark = Math.max(m.dark, 0.16 * el(az, e, eye.az + 0.01, eye.el + 0.012, R * 0.98, R * 0.98, 0.06)) }

/** Where the eyes sit (azimuth, elevation) and their radius: big, dark, below the middle of the head and a good eye's width apart. */
const EYE = {
  redpanda: { az: 0.535, el: -0.07, r: 0.068 },
  fox: { az: 0.55, el: -0.03, r: 0.068 },
  bunny: { az: 0.53, el: -0.09, r: 0.065 },
  otter: { az: 0.52, el: 0.0, r: 0.071 },
  hedgehog: { az: 0.55, el: -0.08, r: 0.06 },
  badger: { az: 0.51, el: -0.03, r: 0.064 },
  mouse: { az: 0.51, el: -0.1, r: 0.062 },
  squirrel: { az: 0.5, el: -0.03, r: 0.069 },
  frog: { az: 0.68, el: 0.66, r: 0.078 },
  owl: { az: 0.43, el: -0.03, r: 0.084 },
  deer: { az: 0.56, el: -0.02, r: 0.067 },
  cat: { az: 0.55, el: -0.08, r: 0.071 },
  puffin: { az: 0.62, el: 0.02, r: 0.064 },
  sloth: { az: 0.5, el: -0.05, r: 0.063 },
  beaver: { az: 0.56, el: -0.01, r: 0.062 },
  cow: { az: 0.68, el: 0.0, r: 0.062 },
  koala: { az: 0.58, el: -0.03, r: 0.06 },
  bear: { az: 0.59, el: 0.03, r: 0.06 },
}
/** How much taller than wide: every animal keeps an eye of its own shape. */
const OVAL: Record<Species, number> = { redpanda: 1.14, fox: 1.1, bunny: 1.26, otter: 1.04, hedgehog: 1.14, badger: 1.1, mouse: 1.24, squirrel: 1.2, frog: 1.0, owl: 1.0, deer: 1.2, cat: 1.06, puffin: 1.06, sloth: 1.06, beaver: 1.12, cow: 1.2, koala: 1.12, bear: 1.12 }
const defs: Record<Exclude<Species, Keeper>, () => Def> = {
  redpanda: () => ({
    id: 'redpanda', phys: { size: 1, head: 1.03, wide: 1.08, tall: 0.97 }, name: 'Red panda',
    ...build({ snout: 0.95, cheek: 1.12, muz: { y: 0.722, z: 0.2, r: [0.092, 0.062, 0.075] }, furTail: 0.074, furBody: 0.046, furHead: 0.042, tail: chain([0, 0.25, -0.12, 0.07], [0.06, 0.2, -0.26, 0.1], [0.24, 0.23, -0.34, 0.125], [0.46, 0.37, -0.34, 0.135], [0.6, 0.58, -0.3, 0.12], [0.6, 0.78, -0.26, 0.066]) },
      p => ear(p, { x: 0.185, y: 0.955, w: 0.082, h: 0.082, tilt: 0.55, len: 0.03, point: 0.25 })),
    eye: { ...EYE.redpanda }, nose: { y: 0.752, w: 0.032, h: 0.022, kind: 'nose', color: '#1d1414' }, mouth: { y: 0.7, w: 0.062 },
    headMask(az, e, m) {
      groom(m, az, e, EYE.redpanda)
      m.accent = Math.max(el(az, e, 0, -0.42, 0.46, 0.3, 0.2), el(az, e, 1.12, -0.38, 0.3, 0.34, 0.25), 0.95 * el(az + (e - 0.16) * 0.25, e, 0.42, 0.36, 0.14, 0.12, 0.5))
      // the tear mark: rust running from the eye to the corner of the jaw
      const tear = el(az - (-0.13 - e) * 0.35, e, 0.62, -0.52, 0.15, 0.42, 0.35); m.accent *= 1 - tear
      m.belly = ss(-0.62, -0.95, e) * ss(0.2, 0.8, az); liner(m, az, e, EYE.redpanda)
    },
    bodyMask(x, y, z, b, m, t) { if (limb(b)) { m.belly = 1; m.dark = 0.22; if (/hand|foot/.test(b)) m.dark = 0.38 } else if (b.startsWith('tail')) { m.accent = 0.62 * ss(-0.2, 0.25, Math.sin(t * 27)) } else if (b === 'ear') m.accent = 0.95 * (1 - 0.85 * ss(-0.028, -0.045, z)); else { m.belly = Math.max(ss(-0.02, 0.05, z) * ss(0.6, 0.54, y), ss(0.24, 0.18, y)); m.accent = 0.5 * under(x, y, z) } },
    skin: 'fur', ears: { spread: 0 }, tailWag: 0.22, pads: '#a8706c', whiskers: 0.7,
    coats: [{ name: 'Ember', base: '#c4602f', belly: '#8a5a42', accent: '#f7ead6', eyes: '#3b2416' }, { name: 'Chestnut', base: '#8a4a2c', belly: '#2c1c1a', accent: '#ecd9bd', eyes: '#5a3a1c' }, { name: 'Honey', base: '#d99a4e', belly: '#5a3a28', accent: '#fdf4e2', eyes: '#4a2f16' }, { name: 'Smoke', base: '#7d7f86', belly: '#2a2c33', accent: '#eceae4', eyes: '#8a5a22' }, { name: 'Plum', base: '#8a4a63', belly: '#32202e', accent: '#f6e3e0', eyes: '#3a2a4a' }],
  }),
  fox: () => ({
    id: 'fox', phys: { size: 1.02, head: 0.99, wide: 1.08, tall: 0.98 }, name: 'Fox',
    ...build({ snout: 0.84, head: [0.252, 0.216, 0.23], cheek: 0.96, cheekX: 0.13, jowl: true, ruff: 1.1, chest: [0.136, 0.16, 0.128], muz: { y: 0.728, z: 0.26, r: [0.066, 0.052, 0.128] }, furTail: 0.085, furBody: 0.044, furHead: 0.038, tail: chain([0, 0.26, -0.12, 0.04], [0.06, 0.2, -0.25, 0.07], [0.24, 0.18, -0.34, 0.105], [0.46, 0.28, -0.36, 0.125], [0.63, 0.46, -0.32, 0.105], [0.68, 0.66, -0.28, 0.035]) },
      p => ear(p, { x: 0.15, y: 0.96, w: 0.088, h: 0.126, tilt: 0.3, len: 0.02, point: 0.45 })),
    eye: { ...EYE.fox, asp: 0.95 }, nose: { y: 0.755, w: 0.026, h: 0.02, kind: 'nose', color: '#1a1412' }, mouth: { y: 0.704, w: 0.045 },
    headMask(az, e, m) { groom(m, az, e, EYE.fox, 2); m.belly = Math.max(ss(-0.2, -0.36, e - 0.12 * ss(0.5, 1.1, az)) * ss(1.75, 1.35, az), el(az, e, 0.42, 0.36, 0.1, 0.09, 0.6) * 0.2); m.belly *= 1 - 0.85 * el(az, e, 0, -0.06, 0.15, 0.2, 0.4); liner(m, az, e, EYE.fox) },
    bodyMask(x, y, z, b, m, t) { if (/hand|foot/.test(b)) m.accent = 0.68; else if (b === 'fore') m.accent = ss(0.27, 0.31, Math.abs(x)); else if (b === 'shin') m.accent = ss(0.13, 0.09, y); else if (b.startsWith('tail')) m.belly = ss(0.72, 0.8, t); else if (b === 'ear') m.accent = ss(1.02, 1.09, y); else m.belly = under(x, y, z) },
    skin: 'fur', ears: { spread: 0 }, tailWag: 0.28, pads: '#a8706c', whiskers: 0.8,
    coats: [{ name: 'Vixen', base: '#d2691e', belly: '#fbf1e2', accent: '#3d2a28', eyes: '#8a5414' }, { name: 'Arctic', base: '#eef0f2', belly: '#ffffff', accent: '#c9ced6', eyes: '#4a7a9a' }, { name: 'Silver', base: '#4a4d57', belly: '#c4c5cb', accent: '#1e1f26', eyes: '#c08a2a' }, { name: 'Fennec', base: '#e2bd88', belly: '#fff6e6', accent: '#a87c50', eyes: '#3a2416' }, { name: 'Dusk', base: '#5d6a9a', belly: '#f0e6ee', accent: '#2a2c4a', eyes: '#e0a040' }],
  }),
  bunny: () => ({
    id: 'bunny', phys: { size: 0.93, head: 1.02, wide: 1.04, tall: 0.97 }, name: 'Rabbit',
    ...build({ head: [0.25, 0.24, 0.235], cheek: 1.06, cheekX: 0.12, cheekY: 0.722, ruff: 1.16, muz: { y: 0.726, z: 0.205, r: [0.08, 0.058, 0.058] }, foot: [0.066, 0.044, 0.13], hip: [0.216, 0.176, 0.2], leg: 1.14, furTail: 0.055, furBody: 0.044, tail: chain([0, 0.25, -0.13, 0.05], [0, 0.26, -0.165, 0.062], [0, 0.27, -0.19, 0.066], [0, 0.28, -0.2, 0.05], [0, 0.29, -0.205, 0.04], [0, 0.3, -0.21, 0.03]) },
      p => { const e = ear(p, { x: 0.092, y: 0.96, z: -0.03, w: 0.062, h: 0.2, d: 0.034, tilt: 0.16, turn: 0.2, len: 0.015, scoop: 0.6 }); for (const s of [1, -1]) p.push({ bone: s > 0 ? B.tipL : B.tipR, a: [s * 0.142, 1.262, -0.03], r: [0.056, 0.11, 0.03], rot: [0, 0, -s * 0.16], k: 0.04, len: 0.014, flow: [0, 1, 0], tag: 'ear' }); return { base: e.base, tip: [0.13, 1.19, -0.03] } }),
    eye: { ...EYE.bunny, asp: 1.06 }, nose: { y: 0.762, w: 0.021, h: 0.015, kind: 'nose', color: '#d98a8c' }, mouth: { y: 0.722, w: 0.044 },
    headMask(az, e, m) { groom(m, az, e, EYE.bunny, 1.6); m.belly = Math.max(el(az, e, 0, -0.4, 0.38, 0.26, 0.4), ss(-0.55, -0.8, e) * ss(1.1, 0.5, az)); m.accent = 0.0; liner(m, az, e, EYE.bunny); m.belly = Math.max(m.belly, 0.7 * el(az, e, EYE.bunny.az, EYE.bunny.el + 0.03, 0.31, 0.32, 0.45) * (1 - m.dark)) },
    bodyMask(x, y, z, b, m) { if (/hand|foot/.test(b)) m.belly = 0.7; else if (b.startsWith('tail')) m.belly = 1; else if (b === 'ear') m.dark = 0.35 * ss(1.28, 1.36, y); else if (!limb(b)) m.belly = under(x, y, z) },
    skin: 'fur', ears: { spread: 0 }, tailWag: 0.5, pads: '#c98a88', whiskers: 0.8,
    coats: [{ name: 'Oat', base: '#b9966e', belly: '#fbf2e4', accent: '#e0a59a', eyes: '#3a2418' }, { name: 'Snowdrop', base: '#f3efe8', belly: '#ffffff', accent: '#eeb4b0', eyes: '#5a4a6a' }, { name: 'Slate', base: '#6d727c', belly: '#d8dade', accent: '#c99a9c', eyes: '#2a2a32' }, { name: 'Cocoa', base: '#5e4234', belly: '#cdb096', accent: '#b87a70', eyes: '#2c1a12' }, { name: 'Lilac', base: '#a596b8', belly: '#f4eef6', accent: '#e8a8b8', eyes: '#4a3a6a' }],
  }),
  otter: () => ({
    id: 'otter', phys: { size: 1.0, head: 0.97, wide: 0.95, tall: 1.1 }, name: 'Otter',
    ...build({ head: [0.266, 0.222, 0.235], hc: [0, 0.798, 0.005], cheek: 1.14, cheekX: 0.16, cheekY: 0.722, muz: { y: 0.735, z: 0.205, r: [0.172, 0.086, 0.082] }, hip: [0.212, 0.184, 0.19], chest: [0.155, 0.17, 0.14], arm: 1.0, foot: [0.075, 0.036, 0.095], furBody: 0.022, furHead: 0.018, furTail: 0.02, furLimb: 0.014, tail: chain([0, 0.22, -0.1, 0.095], [0, 0.14, -0.24, 0.078], [0, 0.1, -0.38, 0.062], [0, 0.09, -0.51, 0.048], [0, 0.11, -0.63, 0.034], [0, 0.14, -0.72, 0.02]) },
      p => ear(p, { x: 0.206, y: 0.9, z: -0.02, w: 0.042, h: 0.038, d: 0.026, tilt: 0.95, len: 0.01 })),
    eye: { ...EYE.otter }, nose: { y: 0.782, w: 0.042, h: 0.028, kind: 'nose', color: '#231a1a' }, mouth: { y: 0.716, w: 0.058 },
    headMask(az, e, m) { groom(m, az, e, EYE.otter, 1.3); m.belly = Math.max(ss(-0.06, -0.24, e) * ss(2.1, 1.5, az)) * (1 - el(az, e, 0, -0.05, 0.3, 0.14, 0.4)); liner(m, az, e, EYE.otter) },
    bodyMask(x, y, z, b, m) { if (/hand|foot/.test(b)) m.accent = 1; else if (b === 'ear') m.accent = 0.3; else if (!limb(b) && !b.startsWith('tail')) m.belly = ss(0, 0.08, z) * ss(0.2, 0.3, y) },
    skin: 'fur', dens: 1.25, ears: { spread: 0 }, tailWag: 0.15, pads: '#a8706c', whiskers: 1.25,
    coats: [{ name: 'River', base: '#6e4a34', belly: '#dcc3a0', accent: '#4a3026', eyes: '#1f1410' }, { name: 'Kelp', base: '#4e4a3a', belly: '#cfc7a6', accent: '#2f2e26', eyes: '#1f1a10' }, { name: 'Driftwood', base: '#a08a74', belly: '#f0e6d4', accent: '#6e5c4c', eyes: '#2a2018' }, { name: 'Midnight', base: '#2f3440', belly: '#aeb6c2', accent: '#1c2028', eyes: '#5a7a8a' }, { name: 'Teal', base: '#3f6a6c', belly: '#e6ddc4', accent: '#274546', eyes: '#1a1a1a' }],
  }),
  hedgehog: () => ({
    id: 'hedgehog', phys: { size: 0.8, head: 1.02, wide: 1.1, tall: 0.98, slouch: 0.05 }, name: 'Hedgehog',
    ...build({ snout: 0.8, head: [0.262, 0.222, 0.23], cheek: 1.08, muz: { y: 0.735, z: 0.235, r: [0.062, 0.05, 0.095] }, hip: [0.208, 0.185, 0.195], chest: [0.196, 0.18, 0.172], leg: 0.9, foot: [0.055, 0.04, 0.078], furBody: 0.024, furHead: 0.02, tail: chain([0, 0.2, -0.15, 0.035], [0, 0.2, -0.17, 0.035], [0, 0.2, -0.185, 0.03], [0, 0.2, -0.19, 0.03], [0, 0.2, -0.2, 0.025], [0, 0.2, -0.21, 0.02]) },
      p => ear(p, { x: 0.2, y: 0.9, z: 0.055, w: 0.058, h: 0.052, tilt: 0.8, turn: 0.2, len: 0.008 })),
    eye: { ...EYE.hedgehog }, nose: { y: 0.762, w: 0.03, h: 0.026, kind: 'nose', color: '#1c1518' }, mouth: { y: 0.71, w: 0.04 },
    headMask(az, e, m) { groom(m, az, e, EYE.hedgehog, 1.3); const face = ss(1.4, 1.2, az) * ss(0.62, 0.45, e + 0.1 * Math.cos(az * 5)); m.belly = face; m.accent = 0.5 * el(az, e, 0.9, -0.42, 0.24, 0.17, 0.6); m.dark = 0.25 * el(az, e, 0, -0.18, 0.2, 0.2, 0.7); liner(m, az, e, EYE.hedgehog) },
    bodyMask(x, y, z, b, m) { if (limb(b)) m.belly = 0.8; else if (b === 'ear') m.belly = 0.6; else m.belly = Math.max(ss(-0.02, 0.07, z), ss(0.5, 0.54, y) * ss(-0.08, -0.02, z)) },
    skin: 'spines', ears: { spread: 0 }, tailWag: 0.2, pads: '#8a6a60', whiskers: 0.5,
    coats: [{ name: 'Bramble', base: '#5a4436', belly: '#ecd5b4', accent: '#e0a088', eyes: '#1c1212' }, { name: 'Pepper', base: '#3c3a3e', belly: '#d8d2ca', accent: '#c89a90', eyes: '#1c1a1e' }, { name: 'Cinnamon', base: '#9a6238', belly: '#fbeed8', accent: '#eaa78a', eyes: '#3a1c10' }, { name: 'Lichen', base: '#6a7a5a', belly: '#efe9d2', accent: '#d8a488', eyes: '#242418' }, { name: 'Damson', base: '#4a3458', belly: '#eadcd8', accent: '#d08a9a', eyes: '#241828' }],
  }),
  badger: () => ({
    id: 'badger', phys: { size: 1.12, head: 0.94, wide: 1.14, tall: 0.98, slouch: 0.08 }, name: 'Badger',
    ...build({ snout: 0.82, head: [0.262, 0.206, 0.255], cheek: 0.98, cheekX: 0.145, ruff: 0.94, muz: { y: 0.73, z: 0.258, r: [0.08, 0.058, 0.112] }, hip: [0.21, 0.185, 0.185], chest: [0.178, 0.17, 0.15], arm: 1.16, leg: 1.08, furBody: 0.044, furHead: 0.036, furTail: 0.05, tail: chain([0, 0.24, -0.15, 0.045], [0, 0.23, -0.2, 0.05], [0, 0.23, -0.25, 0.05], [0, 0.24, -0.29, 0.045], [0, 0.25, -0.33, 0.035], [0, 0.26, -0.36, 0.02]) },
      p => ear(p, { x: 0.2, y: 0.93, w: 0.058, h: 0.054, tilt: 0.7, len: 0.007 })),
    eye: { ...EYE.badger }, nose: { y: 0.765, w: 0.034, h: 0.024, kind: 'nose', color: '#171416' }, mouth: { y: 0.705, w: 0.05 },
    headMask(az, e, m) {
      groom(m, az, e, EYE.badger, 1.6); m.belly = 1
      const s = az * Math.cos(e), band = ss(0.17, 0.23, s - 0.16 * ss(-0.2, -0.42, e)) * ss(0.86, 0.76, s) * ss(-0.52, -0.42, e); m.accent = Math.max(band, ss(-0.62, -0.75, e)); m.accent *= 1 - 0.3 * el(az, e, EYE.badger.az + 0.02, EYE.badger.el + 0.02, 0.29, 0.31, 0.1) + 0.22 * el(az, e, EYE.badger.az, EYE.badger.el, 0.36, 0.38, 0.4); m.belly = ss(1.9, 1.7, az) * (1 - Math.max(band, ss(-0.62, -0.75, e)))
      m.belly = Math.max(m.belly, 0.12 * el(az, e, EYE.badger.az, EYE.badger.el, 0.34, 0.36, 0.5)); liner(m, az, e, EYE.badger)
    },
    bodyMask(x, y, z, b, m) { if (limb(b)) m.accent = /arm|leg/.test(b) ? 0.45 : 0.9; else if (b === 'ear') { m.belly = ss(0.98, 1, y); m.accent = 1 - m.belly } else if (b.startsWith('tail')) m.belly = 0.4; else m.belly = 0.8 * under(x, y, z) },
    skin: 'fur', dens: 0.9, ears: { spread: 0 }, tailWag: 0.2, pads: '#a8706c', whiskers: 0.6,
    coats: [{ name: 'Sett', base: '#7c7d80', belly: '#f4f1ea', accent: '#454048', eyes: '#5a3c28' }, { name: 'Peat', base: '#7a634e', belly: '#f4e8d2', accent: '#35241c', eyes: '#2c1a10' }, { name: 'Ginger', base: '#b98a60', belly: '#fff3e0', accent: '#8a4a28', eyes: '#3a1e10' }, { name: 'Ash', base: '#a9adb4', belly: '#fbfbfa', accent: '#4a4e58', eyes: '#4a6a7a' }, { name: 'Bottle', base: '#5a7a6a', belly: '#f1eedd', accent: '#1e332c', eyes: '#8a6a2a' }],
  }),
  mouse: () => ({
    id: 'mouse', phys: { size: 0.64, head: 1.16, wide: 1.04, tall: 0.94, slouch: 0.12 }, name: 'Mouse',
    ...build({ snout: 0.7, head: [0.226, 0.22, 0.225], cheek: 0.9, cheekX: 0.1, muz: { y: 0.728, z: 0.245, r: [0.056, 0.046, 0.1] }, hip: [0.188, 0.165, 0.176], chest: [0.132, 0.155, 0.12], arm: 0.85, leg: 0.88, foot: [0.052, 0.034, 0.09], furBody: 0.024, furHead: 0.02, tail: chain([0, 0.2, -0.13, 0], [0, 0.11, -0.25, 0], [0, 0.08, -0.38, 0], [0, 0.12, -0.51, 0], [0, 0.22, -0.6, 0], [0, 0.34, -0.63, 0]) },
      p => ear(p, { x: 0.185, y: 0.94, z: -0.02, w: 0.124, h: 0.122, d: 0.028, tilt: 0.62, turn: 0.25, len: 0.008, scoop: 0.8 })),
    eye: { ...EYE.mouse }, nose: { y: 0.757, w: 0.02, h: 0.016, kind: 'nose', color: '#d88a88' }, mouth: { y: 0.718, w: 0.042 },
    headMask(az, e, m) { groom(m, az, e, EYE.mouse, 1.3); m.belly = ss(-0.3, -0.48, e) * ss(1.7, 1.2, az); liner(m, az, e, EYE.mouse) },
    bodyMask(x, y, z, b, m) { if (/hand|foot/.test(b)) m.accent = 0.9; else if (b === 'ear') m.accent = 0.15; else if (!limb(b)) m.belly = under(x, y, z) },
    skin: 'fur', dens: 1.2, ears: { spread: 0 }, tailWag: 0.35, pads: '#d8928c', whiskers: 1.1, thinTail: true,
    coats: [{ name: 'Barley', base: '#b08a62', belly: '#f8ecd8', accent: '#e8a898', eyes: '#1c1210' }, { name: 'Pewter', base: '#8d9098', belly: '#eeeef0', accent: '#e2a8a8', eyes: '#1c1a20' }, { name: 'Milk', base: '#f2ece2', belly: '#ffffff', accent: '#f0b0a8', eyes: '#3a2230' }, { name: 'Walnut', base: '#5c4030', belly: '#d8bc9c', accent: '#c88a7a', eyes: '#1a100c' }, { name: 'Bluebell', base: '#7a86b8', belly: '#f0eef8', accent: '#eab0bc', eyes: '#20203a' }],
  }),
  squirrel: () => ({
    id: 'squirrel', phys: { size: 0.82, head: 1.05, wide: 0.98, tall: 0.98, slouch: 0.16 }, name: 'Squirrel',
    ...build({ head: [0.238, 0.234, 0.232], cheek: 1.18, cheekX: 0.128, ruff: 1.15, muz: { y: 0.728, z: 0.21, r: [0.075, 0.055, 0.068] }, hip: [0.194, 0.168, 0.18], arm: 0.92, foot: [0.056, 0.04, 0.1], furTail: 0.062, furBody: 0.038, tail: chain([0, 0.2, -0.13, 0.05], [0.12, 0.2, -0.28, 0.09], [0.33, 0.34, -0.34, 0.15], [0.48, 0.65, -0.34, 0.185], [0.5, 1.0, -0.34, 0.18], [0.66, 1.19, -0.35, 0.135]) },
      p => { const e = ear(p, { x: 0.155, y: 0.975, w: 0.056, h: 0.058, tilt: 0.36, len: 0.055, point: 1.3 }); return e }),
    eye: { ...EYE.squirrel }, nose: { y: 0.755, w: 0.028, h: 0.021, kind: 'nose', color: '#3a2424' }, mouth: { y: 0.708, w: 0.048 },
    headMask(az, e, m) { groom(m, az, e, EYE.squirrel, 1.5); m.belly = Math.max(ss(-0.3, -0.48, e) * ss(1.6, 1.1, az), 0.8 * el(az, e, EYE.squirrel.az, EYE.squirrel.el - 0.06, 0.28, 0.24, 0.6)); liner(m, az, e, EYE.squirrel) },
    bodyMask(x, y, z, b, m, t) { if (/hand|foot/.test(b)) m.accent = 0.6; else if (b === 'ear') m.accent = ss(1.06, 1.14, y); else if (b.startsWith('tail')) m.belly = 0.22 * ss(0.5, 0.95, t); else if (!limb(b)) m.belly = under(x, y, z) },
    skin: 'fur', ears: { spread: 0 }, tailWag: 0.14, pads: '#a8706c', whiskers: 0.8,
    coats: [{ name: 'Russet', base: '#a8502a', belly: '#fcefdc', accent: '#6a2c18', eyes: '#1f120c' }, { name: 'Grey', base: '#85868a', belly: '#f4f2ee', accent: '#5c5450', eyes: '#1c1816' }, { name: 'Sable', base: '#3a2c28', belly: '#c4a88a', accent: '#1e1614', eyes: '#5a3a1a' }, { name: 'Apricot', base: '#e0a068', belly: '#fff6e8', accent: '#b0683a', eyes: '#3a2010' }, { name: 'Juniper', base: '#5c7a80', belly: '#eef0e4', accent: '#34505a', eyes: '#1c1c1c' }],
  }),
  frog: () => ({
    id: 'frog', phys: { size: 0.8, head: 1.0, wide: 1.12, tall: 0.94 }, name: 'Frog',
    ...build({ head: [0.276, 0.186, 0.235], hc: [0, 0.76, 0.01], cheek: 0.9, cheekX: 0.125, cheekY: 0.715, hip: [0.174, 0.172, 0.17], chest: [0.156, 0.16, 0.138], arm: 0.98, leg: 0.95, foot: [0.088, 0.026, 0.105], furBody: 0, furHead: 0, furTail: 0, furLimb: 0, tail: chain([0, 0.22, -0.12, 0], [0, 0.2, -0.15, 0], [0, 0.2, -0.17, 0], [0, 0.2, -0.18, 0], [0, 0.2, -0.19, 0], [0, 0.2, -0.2, 0]) },
      p => { for (const s of [1, -1]) p.push({ bone: B.head, a: [s * 0.13, 0.925, 0.07], r: [0.1, 0.096, 0.092], k: 0.028, len: 0, flow: [0, 0, 0], tag: 'head' }); return { base: [0.15, 0.93, 0.07], tip: [0.15, 0.99, 0.07] } }),
    eye: { ...EYE.frog, face: 1, sink: 0.012 }, nose: { y: 0.79, w: 0.008, h: 0.006, kind: 'none', color: '#24301c' }, mouth: { y: 0.732, w: 0.07, wide: 1 },
    headMask(az, e, m) { m.len = 0; m.belly = ss(-0.1, -0.3, e) * ss(2.2, 1.6, az); m.accent = 0 },
    bodyMask(x, y, z, b, m) { m.len = 0; if (!limb(b)) m.belly = ss(0.0, 0.08, z) * ss(0.12, 0.2, y); else if (/hand|foot/.test(b)) m.belly = 0.25 },
    skin: 'skin', pattern: 'spots', ears: { spread: 0 }, tailWag: 0, pads: '#dfd39a',
    coats: [{ name: 'Moss', base: '#6a8c3e', belly: '#f0ecc4', accent: '#e59a6a', eyes: '#c48a1e' }, { name: 'Pond', base: '#4a7a5a', belly: '#dfe8c6', accent: '#d08a6a', eyes: '#d8a83a' }, { name: 'Toad', base: '#8a7350', belly: '#e8dcbc', accent: '#c47a54', eyes: '#b8641e' }, { name: 'Marigold', base: '#dc9a2c', belly: '#fdf0cc', accent: '#d8603a', eyes: '#3a2a1a' }, { name: 'Ink', base: '#2f5a80', belly: '#e4eaf0', accent: '#e8a05a', eyes: '#e8c04a' }],
  }),
  owl: () => ({
    id: 'owl', phys: { size: 0.92, head: 1.0, wide: 1.16, tall: 0.95 }, name: 'Owl',
    ...build({ head: [0.276, 0.244, 0.23], hc: [0, 0.8, 0], cheek: 0.98, hip: [0.196, 0.18, 0.172], chest: [0.182, 0.175, 0.152], arm: 1.0, leg: 0.72, foot: [0.05, 0.03, 0.07], furBody: 0.052, furHead: 0.036, furLimb: 0.046, furTail: 0.012, hand: [0.342, 0.405, 0.0], tail: chain([0, 0.2, -0.12, 0.05], [0, 0.16, -0.19, 0.045], [0, 0.13, -0.24, 0.04], [0, 0.11, -0.27, 0.035], [0, 0.1, -0.29, 0.03], [0, 0.09, -0.31, 0.025]) },
      p => { for (const s of [1, -1]) p.push({ bone: s > 0 ? B.earL : B.earR, a: [s * 0.165, 0.965, 0.03], b: [s * 0.232, 1.045, 0.0], r: [0.058, 0.024], k: 0.06, len: 0.02, flow: [s * 0.5, 1, 0], tag: 'ear' }); return { base: [0.17, 0.97, 0.03], tip: [0.22, 1.04, 0] } }),
    eye: { ...EYE.owl, face: 0.65 }, nose: { y: 0.745, w: 0.044, h: 0.05, kind: 'beak', color: '#eda13a' }, mouth: { y: 0.7, w: 0.03, hidden: true },
    headMask(az, e, m) {
      m.len *= 1 - 0.8 * el(az, e, 0.42, -0.05, 0.4, 0.4, 0.4); m.len *= 1 - el(az, e, EYE.owl.az, EYE.owl.el, 0.46, 0.46, 0.25); const d = Math.hypot((az - 0.5) / 1.02, e + 0.05), rim = ss(0.56, 0.6, d) * ss(0.7, 0.66, d)
      m.belly = ss(0.6, 0.54, d); m.accent = rim * ss(1.6, 1.2, az) * ss(0.35, 0.7, az); m.accent *= 0.7; m.belly = Math.max(m.belly, el(az, e, 0.12, 0.42, 0.26, 0.3, 0.4)); m.accent *= 1 - m.belly; m.accent = Math.max(m.accent, 0.22 * el(az, e, 0.42, -0.05, 0.36, 0.36, 0.5)); liner(m, az, e, EYE.owl)
    },
    bodyMask(x, y, z, b, m) { if (b === 'ear') m.accent = 0.6; else if (!limb(b) && !b.startsWith('tail')) m.belly = ss(0, 0.07, z); else if (/foot|shin/.test(b)) m.belly = 0.8 },
    skin: 'feather', ears: { spread: 0 }, tailWag: 0.12, pads: '#c98a3c',
    coats: [{ name: 'Tawny', base: '#8a5f3c', belly: '#ecd6b2', accent: '#4a2f20', eyes: '#b97a2c' }, { name: 'Snowy', base: '#eceae6', belly: '#ffffff', accent: '#9a9490', eyes: '#e8b820' }, { name: 'Barn', base: '#cf9c5c', belly: '#fff6ea', accent: '#8a5a34', eyes: '#1c1210' }, { name: 'Storm', base: '#5a6270', belly: '#c9cdd4', accent: '#2c323e', eyes: '#e07a2a' }, { name: 'Heather', base: '#7a5a80', belly: '#ead8e0', accent: '#442f4c', eyes: '#e8b040' }],
  }),
  deer: () => ({
    id: 'deer', phys: { size: 1.08, head: 0.96, wide: 1.02, tall: 0.96 }, name: 'Deer',
    ...build({ snout: 0.85, head: [0.232, 0.246, 0.235], cheek: 0.86, cheekX: 0.098, muz: { y: 0.712, z: 0.26, r: [0.078, 0.06, 0.115] }, hip: [0.184, 0.165, 0.176], leg: 0.86, arm: 0.86, foot: [0.05, 0.05, 0.062], furBody: 0.024, furHead: 0.018, furTail: 0.035, tail: chain([0, 0.27, -0.14, 0.035], [0, 0.29, -0.18, 0.042], [0, 0.31, -0.21, 0.04], [0, 0.33, -0.235, 0.034], [0, 0.35, -0.25, 0.028], [0, 0.37, -0.26, 0.018]) },
      p => ear(p, { x: 0.2, y: 0.9, z: -0.02, w: 0.058, h: 0.115, d: 0.03, tilt: 1.12, turn: 0.15, len: 0.014, point: 0.25 })),
    eye: { ...EYE.deer }, nose: { y: 0.75, w: 0.029, h: 0.02, kind: 'nose', color: '#231a1a' }, mouth: { y: 0.7, w: 0.04 },
    headMask(az, e, m) { groom(m, az, e, EYE.deer, 1.2); m.belly = Math.max(ss(-0.36, -0.5, e) * ss(1.5, 1, az), 0.75 * el(az, e, EYE.deer.az, EYE.deer.el - 0.05, 0.29, 0.25, 0.6), 0.95 * el(az, e, 0, -0.47, 0.34, 0.17, 0.35)); liner(m, az, e, EYE.deer); m.accent = 0.55 * el(az, e, 0, 0.55, 0.3, 0.4, 0.8) },
    bodyMask(x, y, z, b, m) { if (/hand|foot/.test(b)) m.accent = 0.8; else if (b.startsWith('tail')) m.belly = ss(0.27, 0.31, y); else if (!limb(b) && b !== 'ear') m.belly = under(x, y, z) },
    skin: 'fur', pattern: 'spots', dens: 1.1, ears: { spread: 0 }, tailWag: 0.5, pads: '#a8706c', antlers: true,
    coats: [{ name: 'Fawn', base: '#b5793f', belly: '#fdf3e2', accent: '#4a3026', eyes: '#2a1810' }, { name: 'Winter', base: '#8f8478', belly: '#f2eee8', accent: '#4a423c', eyes: '#241a14' }, { name: 'Bracken', base: '#7c4a2a', belly: '#ecd8bc', accent: '#2f1e18', eyes: '#1c100a' }, { name: 'Birch', base: '#eadfce', belly: '#ffffff', accent: '#8a7664', eyes: '#4a3a30' }, { name: 'Sage', base: '#8a9a78', belly: '#f6f2e0', accent: '#46523e', eyes: '#2c2414' }],
  }),
  cat: () => ({
    id: 'cat', phys: { size: 0.97, head: 1.02, wide: 1.02, tall: 0.98 }, name: 'Cat',
    ...build({ head: [0.278, 0.208, 0.23], cheek: 1.04, cheekX: 0.145, ruff: 1.16, muz: { y: 0.724, z: 0.2, r: [0.08, 0.054, 0.055] }, furBody: 0.038, furHead: 0.032, furTail: 0.04, tail: chain([0, 0.23, -0.13, 0.042], [0, 0.17, -0.25, 0.044], [0, 0.18, -0.38, 0.046], [0, 0.29, -0.47, 0.047], [0, 0.44, -0.48, 0.047], [0, 0.57, -0.42, 0.04]) },
      p => ear(p, { x: 0.155, y: 0.955, w: 0.096, h: 0.094, tilt: 0.36, len: 0.014, point: 0.5 })),
    eye: { ...EYE.cat, asp: 0.95 }, nose: { y: 0.752, w: 0.021, h: 0.014, kind: 'nose', color: '#c9807c' }, mouth: { y: 0.713, w: 0.044 },
    headMask(az, e, m) {
      groom(m, az, e, EYE.cat, 1.6); m.belly = Math.max(el(az, e, 0, -0.45, 0.42, 0.28, 0.25), ss(-0.6, -0.85, e) * ss(1.1, 0.5, az))
      m.accent = 0.85 * (1 - m.belly) * Math.max(ss(0.35, 0.8, Math.cos(az * 17)) * ss(0.3, 0.45, e) * ss(0.62, 0.52, az), ss(0.3, 0.8, Math.sin(e * 20 + 1.5)) * ss(0.95, 1.1, az) * ss(1.75, 1.5, az) * ss(0.25, 0, e)); liner(m, az, e, EYE.cat)
    },
    bodyMask(x, y, z, b, m, t) { if (/hand|foot/.test(b)) m.belly = 1; else if (b.startsWith('tail')) m.accent = 0.85 * ss(0, 0.45, Math.sin(t * 34)); else if (b === 'ear') m.accent = 0.3 * ss(1.02, 1.08, y); else if (!limb(b)) m.belly = under(x, y, z) },
    skin: 'fur', pattern: 'tabby', ears: { spread: 0 }, tailWag: 0.4, pads: '#c98a86', whiskers: 1.2,
    coats: [{ name: 'Marmalade', base: '#dc9446', belly: '#fff5e4', accent: '#a85a20', eyes: '#77864a' }, { name: 'Tabby', base: '#94846e', belly: '#ece4d6', accent: '#3a322c', eyes: '#8aa04a' }, { name: 'Soot', base: '#26262c', belly: '#34343c', accent: '#16161a', eyes: '#d8a82a' }, { name: 'Siamese', base: '#e9dcc6', belly: '#f8f0e2', accent: '#5a4238', eyes: '#4a86b8' }, { name: 'Russian', base: '#74808e', belly: '#9aa6b2', accent: '#5c6876', eyes: '#5a9a5a' }],
  }),
}
/** Raises the chest, arms and head by `by` and fills in the back between, so an animal can be long without being stretched. */
function lengthen(d: Def, by: number, waist: number, neck: number): Def {
  const up = (p: P3): P3 => [p[0], p[1] + by, p[2]], low = /hips|leg|shin|foot|tail/, mask = d.bodyMask
  const parts = d.parts.map(p => low.test(p.tag ?? '') ? p : { ...p, a: up(p.a), b: p.b && up(p.b) }), len = 0.022, flow: P3 = [0, -1, -0.1], mid = 0.36 + by * 0.5
  parts.splice(2, 0, { bone: B.hips, a: [0, 0.3, 0], b: [0, mid, 0], r: [waist * 1.06, waist], k: 0.1, len, flow, tag: 'hips' }, { bone: B.chest, a: [0, mid, 0], b: [0, 0.5 + by, 0], r: [waist, waist * 0.95], k: 0.08, len, flow, tag: 'chest' }, { bone: B.chest, a: [0, 0.5 + by, 0], b: [0, 0.68 + by, -0.01], r: [waist * 0.95, neck], k: 0.09, len, flow, tag: 'chest' })
  const rest = { ...d.rest }; for (const b of BONES) if (!low.test(b)) rest[b] = up(rest[b]); rest.chest = [0, 0.43 + by * 0.6, 0]
  return { ...d, parts, rest, long: by, hc: up(d.hc), top: d.top + by, nose: { ...d.nose, y: d.nose.y + by }, mouth: { ...d.mouth, y: d.mouth.y + by }, bodyMask: (x, y, z, b, m, t) => mask(x, y < 0.3 ? y : Math.max(0.3, y - by), z, b, m, t) }
}
/** The keepers of the wide country: one kind for each land. */
const keepers: Record<Keeper, () => Def> = {
  // the lighthouse on the Saltings
  puffin: () => ({
    id: 'puffin', phys: { size: 0.94, head: 1.0, wide: 1.12, tall: 0.95 }, name: 'Puffin',
    ...build({ head: [0.264, 0.24, 0.232], hc: [0, 0.805, 0], cheek: 1.04, hip: [0.19, 0.185, 0.178], chest: [0.178, 0.175, 0.152], arm: 0.98, leg: 0.68, foot: [0.08, 0.028, 0.105], furBody: 0.034, furHead: 0.026, furLimb: 0.036, furTail: 0.012, hand: [0.342, 0.405, 0.0], tail: chain([0, 0.2, -0.12, 0.05], [0, 0.17, -0.18, 0.045], [0, 0.15, -0.22, 0.04], [0, 0.135, -0.25, 0.035], [0, 0.125, -0.27, 0.03], [0, 0.12, -0.285, 0.022]) }, () => ({ base: [0.17, 0.97, 0], tip: [0.2, 1.0, 0] })),
    eye: { ...EYE.puffin, face: 0.8 }, nose: { y: 0.752, w: 0.062, h: 0.142, kind: 'bill', color: '#ee7c35' }, mouth: { y: 0.7, w: 0.03, hidden: true },
    headMask(az, e, m) { groom(m, az, e, EYE.puffin); m.belly = ss(1.28, 1.16, Math.hypot(az / 1.0, (e + 0.12) / 0.62)) * ss(0.14, 0.24, az + 0.35 * ss(0.1, -0.5, e)); m.belly *= 1 - 0.92 * el(az, e + (az - 0.9) * 0.3, 1.02, 0.0, 0.2, 0.05, 0.4); m.belly = Math.max(m.belly * ss(0.45, 0.37, e - 0.08 * Math.cos((az - 0.62) * 3)), 0); liner(m, az, e, EYE.puffin) },
    bodyMask(x, y, z, b, m) { if (/foot|shin/.test(b)) m.accent = 1; else if (!limb(b) && !b.startsWith('tail') && b !== 'ear') m.belly = ss(-0.02, 0.05, z) * ss(0.565, 0.53, y) },
    skin: 'feather', ears: { spread: 0 }, tailWag: 0.16, pads: '#ee7c35',
    coats: [{ name: 'Harbour', base: '#33363f', belly: '#fbf6ec', accent: '#e8743a', eyes: '#3a2416' }, { name: 'Peat', base: '#4a3a34', belly: '#fbf0dd', accent: '#e8843a', eyes: '#3a2416' }],
  }),
  // drew the map of the Elderwood, and then left it at home
  sloth: () => ({
    id: 'sloth', phys: { size: 1.02, head: 0.98, wide: 1.08, tall: 0.96, slouch: 0.1 }, name: 'Sloth',
    ...build({ snout: 0.7, head: [0.278, 0.226, 0.236], hc: [0, 0.808, 0.005], cheek: 1.08, cheekX: 0.15, muz: { y: 0.728, z: 0.236, r: [0.088, 0.058, 0.07] }, ruff: 1.18, arm: 1.12, leg: 0.95, furBody: 0.074, furHead: 0.046, furLimb: 0.056, furTail: 0.03, tail: chain([0, 0.23, -0.14, 0], [0, 0.22, -0.17, 0], [0, 0.215, -0.19, 0], [0, 0.21, -0.2, 0], [0, 0.205, -0.21, 0], [0, 0.2, -0.22, 0]) },
      () => ({ base: [0.25, 0.83, -0.04], tip: [0.27, 0.84, -0.04] })),
    eye: { ...EYE.sloth }, nose: { y: 0.755, w: 0.052, h: 0.032, kind: 'nose', color: '#2a1d1a' }, mouth: { y: 0.695, w: 0.078 },
    headMask(az, e, m) {
      groom(m, az, e, EYE.sloth); m.belly = ss(1.12, 0.98, Math.hypot(az / 0.92, (e + 0.08) / 0.56)); const st = el(az - (EYE.sloth.el - e) * 0.62, e, 0.7, -0.14, 0.27, 0.21, 0.35) * ss(0.38, 0.5, az); m.accent = 0.85 * st; m.belly *= 1 - st; m.len *= 1 + 0.35 * ss(0.5, 0.9, e); liner(m, az, e, EYE.sloth) },
    bodyMask(x, y, z, b, m) { if (/hand|foot/.test(b)) m.belly = 0.35; else if (!limb(b) && b !== 'ear') m.belly = 0.55 * under(x, y, z) },
    skin: 'fur', dens: 0.85, ears: { spread: 0 }, tailWag: 0.04, pads: '#8a6a5a', claws: true,
    coats: [{ name: 'Lichen', base: '#94845f', belly: '#f3e6c8', accent: '#5c4433', eyes: '#33200f' }, { name: 'Bark', base: '#7d6350', belly: '#efdcc0', accent: '#46301f', eyes: '#33200f' }],
  }),
  // two of them, one on each bank of the Drowned Wood
  beaver: () => ({
    id: 'beaver', phys: { size: 0.98, head: 1.0, wide: 1.14, tall: 0.95, slouch: 0.05 }, name: 'Beaver',
    ...build({ snout: 0.8, head: [0.266, 0.226, 0.24], cheek: 1.16, cheekX: 0.148, muz: { y: 0.732, z: 0.226, r: [0.1, 0.062, 0.078] }, hip: [0.21, 0.185, 0.19], arm: 1.02, leg: 0.95, foot: [0.076, 0.036, 0.104], furBody: 0.046, furHead: 0.032, furTail: 0.006, tail: chain([0, 0.22, -0.12, 0.05], [0, 0.14, -0.2, 0.05], [0, 0.12, -0.28, 0.036], [0, 0.155, -0.36, 0.032], [0, 0.22, -0.42, 0.03], [0, 0.29, -0.46, 0.024]) },
      p => { for (const [i, y, z, w, up] of [[1, 0.125, -0.25, 0.08, 0.05], [2, 0.135, -0.32, 0.13, 0.4], [3, 0.19, -0.392, 0.155, 0.78], [4, 0.26, -0.442, 0.135, 0.92]] as const) p.push({ bone: [B.tail0, B.tail1, B.tail2, B.tail3, B.tail4][i], a: [0, y, z], r: [w, 0.026, 0.08], rot: [up, 0, 0], k: 0.04, len: 0.003, flow: [0, 0, -1], tag: 'tail' + i }); return ear(p, { x: 0.2, y: 0.955, w: 0.045, h: 0.042, d: 0.028, tilt: 0.75, len: 0.014 }) }),
    eye: { ...EYE.beaver }, nose: { y: 0.768, w: 0.046, h: 0.03, kind: 'nose', color: '#2b1c18' }, mouth: { y: 0.708, w: 0.06 },
    headMask(az, e, m) { groom(m, az, e, EYE.beaver, 1.6); m.belly = Math.max(0.85 * el(az, e, 0, -0.42, 0.5, 0.3, 0.35), 0.55 * el(az, e, 1.0, -0.42, 0.42, 0.3, 0.5)); liner(m, az, e, EYE.beaver) },
    bodyMask(x, y, z, b, m) { if (b.startsWith('tail') && z < -0.19) m.accent = 1; else if (/hand|foot/.test(b)) m.accent = 0.7; else if (!limb(b) && b !== 'ear') m.belly = 0.85 * under(x, y, z) },
    skin: 'fur', ears: { spread: 0 }, tailWag: 0.1, pads: '#7a5648', whiskers: 0,
    coats: [{ name: 'Left bank', base: '#8f5a36', belly: '#ecc99a', accent: '#4d382f', eyes: '#2f1b10' }, { name: 'Right bank', base: '#6b4a3a', belly: '#dcc3a4', accent: '#3b2f30', eyes: '#2f1b10' }],
  }),
  // had forty sheep on Harrow Heath, until the wind
  cow: () => ({
    id: 'cow', phys: { size: 1.14, head: 1.0, wide: 1.12, tall: 0.97 }, name: 'Highland cow',
    ...build({ snout: 0.95, head: [0.25, 0.232, 0.24], cheek: 1.0, cheekX: 0.12, muz: { y: 0.7, z: 0.245, r: [0.112, 0.07, 0.088] }, ruff: 1.2, hip: [0.206, 0.18, 0.186], arm: 1.05, leg: 0.95, foot: [0.055, 0.05, 0.066], furBody: 0.078, furHead: 0.05, furLimb: 0.054, furTail: 0.05, tail: chain([0, 0.27, -0.14, 0.022], [0.02, 0.22, -0.2, 0.02], [0.03, 0.17, -0.23, 0.02], [0.035, 0.12, -0.245, 0.034], [0.035, 0.075, -0.25, 0.036], [0.035, 0.035, -0.25, 0.018]) },
      p => { p.push({ bone: B.head, a: [0, 1.0, 0.06], r: [0.15, 0.075, 0.13], k: 0.06, len: 0.02, flow: [0, -0.4, 0.6], tag: 'head' }); return ear(p, { x: 0.225, y: 0.875, z: -0.03, w: 0.05, h: 0.095, d: 0.03, tilt: 1.62, turn: 0.2, len: 0.012, point: 0.2 }) }),
    eye: { ...EYE.cow }, nose: { y: 0.732, w: 0.094, h: 0.05, kind: 'nose', color: '#e0a596' }, mouth: { y: 0.668, w: 0.066 },
    headMask(az, e, m) { groom(m, az, e, EYE.cow); m.belly = 0.95 * el(az, e, 0, -0.42, 0.62, 0.34, 0.3); m.len *= 1 + 0.5 * ss(0.45, 0.8, e) * ss(1.2, 0.6, az); liner(m, az, e, EYE.cow) },
    bodyMask(x, y, z, b, m) { if (b === 'ear') m.belly = 0.1; else if (!limb(b) && !b.startsWith('tail')) m.belly = 0.3 * under(x, y, z) },
    skin: 'fur', dens: 0.85, ears: { spread: 0 }, tailWag: 0.2, pads: '#6a5044', horns: true,
    coats: [{ name: 'Heather honey', base: '#b87445', belly: '#f3dcbc', accent: '#8a4a24', eyes: '#2f1a10' }, { name: 'Oat', base: '#e2c79a', belly: '#fbeed6', accent: '#b08a58', eyes: '#2f1a10' }],
  }),
  // the kiln in the Amberlands is cold, the clay is not to blame
  koala: () => ({
    id: 'koala', phys: { size: 0.94, head: 1.08, wide: 1.1, tall: 0.94 }, name: 'Koala',
    ...build({ snout: 0.6, head: [0.27, 0.234, 0.236], cheek: 1.08, cheekX: 0.142, muz: { y: 0.726, z: 0.222, r: [0.086, 0.058, 0.062] }, hip: [0.2, 0.18, 0.186], arm: 1.05, leg: 0.95, furBody: 0.05, furHead: 0.038, furLimb: 0.034, tail: chain([0, 0.23, -0.14, 0], [0, 0.22, -0.165, 0], [0, 0.215, -0.18, 0], [0, 0.21, -0.19, 0], [0, 0.205, -0.2, 0], [0, 0.2, -0.21, 0]) },
      p => ear(p, { x: 0.232, y: 0.93, z: -0.02, w: 0.108, h: 0.106, d: 0.074, tilt: 0.95, turn: 0.2, len: 0.012, scoop: 0.6 })),
    eye: { ...EYE.koala }, nose: { y: 0.775, w: 0.052, h: 0.074, kind: 'nose', color: '#2b2526' }, mouth: { y: 0.682, w: 0.056 },
    headMask(az, e, m) { groom(m, az, e, EYE.koala, 1.7); m.len *= 1 - 0.9 * el(az, e, 0, -0.14, 0.34, 0.42, 0.3); m.belly = Math.max(0.95 * el(az, e, 0, -0.62, 0.62, 0.3, 0.35), 0.5 * el(az, e, 1.05, -0.45, 0.4, 0.3, 0.5)); liner(m, az, e, EYE.koala) },
    bodyMask(x, y, z, b, m) { if (b === 'ear') m.belly = 0.25; else if (!limb(b) && !b.startsWith('tail')) m.belly = Math.max(ss(0.02, 0.1, z) * ss(0.17, 0.1, Math.abs(x)) * ss(0.62, 0.56, y)); else if (/hand|foot/.test(b)) m.accent = 0.25 },
    skin: 'fur', ears: { spread: 0 }, tailWag: 0.05, pads: '#6d5a5c',
    coats: [{ name: 'Ash glaze', base: '#a3a1a6', belly: '#fbf5ec', accent: '#6d6a72', eyes: '#3a2114' }, { name: 'Dust', base: '#b39a86', belly: '#fbf0e0', accent: '#7c6454', eyes: '#3a2114' }],
  }),
  // has not seen a star over Whitecap for seven years, and counts them all the same
  bear: () => ({
    id: 'bear', phys: { size: 1.2, head: 0.96, wide: 1.16, tall: 0.98 }, name: 'Polar bear',
    ...build({ snout: 1.0, head: [0.262, 0.222, 0.246], cheek: 1.06, cheekX: 0.142, muz: { y: 0.712, z: 0.24, r: [0.096, 0.062, 0.086] }, ruff: 1.12, hip: [0.218, 0.188, 0.194], chest: [0.165, 0.168, 0.145], arm: 1.16, leg: 1.08, foot: [0.076, 0.05, 0.096], furBody: 0.06, furHead: 0.038, furLimb: 0.042, tail: chain([0, 0.24, -0.15, 0.045], [0, 0.24, -0.18, 0.046], [0, 0.24, -0.2, 0.044], [0, 0.24, -0.215, 0.04], [0, 0.24, -0.23, 0.034], [0, 0.24, -0.24, 0.024]) },
      p => ear(p, { x: 0.196, y: 0.965, w: 0.066, h: 0.06, d: 0.046, tilt: 0.62, len: 0.004 })),
    eye: { ...EYE.bear }, nose: { y: 0.752, w: 0.05, h: 0.034, kind: 'nose', color: '#2a2628' }, mouth: { y: 0.684, w: 0.06 },
    headMask(az, e, m) { groom(m, az, e, EYE.bear, 1.6); m.belly = 0.9 * el(az, e, 0, -0.38, 0.5, 0.34, 0.35); m.accent = 0.3 * ss(0.5, 1.0, e); liner(m, az, e, EYE.bear) },
    bodyMask(x, y, z, b, m) { if (/hand|foot/.test(b)) m.accent = 0.3; else if (!limb(b) && !b.startsWith('tail') && b !== 'ear') m.belly = 0.8 * under(x, y, z) },
    skin: 'fur', ears: { spread: 0 }, tailWag: 0.12, pads: '#7a6a70',
    coats: [{ name: 'Snowlight', base: '#f1ead9', belly: '#fffdf6', accent: '#cfc0a4', eyes: '#2d1c14' }, { name: 'Dusk', base: '#dfe3ea', belly: '#ffffff', accent: '#a9b4c6', eyes: '#2d1c14' }],
  }),
}
/** Body builds being tried out, shown only with ?bodies=1. */
export const trial = typeof location !== 'undefined' && new URLSearchParams(location.search).has('bodies')
const builds: Partial<Record<Species, () => Def>> = {
  otter: () => {
    const o = defs.otter(), b = build({ head: [0.262, 0.196, 0.235], hc: [0, 0.8, 0.02], cheek: 1.14, cheekY: 0.735, ruff: 0.9, muz: { y: 0.735, z: 0.215, r: [0.122, 0.07, 0.07] }, hip: [0.178, 0.175, 0.172], chest: [0.13, 0.16, 0.122], arm: 0.94, leg: 0.96, foot: [0.082, 0.034, 0.105], furBody: 0.022, furHead: 0.018, furTail: 0.02, furLimb: 0.014, tail: chain([0, 0.23, -0.09, 0.125], [0, 0.13, -0.25, 0.1], [0, 0.085, -0.42, 0.078], [0, 0.075, -0.58, 0.058], [0, 0.085, -0.73, 0.04], [0, 0.11, -0.85, 0.022]) },
      p => ear(p, { x: 0.215, y: 0.86, z: -0.02, w: 0.04, h: 0.034, d: 0.026, tilt: 1.05, len: 0.01 }))
    return lengthen({ ...o, ...b, phys: { size: 0.93, head: 0.84, wide: 1.04, tall: 1.0, slouch: 0.05 } }, 0.2, 0.18, 0.155)
  },
}
const made = new Map<Species, Def>()
/** Whom the player can be. */
export const SPECIES = Object.keys(defs) as Species[]
export const KEEPERS = Object.keys(keepers) as Keeper[]
export const speciesDef = (s: Species): Def => { const k = s in defs || s in keepers ? s : 'redpanda'; let d = made.get(k); if (!d) { d = (trial && builds[k] || defs[k as keyof typeof defs] || keepers[k as Keeper])(); d = { ...d, phys: { ...d.phys, head: d.phys.head * CUTE.head, tall: d.phys.tall * CUTE.tall }, nose: { ...d.nose, w: d.nose.w * CUTE.nose, h: d.nose.h * CUTE.nose }, whiskers: (d.whiskers ?? 0) * CUTE.whisker, eye: { ...d.eye, asp: OVAL[k as Species] }, mouth: { ...d.mouth, w: d.mouth.w * CUTE.mouth, y: d.nose.y + (d.mouth.y - d.nose.y) * 0.8 } }; made.set(k, d) } return d }
/** The seven keepers of the wide country as they are dressed (names and trades: docs/refs/almanac.md). Give one to ctx.makeCritter. */
const keeper = (species: Keeper, coat: number, rest: Partial<CritterLook>): CritterLook => { const { name: _, ...c } = keepers[species]().coats[coat]; return { species, ...c, size: 1, fluff: 0.7, ...rest } }
export const KEEPER_LOOKS = {
  pell: keeper('puffin', 0, { coat: 'oilskin', hat: 'beanie', size: 0.95 }), hobday: keeper('sloth', 0, { glasses: 'round', coat: 'compass' }), hatch: keeper('beaver', 0, { scarf: 'mustard' }), weir: keeper('beaver', 1, { scarf: 'ink' }),
  tamsin: keeper('cow', 0, { coat: 'shawl' }), umber: keeper('koala', 0, { coat: 'apron', size: 0.95 }), edda: keeper('bear', 0, { hat: 'nightcap', coat: 'blanket', size: 1.12 }),
} as const satisfies Record<string, CritterLook>
