/**
 * Behind the village clock: Wick's room in the gable of the Post Office, with the dial itself for a window. Two benches, two beds, and one handle that was made for two.
 * It is somebody's home, so nothing here is the player's: the furniture is put in when they enter and taken out when they leave, and none of it is saved.
 */
import * as THREE from 'three'
import type { Ctx, CritterRig, Interactable, System } from '../core/types.ts'
import { bigClock } from '../core/bigclock.ts'
import { doorstep } from '../core/doorstep.ts'
import { dev } from '../core/dev.ts'
import { S as shop, did } from '../shop/state.ts'
import { WICK } from '../shop/people/c.ts'
import { doors, GRIP } from '../shop/people/rooms.ts'
import { body } from '../shop/folk.ts'
import { bubble } from '../shop/bubble.ts'
import { Build, CLOTHS, S, WOODS, type Surf } from './geo.ts'
import { BARREL, CLOCKS, CRANK, IVO_DIAL, PEND, TRAIN, wheel } from './items/clockroom.ts'
import { type Placed, hang, home, on, own, put, refresh } from './home.ts'
import { owned, planChanged } from './plan.ts'
import { state as light, sunCol, zoneNow } from './light.ts'
import { reprobe } from './mirror.ts'
import { finishBuild } from './index.ts'
import { sheet, type Sheet } from './sheets.ts'

const ID = 'clockroom' as const, CX = 190, R = 1.25, CY = 2.17, ZD = 3.07, TAU = Math.PI * 2
/** The door of the Post Office, and which way one comes out of it. */
const DOOR = { x: 99.75, z: 96.75, yaw: -0.72 }
let ctx: Ctx, bits: Interactable[] = [], wick: CritterRig | null = null
/** What has been done here. `up`: how far the weight is wound; `at`: when that was, in days; `ivo`: how the clock on Ivo's bench was set. */
const st = { up: 0.42, at: 0, ivo: '' as '' | 'right' | 'slow' }
const steps = () => shop.people.wick?.story ?? 0, backAgain = () => steps() >= 5, invited = () => shop.did.includes('room-wick')
let grips = 0
const now = () => ctx.clock.day + ctx.clock.hour / 24, wound = () => Math.max(0.06, st.up - Math.max(0, now() - st.at) * 0.4)
/** Up here he works, and here he sleeps. */
const doing = (): 'bed' | 'bench' | null => { const b = body('wick'); return !b ? null : b.inside ? 'bed' : !b.busy && b.stop?.at === 'clock' ? 'bench' : null }

// ---------------------------------------------------------------- what stands here
let movement: Placed
/** Where the clock stands on Ivo's bench: at the end nearest Wick's, half out from under the sheet. */
const IVO: [number, number] = [CX - 2.52, 0.86]
function furnish() {
  put('rug-rope', ID, CX - 0.1, -0.35); movement = put('_movement', ID, CX + 2.3, 1.62, -90)
  put('_wick-bench', ID, CX - 2.62, 1.95, 90); put('milking-stool', ID, CX - 1.95, 1.9, 20)
  put('_ivo-bench', ID, CX - 2.62, 0.36, 90); put('_ivo-clock', ID, ...IVO, 78).y = 0.775; put('_cap', ID, CX + 2.42 - 0.435, -2.08 + 0.9, -100).y = 0.6; if (backAgain()) put('milking-stool', ID, CX - 1.98, 0.3, 50)
  put('_wick-bed', ID, CX - 2.42, -2.08); put('_bedside', ID, CX - 1.68, -2.84); put('_ivo-bed', ID, CX + 2.42, -2.08)
  put('_hatch', ID, CX, -2.55); const t = put('bistro-table', ID, CX + 1.75, -0.42); put('bentwood-chair', ID, CX + 1.14, -0.42, 88); put('bentwood-chair', ID, CX + 1.8, 0.2, 176); on(t, 'cup-on-table', -0.17, 0.02, 40); on(t, 'cup-on-table', 0.12, 0.13, -60)
  hang('_wall-clocks', ID, 'n', CX, 1.2); hang('_tool-wall', ID, 'w', 1.95, 1.18); hang('_letters', ID, 'w', -1.75, 1.3); hang(steps() >= 4 ? '_numbers-gap' : '_numbers', ID, 'w', 2.8, 1.2); hang('_case-shelf', ID, 'w', 0.36, 1.45); hang('_west-front', ID, 'e', -0.55, 1.02)
  put('hall-bench', ID, CX - 0.35, 2.74, 180); put('grandfather-clock', ID, CX - 1.75, 2.9, 180); put('boots', ID, CX + 1.0, -2.75, 10); hang('coat-hooks', ID, 'n', CX + 1.05, 0.98); put('log-basket', ID, CX + 2.68, -0.98); put('rug-runner', ID, CX - 1.9, 1.15, 90); put('book-stack', ID, CX - 2.7, -0.75, 30)
  put('orchard-pendant', ID, CX - 1.1, 0.1)
  if (backAgain()) put('_angel', ID, CX + 1.35, 2.62, 200)
}

