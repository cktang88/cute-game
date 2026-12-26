/** Where the rare ones turn up, how you come to notice one, and what happens when you pick it. While you wander, every thirty metres may put one ahead of you, out of sight, beside its everyday kin and in the light it likes; the longer nothing has come, the likelier. It then stands there until picked, or for three days. No mark on the map: it stands larger than its kin on a hummock of its own, it stands in a shaft of light, wings circle above it and one of them comes to fetch you, it lights up after dark and rings two notes. */
import * as THREE from 'three'
import { settings } from '../core/settings.ts'
import type { Ctx, Interactable, System } from '../core/types.ts'
import { pickable, takePlant } from '../world/flora/api.ts'
import { heightAt, inBounds, pathDist, slopeAt, smooth, waterAt } from '../world/layout.ts'
import { after, burst, busy, chipBurst, ease, owe, ringPop, sound, take, tween } from './fx.ts'
import { at, C, mix, n3, Sculpt, ss } from './geo.ts'
import { haloAdd, setShafts, shafts } from './halo.ts'
import { plantMat } from './materials.ts'
import { meadowAim } from './meadow.ts'
import { rare, RARES, rareModel, rareParts, type Rare } from './rare.ts'
import { extraGlints, GARDEN, hush, wildDirty, wildSpawns } from './wild.ts'
import { wear } from './wear.ts'

interface Live { r: Rare; x: number; y: number; z: number; yaw: number; day: number; near: THREE.Group; far: THREE.Group; root: THREE.Group; it: Interactable; /** as large as it stands there, metres */ w: number; hill?: THREE.Mesh; scout: THREE.Vector3; mote: number; ring: number; sway: number; taken: boolean; /** lets the grass stand up again */ heal?: () => void }
const STEP = 30, DAYS = 3, MOST = 5, WINGS = 6, HILL = 0.26, live: Live[] = [], found: Record<string, number> = {}, last = new THREE.Vector3(1e9, 0, 0), v = new THREE.Vector3(), M = new THREE.Matrix4(), frustum = new THREE.Frustum()
let ctx: Ctx, walked = 0, quiet = 0, wings: THREE.InstancedMesh, hill: THREE.BufferGeometry | null = null, held: { m: THREE.Object3D; s: number } | null = null
export const rareLuck = { /** tests and developer mode */ times: 1 }
const flat = (a: { x: number; z: number }) => Math.hypot(a.x - ctx.player.position.x, a.z - ctx.player.position.z)
const wetNear = (x: number, z: number) => [[7, 0], [-7, 0], [0, 7], [0, -7], [13, 0], [-13, 0], [0, 13], [0, -13]].some(([a, b]) => waterAt(x + a, z + b) > -Infinity)
const LILY = (r: Rare) => r.of === 'waterlily'

