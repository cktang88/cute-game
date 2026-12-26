/**
 * Elderwood: Hobday, who drew the map, and the lead that goes with him. The words are in people/hobday.ts, the plan in docs/refs/almanac.md.
 * Ours here: three signposts along the way in, his camp, the map on its board (it fills in as you tell him what you saw), and one moss-back asleep on the city road.
 * The doors and the Root Loom are explore's: 'el-d1' and 'sign-seed' are the doors, 'p-rootloom' the loom's steps, 'work-loom' its end. Nothing here is said or sent before the land is open.
 */
import * as THREE from 'three'
import type { Ctx, CritterRig } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { leads, type Spot, type Step } from '../core/leads.ts'
import { createMossback, type Mossback } from '../critters/index.ts'
import { Batch, Place } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { found, state as explored } from '../explore/state.ts'
import { seamList } from '../gather/seams.ts'
import { registerLandNote } from '../ui/landpage.ts'
import { registerNights, registerPerson } from '../ui/registry.ts'
import { heightAt, rng } from '../world/layout.ts'
import { clearGround } from '../world/flora/api.ts'
import { OPEN, WIDE } from '../world/lands.ts'
import { site } from '../world/wide/plan.ts'
import { body, type Body, release } from './folk.ts'
import { decode, GEM_INFO, GEMS, type Gem } from './jewelry/spec.ts'
import { queue, sent } from './leads.ts'
import { BOX } from './opening.ts'
import { bit, fade, wait } from './pell.ts'
import { BOXED, BYE, DAYS, DONE, FOUND, GIVEN, HOBDAY, LETTER, MEET, MEET_AFTER, NETTLE_TOLD, NEXT, type Next, PAGE, SABLE_MAP, SIGNS, SLIP, WHITES, type White } from './people/hobday.ts'
import type { Villager } from './people/types.ts'
import { did, rolling, S } from './state.ts'
import { LEFT, news, speak, talking, tete } from './talk.ts'

/** The road there is open. Until then nobody sends you, and nobody mentions him. */
const open = () => WIDE && OPEN.has('elderwood')
type Rig = CritterRig & { sit?(on: boolean): void }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), has = (k: string) => S.did.includes(k), T = explored.tally
const woke = () => found.has('work-loom'), CAMP = site('elder-map'), HILL = { x: -389, z: -146 }
const SITE: Record<White, string> = { face: 'elder-face', hills: 'elder-backs', loom: 'elder-loom' }, KEYS = Object.keys(SITE) as White[]
/** 0 not seen, 1 stood in it, 2 and 3 told him, one way or the other */
const seen = (k: White) => T['hb-' + k] ?? 0, drawn = () => KEYS.filter(k => seen(k) > 1).length
/** One comes to his camp from the east, along the signs. He faces that way. */
const YAW = Math.atan2(-340 - CAMP.x, -74 - CAMP.z), at = (out: number, side: number, up = 0) => V(CAMP.x + Math.sin(YAW) * out + Math.cos(YAW) * side, 0, CAMP.z + Math.cos(YAW) * out - Math.sin(YAW) * side).setY(up)
const ground = (p: THREE.Vector3, up = 0) => p.setY(heightAt(p.x, p.z) + up)
let c: Ctx, b: Body, busy = false, hill: Mossback | null = null, sheet: (() => void) | null = null, boards: (() => void) | null = null
const CHAIR = 0.36, his = () => ground(at(0, -0.85), CHAIR), hers = () => ground(at(0.1, 0.75), CHAIR)

const ROOTED = () => ['amber', 'malachite', 'jade', 'emerald'].filter(g => (GEMS as readonly string[]).includes(g))
const stone = () => ROOTED().some(g => c.inventory.count(g) > 0), jewel = () => !!explored.gems.root || c.inventory.all().some(i => !!decode(i.id)?.stones.some(s => ROOTED().includes(s)))
const seam = (): (Spot & { gem: Gem }) | null => { let q: (Spot & { gem: Gem }) | null = null, d = 1e9; const D = c.clock.day; for (const s of seamList) if (ROOTED().includes(s.gem) && D >= s.back) { const e = Math.hypot(s.x - c.player.position.x, s.z - c.player.position.z); if (e < d) { d = e; q = { x: s.x, z: s.z, r: 12, gem: s.gem as Gem } } } return q }
const straight = () => (leads.get('p-rootloom')?.steps?.() ?? [])[0]?.done ?? false
const inCity = () => found.has('el-d1') || found.has('sign-seed') || woke()
const passed = () => (T['hb-hill'] ?? 0) > 0 || inCity()

