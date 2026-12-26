/**
 * Building in sand. One kneels at a plot of damp beach and works with bucket, spade and whatever is in the bag: set the mould down, hold to press it firm, let go and it is turned
 * out. Everything stands on, cuts into or sticks to what is there. The view stays where one puts it. Nothing here can fail; what was pressed carelessly only crumbles a little.
 */
import * as THREE from 'three'
import type { Ctx, Interactable, System } from '../../core/types.ts'
import { settings } from '../../core/settings.ts'
import { WIDE } from '../../world/lands.ts'
import { drawnHeight, seaLevelAt, wideReady } from '../../world/wide/ground.ts'
import { sandAt } from '../../world/wide/soil.ts'
import { burst } from '../../gather/fx.ts'
import { uiIcon } from '../../ui/icons.ts'
import { openCamera } from '../photo.ts'
import { type Castle, isBuilt, decoOf, lie, dress, dropCastle, fine, again, lively, pour, newCastle, sand, unlive, work, worked } from './castles.ts'
import { type Mould, type Op, Field, HALF, hash, isMould, reach, SIZE } from './field.ts'
import { bucketAndSpade, FREE, shell, spade } from './tools.ts'
import './sand.css'

type Tool = Op['k'] | 'take' | 'move' | 'water'
interface T { k: Tool; name: string; tip: string }
const GROUPS: [string, T[]][] = [
  ['Moulds', [{ k: 'tower', name: 'Bucket', tip: 'A round tower' }, { k: 'keep', name: 'Keep', tip: 'A square one' }, { k: 'wall', name: 'Wall', tip: 'Joins to what it touches' }, { k: 'gate', name: 'Gate', tip: 'With a way through' }, { k: 'spire', name: 'Cone', tip: 'A roof for a tower' }, { k: 'dome', name: 'Dome', tip: 'Or a roof like this' }, { k: 'house', name: 'House', tip: 'Small, with a gable' }, { k: 'stair', name: 'Steps', tip: 'Five of them' }]],
  ['By paw', [{ k: 'drip', name: 'Drip', tip: 'Wet sand, drop by drop' }, { k: 'heap', name: 'Heap', tip: 'Loose sand, to build higher' }, { k: 'pat', name: 'Pat', tip: 'Flat and smooth' }, { k: 'dig', name: 'Dig', tip: 'Draw a moat with the spade' }, { k: 'water', name: 'Water', tip: 'A few buckets from the sea, for the moat' }, { k: 'move', name: 'Move', tip: 'Pick a piece up, with all that stands on it' }, { k: 'take', name: 'Take back', tip: 'One piece, and what stood on it comes down' }]],
  ['Carve', [{ k: 'window', name: 'Window', tip: 'Cut with a shell' }, { k: 'door', name: 'Door', tip: 'Down at the foot' }, { k: 'crenel', name: 'Notch', tip: 'For the top of a wall' }, { k: 'line', name: 'Line', tip: 'Drawn with a feather' }, { k: 'scoop', name: 'Scoop', tip: 'A pawful out' }]],
]
/** Metres from its foot to where the next piece stands. */
const DECK: Partial<Record<Tool, number>> = { tower: 0.305, keep: 0.355, wall: 0.18, gate: 0.29, dome: 0.15, house: 0.2, stair: 0.12, spire: 0.24 }
const CUTS = new Set<Tool>(['window', 'door', 'crenel', 'line', 'scoop', 'pat']), STROKE = new Set<Tool>(['pat', 'dig', 'line', 'scoop'])
let ctx: Ctx, root: HTMLElement | null = null, f: Field, c: Castle, l: ReturnType<typeof lively>, unlock: (() => void) | null = null, un: (() => void) | null = null
export const building = { get on() { return !!root }, get field() { return f }, get castle() { return c } }
let dye = 0; const seed = () => thing === 'flag' ? dye + 0.4 : +(c.ops.length * 1.37 + 0.7).toFixed(2)
let tool: Tool = 'tower', thing = '', page = 0, turn = 0, tries = 0
const cam = { yaw: 0, pitch: 0.5, d: 2.9, x: 0, z: 0 }, cur = { yaw: 0, pitch: 0.5, d: 2.9, x: 0, z: 0 }, mouse = { nx: 0, ny: 0, over: false, down: null as null | { t: number; x0?: number; y0?: number; x: number; y: number; orbit: boolean; op: Op | null; last: THREE.Vector3; f: number }, fine: false }, rest = { t: 0, x: 0, y: 0 }, keys = new Set<string>(), ray = new THREE.Raycaster(), hit = new THREE.Vector3(), out = new THREE.Vector3(), O = new THREE.Vector3(), aim2 = new THREE.Vector2()
/** Moulds that are being lifted off again. */
let lifting: { g: THREE.Object3D; t: number; y: number; n?: number }[] = [], ghost: THREE.Object3D | null = null, gk = '', where: Op | null = null, me = { a: 0, x: 0, z: 0, walk: 0 }, mark: THREE.Mesh, dirty = false, tick = 0
const E = (t: string, cl = '', html = '') => { const e = document.createElement(t); if (cl) e.className = cl; if (html) e.innerHTML = html; return e }
const once = (id: string, text: string) => { if (sand.told.includes(id)) return; sand.told.push(id); ctx.ui.toast(text) }

/** Whether one can build here, and if not, which way to go. */
export function ground(x: number, z: number): string | null {
  const W = ctx.spaces.world, h = W.groundAt(x, z), sea = seaLevelAt(x, z); if (h < sea + 0.02 || W.waterAt(x, z) > h + 0.02) return 'This is under water. A few steps up the beach it is only damp.'
  if (h > 0.95) return 'Too dry, it runs through the paws. Nearer the water the sand is damp.'
  let lo = 9, hi = -9; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = W.groundAt(x + Math.cos(a) * 1.05, z + Math.sin(a) * 1.05); lo = Math.min(lo, q); hi = Math.max(hi, q) } if (hi - lo > 0.42) return 'It slopes too much here. Where the beach lies flat a tower stands.'
  if (WIDE && z > 300 && wideReady()) for (let i = 0; i < 9; i++) { const a = i * Math.PI / 4, r = i < 8 ? 1.15 : 0; if (sandAt(x + Math.sin(a) * r, z + Math.cos(a) * r) < 0.5) return 'Grass has the ground here. Nearer the water the sand is bare.' }
  for (const s of W.colliders) if (Math.hypot(s.x - x, s.z - z) < (s.kind === 'circle' ? s.r : Math.max(s.hx, s.hz)) + 0.9 && !sand.list.some(k => Math.hypot(k.x - s.x, k.z - s.z) < 2)) return 'There is something in the way. A few steps along the beach there is more room.'
  return null
}
const isSand = (x: number, z: number) => WIDE && wideReady() && z > 300 && sandAt(x, z) > 0.45
/** Where round about the player a castle has room, or why nowhere. */
function site(cx: Ctx): [number, number] | string {
  const p = cx.player.position; let why = ''; for (const a of [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8, Math.PI]) { const x = p.x + Math.sin(cx.player.yaw + a) * 1.55, z = p.z + Math.cos(cx.player.yaw + a) * 1.55; if (sand.list.some(k => Math.hypot(k.x - x, k.z - z) < 2.7)) { why ||= 'Too close to the other one. A few steps further there is room for a second.'; continue } const w = ground(x, z); if (!w) return [x, z]; why ||= w } return why
}
/** True when this beach answered, one way or another. */
export function beach(cx: Ctx): boolean {
  ctx = cx; const p = cx.player.position; if (cx.space.id !== 'world' || !isSand(p.x, p.z)) return false; if (root) { close(); return true } if (cx.ui.openPanel || cx.input.locked) return true
  if (!sand.got) { cx.ui.toast('Good sand, but paws alone make only heaps. A bucket and a spade are lying on the beach by the boathouse.'); return true }
  const near = sand.list.filter(k => !k.by && Math.hypot(k.x - p.x, k.z - p.z) < 2.6).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (near) { open(near); return true }
  const at = site(cx); if (typeof at === 'string') { cx.ui.toast(at); return true } if (sand.list.filter(q => !q.by).length > 11) { cx.ui.toast('Twelve castles stand already. Take one down, or wait for the sea.'); return true } open(newCastle(at[0], cx.spaces.world.groundAt(...at), at[1])); return true
}