/** A cushion of moss with a few pebbles round its foot, a metre and a half across. */
function mound() {
  const s = new Sculpt(0.6); s.lathe([[0.9, -0.4], [0.8, 0], [0.66, 0.12], [0.42, 0.24], [0.18, HILL + 0.02], [0, HILL + 0.03]], (u, h, p) => mix(mix(C('#2c4a20'), C('#6f8f3c'), ss(0.25, 0.75, n3(p[0] * 13, p[1] * 13, p[2] * 13)) * 0.75 + n3(p[0] * 40, 5, p[2] * 40) * 0.25), C('#54402c'), Math.max(ss(0.12, -0.02, p[1] + 0.08 * n3(u * 14, 3, h)) * 0.85, ss(0.62, 0.75, n3(p[0] * 4 + 9, 2, p[2] * 4)) * 0.6)), { nu: 44, nv: 18, s: [0.2, 0.3, 0, 0], bump: (a, h) => 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7 + h * 5) })
  for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.05 + 0.05 * ((i * 7) % 5) / 5; s.ball(k, C(i % 2 ? '#c9c4b6' : '#a9a79f'), { nu: 10, nv: 7, m: at(Math.sin(a) * 0.79, k * 0.3, Math.cos(a) * 0.79, 0, a, 0, [1.3, 0.75, 1]), s: [0.6, 0, 0, 0] }) }
  // short grass and moss stalks all over, so that it is ground and not a cushion
  for (let i = 0; i < 170; i++) { const a = i * 2.39996, q = 0.8 * Math.sqrt((i + 0.5) / 170), k = ((i * 37) % 17) / 17, h = q > 0.66 ? 0.12 * (0.8 - q) / 0.14 : q > 0.42 ? 0.24 - (q - 0.42) * 0.5 : HILL + 0.02 - q * 0.1; s.leaf({ m: at(Math.sin(a) * q, h - 0.015, Math.cos(a) * q, 0.25 + q * 0.6 + k * 0.3, a + (k - 0.5) * 1.6, 0), len: 0.09 + k * 0.12, w: 0.016, bend: 0.5 + k * 0.5, c: C('#38591f'), c2: mix(C('#7da23c'), C('#b9b35a'), k * 0.8), veins: 0, nu: 2, nv: 4, s: [0.2, 0.4, 0, 0] }) }
  return s.geometry()
}
function put(r: Rare, x: number, z: number, yaw: number, day = ctx.clock.day): Live {
  const lily = LILY(r), W = lily ? r.size * 1.25 : Math.min(1.45, Math.max(0.85, r.size * 1.3)), g = lily ? waterAt(x, z) : heightAt(x, z), y = lily ? g : g + HILL, root = new THREE.Group(), near = new THREE.Group(), far = new THREE.Group(); for (const p of rareParts(r.id, 2)) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true; m.receiveShadow = true; far.add(m) }
  root.position.set(x, y - (LILY(r) ? 0.01 : W * (r.of === 'feather' ? 0.07 : 0.045)), z); root.rotation.set(r.of === 'feather' ? 0.28 : 0, yaw, 0, 'YXZ'); root.scale.setScalar(W); root.add(near, far); const mossy = lily ? undefined : new THREE.Mesh(hill ??= mound(), plantMat); if (mossy) { mossy.position.set(x, g, z); mossy.rotation.y = yaw; mossy.castShadow = mossy.receiveShadow = true; mossy.name = 'rare:hummock'; ctx.spaces.world.scene.add(mossy) } near.visible = false; ctx.spaces.world.scene.add(root); root.name = `rare:${r.id}`
  const heal = LILY(r) ? undefined : wear(x, z, 1.35 + W * 0.45, 0.12, 0.5, [30, 44, 30]) // the grass lies down round it, as if somebody had stopped here before
  if (!lily) for (let i = 0; i < 40; i++) { const s = pickable(x, z, 1.5); if (!s || !takePlant(s.id)) break } // nothing ordinary on its hummock
  const verb = /acorn|pinecone|feather|stone/.test(r.of) ? 'Pick up' : r.arms ? 'Pull up' : 'Pick', kin = ctx.items.get(r.of).name.toLowerCase()
  const l: Live = { r, x, y, z, yaw, day, near, far, root, w: W, hill: mossy, scout: new THREE.Vector3(x, y, z), mote: 0, ring: 0, sway: 0, taken: false, heal, it: { space: 'world', position: new THREE.Vector3(x, y + W * 0.5, z), radius: LILY(r) ? 3.2 : 2.1 + W * 0.8, priority: 0.9, prompt: () => l.taken || busy() ? null : found[r.id] ? `${verb} the ${r.name.toLowerCase()}` : `${verb} that strange ${kin}`, interact: () => pick(l) } }
  ctx.interactables.add(l.it); live.push(l); after(0.6, () => rareParts(r.id, 0)); /* not in the same frame */ wildDirty(); return l
}
/** The hummock settles back into the meadow. */
const settle = (l: Live) => { const h = l.hill; l.hill = undefined; if (h) tween(3, k => { h.scale.y = 1 - ease.io(k); h.position.y -= 0.0008 }, () => h.removeFromParent()) }
function clear(l: Live) { l.root.removeFromParent(); l.hill?.removeFromParent(); ctx.interactables.delete(l.it); live.splice(live.indexOf(l), 1); l.heal?.(); wildDirty() }

