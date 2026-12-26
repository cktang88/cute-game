/** The garden at home. Point at a square and it is that square: till, plant, water, wait as long as you like, pull. Hold and draw along the squares to carry on. R, or a click on a bed, looks at it from above. */
import * as THREE from 'three'
import type { Collider, Ctx, Interactable, System } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { heightAt, HALF, WORLD_SIZE } from '../world/layout.ts'
import { groundTexture } from '../world/groundcolor.ts'
import { Batch } from './batch.ts'
import { at, C, detail, hash1, mix, mul, n3, Sculpt, ss, TAU, type P3, type RGB } from './geo.ts'
import { plantMat } from './materials.ts'
import { baseId, buildItem, CROSSES, isPerfect, rareOf } from './models.ts'
import { padActive } from '../ui/hud.ts'
import { point, rayAt, setupPoint, updatePoint, forgetPoint } from './point.ts'
import { seeds } from './seeds.ts'
import { GROW, growOf, kindOf, labelParts, stageModel } from './plants.ts'
import { grove, replant, seedOf, TREES, treeMatrix, treeShape, type Standing } from './orchard.ts'
import { bakeShadows, fixed, updateFixed, spreadOut } from './lod.ts'
import { bedModel, BH, BL, BW, buttModel, fenceModel, gateModel, pegsModel, shedModel, signModel, soilModel, STANDS } from './props.ts'
import { after, burst, busy, chipBurst, collect, contact, ease, glint, hands, note, owe, ringPop, sound, tween } from './fx.ts'
import { dropFruit, extraGlints } from './wild.ts'
import { isDark, nightFlowers, nightWithin, opening } from './dusk.ts'
import { trug } from './trug.ts'
import { market } from './market.ts'
import { compost } from './compost.ts'
import { did, guideSetup } from './guide.ts'
import { rill, rillModel } from './rill.ts'
import { interaction } from '../core/interact.ts'
import { openWheel, wheelOpen } from './wheel.ts'

const BEDS = [[-22.4, 70.3], [-22.4, 64.6], [-26.1, 70.3], [-26.1, 64.6], [-29.8, 70.3], [-29.8, 64.6]] as const, PRICE = [0, 0, 90, 180, 320, 520]
const TREES_AT = [[-36.3, 60.6], [-36.6, 64.9], [-36.4, 69.3], [-36.7, 73.7]] as const
const SOIL = 0.27, WET = 11 // game hours a watering lasts
interface Plot { k: number; bed: number; tree: boolean; x: number; y: number; z: number; tilled: boolean; id: string | null; stage: number; prog: number; wet: number; seedPerfect: boolean; out: string; v: number; pop: number; pull: number; sway: number; dark: number; it: Interactable; fruit?: number; /** times tended, and at which stages */ care: number; done: number; /** a giant */ big: boolean; /** came up by itself; what it will turn out to be */ odd: string | null; /** exactly what was put in, and when, while it can still be had back */ seed?: string; sown?: number }
interface Slot { x: number; y: number; z: number; yaw: number; size: number; id: string | null; mesh: THREE.Object3D | null; it: Interactable }
const plots: Plot[] = [], slots: Slot[] = [], owned = [true, true, false, false, false, false], bedMesh: THREE.Object3D[] = [], pegs: THREE.Object3D[] = []; let ctx: Ctx, batch: Batch, soilT: THREE.InstancedMesh, soilU: THREE.InstancedMesh, dirty = true, clock = -1, tick = 0
const orchard = grove('garden'), trees = new Map<Plot, Standing>()
const open = (p: Plot) => p.tree || owned[p.bed], P = (p: Plot, h = 0.15) => new THREE.Vector3(p.x, p.y + h, p.z), W = () => ctx.spaces.world.scene
/** The row along the rill in the three north beds. */
const byRill = (p: Plot) => !p.tree && p.bed % 2 === 0 && p.k % 8 > 5
const isDay = () => ctx.clock.day * 24 + ctx.clock.hour
const neighbours = (p: Plot) => p.tree ? [] : plots.filter(q => q !== p && q.bed === p.bed && !q.tree && Math.hypot(q.x - p.x, q.z - p.z) < 1.2)
const friends = (p: Plot) => { if (!p.id) return 0; const a = kindOf(p.id), g = growOf(p.id)!; let n = 0; for (const q of neighbours(p)) if (q.id && q.stage > 0) { const b = kindOf(q.id); if (b === g.likes || growOf(q.id)!.likes === a) n++ } return n }

