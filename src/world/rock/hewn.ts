/**
 * Stones cut by hand. Big form first: two or three broken masses, each a few flat planes that meet in an outline one can read;
 * edges are worn to the width of a paw, wide where weather and feet go; one corner is freshly broken and lies beside the stone.
 * About 2 wide; the ground is at y = 0. No noise makes form here: every plane is chosen.
 */
import { clamp, rng, smooth } from '../maths.ts'
import { noise3 } from './noise.ts'
import { type Cut, carve, hull, mesh, unit, type V3 } from './solid.ts'

/** Outward direction, distance from the mass's own middle, how wide its edges are worn (1 usual, small = fresh). */
type Plane = [x: number, y: number, z: number, d: number, w?: number, /** how fresh the break is: paler, no moss */ fresh?: number]
interface Mass { at: V3; bevel: number; planes: Plane[]; /** corners knocked off by the years */ chips?: number; /** which corners */ dice?: number; /** too small to be worth its edges from across a glade */ small?: 1 }
/** A skin of the same mass that has not fallen yet: stands `far` proud of plane `face` and ends at a broken line across it. */
const skin = (m: Mass, face: number, far: number, ...ends: Plane[]): Mass => ({ at: m.at, bevel: .022, chips: 3, planes: [...m.planes.map((p, i): Plane => i === face ? [p[0], p[1], p[2], p[3] + far, p[4], p[5]] : [p[0], p[1], p[2], p[3] - .010, .8, p[5]]), ...ends] })
const crown: Mass = { at: [-.40, .34, -.12], bevel: .042, chips: 4, planes: [[-.10, .16, .98, .38, .6], [-.14, .96, .20, .47, 1.6], [-.58, .22, .78, .42], [.10, -.42, .90, .46, .5], [-.93, .30, .06, .42, 1.4], [-.80, .10, -.58, .48], [.05, .15, -.98, .46], [.93, .06, .36, .33, .3, .6], [-.52, .82, .02, .47, 1.5], [.16, .78, .60, .50, .4], [0, -1, 0, .9]] }
const broke: Mass = { at: [.10, .26, -.20], bevel: .032, chips: 2, planes: [[.24, .12, .96, .38], [.12, .96, .10, .37, 1.2], [.88, .26, .34, .27, .25, 1], [.66, .34, -.66, .36, .4, 1], [.50, .72, .46, .37, .3, 1], [-1, 0, 0, .4], [.1, .1, -1, .40], [0, -1, 0, .7]] }
const ledge: Mass = { at: [.44, .05, .06], bevel: .036, chips: 3, planes: [[.05, .06, .99, .45, .25], [-.08, .98, .16, .27, .5, .35], [.58, .14, .80, .49, 1.2], [.94, .24, .16, .49, 1.4], [.70, .30, -.64, .49], [-.95, .1, .3, .56, .4], [0, .05, -1, .5], [.30, .80, .52, .40, 1.4], [.1, -.96, .25, .16, .5]] }
const SHAPES: Mass[][] = [
  // the seat: one bedded boulder. A joint runs down through it; right of the joint the crown has gone and left a ledge to sit on, and the corner that went lies beside it, its pale face to the scar
  [
    crown,
    // half way up the long side a bed still stands proud: a ledge for a wren
    { at: [-.52, .12, -.04], bevel: .030, chips: 3, small: 1, planes: [[-.16, .96, .18, .23, .4], [-.58, .16, .80, .47, .6], [-.92, .16, .24, .46, 1.3], [-.70, .10, -.70, .48], [.10, .10, .98, .46, .4], [.9, .1, .4, .20, .4], [0, 0, -1, .4], [0, -1, 0, .6]] },
    // right of the joint, a step lower, broken fresh
    broke, { ...skin(broke, 0, .028, [.50, -.84, .2, .00, .4], [.90, .10, .3, .22, .4]), small: 1 },
    ledge,
    // the bed below is parted: its left half has settled a little and keeps one sharp edge, the right one is worn back under the ledge
    { at: [-.12, -.13, .16], bevel: .034, chips: 2, planes: [[-.12, .10, .98, .47, .22], [-.10, .97, .16, .23, .30], [-.80, .24, .52, .50, 1.4], [.94, .05, .30, .36, .3, .5], [0, .1, -1, .5], [0, -1, 0, .4]] },
    { at: [.52, -.17, .10], bevel: .044, chips: 2, planes: [[.14, .22, .96, .44, 1.4], [.04, .98, .14, .20, 1.4], [.66, .22, .70, .46, 1.3], [.92, .30, .20, .42, 1.4], [-1, 0, .1, .30, .4], [0, .1, -1, .5], [0, -1, 0, .4]] },
    // a stone that wedged where things broke
    { at: [.56, .37, -.16], bevel: .020, chips: 1, small: 1, planes: [[.2, .9, .3, .09], [.8, .3, .4, .12], [-.7, .5, .5, .11], [.1, .3, .95, .11], [.3, .2, -.9, .12], [0, -1, 0, .1]] },
    // the corner that broke out: a block with its own bed on top and two pale faces that fit the scar, rolled a little forward
    { at: [1.06, .04, .52], bevel: .030, chips: 3, dice: 88, planes: [[.16, .92, .36, .20, 1.4], [-.86, .10, -.12, .27, .25, 1], [-.52, .72, -.20, .235, .3, 1], [-.30, .22, .93, .27, .5], [.52, .26, .82, .29, 1.3], [.95, .24, -.10, .30, 1.4], [.10, .16, -.98, .30, .6], [.70, .66, -.30, .27, .5], [0, -1, 0, .3]] },
    { at: [.70, -.03, .80], bevel: .018, chips: 1, small: 1, planes: [[.3, .85, .4, .09], [-.8, .4, .4, .12], [.8, .5, .1, .12], [.1, .3, .95, .10], [.1, .3, -.95, .12], [0, -1, 0, .2]] },
    { at: [-1.12, -.03, .26], bevel: .022, chips: 1, small: 1, planes: [[-.24, .93, .28, .12, 1.4], [-.86, .40, .30, .17], [.30, .30, .90, .15], [.80, .40, -.40, .17], [-.40, .20, -.90, .16], [0, -1, 0, .25]] },
  ],
  // the tall one: a stone that stood, split down its joint; the right half has lost its head, and the head lies at the foot. A jackdaw's place
  [
    { at: [-.14, .72, -.04], bevel: .044, chips: 4, planes: [[-.08, .20, .97, .35, .6], [-.52, .82, .22, .72, 1.5], [.40, .86, .34, .76, .4], [-.92, .30, .12, .40, 1.3], [-.68, .28, .72, .41, .7], [-.72, .22, -.66, .42], [.10, .04, -.98, .36], [.93, -.16, .32, .20, .3, .5], [-.84, .50, .22, .60, 1.4], [0, -1, 0, 1.2]] },
    { at: [.30, .42, -.10], bevel: .034, chips: 2, planes: [[.06, .12, .98, .33, .5], [.34, .92, .16, .42, .3, 1], [-.30, .90, .30, .46, .3, 1], [.94, .22, .16, .31, 1.3], [.68, .18, .70, .33, .6], [.50, .12, -.86, .34], [-1, 0, 0, .34], [0, .1, -1, .33], [0, -1, 0, .9]] },
    { at: [-.02, -.05, .10], bevel: .040, chips: 3, planes: [[-.10, .14, .98, .50, .3], [-.06, .98, .14, .23, .6], [-.86, .26, .42, .66, 1.4], [.84, .26, .46, .64, 1.4], [0, .1, -1, .5], [-.7, .2, -.66, .58], [.66, .2, -.7, .60], [0, -1, 0, .5]] },
    { at: [.90, .05, .42], bevel: .032, chips: 3, planes: [[-.20, .94, .26, .19, 1.3], [-.70, .50, -.30, .28, .3, 1], [-.16, .16, .97, .24, .5], [.80, .24, .54, .33, 1.3], [.90, .28, -.30, .33, 1.3], [-.80, .14, .56, .30, .5], [.10, .16, -.98, .27], [0, -1, 0, .3]] },
    { at: [.44, .02, .68], bevel: .020, chips: 1, small: 1, planes: [[.20, .92, .30, .10], [-.80, .30, .50, .13], [.80, .40, .30, .13], [.10, .20, .97, .11], [.1, .2, -.97, .12], [0, -1, 0, .2]] },
    { at: [-.84, -.02, .30], bevel: .028, chips: 2, small: 1, planes: [[-.26, .92, .26, .16, 1.4], [-.88, .30, .30, .20, 1.3], [.10, .24, .96, .19], [.80, .30, -.40, .22], [-.30, .20, -.93, .20], [0, -1, 0, .3]] },
  ],
  // the low one: two beds of a floor, the upper broken back along the joint; its lost plate leans on the edge
  [
    { at: [-.42, -.06, .02], bevel: .040, chips: 3, planes: [[-.12, .14, .98, .60, .4], [-.05, .99, .10, .22, .8], [-.84, .24, .48, .66, 1.4], [-.92, .24, -.30, .62, 1.3], [.93, .04, .34, .52, .3], [-.10, .12, -.98, .56], [0, -1, 0, .4]] },
    { at: [.56, -.10, .04], bevel: .044, chips: 3, planes: [[.16, .20, .96, .50, 1.3], [.05, .98, .14, .20, 1.4], [.90, .26, .34, .58, 1.4], [.74, .22, -.64, .56], [-.93, -.04, -.34, .46, .3], [.05, .12, -.98, .52], [0, -1, 0, .4]] },
    { at: [-.40, .22, -.16], bevel: .034, chips: 3, planes: [[-.10, .10, .98, .34, .3], [-.10, .98, .14, .17, .8], [-.80, .28, .52, .48, 1.4], [-.90, .30, -.34, .46, 1.3], [.93, .10, .34, .46, .25, 1], [0, .14, -.98, .36], [0, -1, 0, .3]] },
    { at: [.38, .17, .02], bevel: .026, chips: 2, small: 1, planes: [[.34, .92, .16, .075, .6], [-.80, .50, .10, .26, .3, 1], [.86, .30, .36, .28, 1.2], [.10, .24, .96, .22, .5], [.20, .20, -.96, .24], [-.30, -.92, -.10, .09]] },
    { at: [1.16, -.04, .52], bevel: .024, chips: 2, small: 1, planes: [[.20, .90, .36, .13, 1.3], [-.84, .30, .40, .18], [.90, .30, .10, .20, 1.3], [.10, .24, .96, .16], [.20, .20, -.96, .18], [0, -1, 0, .25]] },
  ],
  // the bench: a bed to sit on, the one behind it still stands as a back, a worn shoulder for an arm to lie on
  [
    { at: [-.12, .40, -.36], bevel: .042, chips: 4, planes: [[-.06, .24, .97, .24, .5], [-.16, .97, .14, .40, 1.5], [.42, .86, .24, .44, .4], [-.90, .24, .24, .64, 1.4], [-.66, .68, .20, .62, 1.4], [.93, .10, .30, .56, .3, .8], [.05, .14, -.98, .30], [-.70, .14, -.70, .60], [0, -1, 0, .8]] },
    { at: [.14, .06, .10], bevel: .040, chips: 3, planes: [[-.06, .08, .99, .46, .3], [-.04, .99, .08, .26, .9], [.90, .26, .32, .72, 1.4], [.62, .22, .74, .66, 1.2], [-.95, .1, .3, .74, .4], [.70, .20, -.68, .70], [0, .1, -1, .5], [0, -1, 0, .5]] },
    { at: [-.86, .10, .02], bevel: .042, chips: 3, planes: [[-.20, .92, .30, .36, 1.5], [-.10, .16, .98, .42, .8], [-.92, .24, .26, .28, 1.4], [-.70, .20, -.68, .40], [.93, .14, .32, .26, .4], [-.66, .50, .56, .42, 1.3], [0, .1, -1, .4], [0, -1, 0, .5]] },
    { at: [.16, -.18, .46], bevel: .034, chips: 2, planes: [[-.14, .16, .97, .32, .5], [.02, .98, .16, .20, .8], [-.80, .24, .54, .46, 1.3], [.86, .26, .42, .52, 1.4], [0, .1, -1, .4], [0, -1, 0, .3]] },
    { at: [.98, .02, .44], bevel: .030, chips: 3, planes: [[.18, .92, .34, .18, 1.3], [-.76, .56, -.24, .25, .3, 1], [-.40, .22, .89, .24, .5], [.70, .26, .66, .27, 1.3], [.94, .26, -.20, .27, 1.3], [.10, .16, -.98, .26], [0, -1, 0, .3]] },
  ],
]
/** Moss cushions where water stands: [x, z, how wide]. */
const CUSHIONS: V3[][] = [[[-.56, -.14, .19], [-.36, -.30, .15], [.08, -.24, .13], [.36, .10, .09], [.84, .10, .12], [-.20, .34, .14], [1.16, .46, .11]],
  [[-.08, -.10, .12], [-.10, .44, .10], [.02, .46, .12], [.14, .42, .10], [.92, .36, .11]], [[-.70, -.22, .15], [-.56, -.26, .17], [-.42, -.20, .12], [.90, .12, .14], [.78, .04, .12]], [[-.40, -.40, .13], [-.28, -.42, .13], [.36, -.06, .10], [.48, -.12, .13], [.60, -.08, .11], [-.88, .02, .14], [-.82, .12, .11]]]
