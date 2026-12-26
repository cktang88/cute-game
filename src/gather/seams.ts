/** Gem seams. Three or four blows, cracks that spread from where you hit, light leaking out, then the burst. */
import { holdup } from './holdup.ts'
import * as THREE from 'three'
import type { Collider, Ctx, Interactable, System } from '../core/types.ts'
import { HALF, asItWas, cleared, forestAt, heightAt, inBounds, pathDist, poi, POIS, rng, slopeAt, waterAt } from '../world/layout.ts'
import { land } from '../world/lands.ts'
import { roadDist, wideReady } from '../world/wide/ground.ts'
import { shoreZ } from '../world/wide/plan.ts'
import { chalkNear, landHere, soilAt } from '../world/wide/soil.ts'
import { districtAt } from './elder.ts'
import { clearGround, isClear, treeList } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { grown } from '../world/gorge.ts'
import { settings } from '../core/settings.ts'
import { Batch } from './batch.ts'
import { at, C, hash1, mix, n3, ring, Sculpt, ss, TAU, type RGB } from './geo.ts'
import { crack, crackMat, gemMat, plantMat } from './materials.ts'
import { buildItem, prism, type Part } from './models.ts'
import { after, burst, chipBurst, collect, contact, ease, glint, owe, ringPop, sound, tween } from './fx.ts'
import { haloAdd } from './halo.ts'
import { wear } from './wear.ts'
import { extraGlints, GARDEN } from './wild.ts'
const COL: Record<string, [string, string]> = { quartz: ['#e47a9c', '#ffd3df'], amber: ['#c25c08', '#ffb52e'], amethyst: ['#4d1f96', '#c79bff'], aquamarine: ['#2fa6c0', '#c4f6f4'], emerald: ['#04603a', '#3fd98c'], moonstone: ['#8fa4d8', '#eef4ff'], sunopal: ['#d9582a', '#ffc27a'], jade: ['#2c7a4c', '#a9dcae'], carnelian: ['#6e120e', '#d8482a'], malachite: ['#04563c', '#3fd09a'] }
const ROUND: Record<string, number> = { amber: 1, moonstone: 2, sunopal: 3, jade: 2, carnelian: 1, malachite: 1 }
interface Seam { key: string; gem: string; x: number; y: number; z: number; yaw: number; s: number; v: number; back: number; col: Collider; it?: Interactable; grow: number }
const seams: Seam[] = [], cache = new Map<string, Part[]>(); let ctx: Ctx, batch: Batch, dirty = true; const last = new THREE.Vector3(1e9, 0, 0)
/** The rock, about 1.5 m across, with its gem showing in the clefts. */
export function seamParts(gem: string, v: number, far: 0 | 1 | 2 = 0): Part[] {
  const key = `${gem}${v}${far}`; let r = cache.get(key); if (r) return r
  const s = new Sculpt([0.8, 0.36, 0.11][far]), j = new Sculpt([0.7, 0.4, 0.2][far]), [a, b] = COL[gem].map(C) as [RGB, RGB], sd = v * 9.7 + 1.3
  // fractured boulders: a ball cut by random planes with worn edges, bedding lines, and a cleft where the gems grow
  const lump = (m: THREE.Matrix4, r0: number, k: number, q: number, cleft?: [number, number, number][]) => {
    const cut: [number, number, number, number][] = []; for (let i = 0; i < 15; i++) { const y = 1 - (i + 0.5) / 7.5, t = i * 2.4 + k * 3.1 + hash1(i + k * 31) * 1.1, e = Math.sqrt(1 - y * y); cut.push([Math.sin(t) * e, y, Math.cos(t) * e, 0.74 + hash1(i * 5 + k * 17) * 0.26]) }
    const open = (x: number, y: number, z: number) => { let o = 0; for (const c of cleft ?? []) o = Math.max(o, ss(0.8, 0.95, (x * c[0] + y * c[1] + z * c[2]) + (n3(x * 5 + k, y * 5, z * 5) - 0.5) * 0.12)); return o }
    s.ball(r0, (_u, h, p) => {
      const l = Math.hypot(...p) || 1, x = p[0] / l, y = p[1] / l, z = p[2] / l, o = open(x, y, z), w = n3(p[0] * 3, p[1] * 3, p[2] * 3 + k), bed = Math.sin((p[1] + p[0] * 0.25) * 46 / (0.6 + r0) + w * 5) * 0.5 + 0.5, g = n3(p[0] * 22 + k, p[1] * 22, p[2] * 22)
      let k1 = 0, k2 = 0, ki = 0; cut.forEach((q2, i) => { const d = (x * q2[0] + y * q2[1] + z * q2[2]) / q2[3]; if (d > k1) { k2 = k1; k1 = d; ki = i } else if (d > k2) k2 = d }); const face = hash1(ki * 13 + ((k * 7) | 0)), worn = ss(0.955, 0.995, k2 / k1)
      let c = mix(mix(C('#625c5a'), C('#b3a592'), w * 0.7 + g * 0.35), C('#cdbfa8'), ss(0.62, 0.95, bed) * 0.45); c = mix(c, face > 0.5 ? C('#d2c4a8') : C('#4d4a5c'), Math.abs(face - 0.5) * 0.85); c = mix(c, C('#e2d6bd'), worn * 0.6); c = mix(c, C('#353042'), ss(0.34, 0, h) * 0.75); c = mix(c, C('#c9c3a2'), ss(0.68, 0.74, n3(p[0] * 11, p[1] * 11 + k, p[2] * 11)) * 0.6)
      c = mix(c, mix(C('#4c7434'), C('#93b04c'), g), ss(0.68, 0.82, h * 0.62 + n3(p[0] * 4 + k, p[1] * 2, p[2] * 4) * 0.42) * (1 - o) * 0.95); c = mix(c, mix(b, C('#b3a592'), 0.35), ss(0, 0.25, o) * ss(0.6, 0.3, o) * 0.6); return mix(c, mix(a, C('#1c1424'), 0.6), ss(0.3, 0.8, o) * 0.95)
    }, { nu: 60 * q, nv: 38 * q, m, s: [0.14, 0, 0, 0], f: (x, y, z) => { let d = 0; for (const c of cut) d += Math.pow(Math.max(0, (x * c[0] + y * c[1] + z * c[2]) / c[3]), 64); d = Math.pow(d, -1 / 64); return d * (0.93 + 0.07 * n3(x * 3 + k, y * 3, z * 3) + 0.05 * n3(x * 8, y * 11 + k, z * 8) + 0.03 * Math.sin(y * 24 + n3(x * 3, y * 3, z * 3) * 5)) * (1 - 0.22 * open(x, y, z)) } })
  }
  const dir = (t: number, e: number): [number, number, number] => [Math.sin(t) * Math.cos(e), Math.sin(e), Math.cos(t) * Math.cos(e)], cl = [dir(sd, 0.95), dir(sd + 2.3, 0.45), dir(sd + 4.2, 0.4)]
  lump(at(0, 0.34, 0, 0, 0, 0, [1.12, 1, 1.02]), 0.68, sd + 1, 1, cl); lump(at(Math.sin(sd + 1.2) * 0.62, 0.14, Math.cos(sd + 1.2) * 0.62, 0.2, 1 + sd, 0.25), 0.38, sd + 4, 0.7); lump(at(Math.sin(sd + 3.3) * 0.64, 0.12, Math.cos(sd + 3.3) * 0.64, 0.2, sd, -0.2), 0.42, sd + 8, 0.7); lump(at(Math.sin(sd + 5.3) * 0.7, 0.06, Math.cos(sd + 5.3) * 0.7, 0, sd, 0.3), 0.3, sd + 12, 0.6)
  for (let i = 0; i < 9; i++) { const t = i * 2.4 + sd, q = 0.86 + hash1(i * 7 + v) * 0.3; lump(at(Math.sin(t) * q, 0.05, Math.cos(t) * q, i, i * 2, 0), 0.06 + hash1(i + v) * 0.08, i + sd, 0.3) }
  for (let i = 0; i < 26; i++) { const t = Math.floor(i / 6) * 1.5 + sd + 0.6, r0 = 0.9 + hash1(Math.floor(i / 6) + v) * 0.12; s.leaf({ m: ring(t, r0, 0, 0).multiply(ring(i * 2.4, 0.03, 0, 0.25 + hash1(i) * 0.7)), len: 0.24 + hash1(i + 3) * 0.2, w: 0.022, bend: 0.9, c: C('#3f7434'), c2: C('#a8cc56'), veins: 0, nu: 2, nv: 5 }) }
  // the gems: one leading crystal, its companions leaning away, small ones crowding the cleft
  cl.forEach((c, g) => { const t = Math.atan2(c[0], c[2]), e = Math.asin(c[1]), big = g ? 0.85 : 1.35, d = ring(t, Math.cos(e) * 0.46, 0.34 + Math.sin(e) * 0.42, 1.5 - e), n = g ? 9 : 14
    for (let i = 0; i < n; i++) { const h = hash1(g * 23 + i * 3 + v), lead = i === 0 ? 1 : i < 5 ? 0.62 + h * 0.2 : 0.26 + h * 0.22, w = i === 0 ? 0 : (i < 5 ? 0.09 : 0.16) * big, q = i * 2.4 + g, m = d.clone().multiply(at(Math.sin(q) * w, -0.03, Math.cos(q) * w)).multiply(ring(q, 0, 0, i === 0 ? 0.08 : 0.28 + h * 0.4))
      if (ROUND[gem]) { const z = big * (i === 0 ? 0.125 : i < 5 ? 0.09 : 0.06); m.multiply(at((h - 0.5) * 0.12, -0.03, (hash1(i * 7 + g) - 0.5) * 0.12)); j.ball(z * (0.8 + h * 0.4), mix(a, b, 0.35 + h * 0.65), { nu: 22, nv: 15, m: m.multiply(at(0, z * 0.6, 0, h, h * 6, 0, [1.15, 0.95 + h * 0.3, 0.8])), s: [ROUND[gem], 0.5, 0.5, 0], f: (x, y, z2) => 0.86 + 0.26 * n3(x * 1.6 + i, y * 1.6 + g, z2 * 1.6) }) } else prism(j, m, (0.052 + 0.045 * lead) * big, 0.42 * lead * big, 0.13 * lead * big, a, b, 6, [0, 0.5, 1, 0], i + g * 7) }
  })
  r = [{ geo: s.geometry(), mat: plantMat }, { geo: j.geometry(), mat: gemMat }]; r.forEach(p => { p.geo.name = 'seam' + key }); cache.set(key, r); return r
}
let rubble: Part[] | null = null
const rubbleParts = () => { if (rubble) return rubble; const s = new Sculpt(0.4); for (let i = 0; i < 11; i++) { const t = i * 2.4, r = 0.15 + 0.5 * Math.sqrt(hash1(i)); s.ball(0.09 + hash1(i + 4) * 0.12, (_u, v) => mix(C('#55535d'), C('#99929a'), v), { nu: 10, nv: 7, m: at(Math.sin(t) * r, 0.03, Math.cos(t) * r, 0, i, 0), s: [0.2, 0, 0, 0], f: (x, y, z) => 0.6 + 0.6 * n3(x * 2 + i, y * 2, z * 2) }) } return rubble = [{ geo: s.geometry(), mat: plantMat }] }

