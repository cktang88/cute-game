import * as THREE from 'three'
import type { Ctx, Interactable } from '../core/types.ts'
import { tearoom, type Seat, type Table } from '../explore/places/tearoom.ts'
import { bodies, release, send, type Body } from '../shop/folk.ts'
import { bubble, hush, saying } from '../shop/bubble.ts'
import { HOMES } from '../shop/places.ts'
import { person, thursday, warm } from '../shop/state.ts'
import { talking } from '../shop/talk.ts'
import { pace } from '../core/pace.ts'
import { coinArc } from '../shop/trade.ts'
import { openCoffee, openHoney, openJar, openMatcha, openMenu, needs, type Drink } from './drink.ts'
import { prepare } from './counter.ts'
import { brewReady, JAR, known, lacks, MENU, MENUS, type MenuId } from './menu/recipes.ts'
import { wish } from './menu/wishes.ts'
import { orderOf, PAIRS, partners, type Pair } from './regulars.ts'
import { isOdd, ORDERS, priceOf, type Order } from './orders.ts'
import { helpSheet, helpTick, share } from './help.ts'
import { BAKES, costOf, openStand, plate, setupPastry, show, takeBake, type Bake } from './pastry.ts'
import { LATE, late, lateOrder } from './late.ts'
import { EATEN, fresh, MORE } from './lines.ts'
import { leadTick, setupLead } from './lead.ts'
import { leads } from '../core/leads.ts'
import { askOf, CSS as TILES, keyOf, nameOf, remember, tiles, type Ask, type Tile } from './page.ts'
import { C, h } from './state.ts'
import { lengthOf } from './film/cut.ts'
import { lightWindow } from './window.ts'
/** The old tearoom as a business: the lease, the tins, the sign on the door, and whoever sits down outside. Nobody is ever cross and nobody ever waits against a clock. */
export const LEASE = 120, ROOM = 45
export interface Guest { b: Body; o: Order; t: number; phase: 'come' | 'wait' | 'sip'; table: Table; seat: Seat; it: Interactable; cup: THREE.Object3D | null; next: number; plate?: THREE.Object3D; eat?: Bake; stay: number; said: number; away: number; /** has something to say about there being nothing to eat */ hungry?: number; /** their cup was made by your own paw, just now: only over such a one is anything told */ byHand?: boolean; /** how they asked today */ line?: string }
const guests: Guest[] = [], lastSeen: Record<string, number> = {}; let next = 3, making = false, alone = 0
export const cafeGuests = () => guests
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)], v = new THREE.Vector3()
export const hasFor = (o: Order) => has(o)
const has = (o: Order) => o.menu === 'coldbrew' ? C.brew.cups > 0 : (o.kind === 'milk' || (o.kind === 'matcha' ? C.tea : C.beans) > 0) && (!o.milk || C.milk > 0)
export const use = (kind: Order['kind'], milk: boolean, menu?: MenuId) => { if (menu === 'coldbrew') { C.brew.cups = Math.max(0, C.brew.cups - 1); return } if (kind === 'milk') { C.milk = Math.max(0, C.milk - 1); return } if (kind === 'matcha') C.tea = Math.max(0, C.tea - 1); else C.beans = Math.max(0, C.beans - 1); if (milk) C.milk = Math.max(0, C.milk - 1) }
/** The first three days of trade: one at a time, and some way apart. */
const early = () => (C.days ?? 9) <= 3
const said = (g: Guest) => g.o.menu ? MENU[g.o.menu].one : g.o.kind === 'milk' ? 'hot milk with honey' : g.o.milk ? g.o.kind === 'matcha' ? 'green tea with milk' : 'coffee with milk' : g.o.kind === 'matcha' ? 'green tea' : 'black coffee'

