/** The house: interior, light, furniture and decorating. */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { HU } from './mats.ts'
import { FURN } from './items/index.ts'
import { ROOMS, SPOTS, houseGround, inRoom, owned, planChanged, room, roomAt, type Room, type RoomId } from './plan.ts'
import { ceilAt } from './shell.ts'
import { air, airLight, buildOutside, clockLight, outsideLight, sampleAt, state, sun, sunCol, zoneNow } from './light.ts'
import { STYLES, restyle, style, type StyleId, LIVE, SHELL, batches, flameMat, home, model, openZone, optsFor, own, refresh, shell, type Placed } from './home.ts'
import { Build } from './geo.ts'
import { giftFor, startFor } from './starts.ts'
import { evict, why } from './place.ts'
import { look, prune, sight } from './sight.ts'
import { guestLeft } from './tea.ts'
import { fadeAside, stepAside } from './aside.ts'
import { mirrors, probe, taking } from './mirror.ts'
import { snaps } from './art.ts'
import { GU, buildGarden, warmGarden } from './garden.ts'
import { chooseHouse, onMove } from './rooms.ts'
import { decor, decorSystem, toggle } from './decorate.ts'
import { useSystem, wire } from './use.ts'
import { raiseSystem, stage } from './raise.ts'
import { oven } from './oven.ts'
import { houseDev } from './dev.ts'
import { cafeRoomSystem, reveil } from './cafe.ts'
export { cafeDoor, cafeRoom, enterCafe, fillCase, hangCup, leaveCafe, pathTo, seats, serve, station } from './cafe.ts'
export { houseGround }
let key: THREE.DirectionalLight, hemi: THREE.HemisphereLight, lamp: THREE.PointLight, outside: THREE.Group | null = null, garden: THREE.Group | null = null, planted = '', lastHour = -9, pending: (() => void)[] | null = null
const cuts = new Map<string, { n: [number, number]; d: number; a: number; to: number; room: string; side: string }>(), lastCam = new THREE.Vector3(), tmpC = new THREE.Color(); let ceilTo = 0, focusRoom: Room | null = null
/** Things to build, in small steps, so the game never hitches while you are out in the valley. */
function plan() { pending = [() => { outside ??= buildOutside(); home.scene.add(outside) }, ...[0, 1, 2, 3, 4].map(i => () => { warmGarden(style.id, i) }), plant, ...[...owned].map(id => () => shell(id)), ...[...owned].map(id => () => { home.dirty.add(id); refresh(true) }), () => { home.ready = true; openZone('main'); refresh(true) }] }
function plant() { const k = style.id + [...owned].filter(r => r !== 'cafe').sort().join(); if (k === planted) return; planted = k; if (garden) { home.scene.remove(garden); garden.traverse(o => (o as THREE.Mesh).geometry?.dispose()) } garden = buildGarden(style.id); home.scene.add(garden) }
export function finishBuild() { if (!pending) plan(); while (pending!.length) pending!.shift()!() }
/** Shadow map framed on the rooms there are, so every texel counts. */
const fit = { cx: 0, cz: 0, hw: 10 }
function frame() { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const r of ROOMS) if (owned.has(r.id) && r.zone === zoneNow()) { x0 = Math.min(x0, r.x0); x1 = Math.max(x1, r.x1); z0 = Math.min(z0, r.z0); z1 = Math.max(z1, r.z1) } fit.cx = (x0 + x1) / 2; fit.cz = (z0 + z1) / 2; fit.hw = Math.hypot(x1 - x0, z1 - z0) / 2 + 0.6 }
const target = (cam: THREE.Camera) => {   // which walls stand between the camera and the room being looked at
  const f = stage.on ? stage.at : decor.on ? decor.target : home.ctx.player.position, r = roomAt(f.x, f.z, -0.2) ?? focusRoom; if (!r) return; focusRoom = r; const c = cam.position
  for (const v of cuts.values()) v.to = 0
  for (const [s, n, d] of [['e', [1, 0], r.x1], ['w', [-1, 0], -r.x0], ['s', [0, 1], r.z1], ['n', [0, -1], -r.z0]] as [string, [number, number], number][]) { const out = c.x * n[0] + c.z * n[1] > d - 0.12; if (!out) continue; const k = r.id + s; let v = cuts.get(k); if (!v) cuts.set(k, v = { n, d, a: 0, to: 1, room: r.id, side: s }); v.to = 1 }
  above = !inRoom(r, c.x, c.z) || c.y > ceilAt(r, c.z, c.x) - 0.1; ceilTo = stage.on ? 1 : r.ceil === 'open' ? 0 : c.y > (inRoom(r, c.x, c.z) ? ceilAt(r, c.z, c.x) : r.ceil === 'slope' || r.ceil === 'vault' ? 1.5 : r.h) - 0.25 ? 1 : 0
}
/** Working by night the eye gets used to the dark: walls and floor stay readable where no lamp reaches. */
const WORK = new THREE.Color('#8f90a4').multiplyScalar(0.5), night = (k: number) => { const q = k * (zoneNow() === 'cellar' ? 1 : Math.max(0.4, 1 - state.day)), a = HU.uAmbE.value, e = q * (decor.on && !stage.on ? 1 + 1.8 * (1 - state.day) : 1); a.r += WORK.r * e; a.g += WORK.g * e; a.b += WORK.b * e }
/** Skylights go with the ceiling they are set in. */
const panes = (g: THREE.Object3D) => { const out: THREE.Object3D[] = []; g.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m?.transparent) out.push(o) }); return out }
/** How used to the dark, 0 to 1. */
let eyes = 0
const EARTH = new THREE.Color('#1c120d')
/** The view is outside the room. Over the cellar that is where the lawn lies, so the garden has to go. */
let above = false
/** Draw a room whole, or only the parts that hold the sun back. */
const hide = () => {
  for (const [id, g] of home.shells) { if (room(id).zone !== zoneNow()) continue; const on = sight.all || sight.rooms.has(id) || sight.shells.has(id), full = on && (sight.all || focusRoom?.id === id || room(id).ceil === 'open'), key = (on ? 2 : 0) + (full ? 1 : 0); if (g.userData.on === key) continue; g.userData.on = key
    for (const c of g.children) { const st = c.userData.stand; c.visible = st ? st === 'always' || !full : on; if (!st) c.traverse(o => { o.userData.cast0 ??= o.castShadow; o.castShadow = full && o.userData.cast0 }) } }
  for (const [k, b] of batches) if (b.g.visible && !sight.all && !sight.rooms.has(k.slice(0, k.indexOf('|')))) b.g.visible = false
  const cafe = zoneNow() === 'cafe', down = cafe || zoneNow() === 'cellar' && (decor.on || stage.on || above); if (outside) outside.visible = !down; home.scene.background = down && !cafe ? EARTH : null; if (garden) if (down) garden.visible = false; else prune(garden, garden.position.x, garden.position.y)
}
/** Rooms wholly past a cut wall are put away whole, with their shadows; a room the cut would slice is left alone. */
const gone = new Map<string, number>()
function part() {
  gone.clear(); let k = 0; for (const r of ROOMS) { if (!owned.has(r.id) || r.zone !== zoneNow() || r.id === focusRoom?.id) continue; let g = 0, over = 0
    for (const v of cuts.values()) { const [nx, nz] = v.n, lo = nx > 0 ? r.x0 : nx < 0 ? -r.x1 : nz > 0 ? r.z0 : -r.z1, hi = nx > 0 ? r.x1 : nx < 0 ? -r.x0 : nz > 0 ? r.z1 : -r.z0; if (lo > v.d - 0.1) g = Math.max(g, v.a); else if (hi > v.d + 0.4) over = 1 }
    if (g) gone.set(r.id, g); else if (over && k < 3) HU.uKeep.value[k++].set(r.x0 - 0.25, r.z0 - 0.25, r.x1 + 0.25, r.z1 + 0.25) } for (; k < 3; k++) HU.uKeep.value[k].set(1, 1, 0, 0)
}
const apply = (dt: number) => { HU.uCeil.value += (ceilTo - HU.uCeil.value) * Math.min(1, dt * 9); if (Math.abs(ceilTo - HU.uCeil.value) < 0.01) HU.uCeil.value = ceilTo; let i = 0; for (const [k, v] of cuts) { v.a += Math.sign(v.to - v.a) * Math.min(Math.abs(v.to - v.a), dt * 4.5); if (v.a <= 0 && !v.to) { cuts.delete(k); continue } if (i < 6) HU.uCut.value[i++].set(v.n[0], v.n[1], v.d, v.a * 1.01) } for (; i < 6; i++) HU.uCut.value[i].w = 0; fadeAside(dt); part()
  for (const [k, b] of batches) { const [rid, s] = k.split('|'); if (room(rid as RoomId).zone !== zoneNow()) { b.g.visible = false; continue } if (s) { const v = cuts.get(rid + s); b.g.visible = !(v && v.a > 0.5) } else b.g.visible = true; const q = gone.get(rid) ?? 0; if (q > 0.97) b.g.visible = false; for (const o of b.live) o.visible = q < 0.4 }
  for (const g of home.shells.values()) for (const c of g.children) if (c.name === 'ceiling') { const t: THREE.Object3D[] = c.userData.panes ??= panes(c); for (const o of t) o.visible = HU.uCeil.value < 0.5 }
  for (const [id, g] of home.shells) for (const c of g.children) if (c.name === 'high') for (const i of c.children) { const v = cuts.get(id + i.userData.side); i.visible = !(v && v.a > 0.5) && (gone.get(id) ?? 0) < 0.5 } }
