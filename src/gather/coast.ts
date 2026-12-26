/** What one does on the bare parts of the Saltings, more than picking. Between the pines and the dunes: a buckthorn hedge to shake on to a cloth (in time with its swing), a pine full of bees that count one's steps, a place to weave dune grass. On the marsh: samphire that jumps into the creel as one walks, and a salt garden that drinks from the creek. Nothing here can go wrong, only better. */
import * as THREE from 'three'
import type { Ctx, Interactable, ItemDef, System } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { heightAt } from '../world/layout.ts'
import { WIDE } from '../world/lands.ts'
import { wideReady } from '../world/wide/ground.ts'
import { clearGround } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { Batch } from './batch.ts'
import { basketPole, basket, beeModel, beePine, buckBerries, buckItem, buckthorn, CLOTH_R, clothModel, clothRail, clothRoll, creel, creelPost, gardenLie, glasswort, marshFloor, GX, GZ, HANKS, hedgeFloor, HOLLOW, oneBerry, RAIL_Z, redItem, saltGarden, sluiceBoard, SQUARES, tussock, weaverFloor, weaverPlace, WORK } from './coastmodels.ts'
import { after, burst, chipBurst, collect, contact, ease, note, sound, tween } from './fx.ts'
import { at, hash1, Sculpt, TAU } from './geo.ts'
import { bakeShadows, fixed, fixedJobs, updateFixed } from './lod.ts'
import { plantMat, plantWindMat } from './materials.ts'
import { extraParts, type Part } from './models.ts'

// ---------------------------------------------------------------- where
const HEDGE = { x: 351, z: 460, yaw: 0.35 }, BUSHES: [number, number, number][] = [[-3.7, -0.7, 0.96], [-0.1, -1.5, 1.12], [3.6, -0.9, 1.02]] /* x, z, size */, FILL_IN: [number, number, number][] = [[-1.9, -2.1, 0.95], [1.7, -2.3, 0.86], [-5.3, -1.4, 0.78], [5.2, -1.7, 0.92], [-3.0, -3.3, 1.15], [0.6, -3.7, 0.8], [3.9, -3.2, 1.2], [-6.7, -2.3, 0.6]], RAIL = { x: 5.6, z: 1.7 }
const PINE = { x: 307, z: 470, yaw: 0.6 }, WEAVE = { x: 357.5, z: 498, yaw: 2.6 }, TUFTS: [number, number][] = [[-3.4, 0.6], [-2.7, 3.3], [2.9, 3.1], [3.7, 0.2], [0.4, 4.7]]
const POST = { x: -190.5, z: 460.5 }, GARDEN = { x: -150.5, z: 433, yaw: 0 }
/** The beds of samphire: one long winding line, so that a walk along it takes them all. */
const LINE = Array.from({ length: 30 }, (_, i): [number, number] => { const t = i / 29; return [POST.x - 1.8 - t * 15 + 1.2 * Math.sin(i * 1.3), POST.z + 1.5 + Math.sin(t * 8.2) * 5.2 + 0.7 * Math.sin(i * 2.1)] })
const EVERY = 2

// ---------------------------------------------------------------- state
type Square = { st: number; /** the day it last drank */ wet: number }
/** Two squares stand full from the start: who comes first can cut, and has something to plant. */
const START = [0, 3, 3, 0, 0, 0]
const S = { bush: [0, 0, 0], tuft: TUFTS.map(() => 0), patch: LINE.map(() => 0), grass: 0, rows: '', honey: 0, drank: 0, squares: SQUARES.map((_, i): Square => ({ st: START[i], wet: 0 })) }
let ctx: Ctx, batch: Batch, awake = 0, jobs: (() => void)[] = [], stir = 0
const V = () => new THREE.Vector3(), day = () => ctx.clock.day, M = new THREE.Matrix4(), A = V(), B = V(), Q = new THREE.Quaternion(), ONE = V().set(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const spot = (o: { x: number; z: number; yaw: number }, x: number, z: number) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return { x: o.x + x * c + z * s, z: o.z - x * s + z * c } }
const say = (m: string, good = false, icon?: string) => ctx.ui.toast(m, { kind: good ? 'good' : 'info', icon: icon ? ctx.items.icon(icon) : undefined })
const kept = new Map<string, Part[]>(), part = (key: string, make: (s: Sculpt) => void, d = 0.6, mat: THREE.Material = plantMat, wind?: THREE.Material): Part[] => { let p = kept.get(key); if (!p) { const s = new Sculpt(d); make(s); kept.set(key, p = [{ geo: s.geometry(), mat, wind } as Part]) } return p }
const mesh = (key: string, make: (s: Sculpt) => void) => { const m = new THREE.Mesh(part(key, make, 0.9)[0].geo, plantMat); m.castShadow = m.receiveShadow = true; return m }
const hold = (name: string, x: number, y: number, z: number, yaw = 0) => { const g = new THREE.Group(); g.name = `gather:${name}`; g.position.set(x, y, z); g.rotation.y = yaw; ctx.spaces.world.scene.add(g); return g }
const use = (x: number, y: number, z: number, radius: number, prompt: () => string | null, interact: () => void, o: Partial<Interactable> = {}) => { const it: Interactable = { space: 'world', position: new THREE.Vector3(x, y, z), radius, priority: 0.15, prompt, interact, ...o }; ctx.interactables.add(it); return it }
const solid = (x: number, z: number, r: number, h: number) => { const y = heightAt(x, z); ctx.spaces.world.colliders.add({ kind: 'circle', x, z, r, y0: y - 1, y1: y + h }) }

// ---------------------------------------------------------------- one thing at a time under the arm
let arm: { m: THREE.Mesh; what: 'cloth' | 'creel'; home: { x: number; z: number }; back: () => void } | null = null
const bear = (crook: THREE.Matrix4) => { if (!arm) return; arm.m.matrix.copy(crook); arm.m.matrixWorldNeedsUpdate = true; arm.m.visible = !ctx.cam.framed }
function carry(what: 'cloth' | 'creel', m: THREE.Mesh, home: { x: number; z: number }, back: () => void) { m.matrixAutoUpdate = false; m.removeFromParent(); ctx.spaces.world.scene.add(m); arm = { m, what, home, back }; ctx.player.underArm = bear; sound('pick', ctx.player.position, 0.9, 0.7) }
function putDown() { if (!arm) return; arm.m.visible = false; if (ctx.player.underArm === bear) ctx.player.underArm = null; arm = null }