// ---------------------------------------------------------------- the cup on their table, with your pattern in it
const lathe = (p: number[][], n = 28) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n); let china: THREE.MeshStandardMaterial | null = null, clay: THREE.MeshStandardMaterial | null = null
export function cupModel(d: Drink) {
  if (d.mixed) return glassModel(d)
  const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o }, bowl = d.kind === 'matcha' && !d.art, tiny = d.kind === 'coffee' && !d.art, R = bowl ? 0.092 : tiny ? 0.052 : 0.08, H = R * (bowl ? 0.95 : 1.05)
  china ??= new THREE.MeshStandardMaterial({ color: '#f8efdd', emissive: '#3a2a18', emissiveIntensity: 0.55, roughness: 0.3, side: THREE.DoubleSide }); clay ??= new THREE.MeshStandardMaterial({ color: '#e2d3b6', roughness: 0.45, side: THREE.DoubleSide }); const m = bowl ? clay : china, base = bowl ? 0 : 0.008
  add(lathe([[R * 0.45, base], [R * 0.5, base + H * 0.08], [R * 0.86, base + H * 0.42], [R * 1.03, base + H], [R * 0.97, base + H], [R * 0.8, base + H * 0.44], [0.001, base + H * 0.14]]), m)
  if (!bowl) { add(lathe([[0.001, 0.004], [R * 0.9, 0.004], [R * 1.75, 0.018], [R * 1.75, 0.023], [R * 0.9, 0.01], [0.001, 0.009]]), m); const ear = add(new THREE.TorusGeometry(H * 0.3, R * 0.10, 8, 18, 4.2), m); ear.position.set(R * 0.98, base + H * 0.58, 0); ear.rotation.z = -2.1 }
  const top = new THREE.CircleGeometry(R * 0.93, 32).rotateX(-Math.PI / 2), mm = new THREE.MeshStandardMaterial({ roughness: 0.42, color: bowl ? '#a9c26a' : '#8a4f24' }); if (d.art) { const uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * 0.92, 0.5 + (uv.getY(i) - 0.5) * 0.92); const tx = new THREE.TextureLoader().load(d.art.img); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; mm.map = mm.emissiveMap = tx; mm.color.set('#fff6ea'); /* milk stays milk under a parasol, where the sky is all the light there is */ mm.emissive.set('#ffdcae'); mm.emissiveIntensity = 0.22 } const lid = add(top, mm); lid.position.y = base + H * 0.86; lid.castShadow = false; return g
}
/** A drink in its glass, as small as it stands on the table: two colours that run into each other, and ice. */
function glassModel(d: Drink) {
  const x = d.mixed!, k = d.menu ? MENU[d.menu].glass : 'tall', R = k === 'tall' ? 0.038 : k === 'short' ? 0.036 : 0.044, H = k === 'tall' ? 0.135 : k === 'short' ? 0.07 : 0.085, F = 0.008, T = H * 0.84, g = new THREE.Group(), add = (geo: THREE.BufferGeometry, m: THREE.Material, y = 0) => { const o = new THREE.Mesh(geo, m); o.position.y = y; g.add(o); return o }, a = new THREE.Color(x.low), b = new THREE.Color(x.high)
  const body = lathe([[0.001, F], [R * 0.8, F], [R * 0.86, F + T * 0.3], [R * 0.9, F + T * 0.55], [R * 0.93, F + T * 0.68], [R * 0.97, F + T]]), p = body.attributes.position, col = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { q.copy(a).lerp(b, THREE.MathUtils.smoothstep(p.getY(i), F + T * 0.52, F + T * 0.72)); col.set([q.r, q.g, q.b], i * 3) } body.setAttribute('color', new THREE.BufferAttribute(col, 3)); add(body, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, side: THREE.DoubleSide })).castShadow = true
  add(new THREE.CircleGeometry(R * 0.96, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: x.high, roughness: 0.3 }), F + T); const clear = new THREE.MeshStandardMaterial({ color: '#eef4f2', roughness: 0.08, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }); add(lathe([[0.001, 0.001], [R * 0.84, 0.001], [R * 0.88, H * 0.3], [R * 1.04, H * 1.02], [R * 1.0, H * 1.03]]), clear)
  if (x.ice) { const m = new THREE.MeshStandardMaterial({ color: '#f1ece2', roughness: 0.15, transparent: true, opacity: 0.8 }); for (let i = 0; i < 3; i++) { const o = add(new THREE.BoxGeometry(R * 0.72, R * 0.72, R * 0.72), m, F + T + R * 0.06); o.position.x = Math.cos(i * 2.2) * R * 0.42; o.position.z = Math.sin(i * 2.2) * R * 0.42; o.rotation.set(0.3 * i, i * 1.3, 0.25) } } return g
}
const bin = (o: THREE.Object3D) => { o.removeFromParent(); o.traverse(q => { if (q instanceof THREE.Mesh) { q.geometry.dispose(); const m = q.material as THREE.MeshStandardMaterial; if (m !== china && m !== clay) { m.map?.dispose(); m.dispose() } } }) }

