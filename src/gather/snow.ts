/** What one gathers at Snow Cross, each by doing something: icicles that ring (and answer a tune), a warm spring that keeps moss and thaws what the ice holds, a tree to hang rowan berries on for the birds, frost flowers for whoever is up at sunrise, firs that drop their cones when shaken. Nothing here can go wrong, only better. */
import * as THREE from 'three'
import type { Ctx, Interactable, ItemDef, System } from '../core/types.ts'
import { heightAt } from '../world/layout.ts'
import { WIDE } from '../world/lands.ts'
import { wideReady } from '../world/wide/ground.ts'
import { TARN } from '../world/wide/plan.ts'
import { clearGround } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { Batch } from './batch.ts'
import { after, burst, collect, contact, ease, note, sound, tween } from './fx.ts'
import { hash1, n3, Sculpt } from './geo.ts'
import { uniforms } from '../core/uniforms.ts'
import { bakeShadows, fixedJobs, updateFixed } from './lod.ts'
import { plantMat } from './materials.ts'
import { extraParts, type Part } from './models.ts'
import { bellItem, birdsTree, bunch, coneItem, finch, firCone, frostFlower, frostItem, frostMat, HOOKS, iceMat, icicle, icicleItem, ledge, LIP, moss, mossItem, rime, rowanItem, SEATS, SHEAF, sheafPole, spring, SPRING_R, springLie, springWater, TEETH, toothX, wing } from './snowmodels.ts'