// ---------------------------------------------------------------- the hedge
interface Fall { p: THREE.Vector3; v: THREE.Vector3; on: boolean; rest: boolean; t: number }
const bushes: { x: number; z: number; y: number; root: THREE.Group; fruit: THREE.Object3D; cloth: THREE.Mesh; cx: number; cz: number; a: number; ph: number; left: number; caught: number }[] = []
let laid = -1, rail: THREE.Mesh, falls: Fall[] = [], told = 0, timed = 0
const SWING = TAU / 1.5, FULL = 84, thin = (b: { fruit: THREE.Object3D }, k: number) => b.fruit.traverse(o => { const g = (o as THREE.Mesh).geometry; if (g?.index) g.setDrawRange(0, Math.ceil(g.index.count / 3 * k) * 3) })
function layHedge() {
  const y0 = (x: number, z: number) => heightAt(x, z)
  BUSHES.forEach(([bx, bz, k], i) => { const { x, z } = spot(HEDGE, bx, bz), c = spot(HEDGE, bx * 1.02, bz + 1.25), y = y0(x, z), b = bushes[i]; b.root = hold('buckthorn', x, y - 0.3, z, HEDGE.yaw + i * 2.1); b.root.rotation.order = 'YXZ'; b.root.scale.setScalar(k); const leaf = new THREE.Group(), fr = new THREE.Group(); b.root.add(leaf, fr); b.fruit = fr
    jobs.push(() => { fixed(ctx, leaf, () => buckthorn(i * 3 + 1), { far: 2.6 }) }, () => { fixed(ctx, fr, () => buckBerries(i * 3 + 1), { shadow: false, far: 2.6 }); fr.visible = day() >= S.bush[i] }, () => { const cy = y0(c.x, c.z), g = clothModel((u, v) => { const w = Math.cos(HEDGE.yaw), q = Math.sin(HEDGE.yaw); return y0(c.x + u * w + v * q, c.z - u * q + v * w) - cy }); b.cloth = new THREE.Mesh(g, plantMat); b.cloth.position.set(c.x, cy, c.z); b.cloth.rotation.y = HEDGE.yaw; b.cloth.receiveShadow = true; b.cloth.visible = false; ctx.spaces.world.scene.add(b.cloth) }) })
  FILL_IN.forEach(([x, z, k], i) => { const p = spot(HEDGE, x, z), h = hold('hedge', p.x, y0(p.x, p.z) - 0.32, p.z, i * 1.9); h.scale.set(k, k * (0.9 + 0.25 * hash1(i)), k); jobs.push(() => { fixed(ctx, h, () => buckthorn(i * 4 + 2), { far: 2.6 }) }) })
  { const hy = y0(HEDGE.x, HEDGE.z), h = hold('hedge-floor', HEDGE.x, hy, HEDGE.z, HEDGE.yaw); jobs.push(...fixedJobs(ctx, h, () => hedgeFloor((x, z) => { const p = spot(HEDGE, x, z); return y0(p.x, p.z) - hy }, [...BUSHES, ...FILL_IN]), { far: 1.6, shadow: false })) }
  const r = spot(HEDGE, RAIL.x, RAIL.z), h = hold('cloth-rail', r.x, y0(r.x, r.z), r.z, HEDGE.yaw + 1.2); jobs.push(() => { fixed(ctx, h, clothRail) }, () => { rail = mesh('roll', clothRoll); rail.position.set(0, 0.86, 0); rail.visible = arm?.what !== 'cloth' && laid < 0; h.add(rail) })
}
const armCloth = () => carry('cloth', mesh('roll', clothRoll).clone(), spot(HEDGE, 0, 0), () => { rail.visible = true })
function hedge() {
  const r = spot(HEDGE, RAIL.x, RAIL.z), ry = heightAt(r.x, r.z)
  use(r.x, ry + 0.9, r.z, 2, () => laid >= 0 ? null : arm?.what === 'cloth' ? 'Hang the cloth back' : !arm && !ctx.player.underArm ? 'Take the cloth' : null, () => { if (arm) { arm.back(); putDown(); sound('place', ctx.player.position, 1.2, 0.6) } else { if (rail) rail.visible = false; armCloth(); if (!told) { told = 1; say('Spread it under a bush. What falls beside it, the birds have.') } } })
  BUSHES.forEach(([bx, bz], i) => { const { x, z } = spot(HEDGE, bx, bz), c = spot(HEDGE, bx * 1.02, bz + 1.25), f = spot(HEDGE, bx * 1.02, bz + 2.9), y = heightAt(x, z); bushes.push({ x, z, y, cx: c.x, cz: c.z, a: 0, ph: 0, left: FULL, caught: 0 } as (typeof bushes)[number]); solid(x, z, 0.42, 2)
    use(c.x, y + 0.9, c.z, 2.5, () => laid === i ? bushes[i].left > 0 ? bushes[i].left < FULL * 0.4 ? 'Shake the branches, nearly bare' : 'Shake the branches' : falls.some(q => !q.rest) ? null : `Fold up the cloth, ${bushes[i].caught} berries` : laid < 0 && arm?.what === 'cloth' ? day() >= S.bush[i] ? 'Spread the cloth here' : bareWords() : null, () => { if (laid !== i) spread(i); else if (bushes[i].left > 0) shake(i); else fold(i) }, { priority: 0.35, tells: () => laid < 0 && day() < S.bush[i] })
    use(f.x, heightAt(f.x, f.z) + 0.3, f.z, 1.9, () => laid === i && bushes[i].caught > 0 && !falls.some(q => !q.rest) ? `Fold up the cloth, ${bushes[i].caught} berries` : null, () => fold(i), { priority: 0.1 }) })
}
const bareWords = () => S.bush.some(d => day() >= d) ? 'Bare. The next one still has its berries' : 'All bare. Hang the cloth back, and come in a few days'
function spread(i: number) { const b = bushes[i]; thin(b, 1); if (!b.cloth || laid >= 0) return; putDown(); laid = i; b.left = FULL; b.caught = 0; b.a = 0; timed = 0; falls = []; b.cloth.visible = true; void ctx.player.act('place', new THREE.Vector3(b.cx, b.y, b.cz)); sound('rustle', b.cloth.position, 1.5, 0.8); tween(0.5, t => { const e = ease.out(t); b.cloth.scale.set(e, 1 + (1 - t) * 6, 0.15 + 0.85 * e); b.cloth.position.y = heightAt(b.cx, b.cz) + (1 - e) * 0.5 }, () => { b.cloth.scale.set(1, 1, 1); b.cloth.position.y = heightAt(b.cx, b.cz) }) }
/** Like a swing: a push as it moves away makes it go further, a push against it takes the life out of it. */
let pushed = -9
function shake(i: number) {
  const b = bushes[i]; if (b.left <= 0 || ctx.time - pushed < 0.42) return; pushed = ctx.time; void ctx.player.act('shake', new THREE.Vector3(b.x, b.y + 1, b.z)); after(0.16, () => {
    const v = Math.cos(b.ph), still = b.a < 0.025, good = !still && v > 0.45; if (still) { b.a = 0.055; b.ph = 0 } else if (good) { b.a = Math.min(0.2, b.a + 0.055); timed++ } else { b.a = Math.max(0.03, b.a * 0.35); timed = 0 }
    const n = Math.min(b.left, Math.round(b.a * 200)); b.left -= n; thin(b, b.left / FULL); sound('rustle', b.root.position, 0.8 + b.a * 2, 0.9); if (good) sound('ting', b.root.position, note(timed), 0.5); burst('leaf', new THREE.Vector3(b.x, b.y + 1.5, b.z), { n: 3 + timed * 2, speed: 1.2, up: 0.6, size: 0.07, colors: ['#a9c0a0', '#d9e2cf'] })
    for (let k = 0; k < n; k++) { const a = Math.random() * TAU, r = 1.25 * Math.sqrt(Math.random()); falls.push({ p: new THREE.Vector3(b.x + (b.cx - b.x) * 0.62 + Math.sin(a) * r, b.y + 0.75 + Math.random() * 1.25, b.z + (b.cz - b.z) * 0.62 + Math.cos(a) * r), v: new THREE.Vector3((Math.random() - 0.5) * 1.4, Math.random() * 0.9, (Math.random() - 0.5) * 1.4), on: false, rest: false, t: -Math.random() * 0.4 }) }
    if (b.left <= 0) { b.fruit.visible = false; after(1, () => { if (laid === i) say(timed > 2 ? 'Every last one. You have the swing of it.' : 'That is all of them. It keeps its thorns.', timed > 2) }) } else b.fruit.scale.setScalar(1)
  })
}
function fold(i: number) { const b = bushes[i], n = Math.max(1, Math.round(b.caught / 16)), p = new THREE.Vector3(b.cx, b.y + 0.3, b.cz); laid = -1; S.bush[i] = day() + EVERY; b.fruit.visible = false; falls = []; void ctx.player.act('pick', p); sound('rustle', p, 1.2, 0.8); tween(0.4, t => { const e = 1 - ease.out(t); b.cloth.scale.set(Math.max(0.05, e), 1 + t * 4, Math.max(0.05, e)) }, () => { b.cloth.visible = false; armCloth(); for (let k = 0; k < n; k++) collect('sea-buckthorn', p.clone(), { delay: k * 0.09, size: 0.36, up: 0.5, hang: 0.18 }) }) }
function moveHedge(dt: number) {
  for (const [i, b] of bushes.entries()) { if (!b.root) continue; if (b.a > 0.0015) { b.ph += dt * SWING; b.a *= Math.exp(-dt * 0.42); const s = b.a * Math.sin(b.ph), k = settings.reducedMotion ? 0.4 : 1; b.root.rotation.x = s * k * Math.cos(b.root.rotation.y - HEDGE.yaw) * -1; b.root.rotation.z = s * k * Math.sin(b.root.rotation.y - HEDGE.yaw) * -1 } else if (b.root.rotation.x) b.root.rotation.x = b.root.rotation.z = 0; if (laid !== i && day() >= S.bush[i] && !b.fruit.visible) { b.fruit.visible = true; thin(b, 1) } }
  if (laid < 0) return; const b = bushes[laid], c = Math.cos(HEDGE.yaw), s = Math.sin(HEDGE.yaw)
  for (const f of falls) { if (f.rest) continue; f.t += dt; if (f.t < 0) continue; f.v.y -= 9.8 * dt; f.p.addScaledVector(f.v, dt); const dx = f.p.x - b.cx, dz = f.p.z - b.cz, u = dx * c - dz * s, v = dx * s + dz * c, on = Math.max(Math.abs(u), Math.abs(v)) < CLOTH_R - 0.04, g = heightAt(f.p.x, f.p.z) + (on ? 0.1 : 0.03); if (f.p.y > g) continue; f.p.y = g
    if (!f.on && on) { f.on = true; b.caught++; if (Math.random() < 0.3) sound('pick', f.p, 1.7 + Math.random() * 0.6, 0.18) } if (f.v.y < -1) { f.v.y *= -0.32; f.v.x = f.v.x * 0.6 - (on ? dx * 0.35 : 0); f.v.z = f.v.z * 0.6 - (on ? dz * 0.35 : 0) } else f.rest = true }
}

