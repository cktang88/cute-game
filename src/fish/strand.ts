/**
 * The Long Jetty, on the west shore of the Saltings. Merrin lives there under half a boat, and put the lamp out an hour early, once, seven years ago.
 * A bottle on the tide line > three panes raked out of the bright sand > the lamp at the end > a light that answers > a row out to it. Then both burn every night, and there is post.
 * To do every day besides: two rods over the only deep water, one by the reed pool, the boat, three raking places, what the tide has left, and the bottles that one can blow across.
 * Words: strandwords.ts. The boat: punt.ts.
 */
import * as THREE from 'three'
import type { Ctx, CritterRig } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { leads, type Step } from '../core/leads.ts'
import { Batch, type P3, Place, sag } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { burst, later } from '../explore/mend.ts'
import { tone } from '../explore/sound.ts'
import type { Body } from '../shop/folk.ts'
import type { Villager } from '../shop/people/types.ts'
import { LEFT, talking, tete } from '../shop/talk.ts'
import { btn, el } from '../ui/dom.ts'
import { registerPerson } from '../ui/registry.ts'
import { clearGround } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { canGo, heightAt, rng, waterAt } from '../world/layout.ts'
import { wideReady } from '../world/wide/ground.ts'
import { rodSpots } from './spots.ts'
import { AFTER, type Bit, DAYS, DUSK, FIRST, MEET, PANES, POST, REPLY, ROW, SHOWN } from './strandwords.ts'

/** The jetty runs south from the sand to the first deep water. */
export const JETTY = { x: -300, z0: 640, z1: 696, top: 1.02, half: 1.05, head: 3.1, end: 702.4 }
export const HUT = { x: -276, z: 602 }, LAMP = { x: -300, z: 701.2 }, RAFT = { x: -318, z: 739 }, MOOR = { x: -295.5, z: 692.6, yaw: 0 }
const RAKES = [{ x: -262, z: 629 }, { x: -326, z: 666 }, { x: -236, z: 640 }] as const, HARP = [392, 440, 523.3, 587.3, 659.3], PANE = ['#3f9f78', '#3f7fc0', '#e8a02c'], NAMES = ['The green pane', 'The blue pane', 'The amber pane']
export const T = { bottle: false, met: false, shown: false, panes: [false, false, false], set: false, lit: false, reply: false, told: false, day: -1, got: [] as number[], raked: [-1, -1, -1], post: 0, posted: -9, said: 0, saidDay: -1 }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), count = () => T.panes.filter(Boolean).length, look0 = V()
const dark = (c: Ctx) => c.clock.hour >= 19 || c.clock.hour < 5
const wet = (x: number, z: number) => waterAt(x, z) > heightAt(x, z) + 0.05
/** Something to look at in its own right: a glowing pane, a halo. */
let soft: THREE.CanvasTexture | null = null
/** One lamp's worth of real light for this whole shore: the jetty's, or the beach fire's while somebody is near that. Lights cost every material in the game, burning or not. */
let glim: THREE.PointLight | null = null
const berth = new THREE.Vector3()
export function lend(at: THREE.Vector3 | null, power: number) { if (!glim) return; if (at) { glim.position.copy(at); glim.parent!.worldToLocal(glim.position); glim.intensity = power } else glim.position.copy(berth) }
export const glow = (col: string, r: number) => { if (!soft) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!, f = x.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(0.25, 'rgba(255,255,255,.45)'); f.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = f; x.fillRect(0, 0, 64, 64); soft = new THREE.CanvasTexture(cv) } const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: col, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), g = new THREE.Group(); m.scale.setScalar(r * 2); g.add(m); g.userData.lod = false; m.userData.noReflect = true; return Object.assign(g, { glass: m.material }) }
/** A lantern with three panes (the fourth side is its door): iron base, posts and hat. The panes are meshes of their own. */
function lantern(q: Batch, y: number, s: number) { q.use('metal', '#3b4648', { rough: 0.5 }); q.cyl(0.34 * s, 0.3 * s, 0.07 * s, 0, y, 0, 6); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; q.beam([Math.cos(a) * 0.27 * s, y + 0.05 * s, Math.sin(a) * 0.27 * s], [Math.cos(a) * 0.27 * s, y + 0.66 * s, Math.sin(a) * 0.27 * s], 0.03 * s, 0.03 * s) } q.use('metal', '#c0503a', { rough: 0.55 }); q.lathe([[0.36 * s, 0.64 * s + y], [0.38 * s, 0.68 * s + y], [0.12 * s, 0.94 * s + y], [0.12 * s, 1.02 * s + y], [0, 1.08 * s + y]], 0, 0, 0, 6); q.use('metal', '#d0a04c', { rough: 0.3 }); q.ball(0.05 * s, 0, y + 1.12 * s, 0, 1, 1) }
const letter = (c: Ctx, title: string, text: string, then?: () => void) => { const e = el('div'); for (const l of text.split('\n')) { const p = el('p', '', l); p.style.cssText = 'font-size:1.12em;line-height:1.55;margin:4px 0 12px'; e.append(p) } e.append(btn('Put it away', () => c.ui.close('strand-letter'), 'btn main')); c.audio.play('letter'); c.ui.open({ id: 'strand-letter', title, element: e, width: 'narrow', onClose: then } as Parameters<Ctx['ui']['open']>[0]) }
function bottleMesh() { const q = new Batch(9203); q.use('plain', '#6fb99c', { rough: 0.2 }); q.push(0, 0.1, 0, 0, 1.35); q.lathe([[0, 0], [0.085, 0.01], [0.09, 0.05], [0.09, 0.22], [0.035, 0.31], [0.032, 0.4], [0, 0.4]], 0, 0, 0, 14); q.use('wood', '#c49a62'); q.cyl(0.03, 0.034, 0.08, 0, 0.38, 0, 8); q.use('cloth', '#d9443f', { v: 0 }); q.box(0.2, 0.1, 0.012, 0.1, 0.42, 0); q.pop(); const m = q.mesh(uber); m.scale.setScalar(1.5); return m }