// ---------------------------------------------------------------- verbs
/** Things worth saying once. */
const told = new Set<string>()
function tell(key: string, text: string, item?: string) { if (told.has(key)) return; told.add(key); after(0.7, () => ctx.ui.toast(text, { kind: 'good', ...(item ? { icon: ctx.items.icon(item) } : {}) })) }
const GROWN = ['just planted', 'coming up', 'half grown', 'nearly ripe', 'ripe'], nameOf = (p: Plot) => p.odd ? 'the stranger' : ctx.items.get(p.stage === 4 ? p.out : baseId(p.id!)).name.toLowerCase()
/** What the key will do to this square, and how the square is getting on. */
const say = (p: Plot, all = false): string | null => {
  if (!open(p) || wheelOpen() || p.pull) return null; const nm = p.id ? nameOf(p) : '', how = p.id ? GROWN[p.stage] : ''
  if (p.id && p.stage === 4) return p.tree ? `Shake the ${TREES[kindOf(p.id)].name}` : `${growOf(p.id)!.form === 'root' ? 'Pull' : 'Pick'} ${p.big ? 'the giant ' : ''}${nm}, ripe`
  if (p.id) return p.wet <= 0.2 ? `Water ${nm}, ${how}` : tendable(p) ? shy(p) ? 'Dust the moon flowers' : `Tend ${nm}, ${how}` : all ? `${nm[0].toUpperCase()}${nm.slice(1)}, ${how}. ${shy(p) ? 'Flowers after dark' : young(p) && !point.finger ? 'A number swaps it' : 'Nothing to do'}` : null
  if (!p.tilled) return 'Turn the soil'
  return seeds.has(p.tree) ? view ? marks.has(p) ? 'Marked. Now choose a crop' : 'Mark for planting' : 'Choose what to plant' : p.tree && !all ? null : 'Nothing to plant yet'
}
/** Seen from above: empty squares pointed out, waiting for somebody to say what goes in them. */
const marks = new Set<Plot>()
/** Its flowers open only after dark, and it will not set fruit until a moth, or you, has been to see them. */
const shy = (p: Plot) => p.stage === 2 && !!p.id && kindOf(p.id) === 'moon-melon'; let dark = false
type Mode = 'till' | 'plant' | 'water' | 'tend' | 'harvest'
/** Once a stage, if you like: loosen the soil and straighten the plant. Never needed. */
const tendable = (p: Plot) => !p.tree && (!shy(p) || dark) && !!p.id && p.stage > 0 && p.stage < 4 && !(p.done >> p.stage & 1)
const modeOf = (p: Plot): Mode | null => !open(p) || p.pull ? null : p.id ? p.stage === 4 ? 'harvest' : p.wet <= 0.2 ? 'water' : tendable(p) ? 'tend' : null : p.tilled ? 'plant' : 'till'
/** Just planted: it can still be taken out again whole, and something else put in. */
const young = (p: Plot | null): boolean => !!p && !!p.id && p.stage === 0 && !p.pull && !p.tree && open(p) && !!p.seed
function swap(p: Plot, id: string) {
  const old = p.seed!; if (old === id || ctx.time < (p.sown ?? -9) + 0.8 || !ctx.inventory.count(id)) { p.sway = 0.001; dirty = true; sound('rustle', P(p), 1.2, 0.3); return }
  p.id = null; p.prog = 0; p.seedPerfect = false; p.odd = null; p.seed = undefined; dirty = true; sound('pluck', P(p), 1.2, 0.7); chipBurst(P(p, 0.05), '#6b452c', { n: 6, speed: 1.1, up: 2, size: 0.055 }); trug.drop(old, P(p, 0.15), { size: 0.26, up: 0.8 }); sow([p], id)
}
let brush: Mode | null = null, /** when a plot was last worked */ worked = -9, /** squares done in this stroke: the pitch climbs with it */ run = 0
/** Squares waiting for the hero, in the order they were pointed at, and all that this stroke has been over. */
const jobs: { p: Plot; m: Mode; /** the seed somebody chose for this very square */ id?: string }[] = [], given = new Set<Plot>()
function order(p: Plot, m: Mode, id?: string) { if (given.has(p) || modeOf(p) !== m) return; given.add(p); jobs.push({ p, m, id }) }
/** One choice for exactly these squares. If there are fewer seeds than squares, the rest stay marked and ask again. */
function sow(l: Plot[], id: string) { run = 0; given.clear(); let n = ctx.inventory.count(id) - jobs.filter(j => j.id === id).length; for (const p of l) if (n > 0 && modeOf(p) === 'plant' && !jobs.some(j => j.p === p)) { n--; marks.delete(p); order(p, 'plant', id) } }
const markIt = (p: Plot) => { if (modeOf(p) !== 'plant' || marks.has(p) || p.tree || jobs.some(j => j.p === p)) return; marks.add(p); ctx.audio.play('ui-hover') }
const askMarked = () => { if (marks.size) seeds.ask(false, id => sow([...marks], id)) }
/** One press, one square. Holding on goes along whatever you point at next, with the same act. An empty square always asks: beside the bed at once, from above when all are marked. */
function use(p: Plot) {
  const m = modeOf(p); if (!m) { if (!p.pull && p.id) { p.sway = 0.001; dirty = true; sound('rustle', P(p), 1.2, 0.3) } return }
  if (m === 'plant') {
    if (!seeds.has(p.tree)) { ctx.ui.toast('Any crop is its own seed. Pick something, keep one back, and put it in here', { kind: 'good' }); return }
    if (!view) { seeds.ask(p.tree, id => sow([p], id), P(p)); return } if (painting && marks.delete(p)) { brush = null; ctx.audio.play('ui-hover'); return } markIt(p); brush = 'plant'; return
  }
  if (jobs.length > 1) return
  if (m === 'tend' && !shy(p)) tell('tend', 'Tended plants come up sooner. Twice before harvest, and each gives one more and is likelier to be perfect'); if (m === 'water') tell('water', 'Damp soil grows things. Dry soil only makes them wait')
  run = 0; given.clear(); brush = p.tree ? null : m; order(p, m)
}
const doing = (first: boolean, kind: 'dig' | 'place' | 'pluck', p: Plot, f: () => void) => { if (first) contact(kind, P(p), f); else f() }
function doTill(p: Plot, first = false) {
  const go = (q: Plot, d: number) => after(d, () => { if (q.tilled) return; q.tilled = true; q.sway = 0; dirty = true; sound('dig', P(q), 0.82 * note(run >> 1) ** 0.5 + Math.random() * 0.06, 0.85); whole(q, 'till'); chipBurst(P(q, 0.1), '#6b452c', { n: 9, speed: 1.7, up: 3.2, size: 0.09 }); burst('dust', P(q), { n: 5, speed: 1, up: 0.6, size: 0.4, colors: ['#8a6545'] }) })
  doing(first, 'dig', p, () => go(p, 0))
}
function doPlant(p: Plot, first: boolean, id?: string) {
  if (!id) return
  doing(first, 'place', p, () => {
    if (p.id || !ctx.inventory.remove(id, 1)) return; if (!ctx.inventory.count(id)) seeds.out(id); p.pull = 1; const back = owe(id), m = buildItem(id, 1), a = ctx.player.position.clone().add(new THREE.Vector3(0, 0.6, 0)), b = P(p, 0.05); W().add(m)
    tween(0.26, k => { m.position.lerpVectors(a, b, k); m.position.y += Math.sin(k * Math.PI) * 0.55; m.scale.setScalar(0.34 * (1 - k * 0.45)); m.rotation.y = k * 5 }, () => {
      m.removeFromParent(); back(); p.pull = 0; const kin = rareOf[id] ?? baseId(id); Object.assign(p, { id: kin, seedPerfect: isPerfect(id), out: kin, stage: 0, prog: 0, pop: 0, v: Math.floor(Math.random() * 3), care: 0, done: 0, big: false, odd: rareOf[id] && Math.random() < 0.35 ? id : null /* a rare seed comes true one time in three */, seed: id, sown: ctx.time }); dirty = true
      sound('plant', b, 0.9 * note(run), 0.9); whole(p, 'plant'); chipBurst(b, '#6b452c', { n: 5, speed: 1, up: 2, size: 0.06 }); ringPop(b, '#cfe89a', 0.8); ctx.events.emit('crop:plant', { id })
    })
  })
}
function pops(p: Plot, n: number, from: THREE.Vector3, up: number) {
  const id = p.out, g = growOf(id)!, best = isPerfect(id); for (let i = 0; i < n; i++) trug.drop(best && i > 0 ? baseId(id) : id, from, { delay: i * 0.085, size: Math.max(0.24, g.size * (g.form === 'flower' ? 0.55 : 0.6)), up: up + Math.min(5, i) * 0.06 })
  if (best) { after(0.1, () => { burst('spark', from, { n: 26, speed: 2.4, up: 3, size: 0.16, life: 0.8, colors: ['#ffd25e', '#fff3c4'] }); ringPop(from, '#ffd25e', 2.2); sound('gem', from, 1.2, 0.6) }); ctx.ui.toast(ctx.items.get(id).name, { icon: ctx.items.icon(id), kind: 'good' }) }
  else if (CROSSES.some(c => c.id === id)) ctx.ui.toast(`${ctx.items.get(id).name}. The neighbours have been talking`, { icon: ctx.items.icon(id), kind: 'good' })
}
function doHarvest(p: Plot, first = false) {
  const g = growOf(p.id!)!, n = p.big ? g.yield * 2 + 6 : g.yield + (friends(p) ? 1 : 0) + (p.care > 1 ? 1 : 0), root = g.form === 'root', big = g.form === 'vine' || g.form === 'head', f = P(p, root ? 0 : 0.2); p.pull = 0.01
  if (p.big) { heave(p, n); return }
  let still = () => {}; const out = () => {
    still(); /* or the last frame of the tug marks an empty square as busy for good */ if (p.odd) reveal(p); pops(p, n, f, root ? 1.15 : 0.8); ctx.events.emit('crop:harvest', { id: p.out, n }); sound(root || big ? 'pluck' : 'pick', f, root ? 0.85 : big ? 0.7 : 1, 1); if (root) sound('dig', f, 1.5, 0.4); chipBurst(P(p, 0.05), '#6b452c', { n: root ? 14 : big ? 9 : 3, speed: root ? 2.2 : 1.5, up: root ? 4.2 : 2.4, size: root ? 0.085 : 0.06 }); burst('leaf', P(p, 0.35), { n: 8, speed: 1.7, up: 1.6, size: 0.12, life: 0.8, colors: ['#8fc24c', '#5c9a3a', ctx.items.get(p.out).color] })
    if (isPerfect(p.out)) tell('perfect', `A perfect one${p.seedPerfect ? '. It came from a perfect seed' : friends(p) ? '. It liked its neighbours' : p.care ? '. You looked after it' : '. Plain luck, this time'}`, p.out)
    else if (friends(p)) { const a = kindOf(p.id!), q = neighbours(p).find(q => q.id && q.stage > 0 && (kindOf(q.id) === growOf(p.id!)!.likes || growOf(q.id)!.likes === a)); if (q) tell('friends', `One more than usual: it grew beside ${ctx.items.get(baseId(q.id!)).name.toLowerCase()}, and they get on`, p.out) }
    else if (p.care > 1) tell('care', 'One more than usual, for being looked after', p.out)
    picked(p); whole(p, 'harvest')
  }
  if (root) { // it resists: two tugs, then gives
    let t1 = false; if (first) ctx.player.act('pluck', f); tween(first ? 0.44 : 0.24, k => { const tug = Math.abs(Math.sin(k * Math.PI * 2)) * (0.4 + k * 0.6); p.pull = 0.01 + tug; dirty = true; if (!t1 && k > 0.28) { t1 = true; sound('rustle', f, 1.4, 0.5); chipBurst(P(p, 0.03), '#6b452c', { n: 4, speed: 0.8, up: 1.3, size: 0.05 }) } }, out)
  } else { still = tween(0.14, k => { p.pull = 0.01 + k * 0.5; dirty = true }); doing(first, 'pluck', p, () => first ? out() : after(0.1, out)) }
}
/** After the crop is off: some plants carry on, the rest leave the plot free. */
function picked(p: Plot) {
  p.pull = 0; p.care = p.done = 0; p.big = false; if (growOf(p.id!)!.again && !p.odd) { p.stage = 2; p.prog = 0; p.out = baseId(p.id!); p.pop = 0.35 } else { p.id = null; p.prog = 0; p.stage = 0 } p.odd = null; dirty = true
}
function reveal(p: Plot) { const id = p.out; after(0.5, () => { ctx.ui.toast(`So that is what it was. ${ctx.items.get(id).name}`, { icon: ctx.items.icon(id), kind: 'good' }); sound('discover', P(p), 1.1, 0.6) }); burst('spark', P(p, 0.4), { n: 20, speed: 2, up: 2.6, size: 0.15, life: 0.8, colors: ['#cbb7ff', '#ffffff', ctx.items.get(id).color] }) }
/** Loosen the soil round it with both paws; it shivers and stands straighter. */
function doTend(p: Plot, first = false) {
  p.done |= 1 << p.stage; const go = () => { p.care++; if (shy(p)) { p.prog = 1; opening(P(p, 0.4), run) } else p.prog = Math.min(0.99, p.prog + 0.2); p.sway = 0.001; p.pop = 0.05; dirty = true; const f = P(p, 0.12); sound('rustle', f, 1.15 * note(run) ** 0.6, 0.55); sound('plant', f, 0.85 * note(run), 0.4); chipBurst(f, '#5a3a26', { n: 7, speed: 1.1, up: 1.7, size: 0.055 }); burst('leaf', P(p, 0.3), { n: 4, speed: 0.9, up: 1.2, size: 0.08, life: 0.6, colors: ['#a9cf5a', '#d6ec8a'] })
    if (p.care > 1) burst('spark', P(p, 0.35), { n: 5, speed: 0.7, up: 1, size: 0.09, life: 0.5, colors: ['#fff3c4', '#e9f7b8'] }); whole(p, 'tend') }
  doing(first, 'pluck', p, go)
}
/** The last plot of a bed: the whole bed answers, front to back, with a rising chord. */
let wholeAt = -9
function whole(p: Plot, m: Mode) {
  if (p.tree || run < 3) return; const all = plots.filter(q => q.bed === p.bed && !q.tree), ok = all.every(q => m === 'till' ? q.tilled : m === 'plant' ? !!q.id : m === 'water' ? q.wet > WET - 1 : m === 'tend' ? !!q.id && !tendable(q) && q.wet > 0.2 : !q.id || q.stage < 4); if (!ok || ctx.time < wholeAt) return
  wholeAt = ctx.time + 1.5; all.sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z)).reverse().forEach((q, i) => after(0.12 + i * 0.055, () => { q.sway = 0.001; dirty = true; if (i % 2 === 0) sound('plant', P(q), note(i >> 1) * 1.5, 0.4); burst(m === 'water' ? 'drop' : m === 'till' ? 'dust' : 'spark', P(q, 0.2), { n: 4, speed: 0.7, up: 1.5, size: m === 'till' ? 0.3 : 0.1, life: 0.55, colors: m === 'water' ? ['#d9f6ff', '#a4e2f7'] : m === 'till' ? ['#8a6545'] : ['#fff3c4', '#e9f7b8'] }) }))
}
/** A giant does not want to come: three heaves, each lifting it further, then it lands beside you with a thud and falls into a heap. */
function heave(p: Plot, n: number) {
  const id = p.out, f = P(p, 0.1), calm = settings.reducedMotion ? 0.4 : 1; p.pull = 0.02; let said = -1; ctx.player.act('pluck', f)
  tween(1.95, k => {
    const t = Math.min(2.999, k * 3), i = Math.floor(t), u = t - i, strain = Math.sin(Math.min(1, u * 1.35) * Math.PI) * (0.35 + i * 0.3); p.pull = 0.02 + t * 0.12 + strain; if (u > 0.2) p.sway = 0.3 + 0.1 * calm; dirty = true
    if (i !== said) { said = i; if (i) ctx.player.act('pluck', f); sound('rustle', f, 0.75 + i * 0.12, 0.8); sound('dig', f, 0.55 + i * 0.12, 0.8); chipBurst(f, '#6b452c', { n: 8 + i * 4, speed: 1.3 + i * 0.5, up: 1.8 + i * 0.8, size: 0.09 }); for (const q of neighbours(p)) q.sway = 0.001 }
  }, () => {
    const m = buildItem(id, 0), g = growOf(id)!, S = g.size * 1.9, a = f.clone(), pl = ctx.player.position, d = Math.hypot(pl.x - p.x, pl.z - p.z) || 1, eye = ctx.cam.camera.position, away = (pl.z - p.z) * (eye.x - pl.x) - (pl.x - p.x) * (eye.z - pl.z) > 0 ? -1 : 1 /* it comes down on the far side of the hero, never in front of their face */, b = new THREE.Vector3(pl.x + (pl.z - p.z) / d * 1.15 * away, 0, pl.z - (pl.x - p.x) / d * 1.15 * away); b.y = heightAt(b.x, b.z) + S * 0.45; picked(p); W().add(m); const here = owe(id, n)
    sound('pluck', f, 0.5, 1); sound('dig', f, 0.7, 1); chipBurst(f, '#6b452c', { n: 26, speed: 2.8, up: 5, size: 0.12 }); burst('dust', f, { n: 12, speed: 2, up: 1, size: 0.6, colors: ['#8a6545'] }); ctx.player.act('cheer')
    tween(0.75, k => { m.position.lerpVectors(a, b, k); m.position.y += Math.sin(k * Math.PI) * 1.6; m.scale.setScalar(S * (0.95 + 0.05 * Math.min(1, k * 3))); m.rotation.set(k * 6.28, k * 3, 0) }, () => {
      sound('land', b, 0.6, 1); sound('mine', b, 0.4, 0.7); burst('dust', b, { n: 16, speed: 2.6, up: 0.6, size: 0.7, colors: ['#a98a66', '#8a6545'] }); ringPop(b, '#ffe9a8', 2.4); for (const q of plots) if (q.id && Math.hypot(q.x - b.x, q.z - b.z) < 5) q.sway = 0.001; dirty = true
      ctx.ui.toast(`A giant ${ctx.items.get(id).name.toLowerCase()}. It fed itself`, { icon: ctx.items.icon(id), kind: 'good' })
      tween(0.55, k => { const w = Math.exp(-k * 5) * Math.cos(k * 24) * 0.22 * calm; m.scale.set(S * (1 + w), S * (1 - w), S * (1 + w)) }, () => { m.removeFromParent(); sound('pluck', b, 0.8, 0.9); burst('leaf', b, { n: 14, speed: 2.2, up: 2.2, size: 0.13, life: 0.9, colors: ['#8fc24c', ctx.items.get(id).color] }); here(); for (let i = 0; i < n; i++) trug.drop(id, b, { delay: i * 0.075, size: Math.max(0.24, g.size * 0.6), up: 0.8 + (i % 4) * 0.1 }); ctx.events.emit('crop:harvest', { id, n }) })
    })
  })
}
function doShake(p: Plot) {
  const g = growOf(p.id!)!, t = treeShape(kindOf(p.id!), p.v % 2), n = g.yield + (p.out !== p.id ? 1 : 0); p.pull = 0.01
  contact('shake', P(p, 1.2), () => { p.sway = 0.001; sound('rustle', P(p, 1.5), 0.85); burst('leaf', P(p, 2.4), { n: 20, speed: 1.5, up: 0.5, radius: 1.1, size: 0.13, life: 1.6, gravity: 1.3, colors: ['#7fb545', '#a9cf5a', '#5c8f3a'] })
    const out = p.out; for (let i = 0; i < n; i++) { const id = isPerfect(out) && i ? baseId(out) : out, here = owe(id); after(0.06 + i * 0.09, () => { const a = t.anchors[i % t.anchors.length]; here(); dropFruit(id, new THREE.Vector3(p.x + a[0], p.y + a[1] - 0.2, p.z + a[2]), g.size * 0.8, new THREE.Vector3((ctx.player.position.x - p.x) * 0.2 + Math.random() - 0.5, 0.5, (ctx.player.position.z - p.z) * 0.2 + Math.random() - 0.5)) }) }
    ctx.events.emit('crop:harvest', { id: p.out, n }); p.care = p.done = 0; p.stage = 3; p.prog = 0; p.out = p.id!; p.pull = 0; dirty = true })
}
// ---------------------------------------------------------------- the can
const pour = { on: null as Plot | null, t: 0, next: 0, drip: 0 }, F = new THREE.Vector3(), R0 = new THREE.Vector3()
/** Waters the one square it is given. */
function water(dt: number) {
  const q = pour.on; if (!q) return; const pl = ctx.player; pour.t += dt; const yaw = Math.atan2(q.x - pl.position.x, q.z - pl.position.z), sn = Math.sin(yaw), cs = Math.cos(yaw), far = Math.max(0.7, Math.hypot(q.x - pl.position.x, q.z - pl.position.z)); F.set(q.x, pl.position.y, q.z)
  if (ctx.time >= pour.next) { pour.next = ctx.time + 0.8; pl.act('water', R0.set(pl.position.x + sn * 0.45, pl.position.y, pl.position.z + cs * 0.45)); sound('water', F, 0.95 + Math.random() * 0.1, 0.7) }
  pour.drip += dt * 60
  while (pour.drip > 1) { pour.drip--; const a = yaw + Math.sin(ctx.time * 5) * 0.12, sp = (far - 0.35) * (0.75 + Math.random() * 0.5) / 0.62; R0.set(pl.position.x + sn * 0.62, pl.position.y + 0.74, pl.position.z + cs * 0.62); burst('drop', R0, { n: 3, speed: 0.3, up: 1.3, size: 0.085, radius: 0.07, life: 0.62, gravity: 8, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, colors: ['#d9f6ff', '#a4e2f7', '#ffffff', '#7fd0f0'] })
    if (Math.random() < 0.35) { R0.set(q.x + (Math.random() - 0.5) * 0.6, q.y + 0.08, q.z + (Math.random() - 0.5) * 0.6); burst('drop', R0, { n: 3, speed: 0.8, up: 1.1, size: 0.07, radius: 0.05, life: 0.3, gravity: 7, colors: ['#ffffff', '#c9f0ff'] }) } }
  if (pour.t < (run ? 0.24 : 0.42)) return; pour.on = null; if (q.wet > WET - 0.5) return
  q.wet = WET; dirty = true; run++; worked = ctx.time; if (young(q) && ctx.time < q.sown! + 9 && seeds.has(false)) habit = 'plant'; /* planted, watered: then the next empty one */ if (q.id) { did('watered'); q.sway = 0.001; sound('plant', P(q), 1.1 * note(run), 0.45); burst('spark', P(q, 0.3), { n: 3, speed: 0.6, up: 0.9, size: 0.08, life: 0.45, colors: ['#d8f4ff'] }) } sound('water', P(q), 1.3 + Math.random() * 0.3, 0.35); whole(q, 'water'); burst('dust', P(q, 0.05), { n: 3, speed: 0.6, up: 0.2, size: 0.3, colors: ['#5a3d2c'] })
}
/** Is the hero turned toward it? 1 straight on, -1 behind. */
const toward = (x: number, z: number) => { const p = ctx.player, dx = x - p.position.x, dz = z - p.position.z, d = Math.hypot(dx, dz); return d < 0.3 ? 1 : (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / d }
/** Four corners and a thin line on the soil round the very square the key will act on: cream, or blue when it wants water. Drawn over the leaves, so that it shows in a full bed. */
let mark: THREE.Mesh, markA = 0; const flags: THREE.Mesh[] = []
function makeMark() {
  const v: number[] = [], q = (x0: number, z0: number, x1: number, z1: number) => v.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0), R = 0.47, L = 0.26, T = 0.05
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * R, z = b * R; q(Math.min(x, x - a * L), Math.min(z, z - b * T), Math.max(x, x - a * L), Math.max(z, z - b * T)); q(Math.min(x, x - a * T), Math.min(z - b * T, z - b * L), Math.max(x, x - a * T), Math.max(z - b * T, z - b * L)) }
  for (const a of [-1, 1]) { const r = a * (R - 0.008); q(-R, r - 0.008, R, r + 0.008); q(r - 0.008, -R, r + 0.008, R) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); m.name = 'gather:mark'; m.renderOrder = 2; m.visible = false; m.userData.noReflect = true; return m
}
function moveMark(dt: number) {
  const l = view ? [...marks] : []; flags.forEach((f, i) => { const p = l[i]; f.visible = !!p; if (p) f.position.set(p.x, p.y + 0.12, p.z) })
  const p = target && !wheelOpen() && !ctx.ui.openPanel && (view || seeds.asking || young(target) || interaction.current === target.it) ? target : null
  markA += ((p ? 0.95 : 0) - markA) * Math.min(1, dt * 14); mark.visible = markA > 0.02; if (!mark.visible) return
  const m = mark.material as THREE.MeshBasicMaterial; m.opacity = markA; if (!p) return; const far = Math.hypot(mark.position.x - p.x, mark.position.z - p.z) > 2.5, k = far ? 1 : Math.min(1, dt * 18)
  mark.position.x += (p.x - mark.position.x) * k; mark.position.z += (p.z - mark.position.z) * k; mark.position.y = p.y + 0.13; mark.scale.setScalar(1 + (settings.reducedMotion ? 0 : Math.sin(ctx.time * 4) * 0.02)); m.color.set(modeOf(p) === 'water' ? '#a9dcf5' : '#fff0c8')
}
// ---------------------------------------------------------------- which square
/** The square everything acts on, and whether somebody pointed at it or it is just the nearest. */
let target: Plot | null = null, pointed = false; const TALL = new Map<string, number>(), BX = new THREE.Box3(), HIT = new THREE.Vector3(), FAR = 4.5
/** How high the plant on it stands. */
function tall(p: Plot) {
  if (!p.id || p.stage < 1) return 0; const k = `${p.stage === 4 ? p.out : p.id}|${p.stage}`; let h = TALL.get(k)
  if (h === undefined) { h = 0; for (const q of stageModel(p.stage === 4 ? p.out : p.id, p.stage, 0, 3)) for (const o of q.parts) { if (!o.geo.boundingBox) o.geo.computeBoundingBox(); h = Math.max(h, BX.copy(o.geo.boundingBox!).applyMatrix4(q.m).max.y) } TALL.set(k, h) } return h * (p.big && p.stage === 4 ? 2 : 1.2)
}
/** The square a ray meets first: by a plant that stands on it, or by its soil. */
function hit(ray: THREE.Ray, reach = FAR): Plot | null {
  let best: Plot | null = null, bt = 1e9; const me = ctx.player.position
  for (const p of plots) { if (p.tree || !owned[p.bed] || Math.hypot(p.x - me.x, p.z - me.z) > reach) continue; const h = tall(p) * 0.94, r = h > 0.95 ? 0.17 /* a stem hides less than a bush */ : Math.min(0.26, h * 0.6)
    if (h > 0.12) { BX.min.set(p.x - r, p.y, p.z - r); BX.max.set(p.x + r, p.y + h, p.z + r); if (ray.intersectBox(BX, HIT)) { const t = HIT.distanceTo(ray.origin); if (t < bt) { bt = t; best = p } } }
    const t = (p.y - ray.origin.y) / ray.direction.y; if (t > 0 && t < bt && Math.abs(ray.origin.x + ray.direction.x * t - p.x) < 0.55 && Math.abs(ray.origin.z + ray.direction.z * t - p.z) < 0.53) { bt = t; best = p } }
  return best
}
/** The last thing done: without a pointer, the next square that wants the same comes before one that wants something else. */
let habit: Mode | null = null
function choose() {
  if (seeds.asking) return; const me = ctx.player.position, away = (p: Plot) => Math.hypot(p.x - me.x, p.z - me.z)
  if (view) { if (point.mode === 'mouse' && (point.fresh || ctx.time < view.settled)) { const p = hit(point.ray, 20); if (p?.bed === view.bed) target = p; pointed = true } return }
  // still mouse, still hero: still the same square, whatever the camera does
  if (!point.fresh && target && open(target) && (pointed || target.pull || jobs.length || modeOf(target) || pointed && young(target)) && away(target) < (pointed ? FAR + 0.6 : 2.7)) return
  const p = point.mode === 'none' ? null : hit(point.ray, point.mode === 'centre' ? 2.9 /* past the hero's ears the middle of the view lands on the next bed along: the one in front of you comes first */ : FAR); if (p) { target = p; pointed = true; return } pointed = false; let best: Plot | null = null, bs = -9
  hands.worked = worked; const far = ctx.time < worked + 8 ? 2.6 /* the far corner too, once you are at it */ : 2.15; for (const q of plots) { if (q.tree || !owned[q.bed]) continue; const d = away(q); if (d > (modeOf(q) === habit ? far : 2.15) || brush && (d > 1.65 /* one side of the bed, not both */ || modeOf(q) !== brush) || !modeOf(q)) continue; const t = toward(q.x, q.z), v = -d + t * 0.9 - (t < -0.35 ? 1 : 0) + (q === target ? 0.2 : 0) + (habit && ctx.time < worked + 8 && modeOf(q) === habit ? 0.7 /* the next one along, never the one behind the nearest */ : 0); if (v > bs) { bs = v; best = q } }
  if (!best && !brush) for (const q of plots) if (young(q)) { const d = away(q), v = -d + toward(q.x, q.z) * 0.9; if (d < 1.7 && v > bs) { bs = v; best = q } } // nothing to do here: then the one that can still be swapped
  target = best
}

