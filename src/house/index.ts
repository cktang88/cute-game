/** The house: interior, light, furniture and decorating. */
import { setupBlossom, tickBlossom } from './blossom.ts'
import { through } from '../critters/indoor.ts'
import { BOWL, TANK, makeTank } from '../fish/tank.ts'
import { jewelLight } from '../shop/jewelry/gems.ts'
import { jewelLightOverride } from '../shop/jewelry/model.ts'
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { HU } from './mats.ts'
import { FURN } from './items/index.ts'
import { ROOMS, SPOTS, away, theirs, houseGround, inReach, inRoom, owned, planChanged, room, roomAt, type Room, type RoomId } from './plan.ts'
import { ceilAt } from './shell.ts'
import { air, airLight, buildOutside, clockLight, grow, outsideLight, sampleAt, state, sun, sunCol, zoneNow } from './light.ts'
import { overCushions, STYLES, restyle, style, type StyleId, LIVE, SHELL, batches, flameMat, home, model, openZone, optsFor, own, refresh, shell, type Placed, trayDetail } from './home.ts'
import { Build } from './geo.ts'
import { giftFor, startFor } from './starts.ts'
import { why } from './place.ts'
import { clearWay, type How, hooks, keyBoard, keyPost, move, openHomes, swap } from './homes.ts'
export { openHomes } from './homes.ts'
import { look, prune, sight } from './sight.ts'
import { guestHere, guestLeft, moveGuest } from './tea.ts'
import { fadeAside, stepAside } from './aside.ts'
import { surround } from './surround.ts'
import { S as shop } from '../shop/state.ts'
import { mirrors, probe, taking } from './mirror.ts'
import { photoState } from './photo.ts'
import { paintOn, painted, snaps } from './art.ts'
import { trimAlbum } from './photo.ts'
import { GU, buildGarden, warmGarden } from './garden.ts'
import { bringFinish, floorMat, packFinish, sendOne, tidyFinishes, wallMat } from './surfaces.ts'
import { showSwitches } from './switch.ts'
import { decor, decorSystem, placed, toggle } from './decorate.ts'
import { hush, useSystem, wire } from './use.ts'
import { endRaise, raiseSystem, stage } from './raise.ts'
import { oven } from './oven.ts'
import { houseDev } from './dev.ts'
import { cafeRoomSystem, reveil } from './cafe.ts'
import { lighthouseSystem } from './tower.ts'
import { clockroomSystem } from './clockroom.ts'
import { castlesSystem } from './sand/castles.ts'
import { sandSystem } from './sand/build.ts'
import { guestsSystem } from './sand/guests.ts'
import { crabSystem } from './sand/crab.ts'
import { contestSystem } from './sand/contest.ts'
import { chambersSystem } from './chambers.ts'
import { waresSystem } from './wares.ts'
import { YARN } from './items/baskets.ts'
import { walls } from '../core/interact.ts'
export { enterLighthouse, leaveLighthouse, lighthouseRoom, type Tower } from './tower.ts'
export { cafeDoor, cafeRoom, enterCafe, hangCup, leaveCafe, pathTo, seats, serve, station } from './cafe.ts'
export { houseGround }
let key: THREE.DirectionalLight, hemi: THREE.HemisphereLight, lamp: THREE.PointLight, outside: THREE.Group | null = null, garden: THREE.Group | null = null, planted = '', lastHour = -9, /** a step that gives false is not done yet */ pending: (() => void | boolean)[] | null = null, rest = 0
const cuts = new Map<string, { n: [number, number]; d: number; a: number; to: number; room: string; side: string }>(), lastCam = new THREE.Vector3(), tmpC = new THREE.Color(); let ceilTo = 0, focusRoom: Room | null = null
/** Things to build, in small steps, so the game never hitches while you are out in the valley. */
function plan() { pending = [() => { outside ??= buildOutside(); home.scene.add(outside) }, () => { warmGarden(style.id, -2) }, () => { warmGarden(style.id, -1) }, ...[0, 1, 2, 3, 4].map(i => () => { warmGarden(style.id, i) }), plant, ...[...owned].flatMap(id => [() => { if (home.looks[id]) { wallMat(home.looks[id].wall); packFinish(home.looks[id].wall, true) } }, () => { if (home.looks[id]) { floorMat(home.looks[id].floor); packFinish(home.looks[id].floor, false) } }, () => shell(id)]), ...[...owned].flatMap(id => [...home.items.filter(p => p.room === id).flatMap(p => [...(FURN.get(p.id)!.group === 'Paintings' ? [() => { if (!paintOn(p.id)) return false; const t = painted(p.id); if (t && !t.userData.up) home.ctx.renderer.initTexture(t) }] : []), () => { if (home.items.includes(p)) model(p) }]), () => { home.dirty.add(id); refresh(true) }]), () => { home.ready = true; openZone('main'); refresh(true) }] }
/** Walls and floors to the card: the hall first, then its neighbours. Asking twice does no harm. */
function bring() { for (const r of ROOMS.filter(r => owned.has(r.id) && r.zone === 'main' && home.looks[r.id]).sort((a, b) => +(b.id === 'hall') - +(a.id === 'hall'))) { bringFinish(home.looks[r.id].floor, false); bringFinish(home.looks[r.id].wall, true) } }
/** How far from the door the player has been, forgotten slowly: two metres nearer than that is on the way home. */
let apart = 0, brought = false
function coming(p: THREE.Vector3, dt: number) { const d = Math.hypot(p.x + 8, p.z - 68); apart = Math.max(d, apart - dt * 0.2); if (d > 20) brought = false; else if (!brought && d < 15 && apart - d > 2) { brought = true; bring() } }
function plant() { const k = style.id + [...owned].filter(r => !away(r)).sort().join(); if (k === planted) return; planted = k; if (garden) { home.scene.remove(garden); garden.traverse(o => (o as THREE.Mesh).geometry?.dispose()) } garden = buildGarden(style.id); home.scene.add(garden) }
export function finishBuild() { if (!pending) plan(); while (pending!.length) if (pending![0]() !== false) pending!.shift() }
/** Shadow map framed on the rooms there are, so every texel counts. */
const fit = { cx: 0, cz: 0, hw: 10 }
function frame() { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const r of ROOMS) if (owned.has(r.id) && r.zone === zoneNow()) { x0 = Math.min(x0, r.x0); x1 = Math.max(x1, r.x1); z0 = Math.min(z0, r.z0); z1 = Math.max(z1, r.z1) } fit.cx = (x0 + x1) / 2; fit.cz = (z0 + z1) / 2; fit.hw = Math.hypot(x1 - x0, z1 - z0) / 2 + (zoneNow() === 'lighthouse' ? 2.4 : 0.6) /* a small tall room: the sun must know about its ceiling too */ }
/** critters: with a wall close behind the hero the lens stands in or behind it (`through`), and that piece of the wall opens, with whatever stands between the lens and the hero's back. */
const arch = { to: 0, k: 0 }
function archway(r: Room, f: THREE.Vector3, c: THREE.Vector3, on: boolean) {
  arch.to = on ? 1 : 0; if (!on) return; const e = 0.36, b = 0.42, w = 2.2; const L = c.x < r.x0 + e, N = c.z < r.z0 + e, R = c.x > r.x1 - e, S = c.z > r.z1 - e; /* only the wall in the way opens: a piece of its neighbour gone at the corner showed the flower bed, as if it grew in the room */ const g = 0.7 + 1.7 * Math.max(0, r.x0 - c.x, c.x - r.x1, r.z0 - c.z, c.z - r.z1); /* and as far as the lens is, when it has not yet come round a post: as wide as the picture is there */ HU.uBack.value.set(L ? Math.min(f.x - w, c.x - g) : Math.max(Math.min(f.x - w, c.x - g), r.x0 + 0.015), N ? Math.min(f.z - w, c.z - g) : Math.max(Math.min(f.z - w, c.z - g), r.z0 + 0.015), R ? Math.max(f.x + w, c.x + g) : Math.min(Math.max(f.x + w, c.x + g), r.x1 - 0.015), S ? Math.max(f.z + w, c.z + g) : Math.min(Math.max(f.z + w, c.z + g), r.z1 - 0.015))
  HU.uBackIn.value.set(c.x < r.x0 + e ? Math.max(f.x - b, r.x0 + 0.13) : r.x0 - 0.3, c.z < r.z0 + e ? Math.max(f.z - b, r.z0 + 0.13) : r.z0 - 0.3, c.x > r.x1 - e ? Math.min(f.x + b, r.x1 - 0.13) : r.x1 + 0.3, c.z > r.z1 - e ? Math.min(f.z + b, r.z1 - 0.13) : r.z1 + 0.3)
}
const target = (cam: THREE.Camera) => {   // which walls stand between the camera and the room being looked at
  const f = stage.on ? stage.at : decor.on ? decor.target : home.ctx.player.position, r = roomAt(f.x, f.z, -0.2) ?? focusRoom; if (!r) return; focusRoom = r; const c = cam.position
  for (const v of cuts.values()) v.to = 0; above = decor.top; ceilTo = 0; archway(r, f, c, !above && !stage.on && !decor.on && through(c.x, c.y, c.z)); if (!above) return // the lens is in the room, and walls and ceilings stay whole; only the plan from above lifts them off
  for (const [s, n, d] of [['e', [1, 0], r.x1], ['w', [-1, 0], -r.x0], ['s', [0, 1], r.z1], ['n', [0, -1], -r.z0]] as [string, [number, number], number][]) { const out = c.x * n[0] + c.z * n[1] > d - 0.12; if (!out) continue; const k = r.id + s; let v = cuts.get(k); if (!v) cuts.set(k, v = { n, d, a: 0, to: 1, room: r.id, side: s }); v.to = 1 }
  ceilTo = r.ceil === 'open' ? 0 : c.y > (inRoom(r, c.x, c.z) ? ceilAt(r, c.z, c.x) : r.ceil === 'slope' || r.ceil === 'vault' ? 1.5 : r.h) - 0.25 ? 1 : 0
}
/** Working by night the eye gets used to the dark: walls and floor stay readable where no lamp reaches. */
const WORK = new THREE.Color('#8f90a4').multiplyScalar(0.5), night = (k: number) => { const q = k * (zoneNow() === 'cellar' ? 1 : Math.max(0.4, 1 - state.day)), a = HU.uAmbE.value, e = q * (decor.on && !stage.on ? 1 + 1.8 * (1 - state.day) : 1); a.r += WORK.r * e; a.g += WORK.g * e; a.b += WORK.b * e }
/** Skylights go with the ceiling they are set in. */
const panes = (g: THREE.Object3D) => { const out: THREE.Object3D[] = []; g.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m?.transparent) out.push(o) }); return out }
/** How used to the dark, 0 to 1. */
let eyes = 0
/** Papers and floors nobody has any more are taken off the card. */
let tidyT = 4, tidied = ''
const EARTH = new THREE.Color('#1c120d')
/** The plan from above: nothing but the rooms themselves. */
let above = false
/** Draw a room whole, or only the parts that hold the sun back. */
const hide = () => {
  for (const [id, g] of home.shells) { if (room(id).zone !== zoneNow()) continue; const on = above ? focusRoom?.id === id : sight.all || sight.rooms.has(id) || sight.shells.has(id), full = on && (sight.all || focusRoom?.id === id || room(id).ceil === 'open'), key = (on ? 2 : 0) + (full ? 1 : 0); if (g.userData.on === key) continue; g.userData.on = key
    for (const c of g.children) { const st = c.userData.stand; c.visible = st ? st === 'always' || !full : on; if (!st) c.traverse(o => { o.userData.cast0 ??= o.castShadow; o.castShadow = full && o.userData.cast0 }) } }
  for (const [k, b] of batches) { const id = k.slice(0, k.indexOf('|')); if (b.g.visible && (above ? focusRoom?.id !== id : !sight.all && !sight.rooms.has(id))) b.g.visible = false }
  const cafe = away(zoneNow()), down = cafe || above || zoneNow() === 'cellar' && stage.on; if (outside) outside.visible = !down; home.scene.background = above || down && !cafe ? EARTH : null; if (garden) if (down) garden.visible = false; else prune(garden, garden.position.x, garden.position.y)
}
/** Rooms wholly past a cut wall are put away whole, with their shadows; a room the cut would slice is left alone. */
const gone = new Map<string, number>()
function part() {
  gone.clear(); let k = 0; for (const r of ROOMS) { if (!owned.has(r.id) || r.zone !== zoneNow() || r.id === focusRoom?.id) continue; let g = 0, over = 0
    for (const v of cuts.values()) { const [nx, nz] = v.n, lo = nx > 0 ? r.x0 : nx < 0 ? -r.x1 : nz > 0 ? r.z0 : -r.z1, hi = nx > 0 ? r.x1 : nx < 0 ? -r.x0 : nz > 0 ? r.z1 : -r.z0; if (lo > v.d - 0.1) g = Math.max(g, v.a); else if (hi > v.d + 0.4) over = 1 }
    if (g) gone.set(r.id, g); else if (over && k < 3) HU.uKeep.value[k++].set(r.x0 - 0.25, r.z0 - 0.25, r.x1 + 0.25, r.z1 + 0.25) } for (; k < 3; k++) HU.uKeep.value[k].set(1, 1, 0, 0)
}
const apply = (dt: number) => { HU.uCeil.value += (ceilTo - HU.uCeil.value) * Math.min(1, dt * 9); if (Math.abs(ceilTo - HU.uCeil.value) < 0.01) HU.uCeil.value = ceilTo; let i = 0; for (const [k, v] of cuts) { v.a += Math.sign(v.to - v.a) * Math.min(Math.abs(v.to - v.a), dt * 4.5); if (v.a <= 0 && !v.to) { cuts.delete(k); continue } if (i < 6) HU.uCut.value[i++].set(v.n[0], v.n[1], v.d, v.a * 1.01) } for (; i < 6; i++) HU.uCut.value[i].w = 0; fadeAside(dt); arch.k += Math.sign(arch.to - arch.k) * Math.min(Math.abs(arch.to - arch.k), dt * 9); HU.uBackK.value = arch.k * 1.01; part()
  for (const [k, b] of batches) { const [rid, s] = k.split('|'); if (room(rid as RoomId).zone !== zoneNow()) { b.g.visible = false; continue } if (s) { const v = cuts.get(rid + s); b.g.visible = !(v && v.a > 0.5) } else b.g.visible = true; const q = gone.get(rid) ?? 0; if (q > 0.97) b.g.visible = false; for (const o of b.live) o.visible = q < 0.4 }
  for (const g of home.shells.values()) for (const c of g.children) if (c.name === 'ceiling') { const t: THREE.Object3D[] = c.userData.panes ??= panes(c); for (const o of t) o.visible = HU.uCeil.value < 0.5 }
  for (const [id, g] of home.shells) for (const c of g.children) if (c.name === 'high') for (const i of c.children) { const v = cuts.get(id + i.userData.side); i.visible = !(v && v.a > 0.5) && (gone.get(id) ?? 0) < 0.5 } }
