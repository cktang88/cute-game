import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { valley } from '../core/valley.ts'
import { tearoom } from '../explore/places/tearoom.ts'
import { NOISE_SUMS } from './cup/kit.ts'
import { openBake, openTart } from './drink.ts'
import { C, h } from './state.ts'
import { sheet } from './tearoom.ts'
import { FRUITS, laid, wreath } from './tart/fruit.ts'
/** Things to eat with it. A stand under the window; what is on it is what there is. */
export type Bake = 'loaf' | 'bun' | 'tart' | 'cake'
export const BAKES: Record<Bake, { name: string; one: string; price: number; makes: number; hint: string; said: string[] }> = {
  loaf: { name: 'Bread and butter', one: 'a slice of bread', price: 8, makes: 6, hint: 'A loaf of your own, from the oven at home.', said: ['Is that the heel? I will have the heel.', 'Still warm in the middle. That is not fair to anybody.'] },
  bun: { name: 'Buns', one: 'a bun', price: 7, makes: 6, hint: 'One flour.', said: ['I have sugar on my nose, and I am leaving it there.', 'One. Well, one to begin with.'] },
  tart: { name: 'Fruit tart', one: 'a slice of tart', price: 11, makes: 6, hint: 'One flour, and three of any fruit.', said: ['That fruit knew somebody. You can tell.', 'I ate the pastry first. I always save the fruit.'] },
  cake: { name: 'Honey cake', one: 'a slice of honey cake', price: 12, makes: 6, hint: 'One flour, one lavender honey.', said: ['It tastes of a whole hillside, and of no hurry.', 'I shall tell people it was a small piece.'] },
}
const KINDS = Object.keys(BAKES) as Bake[], ROOM = 12, SACK = 16
export const anyBake = () => KINDS.filter(k => C.bakes[k] > 0)
/** What one costs: a little more if you made it with your own paws. */
export const costOf = (k: Bake) => BAKES[k].price + (C.own[k] ? 2 : 0)
/** Takes one from the stand. */
export function takeBake(): Bake | null { const l = anyBake(); if (!l.length) return null; const k = l[Math.floor(Math.random() * l.length)]; C.bakes[k]--; show(); return k }