// ---------------------------------------------------------------- the pine
const pineAt = () => ({ y: heightAt(PINE.x, PINE.z) }), mouth = V(), bees = Array.from({ length: 22 }, (_, i) => ({ p: V(), v: V(), ph: i * 2.4, k: 0.7 + hash1(i) * 0.6 }))
let hum = 0, quietFor = 0, looked = false
function pine() {
  const { y } = pineAt(), m = spot(PINE, HOLLOW[0], HOLLOW[2] + 0.25); mouth.set(m.x, y + HOLLOW[1], m.z); solid(PINE.x, PINE.z, 0.72, 5); for (const b of bees) b.p.copy(mouth)
  const f = spot(PINE, 0, 1.4), loud = () => stir > 0.34, back = () => day() < S.honey
  use(f.x, y + 1.2, f.z, 2.1, () => back() ? 'Listen at the hive' : loud() ? 'They are humming. Stand quite still' : 'Ask for some honey', () => { if (back()) { sound('talk', mouth, 0.5, 0.2); buzz(3); say('A great deal of work, and somebody singing over it. Tomorrow or the day after, perhaps.'); return } if (loud()) return
    contact('pluck', mouth, () => { S.honey = day() + EVERY; const fine = looked === false; sound('gem', mouth, 0.7, 0.45); burst('spark', mouth, { n: 14, speed: 0.7, up: 0.9, size: 0.1, life: 0.9, colors: ['#ffd25a', '#fff0b8'] }); for (let k = 0; k < 2; k++) collect(fine ? 'perfect-honey' : 'honey', mouth.clone(), { delay: 0.15 + k * 0.16, size: 0.4 }); say(fine ? 'Not one of them looked up. That is the best of it, from the middle.' : 'They have had a look at you, and decided it is all right.', true, 'honey') }) }, { priority: 0.3, tells: () => !back() && loud(), hold: 1 })
}
function buzz(n: number) { for (let i = 0; i < n; i++) after(i * 0.12, () => ctx.audio.tone?.(118 + stir * 95 + (i % 3) * 9, 0.55, 0.035 + stir * 0.05, 'hum')) }
function moveBees(dt: number) {
  const P = ctx.player.position, d = Math.hypot(P.x - mouth.x, P.z - mouth.z), v = Math.hypot(ctx.player.velocity.x, ctx.player.velocity.z), awakeNow = ctx.clock.hour > 6 && ctx.clock.hour < 20.5
  // they count steps: running is noise, a slow walk is nearly nothing, and standing still is forgiven at once
  const near = clamp(1 - (d - 2) / 13), was = stir; stir = clamp(stir + dt * (v > 0.5 && near > 0 ? (v > 5 ? 0.75 : v > 2.6 ? 0.3 : 0.06) * (0.4 + near) : -0.42)); if (d > 20) { looked = false; stir = 0 } if (stir > 0.96 && was <= 0.96 && !looked && day() >= S.honey) { looked = true; say('They have come to see who it is. Stand still, and they go home.') }
  if (d > 14 && d < 48 && hum < 0 && awakeNow && !ctx.ui.openPanel) { hum = 0.5; ctx.audio.tone?.(112 + Math.random() * 8, 0.65, 0.016 * (1 - d / 52), 'hum') }
  if (awakeNow && d > 7 && d < 95) for (let i = 0; i < 12; i++) { const t = ctx.time * (0.25 + 0.02 * i) + i * 1.7, h = (i + 0.5) / 12, r = 0.5 + 1.5 * h; batch.add(part('bee', () => {}, 1), M.compose(B.set(mouth.x + Math.sin(t) * r, mouth.y + 0.4 + 3.4 * h + 0.3 * Math.sin(t * 2.3), mouth.z + Math.cos(t) * r), Q.setFromAxisAngle(UP, t + Math.PI / 2), ONE.setScalar(1.35 + Math.min(1.9, d / 22)))) } ONE.setScalar(1)
  hum -= dt; if (near > 0.1 && hum < 0 && !ctx.ui.openPanel) { hum = 0.42 - stir * 0.16; ctx.audio.tone?.(112 + stir * 80 + Math.random() * 8, 0.6, (0.018 + stir * 0.05) * near, 'hum') } quietFor = v < 0.5 ? quietFor + dt : 0
  bees.forEach((b, i) => { const t = ctx.time * b.k + b.ph, out = i < 7 || stir > 0.12 + i * 0.03, me = stir > 0.45 && i % 2 === 0 && d < 12, R = me ? 0.75 + 0.25 * Math.sin(t) : 0.35 + stir * 1.6 + 0.3 * Math.sin(t * 0.7); if (me) A.set(P.x, P.y + 1.15, P.z); else A.copy(mouth); if (out && awakeNow) A.add(B.set(Math.sin(t * 1.9) * R, 0.25 * Math.sin(t * 2.7) + stir * 0.25, Math.cos(t * 1.6) * R)); b.v.addScaledVector(A.sub(b.p), dt * 9).multiplyScalar(Math.exp(-dt * 3.2)); b.p.addScaledVector(b.v, dt); if (!out && b.p.distanceTo(mouth) < 0.22 || !awakeNow) return; Q.setFromAxisAngle(UP, Math.atan2(b.v.x, b.v.z)); batch.add(part('bee', () => {}, 1), M.compose(B.copy(b.p).setY(b.p.y + 0.015 * Math.sin(ctx.time * 34 + i)), Q, ONE.setScalar(1.35))) }); ONE.setScalar(1)
}

