/**
 * The Makers' hand: what every ruin, sign and Work of the wide country is built from (docs/refs/makers.md).
 * Pale blocks in rounds, steps within steps, bronze gone green except where it is touched, and one line of blue glass that lights when the thing is awake.
 */
import * as THREE from 'three'
import { Batch, mix3, n3, type P3, type Place, rgb } from './kit.ts'

export type SignId = 'star' | 'wind' | 'sun' | 'water' | 'stone' | 'seed'
type P2 = readonly [number, number]
const TAU = 6.28318
const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 14, r1 = r): P2[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + (a1 - a0) * t, q = r + (r1 - r) * t; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q] as P2 })
const wave = (y: number, w: number, h: number): P2[] => Array.from({ length: 21 }, (_, i) => { const t = i / 20 * 2 - 1; return [t * w, y + Math.sin(t * Math.PI * 1.5) * h] as P2 })
const ray = (a: number, r0: number, r1: number): P2[] => [[Math.sin(a) * r0, Math.cos(a) * r0], [Math.sin(a) * r1, Math.cos(a) * r1]]
/**
 * Six marks, each in a ring one unit wide, y up. The ring is open at one place, and that is the whole secret: read with north at the top, the gap points to the land the sign belongs to.
 * `gap` is a compass bearing in degrees, clockwise from north.
 */
export const SIGNS: Record<SignId, { name: string; land: string; gap: number; lines: P2[][] }> = {
  star: { name: 'Star', land: 'Whitecap', gap: 0, lines: [[[0, .62], [.13, .13], [.62, 0], [.13, -.13], [0, -.62], [-.13, -.13], [-.62, 0], [-.13, .13], [0, .62]], ray(.785, .42, .6), ray(2.356, .42, .6), ray(3.927, .42, .6), ray(5.498, .42, .6)] },
  wind: { name: 'Wind', land: 'Harrow Heath', gap: 60, lines: [[[-.66, -.3] as P2, [-.1, -.3] as P2, ...arc(.08, .06, .4, -1.9, 4.6, 26, .1)], [[-.56, -.54], [.36, -.54]]] },
  sun: { name: 'Sun', land: 'the Amberlands', gap: 115, lines: [arc(0, 0, .27, 0, TAU, 24), ...Array.from({ length: 8 }, (_, i) => ray(i * .7854, .42, .66))] },
  water: { name: 'Water', land: 'the Saltings', gap: 180, lines: [arc(0, .3, .27, 0, Math.PI, 14), wave(.08, .62, .1), wave(-.2, .55, .1), wave(-.48, .4, .08)] },
  stone: { name: 'Stone', land: 'the Drowned Wood', gap: 232, lines: [[[-.4, -.56], [-.4, .22]], [[.4, -.56], [.4, .22]], [[-.58, .34], [.58, .34]], arc(0, -.14, .13, 0, TAU, 14)] },
  seed: { name: 'Seed', land: 'the Elderwood', gap: 300, lines: [arc(.36, -.02, .62, Math.PI - .98, Math.PI + .98, 16), arc(-.36, -.02, .62, -.98, .98, 16), [[0, -.66], [0, .26]], [[0, -.14], [.19, .08]], [[0, -.32], [-.19, -.08]]] },
}
export const SIGN_IDS = Object.keys(SIGNS) as SignId[]
/** The open ring of a sign: seven notches wide, open at its gap. */
const ringOf = (id: SignId, r = .92): P2[] => { const g = Math.PI / 2 - SIGNS[id].gap / 57.2958; return arc(0, 0, r, g + .3, g + TAU - .3, 44) }
/** The same mark for paper: a path in a box from -1 to 1, y down. */
export const signPath = (id: SignId) => [ringOf(id), ...SIGNS[id].lines].map(l => 'M' + l.map(p => `${p[0].toFixed(2)} ${(-p[1]).toFixed(2)}`).join('L')).join('')

/** A sign in the local xy plane, facing +z, radius r. Cut into stone (dark, worn), laid in bronze, or in the Makers' blue glass. */
export function carve(b: Batch, id: SignId, r: number, how: 'cut' | 'bronze' | 'glass' = 'cut', o: { em?: number; w?: number; ring?: boolean; col?: string } = {}) {
  const w = r * (o.w ?? .055); for (const [k, l] of [...(o.ring === false ? [] : [ringOf(id)]), ...SIGNS[id].lines].entries()) {
    if (how === 'cut') b.use('stone', o.col ?? '#5b5648', { moss: .18, v: .03 }); else if (how === 'bronze') k ? bronze(b, .8) : bronze(b, .1); else b.use('glow', o.col ?? GLASS, { em: o.em ?? 0, rough: .15, v: .02 })
    b.push(0, 0, 0); b.scale(1, 1, how === 'cut' ? .12 : .45); b.tube(l.map(p => [p[0] * r, p[1] * r, 0] as P3), w, 6); b.pop() }
}
/** Lie it on the ground: north at the top, so that the gap really points at its land. */
export function carveFlat(b: Batch, id: SignId, x: number, y: number, z: number, r: number, how: 'cut' | 'bronze' | 'glass' = 'cut', o: Parameters<typeof carve>[4] = {}) { b.push(x, y, z, 0, -Math.PI / 2); carve(b, id, r, how, o); b.pop() }