/** Ahead of you, but where you are not looking, or far enough not to see it come. */
function unseen(x: number, z: number) { const d = flat({ x, z }); if (d < 26) return false; if (d > 40) return true; const c = ctx.cam.camera; frustum.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); return !frustum.intersectsSphere(new THREE.Sphere(v.set(x, heightAt(x, z) + 0.5, z), 1.5)) }
const roomy = (x: number, z: number, lily: boolean) => inBounds(x, z) && (waterAt(x, z) > -Infinity) === lily && (lily || slopeAt(x, z) < 0.3) && !(x > GARDEN.x0 && x < GARDEN.x1 && z > GARDEN.z0 && z < GARDEN.z1) && !live.some(l => Math.hypot(l.x - x, l.z - z) < 30) && ![...ctx.spaces.world.colliders].some(c => Math.hypot(c.x - x, c.z - z) < ('r' in c ? c.r as number : Math.hypot((c as { hx: number }).hx, (c as { hz: number }).hz)) + 2)
/** One chance: looks at what grows ahead and lets one of the kinds that belong there turn up. */
function roll(yaw: number, sure = false): Live | null {
  if (live.length >= MOST) return null; const luck = (1 + quiet / 1200) * rareLuck.times; if (!sure && Math.random() > luck / 75) return null
  const p = ctx.player.position, seen: { of: string; x: number; z: number }[] = []
  for (let i = 0; i < 70; i++) { const a = yaw + (Math.random() - 0.5) * 1.9, d = 28 + Math.random() * 27, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, s = pickable(x, z, 1.5); if (s) seen.push({ of: meadowAim.KINDS[s.kind].id, x: s.x, z: s.z }) }
  for (const s of wildSpawns) { const d = flat(s); if (d < 28 || d > 55 || Math.abs(Math.atan2(Math.sin(Math.atan2(s.x - p.x, s.z - p.z) - yaw), Math.cos(Math.atan2(s.x - p.x, s.z - p.z) - yaw))) > 1.1) continue; seen.push({ of: s.id, x: s.x, z: s.z }) }
  const across = (h: { x: number; z: number }) => (h.x - p.x) * Math.cos(yaw) - (h.z - p.z) * Math.sin(yaw) // most of them near the line you are walking
  const all: { r: Rare; x: number; z: number; w: number }[] = []
  for (const h of seen) for (const r of RARES) if (r.of === h.of) { const w = (r.when?.({ hour: ctx.clock.hour, day: ctx.clock.day, x: h.x, z: h.z, wet: wetNear(h.x, h.z) }) ?? 1) * (r.great ? 0.15 : 1) * (found[r.id] ? 0.35 : 1) / (1 + (across(h) / 6) ** 2) * (live.some(l => l.r === r) ? 0 : 1); if (w > 0) all.push({ r, x: h.x, z: h.z, w }) }
  for (let t = 0; t < 24 && all.length; t++) {
    let k = Math.random() * all.reduce((a, b) => a + b.w, 0), i = 0; while (i < all.length - 1 && (k -= all[i].w) > 0) i++; const c = all.splice(i, 1)[0], lily = LILY(c.r)
    // on your side of its kin, so they do not stand in front of it
    const d = flat(c) || 1, o = lily ? 1.1 : 0.7 + c.r.size * 0.6, off = across(c), pull = lily ? 0 : Math.sign(off) * Math.min(10, Math.max(0, Math.abs(off) - 3.5 - Math.random() * 3.5)) /* and some steps towards where you will come by, or nobody would ever see it */, x = c.x + (p.x - c.x) / d * o - Math.cos(yaw) * pull, z = c.z + (p.z - c.z) / d * o + Math.sin(yaw) * pull; if (pathDist(x, z) < 1.6 || !roomy(x, z, lily) || !unseen(x, z)) continue
    quiet = 0; return put(c.r, x, z, Math.random() * 6.28)
  }
  return null
}