// ---------------------------------------------------------------- the weaver's place
let work: THREE.Mesh | null = null, weaving = false
const name = (rows: string) => { const u = new Set(rows).size, n = (k: string) => HANKS.find(h => h.key === k)!.name; return u === 1 ? rows[0] === 'p' ? 'Plain dune basket' : `${n(rows[0])[0].toUpperCase()}${n(rows[0]).slice(1)} dune basket` : u === 3 ? 'Dune basket in three colours' : rows[0] === rows[2] ? `Dune basket with a ${n(rows[1])} belt` : `Dune basket, ${n(rows[0])} below and ${n(rows[2])} above` }
const PATTERNS = HANKS.flatMap(a => HANKS.flatMap(b => HANKS.map(c => a.key + b.key + c.key)))
function drawWork(pop = false) { if (!awake) return; work?.removeFromParent(); const o = spot(WEAVE, 0, 0), y = heightAt(o.x, o.z), rows = S.rows; work = mesh(`work-${rows}`, s => basket(s, rows, { ribs: 0.52 - rows.length * 0.12 })); work.position.set(o.x, y + WORK[1], o.z); ctx.spaces.world.scene.add(work); if (pop) tween(0.35, t => { const k = 1 + 0.12 * Math.sin(t * Math.PI); work!.scale.set(k, 2 - k, k); work!.rotation.y = (1 - ease.out(t)) * 1.6 }, () => { work!.scale.setScalar(1); work!.rotation.y = 0 }) }
function weave() {
  const o = spot(WEAVE, 0, 0), y = heightAt(o.x, o.z); { const p = spot(WEAVE, -2.3, -1.3); solid(p.x, p.z, 0.16, 3) } solid(o.x, o.z, 0.34, 0.5); { const s = spot(WEAVE, 0.05, 1.0); solid(s.x, s.z, 0.4, 0.4) }
  HANKS.forEach((h, i) => { const p = spot(WEAVE, (i - 1) * 0.86, RAIL_Z + 0.35); use(p.x, y + 0.9, p.z, 1.5, () => weaving ? null : `Weave a ${h.name} band${S.rows.length ? `, ${S.rows.length} of 3 done` : ''}`, () => band(h.key), { priority: 0.25 }) })
  TUFTS.forEach(([x, z], i) => { const p = spot(WEAVE, x, z); use(p.x, heightAt(p.x, p.z) + 0.6, p.z, 2, () => day() >= S.tuft[i] ? S.grass ? `Cut dune grass, ${S.grass} in hand` : 'Cut dune grass' : null, () => { const at = new THREE.Vector3(p.x, heightAt(p.x, p.z) + 0.4, p.z); contact('pluck', at, () => { S.tuft[i] = day() + EVERY; S.grass++; sound('pluck', at, 0.8, 0.9); sound('rustle', at, 1.6, 0.6); burst('leaf', at, { n: 12, speed: 1.5, up: 2, size: 0.1, colors: ['#ead79a', '#bccb8e'] }); if (S.grass === 3 && !S.rows) say('An armful. Enough for a basket, if one goes round three times.') }) }) })
}
function band(k: string) {
  if (!S.grass) { say('Nothing in your paws to weave with. The tall tufts round here want cutting.'); return } weaving = true; const o = spot(WEAVE, 0, 0), p = new THREE.Vector3(o.x, heightAt(o.x, o.z) + WORK[1] + 0.25, o.z), n = S.rows.length; void ctx.player.act('craft', p)
  after(0.45, () => { S.grass--; S.rows += k; sound('rustle', p, 1.3, 0.6); sound('craft', p, note(n * 2), 0.7); burst('leaf', p, { n: 6, speed: 0.9, up: 1.2, size: 0.06, colors: [HANKS.find(h => h.key === k)!.b] }); drawWork(true); if (S.rows.length < 3) { after(0.4, () => { weaving = false }); return }
    const rows = S.rows; after(0.75, () => { S.rows = ''; drawWork(); sound('discover', p, 1.1, 0.6); burst('spark', p, { n: 16, speed: 1.3, up: 1.9, size: 0.12, life: 0.7, colors: ['#ffe39a', '#ffffff'] }); collect(`basket-${rows}`, p.clone(), { size: 0.8, up: 0.8, hang: 0.9 }); say(`${name(rows)}. The handle goes on last, and holds.`, true, `basket-${rows}`); weaving = false }) })
}

