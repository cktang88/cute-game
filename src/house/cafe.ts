/** The tearoom on the green, inside: shut up at first, then cleared by hand, then the player's own. src/cafe runs the business in it. */
import * as THREE from 'three'
import type { Ctx, Interactable, System } from '../core/types.ts'
import { tearoom } from '../explore/places/tearoom.ts'
import { dev } from '../core/dev.ts'
import { Build, S, WOODS, type Surf, type V3 } from './geo.ts'
import { FURN } from './items/index.ts'
import { mug } from './items/tearoom.ts'
import { snaps } from './art.ts'
import { type Placed, byU, drapeWin, furn, hang, home, kids, on, openZone, own, put, refresh, toWorld, touch } from './home.ts'
import { owned, roomAt } from './plan.ts'
import { DIM } from './shell.ts'
import { puff, raise, stage } from './raise.ts'
import { reprobe } from './mirror.ts'
import { WET } from './light.ts'
import { green, takeGreen } from './green.ts'
import { finishBuild } from './index.ts'
import { sheet, type Lump, type Sheet } from './sheets.ts'
import { state as light, zoneNow } from './light.ts'
import { noise } from '../world/layout.ts'
import { HU } from './mats.ts'
export type Station = 'machine' | 'grinder' | 'tea' | 'case' | 'oven' | 'till' | 'sink' | 'helper'
export interface Chair { u: number; n: number; x: number; y: number; z: number; yaw: number; table: { u: number; x: number; y: number; z: number } | null }
type Phase = 'shut' | 'clearing' | 'ready'
const CX = 130, IN = { x: 126.9, z: 2.35, yaw: Math.PI }, WAS = { phase: 'shut' as Phase, done: [] as string[], cups: [] as string[] }
const st = { ...WAS, done: [] as string[], cups: [] as string[] }; let ctx: Ctx; const ready = new Set<() => void>()
// ---------------------------------------------------------------- what is in it
/** Under which sheet a thing is, or 'z' for what only comes once the room is clear. */
const under = (p: Placed, q: string) => { p.q = q; for (const k of kids(p.u)) k.q = q; return p }
function stock() {
  const c = [0.8, 2.4, 4].map(x => put('tearoom-counter', 'cafe', CX + x, -1.62)), up = (p: Placed) => under(p, 'counter')
  up(on(c[2], 'espresso-machine', 0.1, 0)); up(on(c[1], 'coffee-grinder', 0.66, 0)); up(on(c[1], 'till', -0.56, 0)); up(on(c[0], 'pastry-case', 0.2, 0)); under(on(c[1], 'matcha-tray', 0.08, 0), 'z'); under(on(c[0], 'cake-stand', -0.6, 0), 'z')
  const o = put('deck-oven', 'cafe', CX + 4.24, -3.12); o.off = true; const s = put('sink-unit', 'cafe', CX + 2.6, -3.18, 0, { wood: 'sage' }), k = put('counter', 'cafe', CX + 1.33, -3.18, 0, { wood: 'sage' }), k2 = put('counter', 'cafe', CX + 0.32, -3.18, 0, { wood: 'sage' }); void s; under(on(k, 'croissant-board', 0.05, 0.02), 'z'); under(on(k2, 'herb-pots', -0.1, 0), 'z')
  const sh = hang('cup-shelves', 'cafe', 'n', CX + 0.82, 1.32); under(sh, 'z'); under(hang('menu-board', 'cafe', 'n', CX - 1.1, 1.3), 'z')
  // the window: one long banquette, three tables, three chairs with their backs to the room
  for (const [i, x] of [-0.4, 1.2, 2.8].entries()) { const q = i === 0 ? 'window' : 'bench'; under(put('banquette', 'cafe', CX + x, 3.18, 180), q); const t = under(put('bistro-table', 'cafe', CX + x, 2.36), q); under(put('bentwood-chair', 'cafe', CX + x + (i - 1) * 0.05, 1.72, 8 - i * 9), q); under(on(t, i === 1 ? 'vase-glass' : 'bud-vases', 0.1, -0.06, 20, 0, { fill: i === 1 ? [['daisy', 0], ['daisy', 1], ['lavender', 2]] : [['poppy', 0], ['daisy', 1], ['bluebell', 2]] }), 'z'); under(put('opal-pendant', 'cafe', CX + x, 2.36), 'z') }
  const a = put('bistro-table', 'cafe', CX - 3.75, -0.1); put('bentwood-chair', 'cafe', CX - 3.8, -0.78, 4); put('bentwood-chair', 'cafe', CX - 3.62, 0.66, 170); on(a, '_left-cup', 0.06, 0.04, 30); under(on(a, 'bud-vases', -0.1, -0.05, 60, 0, { fill: [['daisy', 0], ['poppy', 1]] }), 'z'); under(put('opal-pendant', 'cafe', CX - 3.75, -0.1), 'z')
  const b = under(put('bistro-table', 'cafe', CX + 4.02, 0.3), 'corner'); under(put('bentwood-chair', 'cafe', CX + 4.06, -0.36, 2), 'corner'); under(put('bentwood-chair', 'cafe', CX + 3.94, 1.0, 184), 'corner'); under(on(b, 'cup-on-table', 0.08, 0.08, 40), 'z')
  for (const x of [1.2, 3.1]) under(put('opal-pendant', 'cafe', CX + x, -1.62), 'z')
  under(put('fiddle-fig', 'cafe', CX + 4.3, 2.9), 'z'); under(put('hanging-plant', 'cafe', CX - 4.35, -3.05), 'z'); under(put('hanging-plant', 'cafe', CX + 4.4, 1.75), 'z'); under(put('rug-persian-red', 'cafe', CX - 2.05, -1.35), 'z'); under(put('wing-chair', 'cafe', CX - 2.85, -1.55, 62, { cloth: 'teal' }), 'z'); under(put('wing-chair', 'cafe', CX - 1.15, -1.75, -58, { cloth: 'teal' }), 'z'); const nk = under(put('bistro-table', 'cafe', CX - 2.0, -1.3), 'z'); under(on(nk, 'book-stack', 0.12, -0.06, 20), 'z'); under(on(nk, 'candle-trio', -0.12, 0.06), 'z'); under(put('opal-pendant', 'cafe', CX - 2.0, -1.4), 'z'); const g = put('console', 'cafe', CX - 4.55, -2.15, 90, { wood: 'walnut' }); under(on(g, 'gramophone', 0, 0, 20), 'z'); under(on(g, 'basket', 0, 0, 0, 1), 'z'); const w = put('welsh-dresser', 'cafe', CX - 3.0, -3.22, 0, { wood: 'sage' }); under(on(w, 'jam-jars', 0.35, 0.05), 'z'); under(on(w, 'tea-set', -0.3, 0.04, 10), 'z'); under(put('fern-stand', 'cafe', CX - 1.9, 3.15), 'z'); under(put('dried-herbs', 'cafe', CX + 2.2, -2.5, 0), 'z'); put('coat-stand', 'cafe', CX - 4.4, 3.05); under(put('umbrella-stand', 'cafe', CX - 4.5, 2.4), 'z')
  for (let i = 0; i < 6; i++) under(hang('cup-frame', 'cafe', 'w', 2.42 - (i % 3) * 0.44, i < 3 ? 1.72 : 1.28, { snap: 'cup' + i }), 'z'); under(hang('sconce-brass', 'cafe', 's', CX - 1.75, 1.7), 'z'); under(hang('oval-mirror', 'cafe', 'w', -2.15, 1.2, { wood: 'walnut' }), 'z'); under(drapeWin('cafe-curtains', 'cafe-s'), 'z')
}
/** Things under sheets, or not here yet, are kept out of the room. */
function veil() { for (const p of home.items) if (p.room === 'cafe') { if (p.q) home.lifted.add(p.u); else home.lifted.delete(p.u) } home.dirty.add('cafe'); if (home.ready) home.relight = true; look = 0.7 }
let look = 0; const lumps = (q: string): Lump[] => home.items.filter(p => p.room === 'cafe' && p.q === q).map(p => { const f = furn(p), turn = Math.abs(Math.sin(p.r)) > 0.7, [w, h, d] = f.size; return [p.x, p.z, (turn ? d : w) / 2 * (f.id === 'bistro-table' ? 0.9 : 1), (turn ? w : d) / 2 * (f.id === 'bistro-table' ? 0.9 : 1), p.y + h] })
// ---------------------------------------------------------------- shut
const old = new THREE.Group(); old.name = 'tearoom-shut'; const cloths = new Map<string, Sheet>(), pulls: { s: Sheet; x: number; z: number; q: string; done: boolean }[] = []
const HEART = (x: number, y: number, k: number) => { const p = new THREE.Path(); p.moveTo(x, y - k); p.bezierCurveTo(x - k * 1.5, y, x - k * 0.9, y + k * 1.1, x, y + k * 0.35); p.bezierCurveTo(x + k * 0.9, y + k * 1.1, x + k * 1.5, y, x, y - k); return p }
/** Four leaves in two folding pairs, with a heart in each and one that never did close properly. */
const leaves: { o: THREE.Group; n: THREE.Group; s: number }[] = []; let shutK = 0, opening = false
const AJAR = 0.34
let webs: THREE.Group | null = null
/** What moved in when everyone else moved out. */
function cobwebs() { const b = new Build(); b.mat({ c: '#e9e4d8', c2: '#cfc8b8', r: 1 }); const web = (x: number, y: number, z: number, ax: V3, ay: V3, k: number) => { const at = (u: number, v: number, sag = 0): V3 => [x + (ax[0] * u + ay[0] * v) * k, y + (ax[1] * u + ay[1] * v) * k - sag, z + (ax[2] * u + ay[2] * v) * k], n = 6; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; b.tube([at(0, 0), at(Math.cos(a), Math.sin(a))], 0.0011, { seg: 1, rad: 3 }) } for (let j = 1; j < 7; j++) for (let i = 0; i < n; i++) { const r = j / 7 + (i * 7 + j * 3) % 5 * 0.012, a = i / n * Math.PI / 2, c = (i + 1) / n * Math.PI / 2, m = (a + c) / 2; b.tube([at(Math.cos(a) * r, Math.sin(a) * r), at(Math.cos(m) * r * 0.93, Math.sin(m) * r * 0.93), at(Math.cos(c) * r, Math.sin(c) * r)], 0.0009, { seg: 3, rad: 3 }) } }
  web(CX + 4.76, 3.2, -3.46, [-1, 0, 0], [0, -1, 0], 0.62); web(CX - 4.76, 3.2, 3.46, [1, 0, 0], [0, -1, 0], 0.7); web(CX - 4.76, 3.2, -3.46, [0, 0, 1], [0, -1, 0], 0.55); web(CX - 3.42, 2.32, -3.2, [-0.7, 0, 0.7], [0, -1, 0], 0.32); web(CX - 0.98, 2.98, 3.44, [1, 0, 0], [0, -1, 0], 0.45); web(CX - 3.42, 0.69, -0.1, [-0.8, 0, 0.6], [0, -1, 0], 0.26); return b.done() }