// ---------------------------------------------------------------- the dial, from behind
const U = { uH: { value: 0 }, uM: { value: 0 }, uIn: { value: new THREE.Color() }, uSun: { value: new THREE.Vector2() }, uHot: { value: 0 }, uT: { value: 0 } }
const glass = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 p; uniform float uH, uM, uHot, uT; uniform vec3 uIn; uniform vec2 uSun; float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float hand(vec2 q, float a, float l, float w){ vec2 d = vec2(sin(a), cos(a)); float t = dot(q, d), s = abs(dot(q, vec2(d.y, -d.x))), k = clamp((t + .16) / (l + .16), 0., 1.); float W = w * mix(1.25, .3, k) + w * 1.5 * smoothstep(.06, .0, abs(t - l * .66)); float e = max(s - W, max(t - l, -t - .16)); return smoothstep(.022, -.012, e); }
void main(){ float r = length(p); vec3 c = uIn * (.80 + .16 * n(p * 3.1) + .10 * n(p * 11.) - .20 * smoothstep(.5, 1.25, r)); c += uIn * uHot * .55 * exp(-dot(p - uSun, p - uSun) * 2.2);
  { float k = n(p * 2.3 + vec2(sin(uT * .5) * .06, uT * .015)) * n(p * 6. + vec2(uT * .05, 0.)); c *= 1. - .30 * smoothstep(.22, .5, k) * smoothstep(.2, -1.2, p.y); } // somebody's tree, moving
  float s = max(hand(p, uH, .66, .042), max(hand(p, uM, .98, .026), smoothstep(.085, .068, r))); c = mix(c, c * vec3(.10, .085, .08), s * .93); gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })
const RIM: Surf = { ...S.iron, c: '#3a3835', c2: '#24211e' }
/** Iron between the panes: two rings, twelve bars, the hours in Roman figures. Seen from behind, so the figures stand the wrong way round. */
function dial() {
  const g = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(R + 0.02, 72), glass); disc.name = 'dial'; g.add(disc)
  const b = new Build().mat(RIM); b.push(0, 0, -0.02); for (const [r, t] of [[R, 0.03], [R * 0.99 * 0.94, 0.009], [R * 0.665, 0.009], [0.12, 0.014]]) b.tube(Array.from({ length: 48 }, (_, i) => [Math.cos(i / 48 * TAU) * r, Math.sin(i / 48 * TAU) * r, 0] as [number, number, number]), t, { closed: true, seg: 96, rad: 8 })
  const FIG = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], W: Record<string, number> = { I: 0.05, V: 0.12, X: 0.12 }, H = 0.21
  FIG.forEach((f, i) => { const a = i / 12 * TAU, L = [...f].reduce((s, c) => s + W[c], 0); b.push(Math.sin(a) * R * 0.8, Math.cos(a) * R * 0.8, 0, { rz: -a }); let x = -L / 2; for (const c of f) { const m = x + W[c] / 2; x += W[c]; if (c === 'I') b.box(0.022, H, 0.012, m, -H / 2, 0, { b: 0.003 }); else if (c === 'V') { b.push(m, 0, 0); for (const s of [-1, 1]) b.push(s * 0.026, 0, 0, { rz: -s * 0.24 }).box(s < 0 ? 0.024 : 0.012, H, 0.012, 0, -H / 2, 0, { b: 0.003 }).pop(); b.pop() } else { b.push(m, 0, 0); for (const s of [-1, 1]) b.push(0, 0, 0, { rz: s * 0.42 }).box(s < 0 ? 0.024 : 0.012, H * 1.06, 0.012, 0, -H * 0.53, 0, { b: 0.003 }).pop(); b.pop() } } b.box(L + 0.03, 0.008, 0.012, 0, H / 2, 0, { b: 0.002 }).box(L + 0.03, 0.008, 0.012, 0, -H / 2 - 0.006, 0, { b: 0.002 }); b.pop() })
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, l = i % 5 ? 0.028 : 0.05; b.push(Math.sin(a) * R * 0.965, Math.cos(a) * R * 0.965, 0, { rz: -a }).box(i % 5 ? 0.007 : 0.02, l, 0.01, 0, -l / 2, 0, { b: 0.001 }).pop() } for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; b.push(0, 0, 0, { rz: -a }).box(0.009, R * 0.55, 0.012, 0, 0.12, 0, { b: 0.002 }).pop() } b.pop()
  g.add(b.done()); g.position.set(CX, CY, ZD); return g
}