const LEDGE = { x: 32, z: -394, yaw: Math.PI }, SPRING = { x: 8, z: -376, yaw: 0 }, TREE = { x: -34, z: -400, yaw: 2.8 }
/** Semitones over a low D for each icicle, long ones low. */
const TONES = [12, 4, 16, 0, 7, 19, 2, 14], ANSWER = [3, 4, 2, 0], F0 = 587.33, hz = (i: number) => F0 * 2 ** (TONES[i] / 12)
const MOSS = Array.from({ length: 8 }, (_, i) => { const a = i * 0.785 + 0.35 + 0.3 * hash1(i), r = SPRING_R + 0.72 + 0.4 * hash1(i + 4); return [Math.sin(a) * r, Math.cos(a) * r] as const })
/** On the ice, near the shore that looks at the hamlet: three families. */
const FROST = Array.from({ length: 24 }, (_, i) => { const a = [-1.7, -0.95, -0.2][i % 3] + (hash1(i) - 0.5) * 0.17, r = 21.8 + 3 * hash1(i + 30); return [TARN.x + Math.sin(a) * r, TARN.z + Math.cos(a) * r] as const })
const THAW: [string, string][] = [['cloudberry', 'A cloudberry, from a summer nobody wrote down.'], ['ice-bell', 'A little bell. It has been holding one note all this time.'], ['feather', 'A feather, quite dry inside.'], ['hazelnut', 'A nut. Somebody has been looking for this.'], ['quartz', 'A stone that looked like ice until the ice was gone.']]
const S = { tooth: TEETH.map(() => 0), tune: 0, moss: MOSS.map(() => 0), warm: 0, thaw: 0, hung: 0, hungDay: 0, frost: [] as number[], frostDay: 0, rowan: {} as Record<string, number>, fir: {} as Record<string, number> }
let ctx: Ctx, batch: Batch, awake = 0, jobs: (() => void)[] = []
const V = () => new THREE.Vector3(), day = () => ctx.clock.day, M = new THREE.Matrix4(), A = V(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = V().set(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const spot = (o: { x: number; z: number; yaw: number }, x: number, z: number) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return { x: o.x + x * c + z * s, z: o.z - x * s + z * c } }
const say = (m: string, good = false, icon?: string) => ctx.ui.toast(m, { kind: good ? 'good' : 'info', icon: icon ? ctx.items.icon(icon) : undefined })
const kept = new Map<string, Part[]>(), part = (key: string, make: (s: Sculpt) => void, d = 0.6, mat: THREE.Material = plantMat): Part[] => { let p = kept.get(key); if (!p) { const s = new Sculpt(d); make(s); kept.set(key, p = [{ geo: s.geometry(), mat } as Part]) } return p }
const hold = (name: string, x: number, y: number, z: number, yaw = 0) => { const g = new THREE.Group(); g.name = `gather:${name}`; g.position.set(x, y, z); g.rotation.y = yaw; ctx.spaces.world.scene.add(g); return g }
const use = (x: number, y: number, z: number, radius: number, prompt: () => string | null, interact: () => void, o: Partial<Interactable> = {}) => { const it: Interactable = { space: 'world', position: new THREE.Vector3(x, y, z), radius, priority: 0.15, prompt, interact, ...o }; ctx.interactables.add(it); return it }
const solid = (x: number, z: number, r: number, h: number) => { const y = heightAt(x, z); ctx.spaces.world.colliders.add({ kind: 'circle', x, z, r, y0: y - 1, y1: y + h }) }
const flake = (p: THREE.Vector3, n = 14, r = 0.3) => burst('dust', p, { n, speed: 0.9, up: 0.5, size: 0.16, life: 0.9, radius: r, gravity: 1.6, colors: ['#f4f8ff', '#d9e5f6'] }), toneAt = (p: THREE.Vector3, f: number, len: number, vol: number, reach = 26) => { const d = p.distanceTo(ctx.player.position); if (d < reach) ctx.audio.tone?.(f, len, vol * (1 - d / reach), 'glass') }

// ---------------------------------------------------------------- the ledge that rings
const swing = TEETH.map(() => ({ a: 0, v: 0, hits: 0, grow: 1 })), tip = TEETH.map(V); let played: number[] = [], playedT = 0, call = 5, calls = 0
const whole = (i: number) => day() >= S.tooth[i], teethUp = () => TEETH.filter((_, i) => whole(i)).length
function ring(i: number, vol: number, reach = 26) { swing[i].v += vol * 9; toneAt(tip[i], hz(i), 1.5, vol * 0.5, reach); burst('spark', tip[i], { n: vol > 0.2 ? 5 : 2, speed: 0.4, up: 0.2, size: 0.07, life: 0.6, colors: ['#dff2ff', '#ffffff'] }) }
function snap(i: number, delay = 0) { S.tooth[i] = day() + 2; after(delay, () => { sound('gem', tip[i], 1.3, 0.5); flake(tip[i], 8, 0.1); collect('icicle', tip[i].clone().setY(tip[i].y - 0.2), { size: 0.45, up: 0.3 }) }) }
function strike(i: number) {
  contact('strike', tip[i], () => { swing[i].hits++; ring(i, 0.42); played.push(i); playedT = 3.4; if (played.length > 4) played.shift()
    if (S.tune < day() && played.join() === ANSWER.join()) { S.tune = day(); played = []; TEETH.forEach((_, k) => { if (whole(k)) after(0.5 + k * 0.09, () => ring(k, 0.3)) }); const low = [5, 7, 6].filter(whole); after(1.5, () => low.forEach((k, n) => snap(k, n * 0.16))); after(1.7, () => say('The whole ledge answers, and lets three go, as a present.', true, 'icicle')); return }
    if (swing[i].hits >= 3) { swing[i].hits = 0; snap(i, 0.1) } })
}
function layLedge() {
  const y = heightAt(LEDGE.x, LEDGE.z); /* each as tall as its rock, counted from the ledge's own foot: the ground climbs to one side */ for (const [x, z, r, top] of [[-2.55, -0.6, 0.85, 2.3], [2.5, -0.5, 0.9, 2.3], [3.4, -0.8, 1.0, 1.9], [-3.2, -0.9, 0.85, 1.3], [-1.2, -1.0, 1.0, 2.4], [0.6, -1.0, 1.0, 2.4]]) { const p = spot(LEDGE, x, z); ctx.spaces.world.colliders.add({ kind: 'circle', x: p.x, z: p.z, r, y0: y - 1, y1: y + top }) }
  TEETH.forEach((L, i) => { const p = spot(LEDGE, toothX(i), LIP.z + 0.05); tip[i].set(p.x, y + LIP.y - L * 0.6, p.z); use(p.x, y + LIP.y - L * 0.75, p.z, 1.25, () => whole(i) ? swing[i].hits > 1 ? 'Ring it once more, and it lets go' : 'Ring the icicle' : null, () => strike(i), { priority: 0.25 }) })
}
function moveLedge(dt: number, d: number) {
  const y = heightAt(LEDGE.x, LEDGE.z); if (playedT > 0 && (playedT -= dt) <= 0) { played = []; for (const w of swing) w.hits = 0 }
  // now and then the wind plays the four it likes; whoever plays them after it is answered
  if (d < 52 && S.tune < day() && ANSWER.every(whole) && playedT <= 0 && !ctx.ui.openPanel) { call -= dt; if (call < 0) { call = 9; ANSWER.forEach((k, n) => after(n * 0.42, () => ring(k, 0.16, 60))); if (d < 14 && !calls++) after(2.2, () => say('The wind has played four of them. The same four again, perhaps?')) } }
  TEETH.forEach((L, i) => { const w = swing[i], up = whole(i); w.grow += ((up ? 1 : 0) - w.grow) * Math.min(1, dt * (up ? 0.8 : 30)); w.v += (-w.a * 420 - w.v * 3.2) * dt; w.a += w.v * dt; w.a = clamp(w.a, -0.09, 0.09); if (w.grow < 0.03) return; const p = spot(LEDGE, toothX(i), LIP.z + 0.05); batch.add(part(`tooth${i}-${d < 12 ? 0 : 1}`, s => icicle(s, L, i), d < 12 ? 0.9 : 0.4, iceMat), M.compose(A.set(p.x, y + LIP.y + 0.02, p.z), Q.setFromEuler(E.set(w.a, LEDGE.yaw, w.a * 0.4)), ONE.set(1, w.grow, 1))) }); ONE.setScalar(1)
  // the sun in the ice, now here and now there: seen from the tarn
  if (d < 75 && d > 6 && uniforms.uNight.value < 0.4 && Math.random() < dt * 5) { const i = Math.floor(Math.random() * TEETH.length); if (whole(i)) burst('spark', tip[i], { n: 1, speed: 0.05, up: 0, size: 0.1 + 0.3 * ss(8, 45, d), life: 0.5, radius: 0.15, gravity: 0, colors: ['#ffffff', '#dff2ff'] }) }
}

// ---------------------------------------------------------------- the spring
let gy = 0, lie = (_x: number, _z: number) => 0, water: THREE.Mesh, thawing = -1, bath = 0; const old = (x: number, z: number) => heightAt(SPRING.x + x, SPRING.z + z) - gy, LEVEL = -0.075, pool = V(), mossPop = MOSS.map(() => 1)
function laySpring() {
  let hi = -99; for (let x = -3.2; x <= 3.2; x += 0.2) for (let z = -3.2; z <= 3.2; z += 0.2) if (Math.hypot(x, z) < 2.6) hi = Math.max(hi, heightAt(SPRING.x + x, SPRING.z + z)); gy = hi + 0.26; const l = springLie(old); lie = l.H
  ctx.spaces.world.platforms.add((x, z) => { const u = x - SPRING.x, v = z - SPRING.z; return u * u + v * v > 57 ? -Infinity : gy + lie(u, v) }); pool.set(SPRING.x, gy + LEVEL, SPRING.z)
  const near = () => { const P = ctx.player.position, u = P.x - SPRING.x, v = P.z - SPRING.z; return l.rim(u, v) < 0.75 }
  edge = use(SPRING.x, gy + 0.35, SPRING.z, 2.2, () => !near() || thawing >= 0 ? null : ctx.inventory.count('icicle') ? 'Lay an icicle in the warm water' : S.warm < day() ? 'Warm your paws' : null, () => {
    const P = ctx.player.position, u = P.x - SPRING.x, v = P.z - SPRING.z, r = Math.hypot(u, v) || 1, w = Math.max(0.5, Math.min(1.7, r - 0.9)), p = new THREE.Vector3(SPRING.x + u / r * w, gy + LEVEL, SPRING.z + v / r * w)
    if (ctx.inventory.count('icicle')) { if (!ctx.inventory.remove('icicle', 1)) return; contact('place', p, () => { thawing = 0; melt.copy(p); sound('water', p, 1.5, 0.5); burst('drop', p, { n: 6, speed: 0.6, up: 0.9, size: 0.06, colors: ['#bfeee6', '#ffffff'] }) }); return }
    contact('place', p, () => { S.warm = day(); sound('water', p, 0.8, 0.5); bath = 3; burst('ring', p.clone().setY(p.y + 0.02), { n: 1, speed: 0, up: 0, radius: 0, size: 1.1, life: 0.9, gravity: 0, colors: ['#dff7f0'] }); say('It goes up to the ears. Even the tail is glad of it.') }) }, { priority: 0.3 })
  MOSS.forEach(([x, z], i) => { const X = SPRING.x + x, Z = SPRING.z + z; use(X, gy + lie(x, z) + 0.2, Z, 1.35, () => day() >= S.moss[i] ? 'Lift a cushion of moss' : null, () => { const p = new THREE.Vector3(X, gy + lie(x, z) + 0.12, Z); contact('pluck', p, () => { S.moss[i] = day() + 3; sound('pluck', p, 0.6, 0.7); burst('dust', p, { n: 7, speed: 0.5, up: 0.5, size: 0.1, colors: ['#7c6a5c', '#93a452'] }); collect('spring-moss', p.clone(), { size: 0.4 }) }) }) })
}
/** Thin breaths of it, rising, spreading and gone. */
const wisps: THREE.Sprite[] = []
/** Steam near the water, and a tall slow plume that shows over the ridges between here and the houses. */
const PLUMES = 16
function layWisps() { const N = 64, D = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1, e = Math.max(0, 1 - Math.hypot(x, y)), n = 0.5 * n3(x * 2.2 + 5, y * 1.5, 1) + 0.32 * n3(x * 5, y * 3.4, 4) + 0.18 * n3(x * 11, y * 8, 7); D.set([255, 255, 255, 255 * e * e * (3 - 2 * e) * ss(0.3, 0.72, n)], (j * N + i) * 4) } const map = new THREE.DataTexture(D, N, N); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true; for (let i = 0; i < 11 + PLUMES; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, color: '#f2f0f6' })); s.userData.noReflect = true; s.name = 'gather:steam'; ctx.spaces.world.scene.add(s); wisps.push(s) } }
function steam(d: number) { const night = uniforms.uNight.value, more = bath > 0 ? 1.7 : 1; wisps.forEach((s, i) => { if (i >= 11) { const j = i - 11, c = ctx.time * 0.045 + j / PLUMES, n = Math.floor(c), t = c - n, sway = Math.sin(ctx.time * 0.11 + t * 3.1) * t, w = 2 + 5 * t; s.visible = d < 170; s.position.set(SPRING.x + 0.6 * Math.sin(j * 2.4 + n) + 2.6 * t * t + 1.1 * sway, gy + 0.6 + 12.5 * t, SPRING.z + 0.6 * Math.cos(j * 2.4 + n) + 0.8 * sway); s.scale.set(w, w * 1.35, 1); s.material.rotation = j * 1.9 + t * 0.7; s.material.opacity = 0.95 * more * ss(0, 0.1, t) * (1 - t) ** 0.6 * (1 - 0.6 * night) * ss(3, 9, d); return } s.visible = d < 90; if (!s.visible) return; const c = ctx.time * (0.1 + 0.03 * hash1(i)) + hash1(i * 3), n = Math.floor(c), t = c - n, a = hash1(n * 7 + i) * 6.28, r = 1.7 * Math.sqrt(hash1(n * 3 + i * 5)); s.position.set(SPRING.x + Math.sin(a) * r + 0.7 * t * t, gy + 0.15 + 1.9 * t, SPRING.z + Math.cos(a) * r + 0.2 * t); const w = 0.8 + 1.9 * t; s.scale.set(w, w * 1.5, 1); s.material.rotation = (hash1(n + i) - 0.5) * 1.2 + t * 0.5; s.material.opacity = 0.62 * more * Math.sin(Math.PI * Math.sqrt(t)) * (1 - 0.65 * night) }) }
const melt = V(); let edge: Interactable | null = null
function moveSpring(dt: number, d: number) {
  if (edge && d < 9) { const P = ctx.player.position, r = Math.max(0.1, d), q = Math.min(1, 1.9 / r); edge.position.set(SPRING.x + (P.x - SPRING.x) * q, gy + 0.3, SPRING.z + (P.z - SPRING.z) * q) } if (water) water.position.y = gy + LEVEL + 0.004 * Math.sin(ctx.time * 1.7); bath = Math.max(0, bath - dt); steam(d); 
  if (thawing >= 0) { thawing += dt; const k = clamp(thawing / 3.4), y = gy + LEVEL + 0.02 * Math.sin(ctx.time * 4); if (k < 1) batch.add(part('melting', s => icicle(s, 0.55, 4), 0.7, iceMat), M.compose(A.set(melt.x, y, melt.z), Q.setFromEuler(E.set(0, ctx.time * 0.7, 1.52)), ONE.set(1 - 0.75 * k, 1 - 0.6 * k, 1 - 0.75 * k))); ONE.setScalar(1); if (Math.floor(thawing * 3) !== Math.floor((thawing - dt) * 3)) toneAt(melt, 1100 + 260 * Math.floor(thawing * 3), 0.25, 0.1)
    if (k >= 1) { thawing = -1; const n = S.thaw++, find = n % 2 === 0 ? THAW[(n / 2) % THAW.length] : null, p = melt.clone(); sound('water', p, 1.8, 0.4); if (!find) { say('Water, and very glad of the company. The next one looks cloudier.'); return } sound('discover', p, 1.1, 0.5); burst('spark', p, { n: 12, speed: 0.8, up: 1.2, size: 0.1, colors: ['#dff2ff', '#ffe9b0'] }); collect(find[0], p, { size: 0.42, up: 0.6 }); after(0.5, () => say(find[1], true, find[0])) } }
  MOSS.forEach(([x, z], i) => { const here = day() >= S.moss[i]; mossPop[i] += ((here ? 1 : 0.22) - mossPop[i]) * Math.min(1, dt * 9); const r = Math.hypot(ctx.player.position.x - SPRING.x - x, ctx.player.position.z - SPRING.z - z), lod = r < 7 ? 0 : r < 18 ? 1 : 2, w = 0.9 + 0.5 * hash1(i + 2), k = ease.out(clamp(mossPop[i])); batch.add(part(`moss${i % 2}-${lod}`, s => moss(s, i % 2 * 5 + 1), [0.8, 0.36, 0.16][lod]), M.compose(A.set(SPRING.x + x, gy + lie(x, z) - 0.02, SPRING.z + z), Q.setFromAxisAngle(UP, i * 2.4), ONE.set(w * (0.6 + 0.4 * k), w * k, w * (0.6 + 0.4 * k)))) }); ONE.setScalar(1)
}

