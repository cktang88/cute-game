/** Snow Cross, where the runs end: five red cabins under snow, the hut with the ski rack, a baker's hatch, lamps along the blue run for the evening, and a snow person whom somebody left half done. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { glows } from '../../explore/fx.ts'
import { Batch, type P3 } from '../../explore/kit.ts'
import { uber } from '../../explore/material.ts'
import { clearGround } from '../flora/api.ts'
import { canGo, heightAt } from '../layout.ts'
import { smooth } from '../maths.ts'
import { roadDist, wideReady } from './ground.ts'
import { CHAIR, runAt, runCurves, RUNS, tarnAt } from './plan.ts'

/** x, z, what the front looks at, width, depth, wall height */
interface House { x: number; z: number; to: [number, number]; w: number; d: number; h: number; kind?: 'hut' | 'bakery'; red: string }
export const HOUSES: House[] = [
  { x: -67, z: -414, to: [-60, -430], w: 6.4, d: 4.8, h: 2.7, kind: 'hut', red: '#7a4a2e' }, { x: -21, z: -415, to: [-34, -424], w: 5.6, d: 4.8, h: 2.7, kind: 'bakery', red: '#a8322a' },
  { x: -10, z: -421, to: [-24, -432], w: 5.2, d: 4.4, h: 2.5, red: '#9c2e28' }, { x: -9, z: -393, to: [-19, -403], w: 6.2, d: 4.8, h: 2.9, red: '#ab3a2c' }, { x: -61, z: -391, to: [-50, -401], w: 5.6, d: 4.6, h: 2.6, red: '#962b27' }, { x: 7, z: -424, to: [12, -442], w: 5.4, d: 4.6, h: 2.6, red: '#a4352b' },
]
export const RACK = { x: -62, z: -412 }, MAN = { x: -36, z: -411.5 }
export const LAMPS: P3[] = []
const S = { bun: -1, buns: 0, /** how far the snow person had got before one could roll them oneself */ man: 0, knocks: 0 }, SMOKE: P3[] = []
let gl: ReturnType<typeof glows> | null = null, smoke: ReturnType<typeof glows> | null = null
const SNOW = '#e6ecf4'
function house(b: Batch, o: House, y: number) {
  const { w, d, h } = o, X = w / 2, Z = d / 2, EAVE = 0.62, PEAK = h + X * 0.98, hut = o.kind === 'hut', roofY = (x: number) => PEAK - Math.abs(x) * 0.98
  b.push(o.x, y, o.z, Math.atan2(o.to[0] - o.x, o.to[1] - o.z))
  b.use('stone', '#7d7f86', { v: 0.1 }); b.box(w + 0.24, 1.9, d + 0.24, 0, -0.78, 0, 0, 0, 0, 0.06, 0.02)
  // walls: boards with battens, and the gable in front
  b.use('wood', o.red, { v: 0.07 }); const boards = (len: number, top: (u: number) => number, put: (u: number) => [number, number, number]) => { const n = Math.round(len / 0.3); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * len - len / 2, t = top(u), [x, z, r] = put(u); b.box(len / n - 0.012, t - 0.15, 0.12, x, 0.15 + (t - 0.15) / 2, z, r, 0, 0, 0.012); if (i) { const e = u - len / n / 2, [x1, z1] = put(e), q = top(e), s = Math.sin(r) * 0.075, c = Math.cos(r) * 0.075; b.box(0.055, q - 0.15, 0.05, x1 + s, 0.15 + (q - 0.15) / 2, z1 + c, r, 0, 0, 0.008) } } }
  boards(w, u => roofY(u) - 0.12, u => [u, Z - 0.06, 0]); boards(w, u => roofY(u) - 0.12, u => [-u, -Z + 0.06, Math.PI]); boards(d, () => h + 0.02, u => [X - 0.06, -u, Math.PI / 2]); boards(d, () => h + 0.02, u => [-X + 0.06, u, -Math.PI / 2])
  b.use('wood', '#f0ece2', { v: 0.03 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.2, h + 0.12, 0.2, sx * (X - 0.02), h / 2 + 0.1, sz * (Z - 0.02), 0, 0, 0, 0.015)
  for (const sz of [-1, 1]) for (const s of [-1, 1]) b.beam([s * (X + EAVE), roofY(X + EAVE) + 0.02, sz * (Z + EAVE)], [0, PEAK + 0.02, sz * (Z + EAVE)], 0.07, 0.26)
  // roof, and the snow on it: thicker below, rounded over the edge
  b.use('wood', '#4b4547', { v: 0.04 }); for (const s of [-1, 1]) b.beam([s * (X + EAVE) / 2, roofY((X + EAVE) / 2) + 0.05, -Z - EAVE], [s * (X + EAVE) / 2, roofY((X + EAVE) / 2) + 0.05, Z + EAVE], (X + EAVE) * 1.4, 0.09, 0.01, -s * 0.775)
  b.use('plain', SNOW, { v: 0, rough: 0.92 }); { const NX = 22, NZ = 16, L = Z + EAVE + 0.1, at = (i: number, j: number, under: boolean): P3 => { const u = i / NX * 2 - 1, v = j / NZ * 2 - 1, x = u * (X + EAVE + 0.09), z = v * L, edge = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 9)) * Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 12)), t = (0.3 + 0.1 * Math.abs(u) + 0.05 * Math.sin(z * 1.7 + o.x) + 0.04 * Math.sin(x * 2.3 + o.z)) * edge, ridge = 0.14 * Math.exp(-((u / 0.09) ** 2)); return [x, roofY(x) + 0.1 - ridge + (under ? 0 : t), z] }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) b.quad(at(i, j + 1, false), at(i + 1, j + 1, false), at(i + 1, j, false), at(i, j, false)) }
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const l = 0.12 + b.r() ** 2 * 0.5, z = (i / 16 * 2 - 1) * (Z + EAVE - 0.05) + b.r() * 0.1, x = s * (X + EAVE + 0.02), t = roofY(X + EAVE) + 0.1; b.use('plain', '#cfe2f0', { rough: 0.12, v: 0.02 }); b.tube([[x, t, z], [x, t - l * 0.5, z], [x, t - l, z]], q => 0.034 * (1 - q) + 0.003, 6, false) }
  // windows: a frame, a cross, a shelf of snow, and the light behind
  const win = (x: number, wy: number, z: number, r: number, ww = 0.86, wh = 1) => { b.push(x, wy, z, r); const seed = [2, 3, 4, 5, 7][Math.floor(b.r() * 5)] * 0.123 + 0.3; b.use('glow', seed > 0.8 ? '#e79a45' : '#f0a850', { em: 0.6, v: 0.05 }); b.quad([-ww / 2, -wh / 2, 0.03], [ww / 2, -wh / 2, 0.03], [ww / 2, wh / 2, 0.03], [-ww / 2, wh / 2, 0.03]); b.use('cloth', '#f3e3c2', { v: 0.03 }); for (const s of [-1, 1]) b.quad([s * ww * 0.5 - (s > 0 ? ww * 0.17 : 0), -wh / 2, 0.036], [s * ww * 0.5 + (s > 0 ? 0 : ww * 0.17), -wh / 2, 0.036], [s * ww * 0.5 + (s > 0 ? 0 : ww * 0.24), wh / 2, 0.036], [s * ww * 0.5 - (s > 0 ? ww * 0.24 : 0), wh / 2, 0.036]); b.use('wood', '#f4f0e6', { v: 0.02 }); for (const s of [-1, 1]) { b.box(0.11, wh + 0.22, 0.09, s * (ww / 2 + 0.03), 0, 0.05, 0, 0, 0, 0.012); b.box(ww + 0.28, 0.11, 0.1, 0, s * (wh / 2 + 0.04), 0.055, 0, 0, 0, 0.012) } b.box(0.045, wh, 0.05, 0, 0, 0.05); b.box(ww, 0.045, 0.05, 0, wh * 0.12, 0.05); b.use('plain', SNOW, { v: 0, rough: 0.92 }); b.blob(ww * 0.6, 0.085, 0.1, 0, -wh / 2 + 0.09, 0.12, { d: 2, amp: 0.05 }); b.pop() }
  const door = o.kind === 'bakery' ? X - 0.95 : o.kind === 'hut' ? -0.9 : -X + 1.15; b.use('wood', hut ? '#2f5d57' : '#2d4a58', { v: 0.04 }); for (let i = 0; i < 4; i++) b.box(0.225, 1.95, 0.08, door + (i - 1.5) * 0.23, 1.17, Z + 0.05, 0, 0, 0, 0.01); b.use('wood', '#f4f0e6', { v: 0.02 }); for (const s of [-1, 1]) b.box(0.12, 2.12, 0.12, door + s * 0.53, 1.2, Z + 0.06); b.box(1.24, 0.13, 0.14, door, 2.25, Z + 0.06); b.use('metal', '#b98a3e', { rough: 0.35 }); b.ball(0.05, door + 0.33, 1.12, Z + 0.14)
  b.use('stone', '#8d8f95', { v: 0.06 }); b.box(1.5, 0.3, 0.8, door, 0, Z + 0.45, 0, 0, 0, 0.04); b.use('wood', '#c9a878'); b.box(0.85, 0.03, 0.45, door, 0.165, Z + 0.45)
  win(0, h + X * 0.42, Z + 0.0, 0, 0.62, 0.62); win(0, h + X * 0.3, -Z, Math.PI, 0.7, 0.7); for (const s of [-1, 1]) for (const q of d > 4.7 ? [-1.1, 1.1] : [0]) win(s * X, 1.5, q, s * Math.PI / 2)
  if (o.kind === 'bakery') { // the hatch: open to the light of the oven, a shelf before it, an awning with its own snow
    b.use('glow', '#ffb765', { em: 0.75, v: 0 }); b.box(1.9, 0.95, 0.03, -0.75, 1.62, Z + 0.015); b.use('wood', '#f4f0e6', { v: 0.02 }); for (const s of [-1, 1]) { b.box(0.13, 1.2, 0.12, -0.75 + s, 1.62, Z + 0.06); b.box(2.2, 0.12, 0.12, -0.75, 1.62 + s * 0.52, Z + 0.06) } b.use('wood', '#b98957', { v: 0.05 }); b.box(2.2, 0.08, 0.5, -0.75, 1.1, Z + 0.32); for (const s of [-1, 1]) b.beam([-0.75 + s * 0.85, 0.72, Z + 0.06], [-0.75 + s * 0.85, 1.06, Z + 0.5], 0.06, 0.06)
    for (let i = 0; i < 8; i++) { b.use('cloth', i % 2 ? '#efe6d2' : '#c4473a', { v: 0.02 }); b.beam([-1.84 + i * 0.31, 2.62, Z + 0.02], [-1.84 + i * 0.31, 2.28, Z + 0.95], 0.3, 0.03, 0.005) } b.use('plain', SNOW, { v: 0, rough: 0.92 }); b.push(-0.75, 2.58, Z + 0.4, 0, 0.34); b.blob(1.25, 0.12, 0.42, 0, 0, 0, { d: 3, amp: 0.05 }); b.pop()
    b.use('plain', '#b8743a', { v: 0.09, rough: 0.6 }); for (let i = 0; i < 6; i++) { b.push(-1.5 + i * 0.29, 1.2, Z + 0.32 + (i % 2) * 0.08); for (let k = 0; k < 2; k++) b.tube(Array.from({ length: 13 }, (_, j) => [Math.cos(j / 12 * 6.283) * 0.075 * (1 - k * 0.5), k * 0.03, Math.sin(j / 12 * 6.283) * 0.075 * (1 - k * 0.5)] as P3), 0.033, 6, false); b.pop() }
  } else if (!hut) { win(X - 1.55, 1.5, Z, 0, 1.15, 1); }
  else { win(X - 1.35, 1.5, Z, 0, 1.2, 1); b.use('wood', '#f0ece2', { v: 0.02 }); b.box(2.1, 0.5, 0.06, 0, h + 0.18, Z + 0.09, 0, 0, 0, 0.02); for (const s of [-1, 1]) { b.use('wood', '#c0392e', { v: 0.02 }); b.beam([-s * 0.62, h + 0.02, Z + 0.14], [s * 0.62, h + 0.34, Z + 0.14], 0.03, 0.075) } } // two crossed skis, and no word needed
  { const cx = X * 0.42, cz = -Z * 0.35, ct = PEAK + 0.55; b.use('stone', '#8b6a5c', { v: 0.12 }); for (let i = 0; i < 9; i++) b.box(0.72, 0.21, 0.72, cx, ct - 1.75 + i * 0.215, cz, 0, 0, 0, 0.03, 0.012); b.use('plain', SNOW, { v: 0, rough: 0.92 }); b.blob(0.42, 0.13, 0.42, cx, ct + 0.22, cz, { d: 2, amp: 0.06 }); const e = b.m.elements; SMOKE.push([e[0] * cx + e[8] * cz + e[12], y + ct + 0.4, e[2] * cx + e[10] * cz + e[14]]) }
  // firewood under the eaves, and snow that slid off the roof
  b.use('bark', '#7b5b45', { v: 0.12 }); for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) b.push(X + 0.34, 0.27 + r * 0.17, -Z + 0.35 + i * 0.18 + (r % 2) * 0.08, 0, 0, Math.PI / 2).cyl(0.082, 0.082, 0.42, 0, -0.21, 0, 7).pop()
  b.use('plain', SNOW, { v: 0, rough: 0.92 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.blob(0.6 + b.r() * 0.3, 0.3 + b.r() * 0.14, 0.95, s * (X + 1.0), 0, -Z + 0.5 + i * (d - 1) / 3, { d: 2, amp: 0.1 }); b.pop()
}
function lampPost(b: Batch, x: number, z: number, yaw: number) {
  const y = heightAt(x, z); b.push(x, y, z, yaw); b.use('wood', '#5d4636', { v: 0.05 }); b.tube([[0, -0.6, 0], [0, 2.5, 0]], 0.075, 8); b.beam([0, 2.35, 0], [0, 2.62, 0.62], 0.07, 0.08); b.use('metal', '#2f343b', { rough: 0.45 }); b.beam([0, 2.58, 0.55], [0, 2.4, 0.55], 0.02, 0.02); b.lathe([[0.17, 2.36], [0.13, 2.42], [0, 2.46]], 0, 0, 0.55, 10); b.lathe([[0, 1.98], [0.1, 1.98], [0.1, 2.02], [0, 2.02]], 0, 0, 0.55, 10); b.use('glow', '#ffc061', { em: 0.9, v: 0 }); b.lathe([[0.085, 2.02], [0.13, 2.2], [0.12, 2.36]], 0, 0, 0.55, 10); b.use('plain', SNOW, { v: 0, rough: 0.92 }); b.blob(0.18, 0.08, 0.18, 0, 2.46, 0.55, { d: 1, amp: 0.05 }); b.blob(0.4, 0.17, 0.4, 0, 0, 0, { d: 2, amp: 0.1 })
  b.pop(); LAMPS.push([x + Math.sin(yaw) * 0.55, y + 2.18, z + Math.cos(yaw) * 0.55])
}
export function createHamlet(ctx: Ctx) {
  if (!wideReady() || !canGo(-29, -396)) return; const W = ctx.spaces.world; LAMPS.length = SMOKE.length = 0
  HOUSES.forEach((o, i) => { const yaw = Math.atan2(o.to[0] - o.x, o.to[1] - o.z), at = (u: number, v: number) => heightAt(o.x + u * Math.cos(yaw) + v * Math.sin(yaw), o.z - u * Math.sin(yaw) + v * Math.cos(yaw)), y = Math.max(at(0, o.d / 2 + 0.8), at(-o.w / 2, o.d / 2), at(o.w / 2, o.d / 2)) + 0.04, b = new Batch(9950 + i); house(b, o, y); const m = b.mesh(uber); m.name = 'hamlet ' + (o.kind ?? i); W.scene.add(m); W.colliders.add({ kind: 'box', x: o.x, z: o.z, hx: o.w / 2 + 0.05, hz: o.d / 2 + 0.05, yaw, y0: y - 3, y1: y + o.h + o.w * 0.5, noClimb: true }); clearGround(o.x, o.z, o.w * 0.5 + 4)
    const X = (u: number, v: number, h: number) => new THREE.Vector3(o.x + u * Math.cos(yaw) + v * Math.sin(yaw), y + h, o.z - u * Math.sin(yaw) + v * Math.cos(yaw))
    if (o.kind === 'bakery') ctx.interactables.add({ space: 'world', position: X(-0.75, o.d / 2 + 0.9, 0.9), radius: 2.1, prompt: () => S.bun === ctx.clock.day ? null : 'Take a warm bun', interact: () => { S.bun = ctx.clock.day; ctx.audio.play('pick'); ctx.ui.toast(['Cinnamon, and too hot to hold. The other paw is what it is for.', 'A bun and a small sign: "Paid for by whoever fell last." That is a good many people.', 'Cardamom today. The hatch says nothing, but it was open before you came.'][S.buns++ % 3], { kind: 'good', title: 'The hatch' }) } })
    else if (!o.kind) { const say = ['A curtain moves. Somebody inside is warm, and means to stay it.', 'From inside: "It is open." It is not, but it was kindly meant.', 'Skis by the door, two pairs, one of them very short.', 'No answer. The smoke says somebody is in.'][i % 4]; ctx.interactables.add({ space: 'world', position: X(-o.w / 2 + 1.15, o.d / 2 + 0.9, 0.9), radius: 2.5, prompt: () => 'Knock', interact: () => { S.knocks++; ctx.audio.play('place', { at: ctx.player.position, pitch: 0.8 }); ctx.ui.toast(say) } }) } })
  // lamps: round the crossing, and down the whole of the blue run at one side
  const b = new Batch(9960); for (const [x, z, tx, tz] of [[-38, -403.5, -40, -396], [-19, -407, -22, -402], [-49, -409, -46, -418], [0, -405.5, 0, -412], [-55, -400, -55, -404]] as const) if (roadDist(x, z) > 1.6) lampPost(b, x, z, Math.atan2(tx - x, tz - z)); const c = runCurves[RUNS.findIndex(r => r.id === 'blue')], half = RUNS[0].half; let run = 14
  for (let i = 1; i < c.length - 1; i++) { run += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); if (run < 25) continue; const dx = c[i + 1][0] - c[i - 1][0], dz = c[i + 1][1] - c[i - 1][1], l = Math.hypot(dx, dz); for (const s of [1, -1]) { const x = c[i][0] - dz / l * s * (half + 1.9), z = c[i][1] + dx / l * s * (half + 1.9), ux = CHAIR.top[0] - CHAIR.low[0], uz = CHAIR.top[1] - CHAIR.low[1], w = Math.abs((x - CHAIR.low[0]) * uz - (z - CHAIR.low[1]) * ux) / Math.hypot(ux, uz); if (runAt(x, z) > -1.2 || w < 4.6 || tarnAt(x, z) > -1) continue; lampPost(b, x, z, Math.atan2(c[i][0] - x, c[i][1] - z)); W.colliders.add({ kind: 'circle', x, z, r: 0.12, y0: heightAt(x, z) - 1, y1: heightAt(x, z) + 2.5, noClimb: true }); run = 0; break } }
  { const m = b.mesh(uber); m.name = 'hamlet lamps'; W.scene.add(m) }
  // the snow person beside the crossing (MAN) is put there by snowman/first.ts
  gl = glows(LAMPS.length * 2); gl.mesh.name = 'hamlet light'; smoke = glows(SMOKE.length * 7); smoke.mesh.name = 'hamlet smoke'; W.scene.add(gl.mesh, smoke.mesh)
  ctx.save.slice<typeof S>('hamlet', { save: () => S, load: d => { Object.assign(S, { bun: -1, buns: 0, man: 0, knocks: 0 }, d) } })
  dev({ group: 'Activities', label: 'Snow Cross, the hamlet', find: 'whitecap cabin bakery lamp snowman', state: () => `${LAMPS.length} lamps`, actions: { Go: c => c.player.teleport(-38, -426, 0.2) } })
}
export function updateHamlet(ctx: Ctx) {
  if (!gl || !smoke) return; const P = ctx.player.position, near = Math.hypot(P.x + 60, P.z + 500) < 380; gl.mesh.visible = smoke.mesh.visible = near; if (!near) return
  const n = smooth(0.05, 0.5, ctx.clock.night) * 0.9 + 0.1, t = ctx.time; LAMPS.forEach((p, i) => { const f = 0.94 + 0.06 * Math.sin(t * 2.1 + i * 2.7); gl!.set(i * 2, p[0], p[1], p[2], 0.9, [1, 0.72, 0.34], 0.75 * n * f); gl!.set(i * 2 + 1, p[0], p[1] - 0.6, p[2], 5.4, [1, 0.6, 0.26], 0.16 * n * f) }); gl.flush()
  SMOKE.forEach((p, i) => { for (let k = 0; k < 7; k++) { const q = (t * 0.07 + k / 7 + i * 0.31) % 1; smoke!.set(i * 7 + k, p[0] + q * 1.5 + Math.sin(t * 0.4 + k + i) * 0.25 * q, p[1] + q * 4.6, p[2] + q * 0.6, 0.6 + q * 2.2, [0.8, 0.84, 0.92], 0.1 * Math.sin(q * Math.PI) * (1.1 - 0.7 * ctx.clock.night)) } }); smoke.flush()
}
export const hamletTest = { S, LAMPS, HOUSES }