export const HEWN = SHAPES.length
/** Where they stand, each beside a way where one would rest or look up: [which, x, z, size, turn; none = its front to the way]. 0 seat, 1 tall, 2 low, 3 bench. */
export const HEWN_AT: [number, number, number, number, number?][] = [[0, 15, 77, 1.45, -1.9], [1, -60, 174, 1.6], [1, 34, -127, 1.7], [1, 126, 106, 1.5], [2, -20, 123, 1.6], [2, 120, 15, 1.7], [2, -89, 108, 1.6], [3, -45, 42, 1.5], [3, -52, 140, 1.5], [3, 158, 3, 1.5]]
/** What one bumps into: a round post for every mass that is more than a pebble. [x, z, r, top] */
export const POSTS: [number, number, number, number][][] = [[[-.40, -.08, .50, .86], [.10, -.16, .40, .62], [.48, .06, .50, .32], [1.06, .52, .28, .22]],
  [[-.14, -.04, .42, 1.50], [.32, -.08, .34, .82], [0, .16, .56, .20], [.92, .42, .30, .24]],
  [[-.46, .02, .58, .18], [.62, .04, .52, .12], [-.56, -.16, .36, .40], [-.16, -.16, .32, .40]],
  [[-.40, -.36, .30, .80], [.12, -.36, .30, .80], [.0, .12, .46, .34], [.44, .10, .44, .34], [-.86, .02, .34, .46], [.16, .48, .34, .06], [.98, .44, .28, .22]]]