/** The half of a boat that is a roof: lapped strakes from the gunwales up to the keel. Long axis x. */
function hull(b: Batch, L: number, W: number, y0: number, H: number, cols: string[]) {
  const N = 22, K = 8, w = (t: number) => W * (1 - Math.abs(t) ** 2.6) ** 0.62, lift = (t: number) => 0.34 * Math.abs(t) ** 3
  const P = (t: number, a: number, o = 0): P3 => [t * L * (1 - 0.05 * Math.sin(a)), y0 + lift(t) + Math.max(0, Math.sin(a)) ** 0.86 * (H - lift(t) * 0.6) * (0.55 + 0.45 * Math.min(1, w(t) / W * 1.6)) + o * Math.sin(a), Math.cos(a) * (w(t) + o)]
  for (let k = 0; k < K; k++) for (const s of [0, 1]) { b.use('wood', cols[k % cols.length], { rough: 0.75, moss: k > 5 ? 0.25 : 0.06, v: 0.05 }); const a0 = k / K * Math.PI / 2 - 0.03, a1 = (k + 1) / K * Math.PI / 2, A = (a: number) => s ? Math.PI - a : a
    for (let i = 0; i < N; i++) { const t0 = i / N * 2 - 1, t1 = (i + 1) / N * 2 - 1, p = P(t0, A(a0), 0.05), q = P(t1, A(a0), 0.05), r = P(t1, A(a1), 0), u = P(t0, A(a1), 0), uv = [i * 0.3, k * 0.3, i * 0.3 + 0.3, k * 0.3, i * 0.3 + 0.3, k * 0.3 + 0.26, i * 0.3, k * 0.3 + 0.26]; if (s) b.quad(q, p, u, r, uv); else b.quad(p, q, r, u, uv); const e = P(t0, A(a0), 0), f = P(t1, A(a0), 0); if (s) b.quad(p, q, f, e); else b.quad(q, p, e, f) } }
  b.use('wood', '#7a4a34', { rough: 0.7 }); b.tube(Array.from({ length: N + 1 }, (_, i) => { const t = i / N * 2 - 1, p = P(t, Math.PI / 2); return [p[0], p[1] + 0.03, 0] as P3 }), 0.07, 6)
  b.use('wood', '#e9dfc6', { rough: 0.7 }); for (const s of [0, Math.PI]) b.tube(Array.from({ length: N + 1 }, (_, i) => P(i / N * 1.98 - 0.99, s, 0.05)), 0.055, 6); return { w, P }
}

