/**
 * The outer lands on paper, in the same hand as the valley (mapart.ts): one sheet per land, painted a few milliseconds at a time once somebody has set foot in it.
 *   sheets()  { land, x0, z0, w, h, tex, ready }[]   the valley's sheet first. x0, z0, w, h in metres; draw `tex` there as soon as `ready` is true.
 * A sheet ends in a wet, wandering edge along the land's own border, so that neighbours lie over each other like two washes.
 */
import { landAt, LANDS, WIDE, WIDE_HALF, type LandId, type LandWeights } from '../world/lands.ts'
import { clamp, fbm, HALF, heightAt, noise, normalAt, rng, smooth, waterAt, type V2 } from '../world/layout.ts'
import { curve } from '../world/maths.ts'
import { wideReady } from '../world/wide/ground.ts'
import { forestIn } from '../world/wide/look.ts'
import { CHALK, duneForm, POOLS, roadCurves, shoreZ, SITES, STREAMS } from '../world/wide/plan.ts'
import { brushes, INK } from './mapart.ts'
import { FOG, FOG_HALF, state } from './state.ts'

export interface Sheet { land: LandId; x0: number; z0: number; w: number; h: number; tex: HTMLCanvasElement | null; ready: boolean }
/** Pixels to a metre. */
const PX = 2.6, CELL = 3
const hex = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))
const mix = (a: number[], b: number[], t: number) => { for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * t }
type Tone = [string, string]
interface Look { low: string; mid: string; high: string; wood: string; deep: string; /** one more wash, in patches */ bloom: string; at: number; from: number; to: number; trees: Tone[]; /** how many of ten are firs */ firs: number; size: number; thick: number }
const LOOK: Record<Exclude<LandId, 'valley'>, Look> = {
  saltings: { low: '#dfe2a0', mid: '#c9d98c', high: '#eee9bd', wood: '#86b48a', deep: '#5d9a85', bloom: '#c9b6dc', at: .42, from: 6, to: 34, trees: [['#7ba25e', '#cddc86'], ['#6b9a72', '#b5d08c']], firs: .1, size: 2.5, thick: .55 },
  drowned: { low: '#a9c7a4', mid: '#b9cc92', high: '#d8d49a', wood: '#5f9a86', deep: '#38726f', bloom: '#d9c27a', at: .4, from: 4, to: 24, trees: [['#4a8a78', '#9cc48c'], ['#5b8f5c', '#b6cc7a'], ['#c08a48', '#ecc777']], firs: .05, size: 3.2, thick: .9 },
  elderwood: { low: '#a9cf86', mid: '#bcd68a', high: '#dcdc9c', wood: '#4f9676', deep: '#2f6f63', bloom: '#e2cf86', at: .38, from: 24, to: 70, trees: [['#33795f', '#7fb873'], ['#3f8a5e', '#9cc970'], ['#2f6f68', '#6fae84']], firs: .22, size: 4.6, thick: 1 },
  whitecap: { low: '#dfe9ec', mid: '#f0f3f0', high: '#fbfaf4', wood: '#9fc0bf', deep: '#6f9fa8', bloom: '#c9d2ea', at: .5, from: 60, to: 110, trees: [['#4f8a86', '#cfe3dc'], ['#5d948a', '#dcebe2']], firs: 1, size: 3, thick: .9 },
  heath: { low: '#cdb7cf', mid: '#d8c3a6', high: '#e6d6b8', wood: '#8fa872', deep: '#6d8f66', bloom: '#a784c4', at: .85, from: 34, to: 74, trees: [['#7f9a58', '#c9cf7c'], ['#8a8f52', '#d3c776']], firs: .3, size: 2.4, thick: .5 },
  amber: { low: '#f0d08a', mid: '#eec27c', high: '#e9a873', wood: '#b9b866', deep: '#93a05a', bloom: '#dd8a62', at: .6, from: 18, to: 60, trees: [['#8fa050', '#dcd27a'], ['#a7a24a', '#ecd98a'], ['#c98a42', '#f3cd80']], firs: 0, size: 2.8, thick: .55 },
}
/** Whose paper this is. The lands' washes run on inwards over the rim, under the edge of the valley's round sheet, so that no white is left between them. */
const RIM = 330
function share(x: number, z: number, id: LandId, w: LandWeights) { const R = Math.hypot(x, z), k = R < RIM ? RIM / (R || 1) : 1; return landAt(x * k, z * k, w)[id] * smooth(196, 210, R) }
const bounds = (id: LandId) => { const w = {} as LandWeights; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let z = -WIDE_HALF; z <= WIDE_HALF; z += 8) for (let x = -WIDE_HALF; x <= WIDE_HALF; x += 8) { if (share(x, z, id, w) > .06) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z) } } return { x0: a, z0: c, w: b - a, h: d - c } }

