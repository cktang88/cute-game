/** The big map beyond the rim: six lands that are white paper until somebody has walked there. The painting here is a plain wash with roads and water; explore's painted sheets go on top of it as they are made. */
import { WIDE, WIDE_HALF, WIDE_SIZE, LANDS, landAt, type LandId, type LandWeights } from '../world/lands.ts'
import { heightAt, noise } from '../world/layout.ts'
import { FogChanges } from '../explore/fog.ts'
import { sheets } from '../explore/mapwide.ts'
import { FOG, fogCell, state } from '../explore/state.ts'
import { POOLS, roadCurves, shoreZ, SITES, STREAMS } from '../world/wide/plan.ts'
import { curve, type V2 } from '../world/maths.ts'
import { el } from './dom.ts'

/** Half the side of the big map, in metres. */
export const MAP_HALF = WIDE ? WIDE_HALF : 256
const W = 1536, PX = W / WIDE_SIZE, X = (v: number) => (v + WIDE_HALF) * PX, INK = '#1d3b3a'
const WASH: Record<LandId, [number, number, number]> = { valley: [201, 220, 172], saltings: [222, 220, 170], drowned: [160, 190, 168], elderwood: [134, 178, 136], whitecap: [232, 240, 243], heath: [198, 176, 211], amber: [236, 190, 128] }
let art: HTMLCanvasElement | null = null, rev = -1, dry = 0; const shown = el('canvas'); shown.className = 'map-wide'; shown.width = shown.height = W
export const seenAt = (x: number, z: number) => !!state.fog[fogCell(z) * FOG + fogCell(x)]