let card: HTMLElement | null = null
/** Its name, while you hold it up: a banner would wait until your paws are free again. */
function caption(name = '', desc = '') {
  if (!card) { card = document.createElement('div'); card.className = 'rarecard'; card.setAttribute('role', 'status'); card.append(document.createElement('h2'), document.createElement('p')); ctx.ui.root.append(card) }
  card.classList.toggle('on', !!name); if (name) { card.children[0].textContent = name; card.children[1].textContent = desc; (card.children[1] as HTMLElement).hidden = !desc }
}
/** The pick is a moment: closer, a longer pull, then up in the air with it. */
function pick(l: Live) {
  if (l.taken || held || busy()) return; l.taken = true; const free = ctx.input.lock('rare'), r = l.r, big = !!r.arms, S = r.size, f = new THREE.Vector3(l.x, l.y + S * 0.3, l.z), pl = ctx.player, calm = settings.reducedMotion, p = pl.position, d = flat(l) || 1, first = !found[r.id], cam = ctx.cam.camera.position
  const side = (l.x - p.x) * (cam.z - p.z) - (l.z - p.z) * (cam.x - p.x) > 0 ? -1 : 1, nx = (l.z - p.z) / d * side, nz = -(l.x - p.x) / d * side, mx = (l.x + p.x) / 2, mz = (l.z + p.z) / 2, eye = new THREE.Vector3(mx + nx * 3.1, 0, mz + nz * 3.1); eye.y = Math.max(heightAt(eye.x, eye.z), waterAt(eye.x, eye.z)) + 1.45
  if (!calm) ctx.cam.focus({ position: eye, target: new THREE.Vector3(mx, l.y + 0.85, mz), fov: 42 })
  pl.act('pluck', f); const T = big ? 2.1 : 1.3, pulls = big ? 3 : 2; let said = -1; near(l, true)
  tween(T, k => { const t = Math.min(pulls - 0.001, k * pulls), i = Math.floor(t), u = t - i, strain = Math.sin(Math.min(1, u * 1.4) * Math.PI), Q = l.w + (S - l.w) * ease.io(k); l.root.position.y = l.y + (t * 0.03 + strain * 0.05) * (0.6 + S); l.root.scale.set(Q * (1 - strain * 0.05), Q * (1 + strain * 0.12), Q * (1 - strain * 0.05)); l.root.rotation.z = Math.sin(u * 20) * 0.05 * (1 - u) * (calm ? 0.3 : 1)
    if (i !== said) { said = i; if (i) pl.act('pluck', f); sound('rustle', f, 0.7 + i * 0.18, 0.8); if (big) sound('dig', f, 0.6 + i * 0.12, 0.6); chipBurst(f, '#6b452c', { n: 4 + i * 4, speed: 1.2, up: 2, size: big ? 0.08 : 0.05 }) } }, () => {
    const from = l.root.position.clone(), m = l.root, spin = m.rotation.y; ctx.interactables.delete(l.it); live.splice(live.indexOf(l), 1); wildDirty(); settle(l); held = { m, s: S }; m.rotation.set(0, spin, 0)
    sound('pluck', f, big ? 0.5 : 0.8, 1); sound('discover', f, r.great ? 0.8 : 1, 0.9); sound('gem', f, r.great ? 0.9 : 1.25, 0.6); burst('spark', f, { n: r.great ? 40 : 24, speed: 2.4, up: 3.2, size: 0.16, life: 1, colors: ['#ffe08a', '#fffdf0', r.halo?.[0] ?? ctx.items.get(r.id).color] }); ringPop(f, '#ffe9a8', big ? 2.4 : 1.5); if (big) burst('dust', f, { n: 12, speed: 2, up: 1, size: 0.6, colors: ['#8a6545'] })
    const here = owe(r.id); found[r.id] = (found[r.id] ?? 0) + 1; const it = ctx.items.get(r.id); after(0.3, () => caption(it.name, first ? it.desc : ''))
    // turned to you, up on both paws
    const foot = p.clone(), yaw0 = pl.yaw, L = new THREE.Vector3(), R = new THREE.Vector3(), face = calm ? yaw0 : Math.atan2(eye.x - foot.x, eye.z - foot.z) + 0.3 * side, turn = Math.atan2(Math.sin(face - yaw0), Math.cos(face - yaw0)), top = 0.97 + (big ? 0 : 0.05); let u = 0
    pl.carry({ at(dt, q) { u = Math.min(1, u + dt / 0.4); q.copy(foot); return yaw0 + turn * ease.io(u) }, hands: [L, R] })
    const grip = () => { const y = pl.yaw, w = big ? 0.36 : 0.3, h = Math.min(m.position.y + (big ? S * 0.12 : 0.04), foot.y + 1.02); L.set(foot.x + Math.cos(y) * w + Math.sin(y) * 0.24, h, foot.z - Math.sin(y) * w + Math.cos(y) * 0.24); R.set(foot.x - Math.cos(y) * w + Math.sin(y) * 0.24, h, foot.z + Math.sin(y) * w + Math.cos(y) * 0.24) }
    const over = (k: number) => v.set(foot.x + Math.sin(pl.yaw) * 0.05, foot.y + top + k, foot.z + Math.cos(pl.yaw) * 0.05)
    if (!calm) { const D = 2.7 + S * 0.9, ex = eye.x - foot.x, ez = eye.z - foot.z, h = Math.hypot(ex, ez) || 1, e2 = new THREE.Vector3(foot.x + ex / h * D, 0, foot.z + ez / h * D); e2.y = Math.max(heightAt(e2.x, e2.z), waterAt(e2.x, e2.z), foot.y - 0.4) + 1.2; ctx.cam.focus({ position: e2, target: new THREE.Vector3(foot.x, foot.y + 0.64 + S * 0.32, foot.z), fov: 42 }) }
    tween(0.46, k => { over(0); m.position.lerpVectors(from, v, ease.out(k)); m.position.y += Math.sin(k * Math.PI) * 0.45; m.scale.setScalar(S * (1 + 0.2 * Math.sin(k * Math.PI))); grip() }, () => {
      sound('land', foot, 1.5, 0.3); tween(first ? 2.2 : 1.1, k => { m.position.copy(over(Math.sin(k * 14) * 0.035 * (1 - k * 0.6))); const w = Math.exp(-k * 9) * Math.cos(k * 40) * 0.14; m.scale.set(S * (1 + w), S * (1 - w), S * (1 + w)); m.rotation.y = spin + k * 1.6; m.rotation.z = Math.sin(k * 14) * 0.05; grip(); if (Math.random() < 0.14) burst('spark', v.copy(m.position).setY(m.position.y + S * 0.5), { n: 1, speed: 0.7, up: 0.5, size: 0.1, radius: S * 0.6, life: 0.8, colors: ['#fff0b8'] }) }, () => {
        if (!calm) ctx.cam.focus(null); pl.carry(null); caption(); tween(0.32, k => { m.position.set(p.x, p.y + top - 0.6 * k * k, p.z); m.scale.setScalar(S * (1 - k * 0.8)) }, () => { m.removeFromParent(); held = null; free(); here(); take(r.id, 1, p.clone().setY(p.y + 0.6)); ctx.events.emit('rare:found', { id: r.id, first }) })
      })
    })
  })
}
const near = (l: Live, on: boolean) => { if (on && !l.near.children.length) l.near.add(rareModel(l.r.id, 0));  l.near.visible = on; l.far.visible = !on }