function* paintLand(id: Exclude<LandId, 'valley'>, s: Sheet): Generator<void, HTMLCanvasElement> {
  const K = LOOK[id], cv = document.createElement('canvas'); cv.width = Math.round(s.w * PX); cv.height = Math.round(s.h * PX); const g = cv.getContext('2d')!, r = rng(4000 + id.length * 77 + id.charCodeAt(0)), lw = {} as LandWeights
  const nx = Math.ceil(s.w / CELL) + 1, nz = Math.ceil(s.h / CELL) + 1, f = () => new Float32Array(nx * nz), He = f(), Fo = f(), Sh = f(), Sl = f(), We = f(), Wa = f()
  for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) { const x = s.x0 + i * CELL, z = s.z0 + j * CELL, k = j * nx + i; We[k] = share(x, z, id, lw); if (We[k] < .02) { Wa[k] = 1; continue } const n = normalAt(x, z, 3), q = waterAt(x, z), sea = z > shoreZ(x) - 30; He[k] = heightAt(x, z); Fo[k] = forestIn(x, z); Sh[k] = n[0] * -.62 + n[2] * -.62 + n[1] * .48; Sl[k] = 1 - n[1]; Wa[k] = Math.min(1, sea ? He[k] + .15 : q > -99 ? He[k] - q : 1) } if (j % 6 === 5) yield }
  { const t = Wa.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; Wa[k] = (t[k] * 4 + (t[k - 1] + t[k + 1] + t[k - nx] + t[k + nx]) * 2 + t[k - nx - 1] + t[k - nx + 1] + t[k + nx - 1] + t[k + nx + 1]) / 16 } } // banks without corners
  const at = (F: Float32Array, x: number, z: number) => { const u = clamp((x - s.x0) / CELL, 0, nx - 1.001), v = clamp((z - s.z0) / CELL, 0, nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i; return (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + nx] * (1 - a) + F[k + nx + 1] * a) * b }
  const here = (x: number, z: number) => at(We, x, z) > .5, dry = (x: number, z: number) => at(Wa, x, z) > .3
  // ---- washes
  const R = 1.3, W = Math.round(s.w * R), H = Math.round(s.h * R), wc = document.createElement('canvas'); wc.width = W; wc.height = H; const wg = wc.getContext('2d')!, im = wg.createImageData(W, H), d = im.data
  const C = Object.fromEntries(Object.entries({ low: K.low, mid: K.mid, high: K.high, wood: K.wood, deep: K.deep, bloom: K.bloom, shade: id === 'amber' ? '#b07fa8' : '#7f7fbd', lake: '#6fc0cb', dark: '#2f8fac', shoal: '#b9e0cf', sand: '#f1e3b4', light: '#fbf8ea', ice: '#d3e8f0' }).map(([k, v]) => [k, hex(v)])) as Record<string, number[]>, c = [0, 0, 0], tk = [0, 0, 0]
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = s.x0 + i / R, z = s.z0 + j / R, q = (j * W + i) * 4, we = at(We, x, z); if (we < .03) continue
      const big = fbm(x * .03 + 7, z * .03, 2), fine = noise(x * .16, z * .16), gran = noise(i * .9, j * .9), a = smooth(.3, .36, we + (big - .5) * .5 + (fine - .5) * .1), h = at(He, x, z), wa = at(Wa, x, z); if (a <= 0) continue
      c[0] = C.low[0]; c[1] = C.low[1]; c[2] = C.low[2]
      if (wa < 0) { const dp = clamp(-wa / 6, 0, 1); mix(c, C.shoal, 1); mix(c, C.lake, smooth(0, .22, dp + (big - .5) * .2)); mix(c, C.dark, smooth(.3, 1.1, dp + (big - .5) * .7)); mix(c, C.dark, smooth(.6, 0, -wa) * .45); if (id === 'whitecap') mix(c, C.ice, .65) }
      else {
        mix(c, C.mid, smooth(K.from, (K.from + K.to) / 2, h + (big - .5) * 14)); mix(c, C.high, smooth((K.from + K.to) / 2, K.to, h + (big - .5) * 14))
        mix(c, C.bloom, K.at * smooth(.5, .66, fbm(x * .022 + 60, z * .022 + 9, 3)))
        if (id === 'saltings') { mix(c, C.sand, smooth(2.2, .6, h + (fine - .5)) * .9); if (x > 250 && z > 330) mix(c, C.sand, .85) }
        const wd = at(Fo, x, z) + (big - .5) * .35; mix(c, C.wood, smooth(.22, .5, wd) * .72); mix(c, C.deep, smooth(.5, .95, wd) * .55); mix(c, C.deep, smooth(.14, 0, Math.abs(wd - .3)) * .3)
        const l = at(Sh, x, z); for (let t = 0; t < 3; t++) tk[t] = c[t] * C.shade[t] / 255 + (t === 2 ? 20 : 0); mix(c, tk, clamp((.44 - l) * 1.5, 0, .75)); mix(c, C.light, clamp((l - .55) * .9, 0, .4))
        if (id === 'amber') { const b = Math.sin(h * .9 + fine * 2); mix(c, C.bloom, clamp((at(Sl, x, z) - .12) * 4, 0, 1) * (b > 0 ? .7 : .25)) } // rock in bands
      }
      const e = smooth(.12, 0, Math.abs(we + (big - .5) * .5 + (fine - .5) * .1 - .37)) * (wa < 0 ? 0 : .16), m = .93 + (gran - .5) * .09 + (big - .5) * .2 + .05 - e; d[q] = c[0] * m; d[q + 1] = c[1] * m; d[q + 2] = c[2] * m; d[q + 3] = a * 255
    }
    if (j % 8 === 7) yield
  }
  wg.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(wc, 0, 0, cv.width, cv.height); yield
  const X = (x: number) => (x - s.x0) * PX, Z = (z: number) => (z - s.z0) * PX, { line, blobTree, pine, peak } = brushes(g, r, X, Z, PX); g.lineCap = g.lineJoin = 'round'
  // ---- where water meets land, by marching squares
  const iso = (F: Float32Array, lv: number, wd: number, al: number, col = INK) => { g.strokeStyle = col; g.lineWidth = wd; g.globalAlpha = al; g.beginPath(); const e: number[] = []
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i, A = F[k] - lv, B = F[k + 1] - lv, D = F[k + nx + 1] - lv, E = F[k + nx] - lv; if (A > 0 === B > 0 && D > 0 === E > 0 && A > 0 === D > 0 || We[k] < .42) continue; const x = s.x0 + i * CELL, z = s.z0 + j * CELL, t = (p: number, q: number) => clamp(p / (p - q), .15, .85) * CELL; e.length = 0
      if (A > 0 !== B > 0) e.push(x + t(A, B), z); if (B > 0 !== D > 0) e.push(x + CELL, z + t(B, D)); if (D > 0 !== E > 0) e.push(x + t(E, D), z + CELL); if (E > 0 !== A > 0) e.push(x, z + t(A, E)); if (e.length >= 4) { g.moveTo(X(e[0]), Z(e[1])); g.lineTo(X(e[2]), Z(e[3])) } }
    g.stroke(); g.globalAlpha = 1 }
  iso(Wa, 0, 5, .16, '#2f8fac'); iso(Wa, 0, 1.9, .9); yield
  if (s.z0 + s.h > 470) for (const [o, al] of [[14, .45], [30, .32], [52, .2]]) { const p: V2[] = []; for (let x = s.x0; x < s.x0 + s.w; x += 5) { const z = shoreZ(x) + o + noise(x * .05, o) * 5; if (here(x, z) && noise(x * .06 + o, 4) > .36) p.push([x, z]); else { if (p.length > 2) line(p, 1.2, al); p.length = 0 } } if (p.length > 2) line(p, 1.2, al) }
  // ripples along running and standing water
  for (const t of STREAMS) { const q = curve(t.pts); for (let k = 0; k < q.length / 5; k++) { const i = Math.floor(r() * (q.length - 6)), o = (r() - .5) * t.w * 1.1; if (here(...q[i])) line(q.slice(i, i + 4).map(p => [p[0] + o, p[1] + o * .4] as V2), 1.1, .42) } }
  for (const q of POOLS) if (here(q.x, q.z)) for (let k = 0; k < 7; k++) { const x = q.x + (r() - .5) * q.rx, z = q.z + (r() - .5) * q.rz, w = 1.6 + r() * 2; q.ice ? line([[x - w * 2, z - w], [x, z], [x + w, z + w * 1.6]], 1.1, .4, '#4a6fa8') : line([[x - w, z], [x - w * .5, z - .8], [x, z], [x + w * .5, z - .8], [x + w, z]], 1.2, .5) }
  yield
  // ---- hachures down the slopes
  for (let z = s.z0; z < s.z0 + s.h; z += 6) { for (let x = s.x0; x < s.x0 + s.w; x += 6) { const a = x + r() * 6, b = z + r() * 6, sl = at(Sl, a, b); if (sl < .07 || !here(a, b) || at(Fo, a, b) > .5 || !dry(a, b)) continue; const n = normalAt(a, b, 2), l = Math.hypot(n[0], n[2]) || 1, L = clamp(sl * 16, 1.8, 7), cnt = sl > .3 ? 3 : 2; for (let k = 0; k < cnt; k++) { const o = (k - (cnt - 1) / 2) * 1.7, X0 = a - n[2] / l * o, Z0 = b + n[0] / l * o; line([[X0, Z0], [X0 + n[0] / l * L * (.8 + r() * .4), Z0 + n[2] / l * L * (.8 + r() * .4)]], 1.1, clamp(.25 + sl, .3, .65)) } } if ((z - s.z0) / 6 % 8 < 1) yield }
  // ---- what belongs to one land only
  if (id === 'saltings') {
    const cl = CHALK.filter((_, i) => i % 2 === 0); g.globalAlpha = .9; g.strokeStyle = '#fdfbf0'; g.lineWidth = 7 * PX; g.beginPath(); cl.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1] + 2)) : g.moveTo(X(p[0]), Z(p[1] + 2))); g.stroke(); line(cl, 2.2, .95); line(cl.map((p): V2 => [p[0], p[1] + 5.5]), 1.3, .7); for (const p of cl) if (r() < .85) line([[p[0], p[1] + .4], [p[0] + r() - .5, p[1] + 2 + r() * 3]], 1.1, .5)
    for (let z = 340; z < 430; z += 4.5) for (let x = 262; x < 345; x += 5) { const v = duneForm(x, z); if (v > .82 && here(x, z) && dry(x, z)) line([[x - 3, z + 2], [x, z - .4], [x + 3.5, z - 1.6]], 1.5, .6, '#a8763c') }
    for (let k = 0; k < 340; k++) { const x = s.x0 + r() * s.w, z = 300 + r() * 170, h = heightAt(x, z); if (!here(x, z) || h < .4 || h > 6 || !dry(x, z)) continue; for (let i = 0; i < 3; i++) line([[x + i * 1.1, z], [x + i * 1.1 + (i - 1) * .5, z - 1.8 - r()]], 1.2, .55, '#5d7a45') }
  }
  if (id === 'drowned') for (let k = 0; k < 700; k++) { const x = s.x0 + r() * s.w, z = s.z0 + r() * s.h, wa = at(Wa, x, z); if (!here(x, z) || wa > .95 || wa < -1.2 || z > shoreZ(x) + 4 || noise(x * .05, z * .05) < .42) continue; for (let i = 0; i < 3; i++) { const t = x + i * 1.3, l = 2.4 + r() * 1.6; line([[t, z], [t + (i - 1) * .4, z - l]], 1.2, .7, '#3f6b4a'); g.globalAlpha = .9; g.fillStyle = '#8a5a34'; g.beginPath(); g.ellipse(X(t + (i - 1) * .4), Z(z - l), 1.5, 3, 0, 0, 7); g.fill(); g.globalAlpha = 1 } }
  if (id === 'heath') for (let k = 0; k < 1500; k++) { const x = s.x0 + r() * s.w, z = s.z0 + r() * s.h; if (!here(x, z) || !dry(x, z) || at(Fo, x, z) > .3 || fbm(x * .022 + 60, z * .022 + 9, 3) < .5) continue; for (let i = 0; i < 3; i++) { g.globalAlpha = .85; g.fillStyle = ['#8a5fb4', '#a87cc8', '#6d4a94'][i]; g.beginPath(); g.arc(X(x + r() * 3), Z(z + r() * 2), 1.7 + r(), 0, 7); g.fill() } g.globalAlpha = 1 }
  if (id === 'whitecap') for (let k = 0; k < 420; k++) { const x = s.x0 + r() * s.w, z = s.z0 + r() * s.h; if (!here(x, z) || !dry(x, z) || at(Fo, x, z) > .25 || at(Sl, x, z) > .14) continue; const w = 2.5 + r() * 4; line([[x - w, z], [x - w * .2, z - w * .22], [x + w, z - .2]], 1.2, .38, '#4a6fa8') }
  if (id === 'amber') for (let k = 0; k < 900; k++) { const x = s.x0 + r() * s.w, z = s.z0 + r() * s.h; if (!here(x, z) || !dry(x, z) || at(Fo, x, z) > .3 || at(Sl, x, z) > .12) continue; for (let i = 0; i < 3; i++) line([[x + i, z], [x + i + (i - 1) * .7, z - 1.6 - r() * .8]], 1.3, .6, i % 2 ? '#a5682c' : '#c98a2e') }
  yield
  // ---- what stands up, back to front
  const roads = roadCurves.map(q => curve(q.filter((_, i) => i % 3 === 0 || i === q.length - 1), 1.2)), cells = new Set<number>(), key = (x: number, z: number) => Math.round(x / 5) * 1000 + Math.round(z / 5); for (const q of roads) for (const [x, z] of q) for (const a of [-5, 0, 5]) for (const b of [-5, 0, 5]) cells.add(key(x + a, z + b))
  const up: { z: number; f: () => void }[] = [], step = 4.4 + K.size * 1.05, near = (x: number, z: number, m: number) => SITES.some(p => Math.hypot(p.x - x, p.z - 3 - z) < m + p.flat * .5)
  for (let z = s.z0; z < s.z0 + s.h; z += step) for (let x = s.x0; x < s.x0 + s.w; x += step) { const a = x + (r() - .5) * step * .8, b = z + (r() - .5) * step * .7, wd = at(Fo, a, b); if (!here(a, b) || !dry(a, b) || wd < (.16 + r() * .5) / K.thick || cells.has(key(a, b)) || near(a, b, 9)) continue; const z1 = K.size * (.8 + r() * .5), t = K.trees[r() * K.trees.length | 0], fir = r() < K.firs; up.push({ z: b, f: () => fir ? pine(a, b, z1, t[0]) : blobTree(a, b, z1, t[0], t[1]) }) }
  for (let z = -WIDE_HALF; z <= WIDE_HALF + 8; z += 19) for (let x = -WIDE_HALF; x <= WIDE_HALF; x += 27) { const a = x + (r() - .5) * 12, b = z + (r() - .5) * 8; if (a < s.x0 || a > s.x0 + s.w || b < s.z0 || b > s.z0 + s.h || !here(a, b)) continue; const h = heightAt(a, b), n = at(Sl, a, b), R = Math.hypot(a, b); if (R > 226 && R < 286 ? !cells.has(key(a, b)) && dry(a, b) && h > 14 && r() < .8 : id === 'whitecap' ? h > 92 && n > .12 : h > 100 && n > .2) up.push({ z: b, f: () => peak(a, b, 15 + r() * 14) }) }
  up.sort((a, b) => a.z - b.z); for (let i = 0; i < up.length; i++) { up[i].f(); if (i % 30 === 29) yield }
  // ---- roads, stitched on
  for (const q of roads) { let run: V2[] = []; const sew = () => { if (run.length > 3) { g.globalAlpha = .8; g.strokeStyle = '#f3efd9'; g.lineWidth = 8; g.beginPath(); run.forEach((v, i) => i ? g.lineTo(X(v[0]), Z(v[1])) : g.moveTo(X(v[0]), Z(v[1]))); g.stroke(); for (let i = 0; i + 2 < run.length; i += 4) line(run.slice(i, i + 3), 2.4, .9, '#9a4a2c', .2) } run = [] }; for (const v of q) if (at(We, v[0], v[1]) > .36) run.push(v); else sew(); sew() }
  yield
  return cv
}

