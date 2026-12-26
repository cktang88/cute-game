/**
 * Who is out at Snow Cross: three on the slope and two on the tarn, each in a manner of their own. They come down, ride the chair up beside whoever sits there, and come down again.
 *   the old badger     upright as a church, snowplough all the way, the widest turns on the blue run
 *   the small mouse    straight down the red one, folded up like a letter; goes over at the same bump every time, sits, shakes, goes on
 *   the cat            on a board down the red one, lazily; leaves the ground now and then and does not mention it
 *   the deer           eights on the ice, one leg up, and a slow turn on the spot in the middle
 *   the hedgehog       round the edge, arms going like a windmill. Every day a little less
 * They keep out of the player's way, leave tracks and scratches near the player only, and go home at eight.
 */
import * as THREE from 'three'
import type { Ctx, CritterLook, Sport } from '../../core/types.ts'
import { canGo, heightAt } from '../../world/layout.ts'
import { skate } from '../../world/ice.ts'
import { spray, track } from '../../world/snowplay.ts'
import { CHAIR, runCurves, TARN, tarnAt } from '../../world/wide/plan.ts'
import { chairTest } from '../../world/wide/snowcross.ts'
import { createRig, type CritterRigX } from '../rig.ts'
import { speciesDef } from '../species.ts'

type V2 = [number, number]
type Mode = 'slope' | 'wait' | 'chair' | 'off' | 'ice'
export interface Snowfolk { name: string; mode: Mode; rig: CritterRigX; sport: Sport; s: number; v: number; yaw: number; x: number; y: number; z: number }
interface Way { p: V2[]; /** to the left of it, softened, so that an offset does not whip round a bend */ n: V2[]; long: number }
interface Rider extends Snowfolk { way: Way; gear: 'ski' | 'board'; top: number; wide: number; wave: number; phase: number; plough: number; /** metres down the way where they go over; where they jump */ falls: number[]; hops: number[]; tum: number; hop: number; dodge: number; tilt: number; chair: number; side: number; t: number; lx: number; lz: number; from: THREE.Vector3 }

const DEEP = 0.075 /* the snow lies a little higher than the ground is reckoned */, cl = THREE.MathUtils.clamp, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), ss = (a: number, b: number, x: number) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const coat = (species: CritterLook['species'], i: number, rest: Partial<CritterLook>): CritterLook => { const { name: _, ...c } = speciesDef(species).coats[i]; return { species, ...c, size: 1, fluff: 0.6, ...rest } }
const YAW = Math.atan2(CHAIR.top[0] - CHAIR.low[0], CHAIR.top[1] - CHAIR.low[1]), HOME = { x: -30, z: -500, near: 230, far: 280 }