// ---------------------------------------------------------------- samphire, as one walks
let inCreel = 0, creelHung: THREE.Mesh, run = 0, runT = 0, heap: THREE.Mesh | null = null
const patchY = LINE.map(() => 0), patchPop = LINE.map(() => 1), flying = new Set<{ p: THREE.Vector3; t: number; from: THREE.Vector3 }>()
function samphire() {
  const y = heightAt(POST.x, POST.z); solid(POST.x, POST.z, 0.12, 2); LINE.forEach(([x, z], i) => { patchY[i] = heightAt(x, z) })
  use(POST.x + 0.2, y + 0.8, POST.z + 0.35, 1.9, () => arm?.what === 'creel' ? inCreel ? `Empty the creel, ${inCreel} sprigs` : 'Hang the creel back' : !arm && !ctx.player.underArm && LINE.some((_, i) => day() >= S.patch[i]) ? 'Take the creel' : null, () => { if (arm) { empty(); arm.back(); putDown(); return } if (creelHung) creelHung.visible = false; carry('creel', mesh('creel', creel).clone(), POST, () => { if (creelHung) creelHung.visible = true }); heap = null; if (!(told & 2)) { told |= 2; say('Walk along the beds. It snaps off by itself when it is good.') } })
}
function empty() { if (!inCreel) return; const n = Math.max(2, Math.round(inCreel / 3)), p = new THREE.Vector3(POST.x + 0.2, heightAt(POST.x, POST.z) + 0.9, POST.z + 0.35); after(0.7, () => say(n > 7 ? 'A good heap. Somebody in the café will be very pleased.' : 'Rinsed and tied. There is more where that stood.', true, 'samphire')); inCreel = 0; heap = null; void ctx.player.act('place', p); for (let k = 0; k < n; k++) collect('samphire', p.clone(), { delay: k * 0.09, size: 0.36, up: 0.45, hang: 0.18 }) }
/** Without the creel one picks by hand, a tuft at a time. */
let hand: Interactable | null = null, near = -1
function moveSamphire(dt: number, d: number) {
  const P = ctx.player.position; if (!arm && d < 90) { near = -1; let b = 1.5; LINE.forEach(([x, z], i) => { const r = Math.hypot(P.x - x, P.z - z); if (r < b && day() >= S.patch[i]) { b = r; near = i } }); hand ??= use(0, 0, 0, 1.7, () => near < 0 || arm ? null : 'Pick samphire', () => { const i = near; if (i < 0) return; const p = new THREE.Vector3(LINE[i][0], patchY[i] + 0.2, LINE[i][1]); contact('pluck', p, () => { S.patch[i] = day() + EVERY; sound('pluck', p, 1.1, 0.7); collect('samphire', p.clone()) }) }, { priority: 0.05 }); if (near >= 0) hand.position.set(LINE[near][0], patchY[near] + 0.35, LINE[near][1]) }
  if (arm?.what === 'creel') { runT -= dt; if (runT < 0) run = 0
    LINE.forEach(([x, z], i) => { if (day() < S.patch[i] || Math.hypot(P.x - x, P.z - z) > 1.05 || Math.abs(P.y - patchY[i]) > 1) return; S.patch[i] = day() + EVERY; runT = 2.4; run++; const p = new THREE.Vector3(x, patchY[i] + 0.2, z), extra = run % 6 === 0 ? 3 : 0; sound('pluck', p, note(Math.min(10, run)), 0.65); chipBurst(p, '#6fbf5c', { n: 5 + (extra ? 6 : 0), speed: 1.4, up: 2, size: 0.05 }); if (extra) { burst('spark', p, { n: 12, speed: 1.2, up: 1.8, size: 0.11, life: 0.6, colors: ['#ffe39a', '#dff5b0'] }); sound('ting', p, note(run / 3), 0.6) } inCreel += 1 + extra; for (let k = 0; k < 3; k++) flying.add({ from: p.clone().add(A.set((k - 1) * 0.16, 0, 0)), p: p.clone(), t: -k * 0.05 }); if (!LINE.some((_, j) => day() >= S.patch[j])) after(0.6, () => say(`The whole bed. ${inCreel} sprigs, and it will all be back in two days.`, true)) })
    const lv = Math.min(4, Math.ceil(inCreel / 8)); if (lv && heap?.name !== `heap${lv}`) { heap?.removeFromParent(); heap = mesh(`heap${lv}`, s => { for (let q = 0; q < 3 + lv * 2; q++) s.with(at(Math.sin(q * 2.4) * 0.06, 0.05 + lv * 0.035, (q / (2 + lv * 2) - 0.5) * 0.4, 0.5 * Math.sin(q * 3), q, 0.5 * Math.cos(q * 2)), () => glasswort(s, q, 0.25, { n: 4, R: 0.06, h: 0.16 })) }).clone(); heap.name = `heap${lv}`; heap.castShadow = false; arm.m.add(heap) } }
  for (const f of flying) { f.t += dt; if (f.t < 0) continue; const k = f.t / 0.42; if (k >= 1) { flying.delete(f); continue } A.set(P.x, P.y + 0.75, P.z); f.p.lerpVectors(f.from, A, k * k); f.p.y += Math.sin(k * Math.PI) * 0.7; batch.add(part('sprig', s => glasswort(s, 5, 0.3, { n: 3, R: 0.04, h: 0.24 }), 0.5), M.compose(f.p, Q.setFromAxisAngle(UP, k * 7), ONE.setScalar(1 - k * 0.5))); ONE.setScalar(1) }
  if (d > 95) return; LINE.forEach(([x, z], i) => { const here = day() >= S.patch[i]; patchPop[i] += ((here ? 1 : 0) - patchPop[i]) * Math.min(1, dt * 12); const k = patchPop[i], r = Math.hypot(P.x - x, P.z - z), lod = r < 7 ? 0 : r < 18 ? 1 : 2; Q.setFromAxisAngle(UP, i * 2.4); M.compose(A.set(x, patchY[i] - 0.03, z), Q, ONE.set(1.25, 0.16 + 1.14 * k, 1.25)); ONE.setScalar(1); batch.add(part(`patch${i % 3}-${lod}`, s => glasswort(s, i % 3 * 7 + 2, 0.12 + i % 3 * 0.12, { n: 26, R: 0.42, h: 0.34 }), [0.5, 0.28, 0.14][lod], plantMat, plantWindMat), M); if (r < 30) batch.shade(part(`patch${i % 3}-2`, s => glasswort(s, i % 3 * 7 + 2, 0.12 + i % 3 * 0.12, { n: 26, R: 0.42, h: 0.34 }), 0.14, plantMat, plantWindMat)[0].geo, M) })
}