function hut(ctx: Ctx) {
  const p = new Place(ctx, 'strand-hut', HUT.x, HUT.z, 9200, 420, 110), b = p.b, y = Math.max(...[[0, 0], [2, 1], [-2, 1], [2, -1], [-2, -1]].map(q => p.h(q[0], q[1]))) + 0.06; clearGround(HUT.x, HUT.z, 5.4); removeShrubs(HUT.x, HUT.z, 7); p.gestures = false
  const L = 3.5, W = 1.62, H = 1.3; const { w } = hull(b, L, W, y + H, 1.38, ['#3f7f86', '#47898f', '#3a767e'])
  // walls of driftwood under the gunwale, following the boat; a red door in front, a round window on each side of it
  const N = 30, at = (i: number): [number, number] => { const t = Math.cos(i / N * Math.PI * 2), s = Math.sin(i / N * Math.PI * 2); return [t * (L - 0.5), Math.sign(s) * w(t * 0.93) * 0.86] }
  for (let i = 0; i < N; i++) { const [x0, z0] = at(i), [x1, z1] = at(i + 1), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, l = Math.hypot(x1 - x0, z1 - z0); if (mz > 0 && Math.abs(mx) < 0.5) continue; b.use('wood', ['#b9ab92', '#a89a82', '#c6b99e'][i % 3], { rough: 0.9, v: 0.1 }); const g = p.h(mx, mz); b.box(l + 0.03, y + H + 0.12 - g + 0.4, 0.09, mx, (y + H + 0.12 + g - 0.4) / 2, mz, -Math.atan2(z1 - z0, x1 - x0)) }
  { const z = w(0) * 0.86; b.use('wood', '#c8492f', { rough: 0.55 }); for (const k of [-1, 0, 1]) b.box(0.3, H + 0.06, 0.07, k * 0.305, y + H / 2, z + 0.03); b.use('metal', '#d0a04c', { rough: 0.3 }); b.ball(0.045, 0.32, y + 0.62, z + 0.11, 1, 1); b.use('wood', '#e9dfc6'); for (const s of [-1, 1]) b.box(0.09, H + 0.1, 0.13, s * 0.51, y + H / 2, z + 0.03)
    for (const x of [-1.35, 1.35]) { const wz = w(x / L) * 0.86 + 0.05; b.use('wood', '#e9dfc6'); b.push(x, y + 0.78, wz, 0, Math.PI / 2); b.lathe([[0.22, 0], [0.31, 0], [0.31, 0.07], [0.22, 0.07]], 0, 0, 0, 24); b.use('window', '#ffd58a'); b.lathe([[0.23, 0.02], [0, 0.02]], 0, 0.01, 0, 20); b.pop() }
    b.use('stone', '#cfc8b6'); b.box(1.2, 0.16, 0.6, 0, y - 0.02, z + 0.42) }
  { b.use('metal', '#4b5658', { rough: 0.6 }); b.cyl(0.11, 0.1, 0.95, -1.7, y + H + 0.85, -0.35, 10); b.cyl(0.18, 0.02, 0.16, -1.7, y + H + 1.86, -0.35, 10) } // a stove pipe
  p.wall(0, 0, L - 0.85, W * 0.86, 0, y - 1, y + 2.6); for (const s of [-1, 1]) p.solid(s * (L - 1.05), 0, 0.85, y - 1, y + 2.4)
  // a bench along the wall, a crab pot of corks, floats on a line, a barrel
  { const X = 2.5, Z = 2.15, g = p.h(X, Z); b.use('wood', '#b58a58'); b.box(1.5, 0.07, 0.42, X, g + 0.42, Z, -0.32); for (const s of [-0.55, 0.55]) b.box(0.09, 0.42, 0.36, X + s * 0.95, g + 0.2, Z + s * 0.31, -0.32); p.wall(X, Z, 0.75, 0.2, -0.32, g - 1, g + 0.44); p.seat(X, g + 0.46, Z, -0.32, 'Sit against the hut') }
  { const g = p.h(-3, 1.7); b.use('wood', '#8f6a45'); b.lathe([[0.26, 0], [0.33, 0.35], [0.27, 0.72], [0.24, 0.72], [0.24, 0.62], [0, 0.62]], -3, g, 1.7, 16); b.use('metal', '#4b5658'); for (const q of [0.14, 0.56]) b.lathe([[0.3, q], [0.325, q + 0.06]], -3, g, 1.7, 16); p.solid(-3, 1.7, 0.34, g - 1, g + 0.72) }
  { const a: P3 = [-3.3, y + 1.55, 0.7], c: P3 = [-6.1, p.h(-6.1, 2.6) + 1.7, 2.6], pts = sag(a, c, 0.25, 14); b.use('wood', '#a8957a'); b.cyl(0.06, 0.045, 2.1, c[0], c[1] - 1.75, c[2], 8); p.solo(c[0], c[2], 0.09, c[1] - 2, c[1]); b.use('cloth', '#d8c79c'); b.tube(pts, 0.012, 5, false); ['#e8553a', '#f2e3bd', '#3f8f98', '#f0b93e', '#e8553a', '#f2e3bd'].forEach((k, i) => { const q = pts[2 + i * 2]; b.use('plain', k, { rough: 0.35 }); b.ball(0.12 + (i % 3) * 0.02, q[0], q[1] - 0.13, q[2], 1, 2) }) }
  // five bottles that one can blow across, each filled to its own height
  { const X = 5.2, Z = 1.6, g = p.h(X, Z), a = -0.5; b.push(X, g, Z, a); b.use('wood', '#a8957a'); for (const s of [-1, 1]) { b.cyl(0.07, 0.055, 1.35, s * 1.5, -0.15, 0, 8); p.solo(s * 1.5, 0, 0.09, g - 1, g + 1.2) } b.box(3.3, 0.07, 0.28, 0, 0.78, 0); p.wall(0, 0, 1.5, 0.12, 0, g - 1, g + 1.1)
    HARP.forEach((f, i) => { const x = -1.16 + i * 0.58, k = ['#3f9f78', '#e8a02c', '#3f7fc0', '#7fb6a0', '#c8605a'][i]; b.use('plain', k, { rough: 0.15, v: 0.02 }); b.lathe([[0, 0], [0.12, 0], [0.13, 0.05], [0.13, 0.24], [0.05, 0.34], [0.045, 0.45], [0.06, 0.46], [0.06, 0.48], [0.035, 0.48]], x, 0.815, 0, 16); b.use('plain', '#f2e8cf', { v: 0 }); b.box(0.12, 0.05, 0.012, x, 0.93 + (4 - i) * 0.012, 0.128); let n = 0
      p.use(x, 1.2, 0.35, 0.95, 'Blow across the bottle', () => { void ctx.player.act('blow', p.world(0, 0, 0)); tone(ctx, f, 1.8, 0.3, 'hum'); tone(ctx, f * 2, 0.8, 0.06, 'hum'); if (!n++ && T.lit) tone(ctx, HARP[(i + 2) % 5], 1.6, 0.12, 'hum') }) }); b.pop() }
  p.finish(); return y
}