/** Limestone, honey to grey, the aqueduct's own. */
export const PALE = ['#d3c4a0', '#c9b98f', '#ddd0b0', '#bfb08c', '#cfc3a6', '#b7ab8d']
export const GLASS = '#54d6d8'
/** Green and matt where weather has it, gold where hands do. */
export const bronze = (b: Batch, worn = 0) => worn < .4 ? b.use('plain', mix3(rgb('#5d9a86'), rgb('#a98f58'), worn * 1.6), { rough: .7, v: .12 }) : b.use('metal', mix3(rgb('#c0904a'), rgb('#e6b45c'), worn), { rough: .42 - worn * .12, em: .05, v: .05 })

export interface DrumO { cols?: readonly string[]; course?: number; len?: number; depth?: number; moss?: number; a0?: number; a1?: number; /** false leaves a block out: angle, height above the foot */ keep?: (a: number, y: number) => boolean; tide?: number }
/** A round wall of single blocks, faces at radius r (outside for depth > 0, inside for < 0). `tide`: below that height it is dark, green and wet. */
export function drum(b: Batch, r: number, y0: number, h: number, o: DrumO = {}) {
  const D = Math.abs(o.depth ?? .5), s = (o.depth ?? .5) > 0 ? -1 : 1, a0 = o.a0 ?? 0, span = (o.a1 ?? TAU) - a0, cols = o.cols ?? PALE; let y = 0, row = 0
  while (y < h - .05) { let c = Math.min(h - y, (o.course ?? .48) * (.85 + b.r() * .35)); if (h - y - c < .16) c = h - y
    const n = Math.max(3, Math.round(span * r / (o.len ?? 1.05))), st = span / n
    for (let i = 0; i < n; i++) { const a = a0 + (i + .5 + (span > 6.2 ? row % 2 * .5 : 0)) * st; if (o.keep && !o.keep(a, y + c / 2)) continue
      const wet = o.tide === undefined ? 0 : Math.max(0, Math.min(1, (o.tide - y - c / 2) / .7 + .5 + n3(a * 3, y, 7) * .3)), base = rgb(cols[Math.floor(b.r() * cols.length)])
      b.use('stone', wet ? mix3(base, rgb('#55665a'), wet * .72) : base, { moss: (o.moss ?? .22) * (.4 + b.r()) * (1 + wet), v: .09, rough: .95 - wet * .4 })
      const rr = r + s * D / 2 + (b.r() - .45) * .045; b.push(Math.sin(a) * rr, y0 + y + c / 2, Math.cos(a) * rr, a); b.box(st * (r + (s < 0 ? 0 : D * .5)) - .028, c - .024, D, 0, 0, 0, 0, 0, (b.r() - .5) * .014, .045, .014); b.pop() }
    y += c; row++ }
}
/** A flat ring of wedge stones: the coping of a wall, a step, a floor. */
export function annulus(b: Batch, r0: number, r1: number, y: number, th: number, o: { n?: number; cols?: readonly string[]; moss?: number; a0?: number; a1?: number; keep?: (a: number) => boolean } = {}) {
  const a0 = o.a0 ?? 0, span = (o.a1 ?? TAU) - a0, n = o.n ?? Math.max(5, Math.round(span * r1 / 1.15)), st = span / n, g = .014 / r1, cols = o.cols ?? PALE
  for (let i = 0; i < n; i++) { const a = a0 + (i + .5) * st; if (o.keep && !o.keep(a)) continue; b.use('stone', cols[Math.floor(b.r() * cols.length)], { moss: (o.moss ?? .3) * (.5 + b.r()), v: .09 }); const up = (b.r() - .5) * .02, m = 3
    // drawn as a small fan so that the round stays round
    const pts: P2[] = []; for (let k = 0; k <= m; k++) { const t = a - st / 2 + g + (st - 2 * g) * k / m; pts.push([Math.sin(t) * r1, Math.cos(t) * r1]) } for (let k = m; k >= 0; k--) { const t = a - st / 2 + g + (st - 2 * g) * k / m; pts.push([Math.sin(t) * r0, Math.cos(t) * r0]) }
    const Y = y + up, P = (p: P2, yy: number): P3 => [p[0], yy, p[1]], e = .035, cx = Math.sin(a) * (r0 + r1) / 2, cz = Math.cos(a) * (r0 + r1) / 2, ins = (p: P2): P2 => { const dx = cx - p[0], dz = cz - p[1], l = Math.hypot(dx, dz) || 1; return [p[0] + dx / l * e, p[1] + dz / l * e] }
    const top = pts.map(ins), N = pts.length; for (let k = 0; k < m; k++) b.quad(P(top[k], Y), P(top[k + 1], Y), P(top[N - 2 - k], Y), P(top[N - 1 - k], Y))
    for (let k = 0; k < N; k++) { const q = (k + 1) % N; b.quad(P(pts[q], Y - e), P(pts[k], Y - e), P(top[k], Y), P(top[q], Y)); b.quad(P(pts[q], Y - th), P(pts[k], Y - th), P(pts[k], Y - e), P(pts[q], Y - e)) } }
}
/** Notches for a number: how the Makers count. Small studs in a row along x, facing +z. */
export function studs(b: Batch, n: number, w: number, r = .045) { for (let i = 0; i < n; i++) b.ball(r, (i - (n - 1) / 2) * w, 0, 0, 1, 1) }
/** A horseshoe arch of wedge stones round a hole, foot at the origin, facing +z. */
export function horseshoe(b: Batch, w: number, h: number, o: { depth?: number; th?: number; sign?: SignId; moss?: number } = {}) {
  const r = w / 2 * 1.08, D = o.depth ?? .7, T = o.th ?? .5, cy = h - r, a0 = -.42, n = 11, st = (Math.PI - 2 * a0) / n
  for (const s of [-1, 1]) { let y = 0; const top = cy + Math.sin(a0) * r; while (y < top - .05) { const c = Math.min(top - y, .5 * (.85 + b.r() * .3)); b.use('stone', PALE[Math.floor(b.r() * 6)], { moss: (o.moss ?? .25) * (.5 + b.r()) }); b.box(T, c - .02, D, s * (w / 2 + T / 2), y + c / 2, 0, 0, 0, 0, .045, .012); y += c } }
  for (let i = 0; i < n; i++) { const a = a0 + (i + .5) * st, key = i === n >> 1; b.use('stone', PALE[(i * 2 + 1) % 6], { moss: (o.moss ?? .25) * (.4 + b.r()) }); b.push(Math.cos(a) * (r + T / 2), cy + Math.sin(a) * (r + T / 2), 0, 0, 0, a - Math.PI / 2); b.box(st * (r + T * .6) * (key ? 1.16 : .97), T * (key ? 1.35 : 1), D + (key ? .14 : 0), 0, key ? T * .16 : 0, 0, 0, 0, 0, .045, .01, 1); if (key && o.sign) { b.push(0, .1, D / 2 + .075); carve(b, o.sign, .24, 'bronze', { w: .09 }); b.pop() } b.pop() }
}

