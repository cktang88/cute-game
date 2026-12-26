/** The castles that stand on the beaches: kept as what was done to them, drawn when somebody is near, and taken by the sea if they stand below high water. */
import * as THREE from 'three'
import type { Collider, Ctx, System } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { burst } from '../../gather/fx.ts'
import { clearGround } from '../../world/flora/api.ts'
import { holeUniforms } from '../../world/hole.ts'
import { WIDE } from '../../world/lands.ts'
import { drawnHeight, seaLevelAt, wideReady } from '../../world/wide/ground.ts'
import { sheet, type Op, Field, HALF, isMould, PLOT, SIZE } from './field.ts'
import { sandMaterial } from './look.ts'
import { free, FREE, fuse, GLOW, pictures, skinOf } from './tools.ts'

export interface Castle { id: number; x: number; y: number; z: number; /** when somebody last worked on it, in days */ day: number; ops: Op[]; /** 0..1, how much the sea has */ melt: number; /** whose it is, if not the player's */ by?: string; /** when somebody carried water to its moat, in days */ wet?: number }
export const sand = { /** the bucket and the spade */ got: false, list: [] as Castle[], n: 0, /** how many the sea has had */ taken: 0, /** what one has been told once */ told: [] as string[], /** the day the beach had its contest */ held: 0 }
type Skin = ReturnType<Field['gather']>
interface Live { c: Castle; g: THREE.Group; mat: THREE.MeshStandardMaterial; near: THREE.Mesh; far: THREE.Mesh; deco: THREE.Group; water: THREE.Mesh | null; /** which trenches the water was cut for */ way: number; level: number; solid: Collider[]; /** something to show */ ready: boolean; /** pressed anew off to the side, not back yet */ due: number; lamps: THREE.Vector4[] }
export const live = new Map<number, Live>()
let ctx: Ctx, worker: Worker | null = null; const day = () => ctx.clock.day + ctx.clock.hour / 24
export const fine = () => ctx.quality === 'low' ? 0.028 : ctx.quality === 'medium' ? 0.024 : 0.0205
let pond: THREE.MeshStandardMaterial | null = null; const uT = { value: 0 }
const pondMat = () => { if (pond) return pond; pond = new THREE.MeshStandardMaterial({ color: '#4c6a62', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.72, depthWrite: false }); pond.name = 'moat'; pond.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = 'varying vec3 vMo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMo = (modelMatrix * vec4(position, 1.)).xyz;'); s.fragmentShader = 'uniform float uT; varying vec3 vMo;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', '{ vec2 p = vMo.xz; vec2 w = vec2(cos(p.x * 31. + uT * 1.7 + sin(p.y * 19. + uT)), cos(p.y * 27. - uT * 1.3 + sin(p.x * 23. - uT * .8))) * .05; normal = normalize((viewMatrix * vec4(normalize(vec3(w.x, 1., w.y)), 0.)).xyz); }') }; return pond }