/** The loom's own steps, with the stone and the bench put in where the jewel is asked for. */
function loom(): Step[] {
  const q = seam()
  return (leads.get('p-rootloom')?.steps?.() ?? []).flatMap(s => /jewel/.test(s.text) ? [...(s.done || jewel() ? [] : [{ text: `Find ${q && /^[aeiou]/.test(q.gem) ? 'an' : 'a'} ${q ? GEM_INFO[q.gem].label.toLowerCase() : 'green stone'}`, done: stone(), at: q }, { text: 'Make a jewel with it', done: false, at: { x: BOX.x, z: BOX.z } }]), s] : [s])
}
const camp: Spot = { x: CAMP.x, z: CAMP.z }, near = (id: string, r: number): Spot => { const q = site(id); return { x: q.x, z: q.z, r } }
const person = (id: string): Spot => { const q = body(id); return q.inside ? { x: q.v.home.x, z: q.v.home.z } : { x: q.pos.x, z: q.pos.z } }
function steps(): Step[] {
  const met = has('hb-met'), late = woke()
  return [{ text: 'Follow the signs into Elderwood', done: met, at: met ? camp : trail() },
    ...(late && drawn() < 3 ? [] : KEYS.flatMap((k): Step[] => [{ text: WHITES[k].step, done: seen(k) > 0, at: near(SITE[k], site(SITE[k]).flat) }])),
    ...(late && !has('hb-box') ? [] : [{ text: 'Tell Hobday what is there', count: `${drawn()} of 3`, done: has('hb-box'), at: camp }]),
    ...(late ? [] : [{ text: 'Sing to the hill on the road', done: passed(), at: hill ? { x: hill.x, z: hill.z } : HILL }, ...(leads.get('p-shadow1')?.steps?.() ?? []), ...loom()]),
    { text: 'Tell Hobday that it sings', done: has('hb-done'), at: camp }, { text: 'Ask Sable about his map', done: has('hb-map'), at: person('sable') }, { text: 'Tell Nettle where he is', done: has('hb-told'), at: person('nettle') }, { text: 'Be at the camp for Nettle', done: has('hb-found'), at: camp }]
}
/** The next signpost that you have not passed. */
const POSTS = [[-226.5, 9.5], [-311, -40.5], [-343.5, -72]] as const
function trail(): Spot { const p = c.player.position, i = POSTS.findIndex(([x]) => p.x > x + 3); return i < 0 ? camp : { x: POSTS[i][0], z: POSTS[i][1] } }
function next(): Next {
  if (has('hb-told')) return 'told'; if (has('hb-done')) return has('hb-map') ? 'told' : 'left'; if (drawn() < 3) return 'white'; if (!passed()) return 'hill'; if (!found.has('el-d1')) return 'door'
  return explored.gems.root ? straight() ? 'turn' : 'roots' : jewel() ? 'set' : stone() ? 'jewel' : straight() ? 'stone' : 'roots'
}
const where = () => { const q = seam(); return q ? `There is ${q.gem === 'jade' ? 'jade' : GEM_INFO[q.gem].label.toLowerCase()} in the rock ${c.player.position.distanceTo(V(q.x, c.player.position.y, q.z)) < 160 ? 'not far from here' : 'on the way home'}, and your paper has it.` : 'Your squirrel with the cart sells such things, some days.' }
const WHERE: Record<White, string> = { face: 'north-east', hills: 'south-west', loom: 'west' }
const give = () => { if (!has('hb-slip')) { did('hb-slip'); c.ui.toast('One of Ansel\'s slips, and four drawings. It is in your field notes, with Elderwood.', { kind: 'good', title: 'A box for the Mapmaker' }) } }