/** Take the house down, so that the next look puts up the one there is now. */
function raze() { home.shells.forEach(g => { SHELL.remove(g); g.traverse(o => { (o as THREE.Mesh).geometry?.dispose() }) }); home.shells.clear(); batches.forEach(b => LIVE.remove(b.g)); batches.clear(); cuts.clear(); home.ready = false; pending = null; focusRoom = null; keys() }
function standing() { finishBuild(); refresh(true); lastHour = -9 }
/** For the developer's list: another house at once. `fresh` furnishes it anew, forgetting how it was left. */
export function moveTo(id: StyleId, fresh: boolean) { guestLeft(); if (id === style.id) { if (!fresh) return; const cafe = home.items.filter(p => p.room === 'cafe'); restyle(id); home.items = []; startFor(id); home.items = cafe.concat(home.items) } else { if (fresh) { delete home.sets[id]; home.setsRev++ } swap(id, fresh ? 'house' : 'bring') } reveil(); raze(); if (home.ctx.space.id === 'house') standing() }
/** Really moving: whatever is going on is brought to a good end first. */
async function change(ctx: Ctx, id: StyleId, how: How) {
  const inside = ctx.space.id === 'house', z = zoneNow(), seated = inside && guestHere(), name0 = style.name; if (decor.on) toggle(false); endRaise(); hush(); const r = swap(id, how); reveil(); raze()
  if (inside) { standing(); if (z !== 'cafe') { ctx.player.teleport(SPOTS.front.x, SPOTS.front.z - 1.2, SPOTS.front.yaw); openZone('main') } ctx.events.emit('space', { id: 'house' }); refresh(true); if (seated) moveGuest() } ctx.save.write()
  const n = (k: number, t: string) => k === 1 ? `One thing ${t}` : `${k} things ${t}`; if (r.stayed) setTimeout(() => ctx.ui.toast(`${n(r.stayed, r.stayed === 1 ? 'does' : 'do')} not fit here and stayed in ${name0}. Fetch them under Put away.`, { icon: 'home' }), 1500); else if (r.bagged) setTimeout(() => ctx.ui.toast(`${n(r.bagged, r.bagged === 1 ? 'was' : 'were')} in the way of a new room. Look under Put away.`, { icon: 'home' }), 1500)
}
/** The board of keys, by the door inside and by the path outside. */
let board: THREE.Object3D | null = null, post: THREE.Object3D | null = null; const POST = { x: -9.75, z: 68.1, r: 0.55 }
function keys() { for (const g of [board, post]) if (g) { g.removeFromParent(); g.traverse(o => { (o as THREE.Mesh).geometry?.dispose() }) } const b = new Build(); keyBoard(b); board = b.done(); board.name = 'house:keys'; board.position.set(-0.985, 1.3, 6.4); board.rotation.y = Math.PI; home.scene.add(board); post = keyPost(); const w = home.ctx.spaces.world; post.position.set(POST.x, w.groundAt(POST.x, POST.z), POST.z); post.rotation.y = POST.r; post.scale.setScalar(1.3); w.scene.add(post) }
/** Where the animal meets the floor: a soft dark pool the big shadow map is too coarse to draw. */
const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 v; void main(){ v=position.xz/.42; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float d=length(v); gl_FragColor=vec4(.09,.045,.03,.62*pow(max(0.,1.-d),1.4)); }' })); blob.renderOrder = 1
/** The sun as it stands now, over the rooms there are. */
/** Gold lit for a market at noon is a lamp in a room. The shop puts it back every frame. */
const INDOORS = 0.42
function aimSun() { const { cx, cz, hw } = fit; key.target.position.set(cx, 0, cz); key.position.copy(key.target.position).addScaledVector(sun, 40); const c = key.shadow.camera; if (c.right !== hw) { c.left = -hw; c.right = hw; c.top = hw; c.bottom = -hw; c.near = 5; c.far = 80; c.updateProjectionMatrix() } key.color.copy(sunCol); key.intensity = state.sunI }
export const houseSystem: System = {
  name: 'house',
  setup(ctx: Ctx) {
    home.ctx = ctx; home.scene = ctx.spaces.house.scene; const s = home.scene; s.add(SHELL, LIVE, air); s.background = null; s.fog = null
    // under a sloping roof the view stops at the rafters, unless you are looking down from above on purpose
    const sp = ctx.spaces.house, floor = sp.groundAt.bind(sp); sp.groundAt = (x, z, y) => { if (y !== undefined && y < 50 && ctx.cam.pitch < 0.62) { const r = roomAt(x, z); if (r && (r.ceil === 'slope' || r.ceil === 'vault') && y > ceilAt(r, z, x) - 0.22) return -Infinity } return floor(x, z, y) + (y !== undefined && y < 1 ? overCushions(x, z) : 0) }
    key = new THREE.DirectionalLight('#fff', 4); key.castShadow = ctx.quality !== 'low' || true; const ms = ctx.quality === 'high' ? 4096 : ctx.quality === 'medium' ? 2048 : 1024; key.shadow.mapSize.set(ms, ms); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.045; key.shadow.radius = 2.5; s.add(key, key.target, blob); hemi = new THREE.HemisphereLight('#fff', '#a58a70', 1); s.add(hemi); lamp = new THREE.PointLight('#ffc58a', 0, 6, 2); s.add(lamp)
    s.onBeforeRender = (_r, _s, cam) => { HU.uHouse.value = 1; if (jewelLight.value > INDOORS) jewelLightOverride(INDOORS); trayDetail(cam); if (!home.ready) return; if (taking.on) { apply(0); for (const v of HU.uCut.value) v.w = 0; HU.uAsideK.value.setScalar(0); HU.uBackK.value = 0; HU.uCeil.value = 0; look(cam, roomAt(cam.position.x, cam.position.z) ?? focusRoom, zoneNow()); hide(); return } target(cam); { const f = stage.on ? stage.at : decor.on ? decor.target : home.ctx.player.position; stepAside(cam.position, f, zoneNow(), style.id, stage.on || photoState.on) }; surround(s, cam, home.ctx.player.position, !stage.on && !decor.on && !photoState.on); if (lastCam.distanceToSquared(cam.position) > 2.2) apply(9); look(cam, focusRoom, zoneNow()); hide(); lastCam.copy(cam.position) }; s.onAfterRender = () => { HU.uHouse.value = 0 }
    ctx.items.register(YARN); ctx.items.register([...FURN.values()].map(f => ({ id: f.id, name: f.name, category: ['Paintings', 'Curios', 'Plants', 'Textiles', 'Rugs'].includes(f.group) || f.kind === 'small' ? 'decor' as const : 'furniture' as const, desc: f.desc, value: f.price, rarity: (f.price > 300 ? 3 : f.price > 150 ? 2 : f.price > 60 ? 1 : 0) as 0 | 1 | 2 | 3, color: '#b98a57', tags: ['house', f.group.toLowerCase(), f.col.toLowerCase()].filter(Boolean), build: () => { const b = new Build(); f.build(b, optsFor(f, {})); const g = b.done(); g.scale.setScalar(f.k ?? 1); g.userData.front = true; if (f.tank) { const t = makeTank(f.tank === 'bowl' ? ['fish-perch', 'fish-golden'] : ['fish-perch', 'fish-golden', 'fish-rudd', 'fish-tench'], f.tank === 'bowl' ? BOWL : TANK, 3); t.tick(0.02); g.add(t.group) } if (f.group === 'Paintings') g.userData.inks = 5; if (f.group === 'Paintings' || /^(gem-cabinet|midnight-bookcase|jewel-vitrine|fish-tank|fish-bowl)$/.test(f.id)) g.userData.clear = true; if (f.id.startsWith('plate-') && f.group === 'Paintings') g.userData.sheet = true; return g } })))
    startFor('bramble')
    ctx.save.slice('house', {
      save: () => (trimAlbum(), { v: 1, style: style.id, chosen: home.chosen, known: home.known, bought: home.bought, books: !home.unbooked, dye: home.dye, items: placed().filter(p => !theirs(p.room)).map(p => ({ ...p, x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), r: +p.r.toFixed(4) })), next: home.next, owned: [...owned].filter(r => r !== 'lighthouse'), looks: home.looks, snaps, oven: oven.loaf, sets: home.sets, pics: home.pics }),
      load: (d: any) => { home.items = (d.items as Placed[]).filter(p => FURN.has(p.id)); home.next = d.next; home.sets = d.sets ?? {}; for (const k of Object.values(home.sets)) { k.items = k.items.filter(p => FURN.has(p.id)); k.went = k.went.filter(p => FURN.has(p.id)) } home.setsRev++; home.pics = d.pics ?? {}; owned.clear(); for (const r of ROOMS) if (!r.cost && r.id !== 'terrace' && !away(r.id) || d.owned.includes(r.id)) owned.add(r.id); restyle(d.style ?? 'bramble'); home.chosen = !!d.chosen; oven.loaf = d.oven ?? null; oven.t = 99; home.known = d.known ?? []; home.dye = d.dye ?? {}; home.bought = d.bought ?? {}; home.unbooked = !d.books; home.looks = { ...structuredClone(style.looks), ...d.looks }; snaps.splice(0, 99, ...(d.snaps ?? [])); pending = null; home.shells.forEach(g => SHELL.remove(g)); home.shells.clear(); batches.forEach(b => LIVE.remove(b.g)); batches.clear(); home.ready = false; keys(); clearWay(false) },
    })
    ctx.events.on('space', ({ id }) => { if (id !== 'house') { apart = 0; brought = true; return } finishBuild(); bring(); const p = ctx.player.position, z = roomAt(p.x, p.z)?.zone ?? 'main'; if (z !== zoneNow()) { openZone(z) } refresh(true); lastHour = -9; lastCam.set(1e5, 0, 0); if (!home.chosen && !away(z) && !(globalThis as any).__nochoose) setTimeout(ask, 9000) })
    const ask = () => { if (home.chosen || ctx.space.id !== 'house') return; if (stage.on || decor.on || ctx.ui.openPanel || ctx.input.locked) setTimeout(ask, 700); else if (!shop.did.includes('homes-told')) { shop.did.push('homes-told'); ctx.ui.toast('Yours. On the board by the front door hang the keys to three more houses, if you would rather live in one of those.', { icon: 'home' }) } } // the first step into the house belongs to the house
    hooks.still = endRaise; hooks.change = (id, how) => change(ctx, id, how); hooks.lit = h => { clockLight(h < 0 ? ctx.clock.hour : h, ctx.time); aimSun(); outsideLight(); if (h < 0) lastHour = -9; else { home.relight = true; refresh(true) } }
    walls.house = inReach; keys(); const by = (space: 'house' | 'world', x: number, z: number, radius: number) => ctx.interactables.add({ space, position: new THREE.Vector3(x, space === 'house' ? 0 : ctx.spaces.world.groundAt(x, z), z), radius, priority: 1.05, prompt: () => 'Change house', interact: () => openHomes(ctx) }); by('house', -0.985, 5.95, 0.95); by('world', POST.x, POST.z, 1.5); ctx.spaces.world.colliders.add({ kind: 'circle', x: POST.x, z: POST.z, r: 0.12 })
    wire(ctx)
    ;(globalThis as any).__house = { home, own, room, go: (id: StyleId) => moveTo(id, true), move: (id: StyleId, how: How) => move(ctx, id, how), swap, STYLES, showcase: () => { for (const r of ROOMS) if (!owned.has(r.id) && r.id !== 'terrace' && !away(r.id)) { owned.add(r.id); planChanged(); clearWay(false); giftFor(r.id, true) } home.ready = false; plan(); finishBuild(); refresh(true) }, decor, FURN, SPOTS, model, why, rf: refresh }
  },
  update(ctx, dt) {
    if ((tidyT -= dt) < 0) { tidyT = 4; if (home.ready && !home.dirty.size && !decor.on && !stage.on) { const k = Object.values(home.looks).map(l => l.wall + l.floor).join() + home.scene.children.length; if (k !== tidied) { tidied = k; tidyFinishes(new Set(Object.values(home.looks).flatMap(l => [l.wall, l.floor])), home.scene) } } }
    sendOne(ctx.renderer); if (ctx.space.id !== 'house') { coming(ctx.player.position, dt); if (!pending) plan(); if (pending!.length && ctx.time > 4 && --rest < 0) { const t = performance.now(); let d = 0; do { if (pending![0]() !== false) pending!.shift() } while ((d = performance.now() - t) < 3 && pending!.length); rest = Math.min(40, d / (ctx.input.locked || ctx.ui.openPanel || ctx.player.state === 'idle' || ctx.player.state === 'sit' ? 12 : 4)) /* after a big piece some quiet frames, more of them while walking */ } return }
    if (!home.ready) finishBuild()
    const h = ctx.clock.hour; clockLight(h, ctx.time); grow(ctx.player.position, dt); if (Math.abs(h - lastHour) > 0.3) { lastHour = h; home.relight = true } refresh(); plant(); { const z = zoneNow(), g = garden!.position; g.set(z === 'main' ? 0 : z === 'attic' ? 60.3 : -60.8, z === 'main' ? 0 : z === 'attic' ? -4.6 : 1.75, 0); GU.uOff.value.copy(g) } frame(); { const c = ctx.cam.camera.position, at = ctx.player.position, work = decor.on || stage.on, on = decor.top || !roomAt(c.x, c.z, -0.1), k = GU.uSeeK, f = stage.on ? stage.at : decor.on ? decor.target : at, q = on ? roomAt(f.x, f.z, -0.2) : null; if (q && k.value < 0.02) GU.uSee.value.set(q.x0, q.z0, q.x1, q.z1); else if (q) { const e = Math.min(1, dt * 7), v = GU.uSee.value; v.x += (q.x0 - v.x) * e; v.y += (q.z0 - v.y) * e; v.z += (q.x1 - v.z) * e; v.w += (q.z1 - v.w) * e } k.value = Math.max(0, Math.min(1, k.value + (on ? dt : -dt) * 2.5)); eyes = Math.max(0, Math.min(1, eyes + (work ? dt : -dt) * 2.5)); night(eyes) } flameMat.uniforms.uTime.value = ctx.time; outsideLight(); airLight(ctx.renderer.domElement.height)
    aimSun()
    { const p = ctx.player.position, out = roomAt(p.x, p.z)?.id === 'terrace' ? 1 : 0.64, u = GU.uDim; u.value += (out * state.day + 0.42 * (1 - state.day) - u.value) * Math.min(1, dt * 3); blob.position.set(p.x, p.y + 0.012, p.z); blob.visible = ctx.player.object.visible; blob.visible = ctx.player.object.visible }
    { const at = roomAt(ctx.player.position.x, ctx.player.position.z)?.id ?? ''; if (at && !decor.on && !stage.on) for (const g of LIVE.children) if (g.name.startsWith('items-') && g.children.length) { const on = g.name.startsWith('items-' + at) || at === 'terrace' && g.name.startsWith('items-living') || at === 'living' && g.name.startsWith('items-terrace'); if (g.userData.cast !== on || g.userData.n !== g.children.length) { g.userData.cast = on; g.userData.n = g.children.length; g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.userData.cast0 ??= m.castShadow; m.castShadow = on && m.userData.cast0 } }) } } }
    const p = ctx.player.position; sampleAt(p.x, 0.8, p.z, tmpC); const m = Math.max(tmpC.r, tmpC.g, tmpC.b, 0.01); hemi.color.copy(tmpC).multiplyScalar(1 / m); hemi.groundColor.copy(hemi.color).multiplyScalar(0.55); hemi.intensity = m * 0.72; lamp.intensity = 0
    showSwitches(!decor.top); if (board) { const v = cuts.get('halls'); board.visible = zoneNow() === 'main' && !(v && v.a > 0.5) }
    apply(dt); if (probe(ctx) || mirrors(ctx, dt)) apply(0)
  },
}
export const houseSystems: System[] = [houseSystem, useSystem, decorSystem, raiseSystem, cafeRoomSystem, lighthouseSystem, castlesSystem, sandSystem, guestsSystem, crabSystem, contestSystem, waresSystem, clockroomSystem, chambersSystem, { name: 'blossom-gate', setup: setupBlossom, update: tickBlossom }, { name: 'house-dev', setup: c => houseDev(c, moveTo) }]