// ---------------------------------------------------------------- berries for the birds
interface Bird { p: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; t: number; hop: number; yaw: number; away: number }
const birds: (Bird | null)[] = HOOKS.map(() => null), CHORD = [0, 4, 7, 12, 16]
const treeY = () => heightAt(TREE.x, TREE.z), hook = (i: number, h: readonly (readonly [number, number, number])[] | [number, number, number][] = HOOKS) => { const p = spot(TREE, h[i][0], h[i][2]); return new THREE.Vector3(p.x, treeY() + h[i][1], p.z) }
const chirp = (i: number, at: THREE.Vector3, vol = 0.16) => { const f = 1568 * 2 ** (CHORD[i] / 12); toneAt(at, f, 0.16, vol); after(0.14, () => toneAt(at, f * 1.122, 0.22, vol * 0.8)) }
function arrive(i: number, delay: number) { after(delay, () => { if (!(S.hung & 1 << i) || birds[i]) return; const to = hook(i, SEATS), a = i * 1.3; birds[i] = { p: V(), from: to.clone().add(new THREE.Vector3(Math.sin(a) * 9, 6 + i, Math.cos(a) * 9)), to, t: 0, hop: 0, yaw: 0, away: 0 } }) }
function layTree() {
  solid(TREE.x, TREE.z, 0.24, 2.2); { const p = spot(TREE, SHEAF.x, SHEAF.z); solid(p.x, p.z, 0.09, 5.2) } const y = treeY(); use(TREE.x, y + 1.3, TREE.z, 2.2, () => S.hungDay && S.hungDay < day() ? 'See what the birds have left' : S.hung === 31 ? null : ctx.inventory.count('rowan') ? S.hung ? 'Hang another bunch' : 'Hang a bunch for the birds' : S.hung ? null : 'A tree for birds, and nothing on it. Rowan berries would do', () => {
    if (S.hungDay && S.hungDay < day()) { const n = HOOKS.filter((_, i) => S.hung & 1 << i).length, p = new THREE.Vector3(TREE.x + 0.5, y + 0.3, TREE.z + 0.5); S.hung = 0; S.hungDay = 0; birds.fill(null); contact('pick', p, () => { collect('feather', p.clone()); if (n > 2) collect('fir-cone', p.clone(), { delay: 0.15 }); if (n > 4) collect(['quartz', 'moonstone', 'aquamarine'][day() % 3], p.clone(), { delay: 0.3 }); say(n > 4 ? 'All eaten, and paid for in the way birds pay: with whatever shines.' : 'All eaten. They left something, and it is not a complaint.', true) }); return }
    const i = HOOKS.findIndex((_, k) => !(S.hung & 1 << k)); if (i < 0 || !ctx.inventory.remove('rowan', 1)) return; const p = hook(i); contact('place', p, () => { S.hung |= 1 << i; S.hungDay = day(); sound('place', p, 1.4, 0.5); sound('rustle', p, 1.5, 0.3); flake(p, 6, 0.15); arrive(i, 1.4 + hash1(i + day()) * 1.4); if (S.hung === 31) { after(5.2, () => birds.forEach((b, k) => b && after(k * 0.16, () => chirp(k, b.p, 0.24)))); after(6.4, () => say('Five bunches, five guests. Look again tomorrow.', true, 'rowan')) } }) }, { priority: 0.25, tells: () => !(S.hungDay && S.hungDay < day()) && !ctx.inventory.count('rowan') })
}
/** A flock that wheels round the sheaf and sits on it by turns: seen from the houses, and the reason to come and look. */
const FLOCK = 9, flying = (p: THREE.Vector3, yaw: number, t: number, size: number, bank = 0) => { const beat = Math.sin(t * 19) * (Math.sin(t * 2.3) > -0.55 ? 1 : 0.12); batch.add(part('finch', () => {}, 1), M.compose(A.copy(p), Q.setFromEuler(E.set(0.75, yaw, bank, 'YXZ')), ONE.setScalar(size))); const body = M.clone(); for (const e of [-1, 1]) batch.add(part('wing', () => {}, 1), M.copy(body).multiply(W.makeTranslation(e * 0.05, 0.13, 0.0)).multiply(W2.makeRotationFromEuler(E.set(-0.75, 0, e * (0.15 + 0.85 * beat), 'XYZ'))).multiply(W3.makeRotationY(e < 0 ? Math.PI : 0))); ONE.setScalar(1) }, W = new THREE.Matrix4(), W2 = new THREE.Matrix4(), W3 = new THREE.Matrix4(), fp = V(), fq = V()
const flockAt = (i: number, t: number, o: THREE.Vector3, top: number) => { const a = t * (0.62 + 0.1 * hash1(i)) + i * 0.75, R = 2.4 + 2.2 * hash1(i + 9) + 0.8 * Math.sin(t * 0.4 + i); return o.set(Math.sin(a) * R, top + 0.7 + 1.7 * hash1(i + 3) + 0.5 * Math.sin(t * 0.9 + i * 2), Math.cos(a) * R) }
let chat = 2
function moveFlock(dt: number, d: number) {
  const h = ctx.clock.hour; if (h < 6.4 || h > 17.6) return; const o = spot(TREE, SHEAF.x, SHEAF.z), y = heightAt(o.x, o.z), T = ctx.time, big = 1.25 + 0.9 * ss(16, 55, d)
  for (let i = 0; i < FLOCK; i++) { const t = T + i * 7, cyc = (T / 17 + i * 0.37) % 1, sit = ss(0.52, 0.6, cyc) * ss(0.99, 0.91, cyc), a = i * 2.4; flockAt(i, t, fp, SHEAF.y); flockAt(i, t + 0.1, fq, SHEAF.y); const yaw = Math.atan2(fq.x - fp.x, fq.z - fp.z); if (sit > 0) fp.lerp(fq.set(Math.sin(a) * 0.36, SHEAF.y + 0.62 + 0.12 * hash1(i), Math.cos(a) * 0.36), sit); fp.x += o.x; fp.y += y; fp.z += o.z
    if (sit < 0.999) flying(fp, yaw, t, big, 0.3); else { batch.add(part('finch', () => {}, 1), M.compose(A.copy(fp), Q.setFromEuler(E.set(Math.sin(T * 2.2 + i * 3) > 0.7 ? 0.6 : 0, a + Math.PI + 0.5 * Math.sin(Math.floor(T * 0.7 + i) * 2.1), 0, 'YXZ')), ONE.setScalar(big))); ONE.setScalar(1) } }
  chat -= dt; if (chat < 0 && d < 55 && !ctx.ui.openPanel) { chat = 1.4 + Math.random() * 3.2; const f = 1568 * 2 ** (CHORD[Math.floor(Math.random() * 5)] / 12); fp.set(o.x, y + SHEAF.y, o.z); toneAt(fp, f, 0.14, 0.09, 60); after(0.13, () => { fp.set(o.x, y + SHEAF.y, o.z); toneAt(fp, f * 1.122, 0.18, 0.07, 60) }) }
}
function moveBirds(dt: number, d: number) {
  const P = ctx.player.position, lod = d < 9 ? 0 : 1; HOOKS.forEach((_, i) => { if (!(S.hung & 1 << i)) return; const h = hook(i), eaten = S.hungDay < day() ? 0.35 : 1; batch.add(part(`bunch-${lod}`, s => bunch(s), [0.7, 0.28][lod]), M.compose(h.setY(h.y - 0.1), Q.setFromAxisAngle(UP, i), ONE.setScalar(eaten))); ONE.setScalar(1)
    const b = birds[i]; if (!b) { if (S.hungDay === day() && ctx.clock.hour > 6.5 && ctx.clock.hour < 18 && Math.random() < dt * 0.4) arrive(i, 0); return }
    b.t += dt; const k = clamp(b.t / 1.9), run = Math.hypot(ctx.player.velocity.x, ctx.player.velocity.z) > 5 && d < 4.5; if (run && !b.away && k >= 1) { b.away = 0.01; sound('rustle', b.p, 2, 0.3) } if (b.away) { b.away += dt; if (b.away > 1.6) { birds[i] = null; return } }
    const e = b.away ? 1 - ease.in(clamp(b.away / 1.5)) : ease.out(k), fly = k < 1 || !!b.away; b.p.lerpVectors(b.from, b.to, e); if (fly) b.p.y += Math.sin(e * Math.PI) * 0.5 + 0.05 * Math.sin(b.t * 30); if (k >= 1 && b.t - dt < 1.9) { chirp(i, b.p); flake(b.p, 3, 0.06) } if (!fly && Math.random() < dt * 0.09) chirp(i, b.p, 0.08)
    if (!fly) { b.hop -= dt; if (b.hop < 0) { b.hop = 1.2 + Math.random() * 2.5; b.yaw = Math.atan2(h.x - b.p.x, h.z - b.p.z) + (Math.random() - 0.5) * 2.2 } } else { const s = b.away ? -1 : 1; b.yaw = Math.atan2((b.to.x - b.from.x) * s, (b.to.z - b.from.z) * s) } const peck = !fly && b.hop > 0.3 && b.hop < 0.6 ? 0.5 : 0, y = b.p.y + (!fly && b.hop > 0.9 && b.hop < 1.05 ? 0.03 : 0)
    batch.add(part('finch', () => {}, 1), M.compose(A.set(b.p.x, y, b.p.z), Q.setFromEuler(E.set(peck + (fly ? 0.5 : 0), b.yaw, fly ? 0.35 * Math.sin(b.t * 34) : 0, 'YXZ')), ONE.setScalar(1.15))); ONE.setScalar(1); void P })
}

