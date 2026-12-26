import * as THREE from 'three'
import { crisp } from '../../core/crisp.ts'
import type { Ctx } from '../../core/types.ts'
import { lazyIcon } from '../../ui/journal.ts'
import { uiIcon } from '../../ui/icons.ts'
import { S, h, wear } from '../state.ts'
import { weave } from '../kit.ts'
import { whenPainted } from '../painted.ts'
import { CUTS, CUT_INFO, DETAILS, DETAIL_INFO, FINISHES, FINISH_INFO, FORMS, FORM_INFO, GEMS, GEM_INFO, METALS, METAL_INFO, QUALITY, SETTINGS, SETTING_INFO, USUAL, decode, encode, valueOf, type Cut, type Detail, type Finish, type Form, type Gem, type Metal, type Piece, type Setting, type Size, type Chain, CHAINS, chained, CHAIN_INFO, SIZES } from './spec.ts'
import { DESIGNS, SIZE_INFO, designOf } from './designs.ts'
import type { hintCard, hintFor, hintOf, Hint, Shut } from '../unlock.ts'
import { knownDesigns, knows, learnDesign, metalFor, nextDesign, surprise } from './eye.ts'
import { facetsOf, isRound, gemMaterial, rimOf, roughFacets, roseFacets, setFacets, solid, type Facet } from './gems.ts'
import { buildPiece, jewelLightOverride, studioEnv } from './model.ts'
import { descOf, nameOf } from './names.ts'

const TAU = Math.PI * 2, NOTES = [0, 2, 4, 7, 9, 12, 14, 16]
/** One small theatre, kept between visits: velvet, a lamp, a slow turntable. */
class Stage {
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); s = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 0.05, 30)
  spin = new THREE.Group(); glints: THREE.Sprite[] = []; dust: THREE.Points; dv = new Float32Array(180); key: THREE.SpotLight; piece: THREE.Object3D | null = null; t = 0; kick = 0; last = 0; pts: THREE.Vector3[] = []; lean = 0; turn = 0
  arm = new THREE.Group(); bar = new THREE.Group(); /** 1 is the usual distance */ zoom = 1; /** how far it turns by itself */ sway = 1; sky!: THREE.HemisphereLight; rim!: THREE.DirectionalLight; candle = false
  /** One flame, close by, or the lamp as it always is. */
  light(candle: boolean) { this.candle = candle; this.key.color.set(candle ? '#ff9a45' : '#ffe6bd'); this.key.position.set(candle ? 1.25 : 1.7, candle ? 1.5 : 3.6, candle ? 1.7 : 2.4); this.key.intensity = candle ? 17 : 60; this.sky.intensity = candle ? 0.22 : 0.9; this.rim.intensity = candle ? 0.2 : 1.1 }
  constructor() {
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.shadowMap.enabled = true; this.r.domElement.className = 'sb-canvas'
    this.s.add(this.sky = new THREE.HemisphereLight('#dfe4ff', '#4a2436', 0.9)); this.key = new THREE.SpotLight('#ffe6bd', 60, 12, 0.5, 0.7); this.key.position.set(1.7, 3.6, 2.4); this.key.target.position.set(0, 0.3, 0); this.key.castShadow = true; this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.radius = 5; this.key.shadow.bias = -0.0006; this.s.add(this.key, this.key.target)
    const rim = new THREE.DirectionalLight('#9fb8ff', 1.1); rim.position.set(-3, 2, -2); this.s.add(this.rim = rim)
    const vel = new THREE.MeshPhysicalMaterial({ color: '#4c1a33', roughness: 1, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color('#c86a96') })
    const nm = weave().normalMap!.clone(); nm.wrapS = nm.wrapT = THREE.RepeatWrapping; nm.repeat.set(9, 9); nm.anisotropy = 8; nm.needsUpdate = true; const nm2 = nm.clone(); nm2.repeat.set(14, 14); nm2.anisotropy = 8; nm2.needsUpdate = true; whenPainted(() => { nm.needsUpdate = nm2.needsUpdate = true }); vel.normalMap = nm2; vel.normalScale.set(0.16, 0.16)
    // a brass arm for whatever ought to hang
    const bm = new THREE.MeshStandardMaterial({ color: '#c9974a', roughness: 0.32, metalness: 0.85, envMap: studioEnv(), envMapIntensity: 0.7 }), rod = (r: number, ...q: number[][]) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map(v => new THREE.Vector3(...v as [number, number, number]))), 40, r, 10), bm); m.castShadow = true; return m }
    this.arm.add(rod(0.013, [0, 0, -0.3], [0, 0.5, -0.3], [0, 0.94, -0.29], [0, 1.04, -0.2], [0, 1.02, -0.06], [0, 0.965, 0]), new THREE.Mesh(new THREE.LatheGeometry([[0, 0.03], [0.02, 0.028], [0.05, 0.012], [0.09, 0.006], [0.095, 0]].reverse().map(q => new THREE.Vector2(q[0], q[1])), 32).translate(0, 0, -0.3), bm)); this.bar.add(rod(0.009, [-0.36, 0, 0], [0, 0.004, 0], [0.36, 0, 0])); this.arm.add(this.bar); this.s.add(this.arm)
    // a velvet round, and folds of the same cloth behind
    const disc = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.62, 0], [0.7, -0.015], [0.74, -0.05], [0.74, -0.12], [0.7, -0.15], [0, -0.15]].map(q => new THREE.Vector2(q[0], q[1])).reverse(), 72), vel); disc.receiveShadow = true; this.s.add(disc)
    const br = new THREE.Mesh(new THREE.TorusGeometry(0.745, 0.012, 8, 90).rotateX(Math.PI / 2).translate(0, -0.085, 0), new THREE.MeshStandardMaterial({ color: '#d9a94e', roughness: 0.35, metalness: 0.7 })); this.s.add(br)
    const cl = new THREE.PlaneGeometry(9, 9, 120, 90), p = cl.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), f = Math.max(0, 1 - Math.hypot(x, y) / 1.0); p.setZ(i, (Math.sin(x * 2.3 + y * 1.1 + Math.sin(y * 1.7) * 1.4) * 0.1 + Math.sin(x * 4.1 - y * 2.2) * 0.045 + Math.pow(Math.abs(Math.sin(x * 1.7 + y * 2.9 + Math.sin(x * 1.3) * 0.9)), 9) * 0.13 + Math.pow(Math.abs(Math.sin(x * 2.9 - y * 1.6 + 1)), 14) * 0.07) * (1 - f)) } cl.computeVertexNormals()
    const floor = new THREE.Mesh(cl.rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#1f3a40', roughness: 1, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color('#5f9a9a'), normalMap: nm, normalScale: new THREE.Vector2(0.14, 0.14) })); floor.position.y = -0.24; floor.receiveShadow = true; this.s.add(floor); this.s.fog = new THREE.Fog('#0f2225', 3.2, 7.5); this.s.background = new THREE.Color('#0f2225')
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; const g = x.createRadialGradient(64, 64, 0, 64, 64, 20); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128)
    for (const [w, l] of [[2.4, 62], [62, 2.4]]) { const q = x.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(255,250,235,1)'); q.addColorStop(1, 'rgba(255,240,220,0)'); x.save(); x.translate(64, 64); x.scale(w, l); x.fillStyle = q; x.fillRect(-1, -1, 2, 2); x.restore() }
    const tx = new THREE.CanvasTexture(c); for (let i = 0; i < 9; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, opacity: 0 })); this.glints.push(sp); this.s.add(sp) }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(180).fill(99), 3)); this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: tx, size: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: '#ffe2ae' })); this.dust.frustumCulled = false; this.s.add(this.dust, this.spin)
  }
  show(p: Piece) { this.clear(); this.piece = buildPiece(p); this.piece.scale.setScalar(0.92); this.spin.add(this.piece); this.kick = 1; const hang = p.form === 'pendant' || p.form === 'lock' || p.form === 'earrings', top = new THREE.Box3().setFromObject(this.piece).max.y; this.arm.visible = hang; this.bar.visible = p.form === 'earrings'; this.arm.position.y = hang ? top - 0.975 : 0; this.arm.children[1].position.y = -this.arm.position.y; this.bar.position.y = 0.948; this.pts = []; this.piece.updateMatrixWorld(true); const inv = this.spin.matrixWorld.clone().invert(); this.piece.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.ShaderMaterial).isShaderMaterial) for (let i = 0; i < 4; i++) { const a = i * 1.7; this.pts.push(new THREE.Vector3(Math.cos(a) * 0.6, 0.25, Math.sin(a) * 0.6).applyMatrix4(m.matrixWorld).applyMatrix4(inv)) } }) }
  clear() { this.arm.visible = false; this.spin.clear(); this.piece = null; this.pts = [] }
  sparks(n: number) { const p = this.dust.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 60; i++) if (i < n) { const a = Math.random() * TAU; p.setXYZ(i, 0, 0.62 + (Math.random() - 0.5) * 0.12, 0.42); this.dv.set([Math.cos(a) * 0.9 * Math.random(), 0.5 + Math.random() * 1.3, 0.5 + Math.random() * 0.9], i * 3) } p.needsUpdate = true }
  draw(dt: number, w: number, hh: number) {
    this.t += dt; const pr = crisp(); if (this.r.domElement.width !== Math.floor(w * pr) || this.r.domElement.height !== Math.floor(hh * pr)) { this.r.setPixelRatio(pr); this.r.setSize(w, hh, false); this.cam.aspect = w / hh; this.cam.updateProjectionMatrix() }
    const d = Math.max(3.05, 2.5 / Math.min(1.2, this.cam.aspect)) * this.zoom; if (this.candle) this.key.intensity = 17 + Math.sin(this.t * 7.3) * 0.7 + Math.sin(this.t * 11.9 + 1) * 0.6; this.cam.position.set(Math.sin(this.t * 0.21) * 0.06, 1.12 + this.lean * 0.5, d); this.cam.lookAt(0, 0.44, 0)
    this.kick *= Math.exp(-dt * 6); if (this.piece) { this.arm.rotation.y = this.spin.rotation.y; this.spin.rotation.y = this.turn + Math.sin(this.t * 0.55) * 0.72 * this.sway; this.piece.scale.setScalar(0.92 * (1 - 0.1 * this.kick * Math.cos(this.kick * 9))) }
    this.spin.updateMatrixWorld(true)
    this.glints.forEach((g, i) => { const m = g.material as THREE.SpriteMaterial; if (!this.pts.length) { m.opacity = 0; return } const k = (this.t * 0.55 + i * 0.37) % 1, q = this.pts[(i * 5 + Math.floor(this.t * 0.55 + i * 0.37)) % this.pts.length]; g.position.copy(q).applyMatrix4(this.spin.matrixWorld); m.opacity = Math.pow(Math.sin(k * Math.PI), 8) * (q.length() > 0 ? 0.8 : 0); g.scale.setScalar(0.03 + 0.085 * Math.sin(k * Math.PI)); m.rotation = i })
    const p = this.dust.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 60; i++) { this.dv[i * 3 + 1] -= dt * 4.2; p.setXYZ(i, p.getX(i) + this.dv[i * 3] * dt, p.getY(i) + this.dv[i * 3 + 1] * dt, p.getZ(i) + this.dv[i * 3 + 2] * dt) } p.needsUpdate = true
    const un = jewelLightOverride(1); this.r.render(this.s, this.cam); un()
  }
}
let stage: Stage | null = null, /** the stage's shaders are ready: until then a drawing stands in, and the game keeps moving */ warm = false
const thumbs = new Map<string, string>(), queue: (() => void)[] = []
/** The live bench, if open. The shop system calls tick each frame. */
let tick: ((dt: number) => void) | null = null
export const benchTick = (dt: number) => tick?.(dt)
export const benchTest = { tap: () => {}, aim: () => 9, start: () => {}, plain: () => {}, phase: '' }