function open(k: Castle) {
  c = k; c.melt = 0; const W = ctx.spaces.world; work.id = c.id; l = lively(c); f = new Field(fine(), (x, z) => drawnHeight(c.x + x, c.z + z) - c.y, HALF, undefined, true); f.ops = c.ops.filter(o => o.k !== 'deco'); f.again(); f.skin(); worked(l, f)
  unlock = ctx.input.lock('sand'); document.exitPointerLock?.(); const P = ctx.player.position; me = { a: Math.atan2(P.x - c.x, P.z - c.z), x: P.x, z: P.z, walk: 0 }
  // the view keeps the side one came from: only nearer
  cam.yaw = ctx.cam.yaw; const C = ctx.cam.camera.position; cam.yaw = Math.atan2(C.x - c.x, C.z - c.z); cam.pitch = 0.52; cam.d = 3.35; { const q = [...c.ops].reverse().find(o => isMould(o.k)); turn = q ? q.a : cam.yaw } /* square to whoever looks */ cam.x = cam.z = 0; Object.assign(cur, cam)
  past = []; ahead = []; carry = null; tall = far = 0; lift = Math.max(0, crown() - 0.62) * 0.55; ctx.player.carry({ hands, get speed() { return me.walk }, at(dt, p) { const want = cur.yaw + Math.PI + 0.72 /* across from us, a little to the left, so that one sees the face and the castle hides nobody */, d = Math.atan2(Math.sin(want - me.a), Math.cos(want - me.a)), v = Math.abs(d) > 1.5 ? 3.6 /* before the lens: quickly out of it */ : 1.5, s = Math.max(-v * dt, Math.min(v * dt, d * Math.min(1, dt * 5))); if (Math.abs(d) > 0.12 || me.walk > 0.1) { me.a += s; me.walk = Math.abs(s) / Math.max(dt, 1e-3) * 1.6 } else me.walk = 0; const r = 1.8, x = c.x + Math.sin(me.a) * r, z = c.z + Math.cos(me.a) * r, q = 1 - Math.exp(-dt * 6); me.x += (x - me.x) * q; me.z += (z - me.z) * q; p.set(me.x, W.groundAt(me.x, me.z), me.z); return me.walk > 0.25 ? me.a + Math.PI / 2 * Math.sign(d) : Math.atan2(c.x - me.x, c.z - me.z) } })
  mark ??= new THREE.Mesh(new THREE.RingGeometry(0.02, 0.026, 28), new THREE.MeshBasicMaterial({ color: '#fff3cf', transparent: true, opacity: 0.9, depthTest: false })); mark.renderOrder = 9; mark.visible = false; l.g.add(mark)
  root = E('div', 'house-deco sand-ui'); root.innerHTML = `<div class="house-deco-top"><b class="house-where"><span>In the sand</span></b><div class="house-acts"></div></div><section class="house-deco-tray"><p class="house-hint"></p><header><div class="chips"></div></header><div class="house-wares"></div></section>`; ctx.ui.root.append(root); document.documentElement.classList.add('house-decorating')
  for (const n of ['pointerdown', 'wheel']) for (const q of ['.house-deco-top', '.house-deco-tray']) root.querySelector(q)!.addEventListener(n, e => e.stopPropagation())
  un = listen(); draw(); ctx.audio.play('ui-open'); if (c.y < 0.02 && !c.ops.length) once('low', 'At high water the sea comes up to here. A castle that is to stay wants to be a little higher.')
}
function close() {
  if (!root) return; if (carry) putBack(); empty(); root.remove(); root = null; un?.(); un = null; unlock?.(); unlock = null; document.documentElement.classList.remove('house-decorating'); ctx.renderer.domElement.style.cursor = ''; mark.removeFromParent(); ghost?.removeFromParent(); ghost = null; gk = ''; for (const q of lifting) q.g.removeFromParent(); lifting = []; work.id = 0; ctx.player.carry(null); mouse.down = null; keys.clear()
  if (!c.ops.length) dropCastle(c); else { dress(l); again(l); l.ready = true } ; (ctx.cam as unknown as { snap?(): void }).snap?.(); ctx.audio.play('ui-close'); ctx.save.write()
}
/** The last thing one does at a castle: a photograph of it, from low down, with whoever built it behind. */
function picture() {
  const t = crown(), a = cam.yaw, d = 2.5 + Math.max(0, t - 0.5) * 1.6, W = ctx.spaces.world, x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d, from = new THREE.Vector3(x, Math.max(c.y + 0.55 + t * 0.35, W.groundAt(x, z) + 0.35), z), to = new THREE.Vector3(c.x, c.y + 0.12 + t * 0.35, c.z); close(); openCamera(ctx, { from, to, fov: 42 })
}
// ------------------------------------------------------------------ the tray
/** What is in the bag and small enough to stick on a castle. */
const finds = () => ctx.inventory.all().filter(q => { const d = ctx.items.get(q.id); return q.n > 0 && ['material', 'flower', 'gem', 'nut', 'mushroom', 'keepsake'].includes(d.category) })
function draw() {
  if (!root) return; const acts = root.querySelector('.house-acts')!, B = (html: string, on: () => void, cls = 'btn small', off = false) => { const b = E('button', cls, html) as HTMLButtonElement; b.type = 'button'; b.disabled = off; b.onclick = () => { ctx.audio.play('ui-click'); on(); b.blur() }; return b }
  acts.replaceChildren(B(`Turn left<kbd>T</kbd>`, () => spin(-1)), B(`Turn right<kbd>R</kbd>`, () => spin(1)), B(`${uiIcon('back')}Undo<kbd>Z</kbd>`, undo, 'btn small', !c.ops.length && !past.length && !carry), B(`Redo<kbd>Y</kbd>`, redo, 'btn small', !ahead.length || !!carry), ...(isBuilt(c) ? [B(`${uiIcon('camera')}Picture`, picture)] : []), B(`Done<kbd>Esc</kbd>`, close, 'btn small main'))
  const names = [...GROUPS.map(g => g[0]), 'Finish']; const chips = root.querySelector('.chips')!; chips.replaceChildren(...names.map((n, i) => { const b = B(n, () => { page = i; const g = GROUPS[i]?.[1]; if (g) { if (!g.some(t => t.k === tool)) pick(g[0].k) } else pick('deco', thing || 'flag'); draw() }, 'chip' + (i === page ? ' on' : '')); b.setAttribute('aria-pressed', String(i === page)); return b }))
  const wares = root.querySelector('.house-wares')!, card = (id: string, name: string, on: boolean, go: () => void, n = 0) => { const b = E('button', 'house-ware sand-ware' + (on ? ' on' : ''), `<span class="cell"><img alt="" src="${ctx.items.icon(id)}">${n > 1 ? `<i class="sand-n">${n}</i>` : ''}</span><span>${name}</span>`) as HTMLButtonElement; b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.onclick = () => { ctx.audio.play('ui-click'); go(); draw(); b.blur() }; return b }
  if (page < GROUPS.length) wares.replaceChildren(...GROUPS[page][1].map(t => card('sand:' + t.k, t.name, (carry ? 'move' : tool) === t.k, () => pick(t.k))))
  else wares.replaceChildren(...Object.entries(FREE).filter(q => !q[1].given).map(([k, v]) => card('sand:' + k, v.name, tool === 'deco' && thing === k, () => { if (k === 'flag' && tool === 'deco' && thing === k) dye = (dye + 1) % 6; pick('deco', k) })), ...finds().map(q => card(q.id, ctx.items.get(q.id).name, tool === 'deco' && thing === q.id, () => pick('deco', q.id), q.n)))
  hint()
}
function hint() { if (!root) return; const t = GROUPS.flatMap(g => g[1]).find(q => q.k === (carry ? 'move' : tool)), e = root.querySelector('.house-hint')!, how = carry ? 'Click where it is to go. Undo puts it back.' : tool === 'move' ? 'Click the piece you want.' : isMould(tool) ? 'Hold to press it firm, let go to turn it out.' : tool === 'drip' ? 'Hold still and it grows.' : STROKE.has(tool) ? 'Hold and draw.' : tool === 'water' ? 'Click, and it runs in. By tomorrow night the sand has drunk it.' : tool === 'take' ? 'Click the piece that is to go.' : tool === 'deco' ? 'Click where it is to go.' : 'Click on the sand.'
  e.innerHTML = `<b>${tool === 'deco' && !carry ? FREE[thing]?.tip ?? 'Something you picked up' : t?.tip}.</b> ${how} <span class="soft">Right button or <kbd>Q</kbd><kbd>E</kbd> goes round it, the wheel or <kbd>+</kbd><kbd>-</kbd> comes nearer, <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> looks aside.</span>` }