// ---------------------------------------------------------------- frost flowers
/** 0 none, 1 open: they come with the last cold of the night and go when the sun has reached the ice. */
const bloom = () => { const h = ctx.clock.hour; return h < 12 ? ss(4.6, 5.6, h) * ss(8.9, 8.1, h) : 0 }, frostY = () => TARN.y + 0.015; let near = -1, flower: Interactable | null = null
const mine = (i: number) => S.frostDay === day() && S.frost.includes(i)
function layFrost() {
  flower = use(0, 0, 0, 1.5, () => near < 0 ? null : 'Lift the frost flower, holding your breath', () => { const i = near; if (i < 0) return; const p = new THREE.Vector3(FROST[i][0], frostY() + 0.08, FROST[i][1]); contact('pick', p, () => { if (S.frostDay !== day()) { S.frostDay = day(); S.frost = [] } S.frost.push(i); toneAt(p, 1760, 0.8, 0.14); toneAt(p, 2637, 1.1, 0.08); burst('spark', p, { n: 9, speed: 0.35, up: 0.4, size: 0.07, life: 0.9, colors: ['#ffffff', '#cfe4ff', '#ffe2c8'] }); collect('frost-flower', p.clone(), { size: 0.36, up: 0.3 }); if (S.frost.length === 1) say('It does not melt. You were very careful.', true, 'frost-flower') }) }, { priority: 0.2, hold: 0.8 })
  const [x, z] = [TARN.x + Math.sin(-0.95) * 23, TARN.z + Math.cos(-0.95) * 23]; use(x, frostY() + 0.3, z, 3.2, () => bloom() > 0.3 ? null : 'Needles of frost. They open into flowers at sunrise', () => {}, { priority: -0.1, tells: () => true })
}
function moveFrost(d: number) {
  const P = ctx.player.position, b = bloom(); near = -1; let best = 1.4; if (d > 70) return; FROST.forEach(([x, z], i) => { if (mine(i)) return; const r = Math.hypot(P.x - x, P.z - z); if (b > 0.5 && r < best) { best = r; near = i } const lod = r < 7 ? 0 : r < 20 ? 1 : 2, w = 0.85 + 0.5 * hash1(i * 3), k = 0.16 + 0.84 * b; batch.add(part(`frost${i % 3}-${lod}`, s => frostFlower(s, i % 3), [0.8, 0.35, 0.16][lod], frostMat), M.compose(A.set(x, frostY(), z), Q.setFromAxisAngle(UP, i * 2.1), ONE.set(w * (0.45 + 0.55 * k), w * k, w * (0.45 + 0.55 * k)))); if (i % 2 === 0) batch.add(part(`rime${i % 3}-${lod ? 1 : 0}`, s => rime(s, i % 3), lod ? 0.2 : 0.8, frostMat), M.compose(A.set(x + 0.2, frostY(), z), Q.setFromAxisAngle(UP, i), ONE.set(1, 0.25 + 0.75 * k, 1))) }); ONE.setScalar(1)
  if (near >= 0 && flower) flower.position.set(FROST[near][0], frostY() + 0.15, FROST[near][1])
}