function shutters() {
  const H = 2.2, w = 1.165, col = { ...WOODS.sage, c: '#3f6f66', c2: '#335a53', r: 0.6 }, leaf = (e: number, seed: number) => { const b = new Build(), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(w, 0); sh.lineTo(w, H); sh.lineTo(0, H); sh.closePath(); sh.holes.push(HEART(w / 2, H * 0.72, 0.075)); b.push(e < 0 ? -w : 0, 0, 0); b.mat(col).shape(sh, 0.03, 0, 0, 0, { b: 0.004 }); for (const y of [0.22, 1.05, 1.86]) b.box(w - 0.02, 0.1, 0.026, w / 2, y, -0.026, { b: 0.006 }); for (let i = 1; i < 6; i++) b.mat({ ...col, c: '#274a44' }).box(0.006, H - 0.02, 0.002, w * i / 6, 0.01, -0.0162, { b: 0.0004 }); b.mat(S.iron); for (const y of [0.27, 1.91]) b.box(0.34, 0.035, 0.01, e < 0 ? w - 0.17 : 0.17, y, -0.044, { b: 0.003 }); b.pop(); void seed; return b.done() }
  for (const s of [-1, 1]) { const o = new THREE.Group(), n = new THREE.Group(); o.position.set(CX + 1.2 + s * 2.34, 0.92, 3.9); n.position.set(-s * w, 0, 0); o.add(leaf(-s, s), n); n.add(leaf(-s, s + 3)); old.add(o); leaves.push({ o, n, s }) }
}
const pose = (k: number) => { shutK = k; const e = k * k * (3 - 2 * k); for (const l of leaves) { l.o.rotation.y = l.s * (l.s < 0 ? 0 : 0) + l.s * e * -2.9; l.n.rotation.y = (l.s < 0 ? -AJAR * (1 - e) : 0) + l.s * e * 2.85 } }
const HIDDEN = ['window', 'bench', 'corner', 'counter'], JOBS = [...HIDDEN, 'shutters', 'cup']
/** Build the shut room, or as much of it as is left. */
function dress() {
  for (const s of cloths.values()) old.remove(s.g); cloths.clear(); pulls.length = 0; if (!home.scene.children.includes(old)) home.scene.add(old); if (!leaves.length) shutters()
  if (st.phase !== 'ready') HIDDEN.forEach((q, i) => { if (st.done.includes(q)) return; const L = lumps(q); if (!L.length) return; const c = q === 'counter', s = sheet(L, i * 7 + 3, c ? 0.07 : 0.3, c ? 0.7 : 0.012); cloths.set(q, s); old.add(s.g) })
  if (!webs) old.add(webs = cobwebs()); webs.visible = st.phase !== 'ready'; DIM.on = st.phase !== 'ready' && !st.done.includes('shutters'); opening = false; pose(DIM.on ? 0 : 1); veil()
}
const left = () => JOBS.filter(j => !st.done.includes(j)).length
function did(q: string) { if (!st.done.includes(q)) st.done.push(q); if (st.phase === 'shut') st.phase = 'clearing'; ctx.save.write(); const n = left(); if (n) return; setTimeout(finish, 1500) }
const SAY: Record<string, string> = { window: 'A table for two. It has been holding that thought for years.', bench: 'The good bench, by the window. Still warm, somehow, in spirit.', corner: 'The corner table. Somebody carved a very small duck underneath.', counter: 'The lever machine, under all that. It blinks in the light.', shutters: 'And there is the green.', cup: 'Washed, dried and forgiven.' }
async function clear(q: string) {
  const p = ctx.player.position
  if (q === 'shutters') { opening = true; ctx.audio.play('set', { pitch: 0.6 }); for (let i = 0; i < 7; i++) puff(CX - 1 + i * 0.75, 1.5 + Math.random() * 1.4, 3.3, 3, 0.35) }
  else if (q === 'cup') { home.items = home.items.filter(i => i.id !== '_left-cup'); home.dirty.add('cafe'); refresh(true); ctx.audio.play('water', { volume: 0.4 }) }
  else { const s = cloths.get(q); if (!s) return; for (const i of home.items) if (i.room === 'cafe' && i.q === q) delete i.q; veil(); refresh(true); pulls.push({ s, x: p.x, z: p.z, q, done: false }); ctx.audio.play('rustle', { pitch: 0.7, volume: 1 }); void ctx.player.act?.('pick') }
  ctx.ui.toast(SAY[q]); did(q)
}
/** Everything else arrives in one go: lamps, cups, flowers, a menu. */
function finish() {
  if (st.phase === 'ready' || stage.on) return; if (ctx.space.id !== 'house' || zoneNow() !== 'cafe') { settleAll(); return } st.phase = 'ready'; const gifts = home.items.filter(p => p.room === 'cafe' && p.q); gifts.forEach(p => { delete p.q }); lightOven(); home.lifted.clear(); raise(ctx, 'cafe', gifts); ctx.save.write(); ready.forEach(f => f())
}
const lightOven = () => { for (const p of home.items) if (p.room === 'cafe' && p.id === 'deck-oven') { p.off = undefined; touch(p) } }
/** Ready, without the ceremony. */
function settleAll() { st.phase = 'ready'; st.done = [...JOBS]; home.items = home.items.filter(i => i.id !== '_left-cup' || i.room !== 'cafe'); for (const p of home.items) if (p.room === 'cafe') delete p.q; lightOven(); dress(); if (home.ready) { if (zoneNow() === 'cafe') openZone('cafe'); refresh(true) } ready.forEach(f => f()) }
// ---------------------------------------------------------------- for src/cafe
export const cafeRoom = {
  get state(): Phase { return st.phase }, /** Called once the room is clear and furnished. */ onReady(f: () => void) { ready.add(f); if (st.phase === 'ready') f(); return () => ready.delete(f) },
  get inside() { return ctx?.space.id === 'house' && zoneNow() === 'cafe' }, /** Skip the clearing. */ clearNow() { have(); settleAll() },
  /** Shut it up again, as on the first day. */ reset() { st.phase = 'shut'; st.done = []; st.cups = []; order.clear(); drawOrders(); home.items = home.items.filter(p => p.room !== 'cafe'); if (owned.has('cafe')) { stock(); dress(); if (home.ready) { if (zoneNow() === 'cafe') openZone('cafe'); refresh(true) } } },
}
function have() { if (!home.ready) finishBuild(); if (!owned.has('cafe')) own('cafe'); if (!home.items.some(p => p.room === 'cafe')) { stock(); if (st.phase === 'ready') settleAll() } if (!cloths.size || st.phase === 'ready') dress() }
export async function enterCafe(c: Ctx) {
  const d = tearoom.door; if (c.space.id !== 'world' || Math.hypot(c.player.position.x - d.x, c.player.position.z - d.z) > 30) { await c.enter('world', d.x, d.z - 1.4, 0); await new Promise(r => setTimeout(r, 700)) }
  const f = document.getElementById('fade'); f?.classList.add('on'); await new Promise(r => setTimeout(r, 340)); have(); try { takeGreen(c) } catch (e) { console.error('[tearoom] view', e) } await c.enter('house', IN.x, IN.z, IN.yaw); look = 0.3; if (st.phase === 'shut' && !st.done.length) setTimeout(() => c.ui.banner('The Long Spoon', 'Shut since the last Long Evening. Somebody left a cup.'), 700)
}
let fresh = true
export async function leaveCafe(c: Ctx) { const d = tearoom.door; if (WET.k > 0.5) setTimeout(() => c.ui.toast('It stops raining as you open the door. It does that.'), 900); fresh = true; await c.enter('world', d.x, d.z - 1.1, Math.PI) }
const IDS: Record<Exclude<Station, 'helper'>, string[]> = { machine: ['espresso-machine'], grinder: ['coffee-grinder'], tea: ['matcha-tray'], case: ['pastry-case'], oven: ['deck-oven', 'range'], till: ['till'], sink: ['sink-unit'] }
/** Where to stand to use something, which way to look, and the thing itself. Null when it has been put away. */
export function station(s: Station): { x: number; z: number; yaw: number; at: { x: number; y: number; z: number }; top: number; u: number } | null {
  if (s === 'helper') { const a = station('case') ?? station('till'), m = station('machine'); if (!a) return m; const k = m && Math.hypot(m.x - a.x, m.z - a.z) > 1.2 ? 0.42 : 0; return { ...a, x: a.x + ((m?.x ?? a.x) - a.x) * k, z: a.z + ((m?.z ?? a.z) - a.z) * k } }
  const p = home.items.find(i => i.room === 'cafe' && !i.q && IDS[s].includes(i.id)); if (!p) return null; const f = furn(p), host = byU(p.p), tall = !host, off = tall ? f.size[2] / 2 + 0.42 : -((host ? furn(host).size[2] / 2 : 0.3) + 0.4), base = host ? { ...toLocal(host, p), r: host.r } : { x: p.x, z: p.z, r: p.r }, [x, z] = toWorld(base, 0, off)
  return { x, z, yaw: p.r + (tall ? Math.PI : 0), at: { x: p.x, y: p.y, z: p.z }, top: p.y + f.size[1], u: p.u }
}
/** The point on the counter's middle line level with what stands on it. */
const toLocal = (h: Placed, p: Placed) => { const c = Math.cos(h.r), s = Math.sin(h.r), lx = (p.x - h.x) * c - (p.z - h.z) * s; const [x, z] = toWorld(h, lx, 0); return { x, z } }
/** Every place to sit, with the table it belongs to. `n` tells the places on one bench apart. */
export function seats(): Chair[] {
  const T = home.items.filter(p => p.room === 'cafe' && !p.q && furn(p).group === 'Tables' && furn(p).size[1] > 0.5), out: Chair[] = []
  for (const p of home.items) if (p.room === 'cafe' && !p.q) (furn(p).seats ?? []).forEach((s, n) => { const [x, z] = toWorld(p, s.x, s.z), yaw = p.r + (s.yaw ?? 0); let b: Placed | null = null, bd = 1.15; for (const t of T) { const d = Math.hypot(t.x - x, t.z - z), a = ((t.x - x) * Math.sin(yaw) + (t.z - z) * Math.cos(yaw)) / (d || 1); if (d < bd && a > 0.5) { bd = d; b = t } } const k = b ? 0.62 : 0; out.push({ u: p.u, n, x, y: s.y, z, yaw, table: b ? { u: b.u, x: x + (b.x - x) * k, y: b.y + furn(b).tops![0].y, z: z + (b.z - z) * k } : null }) })
  return out
}
/** What has been served, by seat. A picture lies on the drink; without one it is a plain coffee. */
const order = new Map<string, { kind: 'coffee' | 'matcha' | 'empty'; picture?: string }>(), cups = new THREE.Group(), pics = new Map<string, THREE.Texture>(); cups.name = 'cups'; let cupG: THREE.Group | null = null
const pic = (u: string) => { let t = pics.get(u); if (!t) { t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; const im = new Image(), q = t; im.onload = () => { q.image = im; q.needsUpdate = true }; im.src = u; pics.set(u, t); if (pics.size > 24) { const [k, o] = pics.entries().next().value!; o.dispose(); pics.delete(k) } } return t }
function drawOrders() { cups.clear(); if (!order.size) return; cupG ??= (() => { const b = new Build(); mug(b, S.porcelain, 0, 0, 0); return b.done() })(); for (const c of seats()) { const o = order.get(c.u + ':' + c.n); if (!o || !c.table) continue; const g = cupG.clone(); g.scale.setScalar(1.25); g.position.set(c.table.x, c.table.y + 0.002, c.table.z); g.rotation.y = c.yaw + 0.6; if (o.kind !== 'empty') { const m = new THREE.Mesh(new THREE.CircleGeometry(0.0385, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: o.picture ? '#fff' : o.kind === 'matcha' ? '#86a63f' : '#8a5630', map: o.picture ? pic(o.picture) : null, roughness: 0.4 })); m.position.y = 0.047; m.rotation.y = Math.PI - 0.6; g.add(m) } cups.add(g) } }
export function serve(seat: { u: number; n: number }, o: { kind: 'coffee' | 'matcha' | 'empty'; picture?: string } | null) { const k = seat.u + ':' + seat.n; if (o) order.set(k, o); else order.delete(k); drawOrders() }
/** Hang a picture of a cup by the door: the newest first, six at most. */
export function hangCup(url: string) { st.cups.unshift(url); st.cups.length = Math.min(6, st.cups.length); showCups(); home.dirty.add('cafe'); ctx.save.write() }
function showCups() { st.cups.forEach((url, i) => { const id = 'cup' + i + '-' + url.length + url.slice(-24), s = extra.find(q => q.id === id); if (!s) extra.push({ id, url, day: 0 }); const f = home.items.filter(p => p.room === 'cafe' && p.id === 'cup-frame')[i]; if (f) f.snap = id }); while (extra.length > 18) extra.splice(6, 1) }
/** Whoever had the place before was proud of six of them. */
function oldCups() { if (extra.some(q => q.id === 'cup0')) return; for (let n = 0; n < 6; n++) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, ov = (x: number, y: number, a: number, b: number, f: string, rot = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); g.fill() }; g.fillStyle = ['#c9b18c', '#8fa48f', '#d3a08a', '#a9b7bb', '#d8c07f', '#b59a86'][n]; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${i % 2 ? '255,245,225' : '60,40,25'},.05)`; g.fillRect(i * 97 % 256, i * 61 % 256, 14, 2) }
  ov(136, 142, 104, 104, 'rgba(50,30,18,.25)'); ov(128, 130, 104, 104, '#f3ebdb'); ov(128, 130, 88, 88, '#e4d9c4'); ov(128, 128, 80, 80, '#fbf6ea'); ov(128, 128, 71, 71, '#6f3f20'); ov(128, 128, 67, 67, '#a4683a'); ov(118, 116, 48, 46, 'rgba(196,136,84,.55)'); const M = '#f5ead6', B = '#a4683a', heart = (x: number, y: number, k: number, f: string) => { g.fillStyle = f; g.beginPath(); g.moveTo(x, y + k); g.bezierCurveTo(x - k * 1.7, y - k * 0.1, x - k * 0.9, y - k * 1.2, x, y - k * 0.4); g.bezierCurveTo(x + k * 0.9, y - k * 1.2, x + k * 1.7, y - k * 0.1, x, y + k); g.fill() }
  if (n === 0) { heart(128, 130, 42, M); heart(128, 128, 27, B); heart(128, 127, 17, M) } else if (n === 1) { for (let i = 0; i < 6; i++) { const w = 48 - i * 6.5, y = 158 - i * 15; for (const s of [-1, 1]) ov(128 + s * w * 0.48, y - 6, w * 0.56, 6, M, s * -0.5) } g.strokeStyle = B; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 72); g.lineTo(128, 180); g.stroke(); heart(128, 76, 11, M) } else if (n === 2) { for (let i = 0; i < 4; i++) { heart(128, 158 - i * 25, 34 - i * 6, B); heart(128, 156 - i * 25, 30 - i * 6, M) } } else if (n === 3) { ov(122, 144, 40, 21, M, -0.15); g.strokeStyle = M; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(152, 140); g.bezierCurveTo(182, 118, 140, 104, 156, 86); g.stroke(); ov(160, 85, 10, 8, M); g.strokeStyle = B; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(112 + i * 3, 130 + i * 6, 24 - i * 3, 0.4, 2.5); g.stroke() } } else if (n === 4) { for (let i = 0; i < 9; i++) { const a = i * 0.698; ov(128 + Math.cos(a) * 32, 128 + Math.sin(a) * 32, 20, 10, M, a) } ov(128, 128, 13, 13, '#7d4a26') } else { ov(128, 134, 34, 29, M); ov(103, 106, 12, 12, M); ov(153, 106, 12, 12, M); ov(117, 129, 4, 4.5, '#5a3018'); ov(139, 129, 4, 4.5, '#5a3018'); ov(128, 141, 6, 4, '#5a3018') }
  g.fillStyle = 'rgba(255,250,235,.35)'; g.beginPath(); g.ellipse(104, 92, 22, 5, -0.7, 0, 7); g.fill(); extra.splice(n, 0, { id: 'cup' + n, url: c.toDataURL(), day: 0 }) } }
import { extra } from './art.ts'
/** Fill the pastry case with things from the game. Without any it shows the day's baking. */
export function fillCase(ids: string[]) { const p = home.items.find(i => i.room === 'cafe' && i.id === 'pastry-case'); if (!p || !furn(p).hold) return; p.fill = ids.slice(0, furn(p).hold!.spots.length).map((id, i) => [id, i]); touch(p) }
/** A way through the furniture, as points to walk to one after another; empty when there is none. */
export function pathTo(x0: number, z0: number, x1: number, z1: number): [number, number][] {
  const C = 0.16, X0 = CX - 4.8, Z0 = -3.5, W = 60, H = 44, solid = new Uint8Array(W * H), at = (x: number, z: number) => Math.max(0, Math.min(H - 1, Math.floor((z - Z0) / C))) * W + Math.max(0, Math.min(W - 1, Math.floor((x - X0) / C))), px = (k: number) => X0 + (k % W + 0.5) * C, pz = (k: number) => Z0 + ((k / W | 0) + 0.5) * C, R = 0.27
  for (const c of ctx.spaces.house.colliders) { if (c.kind !== 'box' || c.x < X0 - 1 || c.x > X0 + 10.6 || (c.y0 ?? 0) > 1) continue; const a = c.yaw ?? 0, q = Math.cos(a), s = Math.sin(a); for (let k = 0; k < W * H; k++) { const dx = px(k) - c.x, dz = pz(k) - c.z, ex = Math.max(0, Math.abs(dx * q - dz * s) - c.hx), ez = Math.max(0, Math.abs(dx * s + dz * q) - c.hz); if (ex * ex + ez * ez < R * R) solid[k] = 1 } }
  const from = at(x0, z0), to = at(x1, z1), free = (k: number) => { if (!solid[k]) return k; let b = k, bd = 1e9; for (let i = 0; i < W * H; i++) if (!solid[i]) { const d = Math.hypot(px(i) - px(k), pz(i) - pz(k)); if (d < bd) { bd = d; b = i } } return b }, a = free(from), z = free(to), D = new Float32Array(W * H).fill(1e9), prev = new Int32Array(W * H).fill(-1), openL = [z]; D[z] = 0
  while (openL.length) { let bi = 0; for (let i = 1; i < openL.length; i++) if (D[openL[i]] < D[openL[bi]]) bi = i; const k = openL.splice(bi, 1)[0]; if (k === a) break; const i = k % W, j = k / W | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const x = i + dx, y = j + dz; if (!dx && !dz || x < 0 || y < 0 || x >= W || y >= H) continue; const n = y * W + x; if (solid[n] || dx && dz && (solid[j * W + x] || solid[y * W + i])) continue; const d = D[k] + (dx && dz ? 1.414 : 1); if (d < D[n] - 1e-4) { if (D[n] > 1e8) openL.push(n); D[n] = d; prev[n] = k } } }
  if (D[a] > 1e8) return []; const cells = [a]; while (cells[cells.length - 1] !== z) cells.push(prev[cells[cells.length - 1]]); const see = (p: number, q: number) => { const n = Math.ceil(Math.hypot(px(p) - px(q), pz(p) - pz(q)) / 0.06); for (let i = 0; i <= n; i++) if (solid[at(px(p) + (px(q) - px(p)) * i / n, pz(p) + (pz(q) - pz(p)) * i / n)]) return false; return true }, out: [number, number][] = []; let i = 0; while (i < cells.length - 1) { let j = cells.length - 1; while (j > i + 1 && !see(cells[i], cells[j])) j--; i = j; out.push([px(cells[i]), pz(cells[i])]) } out.push([x1, z1]); return out
}
/** After anything that puts the whole house down again. */
export const reveil = () => { if (owned.has('cafe')) veil() }
export const cafeDoor = () => ({ x: CX - 3.2, z: 2.9, yaw: Math.PI })
// ---------------------------------------------------------------- the awning over the window, from behind
const AM = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
function awning() { const W = 5, N = 17, w = W / N, y = 3.02, P: number[] = [], K: number[] = [], c = new THREE.Color(), pr = [[y, 0, 0.62], [y - 0.17, 0.55, 0.85], [y - 0.4, 1.15, 1], [y - 0.42, 1.17, 0.7], [y - 0.55, 1.18, 0.62]], v = (x: number, q: number[], i: number) => { P.push(x, q[0], q[1]); c.set(i % 2 ? '#c95a49' : '#eadcc0').multiplyScalar(q[2] * (0.94 + 0.06 * Math.sin(x * 40))); K.push(c.r, c.g, c.b) }; for (let i = 0; i < N; i++) { const a = -W / 2 + w * i, b = a + w; for (let j = 1; j < pr.length; j++) { v(a, pr[j - 1], i); v(a, pr[j], i); v(b, pr[j - 1], i); v(b, pr[j - 1], i); v(a, pr[j], i); v(b, pr[j], i) } v(a, pr[4], i); v((a + b) / 2, [y - 0.65, 1.18, 0.6], i); v(b, pr[4], i) }
  const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('color', new THREE.Float32BufferAttribute(K, 3)), AM), b = new Build(); b.mat(S.iron).tube([[-W / 2, y - 0.41, 1.15], [W / 2, y - 0.41, 1.15]], 0.014); for (const s of [-1, 1]) b.tube([[s * W / 2, y - 0.5, 0], [s * W / 2, y - 0.41, 1.15]], 0.012); const g = b.done(); g.add(m); g.position.set(CX + 1.2, 0, 3.95); g.traverse(o => { o.castShadow = false }); g.name = 'awning'; return g }
let aw: THREE.Group | null = null
/** Every third day, for an hour or two after lunch, it rains on the glass. */
const shower = (c: Ctx) => { const h = c.clock.hour; return c.clock.day % 3 === 2 && h > 13.2 && h < 16.6 || forced }
let forced = false
// ---------------------------------------------------------------- steam on the glass
const FU = { uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color() }, uW: { value: 0 } }
const fogMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: FU, vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: `uniform float uK,uT,uW; uniform vec3 uC; varying vec2 v; varying vec3 w; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 q=vec2(w.x+w.z,w.y); float c=n(q*2.)*.6+n(q*5.)*.4, edge=smoothstep(.0,.5,.5-abs(v.x-.5))*.25, m=smoothstep(.95,.1,v.y+c*.5-.25)-edge*.4; float cx=floor(q.x*9.), r=h(vec2(cx,3.)), s=abs(fract(q.x*9.)-.5+.18*sin(q.y*7.+r*9.)*.5), run=step(.62,r)*smoothstep(.1,.03,s)*smoothstep(r-.75,r-.3,1.-v.y); float a=clamp(m,0.,1.)*(.55+.25*c)*(1.-run*.8); a*=uK; vec3 col=uC; if(uW>.01){ float g=0.; for(int k=0;k<3;k++){ float s=k==0?9.:k==1?15.:24.; vec2 p=q*s, i=floor(p), f=fract(p)-.5; float r=h(i+float(k)*9.), life=fract(r*7.+uT*(.05+.09*r)); vec2 o=vec2(h(i+2.)-.5,h(i+5.)-.5)*.55; float dl=length((f-o)*vec2(1.,.85)); float R=(.1+.2*r)*smoothstep(0.,.12,life)*(1.-smoothstep(.85,1.,life)); float dr=smoothstep(R,R*.6,dl); g=max(g,dr*(.35+.65*smoothstep(-R,R,f.y-o.y))*step(.35,r)); } float cx2=floor(q.x*7.), rr=h(vec2(cx2,1.)), yy=fract(q.y*.45+uT*(.05+.12*rr)+rr*5.), xx=abs(fract(q.x*7.)-.5+.16*sin(q.y*6.+rr*20.)); float tr=smoothstep(.055,.0,xx)*smoothstep(0.,.04,yy)*smoothstep(.55,.02,yy); g=max(g,tr*step(.4,rr)); float w2=g*uW; col=mix(col,vec3(.62,.7,.74)*max(uC.b*2.4,.12),w2); a=max(a,w2*.42); a=max(a,.1*uW); } gl_FragColor=vec4(col,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })
const fog = new THREE.Group(); fog.name = 'fogged-glass'
{ const pane = (w: number, h: number, x: number, y: number, z: number, ry: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fogMat); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 5; fog.add(m) }; pane(4.5, 2.1, CX + 1.2, 2.02, 3.58, Math.PI); pane(1.2, 1.5, CX + 4.88, 1.85, -1.55, -Math.PI / 2); pane(1.2, 1.6, CX + 4.88, 1.75, 1.55, -Math.PI / 2) }
// ---------------------------------------------------------------- in the room
function jobs() {
  const add = (x: number, y: number, z: number, r: number, prompt: () => string | null, interact: () => void, priority = 0.3) => { const i: Interactable = { space: 'house', position: new THREE.Vector3(x, y, z), radius: r, priority, prompt, interact }; ctx.interactables.add(i) }, need = (q: string, s: string) => () => st.phase === 'ready' || st.done.includes(q) || stage.on ? null : s
  add(CX - 3.2, 0, 3.2, 1.15, () => stage.on ? null : 'Out to the green', () => void leaveCafe(ctx), 0.6)
  add(CX - 0.4, 0.4, 2.0, 1.35, need('window', 'Take off the dust sheet'), () => void clear('window')); add(CX + 2, 0.4, 2.0, 1.75, need('bench', 'Take off the dust sheet'), () => void clear('bench')); add(CX + 4, 0.4, 0.3, 1.5, need('corner', 'Take off the dust sheet'), () => void clear('corner')); add(CX + 1.9, 0.8, -1.2, 1.7, need('counter', 'Pull the sheet off the counter'), () => void clear('counter')); add(CX - 3.7, 0.6, -0.1, 1.3, need('cup', 'Wash the cup somebody left'), () => void clear('cup'))
  // the shutters want the window reached first
  add(CX + 0.6, 1, 2.6, 1.9, () => st.phase === 'ready' || st.done.includes('shutters') || stage.on || !st.done.includes('window') && !st.done.includes('bench') ? null : 'Open the shutters', () => void clear('shutters'), 0.5)
}
export const cafeRoomSystem: System = {
  name: 'house-tearoom',
  setup(c) {
    ctx = c; c.save.slice<typeof WAS>('tearoom', { save: () => ({ phase: st.phase, done: st.done, cups: st.cups }), load: d => { st.phase = d.phase ?? 'shut'; st.done = d.done ?? []; st.cups = d.cups ?? []; order.clear(); drawOrders(); cloths.forEach(s => old.remove(s.g)); cloths.clear(); if (owned.has('cafe')) { showCups(); dress() } } })
    oldCups(); aw = awning(); home.scene.add(green.drum, fog, cups, aw); jobs(); c.events.on('space', () => { if (cafeRoom.inside && !home.items.some(p => p.room === 'cafe')) { have(); openZone('cafe'); refresh(true) } })
    const go = async () => { if (!cafeRoom.inside) await enterCafe(c) }
    dev({ group: 'Cafe', label: 'The tearoom, inside', find: 'cafe room tearoom sheets shut clear decorate', state: () => st.phase === 'ready' ? 'Clear, and yours' : `${JOBS.length - left()} of ${JOBS.length} jobs done`, actions: { Go: go, 'Shut up': async () => { cafeRoom.reset(); await go() }, 'Clear it now': async () => { cafeRoom.clearNow(); await go() }, Reveal: async () => { cafeRoom.reset(); await go(); for (const q of HIDDEN) for (const i of home.items) if (i.room === 'cafe' && i.q === q) delete i.q; st.done = [...JOBS]; home.items = home.items.filter(i => i.id !== '_left-cup'); dress(); openZone('cafe'); finish() }, Rain: () => { forced = !forced }, 'Serve everybody': async () => { cafeRoom.clearNow(); await go(); seats().forEach((s, i) => serve(s, { kind: i % 3 ? 'coffee' : 'matcha' })) }, 'Clear the tables': () => { order.clear(); drawOrders() } } })
    ;(globalThis as any).__tearoom = { cafeRoom, station, seats, pathTo, serve, hangCup, enterCafe, leaveCafe, clear, st, green, DIM, pose, FU, rain: (on: boolean) => { forced = on; fresh = true } }
  },
  update(c, dt) {
    const here = c.space.id === 'house' && zoneNow() === 'cafe'; green.drum.visible = here; old.visible = here; if (aw) aw.visible = here; AM.color.set('#fff3dc').lerp(tmp.set('#ff9d5c'), light.golden * 0.6).multiplyScalar((0.06 + 0.94 * light.day) * (1 - 0.45 * FU.uW.value)).add(tmp.set('#ffb765').multiplyScalar(0.13 * light.lamp * (1 - light.day))); fog.visible = here && (FU.uK.value > 0.01 || FU.uW.value > 0.01); cups.visible = here && !stage.on; if (!here) return
    for (let i = pulls.length - 1; i >= 0; i--) { const p = pulls[i], a = p.s.t; p.s.t = Math.min(1, a + dt / 1.5); p.s.pull(p.s.t, p.x, p.z); if (Math.random() < dt * 26) { const L = p.s.g.children[0] as THREE.Mesh, P = L.geometry.attributes.position, k = Math.random() * P.count | 0; puff(P.getX(k), P.getY(k), P.getZ(k), 1, 0.4) } if (p.s.t >= 1) { old.remove(p.s.g); (p.s.g.children[0] as THREE.Mesh).geometry.dispose(); cloths.delete(p.q); pulls.splice(i, 1); for (let n = 0; n < 6; n++) puff(p.x + Math.random() - 0.5, 0.05, p.z + Math.random() - 0.5, 1, 0.5) } }
    if (opening) { pose(Math.min(1, shutK + dt / 2.2)); if (shutK > 0.45 && DIM.on) { DIM.on = false; openZone('cafe') } if (shutK >= 1) opening = false }
    const eve = st.phase === 'ready' ? Math.max(0, 1 - light.day) * 0.75 + light.golden * 0.2 : 0; { const w = shower(c) ? 1 : 0; WET.k = fresh ? w : WET.k + Math.max(-dt / 6, Math.min(dt / 6, w - WET.k)); fresh = false; FU.uW.value = WET.k * Math.min(1, light.day * 2); green.view.uWet.value = FU.uW.value; FU.uT.value = c.time % 900 } if (look > 0 && (look -= dt) <= 0) reprobe()
    FU.uK.value += (eve - FU.uK.value) * Math.min(1, dt); FU.uC.value.copy(HU.uAmbE.value).multiplyScalar(1.2).add(tmp.set('#d8a468').multiplyScalar(0.16 * light.lamp))
    if (Math.abs(green.hour - c.clock.hour) > 0.75 && c.quality !== 'low' && !stage.on) takeGreen(c)
  },
}
const tmp = new THREE.Color(); void roomAt; void noise; void FURN; void snaps