// ------------------------------------------------------------------ one at a time, when first seen
const list: Sheet[] = [], work = new Map<Sheet, Generator<void, HTMLCanvasElement>>(); let looked = -1, valley: Sheet | null = null
/** The valley's painting, once it is dry (map.ts). */
export function valleySheet(tex: HTMLCanvasElement) { valley = { land: 'valley', x0: -HALF, z0: -HALF, w: HALF * 2, h: HALF * 2, tex, ready: true }; list.unshift(valley) }
export const sheets = (): readonly Sheet[] => list
/** Which lands has the player set foot in? Asked only when the fog has moved. */
function look() {
  if (looked === state.rev) return; looked = state.rev; const open = new Set(list.map(s => s.land)); if (open.size > 6) return; const w = {} as LandWeights
  for (let j = 0; j < FOG; j += 3) for (let i = 0; i < FOG; i += 3) { if (!state.fog[j * FOG + i]) continue; const x = i * 4 + 2 - FOG_HALF, z = j * 4 + 2 - FOG_HALF; if (Math.hypot(x, z) < 262) continue; landAt(x, z, w); for (const l of LANDS) if (l.id !== 'valley' && w[l.id] > .4 && !open.has(l.id)) { open.add(l.id); const s: Sheet = { land: l.id, ...bounds(l.id), tex: null, ready: false }; list.push(s); work.set(s, paintLand(l.id, s)) } }
}
/** A slice of painting; `ms` is what it may cost. True when a sheet has just dried. */
export function paintWide(ms: number) {
  if (!WIDE || !wideReady()) return false; look(); const [s] = work.keys(); if (!s) return false
  const t0 = performance.now(), it = work.get(s)!; do { const n = it.next(); if (n.done) { s.tex = n.value; s.ready = true; work.delete(s); return true } } while (performance.now() - t0 < ms); return false
}
/** For tools: all of it, now. */
export function paintAll() { for (const l of LANDS) if (l.id !== 'valley' && !list.some(s => s.land === l.id)) { const s: Sheet = { land: l.id, ...bounds(l.id), tex: null, ready: false }; list.push(s); work.set(s, paintLand(l.id, s)) } while (work.size) paintWide(1e9) }