function paint() {
  const N = 384, low = el('canvas'), c = el('canvas'); low.width = low.height = N; c.width = c.height = W; const lg = low.getContext('2d')!, im = lg.createImageData(N, N), d = im.data, w = {} as LandWeights, st = WIDE_SIZE / N, H = new Float32Array(N * N)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = heightAt((i + .5) * st - WIDE_HALF, (j + .5) * st - WIDE_HALF)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + .5) * st - WIDE_HALF, z = (j + .5) * st - WIDE_HALF, k = j * N + i, q = k * 4; landAt(x, z, w); let r = 0, g = 0, b = 0, s = 0; for (const l of LANDS) { const v = w[l.id] || 0; s += v; r += WASH[l.id][0] * v; g += WASH[l.id][1] * v; b += WASH[l.id][2] * v } s ||= 1
    // light from the north-west, in three washes rather than a gradient
    const e = (H[j * N + Math.min(N - 1, i + 1)] - H[j * N + Math.max(0, i - 1)] + H[Math.min(N - 1, j + 1) * N + i] - H[Math.max(0, j - 1) * N + i]) / (st * 2) + (noise(x * .09, z * .09) - .5) * .3, sh = e > .75 ? .62 : e > .3 ? .8 : e < -.4 ? 1.08 : 1, sea = z > shoreZ(x) && H[k] < .6
    if (sea) { const t = Math.min(1, (z - shoreZ(x)) / 60); r = 150 - t * 45; g = 196 - t * 28; b = 200 - t * 14; s = 1 } const m = sea ? 1 : sh, v = (noise(x * .5, z * .5) - .5) * 10; d[q] = r / s * m + v; d[q + 1] = g / s * m + v; d[q + 2] = b / s * (m < 1 ? m * 1.08 : m) + v; d[q + 3] = 255
  }
  lg.putImageData(im, 0, 0); const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(low, 0, 0, W, W); g.lineCap = g.lineJoin = 'round'
  const line = (p: readonly V2[], wd: number, col: string, dash: number[] = []) => { g.beginPath(); g.setLineDash(dash); g.lineWidth = wd; g.strokeStyle = col; p.forEach((q, i) => i ? g.lineTo(X(q[0]), X(q[1])) : g.moveTo(X(q[0]), X(q[1]))); g.stroke(); g.setLineDash([]) }
  const shore: V2[] = []; for (let x = -WIDE_HALF; x <= WIDE_HALF; x += 8) shore.push([x, shoreZ(x)]); line(shore, 5, '#f4f3e4'); line(shore, 1.6, INK)
  for (const s of STREAMS) { const p = curve(s.pts); line(p, s.w * 2 * PX + 3, INK); line(p, s.w * 2 * PX, '#5f9fae') } for (const p of POOLS) { g.beginPath(); g.ellipse(X(p.x), X(p.z), p.rx * PX, p.rz * PX, 0, 0, 7); g.fillStyle = p.ice ? '#dcecf2' : p.hot ? '#7fd0c4' : '#5f9fae'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke() }
  for (const r of roadCurves) { line(r, 6.5, '#f4f3e4'); line(r, 2.6, '#8a5a34', [7, 6]) }
  return c
}
/** The paper with what has been seen on it, up to date with the fog. */
const changes = new FogChanges(FOG)
const mask = el('canvas'); mask.width = mask.height = FOG
const mg = mask.getContext('2d')!, im = mg.createImageData(FOG, FOG)
export function wideSheet() {
  art ??= paint(); const done = sheets().filter(s => s.ready && s.land !== 'valley')
  if (done.length > dry) { const g = art.getContext('2d')!; for (const s of done.slice(dry)) g.drawImage(s.tex!, X(s.x0), X(s.z0), s.w * PX, s.h * PX); dry = done.length; rev = -1 } // explore's painting over the wash, once it has dried
  if (rev === state.rev) return shown
  // The blur is six pixels wide. Keep ten full fog cells around the changed
  // area to include its tail. A newly painted land needs the whole wash.
  const patch = changes.read(state.fog, FOG, 10)
  const part = rev < 0 ? { x: 0, y: 0, w: FOG, h: FOG } : patch
  rev = state.rev
  if (!part) return shown
  const { x, y, w, h } = part, scale = W / FOG
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    const k = j * FOG + i
    im.data[k * 4 + 3] = state.fog[k] ? 255 : 0
  }
  mg.putImageData(im, 0, 0, x, y, w, h)
  const g = shown.getContext('2d')!
  g.save(); g.beginPath(); g.rect(x * scale, y * scale, w * scale, h * scale); g.clip()
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, W)
  g.filter = 'blur(6px)'; g.drawImage(mask, 0, 0, W, W); g.filter = 'none'
  g.globalCompositeOperation = 'source-in'; g.drawImage(art, 0, 0); g.restore()
  return shown
}
/** A place out there one has been to, in the shape of a landmark of the valley. */
export interface Spot { id: string; name: string; x: number; z: number; r: number; blurb: string; land: LandId; kind: string }
const NAME = Object.fromEntries(LANDS.map(l => [l.id, l.name])) as Record<LandId, string>, all: Spot[] = SITES.filter(s => s.kind !== 'gate').map(s => ({ id: s.id, name: s.name, x: s.x, z: s.z, r: s.flat + 4, blurb: `In ${NAME[s.land].replace(/^The /, 'the ')}.`, land: s.land, kind: s.kind }))
export const spots = () => WIDE ? all.filter(s => seenAt(s.x, s.z)) : []
export const spot = (id: string) => all.find(s => s.id === id)
/** Beside it on the road, looking at it. */
export function arrive(s: Spot) { let bx = s.x, bz = s.z + s.r, bd = 1e9; for (const c of roadCurves) for (const [x, z] of c) { const d = Math.abs(Math.hypot(x - s.x, z - s.z) - s.r * .8); if (d < bd) { bd = d; bx = x; bz = z } } return { x: bx, z: bz, yaw: Math.atan2(s.x - bx, s.z - bz) } }
const P = '#f4f3e4', TINT: Record<LandId, string> = { valley: '#1b4a45', saltings: '#2b7f95', drowned: '#3f8f86', elderwood: '#2b6a62', whitecap: '#4a6fa8', heath: '#7a5aa8', amber: '#b8561f' }
const GLYPH: Record<string, string> = {
  way: 'M22 38V12M12 15h20l5 4-5 4H12zM32 26H16l-4 3.500 4 3.500h16z', home: 'M11 24L24 12l13 12M15 22v14h18V22M21 36v-8h6v8', work: 'M24 16a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM24 10v6M24 32v6M10 24h6M32 24h6M14 14l4.300 4.300M29.700 29.700L34 34M34 14l-4.300 4.300M18.300 29.700L14 34',
  sight: 'M10 25q14-15 28 0-14 13-28 0zM24 20a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', ruin: 'M12 37V22a12 12 0 0 1 24 0v15M19 37V23a5 5 0 0 1 10 0v14M9 37h30', play: 'M24 10l10 11-10 12-10-12zM24 10v23M14 21h20M24 33q5 3 0 6',
  beast: 'M24 25q-8 5-7 10 7-2 14 0 1-5-7-10zM15 22v.1M21 16v.1M27 16v.1M33 22v.1', find: 'M24 11l3.500 9 9.500.6-7.400 6 2.500 9.400-8.100-5.200-8.100 5.200 2.500-9.400-7.400-6 9.500-.6z',
}
/** A round badge in the land's ink, with what kind of place it is. */
export const spotIcon = (s: Spot) => `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="${TINT[s.land]}" stroke="${P}" stroke-width="2"/><path d="${GLYPH[s.kind] ?? GLYPH.find}" fill="none" stroke="${P}" stroke-width="${s.kind === 'beast' ? 5 : 2.6}" stroke-linecap="round" stroke-linejoin="round"/></svg>`