// ---------------------------------------------------------------- how it looks
const crust = (lo: string, hi: string, o: { gloss?: number; sugar?: boolean } = {}) => { const m = new THREE.MeshPhysicalMaterial({ roughness: 0.62, clearcoat: o.gloss ?? 0.25, clearcoatRoughness: 0.35 }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uLo: { value: new THREE.Color(lo) }, uHi: { value: new THREE.Color(hi) } }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vNo=normal;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vNo; uniform vec3 uLo,uHi; ${NOISE_SUMS}`).replace('#include <map_fragment>', `float n=f1(vO.xz*38.+vO.y*21.),up=smoothstep(-.1,.95,vNo.y); vec3 c=mix(uLo,uHi,clamp(up*.75+(n-.5)*.75,0.,1.)); ${o.sugar ? 'float s=step(.80,h1(floor(vO.xz*330.)))*smoothstep(.45,.9,vNo.y); c=mix(c,vec3(.95,.92,.86),s*.85);' : ''} diffuseColor.rgb*=c;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.34,.25,.15);') }; m.customProgramCacheKey = () => 'cafe-crust' + (o.sugar ? 1 : 0); return m }
let M: Record<string, THREE.Material> | null = null; const mats = () => M ??= { bread: crust('#e2b064', '#8f4a1a'), crumb: new THREE.MeshStandardMaterial({ color: '#f1dfb8', roughness: 0.95 }), cream: new THREE.MeshPhysicalMaterial({ color: '#f3dfa6', emissive: '#4a3a1c', emissiveIntensity: 0.6, roughness: 0.4, clearcoat: 0.6 }), bun: crust('#e9bd72', '#a9561c', { gloss: 0.35 }), case: crust('#e6bd78', '#c98a3c'), cake: crust('#c98a3e', '#8a4a16', { gloss: 0.9 }), china: new THREE.MeshPhysicalMaterial({ color: '#f8efdd', emissive: '#3a2a18', emissiveIntensity: 0.5, roughness: 0.3, clearcoat: 0.6 }), wood: new THREE.MeshStandardMaterial({ color: '#8a6446', roughness: 0.75 }), brass: new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: 0.8, roughness: 0.35 }), cloth: new THREE.MeshStandardMaterial({ color: '#f6ecd6', emissive: '#5a4426', emissiveIntensity: 0.6, roughness: 0.95, side: THREE.DoubleSide }), glass: new THREE.MeshPhysicalMaterial({ color: '#eaf6f2', transparent: true, opacity: 0.16, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }) }
const add = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = m !== M!.glass; o.receiveShadow = true; g.add(o); return o }
const lathe = (p: number[][], n = 32) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n), blob = (r: number, sx: number, sy: number, sz: number, w = 0) => { const g = new THREE.SphereGeometry(r, 26, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + w * Math.sin(x / r * 3 + 1) * Math.sin(z / r * 4) * 0.12; p.setXYZ(i, x * sx * k, Math.max(-r * 0.42, y) * sy * k, z * sz * k) } g.computeVertexNormals(); return g }
const wedge = (r: number, y: number, a: number) => new THREE.CylinderGeometry(r, r * 0.96, y, 14, 1, false, 0, a)
/** One serving, standing at the origin. */
export function serving(k: Bake, i = 0, filling = C.filling) {
  const g = new THREE.Group(), m = mats(); if (k === 'loaf') { const s = new THREE.Shape(); s.moveTo(-0.042, 0); s.lineTo(0.042, 0); s.lineTo(0.042, 0.04); s.bezierCurveTo(0.062, 0.05, 0.05, 0.085, 0, 0.085); s.bezierCurveTo(-0.05, 0.085, -0.062, 0.05, -0.042, 0.04); const e = (d: number, b: number) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: 0.001, bevelSegments: 2, curveSegments: 14 }); const a = add(g, e(0.014, 0.0035), m.bread, 0, 0.004, 0), b = add(g, e(0.0165, -0.002), m.crumb, 0, 0.004, -0.001); for (const o of [a, b]) { o.rotation.x = -Math.PI / 2 + 0.05; o.position.z = 0.04 } }
  if (k === 'bun') { (m.bun as THREE.MeshPhysicalMaterial).color.setRGB(1, 1, 1).lerp(C.crust < 0.45 ? new THREE.Color(1.35, 1.6, 1.9) : new THREE.Color(0.42, 0.32, 0.28), Math.min(1, Math.abs(C.crust - 0.45) / 0.45)); add(g, blob(0.045, 1, 0.82, 1, 1), m.bun, 0, 0.018, 0) }
  if (k === 'tart') { const a = TAU6; add(g, wedge(0.115, 0.02, a), m.case, 0, 0.012, -0.05); add(g, wedge(0.104, 0.012, a), m.cream, 0, 0.020, -0.05).castShadow = false; const t = new THREE.Group(); t.position.set(0, 0.0245, -0.05); t.scale.setScalar(0.108); g.add(t)
    // the slice carries the pieces that were laid there, turned to lie at the front
    const l: number[] = [], u = i * a; for (let q = 0; q < C.laid.length; q += 3) { const [x, z, r] = C.laid.slice(q, q + 3); if (Math.hypot(x, z) > 1 || Math.floor(((Math.atan2(x, z) / a) % 6 + 6) % 6) !== i % 6) continue; l.push(x * Math.cos(u) - z * Math.sin(u), x * Math.sin(u) + z * Math.cos(u), r - u) } if (l.length) t.add(laid(filling, l, 0.22)) }
  if (k === 'cake') { const a = TAU6; for (let i = 0; i < 3; i++) add(g, wedge(0.1, 0.018, a), m.cake, 0, 0.011 + i * 0.023, -0.05); for (let i = 0; i < 2; i++) add(g, wedge(0.098, 0.006, a), m.crumb, 0, 0.0225 + i * 0.023, -0.05) }
  return g
}
const TAU6 = Math.PI / 3
export function plate(k: Bake) { const g = new THREE.Group(); mats(); add(g, lathe([[0.001, 0.003], [0.055, 0.003], [0.085, 0.012], [0.086, 0.016], [0.055, 0.008], [0.001, 0.008]]), M!.china); const s = serving(k, C.bakes[k]); s.position.y = 0.007; g.add(s); return g }
let stand: THREE.Group | null = null, trays: Record<Bake, THREE.Group> | null = null
function build(ctx: Ctx) {
  const m = mats(), s = stand = new THREE.Group(), d = tearoom.door; s.position.set(d.x - 3.3, d.y - 0.02, d.z - 1.25); s.rotation.y = Math.PI
  const top = add(s, new THREE.BoxGeometry(1.5, 0.035, 0.5), m.wood, 0, 0.7, 0); top.receiveShadow = true; for (const x of [-0.62, 0.62]) for (const z of [-1, 1]) { const l = add(s, new THREE.CylinderGeometry(0.02, 0.024, 0.76, 8), m.wood, x, 0.34, z * 0.12); l.rotation.x = z * 0.22 }
  { // a runner that hangs over the front
    const g = new THREE.PlaneGeometry(1.1, 0.86, 40, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = (0.43 - p.getY(i)) - 0.24, over = Math.max(0, t - 0.25); p.setXYZ(i, x, 0.722 - over + 0.002 * Math.sin(x * 30), t < 0.25 ? t : 0.258 + 0.012 * Math.sin(x * 17) * Math.min(1, over * 6)) } g.computeVertexNormals(); add(s, g, m.cloth) }
  trays = {} as Record<Bake, THREE.Group>; KINDS.forEach((k, i) => {
    const t = new THREE.Group(), x = -0.54 + i * 0.36; t.position.set(x, 0.725, 0); const foot = k === 'cake' || k === 'tart' ? 0.10 : 0.03; add(t, lathe([[0.001, 0], [0.06, 0], [0.055, 0.008], [0.014, 0.02], [0.012, foot - 0.012], [0.05, foot], [0.155, foot + 0.006], [0.158, foot + 0.014], [0.001, foot + 0.01]], 40), m.china)
    const on = new THREE.Group(); on.position.y = foot + 0.01; t.add(on); if (foot > 0.05) { add(t, lathe([[0.148, 0], [0.148, 0.09], [0.13, 0.135], [0.08, 0.165], [0.001, 0.175]], 40), m.glass, 0, foot + 0.012, 0); add(t, new THREE.SphereGeometry(0.014, 14, 10), m.brass, 0, foot + 0.198, 0) } s.add(t); trays![k] = on })
  s.visible = false; ctx.spaces.world.scene.add(s)
}
/** Lays the stand out again after something was taken or put there. */
export function show() {
  if (!stand || !trays) return; stand.visible = C.leased; for (const k of KINDS) { const t = trays[k]; for (const o of [...t.children]) { o.removeFromParent(); o.traverse(q => { if (!(q as THREE.InstancedMesh).isInstancedMesh) (q as THREE.Mesh).geometry?.dispose() }) }
    const n = Math.min(6, C.bakes[k]); for (let i = 0; i < n; i++) { const o = serving(k, i); if (k === 'tart' || k === 'cake') { o.children.forEach(q => { q.position.z += 0.05 }); o.rotation.y = i * TAU6 } else if (k === 'bun') { const a = i / 5 * 6.283; i < 5 ? o.position.set(Math.cos(a) * 0.085, 0, Math.sin(a) * 0.085) : o.position.set(0, 0.058, 0); o.rotation.y = i * 1.7 } else { o.children.forEach(q => { q.rotation.x = 0; q.position.z = 0 }); o.position.set(0, 0, -0.07 + i * 0.024); o.rotation.x = -0.16 } t.add(o) } }
}
// ---------------------------------------------------------------- the oven out the back
const flour = (ctx: Ctx) => ['flour', 'flour-fine'].find(k => ctx.items.has(k) && ctx.inventory.count(k) > 0), bag = (ctx: Ctx, k: string) => ctx.items.has(k) ? ctx.inventory.count(k) : 0
/** The fruits there are three of, most first. The one picked in the panel goes to the front. */
const allFruit = (ctx: Ctx) => FRUITS.filter(k => bag(ctx, k) >= 3).sort((a, b) => bag(ctx, b) - bag(ctx, a)); let fancy = ''
const fruits = (ctx: Ctx): string | null => { const l: string[] = allFruit(ctx); return l.includes(fancy) ? fancy : l[0] ?? null }
/** Whether it could be made now, and what is missing, in words. */
export function canMake(ctx: Ctx, k: Bake): true | string {
  if (C.bakes[k] + BAKES[k].makes > ROOM) return 'The tray is full'; if (k === 'loaf') return bag(ctx, 'bread') + bag(ctx, 'bread-fine') ? true : 'No loaf in your bag'; if (!flour(ctx)) return 'No flour in your bag'
  if (k === 'tart') return fruits(ctx) ? true : 'Three of one fruit'; if (k === 'cake') return bag(ctx, 'honey') ? true : 'No honey in your bag'; return true
}
export function make(ctx: Ctx, k: Bake, own = false) {
  if (canMake(ctx, k) !== true) return false; const I = ctx.inventory; if (k === 'bun' && !own) C.crust = 0.45; if (k === 'loaf') { const id = bag(ctx, 'bread') ? 'bread' : 'bread-fine'; I.remove(id, 1); C.bakes.loaf += BAKES.loaf.makes } else { const f = flour(ctx)!; if (k === 'tart') { C.filling = fruits(ctx)!; if (!own) C.laid = wreath(C.filling); I.remove(C.filling, 3) } if (k === 'cake') I.remove('honey', 1); I.remove(f, 1); C.bakes[k] += BAKES[k].makes } C.baked++; C.own[k] = own; show(); ctx.audio.play('place'); ctx.save.write(); return true
}
/** `back`: where it was opened from, and where closing it leads. */
export function openStand(ctx: Ctx, back?: () => void) {
  const by = (p: Promise<boolean>) => void p.then(made => { if (!made && !ctx.ui.openPanel) openStand(ctx, back) })
  const e = sheet(), draw = () => { const t = h('div', 'tins'); for (const k of KINDS) { const B = BAKES[k], can = canMake(ctx, k), l = h('div'), b = h('button', 'btn', can === true ? k === 'loaf' ? 'Slice a loaf' : `Bake ${B.makes}` : can); l.append(h('b', '', `${B.name}: ${C.bakes[k] || 'none'}`), h('small', '', `${B.hint} ${costOf(k)} petals each${k !== 'loaf' && !C.own[k] ? k === 'cake' ? '' : `, ${B.price + 2} by hand` : ''}.`)); b.disabled = can !== true; b.onclick = () => { ctx.audio.play('ui-click'); make(ctx, k); draw() }; const both = h('div', 'pair'); both.append(b); if (k === 'tart' && can === true) { const f = fruits(ctx)!, all = allFruit(ctx); l.append(h('small', '', `Today: ${ctx.items.get(f).name.toLowerCase()}.`)); if (all.length > 1) { const o = h('button', 'btn', 'Other fruit'); o.onclick = () => { fancy = all[(all.indexOf(f as typeof all[number]) + 1) % all.length]; draw() }; both.append(o) }
      const own = h('button', 'btn main', 'By hand'); own.onclick = () => { ctx.ui.close('pastry'); by(openTart(ctx, f).then(d => { if (!d) return false; C.laid = d.pieces.length ? d.pieces : [9, 9, 0]; fancy = f; make(ctx, 'tart', true); ctx.ui.toast(`${d.name}, on the stand.`, { kind: 'good' }); return true })) }; both.append(own) }
    if (k === 'bun' && can === true) { const own = h('button', 'btn main', 'By hand'); own.onclick = () => { ctx.ui.close('pastry'); by(openBake(ctx).then(d => { if (!d) return false; C.crust = d.colour; make(ctx, 'bun', true); ctx.ui.toast(`${d.name}, on the stand.`, { kind: 'good' }); return true })) }; both.append(own) } t.append(l, both) }
    // while the mill stands still, flour comes by the sack
    if (!valley.has('mill')) { const l = h('div'), b = h('button', 'btn', `Buy a sack, ${SACK} petals`), n = bag(ctx, 'flour') + bag(ctx, 'flour-fine'); l.append(h('b', '', `Flour: ${n || 'none'}`), h('small', '', 'From over the hills, until the mill turns again. One makes a tray.')); b.disabled = ctx.inventory.petals < SACK; b.onclick = () => { ctx.inventory.petals -= SACK; ctx.inventory.add('flour', 1); ctx.audio.play('coin'); draw() }; t.prepend(l, b) }
    e.replaceChildren(h('p', '', 'People take something with their cup, if there is something. When it is gone, it is gone.'), t) }
  draw(); ctx.ui.open({ id: 'pastry', title: 'To go with it', element: e, width: 'narrow', onClose: () => queueMicrotask(() => { if (back && !ctx.ui.openPanel) back() }) })
}
export function setupPastry(ctx: Ctx) { build(ctx); show(); const p = stand!.position; valley.watch('mill', show); ctx.interactables.add({ space: 'world', position: new THREE.Vector3(p.x, p.y + 0.6, p.z), radius: 1.5, priority: 2, prompt: () => stand!.visible ? 'Look over the bakes' : null, interact: () => openStand(ctx) }) }