function jetty(ctx: Ctx) {
  const J = JETTY, p = new Place(ctx, 'strand-jetty', J.x, 668, 9210, 520, 150), b = p.b, r = rng(9211), Z = (z: number) => z - 668, g0 = heightAt(J.x, J.z0 - 9); p.gestures = false; clearGround(J.x, J.z0 - 6, 3); removeShrubs(J.x, J.z0 - 4, 6)
  // the way up from the sand, then the deck, every plank its own
  const ramp = (z: number) => z >= J.z0 ? J.top : g0 + 0.03 + (J.top - g0 - 0.03) * THREE.MathUtils.clamp((z - J.z0 + 9) / 9, 0, 1)
  p.deck(0, Z((J.z0 - 9 + J.z1) / 2), J.half, (J.z1 - J.z0 + 9) / 2, (_x, lz) => ramp(lz + (J.z0 - 9 + J.z1) / 2)); p.deck(0, Z((J.z1 + J.end) / 2), J.head, (J.end - J.z1) / 2, J.top)
  const plank = (x: number, z: number, w: number, rx = 0) => { b.use('wood', ['#b7a88e', '#a99a80', '#c2b498', '#9f917a'][Math.floor(r() * 4)], { rough: 0.9, v: 0.12 }); b.box(w + (r() - 0.5) * 0.14, 0.07, 0.25, x + (r() - 0.5) * 0.05, ramp(z) - 0.035 - r() * 0.012, Z(z), (r() - 0.5) * 0.03, rx) }
  for (let z = J.z0 - 8.85; z < J.z1; z += 0.29) plank(0, z, J.half * 2, z < J.z0 ? -(J.top - g0) / 9 : 0); for (let z = J.z1 + 0.05; z < J.end; z += 0.29) plank(0, z, J.head * 2)
  b.use('wood', '#8a7a62', { rough: 0.95 }); for (const s of [-1, 1]) { b.beam([s * 0.75, J.top - 0.17, Z(J.z0 - 1)], [s * 0.75, J.top - 0.17, Z(J.end)], 0.14, 0.2); b.beam([s * 2.6, J.top - 0.17, Z(J.z1)], [s * 2.6, J.top - 0.17, Z(J.end)], 0.14, 0.2) }
  // piles down to the bed: dark and green where the tide stands, a pale head above the deck, a rope from one to the next
  const rope = (pts: P3[]) => { b.use('cloth', '#d8c79c', { v: 0.03 }); for (let i = 0; i + 1 < pts.length; i++) b.tube(sag(pts[i], pts[i + 1], 0.12, 8), 0.022, 5, false) }
  const pile = (x: number, z: number, up = 0.86) => { const h = heightAt(J.x + x, z) - 0.5; b.use('wood', '#6f6450', { rough: 0.95, moss: 0.35 }); b.cyl(0.15, 0.13, Math.max(0.4, 0.2 - h), x, h, Z(z), 9); b.use('wood', '#b3a488', { rough: 0.9 }); b.cyl(0.13, 0.115, ramp(z) + up - Math.max(0.15, h), x, Math.max(0.15, h), Z(z), 9); return [x, ramp(z) + up - 0.12, Z(z)] as P3 }
  const sides: P3[][] = [[], []]; for (let z = J.z0 - 5; z <= J.z1 + 0.1; z += 4.72) for (const s of [0, 1]) sides[s].push(pile((s ? 1 : -1) * (J.half + 0.1), Math.min(z, J.z1)))
  const e = J.head + 0.08, L = [...sides[0], pile(-e, J.z1), pile(-e, J.end)], R = [...sides[1], pile(e, J.z1), pile(e, J.end)]; rope(L); rope(R); const mid = [L[L.length - 1], pile(-1.05, J.end + 0.08), pile(1.05, J.end + 0.08), R[R.length - 1]]; rope(mid)
  for (const q of [L, R, mid]) p.rail(q.map(v => [v[0], v[1] - 0.74, v[2]] as P3), { hop: true, h: 0.8 })
  for (const [x, z, s] of [[-0.8, 655, 0.2], [0.85, 676, 0.24]] as const) { b.use('cloth', '#e0cfa2'); for (let i = 0; i < 4; i++) b.lathe([[s - 0.02, 0], [s + 0.05, 0.03], [s, 0.07], [s - 0.05, 0.03]], x, J.top + i * 0.055, Z(z), 18) } // coils of rope
  // the lamp: a stout post, two steps up to it, and the empty lantern
  const lz = Z(LAMP.z); b.use('wood', '#8f7a5c'); b.cyl(0.16, 0.13, 1.35, 0, J.top, lz, 10); b.use('metal', '#4b5658'); b.lathe([[0.15, 0.25], [0.17, 0.27], [0.17, 0.35], [0.15, 0.37]], 0, J.top, lz, 12); b.push(0, 0, lz); lantern(b, J.top + 1.33, 1.15); b.pop(); p.solo(0, lz, 0.24, J.top - 1, J.top + 2.6)
  const panes = PANE.map((k, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.62), new THREE.MeshPhysicalMaterial({ color: k, emissive: k, emissiveIntensity: 0, roughness: 0.12, transparent: true, opacity: 0.82, side: THREE.DoubleSide })), a = i * 2.094 + 0.52; m.position.set(Math.cos(a) * 0.268, J.top + 1.33 + 0.4, lz + Math.sin(a) * 0.268); m.rotation.y = Math.PI / 2 - a; m.visible = false; m.userData.lod = false; p.attach(m, true); return m })
  const halo = glow('#ff9d45', 2.4), core = glow('#ffe0a0', 0.55); core.glass.opacity = 1; for (const m of [core, halo]) { m.position.set(0, J.top + 1.75, lz); m.visible = false; p.attach(m) }
  const light = new THREE.PointLight('#ffb765', 0, 16, 1.6); light.position.set(0, J.top + 1.9, lz); p.group.add(light); p.finish(); glim = light; berth.copy(light.position)
  // the rods, one on each corner of the end; one more by the pool in the reeds
  for (const [s, id, at] of [[1, 'jetty', 'the end of the Long Jetty'], [-1, 'jetty2', 'the other corner of the Long Jetty']] as const) { const X = J.x + s * 2.15, y = J.top; rodSpots.push({ id, at, seat: V(X, y + 0.44, 700.9), butt: V(X + s * 0.5, y + 0.1, 700.6), over: V(X + s * 0.55, y + 0.72, 701.75), float: V(X + s * 2.4, waterAt(X + s * 2.4, 708), 708), high: true, stool: true, sign: s > 0 }) }
  return { panes, halo, core, light }
}
/** One more rod, inland, where the reeds stand round deep water. */
function pool() { const x = -257.4, z = 560; let best = 0, f = V(); for (let a = -2.6; a < -0.4; a += 0.1) for (let d = 4; d < 8; d += 0.5) { const X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, w = waterAt(X, Z), q = w > -1e3 ? w - heightAt(X, Z) : 0; if (q > best) { best = q; f = V(X, w, Z) } } if (best < 0.36) return; const y = heightAt(x, z), a = Math.atan2(f.x - x, f.z - z), at = (o: number, s: number, h: number) => { const X = x + Math.sin(a) * o - Math.cos(a) * s, Z = z + Math.cos(a) * o + Math.sin(a) * s; return V(X, heightAt(X, Z) + h, Z) }; clearGround(x, z, 2.2); rodSpots.push({ id: 'reeds', at: 'the pool in the reeds', seat: V(x, y + 0.44, z), butt: at(0.05, 0.6, 0.1), over: at(0.95, 0.62, 0.62), float: f, rest: true, stool: true }) }

