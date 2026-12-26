/** The mountains round the valley: great leaning buttresses of the same stone as the cliffs, where the height grid could only draw cones, needles and curtains. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { GORGE, HALF, canGo, heightAt, pathDist, slopeAt, waterAt } from '../layout.ts'
import { WIDE } from '../lands.ts'
import { shadowProxy } from '../sun.ts'
import { roadDist } from '../wide/ground.ts'
import type { Packed } from './detail.ts'
import { FIRM, type Massif, type Rim, carve } from './massif.work.ts'
import { type Cut } from './solid.ts'
import type { Block } from './stack.ts'
import { crown, mass, past, wear } from './weather.ts'
import { theStand } from '../flora/place.ts'
import type { Near } from './near.ts'
import { PALETTES, stoneMaterial, turfMaterial } from './material.ts'
import { cutGlsl, uv } from '../../through/way.ts'
import { seeThrough } from '../../critters/veil.ts'

/** Things to use that stand on steep ground: [x, z, metres to leave free]. */
const KEEP = [/* the Elbow, a run on a tea tray (src/play/sledge.ts) */ [-130, 270, 12], [-125, 279, 12], [-122, 290, 11], [-122, 301, 9], [178.5, 137.5, 5], [96, 310, 5]] as const
/** Hollows between the stones that one falls into and cannot leave (tools/ringwalk.mjs finds them): a boulder is wedged in each. x, z, metres across. */
const WEDGED = [[-169.4, -147.8, 8.4], [184.7, 145.4, 5], [55.5, -223.6, 5]] as const
/** The peak over Silver Thread: a few great masses with one way of breaking. Metres from the middle of the valley, metres across, width, depth, rise, broken corner. */
const GREAT = [[258, 2, 52, 44, 49, 0], [241, -37, 38, 46, 10, 0], [244, 41, 44, 48, -3, 1], [224, 29, 20, 24, 5, 1]] as const
export const UNIT = 5
/** Both maps stop counting there: beyond it nothing is near. */
const far = (d: number, cap: number) => d > cap ? 99 : d
let coming: Promise<Massif> | null = null
/** Works out the patch round a place; stays empty without a worker, then the mountains are as coarse near by as far off. */
let ask: ((p: [number, number, number], got: (n: Near) => void) => void) | null = null
const LIP = [133.2, -125.4], OUT = [-.33, .944] // the Veil wall
/** Asks for the mountains; they are worked out in a worker while the rest of the world loads. */
export function askMassif(ctx: Ctx) {
  const step = 2, span = WIDE ? 380 : HALF - 1, side = Math.floor(span * 2 / step) + 1, half = (side - 1) / 2 * step, ground = new Float32Array(side * side), room = new Float32Array(side * side)
  for (let j = 0, k = 0; j < side; j++) for (let i = 0; i < side; i++, k++) { const x = i * step - half, z = j * step - half, r = Math.hypot(x, z); if (r < 150) { ground[k] = 0; continue }
    ground[k] = heightAt(x, z); if (r > 345) continue
    const a = x * GORGE.dir[0] + z * GORGE.dir[1], t = -x * GORGE.dir[1] + z * GORGE.dir[0], s = (x - LIP[0]) * OUT[1] - (z - LIP[1]) * OUT[0], d = -(x - LIP[0]) * OUT[0] - (z - LIP[1]) * OUT[1]
    room[k] = Math.min(far(pathDist(x, z), 29.5) - 3, WIDE ? far(roadDist(x, z), 13.5) - 5 : 99, a > 170 && a < 233 ? Math.abs(t - GORGE.mid(a)) - (a < 208 ? 17 : a < 220 ? 10 : 4) : 99, Math.abs(s) < 75 && d < 14 && d > -30 ? 0 : 99, waterAt(x, z) > ground[k] ? 0 : 99, ...KEEP.map(([u, v, w]) => Math.hypot(x - u, z - v) - w), r < 228 && slopeAt(x, z) < .34 ? 0 : 99) } // no mountain stands on ground one can walk on
  const rim: Rim = { ground, room, side, step, unit: UNIT, inner: 204, low: ctx.quality === 'low', great: GREAT.map(([r, t, w, d, up, b]) => { const [x, z] = GORGE.at(r, t); return [x / UNIT, z / UNIT, w / UNIT, d / UNIT, up / UNIT, b] }), wedged: WEDGED.map(([x, z, s]) => [x / UNIT, z / UNIT, s / UNIT]), yaw: Math.atan2(-GORGE.dir[0], -GORGE.dir[1]), parts: 24 }
  coming = new Promise(done => {
    const here = () => done(carve(rim)); if (typeof Worker === 'undefined') return here()
    try { const w = new Worker(new URL('./massif.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = e => { done(e.data); ask = (p, got) => { w.onmessage = q => got(q.data); w.postMessage({ near: p }) } }; w.onerror = e => { e.preventDefault(); w.terminate(); here() }; w.postMessage(rim) } catch { here() } })
}
/** Every mountain stone that comes near a place, by cells of 16 m. */
/** The two ends of the way through (src/through) stand free of trees. */
const nearWay = (x: number, z: number) => { const [u, v] = uv(x, z); return u > 203 && u < 222 && Math.abs(v) < (u < 209 ? 2.6 : 5.6) || u > 300 && u < 326 && Math.abs(v - 6) < 5 }
const cells = new Map<string, Block[]>(), C = 16, at = (x: number, z: number) => cells.get(Math.floor(x / C) + ',' + Math.floor(z / C))
const big = (cuts: Cut[]) => { const was = wear.firm; wear.firm = FIRM; try { return mass(cuts) } finally { wear.firm = was } }
/** Upper side of the mountains at a place, -Infinity where there are none. */
export function massifTop(x: number, z: number) { const l = at(x, z); let h = -Infinity; if (l) for (const b of l) for (const k of b.solids) h = Math.max(h, crown(big(k), x / UNIT, z / UNIT) * UNIT); return h }
/** The ground here lies inside a mountain: nothing grows. */
/** How many metres of stone are round a point; nought in the open. For the tests. */
export function massifDepth(x: number, y: number, z: number) { const l = at(x, z); let d = 0; if (l) for (const b of l) for (const k of b.solids) d = Math.max(d, -past(big(k), x / UNIT, y / UNIT, z / UNIT) * UNIT); return d }
/** Metres to the nearest mountain stone, below nought within it. */
export function massifDist(x: number, y: number, z: number) { const l = at(x, z); let d = 9; if (l) { x /= UNIT; y /= UNIT; z /= UNIT; for (const b of l) for (const k of b.solids) { const m = big(k), a = Math.max(m.lo[0] - x, x - m.hi[0], m.lo[1] - y, y - m.hi[1], m.lo[2] - z, z - m.hi[2]) * UNIT; if (a > d + .5 || a > 2.5) continue; d = Math.min(d, past(m, x, y, z) * UNIT) } } return d }
export const underMassif = (x: number, z: number) => massifTop(x, z) > heightAt(x, z) + .4
/** Solid as seen: nobody walks into the stone, and whoever comes down on top stands on it. */
function harden(ctx: Ctx, blocks: Block[]) {
  for (const b of blocks) for (const piece of b.solids) { const m = big(piece), R = .6; for (let i = Math.floor((m.lo[0] - R) * UNIT / C); i <= Math.floor((m.hi[0] + R) * UNIT / C); i++) for (let j = Math.floor((m.lo[2] - R) * UNIT / C); j <= Math.floor((m.hi[2] + R) * UNIT / C); j++) { const k = i + ',' + j, l = cells.get(k); if (!l) cells.set(k, [b]); else if (!l.includes(b)) l.push(b) } }
  const W = ctx.spaces.world, was = W.clamp, safe = new THREE.Vector3(), perch = new THREE.Vector3(1e6, 0, 0)
  // the body must be clear of the stone; the feet may sink in a little, as on any rough top. Gives how deep, and which way is out along the level
  let gx = 0, gz = 0
  const inside = (x: number, y: number, z: number) => { const l = at(x, z); let worst = 0; if (l) for (const b of l) for (const k of b.solids) { const m = big(k), X = x / UNIT, Z = z / UNIT; if (X < m.lo[0] - .6 || X > m.hi[0] + .6 || Z < m.lo[2] - .6 || Z > m.hi[2] + .6 || y / UNIT > m.hi[1] + .6) continue
    for (const [up, free] of [[.6, .3], [.2, -.3]]) { const Y = (y + up) / UNIT, d = free / UNIT - past(m, X, Y, Z); if (d * UNIT <= worst) continue; worst = d * UNIT; const e = .03, a = past(m, X + e, Y, Z) - past(m, X - e, Y, Z), c = past(m, X, Y, Z + e) - past(m, X, Y, Z - e), n = Math.hypot(a, c); if (n > .004) { gx = a / n; gz = c / n } else { const u = X - m.c[0], v = Z - m.c[2], w = Math.hypot(u, v) || 1; gx = u / w; gz = v / w } } } return worst }
  // out along the surface in short steps, never far at once; whoever finds no way out so stays where they last stood free
  const q = new THREE.Vector3()
  W.clamp = p => { was.call(W, p); let d = inside(p.x, p.y, p.z), way = 0; for (let n = 0; n < 7 && d > 0 && way < .8; n++) { const s = Math.min(d + .02, .3); p.x += gx * s; p.z += gz * s; way += s; d = inside(p.x, p.y, p.z) }
    if (way && d <= 0) { q.copy(p); was.call(W, q); if (Math.hypot(q.x - p.x, q.z - p.z) > .01) d = 1 }
    if (d <= 0) { if (way) { const g = heightAt(p.x, p.z); if (g > p.y && g < p.y + .7) p.y = g } /* put out uphill: on the ground, not in it */ safe.copy(p); if (Math.hypot(p.x - perch.x, p.z - perch.z) > 1) perch.x = 1e6; return }
    if (safe.distanceTo(p) < 4) { p.x = safe.x; p.z = safe.z; if (inside(p.x, p.y, p.z) > 0) { const g = W.groundAt(p.x, p.z, safe.y); if (g < safe.y && safe.y - g < .7) p.y = g; else { p.y = safe.y; perch.set(p.x, safe.y, p.z) } } } }
  W.shut = (x, y, z) => !canGo(x, z) || inside(x, y, z) > .1
  W.platforms.add(massifTop)
  // whoever is caught between two leaning stones stands on them, and can walk or jump out: nobody hangs in the air
  W.platforms.add((x, z) => Math.abs(x - perch.x) < .35 && Math.abs(z - perch.z) < .35 ? perch.y : -Infinity)
  // trees that would stand in the stone are gone before the forest is drawn; what is sown later still reads the forest as it grew
  const st = theStand(); for (const l of [st.trees, st.saplings, st.logs, st.stumps] as { x: number; z: number }[][]) { let n = 0; for (const t of l) if (!underMassif(t.x, t.z) && !nearWay(t.x, t.z)) l[n++] = t; l.length = n }
}
let follow: ((p: THREE.Vector3) => void) | null = null
/** Once a frame. */
export const updateMassif = (ctx: Ctx) => follow?.(ctx.player.position)
export async function raiseMassif(ctx: Ctx) {
  if (!coming) return; const { tiles, blocks } = await coming; harden(ctx, blocks); const grp = new THREE.Group(); grp.name = 'Mountains'; ctx.spaces.world.scene.add(grp)
  const mat = seeThrough(stoneMaterial(PALETTES.mountain, .75, [0, 0, 0], UNIT)) /* critters: opens between the lens and the hero */, geo = (p: Packed) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.N, 3)); g.setAttribute('aStone', new THREE.BufferAttribute(p.S, 4)); g.setIndex(new THREE.BufferAttribute(p.I, 1)); g.computeBoundingSphere(); return g }
  const count = { stones: blocks.length, near: 0, far: 0 }; (globalThis as any).__massif = count; for (const t of tiles) { count.near += t.near.I.length / 3; count.far += t.far.I.length / 3 }
  const patches: { mesh: THREE.Mesh; whole: THREE.BufferAttribute; /** its triangles without those under the hero, one buffer used again and again */ holed?: THREE.BufferAttribute }[] = [], whole = (i: number) => { const g = patches[i].mesh.geometry; g.setIndex(patches[i].whole); g.setDrawRange(0, Infinity) }
  // no shadow from the stone that is left out at the way through
  const holed = new THREE.MeshDepthMaterial(); holed.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vWay;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWay = (modelMatrix * vec4(transformed, 1.)).xyz;'); s.fragmentShader = 'varying vec3 vWay;\n' + cutGlsl + s.fragmentShader.replace('#include <map_fragment>', 'if (cutStone(vWay)) discard;\n#include <map_fragment>') }; holed.customProgramCacheKey = () => 'way shadow'
  tiles.forEach((t, i) => {
    const l = new THREE.LOD(), mid = new THREE.Vector3(); l.name = 'mountain ' + i; const A = geo(t.near), B = geo(t.far); mid.copy(A.boundingSphere!.center)
    for (const [g, far] of [[A, 0], [B, 130]] as const) { g.translate(-mid.x, -mid.y, -mid.z); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = l.name; m.receiveShadow = true; m.userData.lod = false; l.addLevel(m, far); if (!far) patches.push({ mesh: m, whole: g.index! }) }
    l.position.copy(mid); l.updateMatrixWorld(); grp.add(l)
    const cast = shadowProxy(new THREE.Mesh(geo(t.shade), new THREE.MeshBasicMaterial())); cast.name = l.name + ':shadow'; cast.customDepthMaterial = holed; grp.add(cast)
  })
  // the stone round the hero: asked for whenever they have gone four metres, put in its place in one frame together with the hole it fills
  const stone = new THREE.Mesh(new THREE.BufferGeometry(), mat), tufts = new THREE.Mesh(new THREE.BufferGeometry(), turfMaterial(true, '#93b04a', '#3d6a36')); stone.name = 'mountain near'; tufts.name = 'mountain tufts'; for (const m of [stone, tufts]) { m.receiveShadow = true; m.visible = false; m.userData.lod = false; grp.add(m) }
  let busy = false, cut: number[] = []; const last = new THREE.Vector3(1e9, 0, 0)
  const put = (n: Near) => { busy = false; stone.geometry.dispose(); tufts.geometry.dispose(); stone.geometry = geo(n.stone); tufts.geometry = geo(n.tufts); stone.visible = n.stone.I.length > 0; tufts.visible = n.tufts.I.length > 0
    for (const i of cut) if (!n.left.some(l => l[0] === i)) whole(i); cut = n.left.map(l => l[0]); for (const [i, I] of n.left) { const p = patches[i], g = p.mesh.geometry; p.holed ??= new THREE.BufferAttribute(new Uint32Array(p.whole.count), 1).setUsage(THREE.DynamicDrawUsage); (p.holed.array as Uint32Array).set(I); p.holed.clearUpdateRanges(); p.holed.addUpdateRange(0, I.length); p.holed.needsUpdate = true; g.setIndex(p.holed); g.setDrawRange(0, I.length) } }
  follow = p => { if (!ask || busy || last.distanceToSquared(p) < 9) return; last.copy(p); const r = Math.hypot(p.x, p.z); if (r < 165 || r > 385) { if (stone.visible) { stone.visible = tufts.visible = false; for (const i of cut) whole(i); cut = [] } return } busy = true; ask([p.x, p.y + .5, p.z], put) }
}