// ---------------------------------------------------------------- the salt garden
let gy = 0, board: THREE.Mesh, water: THREE.Mesh, flood = -1
const FILL = 3, STAND = 6, SINK = 5, WAIT = ['', 'It has only just moved in', 'It is making up its mind', 'Pick the samphire, or let it turn', 'Cut the red glasswort']
const level = () => flood < 0 ? -1 : flood < FILL ? ease.out(flood / FILL) - 1 : flood < FILL + STAND ? 0 : -(((flood - FILL - STAND) / SINK) ** 2)
function garden() {
  let hi = -9; for (let x = -GX; x <= GX; x += 0.25) for (let z = -GZ; z <= GZ; z += 0.25) { const p = spot(GARDEN, x, z); hi = Math.max(hi, heightAt(p.x, p.z)) } gy = hi + 0.13 /* nothing of the old ground looks in */; lie = gardenLie(old).H; ctx.spaces.world.platforms.add((x, z) => { const u = x - GARDEN.x, v = z - GARDEN.z; return Math.abs(u) > GX + 1.6 || Math.abs(v) > GZ + 1.6 ? -Infinity : gy + lie(u, v) })
  const b = spot(GARDEN, -GX - 0.24, 0); use(b.x, gy + 0.8, b.z, 2.2, () => flood >= 0 ? null : S.drank < day() ? 'Lift the board, let the creek in' : null, () => { const p = new THREE.Vector3(b.x, gy + 0.6, b.z); contact('pull', p, () => { flood = 0; S.drank = day(); for (const q of S.squares) q.wet = day(); sound('water', p, 0.8, 1); burst('drop', p, { n: 14, speed: 1.5, up: 1.4, size: 0.1, colors: ['#bfe6e8', '#ffffff'] }); after(FILL, () => { const n = S.squares.filter(q => q.st > 0).length; say(n ? `Salt water, which would finish anything else. ${n === 1 ? 'The cutting stands' : 'They stand'} a little straighter.` : 'It drinks, and waits for something to be put in it.') }) }) }, { priority: 0.3 })
  SQUARES.forEach(([x, z], i) => { const p = spot(GARDEN, x, z), sq = S.squares[i]; use(p.x, gy + 0.15, p.z, 1.6, () => { const q = S.squares[i]; return q.st === 0 ? ctx.inventory.count('samphire') ? 'Set a cutting of samphire' : 'An empty square. Samphire would take here; it grows by the red flag' : q.st < 3 ? q.wet < day() ? 'Thirsty. The board lets the creek in' : WAIT[q.st] : WAIT[q.st] }, () => tend(i, p), { priority: 0.2, tells: () => { const q = S.squares[i]; return q.st === 0 ? !ctx.inventory.count('samphire') : q.st < 3 } }); void sq })
  for (const q of [-1, 1]) { const a = spot(GARDEN, 0, q * (GZ + 0.27)); ctx.spaces.world.colliders.add({ kind: 'box', x: a.x, z: a.z, hx: GX, hz: 0.08, y0: gy - 1, y1: gy + 0.5 }) }
}
/** The ground as it was, from the garden's own level. */
const old = (x: number, z: number) => heightAt(GARDEN.x + x, GARDEN.z + z) - gy
let lie = (_x: number, _z: number) => 0
function tend(i: number, w: { x: number; z: number }) {
  const q = S.squares[i], p = new THREE.Vector3(w.x, gy + 0.12, w.z); if (q.st === 0) { if (!ctx.inventory.remove('samphire', 1)) return; contact('dig', p, () => { q.st = 1; q.wet = S.drank === day() ? day() : 0; sound('plant', p, 1, 0.8); chipBurst(p, '#6f5b4a', { n: 7, speed: 1.2, up: 1.7, size: 0.05 }) }); return }
  if (q.st < 3) return; const red = q.st === 4; contact('pick', p, () => { q.st = 0; sound('pluck', p, red ? 1.5 : 1.2, 0.9); burst('leaf', p, { n: 8, speed: 1.1, up: 1.5, size: 0.07, colors: red ? ['#e8593a', '#b81f45'] : ['#93d45c', '#2c7a3c'] }); for (let k = 0; k < (red ? 2 : 3); k++) collect(red ? 'red-glasswort' : 'samphire', p.clone(), { delay: k * 0.1, size: 0.38, up: 0.5, hang: 0.2 }) })
}
const newDay = () => { for (const q of S.squares) if (q.st > 0 && q.st < 4 && q.wet >= day() - 1) q.st++ }
function moveGarden(dt: number, d: number) {
  if (flood >= 0) { flood += dt; if (flood > FILL + STAND + SINK) flood = -1 } if (d > 90) return; const l = level(); if (water) { water.visible = l > -0.98; water.position.y = gy - 0.12 + (l + 1) * 0.14 + 0.004 * Math.sin(ctx.time * 2.3) } if (board) board.position.y = gy - 0.16 + (flood < 0 ? 0 : 0.34 * (flood < 0.5 ? flood * 2 : flood > FILL + STAND ? Math.max(0, 1 - (flood - FILL - STAND) * 2) : 1))
  S.squares.forEach((q, i) => { if (!q.st) return; const w = spot(GARDEN, ...SQUARES[i]), red = q.st === 4 ? 1 : 0.1, r = Math.hypot(ctx.player.position.x - w.x, ctx.player.position.z - w.z), lod = r < 6 ? 0 : r < 16 ? 1 : 2, k = [0, 0.42, 0.72, 1.05, 1.12][q.st]; for (let n = 0; n < 4; n++) { M.compose(A.set(w.x + (n % 2 ? 0.2 : -0.2) + 0.05 * Math.sin(n * 5 + i), gy + 0.045, w.z + (n > 1 ? 0.2 : -0.2) + 0.05 * Math.sin(n * 3 + i)), Q.setFromAxisAngle(UP, n * 2.4 + i), ONE.set(0.55 + 0.2 * k, k, 0.55 + 0.2 * k)); batch.add(part(`sq${red}-${lod}`, s => glasswort(s, red * 9 + 4, red, { n: 13, R: 0.2, h: 0.32 }), [0.5, 0.28, 0.14][lod], plantMat, plantWindMat), M) } ONE.setScalar(1) })
}