async function talk() {
  if (busy || talking() || !b.rig) return; if (has('hb-told') && !has('hb-found')) { await arrive(); return } busy = true
  try {
    if (!has('hb-met')) {
      const back = woke(); await tete(c, b, async say => { for (const q of (back ? MEET_AFTER : MEET)(c.clock.hour)) await bit(say, q); if (back) for (const q of DONE.slice(1)) await bit(say, q) }); did('hb-met'); registerPerson({ ...HOBDAY }); leads.read('elderwood'); leads.propose('elderwood', true); if (back) { for (const k of KEYS) T['hb-' + k] = Math.max(2, seen(k)); did('hb-box'); did('hb-done'); give(); sheet?.() }
    } else if (KEYS.some(k => seen(k) === 1)) {
      await tete(c, b, async say => { for (const k of KEYS) if (seen(k) === 1) { const w = WHITES[k], i = await say([w.ask], w.two.map(a => a[0])); T['hb-' + k] = 2 + i; sheet?.(); void b.rig?.act('place'); await say(w.two[i][1]) } if (drawn() < 3) await say([NEXT.white(COUNT[3 - drawn()], '')]); else if (!has('hb-box') && !woke()) await bit(say, BOXED) }); if (drawn() === 3 && !has('hb-box')) { did('hb-box'); give() }
    } else if (woke() && !has('hb-done')) { await tete(c, b, async say => { for (const q of DONE) await bit(say, q) }); did('hb-done'); did('hb-box'); for (const k of KEYS) T['hb-' + k] = Math.max(2, seen(k)); give(); sheet?.() }
    else if (has('hb-found')) {
      const D = Math.floor(c.clock.day), n = T['hb-n'] ?? 0, y = BYE[c.clock.hour > 19 || c.clock.hour < 5 ? 1 : 0]; await tete(c, b, async say => { if (T['hb-day'] !== D) { T['hb-day'] = D; T['hb-n'] = n + 1; await bit(say, DAYS[n % DAYS.length]) } await say(['Good. You are on time. There is no time that you would not be.'], [y[0]]); await say([y[1]]) })
    } else await tete(c, b, async say => { await say([NEXT[next()](COUNT[3 - drawn()], where())]) })
    c.save.write()
  } catch (e) { if (e !== LEFT) throw e; void b.rig?.act('wave') } finally { busy = false }
}
const COUNT = ['None is', 'One is', 'Two are', 'All three are']

/** Nettle comes by the signs, with a pair of gloves under her coat. */
async function arrive() {
  if (busy) return; busy = true; const n = body('nettle'), un = c.input.lock('hobday'), hush = document.documentElement.classList; hush.add('shop-hush'); await fade(true)
  const eye = (o: number, s: number, y: number) => { const p = at(o, s); return p.setY(heightAt(CAMP.x, CAMP.z) + y) }, wide = c.cam.camera.aspect > 1
  const all = (soft = 0) => c.cam.focus({ position: eye(wide ? 4.9 : 6.6, wide ? 1.7 : 1.1, 1.75), target: eye(0.55, wide ? 0.05 : 0, wide ? 0.62 : 0.3), fov: wide ? 36 : 46, soft })
  const near = (q: Body, soft = 0) => { const h = q.pos.y + (q.seated ? 0.55 : 0.72), s = q === b ? 0.75 : -0.7, k = wide ? 1 : 1.35; c.cam.focus({ position: V(q.pos.x + Math.sin(YAW) * 2.1 * k + Math.cos(YAW) * s, h + 0.18, q.pos.z + Math.cos(YAW) * 2.1 * k - Math.sin(YAW) * s), target: V(q.pos.x, h - (wide ? 0.12 : 0.3), q.pos.z), fov: wide ? 34 : 46, soft }) }
  try {
    if (!n.rig) { n.rig = c.makeCritter(n.v.look); n.rig.root.rotation.order = 'YXZ'; c.spaces.world.scene.add(n.rig.root) }
    n.busy = 'shop'; n.inside = false; n.path = []; n.there = true; n.seated = 0; n.look = null; n.pos.copy(ground(at(1.75, 0.35))); n.dest = { x: n.pos.x, z: n.pos.z, yaw: YAW + Math.PI - 0.5 }; n.yaw = n.dest.yaw
    const you = at(1.5, -2.1); c.player.teleport(you.x, you.z, Math.atan2(CAMP.x - you.x, CAMP.z - you.z)); all(); await wait(0.5); await fade(false); await wait(0.5)
    for (let i = 0; i < FOUND.length; i++) { const [w, say, ask] = FOUND[i], q = w === 'n' ? n : b; if (i) near(q)
      if (i === 5) { n.pos.copy(hers()); n.yaw = YAW - 0.35; n.seated = 1; (n.rig as Rig).sit?.(true); void c.audio.play('place', { volume: 0.4 }) }
      await tete(c, q, async s => { const k = await s(say, ask?.map(a => a[0])); if (ask && ask[k][2] !== 'n') await s(ask[k][1]); T['hb-ask'] = ask ? k : T['hb-ask'] ?? 0 }, { staged: true }); n.busy = 'shop'
      if (ask && ask[T['hb-ask']][2] === 'n') { near(n); await tete(c, n, async s => { await s(ask[T['hb-ask']][1]) }, { staged: true }); n.busy = 'shop' } }
    all(); await wait(1.4); near(b); await tete(c, b, async s => { await s(GIVEN) }, { staged: true }); did('hb-found'); boards?.(); sheet?.(); c.save.write(); await fade(true); c.cam.focus(null); await wait(0.2); await fade(false); c.ui.toast(`"${PAGE}"`, { kind: 'good', title: 'A page from Hobday' })
  } finally { hush.remove('shop-hush'); document.getElementById('fade')?.classList.remove('on'); c.cam.focus(null); n.seated = 0; (n.rig as Rig | null)?.sit?.(false); n.busy = 'shop'; stay = 40; un(); busy = false }
}
/** How long Nettle keeps the other chair, once you have been let go: until you are well away. */
let stay = 0