function pick(k: Tool, id = '') { if (carry) putBack(); tool = k; thing = id; ghost?.removeFromParent(); ghost = null; gk = '' }
const spin = (d: number) => { turn += d * Math.PI / 12; ctx.audio.play('rotate', { volume: 0.6 }) }
/** All that was there before each thing done since one came, and after each thing undone. */
let past: Op[][] = [], ahead: Op[][] = []
const note = () => { past.push([...c.ops]); if (past.length > 80) past.shift(); ahead = [] }
function undo() {
  if (mouse.down?.op) return; if (carry) { putBack(); draw(); return } let to = past.pop(); if (!to) { if (!c.ops.length) return; to = [...c.ops]; while (to.pop()?.j && to.length); } // from before one came: stroke by stroke
  ahead.push([...c.ops]); turnTo(to)
}
function redo() { if (mouse.down?.op || carry) return; const to = ahead.pop(); if (!to) return; past.push([...c.ops]); turnTo(to) }
/** Makes the castle what the list says. What is no longer stuck on it is in the bag, and what is again comes out of there. */
function turnTo(to: Op[]) {
  const n = new Map<string, number>(); for (const [l, k] of [[c.ops, 1], [to, -1]] as const) for (const o of l) if (o.k === 'deco' && !(o.id! in FREE)) n.set(o.id!, (n.get(o.id!) ?? 0) + k)
  for (const [id, k] of n) if (k > 0) ctx.inventory.add(id, k); else for (let i = 0; i < -k; i++) if (!ctx.inventory.remove(id, 1)) { const at = to.map(o => o.id).lastIndexOf(id); to = to.filter((_, i) => i !== at) }
  let p = 0; while (p < c.ops.length && p < to.length && c.ops[p] === to[p]) p++; const off = c.ops.slice(p).filter(o => o.k !== 'deco').length, on = to.slice(p).filter(o => o.k !== 'deco')
  if (off + on.length > 14) { replay(to) } else { for (let i = 0; i < off; i++) f.undo(); for (const o of on) f.add(o); c.ops.splice(0, c.ops.length, ...to); f.skin(); worked(l, f); dress(l); draw() } ctx.audio.play('ui-click', { pitch: 0.8 })
}
function replay(ops: Op[]) { c.ops.splice(0, c.ops.length, ...ops); f.ops = c.ops.filter(o => o.k !== 'deco'); f.again(); f.skin(); worked(l, f); dress(l); draw() }
/** A piece in the air on its way to somewhere else: itself, and what stands on it or is cut into it. */
let carry: { o: Op; with: Op[]; was: Op[] } | null = null
function lift1() {
  const o = piece(); if (!o) { ctx.ui.toast('There is nothing of yours just there. Point at a tower, a wall or a shell.'); return } if (o.k === 'dig' || o.k === 'pat') { ctx.ui.toast('A moat cannot be carried. Take it back, and draw it anew where it should be.'); return }
  const i = c.ops.indexOf(o), more = new Set<Op>(); if (isMould(o.k)) { for (const q of c.ops.slice(i + 1)) if (q.k !== 'dig' && q.k !== 'pat' && inside(o, q.x, q.z, 0.05) && q.y > o.y - 0.03) more.add(q) } else for (let q = i + 1; c.ops[q]?.j; q++) more.add(c.ops[q])
  const was = [...c.ops]; crumbs(o, 10, 0.08, 0.16); ctx.audio.play('sand-lift'); replay(was.filter(q => q !== o && !more.has(q))); settle(o); tool = o.k; thing = o.id ?? ''; turn = o.a; ghost?.removeFromParent(); ghost = null; gk = ''; rest.t = 0; carry = { o, with: [...more], was }; draw()
}
function putBack() { const q = carry!; carry = null; tool = 'move'; replay(q.was); ghost?.removeFromParent(); ghost = null; gk = '' }
function setDown(to: Op) {
  const { o, with: more, was } = carry!, da = to.a - o.a, s = Math.sin(da), q = Math.cos(da), n: Op = { ...o, x: to.x, y: to.y, z: to.z, a: to.a, ...(to.n ? { n: to.n } : {}) }; delete n.v; if (to.v) n.v = to.v; delete n.w; if (to.w) n.w = to.w; delete n.j
  const moved = more.map(e => { const X = e.x - o.x, Z = e.z - o.z; return { ...e, x: to.x + X * q + Z * s, y: e.y + to.y - o.y, z: to.z - X * s + Z * q, a: e.a + da, ...(e.n ? { n: [e.n[0] * q + e.n[2] * s, e.n[1], e.n[2] * q - e.n[0] * s] as [number, number, number] } : {}) } })
  const now = [...c.ops, n, ...moved]; past.push(was); ahead = []; carry = null; if (isMould(n.k) && ghost) { lifting.push({ g: ghost, t: 0, y: n.y }); ghost = null; gk = '' } tool = 'move'; replay(now); settle(n); crumbs(n, 10, 0.05, 0.16); ctx.audio.play(isMould(n.k) ? 'sand-lift' : 'set'); void ctx.player.act('place'); draw()
}
/** The piece one points at: the smallest and latest thing there. */
function piece(): Op | null {
  if (!aimed()) return null; const near = (o: Op) => Math.hypot(o.x - hit.x, o.y - hit.y, o.z - hit.z), ops = [...c.ops].reverse()
  return ops.find(o => o.k === 'deco' && Math.hypot(o.x - hit.x, o.z - hit.z) < (o.id === 'bridge' ? 0.16 : 0.055) && Math.abs(o.y - hit.y) < 0.16) ?? ops.find(o => CUTS.has(o.k) && near(o) < 0.085) ?? ops.find(o => o.k === 'drip' && Math.hypot(o.x - hit.x, o.z - hit.z) < 0.1 && hit.y > o.y - 0.03 && hit.y < o.y + o.f * 0.6 + 0.08)
    ?? ops.find(o => isMould(o.k) && inside(o, hit.x, hit.z, 0.035) && hit.y > o.y - 0.03 && hit.y < o.y + SIZE[o.k][1] + 0.05) ?? ops.find(o => o.k === 'heap' && Math.hypot(o.x - hit.x, o.z - hit.z) < 0.3) ?? ops.find(o => { const p = o.k === 'dig' && o.p; if (p) for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i] - hit.x, p[i + 2] - hit.z) < 0.17) return true; return false }) ?? null
}
function takeBack() {
  const o = piece(); if (!o) { ctx.ui.toast('There is nothing of yours just there. Point at a tower, a wall or a shell.'); return }
  const i = c.ops.indexOf(o), ops = [...c.ops], gone = new Set<Op>([o]), moved = new Map<Op, Op>(); for (let q = i + 1; ops[q]?.j; q++) gone.add(ops[q])
  if (isMould(o.k)) { const h = DECK[o.k] ?? 0.2, w = SIZE[o.k][1]; for (const q of ops.slice(i + 1)) if (q.k !== 'dig' && inside(o, q.x, q.z, 0.05)) { if (q.y > o.y + h - 0.07 && (isMould(q.k) || q.k === 'drip' || q.k === 'heap' || q.y > o.y + w + 0.02)) moved.set(q, { ...q, y: q.y - h }); else if (q.y > o.y - 0.03 && (CUTS.has(q.k) || q.k === 'deco')) gone.add(q) } }
  note(); const back = [...gone].filter(q => q.k === 'deco'); for (const q of back) if (!(q.id! in FREE)) ctx.inventory.add(q.id!, 1)
  const left = ops.filter(q => !gone.has(q)).map(q => moved.get(q) ?? q); crumbs(o, 14, 0.12, 0.16); ctx.audio.play('sand-scoop'); void ctx.player.act('dig'); replay(left); settle(o)
}
// ------------------------------------------------------------------ what the animal has in its paws
let bucket: THREE.Object3D | null = null, bk = '', spd: THREE.Object3D | null = null; const hl = new THREE.Vector3(), hr = new THREE.Vector3(), hands: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null]
/** The mould between both paws while it is not on the sand, else the spade, planted beside them with a paw on its grip. */
function held() {
  const W = ctx.spaces.world, p = ctx.player.position, a = ctx.player.yaw, fx = Math.sin(a), fz = Math.cos(a), away = !where && !lifting.length && !mouse.down?.op && isMould(tool), act = ctx.player.state === 'action', walks = me.walk > 0.25
  const k = away && !act && !walks ? tool as Mould : ''; if (k !== bk) { bucket?.removeFromParent(); bucket = null; bk = k; if (k) { bucket = shell(k).clone(); bucket.scale.setScalar(0.62); W.scene.add(bucket) } }
  if (!spd) { spd = spade(); W.scene.add(spd) } spd.visible = !k && !walks
  if (bucket) { const w = SIZE[k as Mould][0] * 0.62; bucket.position.set(p.x + fx * 0.4, p.y + 0.2, p.z + fz * 0.4); bucket.rotation.set(0, a, 0); hl.set(p.x + fx * 0.36 + fz * (w - 0.02), p.y + 0.3, p.z + fz * 0.36 - fx * (w - 0.02)); hr.set(p.x + fx * 0.36 - fz * (w - 0.02), p.y + 0.3, p.z + fz * 0.36 + fx * (w - 0.02)); hands[0] = hl; hands[1] = hr }
  else if (spd.visible && !act) { const x = p.x + fx * 0.3 - fz * 0.36, z = p.z + fz * 0.3 + fx * 0.36, y = W.groundAt(x, z) - 0.13; spd.position.set(x, y, z); spd.rotation.set(0.08, a, 0.06, 'YXZ'); hr.set(x - fx * 0.02, y + 0.7, z - fz * 0.02); hands[0] = null; hands[1] = hr } else hands[0] = hands[1] = null
}
function empty() { bucket?.removeFromParent(); bucket = null; bk = ''; spd?.removeFromParent(); spd = null; hands[0] = hands[1] = null }
/** A castle that has grown over the edge of the picture: the view goes back slowly, until its top is in it again. */
let far = 0, tall = 0, lift = 0
const crown = () => { let t = 0; for (const o of c.ops) t = Math.max(t, o.y + (isMould(o.k) ? SIZE[o.k][1] : o.k === 'drip' ? o.f * 0.6 : 0)); return t }
// ------------------------------------------------------------------ the paws
const top = (x: number, z: number, from?: number) => f.top(x, z, from)
/** Where a mould would go: on the middle of what one points at, against the side of it, or simply there. */
function seat(k: Mould): Op {
  let x = hit.x, z = hit.z, y = 0, a = turn, [w, , d] = SIZE[k], K = 1; const on = stacked(k) ?? [...c.ops].reverse().find(o => isMould(o.k) && k !== 'wall' && Math.abs(hit.y - o.y - (DECK[o.k] ?? 0)) < (k === 'spire' || k === 'dome' ? 0.2 : 0.13) && inside(o, hit.x, hit.z, 0.02))
  if (on && !mouse.fine && (on.k === 'tower' || on.k === 'keep') && k !== 'wall' && k !== 'gate' && k !== 'stair') { /* packed a little narrower than what it stands on, as one does: no flower pots */ K = Math.max(0.5, (on.w ?? 1) * (k === on.k ? 0.87 : k === 'keep' ? 0.72 : 1)); w *= K; d *= K }
  if (on && !mouse.fine) { if (on.k === 'tower' || on.k === 'keep' || on.k === 'dome' || on.k === 'house') { x = on.x; z = on.z } else { const s = (hit.x - on.x) * Math.cos(on.a) - (hit.z - on.z) * Math.sin(on.a); x = on.x + s * Math.cos(on.a); z = on.z - s * Math.sin(on.a) } y = on.y + (DECK[on.k] ?? 0.2); a = on.a + Math.round((turn - on.a) / (Math.PI / 12)) * Math.PI / 12 }
  else {
    if (k === 'wall' && !mouse.fine) { // between two that stand a wall apart it turns by itself
      const T = c.ops.filter(o => o.k === 'tower' || o.k === 'keep' || o.k === 'dome' || o.k === 'house'); let bd = 0.16; for (const p of T) for (const q of T) if (p.x < q.x || p.x === q.x && p.z < q.z) { const X = q.x - p.x, Z = q.z - p.z, L = Math.hypot(X, Z); if (L < 0.5 || L > 1.05 || Math.abs(p.y - q.y) > 0.1) continue; const t = ((x - p.x) * X + (z - p.z) * Z) / L / L, e = Math.hypot(x - p.x - X * t, z - p.z - Z * t); if (t > 0.15 && t < 0.85 && e < bd) { bd = e; a = Math.atan2(-Z, X); x = p.x + X / 2; z = p.z + Z / 2 } } }
    if (k === 'wall' && !mouse.fine) { // its two ends look for towers, corners and other walls
      let bd = 0.13, bx = 0, bz = 0; const ux = Math.cos(a), uz = -Math.sin(a); for (const o of c.ops) if (isMould(o.k) && o.k !== 'spire' && o.k !== 'stair') for (const s of [-1, 1]) { const ex = x + ux * w * s, ez = z + uz * w * s, r = o.k === 'wall' ? 0 : SIZE[o.k][o.k === 'gate' ? 2 : 0] - 0.03, ps: [number, number][] = o.k === 'wall' || o.k === 'gate' ? [-1, 1].map(q => [o.x + Math.cos(o.a) * (SIZE[o.k as Mould][0] - 0.02) * q, o.z - Math.sin(o.a) * (SIZE[o.k as Mould][0] - 0.02) * q]) : [[o.x - ux * s * r, o.z - uz * s * r]]; for (const [px, pz] of ps) { const q = Math.hypot(px - ex, pz - ez); if (q < bd) { bd = q; bx = px - ex; bz = pz - ez } } } x += bx; z += bz }
    const ys = [[0, 0], [w * 0.7, 0], [-w * 0.7, 0], [0, d * 0.7], [0, -d * 0.7]].map(([p, q]) => top(x + p * Math.cos(a) + q * Math.sin(a), z - p * Math.sin(a) + q * Math.cos(a))), g = (px: number, pz: number) => f.ground(px, pz), base = g(x, z); y = hit.y - base > 0.14 ? ys[0] : Math.min(ys[0], Math.max(base - 0.02, Math.min(...ys) + 0.02))
  }
  // put half over an edge it is pushed back on to what bears it, a hand's breadth at most; what still hangs over will fall
  let v = 0; if (y - f.ground(x, z) > 0.09) for (let n = 0; n < 3; n++) { let mx = 0, mz = 0, on = 0, all = 0; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const p = i / 3 * w * 0.94, q = j / 3 * d * 0.94; if ((k === 'tower' || k === 'spire' || k === 'dome') && i * i + j * j > 9.5) continue; const X = p * Math.cos(a) + q * Math.sin(a), Z = q * Math.cos(a) - p * Math.sin(a); all++; if (f.at(x + X, y - 0.03, z + Z) < 0.03) { on++; mx += X; mz += Z } } v = 1 - on / all; if (n === 2 || v < 0.1 || !on || mouse.fine) break; mx /= on; mz /= on; const l = Math.hypot(mx, mz), t = Math.min(0.07, l) / (l || 1); x += mx * t; z += mz * t }
  const lim = HALF - 0.32; return { k, x: Math.max(-lim, Math.min(lim, x)), y: Math.min(1.25, y), z: Math.max(-lim, Math.min(lim, z)), a, f: 1, ...(v > 0.1 ? { v: +v.toFixed(2) } : {}), ...(K < 1 ? { w: +K.toFixed(3) } : {}), s: +(c.ops.length * 1.37 + 0.7).toFixed(2) }
}
/** Pointing high up at the side of a tower means its top: the uppermost piece of that pile. */
function stacked(k: Mould): Op | undefined {
  if (mouse.fine || k === 'wall' || k === 'gate' || k === 'stair' || Math.hypot(out.x, out.z) < 0.6) return
  const o = [...c.ops].reverse().find(q => isMould(q.k) && q.k !== 'spire' && q.k !== 'wall' && q.k !== 'stair' && inside(q, hit.x, hit.z, 0.05) && hit.y > q.y + SIZE[q.k][1] * 0.5 && hit.y < q.y + SIZE[q.k][1] + 0.03); if (!o) return
  let best = o; for (const q of c.ops) if (isMould(q.k) && q.y > best.y && Math.hypot(q.x - o.x, q.z - o.z) < 0.1) best = q; return best.k === 'spire' ? undefined : best
}
const inside = (o: Op, x: number, z: number, m = 0) => { const K = o.w ?? 1, w = SIZE[o.k as Mould][0] * K, d = SIZE[o.k as Mould][2] * K, X = x - o.x, Z = z - o.z, s = Math.sin(o.a), q = Math.cos(o.a); return Math.abs(X * q - Z * s) < w + m && Math.abs(X * s + Z * q) < d + m }
/** Where one points on the beach itself, whatever has been thrown up there: a moat is not led astray by its own bank. */
function level(): boolean {
  aim2.set(mouse.nx, mouse.ny); ray.setFromCamera(aim2, ctx.cam.camera); O.copy(ray.ray.origin).sub(l.g.position); const D = ray.ray.direction; if (D.y > -0.02) return false; let y = 0; for (let i = 0; i < 3; i++) { hit.copy(D).multiplyScalar((y - O.y) / D.y).add(O); y = f.ground(hit.x, hit.z) } hit.y = y; return Math.max(Math.abs(hit.x), Math.abs(hit.z)) < HALF - 0.2
}
function aimed(): boolean {
  aim2.set(mouse.nx, mouse.ny); ray.setFromCamera(aim2, ctx.cam.camera); O.copy(ray.ray.origin).sub(l.g.position); const D = ray.ray.direction, t = f.hit(O.x, O.y, O.z, D.x, D.y, D.z, 14); if (t < 0) return false; hit.copy(D).multiplyScalar(t).add(O); if (Math.max(Math.abs(hit.x), Math.abs(hit.z)) > HALF - 0.1) return false; out.set(...f.slopeAt(hit.x, hit.y, hit.z, 0.02)); return true
}
function next(): Op | null {
  if (!mouse.over || tool === 'take' || tool === 'move' || tool === 'water' || !aimed()) return null; if (isMould(tool)) return seat(tool); const s = +(c.ops.length * 1.37 + 0.7).toFixed(2), side = Math.hypot(out.x, out.z) > 0.55, a = side ? Math.atan2(out.x, out.z) : turn, o: Op = { k: tool as Op['k'], x: hit.x, y: hit.y, z: hit.z, a, f: 1, s }
  if (tool === 'door') { if (!side) return null; o.y = Math.max(top(hit.x + out.x * 0.12, hit.z + out.z * 0.12, hit.y + 0.05), -0.1) + 0.004 } if (tool === 'window' && !side) return null
  if (tool === 'crenel') { o.y = top(hit.x, hit.z, hit.y + 0.1); if (side) { o.x -= out.x * 0.05; o.z -= out.z * 0.05; o.y = top(o.x, o.z, hit.y + 0.3) } } if (tool === 'deco') { o.id = thing; o.n = [out.x, out.y, out.z].map(v => +v.toFixed(2)) as [number, number, number]; if (thing in FREE) { o.y = top(hit.x, hit.z, hit.y + 0.03); if (side) o.y = hit.y } o.a = turn; if (thing === 'bridge') span(o) } return o
}
/** Over a moat it lies from bank to bank by itself, whichever way that runs there. */
function span(o: Op) {
  let bd = 0.2, bx = 0, bz = 0, a = 0; for (const q of c.ops) if (q.k === 'dig') for (let i = 0, p = q.p!; i + 3 < p.length; i += 3) { const ux = p[i + 3] - p[i], uz = p[i + 5] - p[i + 2], L = ux * ux + uz * uz || 1e-6, t = Math.max(0, Math.min(1, ((o.x - p[i]) * ux + (o.z - p[i + 2]) * uz) / L)), x = p[i] + ux * t, z = p[i + 2] + uz * t, d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; bx = x; bz = z; a = Math.atan2(ux, uz) + Math.PI / 2 } }
  if (bd < 0.2) { o.x = bx; o.z = bz; o.a = a; let best = 0.75; for (const g of c.ops) if ((g.k === 'gate' || g.k === 'door') && Math.hypot(g.x - bx, g.z - bz) < 0.95) for (const t of [g.a, g.a + Math.PI]) { const e = Math.abs(Math.atan2(Math.sin(t - a), Math.cos(t - a))); if (e < best) { best = e; o.a = t } } } // straight on to a gate that is there
  const s = Math.sin(o.a), q = Math.cos(o.a), end = (e: number) => { let y = -9; for (const r of [0.13, 0.17, 0.21, 0.25]) { const x = o.x + s * r * e, z = o.z + q * r * e, h = f.ground(x, z) + 0.12; if (f.at(x, h, z) > 0.01) y = Math.max(y, top(x, z, h)) /* what is higher is a wall, not a bank */ } return y > -9 ? y : f.ground(o.x + s * 0.2 * e, o.z + q * 0.2 * e) + 0.04 }, p = end(1), m = end(-1), t = Math.max(-0.3, Math.min(0.3, (p - m) / 0.38)), L = Math.hypot(1, t); o.y = (p + m) / 2 - 0.002; o.n = [-s * t / L, 1 / L, -q * t / L]
}
function put(o: Op, live = false) { if (o.k === 'deco') { c.ops.push(o); dress(l); return } f.add(o); c.ops.push(o); f.skin(); worked(l, f); if (!live) settle(o) }
/** Whatever hung on sand that is no longer there comes down to where there is some. */
function settle(o: Op) { const r = reach(o); let moved = false; for (let i = 0; i < c.ops.length; i++) { const d = c.ops[i]; if (d.k === 'deco' && d.id !== 'bridge' && d.x > r[0] && d.x < r[3] && d.z > r[2] && d.z < r[5]) { const v = f.at(d.x, d.y, d.z); if (v > 0.03 || v < -0.022) { c.ops[i] = { ...d, y: v < 0 ? top(d.x, d.z) : top(d.x, d.z, d.y + 0.02), n: [0, 1, 0] }; moved = true } } } if (moved || isMould(o.k)) dress(l) }
const world = (o: { x: number; y: number; z: number }, up = 0) => new THREE.Vector3(c.x + o.x, c.y + o.y + up, c.z + o.z), crumbs = (o: { x: number; y: number; z: number }, n: number, up = 0.05, r = 0.12) => burst('dust', world(o, up), { n, speed: 0.35, up: 0.4, size: 0.05, radius: r, colors: ['#cdb488', '#b99c6e', '#e2cda2'] })
const voice = () => tool === 'dig' || tool === 'heap' || tool === 'scoop' ? 'sand-scoop' : tool === 'pat' ? 'sand-pat' : 'sand-carve'
function begin() {
  const d = mouse.down!; if (d.orbit) return; if (carry) { const o = next(); if (o) { setDown(o); mouse.down = null } else d.orbit = true; return } if (tool === 'move') { if (aimed()) { lift1(); mouse.down = null } else d.orbit = true; return } if (tool === 'take') { if (aimed()) { takeBack(); mouse.down = null } else d.orbit = true; return } if (tool === 'water') { mouse.down = null; if (!level() && !aimed()) return; const w = pour(c); if (w !== 'in') { ctx.ui.toast(w === 'none' ? 'Nothing to pour it into yet. Dig a moat first, with the spade.' : 'It is full to the brim. That will do until tomorrow night.'); return } ctx.audio.play('water'); void ctx.player.act('place'); return } const o = next(); if (!o) { if (!aimed()) d.orbit = true; else if (tool === 'window' || tool === 'door') ctx.ui.toast('That is cut into a wall. Point at the side of something.'); return } d.last.copy(hit)
  if (isMould(tool)) { if (o.y > 1.24) { ctx.ui.toast('Higher than this the sand does not carry. A cone or a flag will still go on top of something lower.'); return } if ((o.v ?? 0) > 0.3) once('wide', 'That is broader than what it stands on. What sticks out breaks off and lies at the foot.'); d.op = o; d.f = 0; ctx.audio.play('sand-turn'); void ctx.player.act('place'); return }
  if (tool === 'deco') { if (o.id !== 'bridge') o.s = seed(); if (!(thing in FREE)) { if (!ctx.inventory.remove(thing, 1)) return; } note(); put(o); ctx.audio.play('set'); void ctx.player.act('place'); if (!(thing in FREE) && !ctx.inventory.count(thing)) pick('deco', 'flag'); draw(); mouse.down = null; return }
  if (tool === 'dig') { if (!level()) return; o.p = [hit.x, f.ground(hit.x, hit.z), hit.z]; void ctx.player.act('dig') } else void ctx.player.act(tool === 'heap' ? 'dig' : 'pick')
  note(); d.op = o; d.t = 0; if (tool === 'drip') { o.f = 0.12; o.y = top(o.x, o.z, o.y + 0.04); put(o); ctx.audio.play('sand-pat', { pitch: 1.5 }) } else { put(o); crumbs(o, 4, 0, 0.05); ctx.audio.play(voice()) } draw(); if (!STROKE.has(tool) && tool !== 'drip') mouse.down = null
}
function hold(dt: number) {
  const d = mouse.down!, o = d.op; d.t += dt; if (!o || d.orbit) return
  if (isMould(o.k)) { const was = d.f; d.f = Math.min(1, d.t / 0.95); if (was < 1 && d.f === 1) { ctx.audio.play('sand-pat', { pitch: 0.55 }); crumbs(o, 9, 0.01, SIZE[o.k][0] + 0.02); root!.querySelector('.house-hint')!.innerHTML = '<b>Firm.</b> Let go, and it comes off.' } else if (Math.floor(was * 5) !== Math.floor(d.f * 5)) { ctx.audio.play('sand-pat', { pitch: 0.8 + d.f * 0.4, volume: 0.5 }); crumbs(o, 2, 0.02, SIZE[o.k][0] + 0.03) } return }
  if (o.k === 'drip') { o.f = Math.min(1, o.f + dt / 3.4); if ((d.f += dt) > 0.11 && o.f < 1 && o.y + o.f * 0.56 < 1.35) { d.f = 0; f.again(reach(o)); f.skin(); worked(l, f); tick++; if (tick % 2) ctx.audio.play('sand-pat', { pitch: 1.5 + hash(tick) * 0.4, volume: 0.35 }) } return }
  if (o.k === 'dig' ? !level() : !aimed()) return
  const far = Math.hypot(hit.x - d.last.x, hit.y - d.last.y, hit.z - d.last.z); if (o.k === 'dig') { if (far > 0.045) { d.last.copy(hit); o.p!.push(hit.x, f.ground(hit.x, hit.z), hit.z); const r1 = reach({ ...o, p: o.p!.slice(-9) }); f.again(r1); f.skin(); worked(l, f); crumbs(hit, 2, 0, 0.08); if ((tick += 1) % 4 === 0) { ctx.audio.play('sand-scoop', { volume: 0.7 }); void ctx.player.act('dig') } } return }
  if (far > (o.k === 'line' ? 0.05 : 0.07)) { d.last.copy(hit); const q = next(); if (q) { if (q.k === 'line') q.a = o.a; q.j = 1; put(q, true); crumbs(q, 1, 0, 0.02); if ((tick += 1) % 3 === 0) ctx.audio.play(voice(), { volume: 0.6 }) } }
}
function letgo() {
  const d = mouse.down; mouse.down = null; if (!d || d.orbit || !d.op) return; const o = d.op; if (!isMould(o.k)) { settle(o); draw(); return }
  o.f = +(0.5 + 0.5 * d.f).toFixed(2); note(); put(o); if (ghost) { lifting.push({ g: ghost, t: 0, y: o.y }); ghost = null; gk = '' } rest.t = 60; rest.x = mouse.nx; rest.y = mouse.ny; /* first one looks at what came out */ crumbs(o, 10, 0.06, SIZE[o.k][0]); ctx.audio.play('sand-lift'); if (d.f < 0.45 && ++tries > 1) once('firm', 'Hold it a moment longer and it comes out crisp. Like this it crumbles, which can be just as pretty.'); draw()
}
// ------------------------------------------------------------------ hands and keys
function listen() {
  const cv = ctx.renderer.domElement, at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); mouse.nx = (e.clientX - r.left) / r.width * 2 - 1; mouse.ny = 1 - (e.clientY - r.top) / r.height * 2; mouse.fine = e.shiftKey }, pts = new Map<number, [number, number]>(); let pinch = 0
  const pd = (e: PointerEvent) => { if (e.target !== cv || ctx.ui.openPanel) return; e.preventDefault(); e.stopImmediatePropagation(); at(e); mouse.over = true; if (e.pointerType !== 'mouse') pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size > 1) { if (mouse.down?.op && !isMould(mouse.down.op.k)) letgo(); mouse.down = { t: 0, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, orbit: true, op: null, last: new THREE.Vector3(), f: 0 }; pinch = 0; return } mouse.down = { t: 0, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, orbit: e.button !== 0, op: null, last: new THREE.Vector3(), f: 0 }; begin() }
  const pm = (e: PointerEvent) => { at(e); mouse.over = e.target === cv; const d = mouse.down; if (pts.has(e.pointerId)) { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size > 1) { const [a, b] = [...pts.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / q); pinch = q } } if (d?.orbit) { cam.yaw -= (e.clientX - d.x) * 0.006 / Math.max(1, pts.size); cam.pitch = Math.max(0.12, Math.min(1.35, cam.pitch + (e.clientY - d.y) * 0.005 / Math.max(1, pts.size))); d.x = e.clientX; d.y = e.clientY } }
  const pu = (e: PointerEvent) => { pts.delete(e.pointerId); const d = mouse.down; if (d?.orbit && e.button === 0 && !pts.size && d.t < 0.9 && Math.hypot(e.clientX - d.x0!, e.clientY - d.y0!) < 5) ctx.ui.toast(c.ops.length ? 'Out there the sand is loose. This castle ends where it is trodden; a few steps along the beach there is room for another.' : 'Out there the sand is loose. Build on the round that is trodden flat.'); if (d) letgo() }, zoom = (k: number) => { cam.d = Math.max(0.9, Math.min(5.6, cam.d * k)); far = 0 }, wh = (e: WheelEvent) => { if (e.target !== cv) return; e.stopImmediatePropagation(); zoom(1 + Math.max(-1, Math.min(1, e.deltaY * 0.01)) * 0.12) }, cm = (e: Event) => { if (e.target === cv) e.preventDefault() }
  const kd = (e: KeyboardEvent) => { if (ctx.ui.openPanel || e.metaKey || e.altKey) return; const k = e.code; if (e.key === 'Tab' || (k === 'Enter' || k === 'Space') && root?.contains(document.activeElement)) return; if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyT', 'KeyZ', 'KeyB', 'Escape', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k) || !e.ctrlKey) { e.stopImmediatePropagation(); if (k !== 'F5' && k !== 'F12') e.preventDefault() } if (k === 'KeyR') spin(e.shiftKey ? -1 : 1); else if (k === 'KeyT') spin(-1); else if (e.repeat) return; else if (k === 'KeyZ') { if (e.shiftKey) redo(); else undo() } else if (k === 'KeyY') redo(); else if (e.key === '+' || e.key === '=') zoom(0.86); else if (e.key === '-') zoom(1.16); else if (k === 'Escape' && carry) { putBack(); draw() } else if (k === 'Escape') close(); else keys.add(k) }, ku = (e: KeyboardEvent) => { keys.delete(e.code) }
  const L: [string, unknown][] = [['pointerdown', pd], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu], ['wheel', wh], ['contextmenu', cm], ['keydown', kd], ['keyup', ku]]; for (const [n, g] of L) addEventListener(n, g as EventListener, { capture: true, passive: false }); return () => { for (const [n, g] of L) removeEventListener(n, g as EventListener, true) }
}
// ------------------------------------------------------------------
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt))
export const sandSystem: System = {
  name: 'sand building',
  setup(cx) {
    ctx = cx; const W = cx.spaces.world, at = new THREE.Vector3(0, -99, 0), again2: Interactable = { space: 'world', position: at, radius: 2.1, priority: -0.5, turn: false, prompt: () => root || !sand.got ? null : 'Go on building', interact: () => void beach(cx) }; cx.interactables.add(again2); void W
    cx.events.on('space', () => { if (root) close() })
    // bucket and spade, half sunk in, where somebody left them
    let lying: THREE.Group | null = null; const B = { x: -27, z: 545 }, bp = new THREE.Vector3(B.x, -99, B.z)
    layout = () => { if (sand.got) { if (lying) { lying.removeFromParent(); lying = null; bp.y = -99 } return } if (lying || !WIDE || !wideReady() || Math.hypot(cx.player.position.x - B.x, cx.player.position.z - B.z) > 90) return; const y = W.groundAt(B.x, B.z); bp.y = y + 0.2; lying = bucketAndSpade(); lying.position.set(B.x, y, B.z); W.scene.add(lying) }
    const here = new THREE.Vector3(); cx.interactables.add({ space: 'world', position: here, radius: 1.6, priority: -1, turn: false, prompt: () => !root && still > 0.5 && sand.got ? offer : null, interact: () => void beach(cx) })
    stand = dt => { const p = cx.player.position, on = cx.player.state === 'idle' && !cx.player.carried; if (!on || !sand.got || cx.space.id !== 'world') { still = 0; return } if (Math.hypot(p.x - stood[0], p.z - stood[1]) > 0.5) { still = 0; stood[0] = p.x; stood[1] = p.z } const was = still; still += dt; if (was < 0.4 && still >= 0.4) { offer = null; if (isSand(p.x, p.z) && at.y < -50) { here.set(p.x + Math.sin(cx.player.yaw) * 0.6, p.y + 0.3, p.z + Math.cos(cx.player.yaw) * 0.6); const h = W.groundAt(p.x, p.z); if (h < 0.95) { if (typeof site(cx) !== 'string') offer = 'Build in the sand' } else once('dry', 'Too dry here, it runs through the paws. Nearer the water the sand is damp.') } } }
    cx.interactables.add({ space: 'world', position: bp, radius: 1.7, priority: 1, prompt: () => lying ? 'Take the bucket and spade' : null, interact: () => { sand.got = true; layout(); void cx.player.act('pick'); cx.audio.play('discover'); cx.ui.toast('A bucket and a spade. Stand still on the bare beach, not too far from the water, and you can build.'); cx.save.write() } })
    nearest = () => { const p = cx.player.position; let b = 3; at.y = -99; for (const k of sand.list) if (!k.by) { const d = Math.hypot(k.x - p.x, k.z - p.z); if (d < b) { b = d; const q = Math.max(0, d - 1.4) / Math.max(d, 0.01); at.set(p.x + (k.x - p.x) * q * 0.8, k.y + 0.4, p.z + (k.z - p.z) * q * 0.8) } } }
  },
  update(_c, dt) {
    if (!root) { stand(dt); if ((wait -= dt) < 0) { wait = 0.2; layout(); nearest() } return } if (ctx.space.id !== 'world') { close(); return }
    if (keys.has('KeyQ') || keys.has('ArrowLeft')) cam.yaw += dt * 1.3; if (keys.has('KeyE') || keys.has('ArrowRight')) cam.yaw -= dt * 1.3; if (keys.has('ArrowUp')) cam.pitch = Math.min(1.35, cam.pitch + dt * 0.8); if (keys.has('ArrowDown')) cam.pitch = Math.max(0.12, cam.pitch - dt * 0.8)
    if (mouse.down?.orbit || keys.has('KeyQ') || keys.has('KeyE') || keys.has('ArrowLeft') || keys.has('ArrowRight')) { let n = 0, x = 0, z = 0; for (const o of c.ops) if (isMould(o.k)) { n++; x += o.x; z += o.z } const q = n ? 0.7 / n : 0; cam.x = damp(cam.x, x * q, 2.5, dt); cam.z = damp(cam.z, z * q, 2.5, dt) } /* going round it means round the castle */
    const mx = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), mz = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0); if (mx || mz) { const s = Math.sin(cur.yaw), q = Math.cos(cur.yaw); cam.x = Math.max(-0.7, Math.min(0.7, cam.x + (mx * q + mz * s) * dt * 1.2)); cam.z = Math.max(-0.7, Math.min(0.7, cam.z + (mz * q - mx * s) * dt * 1.2)) }
    { const t = crown(); if (t > tall + 0.02) { tall = t; const need = 3.35 + Math.max(0, t - 0.75) * 1.7; if (cam.d > 2.2 && need > cam.d) far = Math.min(4.6, need) } if (far) { cam.d = Math.min(far, cam.d + dt * 0.35); if (cam.d >= far || mouse.down?.orbit) far = 0 } lift = damp(lift, Math.max(0, tall - 0.62) * 0.55, 1.2, dt) }
    const k = settings.calmCamera || settings.reducedMotion ? 16 : 11; for (const n of ['yaw', 'pitch', 'd', 'x', 'z'] as const) cur[n] = damp(cur[n], cam[n], k, dt)
    const C = ctx.cam.camera, cp = Math.cos(cur.pitch), ty = c.y + 0.22 + lift; C.position.set(c.x + cur.x + Math.sin(cur.yaw) * cp * cur.d, ty + Math.sin(cur.pitch) * cur.d, c.z + cur.z + Math.cos(cur.yaw) * cp * cur.d); C.position.y = Math.max(C.position.y, ctx.spaces.world.groundAt(C.position.x, C.position.z) + 0.3); for (let i = 1; i < 8; i++) { const t = i / 8, x = C.position.x + (c.x - C.position.x) * t, z = C.position.z + (c.z - C.position.z) * t, g = ctx.spaces.world.groundAt(x, z) + 0.12; if (Math.hypot(x - c.x, z - c.z) > 1.2) C.position.y = Math.max(C.position.y, (g - ty * t) / (1 - t)) } /* never behind a dune */ C.up.set(0, 1, 0); C.lookAt(c.x + cur.x, ty - 0.15 * cur.d, c.z + cur.z); if (C.fov !== 45) { C.fov = 45; C.updateProjectionMatrix() } C.updateMatrixWorld()
    if (rest.t > 0) { rest.t -= dt; if (mouse.down || rest.t < 58.8 && Math.hypot(mouse.nx - rest.x, mouse.ny - rest.y) > 0.06) rest.t = 0 }
    if (mouse.down) hold(dt)
    const d = mouse.down; if (!(d?.op && isMould(d.op.k))) where = d?.orbit || rest.t > 0 ? null : next(); else where = d.op; held()
    const want = where ? isMould(tool) ? tool : tool === 'deco' ? 'deco' + thing + dye : '' : ''; if (want !== gk) { ghost?.removeFromParent(); ghost = null; gk = want; if (want) { ghost = isMould(tool) ? shell(tool).clone() : decoOf({ k: 'deco', id: thing, x: 0, y: 0, z: 0, a: 0, f: 1, s: seed() }); l.g.add(ghost) } }
    if (ghost && where) { const o = where, dn = d?.op ? d.f : 0; ghost.position.set(o.x, o.y + (isMould(o.k) ? 0.045 * (1 - Math.min(1, dn * 6)) + (dn && dn < 1 ? Math.sin(dn * 60) * 0.0025 : 0) : 0.004), o.z); if (isMould(o.k)) { ghost.rotation.set(0, o.a, 0); ghost.scale.set(o.w ?? 1, 1, o.w ?? 1) } else lie(o, ghost) }
    if ((tool === 'take' || tool === 'move') && !d?.orbit && mouse.over) { const q = piece(); if (q) where = { ...q, k: 'deco', y: hit.y, x: hit.x, z: hit.z } }
    mark.visible = !!where && !isMould(tool) && tool !== 'deco'; if (mark.visible) { mark.position.set(where!.x, where!.y, where!.z).addScaledVector(out, 0.004); mark.quaternion.setFromUnitVectors(O.set(0, 0, 1), out); mark.scale.setScalar(tool === 'take' || tool === 'move' ? 2.6 : tool === 'dig' ? 3.4 : tool === 'heap' ? 8 : tool === 'pat' ? 4.5 : tool === 'scoop' ? 3 : tool === 'door' ? 2 : tool === 'line' || tool === 'drip' ? 0.6 : 1.1) }
    ctx.renderer.domElement.style.cursor = d?.orbit ? 'grabbing' : where ? isMould(tool) ? 'none' : 'crosshair' : 'default'
    for (let i = lifting.length - 1; i >= 0; i--) { const q = lifting[i]; q.t += dt; const u = q.t / 0.95, e = u < 0.2 ? 0 : ((u - 0.2) / 0.8) ** 2; q.g.position.y = q.y + e * 0.62; q.g.rotation.z = u < 0.35 ? Math.sin(q.t * 42) * 0.02 : u > 0.6 ? (u - 0.6) * 0.5 : 0; if (u > 0.2 && u < 0.7 && (q.n = (q.n ?? 0) + dt) > 0.07) { q.n = 0; crumbs({ x: q.g.position.x, y: q.g.position.y, z: q.g.position.z }, 3, 0.02, 0.16) } if (u >= 1) { q.g.removeFromParent(); lifting.splice(i, 1) } } void dirty; void unlive
  },
}
const stood = [0, 0]; let still = 0, offer: string | null = null, nearest = () => {}, layout = () => {}, stand = (_dt: number) => {}, wait = 0