/** The first house, chosen after things have been bought or built: added rooms stay as they are, and what was brought into the others goes into storage. */
function settleIn(id: StyleId) {
  const bag = (p: Placed) => { home.ctx.inventory.add(p.id, 1); if (p.cloth || p.cloth2 || p.wood) home.dye[p.id] = { cloth: p.cloth, cloth2: p.cloth2, wood: p.wood }; for (const [f] of p.fill ?? []) if (home.ctx.items.has(f)) home.ctx.inventory.add(f, 1) }
  const kept = home.items.filter(p => room(p.room).cost || p.room === 'cafe'), had = home.items.filter(p => !room(p.room).cost && p.room !== 'cafe'), was = new Map<string, number>(); home.items = []; startFor(style.id); for (const p of home.items) was.set(p.id, (was.get(p.id) ?? 0) + 1)
  restyle(id); home.items = []; startFor(id); const first = home.items; home.items = kept; home.lifted.clear(); evict().forEach(bag); home.items = first.concat(home.items)
  for (const p of had) { const n = was.get(p.id) ?? 0; if (n) was.set(p.id, n - 1); else bag(p) }
}
/** Take the house down and put up another. A fresh start brings its own furniture; otherwise yours comes along. */
export function moveTo(id: StyleId, fresh: boolean) { guestLeft(); if (fresh) settleIn(id); else restyle(id); if (!fresh) for (const p of evict()) home.ctx.inventory.add(p.id, 1); reveil(); home.shells.forEach(g => SHELL.remove(g)); home.shells.clear(); batches.forEach(b => LIVE.remove(b.g)); batches.clear(); cuts.clear(); home.ready = false; pending = null; if (home.ctx.space.id === 'house') { finishBuild(); refresh(true); lastHour = -9 } }
/** Where the animal meets the floor: a soft dark pool the big shadow map is too coarse to draw. */
const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 v; void main(){ v=position.xz/.42; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float d=length(v); gl_FragColor=vec4(.09,.045,.03,.62*pow(max(0.,1.-d),1.4)); }' })); blob.renderOrder = 1
export const houseSystem: System = {
  name: 'house',
  setup(ctx: Ctx) {
    home.ctx = ctx; home.scene = ctx.spaces.house.scene; const s = home.scene; s.add(SHELL, LIVE, air); s.background = null; s.fog = null
    // under a sloping roof the view stops at the rafters, unless you are looking down from above on purpose
    const sp = ctx.spaces.house, floor = sp.groundAt.bind(sp); sp.groundAt = (x, z, y) => { if (y !== undefined && y < 50 && ctx.cam.pitch < 0.62) { const r = roomAt(x, z); if (r && (r.ceil === 'slope' || r.ceil === 'vault') && y > ceilAt(r, z, x) - 0.22) return -Infinity } return floor(x, z, y) }
    key = new THREE.DirectionalLight('#fff', 4); key.castShadow = ctx.quality !== 'low' || true; const ms = ctx.quality === 'high' ? 4096 : ctx.quality === 'medium' ? 2048 : 1024; key.shadow.mapSize.set(ms, ms); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.045; key.shadow.radius = 2.5; s.add(key, key.target, blob); hemi = new THREE.HemisphereLight('#fff', '#a58a70', 1); s.add(hemi); lamp = new THREE.PointLight('#ffc58a', 0, 6, 2); s.add(lamp)
    s.onBeforeRender = (_r, _s, cam) => { HU.uHouse.value = 1; if (!home.ready) return; if (taking.on) { apply(0); for (const v of HU.uCut.value) v.w = 0; HU.uAsideK.value.set(0, 0, 0); HU.uCeil.value = 0; look(cam, roomAt(cam.position.x, cam.position.z) ?? focusRoom, zoneNow()); hide(); return } target(cam); { const f = stage.on ? stage.at : decor.on ? decor.target : home.ctx.player.position; stepAside(cam.position, f, zoneNow(), style.id, stage.on) } look(cam, focusRoom, zoneNow()); hide(); if (lastCam.distanceToSquared(cam.position) > 2.2) { apply(9); } lastCam.copy(cam.position) }; s.onAfterRender = () => { HU.uHouse.value = 0 }
    ctx.items.register([...FURN.values()].map(f => ({ id: f.id, name: f.name, category: ['Paintings', 'Curios', 'Plants', 'Textiles', 'Rugs'].includes(f.group) || f.kind === 'small' ? 'decor' as const : 'furniture' as const, desc: f.desc, value: f.price, rarity: (f.price > 300 ? 3 : f.price > 150 ? 2 : f.price > 60 ? 1 : 0) as 0 | 1 | 2 | 3, color: '#b98a57', tags: ['house', f.group.toLowerCase(), f.col.toLowerCase()].filter(Boolean), build: () => { const b = new Build(); f.build(b, optsFor(f, {})); const g = b.done(); g.scale.setScalar(f.k ?? 1); g.userData.front = true; if (f.group === 'Paintings') g.userData.inks = 5; if (f.group === 'Paintings' || /^(gem-cabinet|midnight-bookcase)$/.test(f.id)) g.userData.clear = true; if (f.id.startsWith('plate-') && f.group === 'Paintings') g.userData.sheet = true; return g } })))
    startFor('bramble')
    ctx.save.slice('house', {
      save: () => ({ v: 1, style: style.id, chosen: home.chosen, known: home.known, dye: home.dye, items: home.items.map(p => ({ ...p, x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), r: +p.r.toFixed(4) })), next: home.next, owned: [...owned], looks: home.looks, snaps, oven: oven.loaf }),
      load: (d: any) => { home.items = (d.items as Placed[]).filter(p => FURN.has(p.id)); home.next = d.next; owned.clear(); for (const r of ROOMS) if (!r.cost && r.id !== 'terrace' && r.id !== 'cafe' || d.owned.includes(r.id)) owned.add(r.id); restyle(d.style ?? 'bramble'); home.chosen = !!d.chosen; oven.loaf = d.oven ?? null; oven.t = 99; home.known = d.known ?? []; home.dye = d.dye ?? {}; home.looks = { ...structuredClone(style.looks), ...d.looks }; snaps.splice(0, 99, ...(d.snaps ?? [])); pending = null; home.shells.forEach(g => SHELL.remove(g)); home.shells.clear(); batches.forEach(b => LIVE.remove(b.g)); batches.clear(); home.ready = false },
    })
    ctx.events.on('space', ({ id }) => { if (id !== 'house') return; finishBuild(); const p = ctx.player.position, z = roomAt(p.x, p.z)?.zone ?? 'main'; if (z !== zoneNow()) { openZone(z) } refresh(true); lastHour = -9; lastCam.set(1e5, 0, 0); if (!home.chosen && z !== 'cafe' && !(globalThis as any).__nochoose) setTimeout(ask, 900) })
    const ask = () => { if (home.chosen || ctx.space.id !== 'house') return; if (stage.on || decor.on || ctx.ui.openPanel) setTimeout(ask, 700); else chooseHouse(ctx, true) } // never in the middle of the builders' work
    onMove(async (id, fresh) => { const f = document.getElementById('fade'); f?.classList.add('on'); await new Promise(r => setTimeout(r, 380)); if (decor.on) toggle(false); moveTo(id, fresh); ctx.player.teleport(SPOTS.front.x, SPOTS.front.z - 1.2, SPOTS.front.yaw); ctx.save.write(); f?.classList.remove('on'); setTimeout(() => ctx.ui.banner(style.name, style.blurb), 350) })
    wire(ctx)
    ;(globalThis as any).__house = { home, own, room, go: (id: StyleId) => moveTo(id, true), STYLES, showcase: () => { for (const r of ROOMS) if (!owned.has(r.id) && r.id !== 'terrace' && r.id !== 'cafe') { owned.add(r.id); planChanged(); giftFor(r.id, true) } home.ready = false; plan(); finishBuild(); refresh(true) }, decor, FURN, SPOTS, model, why, rf: refresh }
  },
  update(ctx, dt) {
    if (ctx.space.id !== 'house') { if (!pending) plan(); if (pending!.length && ctx.time > 4) pending!.shift()!(); return }
    if (!home.ready) finishBuild()
    const h = ctx.clock.hour; clockLight(h, ctx.time); if (Math.abs(h - lastHour) > 0.3) { lastHour = h; home.relight = true } refresh(); plant(); { const z = zoneNow(), g = garden!.position; g.set(z === 'main' ? 0 : z === 'attic' ? 60.3 : -60.8, z === 'main' ? 0 : z === 'attic' ? -4.6 : 1.75, 0); GU.uOff.value.copy(g) } frame(); { const c = ctx.cam.camera.position, at = ctx.player.position, work = decor.on || stage.on, on = work || !roomAt(c.x, c.z, -0.1), k = GU.uSeeK, f = stage.on ? stage.at : decor.on ? decor.target : at, q = on ? roomAt(f.x, f.z, -0.2) : null; if (q && k.value < 0.02) GU.uSee.value.set(q.x0, q.z0, q.x1, q.z1); else if (q) { const e = Math.min(1, dt * 7), v = GU.uSee.value; v.x += (q.x0 - v.x) * e; v.y += (q.z0 - v.y) * e; v.z += (q.x1 - v.z) * e; v.w += (q.z1 - v.w) * e } k.value = Math.max(0, Math.min(1, k.value + (on ? dt : -dt) * 2.5)); eyes = Math.max(0, Math.min(1, eyes + (work ? dt : -dt) * 2.5)); night(eyes) } flameMat.uniforms.uTime.value = ctx.time; outsideLight(); airLight(ctx.renderer.domElement.height)
    const { cx, cz, hw } = fit; key.target.position.set(cx, 0, cz); key.position.copy(key.target.position).addScaledVector(sun, 40); const c = key.shadow.camera; if (c.right !== hw) { c.left = -hw; c.right = hw; c.top = hw; c.bottom = -hw; c.near = 5; c.far = 80; c.updateProjectionMatrix() } key.color.copy(sunCol); key.intensity = state.sunI
    { const p = ctx.player.position, out = roomAt(p.x, p.z)?.id === 'terrace' ? 1 : 0.64, u = GU.uDim; u.value += (out * state.day + 0.42 * (1 - state.day) - u.value) * Math.min(1, dt * 3); blob.position.set(p.x, p.y + 0.012, p.z); blob.visible = ctx.player.object.visible }
    { const at = roomAt(ctx.player.position.x, ctx.player.position.z)?.id ?? ''; if (at && !decor.on && !stage.on) for (const g of LIVE.children) if (g.name.startsWith('items-') && g.children.length) { const on = g.name.startsWith('items-' + at) || at === 'terrace' && g.name.startsWith('items-living') || at === 'living' && g.name.startsWith('items-terrace'); if (g.userData.cast !== on || g.userData.n !== g.children.length) { g.userData.cast = on; g.userData.n = g.children.length; g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.userData.cast0 ??= m.castShadow; m.castShadow = on && m.userData.cast0 } }) } } }
    const p = ctx.player.position; sampleAt(p.x, 0.8, p.z, tmpC); const m = Math.max(tmpC.r, tmpC.g, tmpC.b, 0.01); hemi.color.copy(tmpC).multiplyScalar(1 / m); hemi.groundColor.copy(hemi.color).multiplyScalar(0.55); hemi.intensity = m * 0.72; lamp.intensity = 0
    apply(dt); if (probe(ctx) || mirrors(ctx, dt)) apply(0)
  },
}
export const houseSystems: System[] = [houseSystem, useSystem, decorSystem, raiseSystem, cafeRoomSystem, { name: 'house-dev', setup: c => houseDev(c, moveTo) }]