/** The glass when it is awake is not a lamp: something moves in it. Light pools and thins along a line, runs on with the water, and is weak at the joints. */
export const glassTime = { value: 0 }
const glassMat = new THREE.MeshBasicMaterial({ color: '#ffffff' }); glassMat.name = 'makers glass'
glassMat.onBeforeCompile = s => { s.uniforms.uGt = glassTime
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGw = (modelMatrix * vec4(position, 1.)).xyz;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vGw; uniform float uGt; float gh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float gn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y), mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', `float pool = smoothstep(.2, .85, gn(vGw * .8 + vec3(0., -uGt * .22, uGt * .13))), rip = gn(vGw * 5. - vec3(uGt * .5, uGt * .9, uGt * .3)); float k = .1 + pool * (.62 + .55 * rip);
      diffuseColor.rgb = mix(vec3(.02, .13, .16), mix(vec3(.05, .5, .56), vec3(.62, 1.05, .98), smoothstep(.45, 1.1, k)), min(1., k * 1.5));`) }
/** Give a lit `part` the living glass. */
export const living = <T extends { grp: THREE.Group }>(q: T): T => { q.grp.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = glassMat }); return q }

/** The makers' own railing: bronze posts and a rope that hangs a little between them. It holds; who jumps may leave over it. Points along its foot, x and z in the current frame, y in world metres; `base` is the world height of that frame's zero. `solid: false`: drawn only. */
export function guard(p: Place, pts: readonly P3[], o: { base?: number; h?: number; gap?: number; solid?: boolean; b?: Batch } = {}) {
  const b = o.b ?? p.b, h = o.h ?? .85, y0 = o.base ?? 0, len = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1], q[2] - pts[i][2])), L = len.reduce((s, v) => s + v, 0), n = Math.max(1, Math.round(L / (o.gap ?? 1.35))); if (o.solid !== false) p.rail(pts, { hop: true, h })
  const at = (s: number): P3 => { let i = 0; while (i < len.length - 1 && s > len[i]) s -= len[i++]; const k = len[i] ? Math.min(1, s / len[i]) : 0; return [0, 1, 2].map(j => pts[i][j] + (pts[i + 1][j] - pts[i][j]) * k - (j === 1 ? y0 : 0)) as unknown as P3 }
  for (let i = 0; i <= n; i++) { const q = at(L * i / n); bronze(b, .15); b.cyl(.05, .038, h + .1, q[0], q[1] - .06, q[2], 8, .01); bronze(b, .85); b.ball(.06, q[0], q[1] + h + .06, q[2], 1, 1) }
  b.use('cloth', '#b9a987', { v: .05 }); for (const [y, d] of [[.94, .1], [.5, .07]]) for (let i = 0; i < n; i++) b.tube(Array.from({ length: 7 }, (_, k) => { const t = k / 6, q = at(L * (i + t) / n); return [q[0], q[1] + h * y - d * 4 * t * (1 - t), q[2]] as P3 }), .021, 5, false)
}