/** A rake beside combed sand. Three glints to a morning; the first time the last of them is a pane. */
function rakes(ctx: Ctx) {
  return RAKES.map((q, i) => {
    const p = new Place(ctx, 'strand-rake' + i, q.x, q.z, 9220 + i, 240, 70), b = p.b, r = rng(9230 + i), H = (x: number, z: number) => p.h(x, z); p.gestures = false; clearGround(q.x, q.z, 4)
    p.d.use('plain', '#9c917c', { rough: 1, v: 0.02, moss: 0 }); for (let k = 0; k < 9; k++) { const R = 0.7 + k * 0.26, pts: P3[] = []; for (let j = 0; j <= 26; j++) { const a = -2.4 + j / 26 * 4.1 + i, x = Math.sin(a) * R, z = Math.cos(a) * R; pts.push([x, H(x, z) - 0.018, z]) } p.d.tube(pts, t => 0.05 * Math.sin(Math.PI * Math.min(1, t * 1.02 + 0.01)) ** 0.4, 5, false) }
    { const y = H(-2.7, -1.6); b.use('wood', '#a8957a'); b.cyl(0.07, 0.055, 1.1, -2.7, y - 0.2, -1.6, 8); p.solo(-2.7, -1.6, 0.09, y - 1, y + 0.9); b.use('wood', '#c49a62'); b.beam([-2.6, y + 0.03, -0.75], [-2.7, y + 1.5, -1.52], 0.035, 0.035); b.use('wood', '#c8492f'); b.box(0.62, 0.05, 0.06, -2.7, y + 1.52, -1.54); for (let k = 0; k < 7; k++) b.box(0.025, 0.13, 0.025, -2.97 + k * 0.09, y + 1.6, -1.55); b.use('cloth', PANE[i], { v: 0 }); b.box(0.3, 0.18, 0.012, -2.53, y + 0.76, -1.6) }
    for (let k = 0; k < 16; k++) { const a = r() * 6.283, R = 0.6 + r() * 2.2, x = Math.sin(a) * R, z = Math.cos(a) * R; b.use('plain', ['#6fc0a0', '#8fd0c8', '#f0d9a0', '#7fb0d8'][k % 4], { rough: 0.12 }); b.blob(0.035 + r() * 0.03, 0.016, 0.03 + r() * 0.03, x, H(x, z) + 0.014, z, { d: 3, amp: 0.1 }) }
    p.finish()
    const spark = glow(PANE[i], 0.42), dot = glow('#ffffff', 0.16); dot.glass.opacity = 0.9; for (const m of [spark, dot]) { m.visible = false; ctx.spaces.world.scene.add(m) }
    const pt = V(), S = { n: 0, busy: false, i, x: q.x, z: q.z, get left() { return T.raked[i] === ctx.clock.day ? 0 : 3 - S.n } }, next = () => { const a = i * 1.3 + S.n * 2.2 + ctx.clock.day, R = 1.75, x = q.x + Math.sin(a) * R, z = q.z + Math.cos(a) * R; pt.set(x, ctx.spaces.world.groundAt(x, z), z) }; next(); let day = -1
    ctx.interactables.add({ space: 'world', position: pt, radius: 1.9, prompt: () => S.busy || !S.left || wet(pt.x, pt.z) ? null : 'Rake where it glints', interact: () => { void (async () => {
      S.busy = true; const un = ctx.input.lock('rake'), at = pt.clone(); try { for (let k = 0; k < 2; k++) { ctx.audio.play('dig', { at, volume: 0.4, pitch: 1.4 + k * 0.1 }); burst(ctx, at.x, at.y + 0.05, at.z, { n: 6, reach: 0.4, up: 0.2, col: '#e9d9b4' }); await ctx.player.act('dig', at) } } finally { un(); S.busy = false }
      S.n++; tone(ctx, [523.3, 659.3, 784][Math.min(2, S.n - 1)], 1.4, 0.2); burst(ctx, at.x, at.y + 0.1, at.z, { n: 10, col: PANE[i] })
      if (S.n < 3) { next(); if (S.n === 1) ctx.ui.toast('A splinter of glass, too small to keep. It glints again, a little further on.', { kind: 'info' }); return }
      T.raked[i] = ctx.clock.day; S.n = 0; next(); if (!T.panes[i]) { T.panes[i] = true; ctx.audio.play('discover'); ctx.ui.toast(`${NAMES[i]}, whole, and as long as a paw.${count() === 3 ? ' That is all three.' : ''}`, { kind: 'good', title: 'Out of the bright sand' }) } else { const it = ['seaglass', 'driftwood', 'seaglass'][(ctx.clock.day + i) % 3]; ctx.inventory.add(it, it === 'driftwood' ? 2 : 1, at); ctx.ui.toast('That was the last of the glints. The next tide brings more.', { kind: 'info' }) } ctx.save.write() })() } })
    return { S, pt, tick(near: number) { if (day !== ctx.clock.day) { day = ctx.clock.day; S.n = 0; next() } const on = near < 60 && !!S.left && !S.busy && !wet(pt.x, pt.z); spark.visible = dot.visible = on; if (on) { const k = 0.5 + 0.5 * Math.sin(ctx.time * 3.1 + i); for (const m of [spark, dot]) { m.position.set(pt.x, pt.y + 0.12, pt.z); m.scale.setScalar(0.6 + k * 0.7) } } } }
  })
}