export function lively(c: Castle): Live {
  let l = live.get(c.id); if (l) return l; const mat = sandMaterial(), mk = () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.castShadow = m.receiveShadow = true; m.visible = false; m.userData.lod = false; return m }, g = new THREE.Group(); g.name = 'sandcastle'; g.position.set(c.x, c.y, c.z)
  l = { c, g, mat, near: mk(), far: mk(), deco: new THREE.Group(), water: null, way: 0, level: -9, solid: [], ready: false, due: 0, lamps: mat.userData.u.uLit.value }; g.add(l.near, l.far, l.deco); ctx.spaces.world.scene.add(g); live.set(c.id, l); clearGround(c.x, c.z, 2.1); dress(l); return l
}
export function unlive(id: number) { const l = live.get(id); if (!l) return; l.g.removeFromParent(); l.near.geometry.dispose(); l.far.geometry.dispose(); l.water?.geometry.dispose(); l.deco.traverse(o => (o as THREE.Mesh).geometry?.dispose()); l.mat.dispose(); for (const s of l.solid) ctx.spaces.world.colliders.delete(s); live.delete(id) }
/** Shells, flags and candles, stuck where they were stuck. */
export function decoOf(o: Op): THREE.Object3D {
  const id = o.id!, own = id in FREE, m = own ? free(id, o.s) : ctx.items.model(id), g = new THREE.Group(); if (!own) { const b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()), k = 0.145 / Math.max(s.x, s.y, s.z, 0.01); m.scale.multiplyScalar(k); m.position.multiplyScalar(k); m.position.y -= 0.012 }
  else m.scale.setScalar(id === 'flag' ? 1.4 : id === 'candle' ? 1.6 : 1)
  g.add(m); g.position.set(o.x, o.y, o.z); lie(o, g); return g
}
const UP = new THREE.Vector3(0, 1, 0), nv = new THREE.Vector3(), qt = new THREE.Quaternion()
/** Flat on what it lies on; flags and candles always stand. */
export function lie(o: Op, g: THREE.Object3D) { nv.set(...(o.n ?? [0, 1, 0])); qt.setFromAxisAngle(UP, o.a); if (o.id === 'bridge') g.quaternion.setFromUnitVectors(UP, nv.normalize()).multiply(qt); else if (o.id! in FREE || nv.y > 0.75) g.quaternion.copy(qt); else g.quaternion.setFromUnitVectors(UP, nv).multiply(qt) }
export function dress(l: Live) {
  l.deco.traverse(o => (o as THREE.Mesh).geometry?.dispose()); l.deco.clear(); const d = l.c.ops.filter(o => o.k === 'deco'); fuse(d.map(decoOf), l.deco); let i = 0; for (const o of d) if (o.id === 'candle' && i < 6) l.lamps[i++].set(o.x, o.y + 0.11, o.z, 0); for (; i < 6; i++) l.lamps[i].set(0, -9, 0, 0)
  const W = ctx.spaces.world; for (const s of l.solid) W.colliders.delete(s); l.solid = []; for (const o of l.c.ops) if (isMould(o.k) && o.y < 0.25 && o.k !== 'gate' && o.k !== 'stair') { const [w, h, e] = SIZE[o.k], x = l.c.x + o.x, z = l.c.z + o.z, y0 = l.c.y + o.y - 0.3, y1 = l.c.y + o.y + h + 0.35, s: Collider = w === e ? { kind: 'circle', x, z, r: w, y0, y1, noClimb: true } : { kind: 'box', x, z, hx: w, hz: e, yaw: o.a, y0, y1, noClimb: true }; l.solid.push(s); W.colliders.add(s) }
}
let asked = 0
function press(l: Live) {
  if (!worker) { worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }); worker.onmessage = e => { const d = e.data as { id: number; due: number; near: Skin; far: Skin }, q = live.get(d.id); if (!q || q.due !== d.due || work.id === d.id) return; const put = (m: THREE.Mesh, s: Skin) => { const g = m.geometry; g.setAttribute('position', new THREE.BufferAttribute(s.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(s.N, 3)); g.setAttribute('aSand', new THREE.BufferAttribute(s.A, 2)); g.setIndex(new THREE.BufferAttribute(s.I, 1)); g.computeBoundingSphere() }; put(q.near, d.near); put(q.far, d.far); q.ready = true } }
  l.due = ++asked; const n = 57, h = new Float32Array(n * n), { c } = l; for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) h[k * n + i] = drawnHeight(c.x + (i / (n - 1) * 2 - 1) * HALF, c.z + (k / (n - 1) * 2 - 1) * HALF) - c.y; worker.postMessage({ id: c.id, due: l.due, ops: c.ops.filter(o => o.k !== 'deco'), h, n, cell: fine(), far: 0.05 }, [h.buffer])
}
/** The builder shows its own work while it lasts; afterwards the coarse one is pressed anew. */
export function worked(l: Live, f: Field) { skinOf(f, l.near.geometry) }
export const again = (l: Live) => { l.ready = false; press(l) }
export const newCastle = (x: number, y: number, z: number): Castle => { const c = { id: ++sand.n, x, y, z, day: day(), ops: [], melt: 0 }; sand.list.push(c); return c }
export function dropCastle(c: Castle) { sand.list = sand.list.filter(o => o !== c); unlive(c.id) }
/** Which one is being worked on. */
/** Buckets of water into the moat, for a day and a half. False when there is none. */
export const pour = (c: Castle): 'none' | 'full' | 'in' => { if (!c.ops.some(o => o.k === 'dig')) return 'none'; const full = c.wet !== undefined && day() - c.wet < 0.4 && !!live.get(c.id)?.water?.visible; c.wet = day(); return full ? 'full' : 'in' }
export const work = { id: 0 }
export const facts = (c: Castle) => { let top = 0, deco = 0, moulds = 0; const kinds = new Set<string>(); for (const o of c.ops) if (isMould(o.k)) { moulds++; top = Math.max(top, o.y + SIZE[o.k][1]) } else if (o.k === 'drip') top = Math.max(top, o.y + 0.05 + o.f * 0.56); else if (o.k === 'deco') { deco++; kinds.add(o.id!) } return { top, deco, moulds, kinds, moat: c.ops.some(o => o.k === 'dig'), windows: c.ops.filter(o => o.k === 'window').length } }

/** More than a heap: something somebody would stop for. */
export const isBuilt = (c: Castle) => c.ops.filter(o => isMould(o.k) || o.k === 'drip').length > 2

