/** The garden at home. Till, plant, water in a sweep, wait as long as you like, pull. Hold E and walk to carry on down a row. */
import * as THREE from 'three'
import type { Collider, Ctx, Interactable, System } from '../core/types.ts'
import { heightAt, HALF, WORLD_SIZE } from '../world/layout.ts'
import { groundTexture } from '../world/groundcolor.ts'
import { Batch } from './batch.ts'
import { at, C, hash1, mix, n3, Sculpt, type RGB } from './geo.ts'
import { plantMat } from './materials.ts'
import { baseId, buildItem, CROSSES, isPerfect } from './models.ts'
import { growOf, kindOf, stageModel, treeModel, TREES } from './plants.ts'
import { bedModel, BL, BW, buttModel, fenceModel, gateModel, pegsModel, shedModel, signModel, soilModel, STANDS } from './props.ts'
import { after, burst, busy, chipBurst, collect, contact, ease, glint, ringPop, sound, tween } from './fx.ts'
import { dropFruit, extraGlints } from './wild.ts'
import { openWheel, wheelOpen, type WheelItem } from './wheel.ts'

const BEDS = [[-22.4, 70.3], [-22.4, 64.6], [-26.1, 70.3], [-26.1, 64.6], [-29.8, 70.3], [-29.8, 64.6]] as const, PRICE = [0, 0, 90, 180, 320, 520]
const TREES_AT = [[-36.3, 60.6], [-36.6, 64.9], [-36.4, 69.3], [-36.7, 73.7]] as const
const SOIL = 0.27, WET = 11 // game hours a watering lasts
interface Plot { k: number; bed: number; tree: boolean; x: number; y: number; z: number; tilled: boolean; id: string | null; stage: number; prog: number; wet: number; seedPerfect: boolean; out: string; v: number; pop: number; pull: number; sway: number; dark: number; it: Interactable; fruit?: number }
interface Slot { x: number; y: number; z: number; yaw: number; size: number; id: string | null; mesh: THREE.Object3D | null; it: Interactable }
const plots: Plot[] = [], slots: Slot[] = [], owned = [true, true, false, false, false, false], bedMesh: THREE.Object3D[] = [], pegs: THREE.Object3D[] = []; let ctx: Ctx, batch: Batch, soilT: THREE.InstancedMesh, soilU: THREE.InstancedMesh, dirty = true, clock = -1, seed = 'carrot', tick = 0
const open = (p: Plot) => p.tree || owned[p.bed], P = (p: Plot, h = 0.15) => new THREE.Vector3(p.x, p.y + h, p.z), W = () => ctx.spaces.world.scene
const isDay = () => ctx.clock.day * 24 + ctx.clock.hour
const neighbours = (p: Plot) => p.tree ? [] : plots.filter(q => q !== p && q.bed === p.bed && !q.tree && Math.hypot(q.x - p.x, q.z - p.z) < 1.2)
const friends = (p: Plot) => { if (!p.id) return 0; const a = kindOf(p.id), g = growOf(p.id)!; let n = 0; for (const q of neighbours(p)) if (q.id && q.stage > 0) { const b = kindOf(q.id); if (b === g.likes || growOf(q.id)!.likes === a) n++ } return n }