/** Wings as wide as a paw go round above it, one over the other, so that they show over grass and bushes; the last one comes out to meet you, turns in front of you, and goes back. */
function flutter(dt: number) {
  let n = 0; const p = ctx.player.position, wing = (x: number, y: number, z: number, yaw: number, size: number, i: number, fast: number) => { const flap = Math.sin(ctx.time * fast + i * 2) * 0.95; for (const q of [-1, 1]) wings.setMatrixAt(n++, M.multiplyMatrices(at(x, y, z, 0.25, yaw, 0, size), at(0, 0, 0, 0, 0, q * (0.35 + flap * 0.6), q === 1 ? 1 : [-1, 1, 1] as never))) }
  for (const l of live) { const d = flat(l); if (d > 60 || l.taken) continue
    for (let i = 0; i < WINGS - 1; i++) { const t = ctx.time * (0.8 + i * 0.13) * (i % 2 ? -1 : 1) + i * 2.1 + l.yaw, R = 0.34 + l.w * 0.3 + i * 0.05 + Math.sin(t * 1.7) * 0.12; wing(l.x + Math.cos(t) * R, l.y + l.w * 0.8 + 0.1 + i * 0.32 + Math.sin(t * 2.3 + i) * 0.16, l.z + Math.sin(t) * R, i % 2 ? Math.PI - t : -t, 1.9 - i * 0.1, i, 15) }
    const u = (ctx.time / 11 + l.yaw) % 1, out = d < 34 && d > 4 ? smooth(0.05, 0.38, u) * (1 - smooth(0.55, 0.95, u)) : 0, y = ctx.player.yaw, a = ctx.time * 2.2, tx = l.x + (p.x + Math.sin(y) * 2.6 - l.x) * out + Math.cos(a) * 0.45, tz = l.z + (p.z + Math.cos(y) * 2.6 - l.z) * out + Math.sin(a) * 0.45, ty = l.y + l.w + 0.3 + (p.y + 1.15 - l.y - l.w - 0.3) * out + Math.sin(out * Math.PI) * 1.1 + Math.sin(ctx.time * 3.1) * 0.14, s = l.scout, k = Math.min(1, dt * 3.2), ox = s.x, oz = s.z
    s.x += (tx - s.x) * k; s.y += (ty - s.y) * k; s.z += (tz - s.z) * k; wing(s.x, Math.max(s.y, heightAt(s.x, s.z) + 0.4), s.z, Math.atan2(s.x - ox, s.z - oz), 1.9, 5, 17) }
  setShafts(live.filter(l => !l.taken && flat(l) < 70).map(l => ({ x: l.x, y: l.y - HILL, z: l.z, w: 0.75, c: '#ffb3e2' /* never gold: that is where the task is */ })))
  wings.count = n; wings.visible = n > 0; if (n) wings.instanceMatrix.needsUpdate = true
}
declare module '../core/events.ts' { interface GameEvents { 'rare:found': { id: string; first: boolean } } }