// ---------------------------------------------------------------- guests
const free = () => tearoom.tables.flatMap(table => table.seats.map(seat => ({ table, seat }))).filter(s => !guests.some(g => g.seat === s.seat))
const head = (b: Body) => () => v.copy(b.pos).setY(b.pos.y + (b.dest.seat ?? 0) + (b.rig?.height ?? 1.1) + 0.05)
let ear: ((who: string, t: string) => void) | null = null
/** For the tests: every line that is said here. */
export const heard = (f: typeof ear) => { ear = f }
const say = (ctx: Ctx, g: Guest, t0: string, sec = 0, t = thursday(ctx.clock.day, t0)) => (ear?.(g.b.v.id, t), bubble(ctx, g.b.v.id, head(g.b), t, sec))
/** Why that neighbour cannot come just now, in words; null if they can. */
export function whyNot(ctx: Ctx, who: string): string | null {
  const b = bodies.find(b => b.v.id === who); if (!b || !ORDERS[who]) return 'Nobody of that name goes out for coffee.'; const n = person(who).met ? b.v.name : 'They'; if (guests.some(g => g.b === b)) return `${n}: sitting outside already.`
  if (C.help?.id === who) return `${n}: on the other side of the counter.`; if (late(ctx) && !LATE[who]) return `${n}: in bed at this hour.`; if (!free().length) return 'Every chair is taken.'
  return b.busy ? `${n}: ${b.busy === 'talk' ? 'in the middle of a talk' : b.busy === 'shop' ? 'at the market stall' : 'out with you'}, and on the way after that.` : null
}
/** Asked for by name while they were busy: they come as soon as they are not. */
let awaited: { who: string; t: number; now: boolean }[] = []
/** Somebody comes for a cup. `who` asks a particular neighbour, `now` has them just round the corner. */
export function welcome(ctx: Ctx, who?: string, now = false) {
  if (who) { awaited = awaited.filter(a => a.who !== who); if (whyNot(ctx, who)) { const b = bodies.find(b => b.v.id === who); if (b?.busy && ORDERS[who] && C.help?.id !== who && !guests.some(g => g.b === b)) awaited.push({ who, t: 300, now }); return false } }
  const seats = free(); if (!seats.length) return false; const T = ctx.clock.day + ctx.clock.hour / 24, D = tearoom.terrace
  const near = (b: Body) => Math.hypot(b.pos.x - D.x, b.pos.z - D.z), can = bodies.filter(b => !b.busy && b.v.id !== C.help?.id && ORDERS[b.v.id] && (!late(ctx) || LATE[b.v.id]) && (who ? b.v.id === who : T - (lastSeen[b.v.id] ?? -9) > (late(ctx) ? 0.12 : 0.45) && (b.inside ? !!HOMES[b.v.id] && (ctx.clock.hour > 7.5 && ctx.clock.hour < 20 || late(ctx)) : near(b) < 75))); if (!can.length) return false
  // somebody already sitting may have somebody to settle a thing with
  let s = pick(seats), b: Body | undefined; if (!who) for (const g of guests) { const free = seats.find(q => q.table === g.table); if (!free || b) continue; for (const p of partners(g.b.v.id)) { const q = p.news || Math.random() < 0.5 ? bodies.find(q => q.v.id === p.who && can.includes(q)) : undefined; if (q) { b = q; s = free; break } } }
  b ??= can.sort((a, q) => (lastSeen[a.v.id] ?? -9) - (lastSeen[q.v.id] ?? -9) + (near(a) - near(q)) * 0.004)[Math.floor(Math.random() * Math.min(3, can.length))]; const o = late(ctx) ? lateOrder(b.v.id) : wish(b.v.id, orderOf(b.v.id), m => !lacks(m, ctx.clock.day, ctx.clock.hour)); if (who) { const g = guests.find(g => partners(g.b.v.id).some(p => p.who === who) && seats.some(q => q.table === g.table)); if (g) s = seats.find(q => q.table === g.table)! } lastSeen[b.v.id] = T
  if (b.inside && HOMES[b.v.id]) b.pos.set(HOMES[b.v.id].x, 0, HOMES[b.v.id].z); if (now) b.pos.set(D.x + 4 + guests.length, 0, D.z - 6); b.pos.y = ctx.spaces.world.groundAt(b.pos.x, b.pos.z, 50)
  const ground = ctx.spaces.world.groundAt(s.seat.x, s.seat.z, s.seat.y + 0.2), g: Guest = { b, o, t: 0, phase: 'come', ...s, it: null!, cup: null, next: 0, stay: 0, said: -99, away: 0 }
  b.busy = 'cafe'; b.look = null; send(b, { x: s.seat.x, z: s.seat.z, yaw: s.seat.yaw, seat: Math.max(0.05, s.seat.y - ground) })
  g.it = { space: 'world', position: new THREE.Vector3(s.seat.x, s.table.y, s.seat.z), radius: 2.4, priority: 3, prompt: () => g.phase !== 'wait' || making ? null : has(g.o) ? `Make ${person(b.v.id).met ? b.v.name + '’s' : 'their'} ${g.o.menu ? MENU[g.o.menu].name.toLowerCase() : said(g)}` : `Fill the ${g.o.kind === 'milk' || (g.o.kind === 'matcha' ? C.tea : C.beans) > 0 ? 'milk jar' : g.o.kind === 'matcha' ? 'tea tin' : 'coffee tin'}`, interact: () => { if (has(g.o)) void serve(ctx, g); else openBack(ctx) } }
  ctx.interactables.add(g.it); guests.push(g); return true
}
/** Asks once in their own words, new for a week; after that, what they are waiting for is simply shown. */
const order = (ctx: Ctx, g: Guest) => { const first = g.line === undefined, n = C.guests[g.b.v.id] ?? 0; g.said = g.t; if (first) g.line = g.o.news ? g.o.ask[0] : fresh(ctx, [...(n > 2 && g.o.usual ? [g.o.usual] : []), ...g.o.ask, ...(g.o.kind === 'milk' ? [] : MORE[g.b.v.id].ask)]) ?? ''; const t = first && g.line || `*${said(g)}*`; say(ctx, g, t, first ? 7 : 4); return t }
async function serve(ctx: Ctx, g: Guest) {
  making = true; if (g.line === undefined) order(ctx, g); const want = { who: person(g.b.v.id).met ? g.b.v.name : 'For the table outside', say: g.line ? `${g.line} (${said(g)})` : `${said(g)[0].toUpperCase()}${said(g).slice(1)}.`, milk: g.o.milk }; hush(g.b.v.id)
  let d: Drink | null = null; try { d = await (g.o.menu ? (x: Ctx, w: typeof want) => openMenu(x, g.o.menu!, w) : g.o.kind === 'milk' ? openHoney : g.o.kind === 'matcha' ? openMatcha : openCoffee)(ctx, want) } finally { making = false }; if (d) remember(d); if (d && guests.includes(g)) { hand(ctx, g, d); void firstSip(ctx, g) } else if (d) { use(d.kind, d.menu ? MENU[d.menu].milk : !!d.art, d.menu); void ctx.player.act('eat'); ctx.ui.toast(`${person(g.b.v.id).met ? g.b.v.name : 'They'} had to go in the meantime. You drank it yourself.`, { kind: 'info' }) }
}
/** Their face at the first mouthful: a second and a half from across the table, less often once it is known. Moving, or any key, ends it. */
async function firstSip(ctx: Ctx, g: Guest) {
  const n = C.seen.sip ?? 0, T = lengthOf(1.7, n); C.seen.sip = n + 1; if (!T || ctx.space.id !== 'world' || ctx.ui.openPanel) return; const y = g.seat.yaw, hgt = g.b.rig?.height ?? 1.1, sit = g.b.dest.seat ?? 0, P = g.b.pos, fx = Math.sin(y), fz = Math.cos(y), me = ctx.player.position, /* the side they are looking to anyway, which is where you stand */ s = (me.x - P.x) * fz - (me.z - P.z) * fx >= 0 ? 1 : -1, face = new THREE.Vector3(P.x, P.y + sit + hgt * 0.56, P.z)
  const eye = new THREE.Vector3(P.x + fx * 1.2 + fz * 1.2 * s, face.y + 0.08, P.z + fz * 1.2 - fx * 1.2 * s), html = document.documentElement, was = g.b.look; ctx.cam.focus({ position: eye, target: face, fov: 30, soft: 1 }); g.b.look = eye; html.classList.add('cafe-sip'); /* you are out of the picture; the camera decides `visible` itself, so by layers */ const mine: [THREE.Object3D, number][] = []; ctx.player.object.traverse(o => { mine.push([o, o.layers.mask]); o.layers.mask = 0 }); void g.b.rig?.act('eat'); ctx.audio.play('sip', { at: g.b.pos })
  /* up from the table to the mouth, a tilt, and down again */ const cup = g.cup, at = cup?.position.clone(), tip = cup?.rotation.clone(), t0 = performance.now(); let going = true; const dx = fx + fz * 0.9 * s, dz = fz - fx * 0.9 * s, dl = Math.hypot(dx, dz), lift = () => { if (!cup || !at || !tip || !cup.parent) return; const k = (performance.now() - t0) / 1000 / T, u = going ? THREE.MathUtils.smoothstep(k, 0.1, 0.42) * (1 - THREE.MathUtils.smoothstep(k, 0.72, 1)) : 0; cup.position.set(at.x, at.y, at.z).lerp(new THREE.Vector3(P.x + dx / dl * hgt * 0.42, face.y - hgt * 0.35, P.z + dz / dl * hgt * 0.42), u); cup.rotation.set(tip.x - dz / dl * 0.5 * u, tip.y, tip.z + dx / dl * 0.5 * u); if (going) requestAnimationFrame(lift) }; lift();
  let over = () => {}; const end = new Promise<void>(r => { over = r }); addEventListener('keydown', over, { once: true }); addEventListener('pointerdown', over, { once: true }); setTimeout(over, T * 1000); await end; going = false; lift(); g.b.look = was; html.classList.remove('cafe-sip'); for (const [o, m] of mine) o.layers.mask = m; removeEventListener('keydown', over); removeEventListener('pointerdown', over); if (!ctx.ui.openPanel) ctx.cam.focus(null)
}
/** What was done well in a cup made by hand, what it is worth, and what a guest says about it. The most striking one last. */
function careOf(d: Drink) {
  const l: { name: string; worth: number; say: string[] }[] = [], s = d.shot?.own !== false && d.shot?.shot, m = d.milk?.own !== false && d.milk?.milk, pat = d.art?.own !== false && d.art && /heart|tulip|fern|swan/i.exec(d.art.name)?.[0].toLowerCase()
  if (s && s.out > 12 && Math.abs(s.balance) < 0.25 && s.channel < 0.4) l.push({ name: 'a sweet shot', worth: 2, say: ['Sweet right to the bottom. You stopped the lever in time.', 'No sugar, thank you. It has seen to that itself.'] })
  if (m && m.temp > 50 && m.temp <= 72 && m.gloss > 0.8) l.push({ name: 'the silky milk', worth: 3, say: ['Not one bubble in it. You let go of the steam at the right moment.', 'This milk is smoother than most of my conversations.', 'It goes down like a warm scarf. That was good steaming.'] })
  if (pat) l.push({ name: `the ${pat}`, worth: 4, say: pat === 'swan' ? ['A swan. I shall drink round it for as long as I can.', 'I came for coffee and got a bird. I am paying for both.'] : [`A ${pat}. You did that with a jug? Keep the change.`, `I will start on the side without the ${pat}.`, `Somebody took trouble over this ${pat}. One can taste trouble.`] })
  return l
}
/** Puts the cup in front of them. */
export function hand(ctx: Ctx, g: Guest, d: Drink, by: 'hand' | 'press' | 'help' = 'hand') {
  const helped = by === 'help', own = g.byHand = by === 'hand' && ![d.shot, d.milk, d.art].every(q => !q || q.own === false) || by === 'hand' && !d.shot && !d.milk && !d.art, care = own && !isOdd(d) ? careOf(d) : [];
  const milky = d.menu ? MENU[d.menu].milk : !!d.art; use(d.kind, milky, d.menu); const p0 = priceOf({ kind: d.kind, milk: milky, menu: d.menu }), eat = C.eaten < 2 || Math.random() < 0.7 ? takeBake() : null, p1 = p0 + (eat ? costOf(eat) : 0), p = helped ? share(p1) : p1, id = g.b.v.id, n = C.guests[id] = (C.guests[id] ?? 0) + 1; C.served++; const day = Math.floor(ctx.clock.day); if (C.day !== day) { C.day = day; C.taken = 0; if (C.days !== undefined) C.days++ } C.taken += p; ctx.inventory.petals += p
  const o = g.cup = cupModel(d), q = 0.36; o.position.set(g.table.x + (g.seat.x - g.table.x) * q, g.table.top, g.table.z + (g.seat.z - g.table.z) * q); o.rotation.y = g.seat.yaw + Math.PI; if (eat) { const pl = plate(eat), sx = Math.cos(o.rotation.y) * 0.21, sz = -Math.sin(o.rotation.y) * 0.21; pl.position.set(g.table.x + (g.seat.x - g.table.x) * 0.26 + sx, g.table.top, g.table.z + (g.seat.z - g.table.z) * 0.26 + sz); pl.rotation.y = o.rotation.y; ctx.spaces.world.scene.add(pl); g.plate = pl; g.eat = eat; C.eaten++; ctx.ui.toast(`${person(id).met ? g.b.v.name : 'They'} took ${BAKES[eat].one}, for ${costOf(eat)}.`, { kind: 'good' }) } ctx.spaces.world.scene.add(o); coinArc(ctx, v.set(g.table.x, g.table.top + 0.2, g.table.z).clone(), p); ctx.audio.play('set')
  /* a press is paid its plain price; what the paw did well is worth something on top, every time, and they say for what */ if (care.length) { const t = care.reduce((n, q) => n + q.worth, 0), l = care.map(q => q.name); C.tips++; C.taken += t; ctx.inventory.petals += t; ctx.ui.toast(`${person(id).met ? g.b.v.name : 'They'} paid ${p0}, and ${t} more for ${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]}.`, { kind: 'good' }) }
  g.phase = 'sip'; g.t = 0; g.next = 5; g.stay = 55 + Math.random() * 40; warm(id, n === 1 ? 2 : own && g.o.news ? 3 : 0.7); if (own && g.o.news && !C.told.includes(g.o.news)) C.told.push(g.o.news); { const M = g.o.kind === 'milk' ? [] : MORE[id].ok, t = !own ? fresh(ctx, [...ORDERS[id].ok, ...M]) : g.o.news ? g.o.ok[0] : (isOdd(d) ? fresh(ctx, [g.o.odd]) : null) ?? (care.length ? fresh(ctx, care.at(-1)!.say) ?? fresh(ctx, care[0].say) : null) ?? fresh(ctx, d.art ? n % 2 ? [g.o.art, ...M, ...g.o.ok] : [...g.o.ok, ...M] : [...g.o.ok, ...M]); if (t) say(ctx, g, t, 6) } g.b.rig?.mood(d.kind === 'milk' ? 'sleepy' : isOdd(d) ? 'surprised' : 'happy'); ctx.save.write()
  // the second one finds out that there is nothing to eat, and says so; nobody else does
  g.hungry = !C.baked && !eat && C.served === 2 ? 1 : 0
}
function leave(ctx: Ctx, g: Guest, t = '') { if (t) say(ctx, g, t, 4); ctx.interactables.delete(g.it); if (g.cup) bin(g.cup); if (g.plate) { g.plate.removeFromParent(); g.plate.traverse(q => (q as THREE.Mesh).geometry?.dispose()) } guests.splice(guests.indexOf(g), 1); g.b.rig?.mood('neutral'); if (g.b.busy === 'cafe') release(ctx, g.b) }