// ---------------------------------------------------------------- what turns
const moving = new THREE.Group(); let gears: THREE.Object3D[] = [], pend: THREE.Object3D, crank: THREE.Object3D, weight: THREE.Object3D, rope: THREE.Object3D, rods: THREE.Object3D[] = [], hands: THREE.InstancedMesh, cloth: Sheet | null = null, sleeper: THREE.Object3D, sleeper0: number, cover: THREE.Object3D
const SHINE: Surf = { ...S.brass, c: '#dcae58', c2: '#a87a34', m: 0.55, r: 0.38 }
const TOP = 2.32, WX = CX + 2.62, WZ = 0.42
function build() {
  const m = new THREE.Group(); m.position.set(CX + 2.3, 0, 1.62); m.rotation.y = -Math.PI / 2; moving.add(m)
  gears = TRAIN.map(([x, y, z, r, n, , k]) => { const b = new Build(); wheel(b, r, n, k, 0.018); const g = b.done(); g.position.set(x, y, z); m.add(g); return g })
  { const b = new Build(); b.mat(WOODS.ash).box(0.03, 0.98, 0.014, 0, -1.0, 0, { b: 0.003 }); b.mat(SHINE).lathe([[0, -0.028], [0.07, -0.02], [0.098, 0], [0.07, 0.02], [0, 0.028]], 0, -1.02, 0.01, { rx: Math.PI / 2, seg: 32 }); pend = b.done(); pend.position.set(PEND.x, PEND.y, PEND.z); m.add(pend) }
  // the handle: one arm and two grips on it, both worn
  { const b = new Build(); b.mat(S.iron).cyl(0.024, 0.024, 0.16, 0, 0, -0.06, { rx: Math.PI / 2, seg: 16 }).box(0.04, 0.3, 0.022, 0, -0.03, 0.09, { b: 0.006 }); b.mat({ ...WOODS.oak, c: '#c69a63' }); for (const z of [0.1, 0.27]) b.lathe([[0.016, 0], [0.023, 0.02], [0.019, 0.075], [0.023, 0.13], [0.016, 0.15], [0, 0.15]], 0, 0.24, z, { rx: Math.PI / 2, seg: 16 }); b.mat(S.brass).cyl(0.009, 0.009, 0.36, 0, 0.24, 0.09, { rx: Math.PI / 2, seg: 10 }).cyl(0.021, 0.021, 0.012, 0, 0.24, 0.252, { rx: Math.PI / 2, seg: 16 }); crank = b.done(); crank.position.set(CRANK.x, CRANK.y, CRANK.z); m.add(crank) }
  // up to the dial: a shaft, two pairs of bevels, a rod across the room, and out through the middle
  const rod = (l: number, x: number, y: number, z: number, axis: 'x' | 'y' | 'z') => { const b = new Build(); b.mat(SHINE).cyl(0.014, 0.014, l, 0, -l / 2, 0, { seg: 12 }); b.mat(S.iron).box(0.034, 0.03, 0.034, 0, -l * 0.18, 0, { b: 0.006 }); for (const s of [-1, 1]) b.mat(SHINE).lathe([[0.014, 0], [0.062, 0], [0.066, 0.008], [0.03, 0.034], [0.014, 0.034]], 0, s * (l / 2 - 0.045) - (s < 0 ? 0 : 0.0), 0, { seg: 20, rx: s > 0 ? Math.PI : 0 }); const g = b.done(), o = new THREE.Group(); o.add(g); o.position.set(x, y, z); if (axis === 'x') o.rotation.z = Math.PI / 2; if (axis === 'z') o.rotation.x = Math.PI / 2; moving.add(o); rods.push(g) }
  const RX = CX + 2.3, RZ = 2.35; rod(CY - 1.32, RX, (CY + 1.32) / 2, RZ, 'y'); rod(RX - CX, (RX + CX) / 2, CY, RZ, 'x'); rod(ZD - RZ, CX, CY, (ZD + RZ) / 2, 'z')
  { const b = new Build(); b.mat(S.iron); for (const x of [CX + 1.05, CX + 0.1]) b.box(0.03, 0.5, 0.03, x, CY + 0.03, RZ, { b: 0.005 }).lathe([[0.018, -0.02], [0.034, -0.02], [0.034, 0.02], [0.018, 0.02]], x, CY, RZ, { rz: Math.PI / 2, seg: 18 }); b.box(0.05, 0.05, 0.62, RX, 1.29, 2.1, { b: 0.01 })
    // over two pulleys and down beside the wall
    const px = RX + 0.02, pz = 1.32; b.mat(WOODS.oak).box(0.09, 0.12, 1.3, CX + 2.45, TOP + 0.1, 0.86, { b: 0.012 }); b.mat(S.brass); for (const z of [pz, WZ]) b.lathe([[0.02, -0.014], [0.07, -0.014], [0.062, 0], [0.07, 0.014], [0.02, 0.014]], CX + 2.45, TOP, z, { rz: Math.PI / 2, seg: 26 }); b.mat(S.rope).tube([[px - 0.04, 1.0, pz], [CX + 2.45, TOP - 0.02, pz + 0.05]], 0.0115, { rad: 7, seg: 4 }).tube([[CX + 2.45, TOP + 0.064, pz], [CX + 2.45, TOP + 0.064, WZ]], 0.0115, { rad: 7, seg: 4 }); void BARREL
    // sand, for the day the rope goes. On the list; page four
    b.mat(WOODS.oak); for (const s of [-1, 1]) b.box(0.42, 0.17, 0.03, CX + 2.45, 0, WZ + s * 0.2, { b: 0.006 }).box(0.03, 0.17, 0.37, CX + 2.45 + s * 0.2, 0, WZ, { b: 0.006 }); b.mat({ c: '#d9c08d', c2: '#c2a56e', r: 1, l: 'wool' }).box(0.38, 0.1, 0.38, CX + 2.45, 0.01, WZ, { b: 0.02 }); moving.add(b.done()) }
  { const b = new Build(); b.mat({ ...S.iron, c: '#45413c' }).lathe([[0, 0], [0.095, 0], [0.105, 0.015], [0.105, 0.36], [0.09, 0.38], [0.02, 0.4], [0.016, 0.45], [0, 0.45]], 0, 0, 0, { seg: 26 }); b.mat(S.brass).tube([[-0.02, 0.44, 0], [-0.026, 0.48, 0], [0, 0.505, 0], [0.026, 0.48, 0], [0.02, 0.44, 0]], 0.006, { rad: 7, seg: 16 }); weight = b.done(); weight.position.set(CX + 2.45, 0.4, WZ - 0.07); moving.add(weight) }
  { const b = new Build(); b.mat(S.rope).cyl(0.0115, 0.0115, 1, 0, 0, 0, { seg: 8 }); rope = b.done(); rope.position.set(CX + 2.45, 0, WZ - 0.07); moving.add(rope) }
  hands = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.42, 0), new THREE.MeshBasicMaterial({ color: '#1d1916' }), CLOCKS.length * 2 + 2); hands.frustumCulled = false; moving.add(hands)
  { const b = new Build(); b.mat(CLOTHS.denim).soft(0.52, 0.2, 1.12, 0, 0, 0, { r: 0.1, puff: 0.05, n: 14 }); sleeper = b.done(); sleeper0 = 0.43; sleeper.position.set(CX + 2.42, sleeper0, -1.86); moving.add(sleeper) }
  { const b = new Build(); b.mat(CLOTHS.moss).soft(0.84, 0.42, 0.98, 0, 0, 0, { r: 0.17, puff: 0.05, n: 16 }); cover = b.done(); cover.position.set(CX - 2.42, 0.36, -1.86); moving.add(cover) }
  { const o = new THREE.Mesh(new THREE.CircleGeometry(0.8, 32), new THREE.MeshBasicMaterial({ color: '#ffffff' })); o.position.set(CX, 3, -3.6); moving.add(o); sky = o.material } moving.add(dial()); moving.name = 'clockroom'; moving.visible = false; home.scene.add(moving)
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, -1), K = new THREE.Vector3(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0); let shown = -1
/** The small clocks keep the big one's time. Ivo's stands still at the hour he left, until somebody winds it. */
function setHands(minute: number, right: number) {
  if (minute === shown) return; shown = minute
  CLOCKS.forEach(([x, y, r, k], i) => { const t = minute, z = -3.1 + (k === 2 ? 0.066 : 0.052); for (const h of [0, 1]) { const a = h ? t / 60 * TAU : t / 720 * TAU; M4.compose(P.set(CX + x, 1.2 + y, z + h * 0.004), Q.setFromAxisAngle(Z, a), K.set(r * (h ? 0.05 : 0.08), r * (h ? 0.78 : 0.52), 0.003)); hands.setMatrixAt(i * 2 + h, M4) } }); { const t = backAgain() || st.ivo === 'right' ? right : st.ivo ? right - 7 : 7 * 60 + 20, y = 78 * Math.PI / 180; for (const h of [0, 1]) { Q2.setFromAxisAngle(UP, y).multiply(Q.setFromAxisAngle(Z, h ? t / 60 * TAU : t / 720 * TAU)); const o = IVO_DIAL.z + h * 0.003; M4.compose(P.set(IVO[0] + Math.sin(y) * o, 0.775 + IVO_DIAL.y, IVO[1] + Math.cos(y) * o), Q2, K.set(h ? 0.006 : 0.009, IVO_DIAL.r * (h ? 0.8 : 0.52), 0.002)); hands.setMatrixAt(CLOCKS.length * 2 + h, M4) } } hands.instanceMatrix.needsUpdate = true
}
let sky: THREE.MeshBasicMaterial; let turn = 0, target = 0, tick = 0, side = 1, settle = 0, seen = ''
const say = (t: string, title?: string) => ctx.ui.toast(t, title ? { title, kind: 'info' } : { kind: 'info' })