const CSS = `.sb{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(340px,1fr);gap:var(--s4);height:min(620px,100%);min-height:520px}
.sb-stage{position:relative;border-radius:var(--radius);overflow:hidden;background:#0f2225;min-height:300px}.sb-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;transition:opacity .7s}.sb-stage.wait .sb-canvas{opacity:0}.sb-draw{position:absolute;left:50%;top:44%;width:min(46%,250px);translate:-50% -50%;color:#e9c98f;--ko:#0f2225;opacity:0;transition:opacity .5s;pointer-events:none}.sb-draw svg{width:100%;height:auto;display:block}.sb-stage.wait .sb-draw{opacity:.5}
.sb-cap{position:absolute;left:0;right:0;bottom:0;padding:56px 22px 18px;color:#f3ead8;background:linear-gradient(#0f222500,#0f2225e6);pointer-events:none}.sb-cap .h1{margin-bottom:5px;font-size:26px;color:#fff6e4}
.sb-word{position:absolute;left:0;right:0;top:15%;text-align:center;font:400 28px var(--font-display);color:#ffe9bf;opacity:0;pointer-events:none}.sb-word.go{animation:sbw .6s var(--quick)}@keyframes sbw{0%{opacity:0;transform:translateY(10px) scale(.9)}25%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-14px)}}
.sb-pips{position:absolute;top:18px;left:0;right:0;display:flex;justify-content:center;gap:8px;pointer-events:none}.sb-pips i{width:11px;height:11px;transform:rotate(45deg);border:1.5px solid #f3ead8aa;border-radius:2px}.sb-pips i.a{background:#ffd98a;border-color:#ffd98a}.sb-pips i.b{background:#c79bd0;border-color:#c79bd0}.sb-pips i.c{background:#7f9a9a;border-color:#7f9a9a}
.sb-side{display:flex;flex-direction:column;gap:14px;overflow:auto;padding:2px 6px 2px 2px;scrollbar-width:thin}.sb-side section>.h2{margin-bottom:6px;display:flex;justify-content:space-between;gap:10px}.sb-side section>.h2 span{font-weight:500;color:var(--ink-soft);font-size:var(--t-s);text-align:right}
.sb-opts{display:flex;flex-wrap:wrap;gap:6px}.sb-opts .chip{padding:7px 13px;font-size:var(--t);cursor:pointer}.sb-opts .chip:disabled{opacity:.62;cursor:default;background:none;box-shadow:inset 0 0 0 1.25px var(--ink-faint)}.sb-opts .chip:disabled:hover{background:none}.sb-opts .chip.on:disabled{opacity:1;color:var(--ink);background:none;box-shadow:inset 0 0 0 2px var(--spruce)}
.sb-gems{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}.sb-gems .cell:disabled{opacity:.38;cursor:default}.sb-sock{display:flex;gap:6px;align-items:center;margin-top:8px;min-height:40px}.sb-sock button{width:40px;height:40px;border-radius:50%;background:var(--panel-2);box-shadow:inset 0 0 0 1.25px var(--ink-faint);display:grid;place-items:center}.sb-sock button img{width:32px;height:32px;object-fit:contain}
.sb-cuts{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.sb-cuts button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:7px 2px 6px;border-radius:var(--radius-s);background:var(--panel-2);font-size:14px;font-weight:600;color:var(--ink-soft)}.sb-cuts button:hover{color:var(--ink)}.sb-cuts button[aria-pressed=true]{background:var(--spruce);color:var(--paper)}.sb-cuts svg{width:46px;height:46px}
.sb-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.sb-cards button{display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 3px 6px;border-radius:var(--radius-s);background:var(--panel-2);font-size:14px;line-height:1.15;font-weight:600;color:var(--ink-soft)}.sb-cards button:hover:not(:disabled){color:var(--ink)}.sb-cards button[aria-pressed=true]{background:var(--spruce);color:var(--paper)}.sb-cards button:disabled{background:none;box-shadow:inset 0 0 0 1.25px var(--line);cursor:default}.sb-cards button:disabled img{filter:brightness(0) opacity(.2)}.sb-cards img{height:62px;width:100%;object-fit:contain;transition:opacity .2s}.sb-cards.near button{overflow:hidden}.sb-cards.near img{height:112px;margin-top:-50px;transform:translateY(0)}.sb-cards img:not([src]){opacity:0}
.sb-sock button[aria-pressed=true]{box-shadow:0 0 0 2.5px var(--spruce)}.sb-sock .sb-out{width:auto;height:auto;border-radius:4px;background:none;box-shadow:none;font-size:var(--t-s);font-weight:700;color:var(--ink-soft);text-decoration:underline;text-underline-offset:3px;padding:6px}
.sb-cards button{position:relative}.sb .sb-shut{cursor:help}.sb-cards .sb-shut,.sb-cards .sb-shut:hover{background:none;box-shadow:inset 0 0 0 1.25px var(--line);color:var(--ink-soft)}.sb-cards .sb-shut img,.sb-gems .sb-shut img,.sb-cuts .sb-shut svg{opacity:.45}.sb-opts .sb-shut{opacity:.72;background:none;box-shadow:inset 0 0 0 1.25px var(--ink-faint)}.sb .sb-shut.look{box-shadow:inset 0 0 0 2px var(--spruce)}.sb-soon{width:9px;height:9px;border-radius:50%;background:var(--marigold);box-shadow:0 0 0 1.25px var(--ink);display:inline-block;margin-left:7px}.sb-cards .sb-soon,.sb-gems .sb-soon{position:absolute;top:7px;right:7px;margin:0}.sb-gems .cell{position:relative}.sb-stage>.shop-how{position:absolute;left:14px;right:14px;bottom:14px;z-index:2}.sb-stage>.shop-how.up{bottom:auto;top:14px}.sb-side .shop-how{margin-top:8px;grid-column:1/-1}.sb-new{padding:1px 7px 2px;border-radius:3px;background:var(--marigold);color:var(--ink);font-size:13px;font-weight:800;line-height:1.3}.sb-cards .sb-new{position:absolute;top:5px;right:5px}.sb .tabs .sb-new{margin-left:7px}
.sb-book button{padding:4px}.sb-book img{height:58px}.sb-side>.btn.quiet{align-self:center;padding-block:4px}
.sb-foot{margin-top:auto;display:flex;align-items:center;gap:14px;position:sticky;bottom:-2px;z-index:2;padding:10px 0 4px;background:#cadacb;box-shadow:0 -1.25px 0 var(--line)}.sb-foot::before{content:"";position:absolute;left:0;right:0;bottom:100%;height:30px;pointer-events:none;background:linear-gradient(#cadacb00,#cadacb);opacity:min(1,calc(var(--down,0px) / 26px))}.sb-side.scroll{mask-image:none;scroll-padding:20px 0 96px}.sb-foot .soft{flex:1;line-height:1.25}
@media (max-width:820px){.sb{grid-template-columns:minmax(0,1fr);height:auto}.sb-side{overflow:visible}.sb-foot{bottom:-20px;margin-bottom:-20px;padding-bottom:18px}.panel-body:has(.sb){scroll-padding-bottom:110px}.sb-stage{height:300px}}`
let styled = false
export function style(css: string) { const s = document.createElement('style'); s.textContent = css; document.head.append(s) }