// ---------------------------------------------------------------- rowans and firs, as they stand
interface Stood { x: number; y: number; z: number; s: number; key: string } let rowans: Stood[] = [], firs: Stood[] = [], tree: Stood | null = null, bush: Stood | null = null, readAt = V().set(1e9, 0, 0)
interface Cone { p: THREE.Vector3; to: number; v: number; vx: number; vz: number; yaw: number; t: number; key: string } const cones: Cone[] = []; let run = 0, runT = 0
const here = (id: string): Stood[] => { const w = (window as unknown as { __sower?: { where(id: string): number[][] } }).__sower; if (!w) return []; const P = ctx.player.position; return w.where(id).filter(q => Math.hypot(q[0] - P.x, q[2] - P.z) < 16).map(q => ({ x: q[0], y: q[1], z: q[2], s: q[3], key: `${Math.round(q[0] * 2)},${Math.round(q[2] * 2)}` })) }
function layWoods() {
  const it = use(0, -99, 0, 2.1, () => bush && !(S.rowan[bush.key] > day()) ? 'Take a bunch of rowan berries' : null, () => { const b = bush; if (!b) return; const p = it.position.clone(); contact('pluck', p, () => { S.rowan[b.key] = day() + 3; sound('pluck', p, 1.1, 0.8); flake(p, 12, 0.35); for (let k = 0; k < 2; k++) collect('rowan', p.clone(), { delay: k * 0.14, size: 0.36 }); if (!told) { told = 1; after(0.8, () => say('Two bunches. The rest is for the birds; it is agreed.')) } }) }, { priority: 0.12 }), ft = use(0, -99, 0, 2.6, () => tree && !(S.fir[tree.key] > day()) ? 'Shake the fir' : null, () => shakeFir(), { priority: 0.05 }); berryAt = it; firAt = ft
}
let told = 0, berryAt: Interactable, firAt: Interactable
function shakeFir() {
  const f = tree; if (!f) return; const at = firAt.position.clone(), P = ctx.player.position, a0 = Math.atan2(P.x - f.x, P.z - f.z); contact('shake', at, () => { S.fir[f.key] = day() + 2; sound('rustle', at, 0.55, 1); for (let k = 0; k < 7; k++) after(k * 0.07, () => flake(new THREE.Vector3(f.x + Math.sin(k * 2.4) * 1.2, f.y + 3.4 - k * 0.35, f.z + Math.cos(k * 2.4) * 1.2), 9, 0.7))
    const n = 4 + Math.floor(hash1(Math.round(f.x * 7 + f.z * 3) + day()) * 3); for (let k = 0; k < n; k++) { const a = a0 + (k - (n - 1) / 2) * 0.62 + (hash1(k + day()) - 0.5) * 0.3, r = (1.9 + 1.3 * hash1(k * 5 + 1)) * Math.min(1.2, f.s), x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r; cones.push({ p: new THREE.Vector3(f.x + Math.sin(a) * r * 0.55, f.y + 3.2 + 0.5 * hash1(k), f.z + Math.cos(a) * r * 0.55), to: ctx.spaces.world.groundAt(x, z, f.y + 2), v: 0, vx: Math.sin(a) * r * 0.45 / 0.8, vz: Math.cos(a) * r * 0.45 / 0.8, yaw: a * 3 + k, t: -0.35 - k * 0.13, key: f.key }) } })
}
function moveWoods(dt: number) {
  const P = ctx.player.position; if (readAt.distanceTo(P) > 6) { readAt.copy(P); rowans = here('rowan'); firs = here('fir').filter(f => f.s > 0.5) }
  bush = null; tree = null; let b = 1.9, t = 2.3; for (const q of rowans) { const r = Math.hypot(P.x - q.x, P.z - q.z); if (r < b) { b = r; bush = q } } if (bush) { const k = Math.min(0.75, b) / (b || 1); berryAt.position.set(bush.x + (P.x - bush.x) * k, bush.y + 1.05 * bush.s, bush.z + (P.z - bush.z) * k) } else for (const q of firs) { const r = Math.hypot(P.x - q.x, P.z - q.z); if (r < t) { t = r; tree = q } } if (tree) firAt.position.set(tree.x, P.y + 1.1, tree.z)
  if (runT > 0 && (runT -= dt) <= 0) run = 0
  for (let i = cones.length; i--;) { const c = cones[i]; c.t += dt; if (c.t > 0 && c.p.y > c.to) { c.v -= 11 * dt; c.p.y += c.v * dt; c.p.x += c.vx * dt; c.p.z += c.vz * dt; const g = ctx.spaces.world.groundAt(c.p.x, c.p.z, c.p.y + 1); if (c.p.y <= g) { c.p.y = c.to = g; sound('place', c.p, 0.7 + 0.1 * (i % 4), 0.35); flake(c.p, 9, 0.12); c.t = 100 } }
    if (c.t >= 100 && Math.hypot(P.x - c.p.x, P.z - c.p.z) < 0.85) { cones.splice(i, 1); runT = 3; sound('pluck', c.p, note(run++), 0.6); flake(c.p, 5, 0.08); collect('fir-cone', c.p.clone(), { size: 0.32 }); continue } if (Math.hypot(P.x - c.p.x, P.z - c.p.z) > 60) { cones.splice(i, 1); continue }
    if (c.t < 0) continue; const lying = c.t >= 100; batch.add(part('cone', s => firCone(s, 0.24), 0.6), M.compose(A.set(c.p.x, c.p.y + (lying ? 0 : 0.1), c.p.z), Q.setFromEuler(E.set(0, c.yaw, lying ? 0.5 : c.t * 9)), ONE)) }
}