let slow = 0; const near: Live[] = []
export const castlesSystem: System = {
  name: 'sandcastles',
  setup(c) {
    ctx = c; pictures(c); c.save.slice<typeof sand>('sand', { save: () => ({ ...sand, list: sand.list.map(o => ({ ...o, ops: o.ops.map(p => ({ ...p, x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), a: +p.a.toFixed(3), f: +p.f.toFixed(2), s: +p.s.toFixed(2), ...(p.p ? { p: p.p.map(v => +v.toFixed(3)) } : {}) })) })) }), load: d => { for (const id of [...live.keys()]) unlive(id); Object.assign(sand, { got: false, list: [], n: 0, taken: 0, told: [], held: 0 }, d) } })
    dev({ group: 'House', label: 'Sandcastles', find: 'sand castle beach bucket', state: () => `${sand.list.length} standing, ${sand.taken} taken by the sea`, actions: { 'Bucket and spade': () => { sand.got = true }, 'All gone': () => { for (const o of [...sand.list]) dropCastle(o) } } })
  },
  update(_c, dt) {
    if (!WIDE || !wideReady()) return; uT.value = ctx.time; if (ctx.space.id !== 'world') return
    const P = ctx.player.position, eye = ctx.cam.camera.position; 
    if ((slow -= dt) < 0) { slow = 0.4; for (const c of sand.list) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < 80 && !live.has(c.id)) again(lively(c)); else if (d > 100 && live.has(c.id) && work.id !== c.id) unlive(c.id) } }
    const night = ctx.clock.night
    for (const c of [...sand.list]) {
      const sea = seaLevelAt(c.x, c.z); if (sea > c.y - 0.03 && work.id !== c.id) { c.melt += dt / 80; if (c.melt >= 1) { sand.taken++; const back = c.ops.filter(o => o.k === 'deco' && !(o.id! in FREE)); if (!c.by) for (const o of back) ctx.inventory.add(o.id!, 1); const d = Math.hypot(c.x - P.x, c.z - P.z); dropCastle(c); if (d < 60 && !c.by) ctx.ui.toast(back.length ? 'The sea has the castle. What you stuck on it washed up clean, and is back in your bag.' : 'The sea has the castle, and the sand is smooth again.'); continue } }
      const l = live.get(c.id); if (!l) continue; const u = l.mat.userData.u, d = l.g.position.distanceTo(eye), busy = work.id === c.id; l.near.visible = busy || l.ready && (d < 13 || !l.far.geometry.attributes.position); l.far.visible = !busy && l.ready && !l.near.visible; l.deco.visible = d < 45 && c.melt < 0.5; l.deco.position.y = -c.melt * 0.5
      u.uMelt.value = c.melt; u.uSea.value = sea - c.y; u.uDry.value = busy ? 0.3 : Math.min(1, 0.3 + (day() - c.day) * 2.4); u.uDamp.value = 1 - THREE.MathUtils.smoothstep(c.y, 0.15, 0.75)
      const lit = THREE.MathUtils.smoothstep(night, 0.12, 0.4); l.lamps.forEach((v, i) => { v.w = lit * (0.88 + 0.12 * Math.sin(ctx.time * (7 + i) + i * 2.1) * Math.sin(ctx.time * 3.1 + i)) }); for (const o of l.deco.children) if ((o as THREE.Mesh).material === GLOW) o.visible = lit > 0.03
      if (c.melt < 0.4 && c.ops.some(o => o.k === 'dig')) { let lo = 9; for (const o of c.ops) if (o.k === 'dig') for (let i = 1; i < o.p!.length; i += 3) lo = Math.min(lo, o.p![i]); const wet = c.by === 'barnaby' || c.wet !== undefined && day() - c.wet < 1.5, want = wet ? lo - 0.03 : Math.min(lo - 0.03, sea + 0.24 - c.y); if (l.level < -1) l.level = want; if (wet) l.level = Math.max(l.level, lo - 0.15); l.level += Math.max(-0.02 * dt, Math.min((wet ? 0.045 : 0.02) * dt, want - l.level)); if (!l.water) { l.water = new THREE.Mesh(new THREE.BufferGeometry(), pondMat()); l.water.receiveShadow = true; l.g.add(l.water) } let way = 0; for (const o of c.ops) if (o.k === 'dig') way += o.p!.length + 1000; if (l.way !== way) { l.way = way; const P = sheet(c.ops), g = l.water.geometry; g.dispose(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.computeBoundingSphere() } l.water.position.y = l.level; l.water.visible = l.level > lo - 0.12 } else if (l.water) l.water.visible = false
    }
    let n = 0; const H = holeUniforms.uHoleAt.value; near.length = 0; for (const l of live.values()) if ((l.ready || work.id === l.c.id) && (l.near.visible || l.far.visible) && l.near.geometry.attributes.position) near.push(l); if (near.length > H.length) near.sort((a, b) => a.g.position.distanceToSquared(P) - b.g.position.distanceToSquared(P)); for (const h of H) { const l = near[n++]; if (l) h.set(l.c.x, l.c.z, PLOT, 0); else h.z = 0 }
  },
}
export { burst }