function way(run: number): Way { // from the upper board of the chair, down the run, to the lower one; evenly spaced
  const { spot, L, HALF } = chairTest, raw: V2[] = [spot(L + 0.5, HALF + 2.1), ...runCurves[run].slice(1) as V2[], [-56, -420], [-68, -420], spot(-1.4, HALF)], c = new THREE.CatmullRomCurve3(raw.map(q => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal'), n = 420, p = c.getSpacedPoints(n).map(q => [q.x, q.z] as V2), N: V2[] = []; let long = 0
  for (let i = 0; i <= n; i++) { const a = p[Math.max(0, i - 9)], b = p[Math.min(n, i + 9)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); if (i) long += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) }
  return { p, n: N, long }
}
function on(w: Way, s: number, side: number, o: { x: number; z: number }) { const u = cl(s / w.long, 0, 0.99999) * (w.p.length - 1), i = u | 0, f = u - i, a = w.p[i], b = w.p[i + 1], m = w.n[i], k = w.n[i + 1]; o.x = a[0] + (b[0] - a[0]) * f + (m[0] + (k[0] - m[0]) * f) * side; o.z = a[1] + (b[1] - a[1]) * f + (m[1] + (k[1] - m[1]) * f) * side }

export function createSnowfolk(ctx: Ctx) {
  const W = ctx.spaces.world, P = ctx.player.position, A = { x: 0, z: 0 }, B = { x: 0, z: 0 }, m = new THREE.Matrix4(), q = new THREE.Vector3(), scene = W.scene
  const body = (l: CritterLook, name: string) => { const r = createRig(l); r.root.name = 'snowfolk ' + name; r.root.rotation.order = 'YXZ'; scene.add(r.root); return r }
  const rider = (name: string, l: CritterLook, o: Partial<Rider> & { run: number }): Rider => { const w = way(o.run), kind = o.gear ?? 'ski', r: Rider = { name, mode: 'slope', rig: body(l, name), sport: { kind }, gear: kind, s: 0, v: 0, yaw: 0, x: 0, y: 0, z: 0, way: w, top: 5, wide: 3, wave: 26, phase: 0, plough: 0, falls: [], hops: [], tum: -1, hop: -1, dodge: 0, tilt: 0, chair: -1, side: 1, t: 0, lx: 0, lz: 0, from: new THREE.Vector3(), ...o }; clearest(r); put(r, 0); r.lx = r.x; r.lz = r.z; return r }
  const posts = [...W.colliders].filter(c => c.kind === 'circle' && Math.abs(c.x - HOME.x) < 200 && Math.abs(c.z - HOME.z) < 130) as { x: number; z: number; r: number }[]
  const swing = (r: Rider, s: number) => (r.wide * Math.sin(s / r.wave * Math.PI * 2 + r.phase) * ss(4, 26, s) + r.dodge * ss(0, 8, s)) * ss(r.way.long - 24, r.way.long - 46, s)
  /** Where the turns begin is up to them; it is best where no post of the lift stands in the way. */
  function clearest(r: Rider) { let best = -1; for (let k = 0; k < 16; k++) { const was = r.phase, ph = k * Math.PI / 8; r.phase = ph; let gap = 3; for (let s = 6; s < r.way.long; s += 1) { on(r.way, s, swing(r, s), A); for (const c of posts) gap = Math.min(gap, Math.hypot(c.x - A.x, c.z - A.z) - c.r) } if (gap > best + 0.01) best = gap; else r.phase = was } }
  function put(r: Rider, dt: number) { on(r.way, r.s + 0.5, swing(r, r.s + 0.5), A); on(r.way, r.s - 0.5, swing(r, r.s - 0.5), B); const yaw = Math.atan2(A.x - B.x, A.z - B.z), d = cl(wrap(yaw - r.yaw) * (1 - Math.exp(-dt * 8)), -4 * dt, 4 * dt); r.yaw = dt ? wrap(r.yaw + d) : yaw; on(r.way, r.s, swing(r, r.s), A); r.x = A.x; r.z = A.z; return dt ? d / dt : 0 }

  const riders = [
    rider('badger', coat('badger', 1, { scarf: 'rust', hat: 'beanie', mittens: 'green', size: 1.06 }), { run: 0, top: 3.6, wide: 4.6, wave: 30, plough: 0.75, side: 1, s: 60 }),
    rider('mouse', coat('mouse', 2, { scarf: 'ink', glasses: 'goggles', mittens: 'red', size: 0.88 }), { run: 1, top: 8.5, wide: 0.8, wave: 48, falls: [112], side: -1, s: 20 }),
    rider('cat', coat('cat', 4, { hat: 'beanie', glasses: 'goggles', mittens: 'plum' }), { run: 1, gear: 'board', top: 6, wide: 3.6, wave: 25, hops: [64, 142], side: 1, s: 130 }),
  ]
  const ice = (name: string, l: CritterLook): Snowfolk & { t: number; a: number; lx: number; lz: number; pause: number } => ({ name, mode: 'ice', rig: body(l, name), sport: { kind: 'skate' }, s: 0, v: 0, yaw: 0, x: TARN.x, y: TARN.y + 0.03, z: TARN.z, t: 0, a: 0, lx: 0, lz: 0, pause: 0 })
  const deer = ice('deer', coat('deer', 1, { scarf: 'plum', mittens: 'cream', size: 1.04 })), hog = ice('hedgehog', coat('hedgehog', 2, { scarf: 'mustard', hat: 'beanie', mittens: 'blue', size: 0.92 })); hog.a = 2
  const everyone: Snowfolk[] = [...riders, deer, hog]
  let chairs: THREE.InstancedMesh | null = null
  const near = (x: number, z: number, r: number) => (P.x - x) ** 2 + (P.z - z) ** 2 < r * r

  function show(f: Snowfolk, dt: number, tilt: number) { const r = f.rig; r.root.position.set(f.x, f.y, f.z); r.root.rotation.set(tilt, f.yaw, 0); r.hold = { sport: f.sport }; if (near(f.x, f.z, 9)) r.lookAt(ctx.player.position); else r.lookAt(null); r.update(dt, { speed: 0, grounded: true }) }
  function slope(r: Rider, dt: number) {
    const S = r.sport, fx = Math.sin(r.yaw), fz = Math.cos(r.yaw), left = r.way.long - r.s; S.kind = r.gear; S.gear = undefined
    // whoever is ahead has the right of way
    let want = r.top * (0.45 + 0.55 * ss(0, 14, r.s)) * (0.22 + 0.78 * ss(4, 34, left)), aside = 0
    for (const o of [P, ...everyone]) { if (o === r) continue; const dx = o.x - r.x, dz = o.z - r.z, ahead = dx * fx + dz * fz, off = dx * fz - dz * fx; if (ahead > -0.5 && ahead < 10 && Math.abs(off) < 2.4) { aside = (off > 0 ? -1 : 1) * 2.4; want = Math.min(want, ahead < 2.2 && Math.abs(off) < 0.9 ? 0.4 : 1.2 + ahead * 0.55) } }
    r.dodge += (aside - r.dodge) * (1 - Math.exp(-dt * (aside ? 1.6 : 0.5)))
    const s0 = r.s; if (r.tum >= 0) { r.tum += dt / 2.6; want = r.tum < 0.3 ? 1.6 : 0; if (r.tum >= 1) r.tum = -1 } else if (r.falls.some(f => s0 < f && s0 + r.v * dt >= f)) r.tum = 0
    r.v += (want - r.v) * (1 - Math.exp(-dt * (want < r.v ? 2.6 : 0.9))); on(r.way, r.s + 0.5, swing(r, r.s + 0.5), A); on(r.way, r.s, swing(r, r.s), B); r.s += r.v * dt * 0.5 / Math.max(0.35, Math.hypot(A.x - B.x, A.z - B.z))
    if (r.hop < 0 && r.hops.some(h => s0 < h && r.s >= h) && r.v > 3) r.hop = 0; let up = 0; if (r.hop >= 0) { r.hop += dt / 0.95; if (r.hop >= 1) r.hop = -1; else up = 2.6 * r.hop * (1 - r.hop) }
    const turn = put(r, dt), g = heightAt(r.x, r.z), t1 = Math.atan2(heightAt(r.x - fx * 0.6, r.z - fz * 0.6) - heightAt(r.x + fx * 0.6, r.z + fz * 0.6), 1.2); r.tilt += (t1 - r.tilt) * (1 - Math.exp(-dt * 7)); r.y = Math.max(g + DEEP + up, up ? r.y - 6 * dt : g + DEEP)
    S.lean = r.tum >= 0 ? 0 : cl(turn * r.v * 0.14, -1, 1); S.pace = cl(r.v / 9, 0, 1); S.plough = r.gear === 'ski' ? cl(r.plough + (want < r.v - 0.6 ? 0.6 : 0), 0, 1) : 0; S.air = r.hop >= 0 && r.hop < 0.8 ? 1 : 0; S.grab = r.hop > 0.12 && r.hop < 0.66 ? 1 : 0; S.tumble = r.tum >= 0 ? r.tum : undefined
    if (Math.hypot(r.x - r.lx, r.z - r.lz) > 0.9) { if (near(r.x, r.z, 45) && !S.air) { track(r.gear, r.x, r.z, r.lx, r.lz, S.lean); const e = Math.abs(S.lean); if ((e > 0.45 || r.tum > 0 && r.tum < 0.4) && near(r.x, r.z, 28)) spray(r.x, r.y, r.z, fx * r.v * 0.5 - Math.cos(r.yaw) * Math.sign(S.lean) * 1.5, fz * r.v * 0.5 + Math.sin(r.yaw) * Math.sign(S.lean) * 1.5, e * 0.7) } r.lx = r.x; r.lz = r.z }
    if (left < 0.6) { r.mode = 'wait'; r.t = 0; S.pace = S.lean = S.plough = 0 }
    show(r, dt, r.tilt)
  }
  function chairPlace(r: Rider) { chairs!.getMatrixAt(r.chair, m); q.set(r.side * 0.37, -(chairTest.HANG - 0.06), 0).applyMatrix4(m); return Math.atan2(m.elements[8], m.elements[10]) }
  function up(r: Rider, dt: number) {
    r.t += dt; const S = r.sport, { spot, L, HALF } = chairTest
    if (r.mode === 'wait') { r.yaw += wrap(YAW - r.yaw) * (1 - Math.exp(-dt * 3)); r.y = heightAt(r.x, r.z) + DEEP; r.tilt *= Math.exp(-dt * 4)
      const [bx, bz] = spot(1.6, HALF); if (r.t > 1 && !near(bx, bz, 4)) for (let k = 0; k < chairs!.count; k++) { chairs!.getMatrixAt(k, m); const e = m.elements; if (Math.hypot(e[12] - bx, e[14] - bz) < 0.8 && Math.sin(YAW) * e[8] + Math.cos(YAW) * e[10] > 0.9 && !riders.some(o => o !== r && o.mode === 'chair' && o.chair === k && o.side === r.side)) { r.chair = k; r.mode = 'chair'; r.t = 0; r.from.set(r.x, r.y, r.z); break } }
    } else if (r.mode === 'chair') { const yaw = chairPlace(r), k = ss(0, 1.1, r.t); if (k > 0.3) { S.kind = 'lift'; S.gear = r.gear } q.lerpVectors(r.from, q, k); r.x = q.x; r.y = q.y; r.z = q.z; r.yaw += wrap(yaw - r.yaw) * (1 - Math.exp(-dt * 8))
      if ((r.x - CHAIR.low[0]) * Math.sin(YAW) + (r.z - CHAIR.low[1]) * Math.cos(YAW) > L - 2.4) { r.mode = 'off'; r.t = 0; r.from.set(r.x, r.y, r.z) }
    } else { r.s = 0; r.dodge = 0; r.v = 0.8; on(r.way, 0, 0, A); const k = Math.min(1, r.t / 0.8), e = k * k * (3 - 2 * k); if (k > 0.15) S.kind = r.gear; q.set(A.x, heightAt(A.x, A.z) + DEEP, A.z).lerpVectors(r.from, q, e); r.x = q.x; r.y = q.y + Math.sin(k * Math.PI) * 0.3; r.z = q.z; if (k >= 1) { r.mode = 'slope'; r.lx = r.x; r.lz = r.z } }
    show(r, dt, r.tilt)
  }
  function scratch(f: typeof deer) { if (Math.hypot(f.x - f.lx, f.z - f.lz) > 0.35) { if (near(f.x, f.z, 40) && f.lx) skate(f.x, f.z, f.lx, f.lz, 0.7); f.lx = f.x; f.lz = f.z } }
  function glide(f: typeof deer, dt: number, x: number, z: number, k: number) { const dx = x - f.x, dz = z - f.z, d = wrap(Math.atan2(dx, dz) - f.yaw); f.x = x; f.z = z; if (Math.hypot(dx, dz) > 1e-4) { f.yaw += d * (1 - Math.exp(-dt * 6)); f.sport.lean = cl(d * k, -1, 1) } }
  function eights(dt: number) { // once round is about forty metres; in the middle, every second time, a turn on the spot
    const f = deer, S = f.sport; if (f.pause > 0) { f.pause -= dt; S.spin = f.pause > 0.35 ? 1 : 0; S.stride = 0; S.glide = 0; f.yaw += dt * 5.2 * ss(0, 0.5, f.pause) * ss(4.2, 3.6, f.pause); if (f.pause <= 0) f.t = -0.01 } else {
      const a0 = f.a, R = 12.5, go = near(f.x + Math.sin(f.yaw) * 2, f.z + Math.cos(f.yaw) * 2, 2) ? 0.15 : 1; f.v += (go - f.v) * (1 - Math.exp(-dt * 2)); const sp = Math.hypot(Math.cos(f.a), Math.cos(2 * f.a)) * R; f.a += f.v * 2.7 * dt / sp; f.t += dt; S.spin = 0; const leg = (f.a / Math.PI + 0.12) % 1; S.glide = leg > 0.34 && leg < 0.66 ? 1 : 0; S.stride = S.glide ? 0 : 0.9; S.pace = 0.35
      glide(f, dt, TARN.x + Math.sin(f.a) * R * 1.35, TARN.z + Math.sin(f.a) * Math.cos(f.a) * R * 1.35, 2.2); if (Math.floor(a0 / (2 * Math.PI)) !== Math.floor(f.a / (2 * Math.PI))) { f.pause = 4.2; S.lean = 0 } }
    scratch(f); show(f, dt, 0) }
  function edge(dt: number) { const f = hog, S = f.sport; f.t += dt; const c = f.t % 34; S.tumble = c > 31 && c < 33.6 ? (c - 31) / 2.6 : undefined; const still = c > 30.6 || near(f.x + Math.sin(f.yaw), f.z + Math.cos(f.yaw), 1.6); f.v += ((still ? 0 : 0.75 + 0.35 * Math.sin(f.t * 0.9)) - f.v) * (1 - Math.exp(-dt * 2.5)); S.wobble = c > 30.6 ? 0.3 : 0.25 + 0.75 * ss(0.1, 0.8, Math.sin(f.t * 0.62)); S.stride = still ? 0 : 0.5; S.pace = 0.1
    f.a += f.v * dt / 24; let r = TARN.r + 6; for (let i = 0; i < 30 && tarnAt(TARN.x + Math.cos(f.a) * r, TARN.z + Math.sin(f.a) * r) < 3; i++) r -= 0.4; f.s = f.s ? f.s + (r - f.s) * (1 - Math.exp(-dt * 1.5)) : r; if (f.v > 0.03) glide(f, dt, TARN.x + Math.cos(f.a) * f.s, TARN.z + Math.sin(f.a) * f.s, 1.2); scratch(f); show(f, dt, 0) }
  return {
    folk: everyone,
    update(dt: number) { chairs ??= scene.getObjectByName('chairs') as THREE.InstancedMesh | null; for (const r of riders) if (r.mode === 'slope') slope(r, dt); else if (chairs) up(r, dt); eights(dt); edge(dt) },
    dispose() { for (const f of everyone) { f.rig.hold = null; f.rig.root.removeFromParent(); f.rig.dispose() } },
  }
}
let folk: ReturnType<typeof createSnowfolk> | null = null
export const theSnowfolk = () => folk
export function updateSnowfolk(ctx: Ctx, dt: number) {
  if (dt <= 0) return; const p = ctx.player.position, d = Math.hypot(p.x - HOME.x, p.z - HOME.z), h = ctx.clock.hour, open = h > 7.5 && h < 20, here = ctx.space.id === 'world'
  if (!folk && open && here && d < HOME.near && canGo(-60, -450) && ctx.spaces.world.scene.getObjectByName('chairs')) folk = createSnowfolk(ctx)
  else if (folk && (d > HOME.far || !here || !open && folk.folk.every(f => Math.hypot(f.x - p.x, f.z - p.z) > 35))) { folk.dispose(); folk = null }
  folk?.update(Math.min(dt, 0.05))
}