// ---------------------------------------------------------------- waking: nothing is built until somebody is on the way
function wake() {
  awake = 1; part('finch', () => {}, 1)[0].geo = finch(); part('wing', () => {}, 1)[0].geo = wing(); const lh = hold('ice-ledge', LEDGE.x, heightAt(LEDGE.x, LEDGE.z), LEDGE.z, LEDGE.yaw), sh = hold('warm-spring', SPRING.x, gy, SPRING.z), th = hold('birds-tree', TREE.x, treeY(), TREE.z, TREE.yaw), po = spot(TREE, SHEAF.x, SHEAF.z), ph = hold('sheaf', po.x, heightAt(po.x, po.z), po.z, TREE.yaw + 0.4)
  jobs.push(...fixedJobs(ctx, ph, sheafPole, { near: 1.3, far: 4 }), ...fixedJobs(ctx, lh, ledge, { near: 1.4, far: 2 }), ...fixedJobs(ctx, th, birdsTree, { near: 1.3, far: 2 }), ...fixedJobs(ctx, sh, () => spring(old), { near: 1.4, far: 1.6, shadow: false }), () => { water = new THREE.Mesh(springWater(old, LEVEL), new THREE.MeshStandardMaterial({ color: '#1f8f98', roughness: 0.16, metalness: 0, transparent: true, opacity: 0.42 })); water.position.copy(pool); water.receiveShadow = true; ctx.spaces.world.scene.add(water); layWisps() }, () => bakeShadows(ctx.spaces.world.scene, 'gather:snow-shadows'))
}
const DEFS: ItemDef[] = [
  { id: 'rowan', category: 'fruit', name: 'Rowan berries', value: 9, rarity: 1, color: '#d8402a', desc: 'Too sharp for you and exactly right for a bird. Good in jelly, with sugar and patience.' } as ItemDef,
  { id: 'fir-cone', category: 'material', name: 'Fir cone', value: 6, rarity: 1, color: '#b98355', desc: 'It shuts before rain and is never wrong. For a fire, a wreath, or a pocket.' } as ItemDef,
  { id: 'icicle', category: 'material', name: 'Icicle', value: 12, rarity: 1, color: '#bfe0f0', desc: 'It keeps, up here and in a cold bag. For a drink in summer. Some have something in them.' } as ItemDef,
  { id: 'spring-moss', category: 'flower', name: 'Spring moss', value: 18, rarity: 1, color: '#9db24a', desc: 'It has never been cold in its life. For a pot, a shelf, or a sleeping stone.' } as ItemDef,
  { id: 'frost-flower', category: 'flower', name: 'Frost flower', value: 70, rarity: 2, color: '#cfe4ff', desc: 'Grew in the last hour of the night and was gone by breakfast, except for this one.' } as ItemDef,
  { id: 'ice-bell', category: 'gem', name: 'Bell from the ice', value: 90, rarity: 2, color: '#b9c4d4', desc: 'Somebody small lost it on a sledge. It rings a little flat, from the cold.' } as ItemDef,
]
const MAKE: Record<string, (s: Sculpt) => void> = { rowan: rowanItem, 'fir-cone': coneItem, icicle: icicleItem, 'spring-moss': mossItem, 'frost-flower': frostItem, 'ice-bell': bellItem }, itemPart = (id: string, lod: number) => part(`item-${id}-${lod}`, s => { MAKE[id](s); s.fit(1) }, [1, 0.5, 0.25, 0.12][lod])
const model = (id: string) => { const g = new THREE.Group(), m = new THREE.Mesh(itemPart(id, 0)[0].geo, plantMat); m.castShadow = m.receiveShadow = true; g.add(m); return g }
extraParts.push((id, lod) => WIDE && MAKE[id] ? itemPart(id, lod) : null)
export const snowTest = { S, cost: [] as number[], at: { ledge: LEDGE, spring: SPRING, tree: TREE }, spot, FROST, MOSS, ANSWER, tip, cones, birds, bloom, get awake() { return awake === 2 }, get rowans() { return rowans }, get firs() { return firs }, get thawing() { return thawing } }
export const snowSystem: System = {
  name: 'gather-snow',
  setup(c) {
    ctx = c; if (!WIDE) return; c.items.register(DEFS.map(d => ({ ...d, build: () => model(d.id), tags: ['snow'] }))); if (!wideReady()) return
    for (const [x, z, r] of [[LEDGE.x, LEDGE.z, 5], [SPRING.x, SPRING.z, 6], [TREE.x, TREE.z, 2]]) { clearGround(x, z, r); removeShrubs(x, z, r + 1) }
    layLedge(); laySpring(); layTree(); layFrost(); layWoods(); batch = new Batch('gather:snow', true); c.spaces.world.scene.add(batch.group)
    c.save.slice<typeof S>('snow-gather', { save: () => { for (const o of [S.rowan, S.fir]) for (const k in o) if (o[k] <= day()) delete o[k]; return { ...S } }, load: d => { S.tooth = TEETH.map((_, i) => d.tooth?.[i] ?? 0); S.moss = MOSS.map((_, i) => d.moss?.[i] ?? 0); S.tune = d.tune ?? 0; S.warm = d.warm ?? 0; S.thaw = d.thaw ?? 0; S.hung = (d.hung ?? 0) & 31; S.hungDay = d.hungDay ?? 0; S.frost = Array.isArray(d.frost) ? [...d.frost] : []; S.frostDay = d.frostDay ?? 0; S.rowan = { ...d.rowan }; S.fir = { ...d.fir }; birds.fill(null) } })
  },
  update(c, dt) {
    if (!batch || c.space.id !== 'world') return; const p = c.player.position, dL = Math.hypot(p.x - LEDGE.x, p.z - LEDGE.z), dS = Math.hypot(p.x - SPRING.x, p.z - SPRING.z), dT = Math.hypot(p.x - TREE.x, p.z - TREE.z), dF = Math.hypot(p.x - TARN.x, p.z - TARN.z), far = Math.min(dL, dS, dT, dF)
    if (!awake) { if (far < 240) wake(); return } if (jobs.length) { const t = performance.now(); jobs.shift()!(); snowTest.cost.push(Math.round(performance.now() - t)); if (!jobs.length) awake = 2; return }
    if (far > 260) { batch.group.visible = false; return } updateFixed(c); batch.group.visible = true; batch.begin()
    if (dL < 90) moveLedge(dt, dL); if (dS < 175) moveSpring(dt, dS); if (dT < 80) moveBirds(dt, dT); if (dT < 110) moveFlock(dt, dT); moveFrost(dF); moveWoods(dt); batch.end()
  },
}