export interface Hewn { P: number[]; N: number[]; I: number[]; wet: number[]; /** 1 on a worn edge, -1 on a fresh break */ wear: number[]; open: number[]; /** every plane a shade of its own */ tone: number[] }
/** A slow bend of space, so that no plane is ruled and no edge is straight, though every face stays a face. */
const bend = (x: number, y: number, z: number): V3 => [(noise3(x * 1.5 + 4, y * 1.5, z * 1.5) - .5) * .13, (noise3(x * 1.5, y * 1.5 + 31, z * 1.5) - .5) * .10, (noise3(x * 1.5, y * 1.5, z * 1.5 + 57) - .5) * .13]
/** How high the stone stands over a place of its own, for what grows on it. */
export function crest(kind: number, x: number, z: number) { for (let y = 1.7; y > -.1; y -= .01) for (const m of SHAPES[kind]) if (m.planes.every(([a, b, c, d]) => { const l = Math.hypot(a, b, c); return (a * (x - m.at[0]) + b * (y - m.at[1]) + c * (z - m.at[2])) / l <= d })) return y; return 0 }
/** Knocks a few corners off: the forms between the great planes and the grain. */
function chipped(cuts: Cut[], n: number, bevel: number, seed: number) {
  const r = rng(seed); for (let i = 0; i < n; i++) { const { at, faces } = hull(cuts, .03), V = at.map((p, v) => ({ p, f: faces.filter(f => f.ids.includes(v)) })).filter(v => v.f.length > 2 && !v.f.some(f => f.n[1] < -.9)); if (!V.length) break
    const v = V[Math.floor(r() * V.length)], s: V3 = [0, 0, 0]; for (const f of v.f) { const k = .5 + r(); for (let c = 0; c < 3; c++) s[c] += f.n[c] * k } const m = unit(s); cuts.push({ n: m, d: m[0] * v.p[0] + m[1] * v.p[1] + m[2] * v.p[2] - bevel * (.9 + 1.9 * r()), w: .4 + .7 * r() }) }
  return cuts
}
/** `level`: 0 at arm's length, 1 across a glade, 2 far. */
export function hewn(kind: number, level: 0 | 1 | 2): Hewn {
  const o: Hewn = { P: [], N: [], I: [], wet: [], wear: [], open: [], tone: [] }, masses = SHAPES[kind].map((m, k) => ({ ...m, cuts: chipped(m.planes.map(([x, y, z, d, w]): Cut => { const n = unit([x, y, z]); return { n, d: d + n[0] * m.at[0] + n[1] * m.at[1] + n[2] * m.at[2], w: w ?? 1 } }), m.chips ?? 0, m.bevel, m.dice ?? 77 + kind * 100 + k) }))
  const out = (k: number, p: V3) => { let d = -9; for (const c of masses[k].cuts) d = Math.max(d, c.n[0] * p[0] + c.n[1] * p[1] + c.n[2] * p[2] - c.d); return d }
  masses.forEach((q, k) => {
    if (level === 2 && q.small) return; const m = mesh(); carve(m, q.cuts, { bevel: q.bevel, chip: level ? 0 : .8, seed: 31 + kind * 7 + k, step: 7, level: q.small && level ? 2 : level, y0: 0, y1: 1 })
    // faces are divided where they are long, always at the middle of an edge, so that nothing opens
    const long = level === 0 ? .55 : 9
    for (let r = 0; r < (level ? 0 : 1); r++) { const I: number[] = [], id = new Map<string, number>(), half = (a: number, b: number) => { const key = a < b ? a + ',' + b : b + ',' + a; let v = id.get(key); if (v === undefined) { v = m.P.length / 3; id.set(key, v); for (const [A, s] of [[m.P, 3], [m.N, 3], [m.S, 4]] as const) for (let i = 0; i < s; i++) A.push((A[a * s + i] + A[b * s + i]) / 2) } return v }, far = (a: number, b: number) => Math.hypot(m.P[a * 3] - m.P[b * 3], m.P[a * 3 + 1] - m.P[b * 3 + 1], m.P[a * 3 + 2] - m.P[b * 3 + 2]) > long
      for (let i = 0; i < m.I.length; i += 3) { const [a, b, c] = m.I.slice(i, i + 3), x = far(a, b), y = far(b, c), z = far(c, a), n = +x + +y + +z
        if (!n) I.push(a, b, c); else if (n === 3) { const p = half(a, b), s = half(b, c), t = half(c, a); I.push(a, p, t, p, b, s, t, s, c, p, s, t) } else { const [A, B, C, X, Y] = x && (y || n === 1) ? [a, b, c, x, y] : y && (z || n === 1) ? [b, c, a, y, z] : [c, a, b, z, x]; void X; const p = half(A, B); if (Y) { const s = half(B, C); I.push(p, B, s, A, p, s, A, s, C) } else I.push(A, p, C, p, B, C) } }
      m.I = I }
    const base = o.P.length / 3, gone: boolean[] = []
    for (let v = 0; v < m.P.length / 3; v++) { const p: V3 = [m.P[v * 3], m.P[v * 3 + 1], m.P[v * 3 + 2]], n = unit([m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]])
      let near = 1, hid = p[1] < -.30; masses.forEach((_, j) => { if (j === k) return; const d = out(j, p); if (d < -.04) hid = true; const e = out(j, [p[0] + n[0] * .22, p[1] + n[1] * .22, p[2] + n[2] * .22]); near = Math.min(near, .42 + .58 * smooth(-.18, .26, e)) }); gone.push(hid)
      const b = bend(...p), E = .05, on = (x: number, y: number, z: number) => { const t = bend(x, y, z); return t[0] * n[0] + t[1] * n[1] + t[2] * n[2] }, o0 = on(...p), N = unit([n[0] - (on(p[0] + E, p[1], p[2]) - o0) / E, n[1] - (on(p[0], p[1] + E, p[2]) - o0) / E, n[2] - (on(p[0], p[1], p[2] + E) - o0) / E])
      o.P.push(p[0] + b[0], p[1] + b[1], p[2] + b[2]); o.N.push(...N); let raw = 0; q.cuts.forEach((c, i) => { if (c.n[0] * n[0] + c.n[1] * n[1] + c.n[2] * n[2] > .9995) raw = q.planes[i]?.[5] ?? 0 })
      o.tone.push(.80 + .30 * m.S[v * 4 + 2]); o.wear.push(raw ? -raw : m.S[v * 4]); o.wet.push(raw > .8 ? 0 : clamp(smooth(.75, .97, n[1]) * .30 + (1 - near) * smooth(.3, .8, n[1]) * 1.1, 0, 1)); o.open.push(near * (.60 + .40 * smooth(-.15, .75, p[1] + n[1] * .30))) }
    for (let i = 0; i < m.I.length; i += 3) if (!(gone[m.I[i]] && gone[m.I[i + 1]] && gone[m.I[i + 2]])) o.I.push(base + m.I[i], base + m.I[i + 1], base + m.I[i + 2])
  })
  if (level < 2) for (const [cx, cz, R] of CUSHIONS[kind]) { const base = o.P.length / 3, n = level ? 6 : 9, top = crest(kind, cx, cz), rings = level ? [1] : [.62, 1]
    const put = (x: number, z: number, k: number, a: number) => { const y = clamp(crest(kind, x, z), top - .07, top + .05), b = bend(x, y, z); o.P.push(x + b[0], y + b[1] + (1 - k * k) * .05 - .012 * k, z + b[2]); o.N.push(...unit([Math.cos(a) * k * .7, 1, Math.sin(a) * k * .7])); o.wet.push(1.2); o.wear.push(0); o.open.push(1 - .25 * k); o.tone.push(1) }
    put(cx, cz, 0, 0); for (const k of rings) for (let i = 0; i < n; i++) { const a = i / n * 6.2832; let r = R * (.72 + .5 * noise3(cx * 9 + Math.cos(a) * 1.7, 1, cz * 9 + Math.sin(a) * 1.7)); while (r > .02 && Math.abs(crest(kind, cx + Math.cos(a) * r, cz + Math.sin(a) * r) - top) > .05) r -= .015; r *= k /* never over an edge */; put(cx + Math.cos(a) * r, cz + Math.sin(a) * r, k, a) }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; o.I.push(base, base + 1 + j, base + 1 + i); if (!level) { const A = base + 1 + i, B = base + 1 + j; o.I.push(A, B, A + n, B, B + n, A + n) } } }
  // only what is used
  const to = new Map<number, number>(), t: Hewn = { P: [], N: [], I: [], wet: [], wear: [], open: [], tone: [] }; for (const v of o.I) { let w = to.get(v); if (w === undefined) { to.set(v, w = to.size); t.P.push(...o.P.slice(v * 3, v * 3 + 3)); t.N.push(...o.N.slice(v * 3, v * 3 + 3)); t.wet.push(o.wet[v]); t.wear.push(o.wear[v]); t.open.push(o.open[v]); t.tone.push(o.tone[v]) } t.I.push(w) }
  return t
}