// ---------------------------------------------------------------- the notice on the door, and the back of the counter
const CSS = `@media (pointer:coarse){.tr .btn{min-height:50px}}.tr{display:flex;flex-direction:column;gap:14px;font-size:var(--t-l,18px);line-height:1.35}.tr p{margin:0;max-width:36em}.cafe-sip #ui,.cafe-sip #ui *{visibility:hidden!important}.tr .slate{border-top:0!important;margin-top:-14px}.tr .tins,.tr .slate{display:grid;grid-template-columns:1fr auto;gap:10px 14px;align-items:center;padding:14px 0;border-block:1px solid color-mix(in srgb,var(--ink) 16%,transparent)}.tr .tins small,.tr .slate small{display:block;color:var(--ink-soft);font-size:.86em}.tr .hand{display:flex;gap:14px;align-items:center;justify-content:space-between}.tr .hand small,.tr .note small{display:block;color:var(--ink-soft);font-size:.86em}.tr .hand .btn{flex:none}.tr .hand .acts{flex:none;max-width:52%}.tr .pair{display:flex;flex-direction:column;gap:8px;align-items:stretch}.tr .yet{display:flex;flex-direction:column;gap:6px}.tr .soft{color:var(--ink-soft)}.tr .note{background:#f6ecd6;color:#33271d;padding:14px 18px;rotate:-.5deg;box-shadow:0 6px 14px -8px #0008}.tr .note small{color:#6d5a48;margin:4px 0 10px}
.tr .acts{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end;margin-top:4px}`
let styled = false; export const sheet = () => { if (!styled) { const s = h('style'); s.textContent = CSS + TILES; document.head.append(s); styled = true } return h('div', 'tr') }
const button = (ctx: Ctx, t: string, f: () => void, cls = '', off = false) => { const b = h('button', 'btn ' + cls, t); b.disabled = off; b.onclick = () => { ctx.audio.play('ui-click'); f() }; return b }
type Tin = 'beans' | 'tea' | 'milk'
/** What fills a tin, and how many cups of it one makes; and what a sack costs from the cart. */
export const FILL: Record<Tin, { name: string; from: [string, number][]; hint: string; sack: number }> = {
  beans: { name: 'Coffee', from: [['coffee-cherry', 2], ['perfect-coffee-cherry', 4]], hint: 'Coffee cherries, roasted out the back.', sack: 32 }, tea: { name: 'Green tea', from: [['tea-leaves', 2], ['perfect-tea-leaves', 4]], hint: 'Tea leaves from the Terraces, ground fine.', sack: 28 },
  milk: { name: 'Milk', from: [['oats', 2], ['hazelnut', 2], ['perfect-oats', 4], ['perfect-hazelnut', 4]], hint: 'Oats or hazelnuts, soaked and pressed.', sack: 12 },
}
/** Takes everything of that kind out of the bag and into the tin. */
export function fill(ctx: Ctx, t: Tin) { let n = 0; for (const [id, k] of FILL[t].from) { if (!ctx.items.has(id)) continue; const c = ctx.inventory.count(id); if (c && ctx.inventory.remove(id, c)) n += c * k } C[t] += n; if (n) ctx.audio.play('place'); return n }
const sayCups = (n: number) => n ? `${n} cup${n === 1 ? '' : 's'}` : 'empty'
/** Why there is no guest, how long it takes, and what to do until then. Nothing while the sign says closed. */
const nobody = (ctx: Ctx) => {
  if (!C.leased || !C.open) return null; const H = ctx.clock.hour
  if (H <= 7) return 'Nobody comes before seven. There is time to fill the tins, or to bake something for the stand.'
  if (guests.some(g => g.phase === 'come')) return 'Somebody is on the way, and is here within a minute. Wait for them on the terrace.'
  if (guests.length) return 'Everybody has a cup. The next guest takes about a minute, as long as you stay by the terrace.'
  return 'Nobody yet. It takes about a minute, as long as you stay by the terrace. Until then, bake something for the stand, or make yourself a coffee.'
}
/** Something waits to be told, by them or between the two at that table. */
const talky = (g: Guest) => !!g.o.news || PAIRS.some(p => !C.told.includes('pair:' + p.id) && p.two.includes(g.b.v.id) && p.when() && guests.some(q => q !== g && q.table === g.table && p.two.includes(q.b.v.id)))
export function openBack(ctx: Ctx) {
  { const o = guests.find(g => g.phase === 'wait')?.o; prepare(ctx, o ? needs(o.kind, o.milk, o.menu) : needs('coffee', true)) }
  const e = sheet(), draw = () => {
    const tins = h('div', 'tins'); for (const t of ['beans', 'tea', 'milk'] as Tin[]) {
      const f = FILL[t], bag = f.from.reduce((n, [id, k]) => n + (ctx.items.has(id) ? ctx.inventory.count(id) * k : 0), 0), l = h('div'); l.append(h('b', '', `${f.name}: ${sayCups(C[t])}`), h('small', '', f.hint)); tins.append(l, bag ? button(ctx, `Add ${bag} from your bag`, () => { fill(ctx, t); draw() }) : button(ctx, `Buy 8 cups, ${f.sack} petals`, () => { ctx.inventory.petals -= f.sack; C[t] += 8; ctx.audio.play('coin'); draw() }, '', ctx.inventory.petals < f.sack)) }
    const acts = h('div', 'acts'), slate = h('div', 'slate'), drunk = (d: Drink, milk: boolean) => { use(d.kind, milk, d.menu); void ctx.player.act('eat'); ctx.ui.toast(d.art || d.mixed ? `${(d.mixed ?? d.art)!.name}, and you drank it yourself.` : (d.tea?.note ?? d.shot?.note ?? 'All yours.'), { kind: 'info' }); ctx.save.write() }
    /* by hand, for yourself */ const make = (o: Ask) => { void (async () => { ctx.ui.close('tearoom'); const d = await (o.menu ? openMenu(ctx, o.menu) : o.kind === 'milk' ? openHoney(ctx) : o.kind === 'matcha' ? openMatcha(ctx, C.milk ? null : { milk: false }) : openCoffee(ctx, o.milk ? null : { milk: false })); if (!d) { if (!ctx.ui.openPanel) openBack(ctx); return } remember(d); drunk(d, d.menu ? MENU[d.menu].milk : !!d.art) })() }
    /* what stands in the way, in two words and in a sentence */ const short = (o: Ask): [string, string] | null => o.menu && !known(o.menu) || o.menu === 'coldbrew' ? lacks(o.menu, ctx.clock.day, ctx.clock.hour) ? [C.brew.cups ? 'wants the morning' : 'wants the cold jar', lacks(o.menu, ctx.clock.day, ctx.clock.hour)!] : null : o.kind === 'coffee' && !C.beans ? ['wants coffee', 'The coffee tin is empty. It is filled below.'] : o.kind === 'matcha' && !C.tea ? ['wants green tea', 'The tea tin is empty. It is filled below.'] : (o.kind === 'milk' || o.milk) && !C.milk ? ['wants milk', 'The milk jar is empty. It is filled below.'] : null
    const ABOUT: Record<string, string> = { 'coffee+': 'One coffee, hot milk, and whatever your paw draws on it.', coffee: 'One coffee, as the machine gives it. Small, and not to be argued with.', matcha: 'Green tea, whisked. With milk, if you decide so on the way.', 'milk+': 'Hot milk, with honey drawn on it. For people who ought to be asleep.' }, all: Ask[] = [{ kind: 'coffee', milk: true }, { kind: 'coffee', milk: false }, { kind: 'matcha', milk: false }, { kind: 'milk', milk: true }, ...MENUS.filter(known).map(id => ({ kind: MENU[id].tea ? 'matcha' as const : 'coffee' as const, milk: MENU[id].milk, menu: id }))]
    const tile = (o: Ask): Tile => { const no = short(o); return { o, under: no ? no[0] : `sells for ${priceOf(o)}`, tell: no ? no[1] : o.menu ? MENU[o.menu].about : ABOUT[keyOf(o)], go: () => make(o), off: !!no } }, can = all.filter(o => !short(o)).map(tile), cannot = all.filter(short).map(tile)
    const re = Object.values(C.same).filter(s => !short(askOf(s))).sort((a, b) => b.n - a.n).slice(0, 4), again: Tile[] = re.map(s => ({ o: askOf(s), under: 'for yourself', tell: `${(s.mixed ?? s.art)?.name ?? nameOf(askOf(s))}, as you made it last time.`, label: `The same again: ${nameOf(askOf(s))}, for yourself`, own: s.art?.img, go: () => { ctx.ui.close('tearoom'); ctx.audio.play('set'); C.same[keyOf(askOf(s))].n++; drunk(s.art || s.mixed ? s : { kind: s.kind }, askOf(s).milk) } }))
    const later = MENUS.filter(id => !known(id)).sort((a, b) => MENU[a].after - MENU[b].after).slice(0, 2), notYet = h('div', 'yet'); for (const id of later) { const l = h('p'); l.append(h('b', '', MENU[id].name), ' ', h('span', 'soft', lacks(id, ctx.clock.day, ctx.clock.hour)!)); notYet.append(l) }
    { const l = h('div'), ready = brewReady(ctx.clock.day, ctx.clock.hour), n = C.brew.cups; l.append(h('b', '', 'The cold jar'), h('small', '', n ? ready ? `Ready: ${sayCups(n)}.` : 'Steeping. It is ready in the morning.' : `${JAR.beans} cups of coffee and cold water make ${JAR.cups}, by the morning.`)); slate.append(l, button(ctx, 'Fill it', () => { void (async () => { ctx.ui.close('tearoom'); if (await openJar(ctx)) { C.beans -= JAR.beans; C.brew = { day: Math.floor(ctx.clock.day), cups: JAR.cups }; ctx.save.write(); ctx.ui.toast('The jar is on the shelf. It is ready in the morning.', { kind: 'good' }) } if (!ctx.ui.openPanel) openBack(ctx) })() }, '', n > 0 || C.beans < JAR.beans)) }
    acts.append(button(ctx, 'Something to go with it', () => { ctx.ui.close('tearoom'); openStand(ctx, () => openBack(ctx)) }, C.served && !C.baked ? 'main' : ''))
    const sign = button(ctx, C.open ? 'Turn it to closed' : 'Turn it to open', () => { C.open = !C.open; next = 2; ctx.audio.play('set'); draw(); [...e.querySelectorAll('button')].find(b => b.textContent!.startsWith('Turn it'))?.focus() }, C.open ? '' : 'main'), top = h('div', 'hand'); if (!C.open) sign.dataset.focus = ''; top.append(h('p', '', !C.open ? 'The sign says closed. The chairs are out anyway, because they look better that way.' : C.help ? 'The sign says open, and somebody is minding the counter.' : 'The sign says open. Under it, in pencil, in Bettony\'s writing: "Stand about where they can see you, pet, and they\'ll sit down."'), sign)
    const w = guests.filter(g => g.phase === 'wait').map(g => { const l = h('div', 'hand'), no = !has(g.o); l.append(h('p', '', `${person(g.b.v.id).met ? g.b.v.name : 'Somebody'} is waiting outside: ${g.line || `${said(g)}, please.`} ${no ? 'A tin is empty. Fill it below first.' : 'Make it here, at the counter.'}${!no && C.same[keyOf(g.o)] && talky(g) ? ' There is something they would like to say over it. That wants a cup made by hand.' : ''}`), ((): HTMLElement => { const p = h('div', 'pair'), b = button(ctx, 'Make it now', () => { ctx.ui.close('tearoom'); void serve(ctx, g) }, C.open ? 'main' : '', no), s = C.same[keyOf(g.o)]; if (!no) b.dataset.focus = ''; p.append(b); if (s && !no) p.append(button(ctx, 'The same again', () => { ctx.ui.close('tearoom'); if (!guests.includes(g)) return; hush(g.b.v.id); s.n++; hand(ctx, g, { menu: s.menu, kind: s.kind, art: s.art, mixed: s.mixed }, 'press') })); return p })()); return l }), quietly = w.length ? null : nobody(ctx); if (quietly) w.push(h('div', 'hand')), w[0].append(h('p', '', quietly)); if (C.open && !w.some(l => l.querySelector('[data-focus]')) && can[0]) can[0].focus = true; e.replaceChildren(...(C.open ? [] : [top]), ...w, ...(again.length ? [tiles(ctx, 'The same again', 'One press. Your paws know the way.', again)] : []), ...(can.length ? [tiles(ctx, 'You can make now', 'By hand, for yourself.', can)] : []), ...(cannot.length ? [tiles(ctx, 'Something is missing', `Wanted: ${[...new Set(cannot.map(t => t.under.replace('wants ', '')))].join(', ')}.${C.beans && C.tea && C.milk ? '' : ' The tins are below.'}`, cannot)] : []), ...(later.length ? [notYet] : []), tins, slate, ...helpSheet(ctx, (t, f, cls) => button(ctx, t, f, cls), draw), ...(C.open ? [top] : []), ...(C.served ? [h('p', '', `${C.served} cup${C.served === 1 ? '' : 's'} carried out so far${C.day === Math.floor(ctx.clock.day) && C.taken ? `, and ${C.taken} petals today` : ''}.`)] : []), acts)
  }; draw(); const d = tearoom.door; ctx.cam.focus({ position: new THREE.Vector3(d.x - 1.2, d.y + 2.7, d.z - 9.6), target: new THREE.Vector3(d.x - 4.6, d.y + 1.2, d.z), fov: 46 }); ctx.ui.open({ id: 'tearoom', title: 'The tearoom', element: e, width: 'narrow', onClose: () => ctx.cam.focus(null) })
}
export function lease(ctx: Ctx, reveal = true) { if (C.leased) return; C.leased = true; C.days = 0; C.beans += 6; C.tea += 6; C.milk += 8; tearoom.setOpen(true, reveal); show() }
function openNotice(ctx: Ctx) {
  C.notice = true; leads.read('cafe'); ctx.save.write()
  const e = sheet(), acts = h('div', 'acts'), short = ctx.inventory.petals < LEASE; acts.append(button(ctx, 'Leave it', () => ctx.ui.close('tearoom')), button(ctx, `Take it on, ${LEASE} petals`, () => { ctx.ui.close('tearoom'); ctx.inventory.petals -= LEASE; ctx.audio.play('coin'); lease(ctx); ctx.save.write() }, 'main', short))
  e.append(h('p', '', 'TO LET. One tearoom, six chairs, one machine (green, sulks), a view of the fountain. Shut since the last Long Evening, for no reason anybody can now remember.'), h('p', '', 'There is a little coffee in the tins, and some green tea. Apply within. There is nobody within. Leave the petals on the counter.'), ...(short ? [h('p', '', `You have ${ctx.inventory.petals}. It will still be here.`)] : []), acts); ctx.ui.open({ id: 'tearoom', title: 'To let', element: e, width: 'narrow' })
}
let pane = () => {}
export function setupTearoom(ctx: Ctx) {
  pace.holds.push(() => guests.some(g => g.phase === 'wait') && ctx.space.id === 'world' && Math.hypot(ctx.player.position.x - tearoom.terrace.x, ctx.player.position.z - tearoom.terrace.z) < ROOM); pane = lightWindow(ctx); setupPastry(ctx); setupLead(ctx, LEASE, () => guests)
  const d = tearoom.door; ctx.interactables.add({ space: 'world', position: new THREE.Vector3(d.x, d.y, d.z - 0.5), radius: 2.2, priority: 2, prompt: () => making ? null : C.leased ? 'Go behind the counter' : 'Read the notice on the door', interact: () => C.leased ? openBack(ctx) : openNotice(ctx) })
}
export function restoreTearoom() { if (C.leased) tearoom.setOpen(true); show() }
/** Two people with something to say to one another, once both have a cup. */
let chat: { p: Pair; g: [Guest, Guest]; i: number; t: number } | null = null
function together(ctx: Ctx, dt: number) {
  if (chat) { if (!chat.g.every(g => guests.includes(g))) { chat = null; return } for (const g of chat.g) { g.stay = Math.max(g.stay, g.t + 12); g.next = Math.max(g.next, 3) } if ((chat.t -= dt) > 0) return; const l = chat.p.lines[chat.i++]; if (!l) { C.told.push('pair:' + chat.p.id); chat = null; ctx.save.write(); return } hush(chat.g[1 - l[0]].b.v.id); say(ctx, chat.g[l[0]], l[1], 5); chat.t = 2.6 + l[1].length * 0.045; return }
  for (const p of PAIRS) { if (C.told.includes('pair:' + p.id)) continue; const a = guests.find(g => g.b.v.id === p.two[0]), b = guests.find(g => g.b.v.id === p.two[1]); if (!a || !b || a.table !== b.table || a.phase === 'sip' && !a.byHand || b.phase === 'sip' && !b.byHand || !p.when()) continue; const P = ctx.player.position
    // whoever was served first waits for the other
    for (const g of [a, b]) if (g.phase === 'sip' && g.t < 200) g.stay = Math.max(g.stay, g.t + 15); if (a.phase === 'sip' && b.phase === 'sip' && a.t > 8 && b.t > 8 && Math.hypot(P.x - a.table.x, P.z - a.table.z) < 9) { chat = { p, g: [a, b], i: 0, t: 0 }; return } }
}
export function tearoomTick(ctx: Ctx, dt: number) {
  const D = tearoom.terrace, P = ctx.player.position, far = ctx.space.id !== 'world' || Math.hypot(P.x - D.x, P.z - D.z) > ROOM, H = ctx.clock.hour, dark = late(ctx), on = C.leased && C.open && (H > 7 && H < 21.5 || dark)
  if (dark) { const n = Math.floor(ctx.clock.day - (H < 12 ? 1 : 0)); if (C.late.day !== n) C.late = { day: n, n: 0 } }
  /* somebody is at the counter: whoever is here stays as they are until it is put away */ const talk = talking(), held = making || talk /* nobody orders into a conversation */ || ['tearoom', 'cafe', 'pastry'].includes(ctx.ui.openPanel ?? '')
  if (on && !far && !held) for (const a of [...awaited]) { if ((a.t -= dt) < 0) awaited = awaited.filter(b => b !== a); else if (!whyNot(ctx, a.who)) welcome(ctx, a.who, a.now) }
  pane(); leadTick(ctx); if (!held) helpTick(ctx, dt, far)
  if (on && !far && !held && guests.filter(g => g.phase !== 'sip').length < (early() ? 1 : 2) && (dark ? guests.length < 2 && C.late.n < 2 : guests.length < 5) && (next -= dt) < 0) { const ok = welcome(ctx); if (ok && dark) C.late.n++; next = ok ? dark || early() ? 45 + Math.random() * 30 : 14 + Math.random() * 14 : 5 }
  if (on && !far && !held && !guests.some(g => g.phase !== 'sip') && !C.served) { if ((alone += dt) > 40) { alone = -200; ctx.ui.toast('No guest yet. Give it another minute. You could bake something for the stand by the window meanwhile.', { kind: 'info' }) } } else if (guests.length) alone = 0
  if (!held) together(ctx, dt)
  for (const g of [...guests]) {
    if (g.b.busy !== 'cafe') { leave(ctx, g); continue } if (!held) g.t += dt; const b = g.b, close = Math.hypot(P.x - g.seat.x, P.z - g.seat.z)
    if (g.phase === 'come') { if (talk && b.there) continue; if (b.there && Math.hypot(b.pos.x - g.seat.x, b.pos.z - g.seat.z) < 0.6 || g.t > 75) { b.pos.set(g.seat.x, b.pos.y, g.seat.z); b.pos.y = ctx.spaces.world.groundAt(g.seat.x, g.seat.z, g.table.y + 0.3); b.path = []; b.there = true; g.phase = 'wait'; g.t = 0; if (!far) { order(ctx, g); ctx.audio.play('ting', { at: g.it.position, volume: 0.5 }); ctx.ui.toast(`${person(b.v.id).met ? b.v.name : 'Somebody'} has sat down on the terrace.`, { kind: 'info' }) } } }
    else if (g.phase === 'wait') { if (close < 7 && g.t - g.said > 34 && !saying(b.v.id) && !held) order(ctx, g); g.away = far && !held ? g.away + dt : 0; if (!held && (!C.open || g.away > 25 || !on && g.t > 40 && close > 6)) /* past closing, but nobody is sent home from under your nose */ leave(ctx, g, far ? '' : fresh(ctx, ['Another day, then.', 'I shall come back. It is no trouble.', 'You are busy. That is a good sign.']) ?? '') }
    else if (!held) { if (g.hungry && g.t > 7) { hush(b.v.id); say(ctx, g, 'Is there anything to eat with it? A bun? There is a stand, over by the window, with nothing on it.', 7); g.hungry = 0 }
      if (g.eat && !chat && g.t > 14) { const t = fresh(ctx, [...BAKES[g.eat].said, ...EATEN[g.eat]]); if (t) say(ctx, g, t, 6); g.eat = undefined; const pl = g.plate!.children[1]; pl?.scale.setScalar(0.62) } if ((g.next -= dt) < 0) { g.next = 8 + Math.random() * 6; void b.rig?.act('eat') } if (g.t > g.stay) leave(ctx, g, fresh(ctx, g.o.kind === 'milk' ? LATE[b.v.id].bye : [g.o.bye, ...MORE[b.v.id].bye]) ?? '') }
  }
}