/** What the night has left along the high-water line: other things, other places, every morning. */
function tideline(ctx: Ctx) {
  const kinds: [string, number][] = [['driftwood', 5], ['seaglass', 1.4], ['riverstone', 1.5], ['feather', 1.2], ['shell-razor', 1]].filter(k => ctx.items.has(k[0] as string)) as [string, number][], list: { i: number; id: string; m: THREE.Object3D; at: THREE.Vector3 }[] = []; let day = -1
  const at = V(0, -99, 0); let near: typeof list[number] | null = null
  const lay = () => { for (const l of list) l.m.removeFromParent(); list.length = 0; if (T.day !== ctx.clock.day) { T.day = ctx.clock.day; T.got = [] } day = T.day; const r = rng(day * 97 + 13), sum = kinds.reduce((a, k) => a + k[1], 0)
    for (let i = 0; i < 9; i++) { const x = -306 + i * 9.4 + (r() - 0.5) * 5; let z = 648; while (z > 610 && !(heightAt(x, z) > 0.1 && canGo(x, z))) z -= 0.5; let v = r() * sum, id = kinds[0][0]; for (const k of kinds) if ((v -= k[1]) < 0) { id = k[0]; break } if (i < 2) id = 'driftwood'; if (z <= 610 || T.got.includes(i) || RAKES.some(q => Math.hypot(q.x - x, q.z - z) < 3.4) || Math.abs(x - JETTY.x) < 2.2) continue
      const m = ctx.items.model(id), y = ctx.spaces.world.groundAt(x, z); m.position.set(x, y, z); m.rotation.y = r() * 6.283; m.scale.multiplyScalar(id === 'driftwood' ? 0.95 : 0.6); ctx.spaces.world.scene.add(m); list.push({ i, id, m, at: V(x, y, z) }) } }
  ctx.interactables.add({ space: 'world', position: at, radius: 2.2, prompt: () => near ? `Pick up ${near.id === 'driftwood' || near.id === 'seaglass' ? '' : 'the '}${ctx.items.get(near.id).name.toLowerCase()}` : null, interact: () => { const l = near; if (!l) return; near = null; void ctx.player.act('pick', l.at).then(() => { if (!list.includes(l)) return; list.splice(list.indexOf(l), 1); l.m.removeFromParent(); T.got.push(l.i); ctx.inventory.add(l.id, 1, l.at) }) } })
  return { list, lay, tick(d: number) { if (d > 130) return; if (day !== ctx.clock.day) lay(); const P = ctx.player.position; near = null; let b = 2.4; for (const l of list) { const e = Math.hypot(l.at.x - P.x, l.at.z - P.z); if (e < b) { b = e; near = l } } if (near) at.copy(near.at); else at.y = -99 } }
}

/** A line of poles with rags of cloth from Seal Rock to the hut and on, so that one sees that there is somewhere to go; and two planks over the runnel. */
function way(ctx: Ctx) {
  const p = new Place(ctx, 'strand-way', -250, 616, 9240, 320, 120), b = p.b, r = rng(9241); [[-208, 612], [-222, 616], [-236, 615], [-250, 611], [-266, 612], [-286, 622], [-297, 629]].forEach(([x, z], i) => { const X = x + 250, Z = z - 616, y = p.h(X, Z), a = (r() - 0.5) * 0.12, h = 1.9 + r() * 0.4; b.push(X, y - 0.3, Z, r() * 6, a, a); b.use('wood', '#a8957a'); b.cyl(0.05, 0.035, h, 0, 0, 0, 7); b.use('cloth', ['#e8553a', '#f0b93e', '#3f8f98'][i % 3], { v: 0.03 }); b.prism([[0, h - 0.06], [0.62, h - 0.16], [0.5, h - 0.24], [0.64, h - 0.34], [0, h - 0.42]], 0.02); b.pop(); p.solo(X, Z, 0.08, y - 1, y + 1.6) })
  { const g = Math.max(p.h(-15.5, -10), p.h(-6.5, -10)) + 0.12; for (const s of [-0.27, 0.27]) { b.use('wood', '#b7a88e', { rough: 0.9 }); b.box(9.4, 0.09, 0.5, -11, g - 0.05, -10 + s, 0.01 * s) } for (const x of [-14.6, -11, -7.4]) { b.use('wood', '#7a6b54', { moss: 0.3 }); const h = p.h(x, -10); b.cyl(0.1, 0.1, Math.max(0.1, g - 0.09 - h + 0.3), x, h - 0.3, -10, 8) } p.deck(-11, -10, 4.7, 0.52, g) }
  p.finish()
}