// ---------------------------------------------------------------- in and out
const strip = () => { if (!owned.has(ID)) return; home.items = home.items.filter(p => p.room !== ID); owned.delete(ID); planChanged(); home.dirty.add(ID); home.relight = true; moving.visible = false; bits.forEach(b => ctx.interactables.delete(b)); bits = []; wick?.root.removeFromParent(); wick = null; seen = ''; if (cloth) { moving.remove(cloth.g); cloth = null } }
const fade = () => new Promise<void>(r => { document.getElementById('fade')?.classList.add('on'); setTimeout(r, 340) })
let going = false
export async function enterClockroom(c: Ctx) {
  if (c.space.id !== 'world' || going) return; going = true
  try { ctx.audio.play('step-wood', { pitch: 0.8 }); await fade(); finishBuild(); if (!moving.children.length) build(); strip(); own(ID); furnish(); home.dirty.add(ID); jobs(); target = turn = wound(); shown = -1; if (!backAgain()) { cloth = sheet([[CX - 2.62, 0.16, 0.3, 0.54, 0.79], [CX - 2.78, 0.48, 0.1, 0.11, 1.05], [CX - 2.8, -0.14, 0.06, 0.14, 1.03]], 11, 0.16); moving.add(cloth.g) } sleeper.visible = backAgain(); moving.visible = true; await c.enter('house', CX, -1.55, 0); doorstep.at = { ...DOOR }; settle = 0.6 } finally { going = false }
}
export const leaveClockroom = (c: Ctx) => c.enter('world', DOOR.x, DOOR.z, DOOR.yaw)
export const clockRoom = { get inside() { return ctx?.space.id === 'house' && zoneNow() === ID }, st, /** Wick, while he is up here and you are too. */ get wick() { return wick }, get doing() { return doing() } }