// ---------------------------------------------------------------- what stands there
const INK = '#3c3428', PAPER = '#efe4c8'
const canvas = (w: number, h: number) => { const v = document.createElement('canvas'); v.width = w; v.height = h; const t = new THREE.CanvasTexture(v); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { g: v.getContext('2d')!, t } }
const FACE_ = '"Iowan Old Style", Palatino, Georgia, serif'
/** Three posts with two boards each. Every one points at another. */
function signposts() {
  const R = 128, { g, t } = canvas(1024, R * 6), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide })
  boards = () => { g.fillStyle = '#c9ad7e'; g.fillRect(0, 0, 1024, R * 6); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(80,52,26,${0.03 + (i * 37 % 10) / 190})`; g.fillRect(0, i * 61 % (R * 6), 1024, 1 + i % 3) } g.fillStyle = '#33281d'; g.textAlign = 'center'; g.textBaseline = 'middle'
    for (let i = 0; i < 6; i++) { const s = has('hb-found') && i < 2 ? SIGNS[6 + i] : SIGNS[i]; let px = i % 2 ? 62 : 84; do g.font = `${i % 2 ? 'italic 500' : '600'} ${px}px ${FACE_}`; while (g.measureText(s).width > 860 && (px -= 4)); g.fillText(s, 512, R * (i + 0.54)) } t.needsUpdate = true }
  boards(); void document.fonts?.ready.then(() => boards?.())
  POSTS.forEach(([x, z], i) => { const p = new Place(c, 'elder-sign' + i, x, z, 8720 + i), y = heightAt(x, z), q = POSTS[(i + 1) % 3], go = Math.atan2(q[0] - x, q[1] - z), k = p.b
    k.use('wood', '#6d5137', { moss: 0.35 }); k.push(0, y, 0, i * 1.3, 0.03 * (i - 1)); k.lathe([[0.1, -0.5], [0.085, 0.4], [0.07, 1.95], [0.095, 2], [0.02, 2.13], [0, 2.13]], 0, 0, 0, 10); k.pop(); p.solid(0, 0, 0.12, y - 1, y + 2.1); clearGround(x, z, 2.6)
    for (const j of [0, 1]) { const a = go + (j ? 0.95 : -0.95) /* turned to whoever is coming along */, w = j ? 1.15 : 1.3, h = 0.27, Y = y + (j ? 1.38 : 1.74); k.push(0, Y, 0, a - Math.PI / 2, 0, j ? -0.03 : 0.02); k.use('wood', '#a98a5c', { v: 0.08, moss: 0.12 }); k.box(w, h, 0.05, w / 2 - 0.2, 0, 0.1, 0, 0, 0, 0.012); k.use('wood', '#a98a5c', { v: 0.02 }); k.push(w - 0.2, 0, 0.1); k.prism([[0, -h / 2], [0.2, 0], [0, h / 2]], 0.05); k.pop(); k.pop()
      const f = new THREE.PlaneGeometry(w - 0.04, h - 0.03), uv = f.attributes.uv as THREE.BufferAttribute, r = i * 2 + j; for (let n = 0; n < 4; n++) uv.setY(n, 1 - (r + 1 - uv.getY(n)) / 6); const o = new THREE.Object3D(); o.position.set(0, Y, 0); o.rotation.set(0, a - Math.PI / 2, j ? -0.03 : 0.02, 'YXZ')
      for (const s of [1, -1]) { const e = new THREE.Mesh(f, m); e.position.set(w / 2 - 0.2, 0, 0.1 + s * 0.029); e.rotation.y = s > 0 ? 0 : Math.PI; e.receiveShadow = true; o.add(e) } p.attach(o, true) }
    p.use(0, 1.5, 0, 1.7, () => 'Read both boards', () => { const at = has('hb-found') && !i ? 6 : i * 2; c.ui.toast(`${SIGNS[at]}<br><i>${SIGNS[at + 1]}</i>`) })
    p.finish() })
}
/** The map on its board. White where nobody has told him anything. */
function mapboard(p: Place, o: THREE.Object3D) {
  const { g, t } = canvas(1024, 768), at = (id: string): [number, number] => { const q = site(id); return [512 + (q.x + 390) * 2.5, 360 + (q.z + 140) * 2.5] }, R = rng(41), wob = Array.from({ length: 90 }, () => R())
  sheet = () => {
    g.fillStyle = PAPER; g.fillRect(0, 0, 1024, 768); g.strokeStyle = 'rgba(96,120,88,.5)'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { g.beginPath(); for (let a = 0; a <= 64; a++) { const h = a / 64 * 6.2832, r = 60 + k * 58 + Math.sin(h * 3 + k) * 16 + Math.sin(h * 5 + k * 2) * 8, x = 430 + Math.cos(h) * r * 1.25, y = 380 + Math.sin(h) * r; a ? g.lineTo(x, y) : g.moveTo(x, y) } g.stroke() }
    g.strokeStyle = '#5b6f45'; g.fillStyle = 'rgba(110,142,84,.55)'; g.lineWidth = 2.4; for (let i = 0; i < 90; i++) { const x = 40 + (i * 397 % 944), y = 40 + (i * 263 + wob[i] * 60) % 688, s = 9 + wob[i] * 8; g.beginPath(); g.arc(x, y - s, s, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + s * 0.8); g.stroke() }
    g.strokeStyle = '#b0653c'; g.lineWidth = 5; g.setLineDash([16, 11]); g.beginPath(); for (const [i, q] of ([[1010, 640], at('elder-way'), at('elder-map'), at('elder-city'), at('elder-loom')] as [number, number][]).entries()) i ? g.lineTo(...q) : g.moveTo(...q); g.moveTo(...at('elder-map')); g.lineTo(...at('elder-backs')); g.moveTo(...at('elder-city')); g.lineTo(...at('elder-face')); g.stroke(); g.setLineDash([])
    const text = (s: string, x: number, y: number, px = 30) => { g.font = `italic 500 ${px}px ${FACE_}`; g.textAlign = 'center'; const w = g.measureText(s).width; g.fillStyle = 'rgba(239,228,200,.85)'; g.fillRect(x - w / 2 - 6, y - px * 0.8, w + 12, px * 1.05); g.fillStyle = INK; g.fillText(s, x, y) }
    { const [x, y] = at('elder-map'); g.strokeStyle = INK; g.lineWidth = 5; for (const d of [-20, 20]) { g.beginPath(); g.moveTo(x + d - 9, y - 24); g.lineTo(x + d - 9, y + 10); g.moveTo(x + d - 9, y - 4); g.lineTo(x + d + 9, y - 4); g.lineTo(x + d + 9, y + 10); g.stroke() } text('Here', x, y + 42, 34) }
    for (const k of KEYS) { const [x, y0] = at(SITE[k]), y = Math.max(96, y0), n = seen(k); g.fillStyle = n > 1 ? PAPER : '#fffdf6'; g.beginPath(); for (let a = 0; a <= 40; a++) { const h = a / 40 * 6.2832, r = 78 + Math.sin(h * 4 + x) * 7; g.lineTo(x + Math.cos(h) * r * 1.15, y + Math.sin(h) * r) } g.fill(); g.strokeStyle = n > 1 ? 'rgba(96,120,88,.6)' : 'rgba(60,52,40,.3)'; g.lineWidth = 2; g.stroke(); if (n < 2) continue
      g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); if (k === 'face') { g.ellipse(x, y - 14, 34, 42, 0, 0, 7); g.moveTo(x - 22, y - 18); g.quadraticCurveTo(x - 13, y - 10, x - 5, y - 18); g.moveTo(x + 5, y - 18); g.quadraticCurveTo(x + 13, y - 10, x + 22, y - 18); g.moveTo(x - 9, y + 10); g.lineTo(x + 9, y + 10) } else if (k === 'hills') { g.setLineDash([9, 9]); g.moveTo(x - 56, y + 14); g.quadraticCurveTo(x - 10, y - 74, x + 50, y + 14) } else { g.arc(x, y - 14, 42, 0, 7); for (let i = -3; i <= 3; i++) { const h = Math.sqrt(1764 - i * i * 121); g.moveTo(x + i * 11, y - 14 - h); g.lineTo(x + i * 11, y - 14 + h) } } g.stroke(); g.setLineDash([]); text(WHITES[k].two[n - 2][2], x, y + 62, 27) }
    if (has('hb-found')) { g.strokeStyle = INK; g.lineWidth = 4; for (const [x, y] of [[900, 690], [942, 700], [978, 684]]) { g.beginPath(); g.moveTo(x - 14, y + 14); g.lineTo(x - 14, y - 4); g.lineTo(x, y - 18); g.lineTo(x + 14, y - 4); g.lineTo(x + 14, y + 14); g.closePath(); g.stroke() } text('Mosswick, one afternoon', 868, 744, 28) } else text('home', 950, 690, 26)
    t.needsUpdate = true }
  sheet(); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.99), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); f.receiveShadow = true; o.add(f); p.attach(o)
}
function camping() {
  const p = new Place(c, 'elder-camp', CAMP.x, CAMP.z, 8730), k = p.b, G = (o: number, s: number) => { const q = at(o, s); return heightAt(q.x, q.z) }, put = (o: number, s: number, ry = 0) => k.push(o * Math.sin(YAW) + s * Math.cos(YAW), G(o, s), o * Math.cos(YAW) - s * Math.sin(YAW), YAW + ry)
  clearGround(CAMP.x, CAMP.z, 5)
  // two chairs, one a good deal more sat in
  for (const [o, s, ry, col] of [[0, -0.85, 0, '#8a6540'], [0.1, 0.75, -0.35, '#9c7a50']] as const) { put(o, s, ry); k.use('wood', col, { v: 0.06 }); for (const x of [-0.2, 0.2]) { k.beam([x, 0, 0.18], [x, CHAIR - 0.03, 0.18], 0.045, 0.045); k.beam([x, 0, -0.2], [x * 1.05, 0.86, -0.27], 0.045, 0.045) } for (const y of [0.52, 0.66, 0.79]) k.box(0.4, 0.05, 0.02, 0, y, -0.2 - (y - 0.36) * 0.13); k.use('thatch', '#c9a968', { v: 0.08 }); k.box(0.46, 0.05, 0.44, 0, CHAIR - 0.045, 0); if (s < 0) { k.use('cloth', '#a8543f', { v: 0.05 }); k.box(0.38, 0.05, 0.36, 0, CHAIR - 0.01, 0, 0.1) } k.pop() }
  // the kettle, on since noon
  put(-0.25, -0.05); k.use('stone', '#8b8577', { moss: 0.2 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832; k.blob(0.085, 0.07, 0.08, Math.sin(a) * 0.25, 0.04, Math.cos(a) * 0.25, { d: 2 }) } k.use('metal', '#2f3136'); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832 + 0.4; k.beam([Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3], [Math.sin(a) * 0.17, 0.27, Math.cos(a) * 0.17], 0.022, 0.022) } k.lathe([[0.18, 0.26], [0.2, 0.27], [0.2, 0.285], [0.18, 0.285]], 0, 0, 0, 18)
  k.use('metal', '#b9713f', { rough: 0.35 }); k.lathe([[0, 0.29], [0.13, 0.29], [0.155, 0.33], [0.15, 0.4], [0.1, 0.46], [0.05, 0.475], [0.05, 0.49], [0.02, 0.5], [0.022, 0.525], [0, 0.53]], 0, 0, 0, 22); k.tube([[0.13, 0.35, 0], [0.2, 0.39, 0], [0.235, 0.46, 0]], q => 0.028 - q * 0.011, 8); k.tube([[-0.1, 0.45, 0], [-0.08, 0.6, 0], [0.08, 0.6, 0], [0.1, 0.45, 0]], 0.011, 6); k.use('glow', '#ff9a4a', { em: 0.9, v: 0.2 }); for (let i = 0; i < 6; i++) { const a = i * 2.4, r = 0.03 + i * 0.022; k.ball(0.035, Math.sin(a) * r, 0.045, Math.cos(a) * r, 0.6, 1) } p.solo(0, 0, 0.3, G(-0.25, 0) - 1, G(-0.25, 0) + 0.5); k.pop()
  // the drawing board, turned so that anybody coming up can see it
  const tilt = -0.42, BO = 0.15, BS = -2.35, Y = G(BO, BS); put(BO, BS, 0.38); k.use('wood', '#7a5937', { v: 0.06 }); for (const x of [-0.6, 0.6]) { k.beam([x, 0, 0.3], [x, 1.3, -0.24], 0.055, 0.055); k.beam([x, 0, -0.5], [x, 1.12, -0.2], 0.05, 0.05) } k.beam([-0.6, 0.34, 0.16], [0.6, 0.34, 0.16], 0.04, 0.04); k.push(0, 0.98, 0, 0, tilt); k.use('wood', '#a37d50', { v: 0.05 }); k.box(1.46, 1.12, 0.04, 0, 0, 0); k.box(1.46, 0.035, 0.08, 0, -0.55, 0.04); k.use('plain', '#d6a03c', { v: 0 }); for (const x of [-0.3, -0.12]) k.beam([x, -0.52, 0.07], [x + 0.14, -0.52, 0.07], 0.014, 0.014); const o = new THREE.Object3D(); k.push(0, 0, 0.026); k.m.decompose(o.position, o.quaternion, o.scale); k.pop(); k.pop(); p.wall(0, 0, 0.72, 0.28, 0, Y - 1, Y + 1.5); k.pop(); mapboard(p, o)
  // a lean-to of sailcloth, rolled sheets under it by the dozen, and the lantern
  put(-2.5, 0); k.use('wood', '#6b4d33', { moss: 0.2 }); const H = 2.05, W = 1.75; for (const s of [-1, 1]) { k.beam([s * W, -0.2, 0.75], [s * W, H, 0.75], 0.09, 0.09); k.beam([s * W, -0.2, -1.15], [s * W, 0.95, -1.15], 0.08, 0.08) } k.beam([-W - 0.15, H, 0.75], [W + 0.15, H, 0.75], 0.08, 0.08); k.beam([-W - 0.15, 0.95, -1.15], [W + 0.15, 0.95, -1.15], 0.07, 0.07)
  k.use('cloth', '#d8c8a2', { v: 0.03, moss: 0.08 }); { const N = 12, M = 6, q = (i: number, j: number, u: number): [number, number, number] => { const x = -W - 0.2 + (2 * W + 0.4) * i / N, f = j / M, sag = Math.sin(i / N * Math.PI) * Math.sin(f * Math.PI) * 0.16; return [x, H + 0.05 + u + (0.98 - H) * f - sag, 0.95 - 2.3 * f] }; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { k.use('cloth', i % 4 < 2 ? '#d8c8a2' : '#cfbb8e', { v: 0.03, moss: 0.08 }); k.quad(q(i, j, 0), q(i + 1, j, 0), q(i + 1, j + 1, 0), q(i, j + 1, 0)); k.use('glow', i % 4 < 2 ? '#a08a5e' : '#8d784e', { v: 0.02, em: 0.16 }) /* daylight comes through */; k.quad(q(i, j + 1, -0.02), q(i + 1, j + 1, -0.02), q(i + 1, j, -0.02), q(i, j, -0.02)) } }
  const r = rng(77); k.use('wood', '#8a6a45', { v: 0.06 }); k.box(1.9, 0.06, 0.55, 0.45, 0.38, -0.75); for (const x of [-0.4, 1.3]) k.box(0.06, 0.38, 0.5, x, 0.19, -0.75); for (let i = 0; i < 26; i++) { const row = Math.floor(i / 9), x = -0.36 + (i % 9) * 0.2 + (row % 2) * 0.09 + r() * 0.02, y = 0.46 + row * 0.092, L = 0.44 + r() * 0.16; k.use('plain', ['#efe4c8', '#e6d8b6', '#f4ecd6'][i % 3], { rough: 0.9, v: 0.04 }); k.push(x, y, -0.72, 0, Math.PI / 2); k.cyl(0.046, 0.046, L, 0, -L / 2, 0, 9); k.pop() }
  k.use('cloth', '#5f7d6b', { v: 0.05 }); k.box(0.62, 0.14, 1.5, -1.25, 0.12, -0.2, 0, 0, 0, 0.05); k.use('cloth', '#efe4c8', { v: 0.03 }); k.box(0.5, 0.1, 0.3, -1.25, 0.23, -0.8, 0, 0, 0, 0.04); p.lamp(W - 0.1, H - 0.32, 0.8); const g = G(-2.5, 0); p.wall(0.45, -0.75, 0.95, 0.3, 0, g - 1, g + 0.7); for (const s of [-1, 1]) p.solid(s * W, 0.75, 0.08, g - 1, g + H); p.wall(0, -1.15, W, 0.08, 0, g - 1, g + 1); k.pop()
  p.finish()
}
function place() {
  camping(); signposts(); const h = his()
  b = { v: { id: 'hobday', ...HOBDAY, home: { x: h.x, z: h.z, yaw: YAW }, day: [] } as unknown as Villager, rig: null, pos: h, yaw: YAW, path: [], dest: { x: h.x, z: h.z, yaw: YAW }, stop: null, there: true, inside: false, busy: null, seated: 1, stuck: 0, near: [], nearT: 0, speed: 0, act: 5, stroll: 0, look: null, it: null! }
  b.it = { space: 'world', position: b.pos, radius: 2.4, priority: 1.5, prompt: () => busy || !b.rig || talking() ? null : !has('hb-met') ? 'Say hello' : has('hb-told') && !has('hb-found') ? 'Wait here for Nettle' : 'Talk to Hobday', interact: () => { void talk() } }; c.interactables.add(b.it); if (has('hb-met')) registerPerson({ ...HOBDAY })
}
export function setupHobday(ctx: Ctx) {
  c = ctx; registerNights(() => has('hb-found') ? [{ land: 'elderwood', who: HOBDAY.name, text: PAGE }] : []); registerLandNote(id => id === 'elderwood' && has('hb-slip') ? { title: 'Ansel\'s slip', text: SLIP } : null)
  leads.add({ id: 'elderwood', title: 'The signs that point at signs', who: 'Nettle', letter: LETTER, status: () => !open() ? 'hidden' : has('hb-found') ? 'done' : has('hb-met') ? 'open' : sent('elderwood') ? 'new' : 'hidden', at: () => camp, steps })
  queue('elderwood', () => open() && rolling() && ctx.clock.day >= 4 && has('pl-met') && !has('hb-met'))
  // the end of it is at home
  const home = (id: string, due: () => boolean, bits: typeof SABLE_MAP, then: string) => news.unshift((x, q) => q.v.id !== id || !open() || !due() ? null : async () => { const say = (l: string[], ask?: string[]) => speak(x, q, l, ask); const [first, last] = bits; await bit(say, first); did(then); leads.refresh(); const l = last.say; await speak(x, q, l.slice(0, -1)); return { line: l[l.length - 1], n: 2 } })
  home('sable', () => has('hb-done') && !has('hb-map'), SABLE_MAP, 'hb-map'); home('nettle', () => has('hb-map') && !has('hb-told'), NETTLE_TOLD, 'hb-told')
}
export function hobdayTick(dt: number) {
  if (!c) return; if (!open()) { if (has('elder-open')) S.did = S.did.filter(k => k !== 'elder-open'); return } if (!has('elder-open')) did('elder-open'); if (!b) place()
  const p = c.player.position, out = c.space.id === 'world', d = Math.hypot(p.x - CAMP.x, p.z - CAMP.z)
  if (stay > 0 && !busy) { const n = body('nettle'); if (n.busy === 'talk') { /* somebody is talking to her */ } else if (!out || d > 45) { stay = 0; n.pos.set(n.v.home.x, heightAt(n.v.home.x, n.v.home.z), n.v.home.z); release(c, n) } else { n.busy = 'shop'; if (!n.seated) { n.pos.copy(hers()); n.dest = { x: n.pos.x, z: n.pos.z, yaw: YAW - 0.35 }; n.yaw = YAW - 0.35; n.seated = 1; (n.rig as Rig | null)?.sit?.(true) } } }
  if (out && !c.input.locked) for (const k of KEYS) if (!seen(k) && !woke()) { const q = site(SITE[k]); if (has('hb-met') && Math.hypot(p.x - q.x, p.z - q.z) < q.flat + 3) { T['hb-' + k] = 1; c.ui.toast(WHITES[k].at, { kind: 'good', title: `The white place in the ${WHERE[k]}, ${KEYS.filter(q => seen(q)).length} of 3` }); leads.refresh() } }
  if (out && !hill && d < 170) { hill = createMossback(c, { x: T['hb-hx'] ?? HILL.x, z: T['hb-hz'] ?? HILL.z, yaw: 1.2, r: 45 }); c.events.on('moss-back-settled', e => { if (e.mossback !== hill) return; T['hb-hx'] = e.x; T['hb-hz'] = e.z }) }
  if (hill && out && d < 170) hill.update(dt); if (hill && !passed() && hill.up > 0.6) { T['hb-hill'] = 1; leads.refresh() }
  if (!out || d > 150) { if (b.rig) { b.rig.root.removeFromParent(); b.rig = null } return }
  if (!b.rig) { b.rig = c.makeCritter(HOBDAY.look); b.rig.root.rotation.order = 'YXZ'; c.spaces.world.scene.add(b.rig.root); (b.rig as Rig).sit?.(true) }
  const r = b.rig as Rig; if (!busy) { const n = b.pos.distanceTo(p) < 7; r.lookAt(n ? look.set(p.x, p.y + 0.8, p.z) : null) } b.yaw = YAW; r.root.position.copy(b.pos); r.root.rotation.y = b.yaw; r.update(dt, { speed: 0, grounded: true })
}
const look = V()
export const hobdayTest = { talk, arrive, next, CAMP, YAW, POSTS, at, get b() { return b }, get hill() { return hill } }
dev({ group: 'People', label: 'Hobday, in Elderwood', find: 'sloth elderwood keeper map', state: () => !open() ? 'Only with ?wide' : has('hb-found') ? 'Found' : has('hb-met') ? next() : 'Not met', actions: {
  Go: x => { const q = at(3.4, 0.4); x.player.teleport(q.x, q.z, YAW + Math.PI) }, 'The white places are told': () => { did('hb-met'); did('hb-box'); did('hb-slip'); for (const k of KEYS) T['hb-' + k] = 2; sheet?.() }, 'The loom sings': () => { did('hb-met'); found.add('work-loom') }, 'Nettle knows': () => { did('hb-met'); did('hb-done'); did('hb-map'); did('hb-told') }, Forget: () => { S.did = S.did.filter(k => !k.startsWith('hb-')); for (const k in T) if (k.startsWith('hb-')) delete T[k]; sheet?.(); boards?.() } } })