/** For developer mode and the tests. */
export const rareDev = {
  live, found, roll: (sure = true) => roll(ctx.player.yaw, sure), get quiet() { return quiet }, set quiet(n: number) { quiet = n }, holding: () => !!held,
  /** right in front of you */
  show(id: string, x?: number, z?: number) { const r = rare(id)!, p = ctx.player.position, y = ctx.player.yaw; for (const l of [...live]) if (l.r === r || flat(l) < 6) clear(l); return put(r, x ?? p.x + Math.sin(y - 0.5) * 2, z ?? p.z + Math.cos(y - 0.5) * 2, 0.4) },
  clear() { for (const l of [...live]) clear(l) }, state: () => `${Object.keys(found).length} of ${RARES.length} kinds found, ${live.length} out there${live.map(l => `, ${l.r.name.toLowerCase()} at ${Math.round(l.x)} ${Math.round(l.z)}`).join('')}`,
}
export const rareSystem: System = {
  name: 'gather-rare',
  setup(c) {
    ctx = c; hush.near = (x, z) => live.some(l => Math.abs(l.x - x) < 3.5 && Math.abs(l.z - z) < 3.5); const s = new Sculpt(0.5); const wing = (yaw: number, len: number, w: number) => s.leaf({ m: at(0.004, 0, 0, Math.PI / 2, 0, yaw), len, w, bend: 0.15, belly: 1.7, tip: 0.45, nu: 8, nv: 10, s: [0.1, 0.9, 0.3, 0], col: (u, v) => { const e = Math.max(ss(0.8, 0.9, v), ss(0.74, 0.92, Math.abs(u)) * ss(0.2, 0.5, v)), dot = ss(0.24, 0.16, Math.hypot(u * 0.55, (v - 0.66) * 1.5)); return mix(mix(mix(C('#f6fbff'), C('#7fb0ea'), ss(0, 0.75, v)), C('#fff0b0'), dot * 0.9), C('#1e2740'), e) } })
    wing(-0.85, 0.105, 0.05); wing(-2.15, 0.075, 0.044); s.tube([[0, 0.004, -0.042], [0, 0.006, 0], [0, 0.004, 0.04]], t => 0.0075 * (0.6 + 0.4 * Math.sin(t * 3.1)), C('#2a2230'), { nu: 6, nv: 6 }); s.tube([[0, 0.006, 0.038], [0.01, 0.02, 0.062], [0.018, 0.022, 0.078]], 0.0016, C('#2a2230'), { nu: 4, nv: 4 })
    wings = new THREE.InstancedMesh(s.geometry(), plantMat, MOST * WINGS * 2); wings.frustumCulled = false; wings.count = 0; wings.visible = false; wings.name = 'gather:rare wings'; wings.userData.noReflect = true; c.spaces.world.scene.add(wings, shafts)
    extraGlints.add(() => { for (const l of live) if (flat(l) < 70) { const h = l.r.halo ?? ['#ffe2a0', 1.8, 0]; haloAdd(l.x, l.y + l.w * 0.5, l.z, h[1] * 1.3, h[0], h[2]) } })
    c.events.on('space', () => { last.set(1e9, 0, 0) })
    c.save.slice<{ live: [string, number, number, number, number][]; found: Record<string, number>; quiet: number }>('rare', { save: () => ({ live: live.map(l => [l.r.id, +l.x.toFixed(2), +l.z.toFixed(2), +l.yaw.toFixed(2), l.day]), found, quiet: Math.round(quiet) }), load: d => { rareDev.clear(); for (const [id, x, z, yaw, day] of d.live ?? []) { const r = rare(id); if (r) put(r, x, z, yaw, day) } for (const k in found) delete found[k]; Object.assign(found, d.found); quiet = d.quiet ?? 0 } })
  },
  update(c, dt) {
    if (c.space.id !== 'world') { wings.visible = shafts.visible = false; return }
    const p = c.player.position, d = Math.hypot(p.x - last.x, p.z - last.z); if (d > 4) last.copy(p); else if (d > 0.5) { walked += d; quiet += d; const yaw = Math.atan2(p.x - last.x, p.z - last.z); last.copy(p); if (walked > STEP) { walked = 0; roll(yaw) } }
    for (const l of [...live]) {
      const e = flat(l); if (c.clock.day - l.day >= DAYS && e > 60) { clear(l); continue } const cd = c.cam.camera.position.distanceTo(l.root.position), on = l.near.visible ? cd < 9 : cd < 7.5; near(l, on); if (l.taken) continue
      if (e < 34 && (l.mote -= dt) <= 0) { l.mote = 0.9 + Math.random() * 1.4; burst('spark', v.set(l.x, l.y + l.w * (0.3 + Math.random() * 0.8), l.z), { n: 1, speed: 0.12, up: 0.35, radius: l.w * 0.7 + 0.2, size: 0.1, life: 2.2, gravity: -0.05, colors: [l.r.halo?.[0] ?? '#ffe9a0', '#fffdf0'] }) }
      if (e < 26 && (l.ring -= dt) <= 0) { l.ring = 2.6 + Math.random() * 1.6; const k = 0.25 + 0.55 * smooth(4, 20, e) /* the ear does the rest */; sound('ting', l.it.position, 1.2, k); after(0.17, () => sound('ting', l.it.position, 1.6, k)); l.sway = 1 }
      if (l.sway > 0) { l.sway = Math.max(0, l.sway - dt * 1.1); l.root.rotation.z = Math.sin(l.sway * 14) * 0.1 * l.sway }
    }
    flutter(dt)
  },
}