// ---------------------------------------------------------------- verbs
const say = (p: Plot): string | null => {
  if (!open(p) || wheelOpen() || p.pull) return null; const nm = p.id ? ctx.items.get(p.out).name.toLowerCase() : ''
  if (p.id && p.stage === 4) return p.tree ? `Shake the ${TREES[kindOf(p.id)].name}` : `${growOf(p.id)!.form === 'root' ? 'Pull' : 'Harvest'} ${nm}`
  if (p.id) return p.wet <= 0.2 ? `Water ${ctx.items.get(baseId(p.id)).name.toLowerCase()}` : null
  if (!p.tilled) return 'Turn the soil'
  const s = plantable(p.tree); if (!s.length) return null; if (!s.some(i => i.id === seed)) return 'Choose what to plant'; return `Plant ${ctx.items.get(seed).name.toLowerCase()}`
}
type Mode = 'till' | 'plant' | 'water' | 'harvest'
const modeOf = (p: Plot): Mode | null => !open(p) || p.pull ? null : p.id ? p.stage === 4 ? 'harvest' : p.wet <= 0.2 ? 'water' : null : p.tilled ? 'plant' : 'till'
const plantable = (tree: boolean): WheelItem[] => ctx.inventory.all().filter(i => { const g = growOf(i.id); return g && ctx.items.get(i.id).growsInto && (g.form === 'tree') === tree }).map(i => { const g = growOf(i.id)!, l = ctx.items.get(g.likes).name.toLowerCase(); return { id: i.id, n: i.n, note: `Likes company: ${l}. ${g.hours < 2.3 ? 'Quick' : g.hours < 3.3 ? 'Steady' : 'Takes its time'}${g.again ? ', keeps giving' : ''}` } })
let brush: Mode | null = null, brushAt = 0, brushTree = false
function use(p: Plot) {
  if (busy()) return; const m = modeOf(p); if (!m) return
  if (m === 'plant') { const s = plantable(p.tree); if (!s.some(i => i.id === seed)) { openWheel(ctx, 'Plant', s, id => { seed = id; doPlant(p, true) }, seed); return } doPlant(p, true); brush = 'plant' }
  else if (m === 'till') { doTill(p, true); brush = 'till' } else if (m === 'harvest') { p.tree ? doShake(p) : doHarvest(p, true); brush = p.tree ? null : 'harvest' } else { brush = 'water'; pour.t = 0; pour.min = 0.5; pour.next = 0 }
  brushTree = p.tree; brushAt = ctx.time + 0.42
}
const doing = (first: boolean, kind: 'dig' | 'place' | 'pluck', p: Plot, f: () => void) => { if (first) contact(kind, P(p), f); else f() }
function doTill(p: Plot, first = false) {
  const go = (q: Plot, d: number) => after(d, () => { if (q.tilled) return; q.tilled = true; q.sway = 0; dirty = true; sound('dig', P(q), 0.9 + Math.random() * 0.2, 0.8); chipBurst(P(q, 0.1), '#6b452c', { n: 9, speed: 1.7, up: 3.2, size: 0.09 }); burst('dust', P(q), { n: 5, speed: 1, up: 0.6, size: 0.4, colors: ['#8a6545'] }) })
  doing(first, 'dig', p, () => { go(p, 0); if (first && !p.tree) { const n = neighbours(p).find(q => Math.abs(q.z - p.z) < 0.1 && !q.tilled); if (n) go(n, 0.12) } })
}
function doPlant(p: Plot, first = false) {
  if (!ctx.inventory.count(seed)) return; const id = seed
  doing(first, 'place', p, () => {
    if (p.id || !ctx.inventory.remove(id, 1)) return; p.pull = 1; const m = buildItem(id, 1), a = ctx.player.position.clone().add(new THREE.Vector3(0, 0.6, 0)), b = P(p, 0.05); W().add(m)
    tween(0.26, k => { m.position.lerpVectors(a, b, k); m.position.y += Math.sin(k * Math.PI) * 0.55; m.scale.setScalar(0.34 * (1 - k * 0.45)); m.rotation.y = k * 5 }, () => {
      m.removeFromParent(); p.pull = 0; Object.assign(p, { id: baseId(id), seedPerfect: isPerfect(id), out: baseId(id), stage: 0, prog: 0, pop: 0, v: Math.floor(Math.random() * 3) }); dirty = true
      sound('plant', b, 0.95 + Math.random() * 0.15, 0.9); chipBurst(b, '#6b452c', { n: 5, speed: 1, up: 2, size: 0.06 }); ringPop(b, '#cfe89a', 0.8); ctx.events.emit('crop:plant', { id })
    })
  })
}
function pops(p: Plot, n: number, from: THREE.Vector3, up: number) {
  const id = p.out, g = growOf(id)!, best = isPerfect(id); for (let i = 0; i < n; i++) collect(best && i > 0 ? baseId(id) : id, from, { delay: i * 0.085, size: Math.min(0.8, Math.max(0.36, g.size * (g.form === 'flower' ? 0.7 : 0.9))), up: up + i * 0.08, model: buildItem(best && i > 0 ? baseId(id) : id, 1) })
  if (best) { after(0.1, () => { burst('spark', from, { n: 26, speed: 2.4, up: 3, size: 0.16, life: 0.8, colors: ['#ffd25e', '#fff3c4'] }); ringPop(from, '#ffd25e', 2.2); sound('gem', from, 1.2, 0.6) }); ctx.ui.toast(ctx.items.get(id).name, { icon: ctx.items.icon(id), kind: 'good' }) }
  else if (CROSSES.some(c => c.id === id)) ctx.ui.toast(`${ctx.items.get(id).name}. The neighbours have been talking`, { icon: ctx.items.icon(id), kind: 'good' })
}
function doHarvest(p: Plot, first = false) {
  const g = growOf(p.id!)!, n = g.yield + (friends(p) ? 1 : 0), root = g.form === 'root', big = g.form === 'vine' || g.form === 'head', f = P(p, root ? 0 : 0.2); p.pull = 0.01
  const out = () => {
    pops(p, n, f, root ? 1.15 : 0.8); ctx.events.emit('crop:harvest', { id: p.out, n }); sound(root || big ? 'pluck' : 'pick', f, root ? 0.85 : big ? 0.7 : 1, 1); if (root) sound('dig', f, 1.5, 0.4); chipBurst(P(p, 0.05), '#6b452c', { n: root ? 14 : big ? 9 : 3, speed: root ? 2.2 : 1.5, up: root ? 4.2 : 2.4, size: root ? 0.085 : 0.06 }); burst('leaf', P(p, 0.35), { n: 8, speed: 1.7, up: 1.6, size: 0.12, life: 0.8, colors: ['#8fc24c', '#5c9a3a', ctx.items.get(p.out).color] })
    p.pull = 0; if (g.again) { p.stage = 2; p.prog = 0; p.out = baseId(p.id!); p.pop = 0.35 } else { p.id = null; p.prog = 0; p.stage = 0 } dirty = true
  }
  if (root) { // it resists: two tugs, then gives
    let t1 = false; if (first) ctx.player.act('pluck', f); tween(first ? 0.44 : 0.24, k => { const tug = Math.abs(Math.sin(k * Math.PI * 2)) * (0.4 + k * 0.6); p.pull = 0.01 + tug; dirty = true; if (!t1 && k > 0.28) { t1 = true; sound('rustle', f, 1.4, 0.5); chipBurst(P(p, 0.03), '#6b452c', { n: 4, speed: 0.8, up: 1.3, size: 0.05 }) } }, out)
  } else { tween(0.14, k => { p.pull = 0.01 + k * 0.5; dirty = true }); doing(first, 'pluck', p, () => first ? out() : after(0.1, out)) }
}
function doShake(p: Plot) {
  const g = growOf(p.id!)!, t = treeModel(kindOf(p.id!), 1, p.v % 2), n = g.yield + (p.out !== p.id ? 1 : 0); p.pull = 0.01
  contact('shake', P(p, 1.2), () => { p.sway = 0.001; sound('rustle', P(p, 1.5), 0.85); burst('leaf', P(p, 2.4), { n: 20, speed: 1.5, up: 0.5, radius: 1.1, size: 0.13, life: 1.6, gravity: 1.3, colors: ['#7fb545', '#a9cf5a', '#5c8f3a'] })
    for (let i = 0; i < n; i++) after(0.06 + i * 0.09, () => { const a = t.anchors[i % t.anchors.length]; dropFruit(isPerfect(p.out) && i ? baseId(p.out) : p.out, new THREE.Vector3(p.x + a[0], p.y + a[1] - 0.2, p.z + a[2]), g.size * 1.1, new THREE.Vector3((ctx.player.position.x - p.x) * 0.2 + Math.random() - 0.5, 0.5, (ctx.player.position.z - p.z) * 0.2 + Math.random() - 0.5)) })
    ctx.events.emit('crop:harvest', { id: p.out, n }); p.stage = 3; p.prog = 0; p.out = p.id!; p.pull = 0; dirty = true })
}
// ---------------------------------------------------------------- the can
const pour = { t: 0, min: 0, next: 0, drip: 0 }, F = new THREE.Vector3(), R0 = new THREE.Vector3()
function water(dt: number) {
  const pl = ctx.player, held = ctx.input.down('interact'); pour.t += dt; if (!held && pour.t > pour.min) { brush = null; return }
  if (ctx.time >= pour.next) { pour.next = ctx.time + 0.8; pl.act('water', F); sound('water', F, 0.95 + Math.random() * 0.1, 0.7) } if (pour.t < 0.2) return
  F.set(pl.position.x + Math.sin(pl.yaw) * 1.05, pl.position.y, pl.position.z + Math.cos(pl.yaw) * 1.05); pour.drip += dt * 60
  while (pour.drip > 1) { pour.drip--; R0.set(pl.position.x + Math.sin(pl.yaw) * 0.62, pl.position.y + 0.62, pl.position.z + Math.cos(pl.yaw) * 0.62); burst('drop', R0, { n: 1, speed: 0.6, up: 0.9, size: 0.075, radius: 0.1, life: 0.55, gravity: 7, colors: ['#bfe8f2', '#8fd0e4', '#ffffff'] }) }
  for (const p of plots) if (open(p) && (p.tilled || p.tree) && Math.hypot(p.x - F.x, p.z - F.z) < (p.tree ? 1.5 : 1.2) && p.wet < WET - 0.5) { p.wet = WET; dirty = true; sound('water', P(p), 1.3 + Math.random() * 0.3, 0.35); if (p.id) { p.sway = 0.001; burst('spark', P(p, 0.3), { n: 3, speed: 0.6, up: 0.9, size: 0.08, life: 0.45, colors: ['#d8f4ff'] }) } burst('dust', P(p, 0.05), { n: 3, speed: 0.6, up: 0.2, size: 0.3, colors: ['#5a3d2c'] }) }
}
function sweep() { // hold E and walk: the same job, plot after plot
  if (!brush || brush === 'water') return; if (!ctx.input.down('interact')) { brush = null; return } if (ctx.time < brushAt) return
  const pl = ctx.player; F.set(pl.position.x + Math.sin(pl.yaw) * 1.0, 0, pl.position.z + Math.cos(pl.yaw) * 1.0); let best: Plot | null = null, bd = 1.45; for (const p of plots) if (p.tree === brushTree && modeOf(p) === brush) { const d = Math.hypot(p.x - F.x, p.z - F.z); if (d < bd) { bd = d; best = p } }
  if (!best) return; brushAt = ctx.time + (brush === 'harvest' ? 0.15 : 0.19); if (brush === 'till') doTill(best); else if (brush === 'plant') { if (!ctx.inventory.count(seed)) { brush = null; return } doPlant(best) } else doHarvest(best)
}
// ---------------------------------------------------------------- growing
function ripen(p: Plot) {
  const id = p.id!, f = friends(p), x = CROSSES.find(c => c.of === id && neighbours(p).some(q => q.id && kindOf(q.id) === c.mate && q.stage >= 2)); p.out = x && Math.random() < 0.3 ? x.id : id; if (Math.random() < 0.05 + f * 0.09 + (p.seedPerfect ? 0.18 : 0)) p.out = `perfect-${p.out}`
}
function grow() {
  const now = isDay(); if (clock < 0) clock = now; const dh = Math.max(0, now - clock); clock = now; if (!dh) return; let shown = 0
  for (const p of plots) {
    if (!open(p) || p.wet <= 0) continue; const d = Math.min(dh, p.wet), was = p.wet; p.wet -= d; if (was > 0.2 && p.wet <= 0.2) dirty = true; if (!p.id || p.stage >= 4 || p.pull) continue
    p.prog += d / (growOf(p.id)!.hours * (1 - Math.min(0.24, friends(p) * 0.12))); let up = 0; while (p.prog >= 1 && p.stage < 4) { p.prog--; p.stage++; up++; if (p.stage === 4) ripen(p) } if (!up) continue
    const near = ctx.space.id === 'world' && Math.hypot(p.x - ctx.player.position.x, p.z - ctx.player.position.z) < 34; p.pop = near ? -0.05 - shown * 0.09 : 1; if (near) { shown++; const s = p.stage; after(0.05 + shown * 0.09, () => { sound('grow', P(p), 0.8 + s * 0.12, 0.6); burst('leaf', P(p, 0.25), { n: 5, speed: 1.1, up: 1.7, size: 0.09, life: 0.7, colors: ['#a9cf5a', '#d6ec8a'] }); if (s === 4) ringPop(P(p, 0.4), isPerfect(p.out) ? '#ffd25e' : '#e9f7b8', 1.3) }) } dirty = true
  }
}
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color()
function draw() {
  batch.begin(); let t = 0, u = 0
  for (const p of plots) {
    if (!open(p)) continue
    if (!p.tree) { M.compose(V.set(p.x, p.y, p.z), Q.identity(), S.set(1, 1, 1)); const m = p.tilled ? soilT : soilU, i = p.tilled ? t++ : u++; m.setMatrixAt(i, M); const w = 1 - 0.52 * p.dark; m.setColorAt(i, col.setRGB(w, w * 0.96, w * 0.95)) }
    if (!p.id) continue; const k = p.pop < 0 ? 0.001 + ease.spring(1) * 0.72 : p.pop < 1 ? 0.72 + 0.28 * ease.spring(p.pop) : 1, st = p.pop > 0 && p.pop < 1 ? 1 + 0.35 * Math.exp(-p.pop * 7) * Math.cos(p.pop * 17) : 1, root = growOf(p.id)!.form === 'root', pl = p.pull * (root ? 0.32 : -0.24), w = p.sway > 0 && p.sway < 1.2 ? Math.sin(p.sway * 21) * Math.exp(-p.sway * 4) * (p.tree ? 0.05 : 0.16) : 0
    const h1 = hash1(p.k * 7 + 3), h2 = hash1(p.k * 11 + 5), big = p.tree ? 1 : 0.92 + h1 * 0.34, jx = p.tree ? 0 : (h1 - 0.5) * 0.2, jz = p.tree ? 0 : (h2 - 0.5) * 0.2
    M.compose(V.set(p.x + jx, p.y + (root ? p.pull * 0.05 : 0), p.z + jz), Q.setFromEuler(E.set(w + (h2 - 0.5) * 0.12, p.k * 2.4, w * 0.6)), S.set(k * (1 - pl * 0.4) / Math.sqrt(st), k * st * (1 + pl), k * (1 - pl * 0.4) / Math.sqrt(st)).multiplyScalar(big))
    for (const q of stageModel(p.stage === 4 ? p.out : p.id, p.stage, p.v)) batch.add(q.parts, M2.multiplyMatrices(M, q.m))
  }
  batch.end(); for (const [m, n] of [[soilT, t], [soilU, u]] as const) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true } dirty = false
}
// ---------------------------------------------------------------- beds you can buy, and things on show
function setBed(i: number, pop = false) {
  bedMesh[i].visible = owned[i]; pegs[i].visible = !owned[i] && (i === 0 || owned[i - 1]); if (pegs[i + 1] && owned[i] && !owned[i + 1]) pegs[i + 1].visible = true; dirty = true; for (const c of bedCols[i]) owned[i] ? ctx.spaces.world.colliders.add(c) : ctx.spaces.world.colliders.delete(c)
  if (pop) { const m = bedMesh[i]; tween(0.6, k => m.scale.set(1, Math.max(0.01, ease.spring(k)), 1)); const p = m.position.clone(); for (let q = 0; q < 6; q++) after(q * 0.05, () => { V.set(p.x + (hash1(q) - 0.5) * BW, p.y + 0.2, p.z + (hash1(q + 7) - 0.5) * BL); burst('dust', V, { n: 5, speed: 1.4, up: 0.8, size: 0.5, colors: ['#a98a66'] }); chipBurst(V, '#6b452c', { n: 5 }); sound('craft', V, 0.8 + q * 0.08, 0.5) }) }
}
const bedCols: Collider[][] = []
function setSlot(s: Slot, id: string | null, pop = false) { s.mesh?.removeFromParent(); s.mesh = null; s.id = id; if (!id || !ctx.items.has(id)) return; const m = ctx.items.model(id), b = new THREE.Box3().setFromObject(m), z = b.getSize(V), k = s.size / Math.max(z.x, z.y, z.z, 0.01); m.traverse(o => { o.castShadow = true; o.receiveShadow = true }); m.position.set(s.x, s.y, s.z); m.rotation.y = s.yaw; m.scale.setScalar(k); W().add(m); s.mesh = m; if (pop) tween(0.55, t => { const e = ease.spring(t); m.scale.set(k * (2 - e), k * e, k * (2 - e)) }) }
function onSlot(s: Slot) {
  if (busy()) return; const p = new THREE.Vector3(s.x, s.y + 0.15, s.z)
  if (s.id) { const id = s.id; contact('pick', p, () => { setSlot(s, null); collect(id, p, { size: s.size, up: 0.4 }) }); return }
  const all = ctx.inventory.all().filter(i => ctx.items.get(i.id).category !== 'furniture').sort((a, b) => ctx.items.get(b.id).rarity - ctx.items.get(a.id).rarity)
  openWheel(ctx, 'Put on show', all.map(i => ({ id: i.id, n: i.n, note: ctx.items.get(i.id).desc })), id => contact('place', p, () => { if (!ctx.inventory.remove(id, 1)) return; setSlot(s, id, true); sound('place', p); burst('dust', p, { n: 5, speed: 0.8, up: 0.3, size: 0.22, colors: ['#d9cdb4'] }) }))
}
/** Turns the ground inside the fence to trodden earth and straw, in the one map that terrain and grass both read. */
function clearGrass() {
  const tex = groundTexture(), d = tex.image.data as Uint8Array, N = tex.image.width as number, to = (v: number) => Math.round((v + HALF) / WORLD_SIZE * N - 0.5), srgb = [142, 116, 78]
  for (let j = to(60); j <= to(75.6); j++) for (let i = to(-33.4); i <= to(-18.4); i++) { const x = (i + 0.5) / N * WORLD_SIZE - HALF, z = (j + 0.5) / N * WORLD_SIZE - HALF, e = Math.min(x + 33, -18.9 - x, z - 60.4, 75.2 - z) + (hash1(i * 31 + j) - 0.5) * 0.9; if (e < 0) continue; const k = (j * N + i) * 4, f = Math.min(1, e * 0.9), g = 0.85 + hash1(i * 7 + j * 13) * 0.3; for (let q = 0; q < 3; q++) d[k + q] = Math.round(d[k + q] * (1 - f) + srgb[q] * g * f); d[k + 3] = Math.round(d[k + 3] * (1 - f)) }
  for (const [x, z] of TREES_AT) { const k = (to(z) * N + to(x)) * 4; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) d[k + a * 4 + b * N * 4 + 3] *= 0.25 }
  tex.needsUpdate = true
}
/** Stepping stones, straw, pots, a few loose leaves: what makes a garden look used. */
function dressing() {
  const s = new Sculpt(0.75), y = (x: number, z: number) => heightAt(x, z), lay = (x: number, z: number, r: number, k: number) => s.ball(r, (_u, v, p) => mix(mix(C('#8c867c'), C('#c4bcac'), n3(p[0] * 9 + k, p[1] * 9, p[2] * 9)), C('#7f9a4c'), v > 0.4 && n3(p[0] * 5, k, p[2] * 5) > 0.62 ? 0.5 : 0), { nu: 12, nv: 8, s: [0.1, 0, 0, 0], m: at(x, y(x, z) + 0.005, z, 0, k, 0, [1.15, 0.16, 0.9]), f: (a, b, c) => Math.pow(Math.abs(a) ** 3 + Math.abs(b) ** 3 + Math.abs(c) ** 3, -1 / 3) * (0.86 + 0.24 * n3(a * 1.6 + k, b, c * 1.6)) })
  let k = 1; for (let i = 0; i < 17; i++) lay(-17.6 - i * 0.86, 67.45 + Math.sin(i * 1.7) * 0.2, 0.33 + hash1(i) * 0.09, k++); for (const x of [-24.25, -27.95]) for (let i = 0; i < 14; i++) if (Math.abs(61.4 + i * 0.9 - 67.45) > 0.6) lay(x + Math.sin(i * 2.1 + x) * 0.13, 61.6 + i * 0.9, 0.27 + hash1(i + 30) * 0.09, k++)
  for (let i = 0; i < 420; i++) { const x = -32.2 + hash1(i) * 13, z = 61 + hash1(i + 1000) * 13.6, a = hash1(i + 2000) * 6.3; s.tube([[-0.09, 0, 0], [0, 0.012, 0.01], [0.09, 0, 0]], 0.0065, mix(C('#b99a54'), C('#ead48c'), hash1(i + 9)), { nu: 4, nv: 2, m: at(x, y(x, z) + 0.022, z, 0, a, 0, 0.7 + hash1(i + 5)), s: [0.2, 0, 0, 0] }) }
  const tuft = (x: number, z: number, n: number, c: RGB, d: RGB, h: number, q: number) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + q; s.leaf({ m: at(x + Math.sin(a) * 0.07, y(x, z) - 0.02, z + Math.cos(a) * 0.07, 0, a, 0).multiply(at(0, 0, 0, 0.2 + hash1(i + q) * 0.7, 0, 0)), len: h * (0.7 + hash1(i * 3 + q) * 0.5), w: 0.022, bend: 0.8, c, c2: d, veins: 0, nu: 2, nv: 4 }) } }
  for (let i = 0; i < 74; i++) { const side = i % 4, t = hash1(i + 60), x = side === 0 ? -32.3 : side === 1 ? -18.9 : -32.3 + t * 13.4, z = side === 2 ? 60.9 : side === 3 ? 74.2 : 60.9 + t * 13.3; if (Math.abs(z - 67.4) < 1.1 && side < 2) continue; tuft(x + (hash1(i) - 0.5) * 0.4, z + (hash1(i + 5) - 0.5) * 0.4, 13, C('#4f8a3a'), C('#b4d65c'), 0.34 + hash1(i + 8) * 0.24, i) }
  for (const [bx, bz] of BEDS) for (let i = 0; i < 9; i++) { const q = i % 2 ? 1 : -1, z = bz + (hash1(i + bx) - 0.5) * BL * 0.95; tuft(bx + q * (BW / 2 + 0.12), z, 6, C('#5a9140'), C('#b9d862'), 0.17 + hash1(i + bz) * 0.12, i + bx) }
  // chamomile and thyme that have crept into the paths
  for (let i = 0, k2 = 0; i < 240 && k2 < 46; i++) { const cx = -32 + hash1(i + 500) * 12.8, cz = 61 + hash1(i + 900) * 13.2; if (BEDS.some(([bx, bz]) => Math.abs(cx - bx) < BW / 2 + 0.2 && Math.abs(cz - bz) < BL / 2 + 0.2) || Math.abs(cz - 67.45) < 0.45 || Math.abs(cx + 24.25) < 0.35 || Math.abs(cx + 27.95) < 0.35) continue; k2++
    const R = 0.22 + hash1(i + 3) * 0.3, n = Math.round(26 + R * 70); for (let j = 0; j < n; j++) { const a = j * 2.4, r = R * Math.sqrt(j / n) * (0.8 + hash1(j + i) * 0.35), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, g = y(x, z), h = 0.02 + hash1(j * 3 + i) * 0.05; for (let q = 0; q < 3; q++) s.leaf({ m: at(x, g + h * 0.4, z, 0, a + q * 2.1, 0).multiply(at(0, 0, 0, 0.9, 0, 0)), len: 0.07, w: 0.02, bend: 0.5, c: C('#4f8a3f'), c2: C('#a9cf62'), veins: 0, vein: 0, nu: 2, nv: 3, s: [0.2, 0.6, 0, 0] })
      if (j % 6 === 2) { for (let q = 0; q < 6; q++) s.leaf({ m: at(x, g + h + 0.045, z, 0, q * 1.047 + a, 0).multiply(at(0, 0, 0, 1.35, 0, 0)), len: 0.034, w: 0.011, bend: 0.2, tip: 0.5, c: C('#fffaf0'), c2: C(i % 3 ? '#ffffff' : '#e9c8ee'), veins: 0, vein: 0, nu: 2, nv: 3, s: [0.1, 0.7, 0, 0] }); s.ball(0.011, C('#f2bf3a'), { nu: 6, nv: 5, m: at(x, g + h + 0.05, z) }) } } }
  const pot = (x: number, z: number, r: number, h: number, a: RGB, b: RGB, kind: number) => { const g = y(x, z); s.lathe([[0, 0], [r * 0.7, 0], [r * 0.98, h * 0.82], [r * 1.12, h * 0.85], [r * 1.12, h], [r * 0.94, h], [r * 0.9, h * 0.84], [0, h * 0.82]], (_u, v, p) => v > 0.85 ? C('#4a3222') : mix(mix(a, b, n3(p[0] * 8 + x, p[1] * 8, p[2] * 8)), C('#e8dfcc'), n3(p[0] * 5, p[1] * 5 + x, p[2] * 5) > 0.7 ? 0.45 : 0), { nu: 24, nv: 20, m: at(x, g, z), s: [0.25, 0, 0, 0] }); return at(x, g + h * 0.8, z, 0, kind, 0) }
  const pots: [THREE.Matrix4, string, number][] = [[pot(-17.75, 66.2, 0.27, 0.42, C('#b0583a'), C('#dc9068'), 1), 'lavender', 0.8], [pot(-17.7, 68.75, 0.24, 0.36, C('#4a7f86'), C('#8fc0bc'), 2), 'daisy', 0.85], [pot(-28.1, 61.4, 0.22, 0.32, C('#b0583a'), C('#dc9068'), 4), 'foxglove', 0.75], [pot(-31.9, 73.6, 0.3, 0.44, C('#b0583a'), C('#dc9068'), 3), 'sunflower', 0.8], [pot(-19.6, 73.7, 0.25, 0.36, C('#c9a24a'), C('#ecd08a'), 5), 'poppy', 0.85]]
  const g = new THREE.Mesh(s.geometry(), plantMat); g.receiveShadow = true; W().add(g); const b = new Batch(true); b.begin(); for (const [m, id, q] of pots) for (const p of stageModel(id, 4, 1)) b.add(p.parts, m.clone().scale(new THREE.Vector3(q, q, q)).multiply(p.m)); b.end(); W().add(b.group)
}
export const gardenPlots = plots, gardenSlots = slots
export const gardenSystem: System = {
  name: 'gather-garden',
  setup(c) {
    ctx = c; clearGrass(); batch = new Batch(true); W().add(batch.group); const cols = c.spaces.world.colliders, mesh = (g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0) => { const m = new THREE.Mesh(g, plantMat); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); m.rotation.y = ry; W().add(m); return m }
    const soil = (t: boolean) => { const m = new THREE.InstancedMesh(soilModel(t), plantMat, 48); m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, col.set('#fff')); W().add(m); return m }; soilT = soil(true); soilU = soil(false)
    const bedG = [bedModel(3), bedModel(11)], pegG = pegsModel(), sign = signModel()
    BEDS.forEach(([x, z], i) => {
      let y = 0; for (const a of [-1, 1]) for (const b of [-1, 0, 1]) y += heightAt(x + a, z + b * 2) / 6; bedMesh.push(mesh(bedG[i % 2], x, y, z)); const g = new THREE.Group(); g.add(new THREE.Mesh(pegG, plantMat), sign.clone()); g.children[1].position.set(0.4, 0, -BL / 2 + 0.5); g.children[1].rotation.y = 0.3; g.position.set(x, y, z); W().add(g); pegs.push(g); bedCols.push([{ kind: 'box', x, z, hx: BW / 2 + 0.02, hz: BL / 2 + 0.02, y0: y - 1, y1: y + 0.3 }])
      for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) plots.push({ k: plots.length, bed: i, tree: false, x: x - 0.5 + q, y: y + SOIL, z: z - 1.53 + r * 1.02, tilled: false, id: null, stage: 0, prog: 0, wet: 0, seedPerfect: false, out: '', v: 0, pop: 1, pull: 0, sway: 9, dark: 0, it: null! })
      if (PRICE[i]) c.interactables.add({ space: 'world', position: new THREE.Vector3(x, y + 0.3, z), radius: 2.4, priority: -0.1, hold: 0.45, prompt: () => pegs[i].visible ? c.inventory.petals >= PRICE[i] ? `Build a bed (${PRICE[i]} petals)` : `A bed here costs ${PRICE[i]} petals` : null, interact: () => { if (owned[i] || c.inventory.petals < PRICE[i]) return; c.inventory.petals -= PRICE[i]; owned[i] = true; contact('craft', bedMesh[i].position, () => setBed(i, true)) } })
    })
    for (const [x, z] of TREES_AT) plots.push({ k: plots.length, bed: -1, tree: true, x, y: heightAt(x, z), z, tilled: true, id: null, stage: 0, prog: 0, wet: 0, seedPerfect: false, out: '', v: 0, pop: 1, pull: 0, sway: 9, dark: 0, it: null! })
    for (const p of plots) { p.it = { space: 'world', position: P(p), radius: p.tree ? 2 : 1.75, priority: p.tree ? 0 : 0.05, prompt: () => say(p), interact: () => use(p) }; c.interactables.add(p.it) }
    { const s = new Sculpt(0.8); for (const p of plots) if (p.tree) for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, r = 0.66 + hash1(i + p.k) * 0.07, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; s.ball(0.14 + hash1(i * 3 + p.k) * 0.05, mix(C('#837d74'), C('#c0b8a8'), hash1(i + p.k * 3)), { nu: 9, nv: 7, s: [0.1, 0, 0, 0], m: at(x, heightAt(x, z) + 0.03, z, 0, i, 0, [1.1, 0.7, 0.9]), f: (q, w, e) => 0.8 + 0.35 * n3(q * 2 + i, w * 2, e * 2) }) }
      for (const p of plots) if (p.tree) s.lathe([[0.7, -0.05], [0.5, 0.05], [0.25, 0.08], [0, 0.09]], (_u, _v, q) => mix(C('#4a2f20'), C('#8a5d3c'), n3(q[0] * 14 + p.k, q[1] * 14, q[2] * 14)), { nu: 26, nv: 8, m: at(p.x, p.y, p.z), s: [0.04, 0, 0, 0] }); mesh(s.geometry(), 0, 0, 0) }
    // the shed, the butt, the fence and the gate
    const obj = (o: THREE.Object3D, x: number, z: number, ry = 0) => { o.position.set(x, heightAt(x, z), z); o.rotation.y = ry; W().add(o); return o }; obj(shedModel(), -30.6, 59.3, 0); cols.add({ kind: 'box', x: -30.6, z: 59.3, hx: 1.4, hz: 1.12 }); obj(buttModel(), -28.65, 59.95); cols.add({ kind: 'circle', x: -28.65, z: 59.95, r: 0.45 }); obj(gateModel(), -18.62, 67.45, Math.PI / 2); for (const q of [-0.76, 0.76]) cols.add({ kind: 'circle', x: -18.7, z: 67.45 + q, r: 0.12 })
    const run: { a: [number, number]; b: [number, number] }[] = [{ a: [-18.6, 66.6], b: [-18.6, 63.6] }, { a: [-18.6, 63.6], b: [-20.7, 60.6] }, { a: [-20.7, 60.6], b: [-27.9, 60.5] }, { a: [-32.6, 60.6], b: [-32.6, 66.5] }, { a: [-32.6, 68.4], b: [-32.6, 74.7] }, { a: [-32.6, 74.7], b: [-18.6, 74.7] }, { a: [-18.6, 74.7], b: [-18.6, 68.3] }]
    mesh(fenceModel(run, heightAt), 0, 0, 0); for (const { a, b } of run) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 1.2); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = heightAt(x, z); cols.add({ kind: 'box', x, z, hx: L / n / 2, hz: 0.06, yaw: -Math.atan2(b[1] - a[1], b[0] - a[0]), y0: y - 1, y1: y + 0.72 }) } }
    dressing()
    const slot = (x: number, y: number, z: number, yaw: number, size: number) => { const s: Slot = { x, y, z, yaw, size, id: null, mesh: null, it: null! }; s.it = { space: 'world', position: new THREE.Vector3(x, y, z), radius: 1.35, priority: -0.02, prompt: () => wheelOpen() ? null : s.id ? `Take the ${c.items.get(s.id).name.toLowerCase()}` : 'Put something on show', interact: () => onSlot(s) }; c.interactables.add(s.it); slots.push(s) }
    const stand = (k: keyof typeof STANDS, x: number, z: number, ry: number, r: number) => { const o = obj(STANDS[k].build(), x, z, ry); if (r) cols.add({ kind: 'circle', x, z, r }); return o.position.y + STANDS[k].top }
    const sx = -25.9, sz = 73.95, sy = stand('shelf', sx, sz, Math.PI, 0); cols.add({ kind: 'box', x: sx, z: sz, hx: 1.7, hz: 0.28 }); for (let i = 0; i < 5; i++) slot(sx - 1.36 + i * 0.68, sy, sz, Math.PI, 0.44)
    slot(-17.3, stand('plinth', -17.3, 70.2, 0, 0.34), 70.2, -1.2, 0.62); slot(-17.3, stand('plinth', -17.3, 65.0, 0, 0.34), 65.0, 1.5, 0.62); slot(-22.6, stand('plinth', -22.6, 61.35, 0, 0.34), 61.35, 0, 0.62)
    for (const [x, z] of [[-31.75, 62.1], [-31.8, 63.1]]) { const y = stand('crate', x, z, 1.4 + z, 0.36); const j = STANDS.jar.build(); j.position.set(x, y, z); W().add(j); slot(x, y + 0.05, z, 1.6, 0.27) }
    for (const q of slots.slice(5, 8)) q.size = 0.6
    // what the last tenant left growing
    const left: [number, string, number][] = [[0, 'carrot', 4], [1, 'lavender', 4], [2, 'carrot', 4], [3, 'strawberry', 4], [4, 'carrot', 4], [5, 'cabbage', 3], [6, 'daisy', 2], [7, 'tomato', 3]]; for (const [i, id, s] of left) Object.assign(plots[i], { tilled: true, id, out: id, stage: s, v: i % 3 }); Object.assign(plots[49], { id: 'apple', out: 'apple', stage: 4, v: 0 })
    for (let i = 0; i < 6; i++) setBed(i)
    setSlot(slots[5], 'pumpkin'); setSlot(slots[6], 'amethyst'); setSlot(slots[7], 'riverstone'); setSlot(slots[1], 'pinecone'); setSlot(slots[3], 'feather') // the last tenant left a few things
    c.save.slice<{ owned: boolean[]; t: number; seed: string; plots: any[][]; show: (string | null)[] }>('garden', {
      save: () => ({ owned: [...owned], t: isDay(), seed, plots: plots.map(p => [+p.tilled, p.id, p.stage, +p.prog.toFixed(3), +p.wet.toFixed(2), +p.seedPerfect, p.out, p.v]), show: slots.map(s => s.id) }),
      load: d => { d.owned.forEach((o, i) => { owned[i] = o }); for (let i = 0; i < 6; i++) setBed(i); clock = d.t; if (d.seed) seed = d.seed; d.plots.forEach((q, i) => { const p = plots[i]; if (!p) return; const ok = !q[1] || growOf(q[1]); Object.assign(p, { tilled: !!q[0], id: ok ? q[1] : null, stage: q[2], prog: q[3], wet: q[4], seedPerfect: !!q[5], out: q[6], v: q[7], pop: 1, pull: 0 }) }); d.show.forEach((id, i) => { if (slots[i]) setSlot(slots[i], id) }); dirty = true },
    })
    extraGlints.add(() => { for (const p of plots) if (p.id && p.stage === 4 && isPerfect(p.out)) glint.add(p.x, p.y + 0.5, p.z, hash1(p.k), 3) })
  },
  update(c, dt) {
    tick -= dt; if (tick < 0) { tick = 0.25; grow() } if (c.space.id !== 'world') { brush = null; return }
    if (Math.hypot(c.player.position.x + 25, c.player.position.z - 67) > 90 && !dirty) return
    if (brush === 'water') water(dt); else sweep()
    if (c.input.pressed('secondary') && !c.input.locked && !c.ui.openPanel && !wheelOpen()) { const p = plots.find(q => open(q) && !q.id && q.tilled && Math.hypot(q.x - c.player.position.x, q.z - c.player.position.z) < 2.2); if (p) openWheel(c, 'Plant', plantable(p.tree), id => { seed = id; doPlant(p, true) }, seed) }
    let anim = false; for (const p of plots) { if (p.pop < 1) { p.pop = Math.min(1, p.pop + dt * 1.5); anim = true } if (p.sway > 0 && p.sway < 1.2) { p.sway += dt; anim = true } const t = p.wet > 0.2 ? 1 : 0; if (Math.abs(p.dark - t) > 0.01) { p.dark += (t - p.dark) * Math.min(1, dt * 7); anim = true } }
    if (dirty || anim) draw()
  },
}