// ---------------------------------------------------------------- waking: nothing is built until somebody is on the way
function wake() {
  awake = 1; part('bee', () => {}, 1)[0].geo = beeModel(); part('berry', () => {}, 1)[0].geo = oneBerry(); layHedge()
  const py = heightAt(PINE.x, PINE.z), ph = hold('bee-pine', PINE.x, py, PINE.z, PINE.yaw); jobs.push(() => { fixed(ctx, ph, beePine, { near: 1.4, far: 5, k: 1.6 }) })
  const wo = spot(WEAVE, 0, 0), wh = hold('weaver', wo.x, heightAt(wo.x, wo.z), wo.z, WEAVE.yaw); jobs.push(() => { fixed(ctx, wh, weaverPlace, { far: 2 }) }, ...fixedJobs(ctx, hold('weaver-floor', wo.x, heightAt(wo.x, wo.z), wo.z, WEAVE.yaw), () => weaverFloor((x, z) => { const p = spot(WEAVE, x, z); return heightAt(p.x, p.z) - heightAt(wo.x, wo.z) }), { shadow: false }), () => { const p = spot(WEAVE, -2.3, -1.3); fixed(ctx, hold('basket-pole', p.x, heightAt(p.x, p.z), p.z, WEAVE.yaw + 0.3), basketPole, { far: 2.4 }) }, () => drawWork())
  const ch = hold('creel-post', POST.x, heightAt(POST.x, POST.z), POST.z, 0.4); jobs.push(() => { fixed(ctx, ch, creelPost, { far: 2.4 }) }, () => { const y0 = heightAt(POST.x, POST.z); fixed(ctx, hold('marsh-floor', POST.x, y0, POST.z), () => marshFloor((x, z) => heightAt(POST.x + x, POST.z + z) - y0), { shadow: false }) }, () => { creelHung = mesh('creel', creel); creelHung.position.set(0, 0.72, 0.36); creelHung.visible = arm?.what !== 'creel'; ch.add(creelHung) })
  const gh = hold('salt-garden', GARDEN.x, gy, GARDEN.z, GARDEN.yaw), b = spot(GARDEN, -GX - 0.24, 0); jobs.push(() => { fixed(ctx, gh, () => saltGarden(old), { near: 1.3, far: 1.6 }) }, () => { board = mesh('board', () => {}); board.geometry = sluiceBoard(); board.position.set(b.x, gy - 0.16, b.z); board.rotation.y = GARDEN.yaw; ctx.spaces.world.scene.add(board)
    water = new THREE.Mesh(new THREE.PlaneGeometry(GX * 2 + 0.36, GZ * 2 + 0.3, 1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3f7f84', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.72 })); water.position.set(GARDEN.x, gy - 0.12, GARDEN.z); water.visible = false; water.receiveShadow = true; ctx.spaces.world.scene.add(water) }, () => bakeShadows(ctx.spaces.world.scene, 'gather:coast-shadows'))
}
const DEFS: ItemDef[] = [
  { id: 'sea-buckthorn', category: 'fruit', name: 'Sea buckthorn', value: 11, rarity: 1, color: '#ff9a1e', desc: 'Small, orange and extremely sure of itself. For jam and tarts, or the stall.' } as ItemDef,
  { id: 'red-glasswort', category: 'flower', name: 'Red glasswort', value: 24, rarity: 1, color: '#c8364a', desc: 'Samphire that was left to finish its thought. For a vase, a gift, or the stall.' } as ItemDef,
  ...PATTERNS.map(rows => ({ id: `basket-${rows}`, category: 'material', name: name(rows), value: 58 + (new Set(rows).size - 1) * 14, rarity: 1, color: HANKS.find(h => h.key === rows[1])!.b, desc: 'Dune grass, three times round. It smells of a dry wind. For a shelf, a friend, or the stall.' }) as ItemDef),
]
const mine = (id: string) => DEFS.some(d => d.id === id), itemPart = (id: string, lod: number) => part(`item-${id}-${lod}`, s => { if (id === 'sea-buckthorn') buckItem(s); else if (id === 'red-glasswort') redItem(s); else basket(s, id.slice(7), { handle: true }); s.fit(1) }, [1, 0.5, 0.25, 0.12][lod])
const model = (id: string) => { const g = new THREE.Group(), m = new THREE.Mesh(itemPart(id, 0)[0].geo, plantMat); m.castShadow = m.receiveShadow = true; g.add(m); return g }
extraParts.push((id, lod) => WIDE && mine(id) ? itemPart(id, lod) : null)
export const coastTest = { S, cost: [] as number[], get stir() { return stir }, get laid() { return laid }, bushes, get inCreel() { return inCreel }, get awake() { return awake === 2 }, get flood() { return flood }, get falls() { return falls }, at: { hedge: HEDGE, pine: PINE, weave: WEAVE, post: POST, garden: GARDEN }, LINE, spot, TUFTS, BUSHES, newDay }
export const coastSystem: System = {
  name: 'gather-coast',
  setup(c) {
    ctx = c; if (!WIDE) return; c.items.register(DEFS.map(d => ({ ...d, build: () => model(d.id), tags: ['shore'] }))); if (!wideReady()) return
    for (const [x, z, r] of [[HEDGE.x, HEDGE.z, 6.4], [spot(HEDGE, RAIL.x, RAIL.z).x, spot(HEDGE, RAIL.x, RAIL.z).z, 1.4], [PINE.x, PINE.z, 1], [WEAVE.x, WEAVE.z, 2.7], [POST.x, POST.z, 1.5], [GARDEN.x, GARDEN.z, 3.1]] as const) { clearGround(x, z, r); removeShrubs(x, z, r + 1) } for (const [x, z] of LINE) { clearGround(x, z, 0.75); removeShrubs(x, z, 1.6) } for (const [x, z] of TUFTS) { const p = spot(WEAVE, x, z); clearGround(p.x, p.z, 0.6); removeShrubs(p.x, p.z, 1.2) }
    hedge(); pine(); weave(); samphire(); garden(); batch = new Batch('gather:coast', true); c.spaces.world.scene.add(batch.group); c.events.on('day', newDay)
    c.save.slice<typeof S>('coast', { save: () => ({ ...S, bush: [...S.bush], squares: S.squares.map(q => ({ ...q })) }), load: d => { S.bush = [0, 1, 2].map(i => d.bush?.[i] ?? 0); S.tuft = TUFTS.map((_, i) => d.tuft?.[i] ?? 0); S.patch = LINE.map((_, i) => d.patch?.[i] ?? 0); S.grass = d.grass ?? 0; S.rows = /^[prg]{0,2}$/.test(d.rows ?? '') ? d.rows : ''; S.honey = d.honey ?? 0; S.drank = d.drank ?? 0; S.squares = SQUARES.map((_, i) => ({ st: d.squares?.[i]?.st ?? START[i], wet: d.squares?.[i]?.wet ?? 0 })); if (awake) drawWork() } })
  },
  update(c, dt) {
    if (!batch || c.space.id !== 'world') return; const p = c.player.position, dH = Math.hypot(p.x - HEDGE.x, p.z - HEDGE.z), dM = Math.hypot(p.x - POST.x, p.z - POST.z), far = Math.min(dH, dM); if (!awake) { if (far < 330) wake(); return } if (jobs.length) { { const t = performance.now(); jobs.shift()!(); coastTest.cost.push(Math.round(performance.now() - t)) } if (!jobs.length) awake = 2; return }
    if (arm && (Math.hypot(p.x - arm.home.x, p.z - arm.home.z) > 48 || c.player.state === 'swim')) { const w = arm.what; if (w === 'creel') empty(); arm.back(); putDown(); say(w === 'cloth' ? 'The cloth is back on its rail. It knows the way.' : 'The creel is back on its post, and what was in it is yours.') } if (laid >= 0 && dH > 60) { const b = bushes[laid]; if (b.caught) { S.bush[laid] = day() + EVERY; collect('sea-buckthorn', p.clone(), { n: Math.max(1, Math.round(b.caught / 16)) }) } b.cloth.visible = false; laid = -1; falls = []; rail.visible = true }
    updateFixed(c); if (far > 160) { batch.group.visible = false; return } batch.group.visible = true; batch.begin()
    if (dH < 160) { moveHedge(dt); if (laid >= 0) { const g = part('berry', () => {}, 1); for (const f of falls) if (f.t >= 0 && (f.on || !f.rest)) batch.add(g, M.makeTranslation(f.p.x, f.p.y, f.p.z)) } if (Math.hypot(p.x - PINE.x, p.z - PINE.z) < 45) moveBees(dt); TUFTS.forEach(([x, z], i) => { const w = spot(WEAVE, x, z), r = Math.hypot(p.x - w.x, p.z - w.z); if (r > 90) return; const cut = day() < S.tuft[i], lod = r < 8 ? 0 : r < 22 ? 1 : 2; M.compose(A.set(w.x, heightAt(w.x, w.z), w.z), Q.setFromAxisAngle(UP, i), ONE.setScalar(1.05)); ONE.setScalar(1); const make = (l: number) => { const key = `tuft${i % 2}${cut}-${l}`; let q = kept.get(key); if (!q) kept.set(key, q = [{ geo: tussock(i % 2 * 5 + 1, cut, [0.8, 0.45, 0.2][l]), mat: plantMat, wind: plantWindMat } as Part]); return q }; batch.add(make(lod), M); if (r < 40) batch.shade(make(2)[0].geo, M) }) }
    if (dM < 160) { moveSamphire(dt, dM); moveGarden(dt, Math.hypot(p.x - GARDEN.x, p.z - GARDEN.z)) } batch.end()
  },
}