const MERRIN = { id: 'merrin', name: 'Merrin', role: 'Keeper of a jetty', note: 'Lives under half a boat. Knows how many planks there are.', look: { species: 'otter' as const, base: '#8a6248', belly: '#ecd9bd', accent: '#5f4232', eyes: '#3a2a20', size: 1, fluff: 0.5, scarf: '#e0a63a' } }
let S: ReturnType<typeof build> | null = null
function build(ctx: Ctx) {
  const yHut = hut(ctx), lamp = jetty(ctx); pool(); way(ctx); const rake = rakes(ctx), line = tideline(ctx), W = ctx.spaces.world
  // ---- the bottle
  const bottle = bottleMesh(), bAt = V(-284, 0, 634); while (bAt.z > 616 && heightAt(bAt.x, bAt.z) < 0.16) bAt.z -= 0.5; bAt.y = W.groundAt(bAt.x, bAt.z); bottle.position.copy(bAt); W.scene.add(bottle); const post = () => T.told && T.post < POST.length && ctx.clock.day - T.posted >= 2, lies = () => !T.bottle || post()
  ctx.interactables.add({ space: 'world', position: bAt, radius: 2.4, priority: 1, prompt: () => lies() ? 'Take the bottle' : null, interact: () => { void ctx.player.act('pick', bAt).then(() => { if (!T.bottle) { T.bottle = true; letter(ctx, 'A note in a bottle', FIRST, () => { leads.refresh(); leads.propose('strand') }) } else if (post()) { letter(ctx, 'Post from the other side', POST[T.post++]); T.posted = ctx.clock.day; ctx.inventory.add('seaglass', 1, bAt) } ctx.save.write() }) } })
  // ---- the raft, and the light on it
  const raft = new THREE.Group(), rl = glow('#ff9d45', 3), rc = glow('#ffe0a0', 0.6); rc.glass.opacity = 1; { const q = new Batch(9250); for (let i = 0; i < 6; i++) { q.use('wood', ['#b7a88e', '#a99a80', '#c2b498'][i % 3]); q.box(0.36, 0.16, 2.1 + (i % 2) * 0.16, -0.95 + i * 0.38, 0.04, 0) } q.use('wood', '#c8492f'); q.lathe([[0.22, 0.12], [0.26, 0.4], [0.24, 0.62], [0, 0.62]], 0.55, 0, 0.5, 14); q.use('wood', '#8f7a5c'); q.cyl(0.09, 0.07, 1.25, -0.2, 0.1, -0.2, 9); q.push(-0.2, 0, -0.2); lantern(q, 1.33, 0.85); q.pop(); raft.add(q.mesh(uber)); for (const m of [rl, rc]) { m.position.set(-0.2, 1.65, -0.2); raft.add(m) } raft.name = 'strand-raft'; W.scene.add(raft) }
  // ---- Merrin
  const HX = HUT.x + 1.1, HZ = HUT.z + 2.9, home = V(HX, W.groundAt(HX, HZ), HZ); const b = { v: { ...MERRIN, home: { x: HX, z: HZ, yaw: 0 }, day: [] } as unknown as Villager, rig: null as CritterRig | null, pos: home, yaw: 0, path: [], dest: { x: HX, z: HZ, yaw: 0 }, stop: null, there: true, inside: false, busy: null, seated: 0, stuck: 0, near: [], nearT: 0, speed: 0, act: 5, stroll: 0, look: null, it: null! } as unknown as Body; let busy = false
  const run = async (say: (l: string[], ask?: string[]) => Promise<number>, bits: Bit[]) => { for (const [l, ask] of bits) { if (!ask) { await say(l); continue } const i = await say(l, ask.map(a => a[0])); await say(ask[i][1]) } }
  const talk = async () => { if (busy || talking() || !b.rig) return; busy = true; try { await tete(ctx, b, async say => {
    if (!T.met) { await run(say, MEET); T.met = true; registerPerson({ ...MERRIN }) }
    if (T.bottle && !T.shown) { await run(say, SHOWN); T.shown = true; leads.propose('strand', true) } else if (!T.shown) { if (T.saidDay === ctx.clock.day) await say(['If you find anything on the tide line, I should be glad to know. I never look there. I look at the end of the jetty.']); T.saidDay = ctx.clock.day }
    else if (!T.set) await say([PANES(count())]); else if (!T.lit) await say([DUSK]); else if (!T.reply) await say([ROW]); else if (!T.told) { await run(say, AFTER); T.told = true; T.posted = ctx.clock.day }
    else await say([T.saidDay === ctx.clock.day ? 'You have been here twice today. I have written it down.' : DAYS[T.said++ % DAYS.length]]), T.saidDay = ctx.clock.day }); ctx.save.write() } catch (e) { if (e !== LEFT) throw e } finally { busy = false } }
  b.it = { space: 'world', position: b.pos, radius: 2.4, priority: 1.5, prompt: () => busy || !b.rig || talking() ? null : !T.met ? 'Say hello' : T.bottle && !T.shown ? 'Show Merrin the note' : 'Talk to Merrin', interact: () => { void talk() } }; ctx.interactables.add(b.it)
  // ---- the lamp
  const lampAt = V(LAMP.x, JETTY.top + 1, LAMP.z - 0.3); let flare = 0
  const dusk = async () => { const f = document.getElementById('fade'), un = ctx.input.lock('strand'); f?.classList.add('on'); if (!new URLSearchParams(location.search).has('test')) await new Promise(r => setTimeout(r, 420)); ctx.clock.hour = 19.4; f?.classList.remove('on'); un() }
  ctx.interactables.add({ space: 'world', position: lampAt, radius: 2.1, priority: 2, prompt: () => !T.set ? count() === 3 ? 'Set the three panes in the lamp' : null : T.lit ? null : dark(ctx) ? 'Light the lamp' : 'Wait here until dusk', interact: () => { void (async () => {
    if (!T.set) { await ctx.player.act('place', lampAt); T.set = true; [0, 1, 2].forEach(i => tone(ctx, [523.3, 659.3, 784][i], 1.8, 0.2)); ctx.ui.toast('Green, blue and amber. It wants only the dark now.', { kind: 'good' }) }
    else if (!dark(ctx)) await dusk()
    else { await ctx.player.act('place', lampAt); T.lit = true; flare = 0.001; ctx.audio.play('discover'); later(2.6, () => ctx.ui.toast('Far out, past the end of the jetty, something small and warm goes up. It has been waiting for exactly this.', { kind: 'good', title: 'An answer' })) } ctx.save.write() })() } })
  // ---- in words
  leads.add({ id: 'strand', title: 'A light at the end of the jetty', who: 'Merrin', status: () => T.told ? 'done' : T.bottle || T.met ? 'open' : 'hidden', at: () => ({ x: HX, z: HZ }), steps: (): Step[] => { const J = { x: LAMP.x, z: LAMP.z }, r = rake.find(q => !T.panes[q.S.i]); return [
    { text: 'Look along the tide line for a bottle', done: T.bottle, at: { x: bAt.x, z: bAt.z, r: 12 } }, { text: 'Show Merrin the note', done: T.shown, at: { x: HX, z: HZ } }, ...(!T.shown ? [] : [
    { text: 'Rake three panes out of the bright sand', count: `${count()} of 3`, done: count() === 3, at: r ? { x: r.S.x, z: r.S.z } : J }, { text: 'Set them in the lamp at the end of the jetty', done: T.set, at: J }, { text: 'Light the lamp', count: dark(ctx) ? undefined : 'after 19:00', done: T.lit, at: J }] as Step[]), ...(!T.lit ? [] : [{ text: 'Take the boat out to the light that answered', done: T.reply, at: T.reply ? null : { x: RAFT.x, z: RAFT.z } }, { text: 'Tell Merrin', done: T.told, at: { x: HX, z: HZ } }] as Step[])] } })
  ctx.items.register([{ id: 'ks-reply', name: 'The Other Lamp', category: 'keepsake', desc: 'It was left out at sea for seven years, in case somebody looked. Somebody did.', value: 0, rarity: 2, color: '#e8a02c', tags: ['display'], build: () => { const q = new Batch(9260); q.push(0, 0, 0, 0, 0, 0, 0.62); q.use('wood', '#8f7a5c'); q.cyl(0.42, 0.4, 0.1, 0, 0, 0, 14); lantern(q, 0.1, 1); PANE.forEach((k, i) => { q.use('glow', k, { em: 0.5, rough: 0.12 }); const a = i * 2.094 + 0.52; q.box(0.27, 0.56, 0.015, Math.cos(a) * 0.262, 0.45, Math.sin(a) * 0.262, Math.PI / 2 - a) }); q.pop(); const g = new THREE.Group(); g.add(q.mesh(uber)); return g } }])
  return { yHut, lamp, rake, line, b, talk, bottle, bAt, lies, raft, rl, rc, home, get flare() { return flare }, set flare(v) { flare = v }, dusk }
}
/** From the boat, beside the raft. */
export const atRaft = (x: number, z: number) => T.lit && !T.reply && Math.hypot(x - RAFT.x, z - RAFT.z) < 5
export function takeReply(ctx: Ctx) { if (T.reply) return; T.reply = true; letter(ctx, 'In the red barrel', REPLY, () => { ctx.inventory.add('ks-reply', 1); ctx.inventory.add('seaglass', 2) }); ctx.save.write() }
export function setupStrand(ctx: Ctx) {
  if (!wideReady()) return
  S = build(ctx); ctx.save.slice<typeof T>('strand', { save: () => T, load: d => { for (const k in T) { const v = (d as Record<string, unknown>)[k]; if (v != null && typeof v === typeof (T as Record<string, unknown>)[k]) (T as Record<string, unknown>)[k] = v } if (T.met) registerPerson({ ...MERRIN }); if (T.day === ctx.clock.day) S?.line.lay() } })
  const go = (x: number, z: number, yaw = 0) => ctx.player.teleport(x, z, yaw)
  dev({ group: 'Fishing', label: 'The Long Jetty', find: 'strand merrin saltings lamp bottle rake west shore', state: () => T.told ? 'done' : T.lit ? 'lit' : `${count()} of 3 panes`, actions: { Go: () => go(S!.home.x, S!.home.z + 2, Math.PI), 'The end': () => go(LAMP.x, LAMP.z - 2.4), 'The bottle': () => go(S!.bAt.x, S!.bAt.z - 1.6), ...Object.fromEntries(RAKES.map((q, i) => ['Rake ' + (i + 1), () => go(q.x, q.z - 2.4)])), 'Panes found': () => { T.bottle = T.met = T.shown = true; T.panes = [true, true, true] }, 'Lamp lit': () => { T.bottle = T.met = T.shown = T.set = T.lit = true; T.panes = [true, true, true] }, Forget: () => { Object.assign(T, { bottle: false, met: false, shown: false, panes: [false, false, false], set: false, lit: false, reply: false, told: false, raked: [-1, -1, -1], post: 0, posted: -9 }) } } })
}
export const strandTest = { T, get S() { return S }, RAKES, HUT, LAMP, RAFT, JETTY }
export function strandTick(ctx: Ctx, dt: number) {
  if (!S) return; const P = ctx.player.position, out = ctx.space.id === 'world', d = Math.hypot(P.x - JETTY.x, P.z - 660), { lamp, b, raft } = S; if (!out || d > 420) { if (b.rig) { b.rig.root.removeFromParent(); b.rig = null } return }
  // lamps: a warm answer from out there, a moment after ours
  const on = T.lit && dark(ctx), t = ctx.time; if (S.flare > 0) S.flare += dt; const far = on && (!S.flare || S.flare > 2.4) ? 1 : 0; lamp.panes.forEach(m => { m.visible = T.set; (m.material as THREE.MeshPhysicalMaterial).emissiveIntensity = on ? 1.5 : 0 }); lamp.halo.visible = lamp.core.visible = on; lamp.light.intensity = on ? 26 : 0; lamp.halo.scale.setScalar(1 + 0.04 * Math.sin(t * 2.3))
  raft.visible = T.lit; if (raft.visible) { const w = waterAt(RAFT.x, RAFT.z); raft.position.set(RAFT.x, w + 0.06 + 0.03 * Math.sin(t * 0.9), RAFT.z); raft.rotation.set(0.03 * Math.sin(t * 0.7), 0.4 + 0.1 * Math.sin(t * 0.13), 0.03 * Math.cos(t * 0.8)); S.rl.visible = S.rc.visible = !!far }
  S.bottle.visible = S.lies(); for (const q of S.rake) q.tick(Math.hypot(P.x - q.S.x, P.z - q.S.z)); S.line.tick(d)
  const e = Math.hypot(P.x - S.home.x, P.z - S.home.z); if (e > 90) { if (b.rig) { b.rig.root.removeFromParent(); b.rig = null } return } if (!b.rig) { b.rig = ctx.makeCritter(b.v.look) as unknown as Body['rig']; b.rig!.root.rotation.order = 'YXZ'; ctx.spaces.world.scene.add(b.rig!.root) }
  if (!b.busy) { const n = e < 6, want = n ? Math.atan2(P.x - S.home.x, P.z - S.home.z) : -0.24; b.yaw += Math.atan2(Math.sin(want - b.yaw), Math.cos(want - b.yaw)) * Math.min(1, dt * 3); b.rig!.lookAt(n ? look0.set(P.x, P.y + 0.8, P.z) : null) } b.rig!.root.position.copy(b.pos); b.rig!.root.rotation.y = b.yaw; b.rig!.update(dt, { speed: 0, grounded: true })
}