const pick: { form: Form; metal: Metal; stones: Gem[]; cuts: Cut[]; setting: Setting; finish: Finish; detail: Detail; sprig?: boolean; design?: string; size: Size; chain: Chain } = { design: 'solitaire', size: 'm', chain: 'cable', form: 'ring', metal: 'silver', stones: [], cuts: [], setting: 'claw', finish: 'bright', detail: 'plain' }
/** Four pages out of Ansel's sketchbook, for a bench with nothing made at it yet. */
const SKETCHES = ['jw_pendant_silver_jade_cloud_1_peace_ruyi_bright', 'jw_earrings_gold_aquamarine_leaf_1_pear_pearls_kingfisher', 'jw_ring_gold_amber.quartz.quartz_bamboo_1_step.round.round_rim_old', 'jw_bracelet_silver_moonstone.amethyst.amethyst_plain_1_dome.round.round_rim_bright', 'jw_ring_silver_aquamarine.moonstone.moonstone_cloud_1_cushion.bead.bead_lotus_kingfisher', 'jw_pendant_gold_amethyst_leaf_1_gourd_moongate_bright', 'jw_earrings_silver_jade.quartz_bamboo_1_gourd.round_ruyi_old', 'jw_bracelet_gold_emerald.quartz.quartz_cloud_1_step.round.round_lotus_bright']
type Tab = 'piece' | 'design' | 'stones' | 'setting'; let tab: Tab = 'piece', slot = 0, page = 0
/** The outline of a cut from above, with its facets drawn in. */
function cutIcon(c: Cut) {
  const at = (a: number, k: number) => { const r = rimOf(c, a) * 13.2 * k; return `${(18 + Math.cos(a) * r).toFixed(1)} ${(18 - Math.sin(a) * r).toFixed(1)}` }, ring = (k: number, n = 48) => 'M' + Array.from({ length: n }, (_, i) => at(i / n * TAU, k)).join('L') + 'Z'
  let d = ring(1); if (c === 'gourd') d = 'M18 3.5V6M18 6c-3.4 0-5.6 2.3-5.6 5.2 0 2 1 3.200 2 4.300-3.400 1.200-5.700 4.300-5.700 8 0 5.200 4 8.700 9.300 8.700s9.300-3.500 9.300-8.700c0-3.700-2.300-6.800-5.700-8 1-1.100 2-2.300 2-4.300C23.600 8.300 21.400 6 18 6Z'
  else if (c === 'peace') d += 'M' + Array.from({ length: 24 }, (_, i) => at(i / 24 * TAU, 0.3)).join('L') + 'Z'
  else if (c === 'dome') d += `M${at(2.6, 0.62)}Q${at(2, 0.8)} ${at(1.3, 0.66)}`
  else if (c === 'bead') d += 'M18 2.500V6M18 30v3.500M12.500 13q1.800-3 5-3.300'
  else { d += ring(0.55, c === 'step' ? 8 : 16); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + (c === 'step' || c === 'cushion' ? 0 : TAU / 16); d += `M${at(a, 0.55)}L${at(a, 1)}` } }
  return `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`
}
/** The stage, for another page: its canvas goes into `box`, and is drawn there until it is given back. */
export function lendStage(box: HTMLElement) {
  if (!styled) { style(CSS); styled = true }
  stage ??= new Stage(); const st = stage; box.append(st.r.domElement); let ready = warm, drawn = 0; box.classList.toggle('wait', !warm)
  const run = (dt: number) => { const w = box.clientWidth, hh = box.clientHeight; if (w && hh && ready) { st.draw(dt, w, hh); if (box.classList.contains('wait') && ++drawn > 1) box.classList.remove('wait') } }; tick = run
  if (!warm) { const un = jewelLightOverride(1), go = () => { ready = warm = true }; st.r.compileAsync(st.s, st.cam).then(go, go); un() }
  return { st, back: () => { if (tick === run) tick = null; plainStage() } }
}
const plainStage = () => { if (stage) { stage.zoom = stage.sway = 1; stage.turn = stage.lean = 0; stage.light(false) } }
/** Lays a piece out as the next one to make: everything but the stones, and those too if they are in the bag. */
let laid: Piece | null = null
export const draft = (p: Piece) => { laid = p }
/** A stone that is wanted for something other than jewelry: cut round, and never set. */
export const loose = { wants: () => false as boolean, done: (_q: 0 | 1 | 2) => {} }
/** What says how to come by the things that are still shut. unlock.ts puts itself in here; it reads the whole shop, and the shop reads the bench. */
export const hints = {} as { trays?: (ctx: Ctx) => void; hintFor: typeof hintFor; hintOf: typeof hintOf; hintCard: typeof hintCard }
/** Opens the jeweller's bench. Works anywhere; it brings its own light. */
export function openBench(ctx: Ctx) {
  if (!styled) { style(CSS); styled = true }
  stage ??= new Stage(); const st = stage, inv = ctx.inventory
  const left = (g: Gem) => inv.count(g) - pick.stones.filter(x => x === g).length
  const take = (g: Gem) => { pick.stones.push(g); pick.cuts.push(USUAL[g]); slot = pick.stones.length - 1 }, out = (i: number) => { pick.stones.splice(i, 1); pick.cuts.splice(i, 1); slot = Math.max(0, Math.min(slot, pick.stones.length - 1)) }
  /** how few and how many stones this design carries */
  const range = (d = designOf(pick.form, pick.design)) => d?.stones ?? [1, 3], trim = () => { while (pick.stones.length > range()[1]) out(pick.stones.length - 1) }
  /** `n` stones for a picture: yours, and then more like the last of them */
  const pad = (d = designOf(pick.form, pick.design)) => { const [lo, hi] = range(d), s = pick.stones.length ? pick.stones.slice(0, hi) : ['quartz' as Gem], c = pick.stones.length ? pick.cuts.slice(0, hi) : ['round' as Cut]; while (s.length < lo) { s.push(s[s.length - 1]); c.push(c[c.length - 1]) } return { stones: s, cuts: c } }
  const links = () => chained(pick.form, pick.design)
  /** which eight forms are out; less than nothing is wherever the present one is */ let kindsAt = -1
  const formed = (f: Form) => { pick.form = f; if (!designOf(f, pick.design) || !knows(f, designOf(f, pick.design)!)) pick.design = knownDesigns(f)[0]?.id; page = 0; trim() }
  plainStage(); if (laid) { const q = laid; laid = null; const all = [...new Set(q.stones)].every(g => inv.count(g) >= q.stones.filter(x => x === g).length); Object.assign(pick, { form: q.form, design: q.design, size: q.size ?? 'm', chain: q.chain ?? 'cable', detail: q.detail, setting: q.setting ?? 'claw', finish: q.finish ?? 'bright', sprig: q.sprig, metal: q.metal }); if (all) { pick.stones = [...q.stones]; pick.cuts = q.stones.map((g, k) => q.cuts?.[k] ?? USUAL[g]) } trim(); tab = 'piece' }
  for (let i = pick.stones.length - 1; i >= 0; i--) if (left(pick.stones[i]) < 0) out(i)
  if (!pick.stones.length) { const g = GEMS.find(x => inv.count(x)); if (g) take(g) }
  if (!inv.count(METAL_INFO[pick.metal].item)) pick.metal = METALS.find(m => inv.count(METAL_INFO[m].item)) ?? pick.metal
  const root = h('div', 'sb'), box = h('div', 'sb-stage'), side = h('div', 'sb-side scroll'), cap = h('div', 'sb-cap'), word = h('div', 'sb-word'), pips = h('div', 'sb-pips'), draft = h('div', 'sb-draw'); draft.innerHTML = uiIcon('jewelry'); box.append(draft, st.r.domElement, pips, word, cap); root.append(box, side)
  const SPRIG = 'lavender-white', sprigs = () => inv.count(SPRIG); let asked = false
  const shown = () => ({ ...pick, sprig: pick.form === 'circlet' && !!pick.sprig && sprigs() > 0 || undefined, finish: pick.metal === 'grass' ? 'bright' as Finish : pick.finish, ...pad(), chain: links() ? pick.chain : undefined, size: pick.design ? pick.size : undefined, quality: 1 as const }), caption = (t: string, d: string) => { cap.replaceChildren(h('div', 'h1', t), h('div', '', d)) }
  let plain = false
  let phase: 'choose' | 'cut' | 'done' = 'choose', cutTick: ((dt: number) => void) | null = null, onTap = () => {}, turn = 0
  const sect = (t: string, note: string, body: Node) => { const s = h('section'), l = h('div', 'h2', t); l.append(h('span', '', note)); s.append(l, body); return s }
  const chips = <T extends string>(all: readonly T[], cur: T, label: (k: T) => string, ok: (k: T) => true | [Shut, string], set: (k: T) => void) => { const o = h('div', 'sb-opts'); for (const k of all) { const b = h('button', 'chip' + (k === cur ? ' on' : ''), label(k)), r = ok(k); b.onclick = () => { set(k); ctx.audio.play('ui-click'); choose() }; if (r !== true) lock(b, hints.hintFor(ctx, ...r)); o.append(b) } return o }
  /** Something you cannot have yet: it can be looked at like the rest, with mouse, keys or a finger, and says how to come by it. The large picture shows it meanwhile. */
  const lock = (b: HTMLButtonElement, x: Hint | null, as?: () => Piece) => {
    if (!x) return; b.classList.add('sb-shut'); b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-label', `${x.name}, not yet. ${x.how}`); if (x.soon && x.step) { const dot = h('span', 'sb-soon'); dot.title = 'You could see to this today'; b.append(dot) }
    const look = () => { if (phase !== 'choose' || b.classList.contains('look')) return; unlook(); peeked = b; b.classList.add('look'); const small = matchMedia('(max-width:820px)').matches, p = as?.(); hintEl = hints.hintCard(ctx, x, small && p ? encode(p) : ''); if (small) (b.closest('.sb-cards,.sb-opts,.sb-gems,.sb-cuts') ?? b).after(hintEl); else { box.append(hintEl); cap.hidden = true } if (p) { st.show(p); st.kick = 0; swapped = true } if (!small && st.piece) hintEl.classList.toggle('up', !st.arm.visible && new THREE.Box3().setFromObject(st.piece).max.y < 0.75) /* clear of the piece: over what lies flat, under what stands or hangs */ }
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(wait); wait = window.setTimeout(look, 90) } }); b.addEventListener('pointerleave', () => clearTimeout(wait)); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) look() })
    b.onclick = () => { ctx.audio.play('ui-click'); look(); hintEl?.scrollIntoView({ block: 'nearest' }); if (b.matches(':focus-visible')) hintEl?.querySelector('button')?.focus() }
  }
  let hintEl: HTMLElement | null = null, peeked: HTMLElement | null = null, swapped = false, wait = 0
  /** back to your own piece */
  const unlook = () => { clearTimeout(wait); hintEl?.remove(); hintEl = null; peeked?.classList.remove('look'); peeked = null; cap.hidden = false; if (swapped) { swapped = false; if (phase === 'choose') { st.show(shown()); st.kick = 0 } } }
  side.addEventListener('pointerover', e => { const b = (e.target as Element).closest('button'); if (e.pointerType === 'mouse' && hintEl && b && !b.classList.contains('sb-shut') && !hintEl.contains(b)) unlook() })
  side.addEventListener('focusin', e => { const b = e.target as HTMLElement; if (hintEl && b.matches(':focus-visible') && !b.classList.contains('sb-shut') && !hintEl.contains(b)) unlook() })
  /** Options shown as the player's own piece, tried each way. Pictures arrive one a frame, so choosing stays quick. */
  const cards = <T extends string>(all: readonly T[], cur: T, label: (k: T) => string, ok: (k: T) => boolean, as: (k: T) => Partial<Piece>, set: (k: T) => void, fresh = '', kind: Shut = 'detail') => {
    const o = h('div', 'sb-cards' + (pick.form === 'pendant' && kind !== 'form' && !fresh ? ' near' : '')); for (const k of all) { const b = h('button'), im = h('img'), key = (fresh || all[0]) + k, id = encode({ ...shown(), ...as(k) }); im.alt = ''; const was = thumbs.get(key); if (was) im.src = was; queue.push(() => { const u = ctx.items.icon(id); thumbs.set(key, u); im.src = u }); b.append(im, label(k)); if (S.untried.includes((fresh + k) as Form)) b.append(h('span', 'sb-new', 'New')); b.setAttribute('aria-pressed', String(k === cur)); b.onclick = () => { set(k); ctx.audio.play('ui-click'); choose() }; if (!ok(k)) lock(b, hints.hintFor(ctx, kind, fresh + k), () => ({ ...shown(), ...as(k) })); o.append(b) } return o
  }
  function choose() {
    unlook(); queue.length = 0; S.untried = S.untried.filter(k => k !== pick.form && k !== pick.detail && (k as string) !== `${pick.form}.${pick.design}`)
    phase = 'choose'; benchTest.phase = phase; pips.replaceChildren(); st.lean = 0; if (pick.form === 'circlet' && sprigs() && !asked) { asked = true; pick.sprig = true } const p = shown(), have = pick.stones.length > 0, metal = METAL_INFO[pick.metal], need = metalFor(p), gotMetal = inv.count(metal.item) >= need, [few, many] = range(), short = few - pick.stones.length
    st.show(p); caption(have ? nameOf(p) : 'Nothing yet', have ? descOf({ ...p, quality: 1 }).replace(/^Fine /, '').replace(/^./, c => c.toUpperCase()) : 'It would look something like this, with a stone in it.')
    const gems = h('div', 'sb-gems'); for (const g of GEMS) { const n = left(g), c = h('button', 'cell'); c.dataset.cat = 'gem'; c.title = GEM_INFO[g].label; const im = h('img'); lazyIcon(im, g); c.append(im); if (n) c.append(h('span', 'n', String(n))); c.onclick = () => { take(g); ctx.audio.play('gem', { pitch: 1 + pick.stones.length * 0.12 }); choose() }; if (!inv.count(g)) lock(c, hints.hintFor(ctx, 'gem', g)); else if (!n) c.disabled = true; else if (pick.stones.length >= many) lock(c, hints.hintFor(ctx, 'full', g)); gems.append(c) }
    const sock = h('div', 'sb-sock'); pick.stones.forEach((g, i) => { const b = h('button'), im = h('img'); lazyIcon(im, g); b.append(im); b.title = GEM_INFO[g].label; b.setAttribute('aria-pressed', String(i === slot)); b.onclick = () => { slot = i; ctx.audio.play('ui-click'); choose() }; sock.append(b) }); if (have) { const b = h('button', 'sb-out', 'Take it out'); b.onclick = () => { out(slot); ctx.audio.play('ui-click'); choose() }; sock.append(b) }; sock.append(h('span', 'soft', have ? short > 0 ? `This design wants ${few === 2 ? 'two' : few} stones.` : pick.stones.length >= many ? many > 1 ? 'The first is the middle one.' : 'One stone. That is the design.' : `Room for ${['', 'one', 'two', 'three', 'four', 'five', 'six'][many - pick.stones.length]} more.` : GEMS.some(g => inv.count(g)) ? 'Choose a stone.' : 'No stones in the bag. The hills have some.'))
    const stones = h('div'); stones.append(gems, sock)
    const go = h('button', 'btn main', 'Cut the stone'); go.disabled = !have || short > 0 || !gotMetal; go.onclick = () => cut(); benchTest.start = () => go.click()
    const lo = valueOf({ ...p, quality: 0 }), hi = valueOf({ ...p, quality: 2 }), foot = h('div', 'sb-foot'), w = h('div', 'soft', !gotMetal ? inv.count(metal.item) ? `This size takes ${need === 2 ? 'two' : 'three'} ${metal.item}. You have ${inv.count(metal.item)}.` : `You have no ${metal.item}.` : short > 0 && have ? `This design wants ${few === 2 ? 'two' : few} stones.` : `Worth ${lo} to ${hi} petals, depending on you.`); foot.append(w, go)
    const tabs = h('div', 'tabs'); for (const [k, t] of [['piece', 'Piece'], ...(DESIGNS[pick.form].length ? [['design', 'Design'] as const] : []), ['stones', 'Stones'], ['setting', 'Setting']] as const) { const b = h('button', '', t); if (k !== 'stones' && k !== tab && S.untried.some(u => k === 'design' ? u.startsWith(pick.form + '.') : k === 'piece' ? (FORMS as readonly string[]).includes(u.split('.')[0]) : (DETAILS as readonly string[]).includes(u))) b.append(h('span', 'sb-new', 'New')); b.setAttribute('aria-selected', String(k === tab)); b.onclick = () => { tab = k; ctx.audio.play('ui-click'); choose() }; tabs.append(b) }
    const cuts = h('div', 'sb-cuts'); for (const c of CUTS) { const b = h('button'); b.innerHTML = cutIcon(c); b.append(CUT_INFO[c].label); b.setAttribute('aria-pressed', String(have && pick.cuts[slot] === c)); b.onclick = () => { pick.cuts[slot] = c; ctx.audio.play('gem', { pitch: 1.2, volume: 0.5 }); choose() }; if (!have) lock(b, hints.hintFor(ctx, 'cut', c)); cuts.append(b) }
    // what has been made here before, and what the last tenant had drawn
    const mine = S.book.filter(id => decode(id)), pages8 = [...mine, ...SKETCHES.filter(id => !mine.includes(id) && decode(id))].slice(0, 4), book = h('div', 'sb-cards sb-book')
    for (const id of pages8) {
      const q = decode(id)!, b = h('button'), im = h('img'), was = thumbs.get(id), short = [...new Set(q.stones)].filter(g => inv.count(g) < q.stones.filter(x => x === g).length), D = designOf(q.form, q.design), known = S.forms.includes(q.form) && S.details.includes(q.detail) && (!D || knows(q.form, D))
      im.alt = nameOf(q); if (was) im.src = was; else queue.push(() => { const u = ctx.items.icon(id); thumbs.set(id, u); im.src = u })
      b.title = nameOf(q) + (short.length ? `. Needs ${short.map(g => GEM_INFO[g].label.toLowerCase()).join(' and ')}.` : ''); b.append(im)
      b.onclick = () => { Object.assign(pick, { form: q.form, design: q.design, size: q.size ?? 'm', chain: q.chain ?? 'cable', detail: q.detail, setting: q.setting ?? 'claw', finish: q.finish ?? 'bright', sprig: q.sprig }); if (inv.count(METAL_INFO[q.metal].item)) pick.metal = q.metal; if (!short.length) { pick.stones = [...q.stones]; pick.cuts = q.stones.map((g, k) => q.cuts?.[k] ?? USUAL[g]) } else pick.cuts = pick.stones.map((g, k) => q.cuts?.[k] ?? USUAL[g]); trim(); slot = 0; ctx.audio.play('gem', { pitch: 1.3 }); choose() }; if (!known) lock(b, hints.hintOf(ctx, id), () => q); book.append(b)
    }
    // eight forms at a time, those you can make first
    const kinds = [...FORMS.filter(f => S.forms.includes(f)), ...FORMS.filter(f => !S.forms.includes(f))], sheets = Math.ceil(kinds.length / 8), sheet = kindsAt < 0 ? Math.floor(kinds.indexOf(pick.form) / 8) : kindsAt % sheets, moreKinds = h('button', 'btn quiet', sheet + 1 < sheets ? 'More kinds' : 'Back to the first ones'); moreKinds.onclick = () => { kindsAt = (sheet + 1) % sheets; ctx.audio.play('ui-click'); choose() }
    const luck = h('button', 'btn quiet', 'Surprise me'); luck.onclick = () => { const n = surprise(g => inv.count(g), METALS.filter(m => inv.count(METAL_INFO[m].item))); if (!n) return; Object.assign(pick, { design: undefined, size: 'm', chain: 'cable' }, n); while (metalFor(pick) > inv.count(METAL_INFO[pick.metal].item)) pick.size = 'm'; slot = page = 0; kindsAt = -1; ctx.audio.play('gem', { pitch: 1.4 }); choose() }
    if (tab === 'design' && !DESIGNS[pick.form].length) tab = 'piece'
    const list = [...DESIGNS[pick.form]].sort((a, b) => Number(knows(pick.form, b)) - Number(knows(pick.form, a))), D = designOf(pick.form, pick.design), at8 = list.slice(page * 8, page * 8 + 8), unknown = list.filter(d => !knows(pick.form, d)).length, turnPage = h('button', 'btn quiet', page ? 'Back to the first ones' : 'More designs'); turnPage.onclick = () => { page = (page + 1) * 8 < list.length ? page + 1 : 0; ctx.audio.play('ui-click'); choose() }
    const pages: Record<Tab, Node[]> = {
      design: [sect('Design', D ? D.note : 'The first way anybody made one.', cards(at8.map(d => d.id), pick.design ?? '', k => designOf(pick.form, k)!.label, k => knows(pick.form, designOf(pick.form, k)!), k => ({ design: k, size: 'm', chain: undefined, ...pad(designOf(pick.form, k)) }), k => { pick.design = k; trim() }, pick.form + '.', 'design')), ...(list.length > 8 ? [turnPage] : []),
        ...(D ? [sect('Size', SIZE_INFO[pick.size].note, chips(SIZES, pick.size, k => SIZE_INFO[k].label, () => true, k => { pick.size = k })), ...(links() ? [sect('Chain', p.metal === 'grass' ? 'Grass is plaited, whatever you ask of it.' : CHAIN_INFO[pick.chain].note, chips(CHAINS, p.metal === 'grass' ? 'rope' : pick.chain, k => CHAIN_INFO[k].label, k => p.metal !== 'grass' || k === 'rope' || ['chain', k], k => { pick.chain = k }))] : []), h('p', 'soft', `${D.from.replace(/^./, c => c.toUpperCase())}. ${D.stones[0] === D.stones[1] ? `Takes ${['', 'one stone', 'two stones', 'three stones'][D.stones[0]]}.` : `Takes up to ${['', '', 'two', 'three', 'four', 'five', 'six', 'seven'][D.stones[1]]} stones.`}${unknown ? ` ${unknown === 1 ? 'One design' : `${unknown} designs`} still to learn.` : ''}`)] : [])],
      piece: [sect('Form', FORM_INFO[pick.form].note, cards(kinds.slice(sheet * 8, sheet * 8 + 8), pick.form, k => FORM_INFO[k].label, k => S.forms.includes(k), form => { if (form === pick.form) return {}; const d = knownDesigns(form)[0] ?? DESIGNS[form][0]; return { form, chain: undefined, design: d?.id, size: d ? pick.size : undefined, ...pad(d) } }, formed, '', 'form')), (() => { const r = h('div', '', '', [moreKinds, luck]); r.style.cssText = 'display:flex;justify-content:center;gap:10px'; return r })(),
        ...(pick.form === 'circlet' && (sprigs() || S.tale.done.includes('white')) ? [sect('Woven round it', sprigs() ? p.sprig ? 'It smells the same as the purple. It feels superior.' : 'There is a place for it on both sides of the stone.' : 'White lavender comes up beside daisies, sometimes.', chips(['sprig', 'bare'] as const, p.sprig ? 'sprig' : 'bare', k => k === 'sprig' ? `White lavender  ${sprigs()}` : 'Nothing', k => k === 'bare' || sprigs() > 0 || ['sprig', k], k => { pick.sprig = k === 'sprig' }))] : []),
        sect('Metal', metal.note, chips(METALS, pick.metal, k => `${METAL_INFO[k].label}  ${inv.count(METAL_INFO[k].item)}`, k => inv.count(METAL_INFO[k].item) > 0 || ['metal', k], k => { pick.metal = k })),
        sect('Finish', p.metal === 'grass' ? 'Grass comes as it is.' : FINISH_INFO[p.finish].note, chips(FINISHES, p.finish, k => k === 'old' && p.metal !== 'gold' ? 'Hammered' : FINISH_INFO[k].label, k => p.metal !== 'grass' || k === 'bright' || ['finish', k], k => { pick.finish = k })), sect(mine.length ? 'Your book' : "Ansel's sketchbook", mine.length ? 'Press one to make it again, or make it differently.' : 'Press one to start from his drawing.', book), ...(S.trays?.length && hints.trays ? [(() => { const b = h('button', 'btn quiet', 'Look through your trays'); b.onclick = () => { ctx.audio.play('ui-click'); ctx.ui.close('bench'); hints.trays!(ctx) }; return b })()] : [])],
      stones: [sect('Stones', '', stones), sect(have ? `How the ${GEM_INFO[pick.stones[slot]].label} is cut` : 'Cut', have ? CUT_INFO[pick.cuts[slot]].note : '', cuts)],
      setting: [sect('Setting', SETTING_INFO[pick.setting].note, cards(SETTINGS, pick.setting, k => SETTING_INFO[k].label, () => true, setting => ({ setting }), k => { pick.setting = k })),
        sect('Detail', DETAIL_INFO[pick.detail].note, cards(DETAILS, pick.detail, k => DETAIL_INFO[k].label, k => S.details.includes(k), detail => ({ detail }), k => { pick.detail = k }))],
    }
    const work = loose.wants() && inv.count('aquamarine') ? [(() => { const d = h('div', 'card marigold'), b = h('button', 'btn main', 'Cut the aquamarine'); b.onclick = () => { pick.stones = ['aquamarine']; pick.cuts = ['round']; slot = 0; plain = true; cut() }; benchTest.plain = () => b.click(); d.append(h('div', 'h2', 'A stone for the wheel'), h('p', '', 'Round, and left plain. Nobody will ever see it.'), b); return d })()] : []
    side.replaceChildren(tabs, ...work, ...pages[tab], foot)
  }
  function cut() {
    phase = 'cut'; benchTest.phase = phase; ctx.audio.play('ui-open'); st.clear(); st.lean = 0.5; const g = pick.stones[0], shape = pick.cuts[0], final = facetsOf(shape) ?? roseFacets(), rough = roughFacets(7 + S.made * 13), done = Array<number>(8).fill(-1)
    const dop = new THREE.Group(), tilt = new THREE.Group(); tilt.position.set(0, 0.62, 0); tilt.scale.setScalar(0.4); tilt.rotation.x = 0.42; tilt.add(dop); st.spin.rotation.y = 0; st.spin.add(tilt)
    const facets = (): Facet[] => [...(done.every(d => d >= 0) ? final.filter(f => f.sector < 0) : rough.filter(f => f.sector < 0)), ...done.flatMap((d, i) => (d >= 0 ? final : rough).filter(f => f.sector === i))]
    const mat = gemMaterial(g, facets()), mesh = new THREE.Mesh(solid(facets()), mat); mesh.castShadow = true; dop.add(mesh)
    const brass = new THREE.MeshStandardMaterial({ color: '#d8a850', metalness: 0.7, roughness: 0.3 }), stick = new THREE.Mesh(new THREE.LatheGeometry([[0, -2.4], [0.16, -2.4], [0.13, -1.2], [0.34, -0.92], [0.42, -0.7], [0, -0.6]].map(q => new THREE.Vector2(q[0], q[1])), 24), brass); stick.castShadow = true; dop.add(stick)
    const lineAt = (a: number, r: number, c: string) => { const l = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.62, 0.62], [1.0, 0.36], [1.24, 0.03], [1.02, -0.36], [0.62, -0.66]].map(([x, y]) => new THREE.Vector3(Math.cos(a) * x * r, y * r, Math.sin(a) * x * r))), 20, 0.02, 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); return l }
    const ang = (i: number) => (i + 0.5) / 8 * TAU, lines = done.map((_, i) => { const l = lineAt(ang(i), 1.06, '#ffd890'); dop.add(l); return l }), guide = lineAt(Math.PI / 2, 1.2, '#ffffff'); (guide.material as THREE.MeshBasicMaterial).opacity = 0.75; tilt.add(guide)
    pips.replaceChildren(...done.map(() => h('i'))); caption(`${CUT_INFO[shape].label}, ${GEM_INFO[g].label}`, 'Space or a tap, as each line meets the light. A and D if you would rather turn it yourself.')
    side.replaceChildren(sect('At the wheel', '', h('p', 'soft', 'Eight cuts. It goes around as often as you like, and the stone has all day.' + (isRound(shape) ? ' Then a long polish, until the corners forget they were corners.' : ''))), h('div', 'grow'), (() => { const f = h('div', 'sb-foot'), b = h('button', 'btn quiet', 'Honest work will do'); b.onclick = () => finish(0); f.append(h('div', 'soft'), b); return f })())
    let rot = 0.2, n = 0, over = 0, jolt = 0, cool = 0; const SPD = TAU / 8 / 0.68
    const near = () => { let b = -1, e = 9; done.forEach((d, i) => { if (d >= 0) return; const x = Math.atan2(Math.sin(ang(i) - rot - Math.PI / 2), Math.cos(ang(i) - rot - Math.PI / 2)); if (Math.abs(x) < Math.abs(e)) { e = x; b = i } }); return [b, e] as const }
    benchTest.aim = () => near()[1]
    onTap = () => {
      if (over || cool > 0) return; const [i, e0] = near(), e = Math.abs(e0); if (i < 0) return; cool = 0.16; jolt = 1
      if (e > 0.36) { ctx.audio.play('mine', { pitch: 1.5, volume: 0.3 }); st.sparks(4); return }
      const s = e < 0.1 ? 2 : e < 0.2 ? 1 : 0; done[i] = s; pips.children[n].className = 'cba'[s]; ctx.audio.play('gem', { pitch: Math.pow(2, NOTES[n] / 12) * 0.8, volume: s ? 1 : 0.6 }); if (s === 2) ctx.audio.play('mine', { pitch: 1.9, volume: 0.35 }); n++
      word.textContent = ['Soft', 'True', 'Clean'][s]; word.classList.remove('go'); void word.offsetWidth; word.classList.add('go'); st.sparks(s === 2 ? 46 : s ? 26 : 12)
      const f = facets(); mesh.geometry.dispose(); mesh.geometry = solid(f); setFacets(mat, f); lines[i].visible = false
      if (n === 8) { over = 0.01; guide.visible = false }
    }; benchTest.tap = onTap
    cutTick = dt => {
      cool -= dt; jolt *= Math.exp(-dt * 14); rot += dt * SPD * (over ? 2.2 : 1) * (turn ? turn * 1.5 : 1); dop.rotation.y = rot; tilt.position.y = 0.62 - jolt * 0.02; tilt.rotation.z = jolt * 0.05
      mat.uniforms.uRough.value += ((over ? 0 : 1 - n / 8 * 0.8) - mat.uniforms.uRough.value) * Math.min(1, dt * 7)
      lines.forEach((l, i) => { const x = Math.abs(Math.atan2(Math.sin(ang(i) - rot - Math.PI / 2), Math.cos(ang(i) - rot - Math.PI / 2))); (l.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.88 * Math.max(0, 1 - x / 0.5) ** 2 }); (guide.material as THREE.MeshBasicMaterial).opacity = 0.45 + 0.5 * Math.max(0, 1 - Math.abs(near()[1]) / 0.12)
      if (over && (over += dt) > 1.35) { const sc = done.reduce((a, d) => a + [0.3, 0.7, 1][Math.max(0, d)], 0) / 8; finish(sc >= 0.8 ? 2 : sc >= 0.52 ? 1 : 0) }
    }
  }
  function finish(q: 0 | 1 | 2) {
    if (phase !== 'cut') return; phase = 'done'; benchTest.phase = phase; cutTick = null; onTap = () => {}; st.lean = 0
    if (plain) {
      plain = false; inv.remove('aquamarine'); pick.stones = []; pick.cuts = []; st.clear(); st.sparks(60); ctx.audio.play('gem', { pitch: 1.3 + q * 0.2 }); loose.done(q); pips.replaceChildren(); caption('A stone for the wheel', 'Aquamarine, cut round, and left plain.')
      const f = h('div', 'col'), b = h('button', 'btn main', 'Put it in your pocket'), cd = h('div', 'card marigold'); b.onclick = () => ctx.ui.close('bench'); f.append(b); cd.append(h('div', 'h2', QUALITY[q]), h('p', '', ['It is round, near enough. It has only got to turn.', 'You roll it across the bench, and it comes back.', 'You roll it across the bench, and it does not make a sound.'][q])); side.replaceChildren(cd, h('div', 'grow'), f); return
    }
    const p: Piece = { ...shown(), stones: [...pick.stones], cuts: [...pick.cuts], quality: q }, id = encode(p); for (const g of p.stones) inv.remove(g); inv.remove(METAL_INFO[p.metal].item, metalFor(p)); if (p.sprig) inv.remove(SPRIG); S.made++; { const d = encode({ ...p, quality: 1 }); S.book = [d, ...S.book.filter(x => x !== d)].slice(0, 8) }
    st.show(p); st.sparks(60); ctx.audio.play('craft'); ctx.audio.play('gem', { pitch: 1.3 + q * 0.2 }); inv.add(id, 1); ctx.events.emit('craft', { id }); pips.replaceChildren()
    caption(nameOf(p), descOf(p)); const line = [['Honest work. It looks like a person made it, which one did.', 'A little soft on one side. So are most things worth keeping.'], ['Fine work. The light goes in and comes out better for it.', 'Properly cut. You could charge for this with a straight face.'], ['Exquisite. You check behind you for whoever really did it.', 'Exquisite. Best not to look directly at it before lunch.']][q][S.made % 2]
    const b = (t: string, c: string, f: () => void) => { const e = h('button', 'btn ' + c, t); e.onclick = f; return e }, f = h('div', 'col'), price = h('span', 'price'); price.innerHTML = uiIcon('petal'); price.append(String(valueOf(p)))
    f.append(b('Keep it for now', 'main', () => ctx.ui.close('bench')), b('Wear it', '', () => { wear(ctx, id); ctx.audio.play('place'); ctx.ui.close('bench') }), b('Make another', 'quiet', () => { pick.stones = []; pick.cuts = []; const g = GEMS.find(x => inv.count(x)); if (g) take(g); choose() }))
    const card = h('div', 'card marigold'); card.append(h('div', 'h2', QUALITY[q]), h('p', '', line), h('p', 'soft', 'One for the tray. This one is yours to sell.')); const v = h('div', 'row', 'A fair price would be about'); v.append(price); side.replaceChildren(card, v, h('div', 'grow'), f)
    // hands learn: every second piece shows them another way of doing it
    if (S.made % 2 === 0) { const k = nextDesign(p.form); if (k) learnDesign(ctx, k, 'Your hands worked it out while you were thinking of something else.') }
  }
  // the panel offers us each key first. Enter still presses a button that has been moved to
  const keys = (e: KeyboardEvent) => { if (phase !== 'cut') return false; if (e.code === 'Space' || e.code === 'KeyE' || (e.code === 'Enter' && !side.contains(document.activeElement))) { if (!e.repeat) onTap(); return true } if (e.code === 'KeyA' || e.code === 'ArrowLeft') { turn = -1; return true } if (e.code === 'KeyD' || e.code === 'ArrowRight') { turn = 1; return true } return false }, ku = () => { turn = 0 }
  addEventListener('keyup', ku); box.addEventListener('pointerdown', () => { if (phase === 'cut') onTap() }); box.addEventListener('pointermove', e => { if (phase !== 'cut' && e.buttons) st.turn += e.movementX * 0.012 })
  let ready = warm, drawn = 0; box.classList.toggle('wait', !warm)
  tick = dt => { cutTick?.(dt); if (phase === 'choose') queue.shift()?.(); const w = box.clientWidth, hh = box.clientHeight; if (w && hh && ready) { st.draw(dt, w, hh); if (box.classList.contains('wait') && ++drawn > 1) box.classList.remove('wait') } }
  ctx.ui.open({ id: 'bench', title: 'The bench', element: root, width: 'full', keys, onClose: () => { tick = null; queue.length = 0; phase = 'choose'; removeEventListener('keyup', ku) } }); choose()
  if (!warm) { const un = jewelLightOverride(1), go = () => { ready = warm = true }; st.r.compileAsync(st.s, st.cam).then(go, go); un() }
}