// ---------------------------------------------------------------- going there and doing it
const REACH = 2.15, AISLE = 67.45; let hoe = 0, nextAt = 0, afoot = 0
/** Walks the hero to where this square can be reached, by the paths. True once there. */
function stepUp(p: Plot, dt: number) {
  const me = ctx.player.position, v = ctx.player.velocity; if (Math.hypot(p.x - me.x, p.z - me.z) < REACH) { afoot = 0; v.x *= 0.3; v.z *= 0.3; return true } if (ctx.player.state === 'action') return false
  const bx = p.tree ? p.x : BEDS[p.bed][0], side = Math.abs(me.x - bx) < BW / 2 + 0.3 ? p.x > bx ? 1 : -1 : me.x > bx ? 1 : -1, sx = p.tree ? p.x : bx + side * (BW / 2 + 0.45); let gx = sx, gz = p.z
  if (Math.abs(me.x - sx) > 0.5) { if (Math.abs(me.z - AISLE) > 0.35 && Math.abs(me.x - bx) > BW / 2 + 0.2 && Math.abs(me.x - sx) > 1) gx = me.x; gz = AISLE }
  const dx = gx - me.x, dz = gz - me.z, d = Math.hypot(dx, dz) || 1; v.x = dx / d * 3.6; v.z = dz / d * 3.6; afoot += dt; return false
}
const held = () => view ? painting || ctx.input.down('interact') : ctx.input.down('interact')
function work(dt: number) {
  if (brush) { const b = brush; if (!held()) { brush = null; if (b === 'plant' && keyed) askMarked() } else if (target && !seeds.asking) { if (b === 'plant') { if (view) markIt(target) } else order(target, b) } } for (const p of marks) if (modeOf(p) !== 'plant') marks.delete(p)
  if (pour.on) { water(dt); return } const j = jobs[0]; if (!j) return; const mv = ctx.input.move, p = j.p
  if (modeOf(p) !== j.m || afoot > 4) { jobs.shift(); afoot = 0; return } if (ctx.time < nextAt || busy()) return
  if (!ctx.input.locked && Math.hypot(mv.x, mv.y) > 0.1 && Math.hypot(p.x - ctx.player.position.x, p.z - ctx.player.position.z) > REACH) { jobs.shift(); return } // walked on: leave it
  if (!stepUp(p, dt)) return; jobs.shift(); const first = !run || ctx.time > worked + 0.9, f = P(p); if (j.m !== 'water') { run++; worked = ctx.time } nextAt = ctx.time + (first ? 0.1 : j.m === 'harvest' ? 0.15 : 0.19)
  habit = j.m; if (j.m === 'water') { worked = ctx.time; pour.on = p; pour.t = 0; if (first) pour.next = 0; return }
  if (!first && ctx.time > hoe) { hoe = ctx.time + 0.55; ctx.player.act(j.m === 'till' ? 'dig' : j.m === 'plant' ? 'place' : 'pluck', f) } else if (first) hoe = ctx.time + 0.55
  if (j.m === 'till') doTill(p, first); else if (j.m === 'plant') doPlant(p, first, j.id); else if (j.m === 'tend') doTend(p, first); else if (p.tree) doShake(p); else doHarvest(p, first)
}
// ---------------------------------------------------------------- one bed from above
let view: { bed: number; settled: number; unlock: () => void; stick: number } | null = null, painting = false, /** the marking hand is a key, not a pointer */ keyed = false, down: { x: number; y: number; t: number } | null = null, tag: HTMLElement
const sides: (1 | -1)[] = []
function look(bed: number) {
  if (view?.bed === bed) return; marks.clear(); const e = ctx.cam.camera.position, m = bedMesh[bed].position, side = sides[bed] ??= e.x > m.x ? 1 : -1 /* the same way round every time, or no pattern can be kept in mind */, wide = innerWidth / innerHeight, up = Math.max(6, 9 / Math.max(0.45, wide)), end = wide < 0.8, back = end ? 0 : up * 0.42
  ctx.cam.focus({ position: new THREE.Vector3(m.x + side * (end ? up * 0.02 : back), m.y + up, m.z + (end ? up * 0.42 * (e.z > m.z ? 1 : -1) : 0)), target: new THREE.Vector3(m.x + (end ? 0 : side * 0.72), m.y, m.z + (end ? 0.5 * (e.z > m.z ? 1 : -1) : 0)), fov: 42 })
  if (view) { view.bed = bed; view.settled = ctx.time + 1.4 } else { view = { bed, settled: ctx.time + 1.4, unlock: ctx.input.lock('bed'), stick: 0.3 }; ctx.audio.play('ui-open'); document.documentElement.classList.add('bed-view') } if (target?.bed !== bed) target = plots.find(p => p.bed === bed) ?? null
}
let leftAt = 0
function leave() { const v = view; if (!v) return; view = null; forgetPoint(); target = null; pointed = false; marks.clear(); leftAt = ctx.time + 0.1; painting = false; brush = null; jobs.length = 0; afoot = 0; ctx.cam.focus(null); ctx.audio.play('ui-close'); setTimeout(v.unlock, 40); document.documentElement.classList.remove('bed-view'); ctx.renderer.domElement.style.cursor = ''; tag.classList.remove('on') }
/** The bed you are beside, if you own it. */
const besideBed = () => target && !target.tree && Math.hypot(target.x - ctx.player.position.x, target.z - ctx.player.position.z) < FAR + 0.6 ? target.bed : BEDS.findIndex(([x, z], i) => owned[i] && Math.abs(ctx.player.position.x - x) < BW / 2 + 1.6 && Math.abs(ctx.player.position.z - z) < BL / 2 + 1.6)
const free = () => ctx.space.id === 'world' && !ctx.input.locked && !ctx.ui.openPanel && !wheelOpen() && !seeds.asking
function listen() {
  const cv = ctx.renderer.domElement; tag = document.createElement('div'); tag.className = 'gt'; ctx.ui.root.append(tag)
  addEventListener('pointerdown', e => {
    if (e.target !== cv || e.button > 0) return; down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (!view || seeds.asking || ctx.ui.openPanel) return; e.stopPropagation(); const p = hit(rayAt(ctx, e.clientX, e.clientY), 20); if (!p) return
    if (p.bed !== view.bed) { look(p.bed); return } target = p; painting = true; keyed = false; use(p)
  }, true)
  addEventListener('pointermove', e => { if (!view || e.pointerType === 'mouse' && !painting) return; if (painting && !seeds.asking) { const l = e.getCoalescedEvents?.() ?? []; for (const q of l.length ? l : [e]) { const p = hit(rayAt(ctx, q.clientX, q.clientY), 20); if (p?.bed === view.bed) { target = p; if (brush === 'plant') markIt(p); else if (brush) order(p, brush) } } } if (e.target === cv) e.stopPropagation() }, true)
  addEventListener('pointerup', e => {
    painting = false; const d = down; down = null; if (view || !d || e.target !== cv || e.button > 0 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7 || performance.now() - d.t > 450 || !free()) return
    const caught = document.pointerLockElement === cv, p = caught ? pointed ? target : null : hit(rayAt(ctx, e.clientX, e.clientY)); if (p) { target = p; look(p.bed) }
  }, true); addEventListener('pointercancel', () => { painting = false; down = null }, true)
  addEventListener('keydown', e => { if (!view || seeds.asking || ctx.ui.openPanel) return; if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Escape', 'KeyR'].includes(e.code)) { if (!e.repeat) leave(); if (e.code === 'Escape' || e.code === 'KeyR') { e.preventDefault(); e.stopPropagation() } } }, true)
}
const VERBS: Record<Mode, string> = { harvest: 'Pick all', till: 'Dig all', plant: 'Plant the rest', water: 'Water all', tend: 'Tend all' }, UP = new THREE.Vector3(), RT = new THREE.Vector3()
/** The whole bed at once, but only when somebody says so. */
function wholeBed(b: number, m: Mode) {
  if (m === 'plant') { for (const p of plots) if (p.bed === b) markIt(p); askMarked(); return } given.clear(); jobs.length = 0; run = 0; const me = ctx.player.position
  for (const p of plots.filter(q => q.bed === b && !q.tree && modeOf(q) === m).sort((a, c) => Math.round((a.z - c.z) * (me.z > BEDS[b][1] ? -10 : 10)) || Math.abs(a.x - me.x) - Math.abs(c.x - me.x))) order(p, m)
}
function bar(dt: number) {
  ctx.ui.root.classList.toggle('bed-point', pointed && point.mode === 'mouse' && !!target)
  const b = view ? view.bed : free() || seeds.asking ? besideBed() : -1, tree = !view && target === null && free() ? plots.find(p => p.tree && !p.id && Math.hypot(p.x - ctx.player.position.x, p.z - ctx.player.position.z) < 2) : undefined, bed = b >= 0 ? plots.filter(p => p.bed === b && !p.tree) : [], empty = bed.some(p => !p.id)
  const mine = free() || !!view, pad = padActive(), foot = !mine || b < 0 ? '' : view ? point.finger ? 'Tap a square, or draw along them' : pad ? '<kbd>Stick</kbd> choose, hold <kbd>X</kbd> to go along, <kbd>B</kbd> back' : 'Click a square or draw along them. <kbd>Esc</kbd> or walking goes back' : point.finger ? 'Tap the bed to see it from above' : `<kbd>${pad ? 'LB' : 'R'}</kbd> ${pad ? '' : 'or click: '}the bed from above`
  const list = view ? (['harvest', 'till', 'plant', 'water', 'tend'] as Mode[]).map(m => ({ m, n: bed.filter(p => modeOf(p) === m).length })).map(o => ({ label: o.n ? `${VERBS[o.m]} (${o.n})` : VERBS[o.m], run: () => wholeBed(b, o.m), off: !o.n || o.m === 'plant' && !seeds.has(false) })) : [] as { label: string; run: () => void; off?: boolean }[]
  const spot = target ?? tree, put = !mine || point.finger && !marks.size ? null : marks.size ? (id: string) => sow([...marks], id) : spot && modeOf(spot) === 'plant' && !jobs.length ? (id: string) => sow([spot], id) : young(target) && !jobs.length ? (id: string) => swap(target!, id) : null
  const title = view ? marks.size ? `<b>${marks.size} ${marks.size > 1 ? 'squares' : 'square'} marked.</b> Choose what goes in` : bed.some(p => modeOf(p) === 'plant') ? 'Mark empty squares, then choose what goes in them' : 'What you can plant' : 'What you can plant'
  if (view) list.push({ label: 'Done', run: leave }); seeds.update(dt, { show: b >= 0 && (empty || !!view || young(target)) ? 'bed' : tree && (seeds.has(true)) ? 'tree' : null, put, cards: !!view && marks.size > 0, title, foot: (put ? (seeds.count > 1 ? `<kbd>1</kbd> to <kbd>${Math.min(9, seeds.count)}</kbd> ` : '<kbd>1</kbd> ') + (marks.size ? 'plant in what is marked. ' : young(target) ? `put something else in for the ${nameOf(target!)}. ` : 'plant in the framed square. ') : '') + foot, deeds: list })
}
function viewing(dt: number) {
  if (!view) return; const I = ctx.input; if (I.pressed('cancel') && !seeds.asking) { leave(); return } if (ctx.space.id !== 'world' || ctx.ui.openPanel) { leave(); return }
  const p = target; if (!seeds.asking) {
    if (I.pressed('interact') && p) { keyed = true; use(p) } if (I.pressed('secondary')) { if (p) markIt(p); askMarked() } if (I.pressed('rotate') && padActive()) { leave(); return }
    const x = I.move.x, y = I.move.y; if (Math.hypot(x, y) < 0.4) view.stick = 0; else if ((view.stick -= dt) <= 0 && p) { view.stick = 0.22; UP.set(0, 1, 0).applyQuaternion(ctx.cam.camera.quaternion).setY(0).normalize(); RT.set(1, 0, 0).applyQuaternion(ctx.cam.camera.quaternion).setY(0).normalize(); const gx = RT.x * x + UP.x * y, gz = RT.z * x + UP.z * y; let best: Plot | null = null, bs = 0.6; for (const q of plots) if (q.bed === view.bed && !q.tree && q !== p) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), s = (dx * gx + dz * gz) / d / Math.max(1, d * 0.8); if (s > bs) { bs = s; best = q } } if (best) { target = best; ctx.audio.play('ui-hover') } }
  }
  const t = p && !seeds.asking ? say(p, true) : null; tag.classList.toggle('on', !!t); ctx.renderer.domElement.style.cursor = t ? 'pointer' : ''; if (!t || !p) return; if (tag.textContent !== t) tag.textContent = t; UP.set(p.x, p.y + 0.1 + Math.min(0.9, tall(p)), p.z).project(ctx.cam.camera); const z = parseFloat(getComputedStyle(ctx.ui.root).zoom) || 1; tag.style.transform = `translate(${((UP.x * 0.5 + 0.5) * innerWidth / z).toFixed(1)}px,${((0.5 - UP.y * 0.5) * innerHeight / z).toFixed(1)}px) translate(-50%,calc(-100% - ${tall(p) > 0.3 ? 12 : 54}px))`
}
// ---------------------------------------------------------------- growing
let luck = 0
/** Evening primrose folds up for the day. */
const shut = (p: Plot) => !dark && p.stage > 2 && kindOf(p.id!) === 'evening-primrose'
const NIGHT = ['moonbell', 'evening-primrose']
/** What can grow far too big. */
const HUGE = ['root', 'head', 'vine', 'mushroom']
/** Things that come up by themselves: a colour nobody planted, or something from much further off. */
const STRANGERS = [...CROSSES.map(c => c.id), 'moonbell', 'cloudberry', 'glowcap']
function stranger(sure = false) {
  if (plots.some(p => p.odd) || !sure && Math.random() > 0.34) return null; const l = plots.filter(p => !p.tree && owned[p.bed] && !p.id && !p.pull); if (!l.length) return null
  const p = l[Math.floor(Math.random() * l.length)], odd = STRANGERS[Math.floor(Math.random() * STRANGERS.length)], id = kindOf(odd); Object.assign(p, { tilled: true, id, out: id, odd, stage: 1, prog: 0, wet: WET, seedPerfect: false, v: Math.floor(Math.random() * 3), care: 0, done: 0, big: false, pop: 0, pull: 0 }); noticed = false; dirty = true; return p
}
let noticed = true
/** One load of compost: the eight plants with the most growing still to do. Each is looked after once more, and gets on faster. */
function feed(from: THREE.Vector3) {
  const l = plots.filter(p => open(p) && !p.tree && p.id && p.stage < 4 && !p.pull && !(p.done & 64)).sort((a, b) => a.stage - b.stage || Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z)).slice(0, 8)
  l.forEach((p, i) => { p.done |= 64; const f = P(p, 0.12), m = new THREE.Vector3(); after(0.35 + i * 0.09, () => tween(0.45, k => { m.lerpVectors(from, f, k); m.y += Math.sin(k * Math.PI) * 1.1; if (Math.random() < 0.7) burst('dust', m, { n: 1, speed: 0.2, up: 0.1, size: 0.14, life: 0.3, colors: ['#5a3c26'] }) }, () => { p.care++; if (!shy(p)) p.prog = Math.min(0.99, p.prog + 0.4); p.sway = 0.001; p.pop = 0.05; dirty = true; sound('plant', f, 0.85 * note(i), 0.6); chipBurst(f, '#4a3020', { n: 6, speed: 1.2, up: 1.6, size: 0.055 }); burst('spark', P(p, 0.3), { n: 4, speed: 0.6, up: 0.9, size: 0.08, life: 0.5, colors: ['#e9f7b8'] }) })) })
  return l.length
}
function ripen(p: Plot) {
  p.big = false; if (p.odd) { p.out = p.odd; return }
  if (HUGE.includes(growOf(p.id!)!.form) && !plots.some(q => q !== p && q.big)) { luck++; if (Math.random() < 0.015 + 0.012 * p.care + 0.004 * luck) { luck = 0; p.big = true; p.out = p.id!; return } }
  const id = p.id!, f = friends(p), x = CROSSES.find(c => c.of === id && neighbours(p).some(q => q.id && kindOf(q.id) === c.mate && q.stage >= 2)); p.out = x && Math.random() < 0.3 ? x.id : id; if (Math.random() < 0.05 + f * 0.09 + p.care * 0.05 + (p.seedPerfect ? 0.18 : 0)) p.out = `perfect-${p.out}`
}
function grow() {
  const now = isDay(); if (clock < 0) clock = now; const dh = Math.max(0, now - clock); clock = now; if (rill.on) for (const p of plots) if (byRill(p) && p.wet < WET) { if (p.wet <= 0.2) dirty = true; p.wet = WET + dh /* what the row drinks, it gets back */ } if (!dh) return; let shown = 0
  for (const p of plots) {
    if (!open(p) || p.wet <= 0) continue; const d = Math.min(dh, p.wet), was = p.wet; p.wet -= d; if (was > 0.2 && p.wet <= 0.2) dirty = true; if (!p.id || p.stage >= 4 || p.pull) continue
    p.prog += d / (growOf(p.id)!.hours * (1 - Math.min(0.24, friends(p) * 0.12))); let up = 0; while (p.prog >= 1 && p.stage < 4) { if (shy(p) && !nightWithin(now, dh)) { p.prog = 1; break } p.prog--; p.stage++; up++; if (p.stage === 4) ripen(p) } if (!up) continue
    const near = ctx.space.id === 'world' && Math.hypot(p.x - ctx.player.position.x, p.z - ctx.player.position.z) < 34; p.pop = near ? -0.05 - shown * 0.09 : 1; if (near) { shown++; const s = p.stage; after(0.05 + shown * 0.09, () => { sound('grow', P(p), 0.8 + s * 0.12, 0.6); burst('leaf', P(p, 0.25), { n: 5, speed: 1.1, up: 1.7, size: 0.09, life: 0.7, colors: ['#a9cf5a', '#d6ec8a'] }); if (s === 4 && p.big) { sound('mine', P(p), 0.45, 0.7); burst('dust', P(p), { n: 12, speed: 2, up: 0.7, size: 0.6, colors: ['#8a6545'] }); ctx.ui.toast(`Something in the bed has got out of hand`, { icon: ctx.items.icon(p.id!), kind: 'good' }) } if (s === 4) ringPop(P(p, 0.4), isPerfect(p.out) ? '#ffd25e' : '#e9f7b8', 1.3) }) } dirty = true
  }
}
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color()
/** A giant is all fruit: its leaves grow only a little, so they do not bury you. */
const spread = (p: Plot, m: THREE.Matrix4) => { M2.multiplyMatrices(M, m); return p.big && p.stage === 4 && m.elements[12] === 0 && m.elements[14] === 0 && growOf(p.id!)!.form === 'vine' ? M2.scale(LEAF) : M2 }, LEAF = new THREE.Vector3(0.68, 0.68, 0.68)
const drawn = new THREE.Vector3(1e9, 0, 0), bedShade = new THREE.BoxGeometry(BW + 0.1, BH + 0.1, BL + 0.1); bedShade.deleteAttribute('uv'); bedShade.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72), 3)); bedShade.setAttribute('aSurf', new THREE.BufferAttribute(new Float32Array(96), 4))
function draw() {
  const me = ctx.player.position, qk = ctx.quality === 'low' ? 0.5 : ctx.quality === 'medium' ? 0.75 : 1; drawn.copy(me); orchard.length = 0; batch.begin(); bedMesh.forEach((b, i) => { if (owned[i]) batch.shade(bedShade, M.makeTranslation(b.position.x, b.position.y + BH / 2 - 0.05, b.position.z)) })
  let t = 0, u = 0
  for (const p of plots) {
    if (!open(p)) continue
    if (!p.tree) { M.compose(V.set(p.x, p.y, p.z), Q.identity(), S.set(1, 1, 1)); const m = p.tilled ? soilT : soilU, i = p.tilled ? t++ : u++; m.setMatrixAt(i, M); const w = 1 - 0.52 * p.dark; m.setColorAt(i, col.setRGB(w, w * 0.96, w * 0.95)) }
    if (!p.id) continue; const k = p.pop < 0 ? 0.001 + ease.spring(1) * 0.72 : p.pop < 1 ? 0.72 + 0.28 * ease.spring(p.pop) : 1, st = p.pop > 0 && p.pop < 1 ? 1 + 0.35 * Math.exp(-p.pop * 7) * Math.cos(p.pop * 17) : 1, root = growOf(p.id)!.form === 'root', pl = p.pull * (root ? 0.32 : -0.24), droop = p.tree || !p.id || p.stage > 3 ? 0 : 1 - p.dark, w = p.sway > 0 && p.sway < 1.2 ? Math.sin(p.sway * 21) * Math.exp(-p.sway * 4) * (p.tree ? 0.05 : 0.16) : 0
    const h1 = hash1(p.k * 7 + 3), h2 = hash1(p.k * 11 + 5), big = p.tree ? 1 : p.big && p.stage === 4 ? 2 : p.stage > 1 ? 1.08 + h1 * 0.36 : 0.92 + h1 * 0.34, jx = p.tree ? 0 : (h1 - 0.5) * 0.2, jz = p.tree ? 0 : (h2 - 0.5) * 0.2
    M.compose(V.set(p.x + jx, p.y + (root ? p.pull * 0.05 : 0), p.z + jz), Q.setFromEuler(E.set(w + (h2 - 0.5) * 0.12 + droop * 0.3, p.k * 2.4, w * 0.6 + droop * (h1 - 0.5) * 0.3)), S.set(k * (1 - pl * 0.4) / Math.sqrt(st), k * st * (1 + pl) * (1 - droop * 0.22), k * (1 - pl * 0.4) / Math.sqrt(st)).multiplyScalar(big))
    if (p.tree && p.stage > 0) { let g = trees.get(p); if (!g) trees.set(p, g = { id: '', age: 'full', v: 0, x: p.x, y: p.y, z: p.z, s: 1, yaw: p.k * 2.4, lean: 0, seed: seedOf(p.k) }); g.id = kindOf(p.id); g.v = p.v % 2; g.age = p.stage < 3 ? 'young' : p.stage === 3 ? 'bloom' : 'full'; g.s = k * [0, 0.55, 1, 0.85, 1][p.stage]; g.lean = w * 1.8; orchard.push(g); treeMatrix(g, M) }
    const d = Math.hypot(p.x - me.x, p.z - me.z) * (p.big && p.stage === 4 ? 0.4 : 1) /* twice the size: keep the fine build for longer */; if (d > 75 * qk + 10) continue
    const what = p.stage === 4 ? p.out : p.id, st2 = shut(p) ? 2 : p.stage, huge = p.big && p.stage === 4, v = huge ? p.v + 20 : shy(p) && dark ? p.v + 10 : p.v
    if (!p.tree && d < 11 * qk && qk > 0.5) for (const q of stageModel(what, st2, huge ? p.v : v, huge ? 2 : 4)) batch.shade(q.parts[0].geo, spread(p, q.m)) // the crudest build casts the shadow
    const lod = p.tree ? d < 5 * qk && qk > 0.5 ? 0 : d < 11 * qk ? 1 : 2 : qk > 0.5 ? d < 2.7 * qk ? 0 : d < 5.5 * qk ? 1 : d < 9 * qk ? 2 : 3 : d < (growOf(p.id)!.form === 'head' ? 5 /* cheap, and shards any lower */ : 2) ? 1 : d < 5 ? 2 : 3
    for (const q of stageModel(what, st2, v, lod)) batch.add(q.parts, spread(p, q.m))
    if (p.stage === 0 && !p.tree && d < 16) for (const q of labelParts(p.id)) batch.add(q.parts, M2.makeTranslation(p.x + 0.29, p.y, p.z - 0.29).multiply(q.m)) // always in the same corner of its own square
  }
  for (const [m, id, k] of potted) { const d = Math.hypot(m.elements[12] - me.x, m.elements[14] - me.z); if (d < 60 * qk) for (const q of stageModel(id, 4, 1, qk > 0.5 && d < 6 * qk ? 0 : d < (qk > 0.5 ? 15 * qk : 4) ? 1 : 2)) batch.add(q.parts, M2.copy(m).scale(S.set(k, k, k)).multiply(q.m)) }
  replant(); batch.end(); for (const [m, n] of [[soilT, t], [soilU, u]] as const) { m.count = n; m.visible = n > 0 && Math.hypot(me.x + 24, me.z - 67) < 95 * qk; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true } dirty = false
}
// ---------------------------------------------------------------- beds you can buy, and things on show
function setBed(i: number, pop = false) {
  bedMesh[i].visible = owned[i]; lawns[i].visible = !owned[i]; bedGround(i); pegs[i].visible = !owned[i] && (i === 0 || owned[i - 1]); if (pegs[i + 1] && owned[i] && !owned[i + 1]) pegs[i + 1].visible = true; dirty = true; for (const c of bedCols[i]) owned[i] ? ctx.spaces.world.colliders.add(c) : ctx.spaces.world.colliders.delete(c)
  if (pop) { const m = bedMesh[i]; tween(0.6, k => m.scale.set(1, Math.max(0.01, ease.spring(k)), 1)); const p = m.position.clone(); for (let q = 0; q < 6; q++) after(q * 0.05, () => { V.set(p.x + (hash1(q) - 0.5) * BW, p.y + 0.2, p.z + (hash1(q + 7) - 0.5) * BL); burst('dust', V, { n: 5, speed: 1.4, up: 0.8, size: 0.5, colors: ['#a98a66'] }); chipBurst(V, '#6b452c', { n: 5 }); sound('craft', V, 0.8 + q * 0.08, 0.5) }) }
}
const bedCols: Collider[][] = []
let show: THREE.Group
function setSlot(s: Slot, id: string | null, pop = false) { s.mesh?.removeFromParent(); s.mesh = null; s.id = id; if (!id || !ctx.items.has(id)) return; const m = ctx.items.model(id), b = new THREE.Box3().setFromObject(m), z = b.getSize(V), k = s.size / Math.max(z.x, z.y, z.z, 0.01); m.traverse(o => { o.castShadow = ctx.quality !== 'low'; o.receiveShadow = true }); m.position.set(s.x, s.y, s.z); m.rotation.y = s.yaw; m.scale.setScalar(k); show.add(m); s.mesh = m; if (pop) tween(0.55, t => { const e = ease.spring(t); m.scale.set(k * (2 - e), k * e, k * (2 - e)) }) }
function onSlot(s: Slot) {
  if (busy()) return; const p = new THREE.Vector3(s.x, s.y + 0.15, s.z)
  if (s.id) { const id = s.id; contact('pick', p, () => { setSlot(s, null); collect(id, p, { size: s.size, up: 0.4 }) }); return }
  const all = ctx.inventory.all().filter(i => ctx.items.get(i.id).category !== 'furniture').sort((a, b) => ctx.items.get(b.id).rarity - ctx.items.get(a.id).rarity)
  openWheel(ctx, 'Put on show', all.map(i => ({ id: i.id, n: i.n, note: ctx.items.get(i.id).desc })), id => contact('place', p, () => { if (!ctx.inventory.remove(id, 1)) return; setSlot(s, id, true); sound('place', p); burst('dust', p, { n: 5, speed: 0.8, up: 0.3, size: 0.22, colors: ['#d9cdb4'] }) }))
}
/** Turns the ground inside the fence to trodden earth and straw, in the one map that terrain and grass both read. */
function clearGrass() {
  const tex = groundTexture(), d = tex.image.data as Uint8Array, N = tex.image.width as number, to = (v: number) => Math.round((v + HALF) / WORLD_SIZE * N - 0.5), srgb = [158, 134, 98]
  for (let j = to(60); j <= to(75.6); j++) for (let i = to(-33.4); i <= to(-18.2); i++) { const x = (i + 0.5) / N * WORLD_SIZE - HALF, z = (j + 0.5) / N * WORLD_SIZE - HALF, e = Math.min(x + 33, -18.9 - x, z - 60.4, 75.2 - z) + (hash1(i * 31 + j) - 0.5) * 0.9; if (e < 0) continue; const k = (j * N + i) * 4, f = Math.min(1, e * 0.9), g = 0.85 + hash1(i * 7 + j * 13) * 0.3; for (let q = 0; q < 3; q++) d[k + q] = Math.round(d[k + q] * (1 - f) + srgb[q] * g * f); d[k + 3] = Math.round(d[k + 3] * (1 - f)) }
  for (const [x, z] of TREES_AT) { const k = (to(z) * N + to(x)) * 4; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) d[k + a * 4 + b * N * 4 + 3] *= 0.25 }
  tex.needsUpdate = true
}
/** A bed nobody has worked for years: its old furrows slumped and greening over, with a few plants that sowed themselves. Duller than a working bed on purpose. */
function fallow(b: number) {
  const s = new Sculpt(0.75), far = s.d < 0.1, mid = s.d < 0.3, [bx, bz] = BEDS[b], hx = BW / 2 + 0.05, hz = BL / 2, H = (i: number) => hash1(i + b * 97), gy = (x: number, z: number) => heightAt(bx + x, bz + z)
  const edge = (x: number, z: number) => Math.min(hx - Math.abs(x), hz - Math.abs(z)) + (n3(x * 2.3 + b * 3, 1, z * 2.3) - 0.5) * 0.4, ridge = (x: number) => Math.cos(x / BW * TAU * 4), lift = (x: number, z: number) => { const e = edge(x, z), k = ss(-0.02, 0.3, e); return -0.05 + k * (0.1 + (ridge(x + 0.06 * Math.sin(z * 1.7 + b)) * 0.5 + 0.5) * 0.13 * (0.6 + 0.6 * n3(x * 1.5, b, z * 1.2)) + 0.03 * n3(x * 9, 2, z * 9)) }
  s.surface({ nu: far ? 16 : mid ? 26 : 52, nv: far ? 6 : mid ? 16 : 44, s: [0.05, 0, 0, 0], p: (u, v) => { const x = (u - 0.5) * 2 * hx, z = (0.5 - v) * 2 * hz; return [bx + x, gy(x, z) + lift(x, z), bz + z] }, c: (u, v) => { const x = (u - 0.5) * 2 * hx, z = (0.5 - v) * 2 * hz, r = ridge(x + 0.06 * Math.sin(z * 1.7 + b)) * 0.5 + 0.5, g = n3(x * 5, b * 3, z * 5); return mix(mix(C('#3d2a1d'), C('#76573c'), r * 0.6 + g * 0.45), C('#56703a'), ss(0.5, 0.75, n3(x * 1.6 + b * 4, 5, z * 1.6)) * 0.65) } })
  // weeds have the furrows in patches; the rest is bare
  for (let i = 0; i < (far ? 14 : mid ? 190 : 480); i++) { const x = (H(i) - 0.5) * hx * 2, z = (H(i + 900) - 0.5) * hz * 2, e = edge(x, z); if (e < 0.03 || n3(x * 1.6 + b * 4, 5, z * 1.6) < (e < 0.22 ? 0.25 : 0.4)) continue; const g = gy(x, z) + lift(x, z), m = at(bx + x, g, bz + z, 0, i * 2.4, 0)
    if (i % 9) s.leaf({ m: m.multiply(at(0, -0.02, 0, 0.3 + H(i) * 0.8, 0, 0)), len: far ? 0.2 : 0.13 + H(i + 2) * 0.2, w: far ? 0.09 : mid ? 0.05 : 0.026, bend: 0.7, c: C('#3c6a34'), c2: mix(C('#6d9a48'), C('#a3b866'), H(i + 3)), veins: 0, vein: 0, nu: 2, nv: 3, s: leafy })
    else if (!far) { const h = 0.08 + H(i + 7) * 0.08; s.tube([[0, -0.03, 0], [0, h, 0]], 0.005, C('#6d9a48'), { nu: 4, nv: 2, m }); s.ball(0.022, C(i % 2 ? '#e9dfe6' : '#c99ad0'), { nu: 7, nv: 5, s: [0.1, 0.6, 0, 0], m: m.multiply(at(0, h, 0, 0.2, 0, 0, [1.2, 0.7, 1.2])) }) } }
  return s.geometry()
}
/** Dark old soil with thin grass where no bed stands yet, bare earth under one that does. */
function bedGround(b: number) {
  const tex = groundTexture(), d = tex.image.data as Uint8Array, N = tex.image.width as number, to = (v: number) => Math.round((v + HALF) / WORLD_SIZE * N - 0.5), [bx, bz] = BEDS[b]
  for (let j = to(bz - BL / 2 + 0.1); j <= to(bz + BL / 2 - 0.1); j++) for (let i = to(bx - BW / 2 + 0.1); i <= to(bx + BW / 2 - 0.1); i++) { const k = (j * N + i) * 4, h = hash1(i * 7 + j * 13), c = owned[b] ? [158, 134, 98, 0] : [104 + h * 16, 88 + h * 18, 58, 0]; for (let q = 0; q < 4; q++) d[k + q] = Math.round(c[q]) }
  tex.needsUpdate = true
}
const lawns: THREE.Object3D[] = []
/** Where the brick runs: along the middle, and between each pair of beds. */
const leafy: [number, number, number, number] = [0.2, 0.6, 0, 0]
const inBeds = (x: number, z: number, m: number) => BEDS.some(([bx, bz]) => Math.abs(x - bx) < BW / 2 + m && Math.abs(z - bz) < BL / 2 + m)
const onBrick = (x: number, z: number, m = 0) => Math.abs(z - 67.45) < 0.6 + m && x > -33 || Math.abs(x + 24.25) < 0.42 + m || Math.abs(x + 27.95) < 0.42 + m
/** Old brick paths, pea gravel, herbs in the cracks, tools left out: a garden that is worth looking at before anything grows. */
function dressing() {
  const s = new Sculpt(0.75), far = s.d < 0.1, mid = s.d < 0.3, y = (x: number, z: number) => heightAt(x, z), W2 = 0.15, L2 = 0.3
  const RED = [C('#ab5e45'), C('#ba6c4e'), C('#c98362'), C('#b2654c'), C('#cf9474'), C('#9c5444')]
  const brick = (x: number, z: number, a: number, k: number) => {
    const g = y(x, z), h = hash1(k), t = hash1(k + 71), base = RED[Math.floor(h * 5.99)], w = W2 / 2 - 0.009, l = L2 / 2 - 0.009, top = 0.045 + t * 0.016, lx = (h - 0.5) * 0.05, lz = (t - 0.5) * 0.05
    s.surface({ nu: 4, nv: far ? 1 : mid ? 2 : 3, close: true, m: at(x, g, z, lx, a, lz), s: [0.08, 0, 0, 0], p: (u, v) => { const q = Math.floor(u * 4 + 0.5) & 3, X = q === 0 || q === 3 ? w : -w, Z = q < 2 ? l : -l; if (far) return v === 0 ? [X * 1.05, top, Z * 1.03] : [0, top + 0.004, 0]; const e = hash1(k * 9 + q) * 0.14; return v === 0 ? [X, -0.03, Z] : v === 1 ? [0, top + 0.003, 0] : mid ? [X * 0.93, top, Z * 0.96] : v < 0.5 ? [X, top - 0.012, Z * 0.99] : [X * (0.9 - e), top, Z * (0.95 - e * 0.5)] }, c: (_u, v, q) => mix(mul(base, v === 0 ? 0.42 : v < 0.5 ? 1.16 /* worn pale at the edge */ : 0.9 + t * 0.16 + (n3(q[0] * 30 + k, 2, q[2] * 30) - 0.5) * 0.16), C('#8fa65c'), h > 0.86 && v < 1 ? 0.55 : n3(q[0] * 3 + x, 1, z) > 0.75 ? 0.2 : 0) })
  }
  // a bed of sand under the bricks, then the bricks: basket weave on the wide path, running bond on the narrow ones
  const under = (x0: number, x1: number, z0: number, z1: number) => { const lng = x1 - x0 > z1 - z0, n = Math.round((lng ? x1 - x0 : z1 - z0) / (far ? 1 : 0.3)); s.surface({ nu: lng ? 2 : n, nv: lng ? n : 2, s: [0.05, 0, 0, 0], p: (u, v) => { const x = x0 + (x1 - x0) * (lng ? v : 1 - u), z = z0 + (z1 - z0) * (lng ? 1 - u : v), e = Math.abs((lng ? u : u) - 0.5) > 0.4 || false; return [x, y(x, z) + (e ? -0.03 : 0.004), z] }, c: (u, v) => mix(C('#7d6a50'), C('#8c9a5a'), n3(u * 4, v * 40, 2) > 0.6 ? 0.5 : 0) }) }
  under(-33, -17.4, 66.78, 68.12); let k = 1
  for (let i = 0; i < 52; i++) for (let j = 0; j < 4; j++) { const cx = -17.55 - i * L2, cz = 66.99 + j * L2; for (const q of [-1, 1]) { k++; if (hash1(k * 3) > 0.985) continue; (i + j) & 1 ? brick(cx + q * W2 / 2, cz, 0, k) : brick(cx, cz + q * W2 / 2, Math.PI / 2, k) } }
  for (const ax of [-24.25, -27.95]) for (const [z0, z1] of [[60.9, 66.78], [68.12, 74.7]]) { under(ax - 0.5, ax + 0.5, z0, z1); const n = Math.floor((z1 - z0) / W2); for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) { k++; const x = ax - L2 + i * L2 + (j & 1 ? 0.075 : -0.075); if (hash1(k * 5) > 0.985) continue; brick(x, z0 + W2 / 2 + j * W2, Math.PI / 2, k) } }
  // pea gravel, thicker against the edges
  const GR = [C('#d8c7a2'), C('#efe2c4'), C('#b9a88c'), C('#c99f7a'), C('#a8a49a')]
  if (!far) for (let i = 0; i < (mid ? 500 : 1500); i++) { const x = -32.6 + hash1(i) * 13.5, z = 60.8 + hash1(i + 3000) * 14, r = 0.022 + hash1(i + 6000) ** 3 * 0.05; if (inBeds(x, z, 0.02) || onBrick(x, z, 0.02)) continue; s.surface({ nu: 5, nv: 2, close: true, s: [0.15, 0, 0, 0], m: at(x, y(x, z), z, 0, i, 0, [1.2, 0.7, 0.9]), p: (u, v) => v === 1 ? [0, r, 0] : [Math.sin(u * TAU) * r * (1 - v * 0.35), v * r * 1.5, Math.cos(u * TAU) * r * (1 - v * 0.35)], c: (_u, v) => mul(GR[i % 5], 0.72 + v * 0.35) }) }
  const tuft = (x: number, z: number, n: number, c: RGB, d: RGB, h: number, q: number, w = 0.024) => { const N = far ? 3 : mid ? Math.ceil(n * 0.55) : n, g = y(x, z) - 0.02; for (let i = 0; i < N; i++) { const a = i * 2.4 + q; s.leaf({ m: at(x + Math.sin(a) * 0.07, g, z + Math.cos(a) * 0.07, 0, a, 0).multiply(at(0, 0, 0, 0.2 + hash1(i + q) * 0.7, 0, 0)), len: h * (0.7 + hash1(i * 3 + q) * 0.5), w: w * (far ? 3 : mid ? 1.7 : 1), bend: 0.8, c, c2: d, veins: 0, nu: 2, nv: 4 }) } }
  for (let i = 0; i < 60; i++) { const side = i % 4, t = hash1(i + 60), x = side === 0 ? -32.7 : side === 1 ? -19 : -32.3 + t * 13.4, z = side === 2 ? 60.7 : side === 3 ? 74.6 : 60.9 + t * 13.3; if (Math.abs(z - 67.4) < 1.1 && side < 2) continue; tuft(x + (hash1(i) - 0.5) * 0.4, z + (hash1(i + 5) - 0.5) * 0.4, 12, C('#5d9440'), C('#c2dc6a'), 0.3 + hash1(i + 8) * 0.24, i) }
  // cushions of thyme and chamomile that spill over the brick edges, never in the middle of the walk
  const cushion = (cx: number, cz: number, R: number, i: number) => { const kind = i % 3, bl = [C('#fffdf4'), C('#d9a2dc'), C('#f7d264')][kind], g = y(cx, cz), hgt = R * 0.42, up = (x: number, z: number) => hgt * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / R / R)); s.ball(R * 0.94, (_u, v, p) => mix(C('#3f7337'), C('#7fae4a'), v * 0.5 + n3(p[0] * 9, p[1] * 9, p[2] * 9) * 0.4), { nu: 12, nv: 8, s: leafy, m: at(cx, g - 0.02, cz, 0, 0, 0, [1, 0.42, 1]) }); const n = far ? 0 : Math.round((mid ? 26 : 70) * R / 0.3); for (let j = 0; j < n; j++) { const a = j * 2.4, r = R * Math.sqrt((j + 0.5) / n), dx = Math.sin(a) * r, dz = Math.cos(a) * r, m = at(cx + dx, g + up(dx, dz) - 0.02, cz + dz, 0, a, 0); if (j % 3) s.leaf({ m: m.multiply(at(0, 0, 0, 0.35 + r / R * 0.6, 0, 0)), len: 0.085, w: mid ? 0.05 : 0.026, bend: 0.5, c: C('#5a9444'), c2: C('#bfdc74'), veins: 0, vein: 0, nu: 2, nv: 3, s: leafy }); else s.ball(0.019 + hash1(j) * 0.008, (_u, v) => mix(bl, kind ? mul(bl, 1.12) : C('#f3c63e'), v > 0.8 ? 1 : 0), { nu: 7, nv: 5, s: [0.1, 0.6, 0, 0], m: m.multiply(at(0, 0.045, 0, r / R * 0.5, 0, 0, [1, 0.6, 1])) }) } }
  for (let i = 0, q = 0; i < 300 && q < 34; i++) { const along = i % 3, t = hash1(i + 700), e = i & 1 ? 1 : -1, x = along === 0 ? -32.4 + t * 13 : (along === 1 ? -24.25 : -27.95) + e * 0.5, z = along === 0 ? 67.45 + e * 0.72 : 61.2 + t * 13; if (inBeds(x, z, 0.03) || along && Math.abs(z - 67.45) < 0.9) continue; q++; cushion(x, z, 0.13 + hash1(i + 40) * 0.13, i) }
  for (let i = 0, q = 0; i < 400 && q < 40; i++) { const x = -32.7 + hash1(i + 210) * 13.6, z = 60.9 + hash1(i + 410) * 13.7; if (inBeds(x, z, 0.12) || onBrick(x, z, 0.1) || n3(x * 0.8, 4, z * 0.8) < 0.45) continue; q++; const r = 0.1 + hash1(i + 11) ** 2 * 0.24; cushion(x, z, r, i); if (q % 3 === 0) tuft(x + r, z + 0.05, 7, C('#6a9a48'), C('#cfe07a'), 0.16 + hash1(i) * 0.14, i) }
  for (let i = 0; i < 7; i++) cushion(-32.1 + hash1(i) * 0.5, 61.4 + i * 1.9 + (Math.abs(61.4 + i * 1.9 - 67.4) < 1 ? 1 : 0), 0.24 + hash1(i + 9) * 0.1, i)
  // straw where it was forked off the barrow
  if (!far) for (let i = 0; i < (mid ? 80 : 260); i++) { const r = 0.75 * Math.sqrt(hash1(i + 4)), a = hash1(i + 90) * TAU, q = i % 3, x = [-19.6, -31.75, -26.1][q] + Math.sin(a) * r, z = [69.1, 63.4, 74][q] + Math.cos(a) * r; if (inBeds(x, z, 0.02)) continue; s.tube([[-0.1, 0, 0], [0, 0.015, 0.01], [0.1, 0, 0]], 0.007, mix(C('#cfae5c'), C('#e6d3a0'), hash1(i + 9)), { nu: 4, nv: 2, m: at(x, y(x, z) + 0.022 + hash1(i) * 0.03, z, 0, i, 0, 0.7 + hash1(i + 5)), s: [0.2, 0, 0, 0] }) }
  // bean wigwams: hazel poles lashed at the top, scarlet runners winding up
  const POLE = [C('#8a6a48'), C('#c3a274')]
  for (const [wx, wz, sd] of [[-20.35, 73.35, 1], [-31.95, 71.6, 2]]) s.with(at(wx, y(wx, wz), wz, 0, sd, 0), () => { const n = 7, H = 2.15, R = 0.46; for (let i = 0; i < n; i++) { const a = i / n * TAU, f = (t: number): P3 => [Math.sin(a) * R * (1 - t * 1.12), H * t, Math.cos(a) * R * (1 - t * 1.12)]; s.tube([f(-0.03), f(0.5), f(1.02)], t => 0.02 - t * 0.006, (_u, v) => mix(POLE[0], POLE[1], n3(v * 30, i, 1)), { nu: 7, nv: 4 }); const reach = 0.55 + hash1(i + sd) * 0.4, m = far ? 5 : mid ? 11 : 20; for (let j = 0; j < m; j++) { const t = (j + 0.5) / m * reach, q = f(t), b = a + j * 2.4; s.leaf({ m: at(q[0], q[1], q[2], 0, b, 0).multiply(at(0, 0, 0.02, 1.0 + hash1(j) * 0.5, 0, 0)), len: (far ? 0.3 : mid ? 0.21 : 0.17) * (1 - t * 0.3), w: far ? 0.13 : mid ? 0.09 : 0.075, bend: 0.9, belly: 0.6, c: C('#4f8a3a'), c2: C('#a8cf5e'), nu: 4, nv: 6, s: leafy }); if (!far && j % 4 === 2) for (let e = 0; e < 4; e++) s.ball(0.02, C(e & 1 ? '#e8432a' : '#ff7a4a'), { nu: 6, nv: 5, s: [0.2, 0.6, 0, 0], m: at(q[0] * 1.25, q[1] + 0.05 + e * 0.028, q[2] * 1.25, 0, e, 0, [1.2, 0.8, 0.8]) }) } } s.lathe([[0.075, 1.86], [0.09, 1.89], [0.09, 1.95], [0.07, 1.98]], C('#c9a562'), { nu: 12, nv: 5 }) })
  // rhubarb forcers and a stack of clay pots by the shed end
  const clay = (x: number, z: number, pr: [number, number][], tilt = 0) => s.lathe(pr, (_u, v, p) => mix(mix(C('#b65f3e'), C('#e09a70'), n3(p[0] * 7, p[1] * 7, p[2] * 7)), C('#ece0c8'), n3(p[0] * 4, p[1] * 5 + 3, p[2] * 4) > 0.64 ? 0.4 : 0), { nu: 26, nv: 26, s: [0.2, 0, 0, 0], m: at(x, y(x, z) + (tilt ? 0.13 : 0), z, tilt, x * 3, 0) })
  const bellJar: [number, number][] = [[0.27, 0], [0.28, 0.06], [0.255, 0.09], [0.26, 0.34], [0.2, 0.5], [0.11, 0.55], [0.12, 0.6], [0.16, 0.61], [0.13, 0.66], [0.04, 0.68], [0.045, 0.72], [0, 0.74]]; clay(-32.1, 69.6, bellJar); clay(-32.35, 70.25, bellJar.map(q => [q[0] * 0.8, q[1] * 0.78]))
  for (let i = 0; i < 4; i++) clay(-20.55 + i * 0.001, 61.35, [[0, i * 0.075], [0.1, i * 0.075], [0.14, 0.22 + i * 0.075], [0.16, 0.225 + i * 0.075], [0.16, 0.27 + i * 0.075], [0.135, 0.27 + i * 0.075], [0.12, 0.2 + i * 0.075]]); clay(-20.05, 61.6, [[0, 0], [0.09, 0], [0.13, 0.2], [0.145, 0.205], [0.145, 0.25], [0.12, 0.25], [0.1, 0.05], [0, 0.04]], 1.45)
  // slate markers at the corner of each bed's walk
  BEDS.forEach(([bx, bz], i) => { const x = bx + 0.75, z = 67.45 + Math.sign(bz - 67.45) * 0.76; s.surface({ nu: 4, nv: 2, close: true, s: [0.35, 0, 0, 0], m: at(x, y(x, z), z, 0.25 * Math.sign(67.45 - bz), 0.2 * (i % 3 - 1), 0), p: (u, v) => { const q = Math.floor(u * 4 + 0.5) & 3, X = (q === 0 || q === 3 ? 1 : -1) * 0.1, Z = (q < 2 ? 1 : -1) * 0.012; return v === 1 ? [0, 0.25, 0] : [X, v ? 0.24 : -0.05, Z] }, c: (_u, v) => mix(C('#4c5a66'), C('#8093a0'), v) }) })
  const pot = (x: number, z: number, r: number, h: number, a: RGB, b: RGB, kind: number) => { const g = y(x, z); s.lathe([[0, 0], [r * 0.7, 0], [r * 0.98, h * 0.82], [r * 1.12, h * 0.85], [r * 1.12, h], [r * 0.94, h], [r * 0.9, h * 0.84], [0, h * 0.82]], (_u, v, p) => v > 0.85 ? C('#4a3222') : mix(mix(a, b, n3(p[0] * 8 + x, p[1] * 8, p[2] * 8)), C('#e8dfcc'), n3(p[0] * 5, p[1] * 5 + x, p[2] * 5) > 0.7 ? 0.45 : 0), { nu: 24, nv: 20, m: at(x, g, z), s: [0.25, 0, 0, 0] }); return at(x, g + h * 0.8, z, 0, kind, 0) }
  const pots: [THREE.Matrix4, string, number][] = [[pot(-17.75, 66.2, 0.27, 0.42, C('#b0583a'), C('#dc9068'), 1), 'lavender', 0.8], [pot(-17.7, 68.75, 0.24, 0.36, C('#4a7f86'), C('#8fc0bc'), 2), 'daisy', 0.85], [pot(-28.1, 61.4, 0.22, 0.32, C('#b0583a'), C('#dc9068'), 4), 'foxglove', 0.75], [pot(-31.9, 73.6, 0.3, 0.44, C('#b0583a'), C('#dc9068'), 3), 'sunflower', 0.8], [pot(-19.6, 73.7, 0.25, 0.36, C('#c9a24a'), C('#ecd08a'), 5), 'poppy', 0.85]]
  potted = pots; return s.geometry()
}
let potted: [THREE.Matrix4, string, number][] = []
/** What the last tenant left growing. */
function tenant() {
  const left: [number, string, number][] = [[0, 'carrot', 4], [1, 'lavender', 4], [2, 'carrot', 4], [3, 'strawberry', 4], [4, 'carrot', 4], [5, 'cabbage', 3], [6, 'daisy', 2], [7, 'tomato', 3]]; for (const [i, id, s] of left) Object.assign(plots[i], { tilled: true, id, out: id, stage: s, v: i % 3 }); Object.assign(plots[49], { id: 'apple', out: 'apple', stage: 4, v: 0 })
}
const named = (n: string) => { const g = new THREE.Group(); g.name = 'gather:' + n; W().add(g); return g }
export const gardenPlots = plots, gardenSlots = slots, gardenAim = { get target() { return target }, get pointed() { return pointed }, get view() { return !!view }, get jobs() { return jobs.length }, get marks() { return marks.size }, tall: (p: Plot) => tall(p) }
const bare = (p: Plot) => Object.assign(p, { tilled: p.tree, id: null, out: '', stage: 0, prog: 0, wet: 0, seedPerfect: false, care: 0, done: 0, big: false, odd: null, pop: 1, pull: 0, sway: 9 }), plots8 = () => plots.filter(open)
/** For developer mode. */
export const gardenDev = {
  has: (b: number) => owned[b],
  state: () => `${owned.filter(Boolean).length} of 6 beds, ${plots8().filter(p => p.id).length} plants`,
  field: () => { const l = plots8().filter(p => p.id); return l.length ? `${l.filter(p => p.stage === 4).length} ripe, ${l.filter(p => p.stage < 4 && p.wet <= 0.2).length} thirsty, ${l.length} in all` : 'Nothing planted' },
  buy() { owned.forEach((o, i) => { if (!o) { owned[i] = true; setBed(i, true) } }) },
  reset() { brush = null; marks.clear(); jobs.length = 0; for (const p of plots) bare(p); for (let i = 2; i < 6; i++) owned[i] = false; for (let i = 0; i < 6; i++) setBed(i); seeds.load(); tenant(); dirty = true },
  /** Every open plot at this stage, a different crop in each pair of rows; empty tree pits get trees. */
  fill(stage: number) { const row = Object.keys(GROW).filter(k => GROW[k].form !== 'tree'), wood = Object.keys(GROW).filter(k => GROW[k].form === 'tree'); for (const p of plots8()) { const id = p.tree ? wood[(p.k - 48) % wood.length] : row[(p.k >> 1) % row.length]; Object.assign(p, { tilled: true, id, out: id, stage, prog: 0, wet: WET, seedPerfect: false, v: p.k % 3, care: 0, done: 0, big: false, odd: null, pop: 0, pull: 0 }); if (stage === 4) ripen(p) } dirty = true },
  dry() { for (const p of plots) p.wet = 0; dirty = true }, wet() { for (const p of plots8()) if (p.tilled) p.wet = WET; dirty = true },
  /** Bed two: moon melons in flower on one side, evening primroses on the other. */
  dusk() { for (const p of plots) if (p.bed === 1 && !p.tree) { const id = p.k & 1 ? 'evening-primrose' : 'moon-melon'; Object.assign(p, { tilled: true, id, out: id, stage: p.k & 1 ? 4 : 2, prog: 0, wet: WET, seedPerfect: false, v: p.k % 3, care: 0, done: 0, big: false, odd: null, pop: 0, pull: 0 }) } dirty = true },
  night: () => `${plots.filter(shy).length} moon melons waiting for dark, flowers ${dark ? 'open' : 'shut'}`,
  stage() { for (const p of plots8()) if (p.id && p.stage < 4) { p.stage++; p.prog = 0; p.pop = 0; if (p.stage === 4) ripen(p) } dirty = true },
  /** The clock moves on 24 hours with the beds kept wet, which is more than anybody manages. */
  day() { grow(); gardenDev.wet(); for (let i = 0; i < 24; i++) { clock--; gardenDev.wet(); grow() } ctx.clock.day++; ctx.events.emit('day', { day: ctx.clock.day }); clock = isDay() },
  cross() { const x = CROSSES[crossed++ % CROSSES.length]; plots.slice(0, 8).forEach((p, i) => { const mate = (i + (i >> 1)) % 2 === 1, id = mate ? x.mate : x.of; Object.assign(p, { tilled: true, id, out: mate ? id : x.id, stage: 4, prog: 0, wet: WET, v: i % 3, care: 0, done: 0, big: false, odd: null, pop: 0, pull: 0 }) }); dirty = true; ctx.ui.toast(`${ctx.items.get(x.of).name} beside ${ctx.items.get(x.mate).name.toLowerCase()} can give ${ctx.items.get(x.id).name.toLowerCase()}`, { icon: ctx.items.icon(x.id) }) },
  giant() { const l = plots8().filter(p => !p.tree), p = l.find(q => q.id && q.stage === 4 && HUGE.includes(growOf(q.id)!.form)) ?? l[0]; if (!p.id || !HUGE.includes(growOf(p.id)!.form)) p.id = 'pumpkin'; Object.assign(p, { tilled: true, out: p.id, odd: null, stage: 4, big: true, wet: WET, pop: 0, pull: 0 }); dirty = true },
  stranger() { for (const p of plots) p.odd = null; if (!stranger(true)) { const p = plots.find(q => !q.tree && owned[q.bed])!; bare(p); stranger(true) } },
  perfect() { for (const p of plots8()) if (p.id && p.stage === 4 && !p.big && !isPerfect(p.out)) p.out = `perfect-${p.out}`; dirty = true },
}
let crossed = 0
export const gardenSystem: System = {
  name: 'gather-garden',
  setup(c) {
    ctx = c; clearGrass(); batch = new Batch('gather:crops', true); W().add(batch.group); const cols = c.spaces.world.colliders, build = (show = named('show'), named('garden')), put = (make: () => THREE.BufferGeometry | THREE.Object3D, x: number, y: number, z: number, ry = 0, o: { shadow?: boolean; k?: number; clear?: [number, number][]; near?: number } = {}) => { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = ry; build.add(h); fixed(c, h, make, o); return h }
    const soil = (t: boolean) => { const m = new THREE.InstancedMesh(soilModel(t, c.quality === 'low' ? 0.13 : c.quality === 'medium' ? 0.5 : 0.6), plantMat, 48); m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, col.set('#fff')); m.userData.noReflect = true; m.name = 'gather:soil'; W().add(m); return m }; soilT = soil(true); soilU = soil(false)
    detail.k = 0.3; const pegG = pegsModel(), sign = signModel(); detail.k = 1
    BEDS.forEach(([x, z], i) => {
      let y = 0; for (const a of [-1, 1]) for (const b of [-1, 0, 1]) y += heightAt(x + a, z + b * 2) / 6; lawns.push(put(() => fallow(i), 0, 0, 0, 0, { shadow: false })); bedMesh.push(put(() => bedModel(i % 2 ? 11 : 3), x, y, z, 0, { shadow: false, near: 0.35 })); const g = new THREE.Group(); g.add(new THREE.Mesh(pegG, plantMat), sign.clone()); g.children[1].position.set(0.4, 0, -BL / 2 + 0.5); g.children[1].rotation.y = 0.3; g.position.set(x, y, z); g.traverse(o => { o.castShadow = false }); build.add(g); pegs.push(g); bedCols.push([{ kind: 'box', x, z, hx: BW / 2 + 0.02, hz: BL / 2 + 0.02, y0: y - 1, y1: y + 0.3 }])
      for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) plots.push({ k: plots.length, bed: i, tree: false, x: x - 0.5 + q, y: y + SOIL, z: z - 1.53 + r * 1.02, tilled: false, id: null, stage: 0, prog: 0, wet: 0, seedPerfect: false, out: '', v: 0, pop: 1, pull: 0, sway: 9, dark: 0, care: 0, done: 0, big: false, odd: null, it: null! })
      if (PRICE[i]) c.interactables.add({ space: 'world', position: new THREE.Vector3(x, y + 0.3, z), radius: 2.4, get priority() { const p = c.player.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < 1.7 && dx * Math.sin(c.player.yaw) + dz * Math.cos(c.player.yaw) > 0.8 * d ? 1 /* right before it and looking at it: that is what is meant, not the carrot next door */ : -0.1 }, hold: 0.8, prompt: () => pegs[i].visible ? c.inventory.petals >= PRICE[i] ? `Build a bed (${PRICE[i]} petals)` : `A bed here costs ${PRICE[i]} petals` : null, interact: () => { if (owned[i] || c.inventory.petals < PRICE[i]) return; c.inventory.petals -= PRICE[i]; owned[i] = true; contact('craft', bedMesh[i].position, () => setBed(i, true)) } })
    })
    for (const [x, z] of TREES_AT) plots.push({ k: plots.length, bed: -1, tree: true, x, y: heightAt(x, z), z, tilled: true, id: null, stage: 0, prog: 0, wet: 0, seedPerfect: false, out: '', v: 0, pop: 1, pull: 0, sway: 9, dark: 0, care: 0, done: 0, big: false, odd: null, it: null! })
    for (const p of plots) { p.it = { space: 'world', position: P(p), get radius() { return p.tree ? 2 : target !== p ? -1 : pointed ? FAR + 0.6 : 2.7 }, get priority() { return p.tree ? 0 : pointed ? point.mode === 'mouse' ? 0.6 : 0.1 : 0.05 + (p.big && p.stage === 4 ? 0.3 : 0) }, prompt: () => say(p, pointed && target === p), interact: () => use(p) }; c.interactables.add(p.it) }
    put(() => { const s = new Sculpt(0.8); for (const p of plots) if (p.tree) for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, r = 0.66 + hash1(i + p.k) * 0.07, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; s.ball(0.14 + hash1(i * 3 + p.k) * 0.05, mix(C('#837d74'), C('#c0b8a8'), hash1(i + p.k * 3)), { nu: 9, nv: 7, s: [0.1, 0, 0, 0], m: at(x, heightAt(x, z) + 0.03, z, 0, i, 0, [1.1, 0.7, 0.9]), f: (q, w, e) => 0.8 + 0.35 * n3(q * 2 + i, w * 2, e * 2) }) }
      for (const p of plots) if (p.tree) s.lathe([[0.7, -0.05], [0.5, 0.05], [0.25, 0.08], [0, 0.09]], (_u, _v, q) => mix(C('#4a2f20'), C('#8a5d3c'), n3(q[0] * 14 + p.k, q[1] * 14, q[2] * 14)), { nu: 26, nv: 8, m: at(p.x, p.y, p.z), s: [0.04, 0, 0, 0] }); return s.geometry() }, 0, 0, 0, 0, { shadow: false })
    // the shed, the butt, the fence and the gate
    const obj = (make: () => THREE.Object3D, x: number, z: number, ry = 0) => put(make, x, heightAt(x, z), z, ry); obj(shedModel, -30.6, 59.3, 0); cols.add({ kind: 'box', x: -30.6, z: 59.3, hx: 1.4, hz: 1.12, y1: heightAt(-30.6, 59.3) + 2.9 }); obj(buttModel, -28.65, 59.95); cols.add({ kind: 'circle', x: -28.65, z: 59.95, r: 0.45, y1: heightAt(-28.65, 59.95) + 1.1 }); put(gateModel, -18.62, heightAt(-18.62, 67.45), 67.45, Math.PI / 2, { clear: [-1.15, 1.15].map(q => [-18.62, 67.45 + q] as [number, number]) }); for (const q of [-1.16, 1.16]) cols.add({ kind: 'circle', x: -18.7, z: 67.45 + q, r: 0.12 })
    const run: { a: [number, number]; b: [number, number] }[] = [{ a: [-18.6, 66.24], b: [-18.6, 63.6] }, { a: [-18.6, 63.6], b: [-20.7, 60.6] }, { a: [-20.7, 60.6], b: [-27.9, 60.5] }, { a: [-32.6, 60.6], b: [-32.6, 66.5] }, { a: [-32.6, 68.4], b: [-32.6, 74.7] }, { a: [-32.6, 74.7], b: [-18.6, 74.7] }, { a: [-18.6, 74.7], b: [-18.6, 68.66] }]
    put(() => fenceModel(run, heightAt), 0, 0, 0); for (const { a, b } of run) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 1.2); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = heightAt(x, z); cols.add({ kind: 'box', x, z, hx: L / n / 2, hz: 0.06, yaw: -Math.atan2(b[1] - a[1], b[0] - a[0]), y0: y - 1, y1: y + 0.72 }) } }
    spreadOut(c, build, dressing, 4); put(rillModel, 0, 0, 0, 0, { shadow: false })
    const slot = (x: number, y: number, z: number, yaw: number, size: number) => { const s: Slot = { x, y, z, yaw, size, id: null, mesh: null, it: null! }; s.it = { space: 'world', position: new THREE.Vector3(x, y, z), radius: 1.35, get priority() { return toward(x, z) > 0.8 ? -0.02 : -0.4 }, prompt: () => wheelOpen() || brush || jobs.length || ctx.time < worked + 1.2 /* not while there is work in hand */ ? null : s.id ? `Take the ${c.items.get(s.id).name.toLowerCase()}` : 'Put something on show', interact: () => onSlot(s) }; c.interactables.add(s.it); slots.push(s) }
    const stand = (k: keyof typeof STANDS, x: number, z: number, ry: number, r: number) => { const o = obj(STANDS[k].build, x, z, ry); if (r) cols.add({ kind: 'circle', x, z, r, y1: o.position.y + STANDS[k].top + 0.3 /* and what stands on it */ }); return o.position.y + STANDS[k].top }
    const sx = -25.9, sz = 73.95, sy = stand('shelf', sx, sz, Math.PI, 0); cols.add({ kind: 'box', x: sx, z: sz, hx: 1.7, hz: 0.28, y1: sy + 0.3 }); for (let i = 0; i < 5; i++) slot(sx - 1.36 + i * 0.68, sy, sz, Math.PI, 0.44)
    slot(-17.3, stand('plinth', -17.3, 70.2, 0, 0.34), 70.2, -1.2, 0.62); slot(-17.3, stand('plinth', -17.3, 65.0, 0, 0.34), 65.0, 1.5, 0.62); slot(-22.6, stand('plinth', -22.6, 61.35, 0, 0.34), 61.35, 0, 0.62)
    for (const [x, z] of [[-31.75, 62.1], [-31.8, 63.1]]) { const y = stand('crate', x, z, 1.4 + z, 0.36); const j = STANDS.jar.build(); j.position.set(x, y, z); build.add(j); slot(x, y + 0.05, z, 1.6, 0.27) }
    for (const q of slots.slice(5, 8)) q.size = 0.6
    bakeShadows(W(), 'gather:garden shadow')
    // what the last tenant left growing
    tenant()
    for (let i = 0; i < 6; i++) setBed(i)
    setSlot(slots[5], 'pumpkin'); setSlot(slots[6], 'amethyst'); setSlot(slots[7], 'riverstone'); setSlot(slots[1], 'pinecone'); setSlot(slots[3], 'feather') // the last tenant left a few things
    c.save.slice<{ owned: boolean[]; t: number; seeds?: ReturnType<typeof seeds.save>; plots: any[][]; show: (string | null)[]; luck?: number; told?: string[] }>('garden', {
      save: () => ({ owned: [...owned], t: isDay(), seeds: seeds.save(), plots: plots.map(p => [+p.tilled, p.id, p.stage, +p.prog.toFixed(3), +p.wet.toFixed(2), +p.seedPerfect, p.out, p.v, p.care, p.done, +p.big, p.odd, p.stage === 0 && p.seed || null]), luck, show: slots.map(s => s.id), told: [...told] }),
      load: d => { d.owned.forEach((o, i) => { owned[i] = o }); for (let i = 0; i < 6; i++) setBed(i); clock = d.t; seeds.load(d.seeds); told.clear(); d.told?.forEach(k => told.add(k)); luck = d.luck ?? 0; noticed = true; d.plots.forEach((q, i) => { const p = plots[i]; if (!p) return; const ok = !q[1] || growOf(q[1]); Object.assign(p, { tilled: !!q[0], id: ok ? q[1] : null, stage: q[2], prog: q[3], wet: q[4], seedPerfect: !!q[5], out: q[6], v: q[7], care: q[8] ?? 0, done: q[9] ?? 0, big: !!q[10], odd: q[11] && growOf(q[11]) ? q[11] : null, seed: q[12] && c.items.has(q[12]) ? q[12] : undefined, pop: 1, pull: 0 }) }); d.show.forEach((id, i) => { if (slots[i]) setSlot(slots[i], id && c.items.has(id) ? id : null) }); dirty = true },
    })
    rill.setup(c, plantMat, x => { for (const p of plots) if (byRill(p) && p.wet < WET - 1 && p.x > x - 0.15) { p.wet = WET; p.sway = 0.001; dirty = true; burst('spark', P(p, 0.3), { n: 5, speed: 0.7, up: 1.1, size: 0.09, life: 0.5, colors: ['#d8f4ff', '#ffffff'] }); sound('plant', P(p), 1.4, 0.4) } })
    setupPoint(c); seeds.setup(c); listen(); mark = makeMark(); W().add(mark); for (let i = 0; i < 8; i++) { const f = makeMark(), m = f.material as THREE.MeshBasicMaterial; f.name = 'gather:flag'; m.color.set('#ffc13d'); m.opacity = 1; f.scale.setScalar(0.86); flags.push(f); W().add(f) } trug.setup(c); market.setup(c); compost.setup(c, feed); guideSetup(c, plots, b => owned[b]); c.events.on('day', () => { stranger() })
    nightFlowers((x, z, r, add) => { for (const p of plots) if (p.id && Math.hypot(p.x - x, p.z - z) < r) { if (shy(p)) add(p.x, p.y + 0.45, p.z, () => { if (p.wet > 0.2) p.prog = Math.min(1, p.prog + 0.08) }); else if (p.stage > 2 && NIGHT.includes(kindOf(p.id))) add(p.x, p.y + 0.6, p.z) } })
    extraGlints.add(() => { for (const p of plots) if (p.id && (p.odd || p.stage === 4 && (p.big || isPerfect(p.out)))) glint.add(p.x, p.y + 0.5, p.z, hash1(p.k), 3) })
  },
  update(c, dt) {
    updatePoint(c, dt, !!view); market.update(dt); tick -= dt; if (tick < 0) { tick = 0.25; grow() } if (c.space.id !== 'world' || Math.hypot(c.player.position.x + 25, c.player.position.z - 67) > 90 && !dirty) { brush = null; jobs.length = 0; pour.on = null; target = null; if (view) leave(); bar(dt); if (c.space.id !== 'world' || !dirty) return }
    choose(); if (c.input.pressed('rotate') && free() && ctx.time > leftAt) { const b = besideBed(); if (b >= 0) look(b) } else viewing(dt); work(dt); bar(dt); moveMark(dt)
    if (dark !== isDark(c.clock.hour)) { dark = !dark; dirty = true; let i = 0; for (const p of plots) if (p.id && (shy(p) || p.stage > 2 && kindOf(p.id) === 'evening-primrose')) { p.pop = 0.05; if (dark && c.space.id === 'world') { const n = i++; after(0.2 + n * 0.12, () => opening(P(p, 0.4), n)) } } }
    trug.update(dt); rill.update(dt);
    if (!noticed) { const p = plots.find(q => q.odd); if (!p) noticed = true; else if (Math.hypot(p.x - c.player.position.x, p.z - c.player.position.z) < 7) { noticed = true; p.pop = 0; p.sway = 0.001; ringPop(P(p, 0.3), '#cbb7ff', 1.6); sound('grow', P(p), 0.7, 0.8); c.ui.toast('Something has come up by itself. Nobody planted that', { kind: 'good' }) } }
    if (c.input.pressed('secondary') && free()) { const p = target && besideBed() >= 0 ? target : plots.find(q => q.tree && !q.id && Math.hypot(q.x - c.player.position.x, q.z - c.player.position.z) < 2); if (p && modeOf(p) === 'plant') use(p) }
    let anim = false; for (const p of plots) { if (p.pop < 1) { p.pop = Math.min(1, p.pop + dt * 1.5); anim = true } if (p.sway > 0 && p.sway < 1.2) { p.sway += dt; anim = true } const t = p.wet > 0.2 ? 1 : 0; if (Math.abs(p.dark - t) > 0.01) { p.dark += (t - p.dark) * Math.min(1, dt * 7); anim = true } }
    updateFixed(c); if (dirty || anim || drawn.distanceToSquared(c.player.position) > 4) draw()
  },
}