function place() {
  const rnd = rng(4711), trees = treeList(), young = grown().saplings, g = poi('grotto'), falls = poi('falls'), cols = [...ctx.spaces.world.colliders]
  const ok = (x: number, z: number) => inBounds(x, z) && pathDist(x, z) > 2.9 && waterAt(x, z) === -Infinity && heightAt(x, z) > 0.8 && Math.hypot(x - falls.x, z - falls.z) > 46 && slopeAt(x, z) < 0.32 && [0, 1, 2, 3, 4, 5, 6, 7].every(k => [3, 6].every(r => Math.abs(heightAt(x + Math.sin(k * 0.785) * r, z + Math.cos(k * 0.785) * r) - heightAt(x, z)) < 0.5 + r * 0.3)) && !seams.some(s => Math.hypot(s.x - x, s.z - z) < 5) && !trees.some(t => Math.hypot(t.x - x, t.z - z) < t.trunk + 1.4) && !young.some(t => Math.hypot(t.x - x, t.z - z) < 2.6) && !cols.some(c => Math.hypot(c.x - x, c.z - z) < (c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz)) + 1.7) && !(x > GARDEN.x0 - 2 && x < GARDEN.x1 + 2 && z > GARDEN.z0 - 2 && z < GARDEN.z1 + 2) && !POIS.some(p => p.id !== 'grotto' && p.id !== 'greattree' && Math.hypot(p.x - x, p.z - z) < (p.flatR ?? 0) * 0.8)
  const add = (x: number, z: number, gem: string) => { const s = 0.85 + rnd() * 0.4, y = heightAt(x, z) - 0.1, k = seams.length; seams.push({ key: `s${k}`, gem, x, y, z, yaw: rnd() * TAU, s, v: Math.floor(rnd() * 3), back: 0, grow: 1, col: { kind: 'circle', x, z, r: 0.72 * s, y0: y - 1, y1: y + 0.85 * s } }) }
  // the scarcest gem that suits the place comes first, so no kind is ever a needle in a haystack
  const roll = (t: [string, number][]) => { let lo = 5, pick = ''; for (const [k] of t) { let n = 0; for (const s of seams) if (s.gem === k) n++; if (n < lo) { lo = n; pick = k } } if (pick) return pick
    let r = rnd() * t.reduce((a, b) => a + b[1], 0); for (const [k, w] of t) if ((r -= w) <= 0) return k; return t[0][0] }
  for (let i = 0, n = 0; i < 900 && n < 14; i++) { const a = rnd() * TAU, r = 5 + rnd() * 20, x = g.x + Math.sin(a) * r, z = g.z + Math.cos(a) * r; if (ok(x, z)) { add(x, z, roll([['amethyst', 5], ['quartz', 3], ['moonstone', 2], ['emerald', 1.4], ['sunopal', 0.6]])); n++ } }
  for (let i = 0, n = 0; i < 9000 && n < 40; i++) {
    const x = (rnd() - 0.5) * 2 * (HALF - 20), z = (rnd() - 0.5) * 2 * (HALF - 20); if (!ok(x, z)) continue
    let cliff = 0; for (let k = 0; k < 6; k++) cliff = Math.max(cliff, slopeAt(x + Math.sin(k) * 6, z + Math.cos(k) * 6)); const f = forestAt(x, z); if (cliff < 0.3 && !(f > 0.4 && rnd() < 0.12) && !(pathDist(x, z) < 12 && rnd() < 0.08)) continue
    const h = heightAt(x, z), wet = Math.hypot(x - falls.x, z - falls.z) < 90 || h < 3
    add(x, z, roll(wet ? [['aquamarine', 5], ['quartz', 2], ['moonstone', 1]] : f > 0.4 ? [['amber', 5], ['quartz', 2], ['emerald', 1]] : h > 24 ? [['moonstone', 3], ['quartz', 3], ['aquamarine', 2], ['sunopal', 0.8]] : [['quartz', 4], ['amber', 3], ['amethyst', 2], ['emerald', 0.8], ['sunopal', 0.5]])); n++
  }
  // the shore keeps enough aquamarine to go round
  for (let i = 0, n = seams.filter(s => s.gem === 'aquamarine').length; i < 20000 && n < 5; i++) { const x = (rnd() - 0.5) * 2 * (HALF - 20), z = (rnd() - 0.5) * 2 * (HALF - 20); if (ok(x, z) && (heightAt(x, z) < 3.5 || Math.hypot(x - falls.x, z - falls.z) < 110)) { add(x, z, 'aquamarine'); n++ } }
  // (explore) A.F.'s pinned notes (explore/places/small.ts) name a gem and a place: two of that gem stand within a short walk of each. Last, so no other seam moves.
  for (const [nx, nz, gem] of [[143, -87, 'aquamarine'], [105, -163, 'moonstone'], [-104, 17, 'amber'], [-135, -126, 'amethyst']] as const) for (let k = 60, n = seams.filter(s => s.gem === gem && Math.hypot(s.x - nx, s.z - nz) < 32).length; k < 1300 && n < 2; k++) { const r = Math.sqrt(k), x = nx + Math.cos(k * 2.39996) * r, z = nz + Math.sin(k * 2.39996) * r; if (ok(x, z)) { add(x, z, gem); n++ } }
  // the waterwheel turns on an aquamarine: one on either bank, beside the daily walk between home and the village
  for (const [nx, nz] of [[32, 86], [52, 100]]) for (let k = 0; k < 1600; k++) { const r = Math.sqrt(k) * 0.8, x = nx + Math.cos(k * 2.39996) * r, z = nz + Math.sin(k * 2.39996) * r; if (pathDist(x, z) > 3.4 && ok(x, z)) { add(x, z, 'aquamarine'); break } }
  // the only jade in the valley you can strike, outside the grotto
  for (let k = 360; k < 2400; k++) { const r = Math.sqrt(k), x = g.x + Math.cos(k * 2.39996) * r, z = g.z + Math.sin(k * 2.39996) * r; if (ok(x, z)) { add(x, z, 'jade'); break } }
}
let shop: typeof import('../shop/state.ts') | null = null
/** The jade in the hill has to be sung for first; only after that may it be struck. */
function shut(s: Seam) { const p = centre(s); ctx.player.act('mine', p); after(0.28, () => { sound('mine', p, 0.7, 0.8); burst('dust', p, { n: 4, speed: 0.8, up: 0.6, size: 0.3 }); ctx.ui.toast('It will not come out for being hit.') }) }
// ---------------------------------------------------------------- the one being struck
const live = { s: null as Seam | null, rock: new THREE.Group(), prog: 0, hits: 0, clean: 0, beat: 0, busy: false, idle: 0, heat: 0 }
const BEAT = 0.72, WINDOW = 0.13
const ringMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color() }, uA: { value: 0 }, uHit: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv*2.0-1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'varying vec2 vU; uniform float uK, uA, uHit; uniform vec3 uC; void main(){ float r = length(vU), w = fwidth(r)*1.4; vec2 q = abs(vec2(vU.x+vU.y, vU.x-vU.y)*0.7071); if (q.x < q.y) q = q.yx; float mv = mix(0.92,0.30,uK); vec2 p = q - vec2(mv,0.0), t2 = q - vec2(0.30,0.0); float tgt = smoothstep(0.05,0.0,abs(t2.x)+abs(t2.y)*2.2)*0.45; float m = (smoothstep(0.085,0.0,abs(p.x)*0.75+abs(p.y)*4.0) + 0.4*smoothstep(0.12,0.0,length(p)))*smoothstep(0.0,0.35,uK); float glow = smoothstep(0.30,0.0,r)*uHit; float a = max(max(tgt, m), glow*0.8)*uA; if (a<0.01) discard; vec3 c = mix(uC, vec3(1.0), 0.45 + 0.4*uHit); gl_FragColor = vec4(c*(1.0+uHit), a); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })
const ringMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), ringMat); ringMesh.renderOrder = 8; ringMesh.visible = false; ringMesh.userData.noReflect = true
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0)
const centre = (s: Seam, h = 0.5) => new THREE.Vector3(s.x, s.y + h * s.s, s.z)
/** Carnelian, red in the grey rocks under the Saltings' white cliffs, above the tide. */
function underChalk() {
  if (!wideReady()) return; const r = rng(515), L = land('saltings'); let n = 0
  for (let i = 0; i < 30000 && n < 9; i++) { const x = L.x + (r() - 0.5) * 620, z = shoreZ(x) - 170 + r() * 190, y = heightAt(x, z); if (y < 0.7 || y > 9 || chalkNear(x, z) < 0.25 || slopeAt(x, z) > 0.3 || roadDist(x, z) < 3.4 || isClear(x, z) || seams.some(s => Math.hypot(s.x - x, s.z - z) < 16)) continue
    const s = 0.9 + r() * 0.35; seams.push({ key: `salt${n++}`, gem: 'carnelian', x, y: y - 0.12, z, yaw: r() * TAU, s, v: Math.floor(r() * 3), back: 0, grow: 1, col: { kind: 'circle', x, z, r: 0.72 * s, y0: y - 1, y1: y + 0.85 * s } }) }
}
/** Malachite, green in the rock along the roads of Elderwood's gorge and round the fallen city. */
function inTheGorge() {
  if (!wideReady()) return; const r = rng(641), L = land('elderwood'), W = {} as ReturnType<typeof landHere>; let n = 0
  for (let i = 0; i < 40000 && n < 14; i++) { const x = L.x + (r() - 0.5) * 660, z = L.z - 20 - r() * 260, y = heightAt(x, z), d = districtAt(x, z), e = roadDist(x, z); if (d !== 'gorge' && d !== 'city' || e < 4.2 || e > 11 /* it counts no further than 14 */ || waterAt(x, z) > y - 0.3 || landHere(x, z, W).elderwood < 0.6 || slopeAt(x, z) > 0.32 || soilAt(x, z).site > 0.4 || isClear(x, z) || seams.some(s => Math.hypot(s.x - x, s.z - z) < 34)) continue
    const s = 0.95 + r() * 0.35; seams.push({ key: `elder${n++}`, gem: 'malachite', x, y: y - 0.12, z, yaw: r() * TAU, s, v: Math.floor(r() * 3), back: 0, grow: 1, col: { kind: 'circle', x, z, r: 0.72 * s, y0: y - 1, y1: y + 0.85 * s } }); clearGround(x, z, 1.2 * s) }
}
function start(s: Seam) {
  live.s = s; live.prog = live.hits = live.clean = live.heat = 0; live.idle = 0; live.rock.clear(); live.rock.position.set(s.x, s.y, s.z); live.rock.rotation.set(0, s.yaw, 0); live.rock.scale.setScalar(s.s)
  for (const p of seamParts(s.gem, s.v)) { const m = new THREE.Mesh(p.geo, p.mat === plantMat ? crackMat : p.mat); m.castShadow = m.receiveShadow = true; live.rock.add(m) }
  crack.uHits.value.forEach(h => h.set(0, 0, 0, 0)); crack.uCrackGlow.value.set(COL[s.gem][1]).lerp(new THREE.Color(COL[s.gem][0]), 0.45); crack.uHeat.value = 0; ringMat.uniforms.uC.value.set(COL[s.gem][1]); ctx.spaces.world.scene.add(live.rock); dirty = true
}
function stop() { if (!live.s) return; live.s = null; live.rock.removeFromParent(); ringMesh.visible = false; dirty = true }
function strike(s: Seam) {
  if (live.busy) return; if (live.s !== s) { stop(); start(s) }
  const clean = live.hits > 0 && Math.abs(live.beat - BEAT) < WINDOW; live.busy = true; live.idle = 0
  const face = centre(s, 0.55), pl = ctx.player.position; V.set(pl.x - s.x, 0, pl.z - s.z).normalize(); face.addScaledVector(V, 0.52 * s.s); face.y += (hash1(live.hits * 7 + s.v) - 0.5) * 0.28; face.x += V.z * (hash1(live.hits * 5 + 2) - 0.5) * 0.5; face.z -= V.x * (hash1(live.hits * 5 + 2) - 0.5) * 0.5
  contact('mine', face, () => {
    live.hits++; live.prog += clean ? 1.36 : 1; if (clean) live.clean++; const done = live.prog >= 4, k = Math.min(1, live.prog / 4), local = live.rock.worldToLocal(face.clone()); live.rock.updateMatrixWorld()
    const h = crack.uHits.value[Math.min(4, live.hits - 1)]; h.set(local.x, local.y, local.z, 0.01); const reach = 0.42 + k * 0.75; tween(0.22, t => { h.w = reach * ease.out(t); crack.uHits.value.forEach((q, i) => { if (i < live.hits - 1) q.w = Math.max(q.w, reach * 0.9 * ease.out(t)) }) })
    live.heat = k; sound('mine', face, 0.82 + live.hits * 0.12 + (clean ? 0.14 : 0), 0.9); if (clean) { sound('gem', face, 0.7 + live.clean * 0.2, 0.5); ringPop(face, COL[s.gem][1], 1.5); ringMat.uniforms.uHit.value = 1 }
    burst('spark', face, { n: clean ? 16 : 7, speed: clean ? 3.4 : 2.2, up: 1.8, size: 0.13, life: 0.38, colors: ['#fff2cc', COL[s.gem][1]] }); burst('dust', face, { n: 4, speed: 1.1, up: 0.7, size: 0.4, life: 0.6, colors: ['#d8c4a4'] })
    chipBurst(face, '#8b7f74', { n: clean ? 12 : 9, speed: 2.8, up: 3, size: 0.12 }); chipBurst(face, COL[s.gem][1], { n: clean ? 5 : 2, speed: 2.2, up: 3, size: 0.06 })
    const jolt = settings.reducedMotion ? 0.3 : 1; tween(0.26, t => { const w = Math.exp(-t * 5) * Math.cos(t * 26) * jolt; live.rock.scale.set(s.s * (1 + 0.05 * w), s.s * (1 - 0.09 * w), s.s * (1 + 0.05 * w)); live.rock.position.x = s.x - V.x * 0.045 * w; live.rock.position.z = s.z - V.z * 0.045 * w }, () => { if (!done) live.busy = false })
    live.beat = 0; if (done) after(0.14, () => finish(s))
  }, 0.44, 0.16)
}
function finish(s: Seam) { // a held breath of light, then it opens
  const p = centre(s, 0.5), [c0, c1] = COL[s.gem]
  tween(0.3, t => { live.heat = 1 + t * 1.6; const w = Math.sin(t * 60) * 0.012 * t * (settings.reducedMotion ? 0 : 1); live.rock.position.x = s.x + w; live.rock.scale.setScalar(s.s * (1 - 0.05 * Math.sin(t * Math.PI * 0.5))) }, () => {
    const clean = live.clean; stop(); live.busy = false; s.back = ctx.clock.day + 3 + (s.v % 2); ctx.spaces.world.colliders.delete(s.col); if (s.it) { ctx.interactables.delete(s.it); s.it = undefined } dirty = true
    sound('mine', p, 0.55, 1); sound('gem', p, 1, 1); chipBurst(p, '#7d7880', { n: 22, speed: 3.6, up: 4.4, size: 0.17 }); chipBurst(p, c1, { n: 12, speed: 3, up: 5, size: 0.08 })
    burst('dust', p, { n: 14, speed: 2.4, up: 1.2, size: 0.7, life: 0.8, colors: ['#c4bcb6', '#a9a2a2'] }); burst('spark', p, { n: 34, speed: 3.6, up: 3.2, size: 0.2, life: 0.75, colors: [c1, '#ffffff', c0] }); ringPop(p, '#ffffff', 1.5)
    const rare = ctx.items.get(s.gem).rarity; reveal(s.gem, p, 0)
    const x = Math.random(); if (clean >= 2) { if (rare < 2) reveal(s.gem, p, 0.18, 0.4); else reveal('silver', p, 0.18, 0.36); after(0.9, () => ctx.ui.toast('Clean strikes. The seam gave up a little more', { kind: 'good' })) }
    if (x < 0.07) reveal('gold', p, 0.3, 0.38); else if (x < 0.27) reveal('silver', p, 0.3, 0.36)
  })
}
/** Jade's model belongs to the bench. */
const gemModel = (id: string, lod: 0 | 1 = 0) => id === 'jade' || id === 'carnelian' || id === 'malachite' ? ctx.items.model(id) : buildItem(id, lod)
/** The gem climbs out turning, catches the light, then comes to you. */
function reveal(id: string, p: THREE.Vector3, delay: number, size = 0.62) {
  const m = gemModel(id), col = ctx.items.get(id).color, a = delay * 9; m.visible = false; ctx.spaces.world.scene.add(m); let tick = 0; const here = owe(id)
  tween(0.72, t => { m.visible = true; const y = ease.back(Math.min(1, t * 2)) * 1.05; m.position.set(p.x + Math.sin(a) * delay * 1.8 * Math.min(1, t * 2), p.y + y, p.z + Math.cos(a) * delay * 1.8 * Math.min(1, t * 2)); const st = 1 + 0.3 * Math.max(0, 1 - t * 4); m.scale.set(size / st * Math.min(1, t * 6), size * st * Math.min(1, t * 6), size / st * Math.min(1, t * 6)); m.rotation.y = t * 5 + a; if (t * 7 > tick) { tick++; burst('spark', m.position, { n: 2, speed: 0.5, up: 0.4, size: 0.13, life: 0.5, radius: 0.3, colors: ['#ffffff', col] }) } }, () => { here(); if (!delay && holdup.first(id, m, m.position, 0.5)) return; m.removeFromParent(); collect(id, m.position, { model: gemModel(id), size, up: 0.12, hang: 0.08 }) }, delay)
}
function refresh() {
  const p = ctx.player.position, qk = ctx.quality === 'low' ? 0.5 : ctx.quality === 'medium' ? 0.75 : 1; batch.begin()
  for (const s of seams) {
    const up = ctx.clock.day >= s.back, d = Math.hypot(s.x - p.x, s.z - p.z); if (up && s.grow === 0) { s.grow = 0.01; ctx.spaces.world.colliders.add(s.col) } else if (!up && s.grow) { s.grow = 0; ctx.spaces.world.colliders.delete(s.col) }
    if (up && d < 14 && !s.it) { const n = ctx.items.get(s.gem).name.toLowerCase(); ctx.interactables.add(s.it = { space: 'world', position: centre(s, 0.4), radius: (Math.max(Math.abs(s.x), Math.abs(s.z)) > 258 ? 2.8 : 2.1 /* in the valley other things stand close by */) * s.s, get priority() { const p = ctx.player.position, dx = s.x - p.x, dz = s.z - p.z; return live.s === s && live.hits > 0 ? 1.2 : Math.hypot(dx, dz) > 1.35 * s.s && dx * Math.sin(ctx.player.yaw) + dz * Math.cos(ctx.player.yaw) < 0.5 * Math.hypot(dx, dz) ? 0 /* a step away, and turned to something else */ : 0.35 /* before driftwood, reeds and fruit beside it; and once struck, before any flower */ }, prompt: () => live.s === s && (live.busy || live.hits) ? `Strike, ${Math.max(1, Math.ceil(4 - live.prog))} more` : live.busy ? null : `Mine the ${n}`, interact: () => live.busy ? undefined /* too early: nothing else gets the key either */ : s.gem === 'jade' && !shop?.S.tale.done.includes('jade') ? shut(s) : strike(s) }) } else if ((d >= 14 || !up) && s.it) { ctx.interactables.delete(s.it); s.it = undefined }
    if (d > 110 * qk || live.s === s) continue; const k = s.s * (up ? ease.back(Math.min(1, s.grow)) : 1); M.compose(V2.set(s.x, s.y, s.z), Q.setFromAxisAngle(UP, s.yaw), V.setScalar(k)); batch.add(up ? seamParts(s.gem, s.v, d < 9 * qk ? 0 : d < 26 * qk ? 1 : 2) : rubbleParts(), M); if (up && d < 40 * qk) batch.shade(seamParts(s.gem, s.v, 2)[0].geo, M)
  }
  batch.end(); last.copy(p); dirty = false
}
export const seamList = seams
/** For developer mode. */
export const seamDev = {
  out: (gem: string) => seams.filter(s => s.gem === gem && ctx.clock.day >= s.back), count: (gem: string) => seamDev.out(gem).length,
  refresh() { stop(); live.busy = false; for (const s of seams) s.back = 0; dirty = true },
}
export const seamSystem: System = {
  name: 'gather-seams',
  setup(c) {
    ctx = c; void import('../shop/state.ts').then(m => { shop = m }); batch = new Batch('gather:seams', false); live.rock.name = 'gather:seam struck';  c.spaces.world.scene.add(batch.group, ringMesh); asItWas(place); for (let i = seams.length; i--;) if (cleared(seams[i].x, seams[i].z)) seams.splice(i, 1); underChalk(); inTheGorge(); for (const s of seams) { c.spaces.world.colliders.add(s.col); wear(s.x, s.z, 2.3 * s.s, 0.25, 0.4); clearGround(s.x, s.z, 1.9 * s.s); removeShrubs(s.x, s.z, 3.2) }
    c.save.slice('seams', { save: () => seams.filter(s => s.back > c.clock.day).map(s => [s.key, s.back] as [string, number]), load: d => { for (const [k, b] of d) { const s = seams.find(q => q.key === k); if (s) s.back = b } dirty = true } })
    c.events.on('day', () => { dirty = true }); extraGlints.add(() => { const p = c.player.position; for (const s of seams) if (s.grow && Math.hypot(s.x - p.x, s.z - p.z) < 44) { haloAdd(s.x, s.y + 0.5 * s.s, s.z, (live.s === s ? 1.5 + live.heat * 0.8 : 1.5) * s.s, COL[s.gem][1], live.s === s ? 0.2 + live.heat * 0.5 : 0.16); glint.add(s.x, s.y + 0.85, s.z, hash1(s.v + s.x), 3); glint.add(s.x + 0.3, s.y + 0.5, s.z + 0.3, hash1(s.v + s.z), 3) } })
  },
  update(c, dt) {
    if (c.space.id !== 'world') { stop(); live.busy = false; return }
    let anim = false; for (const s of seams) if (s.grow > 0 && s.grow < 1) { s.grow = Math.min(1, s.grow + dt * 1.6); anim = true }
    if (dirty || anim || last.distanceToSquared(c.player.position) > 9) refresh()
    const s = live.s; if (!s) return
    live.idle += dt; live.beat += dt; if (live.beat > BEAT + 0.24 && !live.busy) live.beat = 0
    crack.uHeat.value += ((live.heat * (0.55 + 0.25 * Math.sin(c.time * 7))) - crack.uHeat.value) * Math.min(1, dt * 14); ringMat.uniforms.uHit.value *= Math.exp(-7 * dt)
    const show = live.hits > 0 && live.prog < 4; ringMesh.visible = show; if (show) { V.copy(c.cam.camera.position).sub(centre(s, 0.55)).normalize(); ringMesh.position.copy(centre(s, 0.55)).addScaledVector(V, 0.8); ringMesh.quaternion.copy(c.cam.camera.quaternion); ringMat.uniforms.uK.value = Math.min(1, live.beat / BEAT); ringMat.uniforms.uA.value = live.busy ? 0.35 : 0.9 }
    if (!live.busy && (live.idle > 12 || Math.hypot(s.x - c.player.position.x, s.z - c.player.position.z) > 5)) stop()
  },
}