let busy = false
/** Right, or seven minutes slow like all the others. Either will do. */
async function setIvo() {
  busy = true; const un = ctx.input.lock('clockroom')
  try { void ctx.player.act('pick'); const n = await ctx.ui.dialogue([{ who: '', text: 'It stopped at twenty past seven. The key is in it. What should it say?' }], ['The right time', 'Seven minutes slow, like the others'], { leave: true }); if (n < 0) return; st.ivo = n ? 'slow' : 'right'; did(n ? 'rw-slow' : 'rw-right'); shown = -1; ctx.audio.play('done'); ctx.save.write() } finally { un(); busy = false }
}
// drafts; the words are the shop's to change
const LETTERS = ['"It is nearly done. They have found another angel."', '"I have your twenty-sixth. I am so glad that you are fine. So am I. The bread here is square."', 'A drawing of a cathedral. High up on the scaffolding there is somebody very small, waving.', '"You would like the bells. Every one of them is on time. I find that I miss being told."']
let k = 0
function jobs() {
  const add = (x: number, y: number, z: number, radius: number, prompt: () => string | null, interact: () => void, priority = 0.3) => { const i: Interactable = { space: 'house', position: new THREE.Vector3(x, y, z), radius, priority, prompt, interact }; bits.push(i); ctx.interactables.add(i) }
  add(CX, 0, -1.95, 0.95, () => 'Down the ladder', () => void leaveClockroom(ctx), 0.6)
  add(CX + 1.55, 0.9, 1.35, 1.0, () => target > turn + 0.01 ? null : turn > 0.93 ? null : wick && doing() === 'bench' ? 'Take the other grip' : 'Wind the clock', () => {
    const two = !!wick && doing() === 'bench'; target = Math.min(1, turn + (two ? 0.3 : 0.16)); const at = new THREE.Vector3(CX + 1.95, 1, 1.32); void ctx.player.act('crank', at); if (two) { void wick!.act('crank'); bubble(ctx, 'wick', () => P.copy(wick?.root.position ?? at).setY(1.15).clone(), GRIP[Math.min(grips++, GRIP.length - 1)] as string, 4) } }, 0.7)
  add(CX - 1.95, 0.9, 0.95, 0.85, () => busy ? null : st.ivo || backAgain() ? null : 'Wind Ivo\'s clock', () => void setIvo(), 0.8)
  add(CX - 1.75, 1.3, -1.35, 0.85, () => 'Read a letter', () => say(LETTERS[k++ % LETTERS.length], 'From Ivo'), 0.25)
  add(CX - 1.95, 0.8, 0.35, 0.75, () => cloth ? 'Look at the sheet' : 'Look at the cases', () => say(cloth ? 'A bench under a sheet. It has been dusted, and then the sheet has been put back along the same creases.' : 'Clock cases, and fresh shavings.'), 0.35)
  add(CX + 1.7, 0.5, -2.1, 0.8, () => 'Look at the bed', () => say(backAgain() ? 'He is asleep. Somebody has moved the slippers to where his feet will come down.' : 'Made, with the corner turned back. The nightshirt has been ironed.'), 0.2)
  add(CX - 1.55, 0.5, -2.35, 0.7, () => 'Look at the notebooks', () => say('"Bees, but organised." It has been crossed out, and then written in again.', 'Things that could happen'), 0.3)
}
/** He is up here when he is not down there: at his bench, or in bed. */
function person() {
  const d = doing(), want = d ?? ''; if (want === seen) return; cover.visible = d === 'bed'; seen = want; wick?.root.removeFromParent(); wick = null; if (!d) return
  wick = ctx.makeCritter(WICK.look); const o = wick.root; if (d === 'bench') { o.position.set(CX + 1.55, 0, 2.02); o.rotation.y = Math.PI / 2 + 0.25 } else { o.position.set(CX - 2.42, 0.6, -2.12); o.rotation.set(-Math.PI / 2, 0, 0, 'YXZ'); wick.mood('sleepy') } home.scene.add(o)
}
export const clockroomSystem: System = {
  name: 'clockroom',
  setup(c) {
    ctx = c; doors.add('wick'); c.save.slice<typeof st>('clockroom', { save: () => ({ ...st }), load: d => { Object.assign(st, { up: 0.42, at: 0, ivo: '' }, d) } })
    c.events.on('space', () => { if (owned.has(ID) && !clockRoom.inside && !(c.space.id === 'house' && Math.abs(c.player.position.x - CX) < 5)) { strip(); refresh(true) } })
    c.interactables.add({ space: 'world', position: new THREE.Vector3(DOOR.x + 0.45, c.spaces.world.groundAt(DOOR.x, DOOR.z) + 0.9, DOOR.z - 0.55), radius: 1.05, priority: 1.6, prompt: () => !invited() ? null : 'Up to the clock', interact: () => void enterClockroom(c) })
    dev({ group: 'House', label: 'Behind the clock', find: 'wick ivo clock room post office', state: () => clockRoom.inside ? `Wick: ${doing() ?? 'out'}` : 'Nobody in', actions: { Go: async c => { if (c.space.id !== 'world') await c.enter('world', DOOR.x, DOOR.z, 0); await enterClockroom(c) }, 'Before Ivo': () => { if (shop.people.wick) shop.people.wick.story = 1 }, 'Ivo is back': () => { if (shop.people.wick) shop.people.wick.story = 5 } } })
  },
  update(_c, dt) {
    bigClock.slow = backAgain() ? 0 : 7; if (!clockRoom.inside || !moving.visible) return
    if (settle > 0 && (settle -= dt) <= 0) reprobe(); person(); const T = ctx.time, m = ctx.clock.hour * 60 - bigClock.slow
    U.uM.value = m / 60 * TAU; U.uH.value = m / 720 * TAU; U.uT.value = T; const day = light.day; U.uIn.value.set('#7383a8').multiplyScalar(0.2 * (1 - day)).add(C1.set('#ffe9c4').lerp(C2.set('#ffc684'), light.golden).multiplyScalar(day * 0.92)); U.uHot.value = day; sky.color.set('#2a3350').lerp(C2.set('#a9cfe6').lerp(C1.set('#f2b98a'), light.golden), day); U.uSun.value.set((ctx.clock.hour - 12.5) * -0.13, 0.25 - Math.abs(ctx.clock.hour - 12.5) * 0.09); void sunCol
    setHands(Math.floor(((m % 1440) + 1440) % 1440), Math.floor(ctx.clock.hour * 60))
    // a beat a second; the wheels move on it, and stand between
    const beat = Math.sin(T * Math.PI); pend.rotation.z = beat * 0.075; const s = Math.sign(beat); if (s !== side) { side = s; ctx.audio.play('ui-click', { pitch: s > 0 ? 0.42 : 0.38, volume: 0.16 }) } const go = Math.floor(T) + Math.min(1, (T % 1) * 9); TRAIN.forEach(([, , , , , v], i) => { gears[i].rotation.z = -go * v * 0.012 - turn * (i ? 0 : 9) }); rods.forEach(r => { r.rotation.y = go * 0.02 })
    if (target > turn) { turn = Math.min(target, turn + dt * 0.17); crank.rotation.z = -turn * 40; if ((tick -= dt) < 0) { tick = 0.12; ctx.audio.play('ui-click', { pitch: 0.5 + turn * 0.3, volume: 0.5 }) } if (turn >= target) { st.up = turn; st.at = now(); if (turn > 0.93) full(); ctx.save.write() } } else turn = target = Math.max(0.06, wound())
    const y = 0.13 + 1.5 * turn; weight.position.y = y; rope.position.y = y + 0.49; rope.scale.y = Math.max(0.05, TOP - y - 0.49)
    if (cover.visible) cover.scale.y = 1 + 0.03 * Math.sin(T * 1.9); if (sleeper.visible) sleeper.scale.y = 1 + 0.07 * Math.sin(T * 1.4); if (wick) { wick.lookAt(doing() === 'bench' ? P.copy(ctx.player.position).setY(ctx.player.position.y + 0.6) : null); wick.update(dt, { speed: 0, grounded: true }) }
  },
}
const C1 = new THREE.Color(), C2 = new THREE.Color()
function full() { wick?.mood('happy') }
