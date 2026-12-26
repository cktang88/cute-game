/**
 * Giving them a face. One stands beside what one has rolled, goes round it freely, and puts things where one points: ears and a tail of snow, twigs, stones, a hat, a scarf, or
 * whatever is in the bag. There is no right way and nothing is counted. Mouse, keys, touch and pad.
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { touch } from '../ui/dom.ts'
import { uiIcon } from '../ui/icons.ts'
import { drawnHeight } from '../world/wide/ground.ts'
import { BITS } from '../house/sand/tools.ts'
import { spray } from '../world/snowplay.ts'
import { day, drop, isMan, lively, type Live, rebuild, work } from './men.ts'
import { LUMPS } from './pictures.ts'
import { type Lump, type Man, type Op, thaw } from './shape.ts'
import { ballAt, FROM_BAG, thing, THINGS } from './things.ts'
import { onDress } from './roll.ts'
import '../house/sand/sand.css'

let ctx: Ctx, root: HTMLElement | null = null, m: Man, l: Live, un: (() => void) | null = null, unlock: (() => void) | null = null
/** The place where one stood when it was done: no words over the new face until one goes a step. */
export const admire = { x: 1e9, z: 0 }
export const dressing = { get on() { return !!root }, get man() { return m } }
type Tool = { t: Lump | 'thing'; id: string }
let tool: Tool = { t: 'thing', id: 'coal' }, page = 1, turn = 0, big = 1, sure = 0; const last: Record<number, Tool> = {}
const cam = { yaw: 0, pitch: 0.2, d: 3, y: 0 }, cur = { yaw: 0, pitch: 0.2, d: 3, y: 0 }, mouse = { nx: 0, ny: 0.1, over: false, orbit: null as null | { x: number; y: number; far: number }, keyed: false }, keys = new Set<string>(), ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), O = new THREE.Vector3(), me = { a: 0, x: 0, z: 0, walk: 0 }
let ghost: THREE.Object3D | null = null, gk = '', aim: Op | null = null, mark: THREE.Mesh, padWas: boolean[] = []
/** Whether a click takes off instead of putting on: X held, or the button pressed. */
let lifts = false; const taking = () => lifts || keys.has('KeyX')
const E = (t: string, cl = '', html = '') => { const e = document.createElement(t); if (cl) e.className = cl; if (html) e.innerHTML = html; return e }
const head = () => m.balls[m.balls.length - 1], tall = () => head().y + head().r
export const bindDress = (c: Ctx) => { ctx = c; onDress(open); c.events.on('space', () => { if (root) close() }) }

export function open(k: Man) {
  if (root) return; m = k; work.id = m.id; l = lively(m); // what has softened since is how it is now: one goes on from there
  if (l.soft > 0) { for (const [i, o] of m.balls.entries()) { const c = l.body.sink([o.x, o.y, o.z]); o.x = c[0]; o.z = c[2]; o.y = c[1]; o.r *= thaw(i, m.balls.length, l.soft) } for (const o of m.ops) { const c = l.body.onto(l.body.sink([o.x, o.y, o.z]), o.n); if (o.t === 'thing') [o.x, o.y, o.z] = c; else { const q = l.body.sink([o.x, o.y, o.z]); o.x = q[0]; o.z = q[2]; o.y = q[1] } } } m.day = day(); rebuild(l)
  unlock = ctx.input.lock('snowman'); document.exitPointerLock?.(); const P = ctx.player.position, C = ctx.cam.camera.position; me.a = Math.atan2(P.x - m.x, P.z - m.z); me.x = P.x; me.z = P.z; me.walk = 0; cam.yaw = Math.atan2(C.x - m.x, C.z - m.z); cam.pitch = 0.16; cam.d = 1.9 + tall() * 1.42; cam.y = tall() * 0.62; Object.assign(cur, cam); sure = 0; big = 1; turn = 0; lifts = false; mouse.over = false; mouse.nx = 0; mouse.ny = 0.15
  ctx.player.carry({ get speed() { return me.walk }, at(dt, p) { // beside it, half turned to it, out of the way of whoever looks
    const r = Math.max(...m.balls.map(b => b.r)) + 0.55, want = cur.yaw - 1.85, d = Math.atan2(Math.sin(want - me.a), Math.cos(want - me.a)), q = 1 - Math.exp(-dt * 5); if (Math.abs(d) > 0.12 || me.walk > 0.1) { me.a += Math.max(-1.7 * dt, Math.min(1.7 * dt, d * Math.min(1, dt * 5))); me.walk = Math.abs(d) > 0.06 ? Math.min(1.4, Math.abs(d) * 3) : 0 } else me.walk = 0
    me.x += (m.x + Math.sin(me.a) * r - me.x) * q; me.z += (m.z + Math.cos(me.a) * r - me.z) * q; p.set(me.x, drawnHeight(me.x, me.z) + 0.02, me.z); return me.walk > 0.25 ? me.a + Math.PI / 2 * Math.sign(d) : Math.atan2(m.x - me.x, m.z - me.z) + 0.35 } })
  mark ??= new THREE.Mesh(new THREE.RingGeometry(0.0255, 0.028, 40), new THREE.MeshBasicMaterial({ color: '#c8502f', transparent: true, opacity: 0.9, depthTest: false })); mark.renderOrder = 9; mark.visible = false; l.g.add(mark)
  root = E('div', 'house-deco sand-ui'); root.innerHTML = `<div class="house-deco-top"><b class="house-where"><span>In the snow</span></b><div class="house-acts"></div></div><section class="house-deco-tray"><p class="house-hint"></p><header><div class="chips"></div></header><div class="house-wares"></div></section>`; ctx.ui.root.append(root); document.documentElement.classList.add('house-decorating')
  for (const n of ['pointerdown', 'wheel']) for (const q of ['.house-deco-top', '.house-deco-tray']) root.querySelector(q)!.addEventListener(n, e => e.stopPropagation())
  un = listen(); draw(); ctx.audio.play('ui-open')
}
export function close() {
  if (!root) return; root.remove(); root = null; un?.(); un = null; unlock?.(); unlock = null; document.documentElement.classList.remove('house-decorating'); ctx.renderer.domElement.style.cursor = ''; mark.removeFromParent(); wipe(); work.id = 0; m.yaw = cur.yaw; m.day = day(); ctx.player.carry(null); admire.x = me.x; admire.z = me.z; keys.clear(); mouse.orbit = null; l.farDue = true
  ;(ctx.cam as unknown as { snap?(): void }).snap?.(); ctx.audio.play('ui-close'); ctx.events.emit('snowman' as never, { man: m } as never); ctx.save.write()
}
/** What is only held there is seen through a little. */
const AIR = BITS.clone(); AIR.transparent = true; AIR.opacity = 0.6
const airy = (o: THREE.Object3D) => { o.traverse(e => { const q = e as THREE.Mesh; if (q.isMesh) { q.castShadow = false; if (q.material === BITS) q.material = AIR } }); return o }
const wipe = () => { ghost?.removeFromParent(); ghost = null; gk = '' }

// ------------------------------------------------------------------ the tray
const PAGES = ['Of snow', 'Found', 'To wear', 'From the bag'], bag = () => ctx.inventory.all().filter(q => q.n > 0 && !['seed', 'furniture'].includes(ctx.items.get(q.id).category))
const wares = (): { id: string; name: string; tool: Tool; n?: number }[] => page === 0 ? Object.entries(LUMPS).map(([k, v]) => ({ id: 'snow:' + k, name: v.name, tool: { t: k as Lump, id: '' } })) : page === 3 ? bag().map(q => ({ id: q.id, name: ctx.items.get(q.id).name, tool: { t: 'thing', id: q.id }, n: q.n })) : Object.entries(THINGS).filter(([k, v]) => !FROM_BAG.has(k) && v.page === (page === 1 ? 'face' : 'wear')).map(([k, v]) => ({ id: 'snow:' + k, name: v.name, tool: { t: 'thing', id: k } }))
const same = (a: Tool, b: Tool) => a.t === b.t && a.id === b.id
function pick(t: Tool) { lifts = false; tool = t; last[page] = t; turn = 0; big = 1; wipe() }
function flip(i: number) { page = (i + PAGES.length) % PAGES.length; const w = wares(), t = last[page]; if (t && w.some(q => same(q.tool, t))) pick(t); else if (w[0]) pick(w[0].tool); draw() }
function step(d: number) { const w = wares(); if (!w.length) return; const i = w.findIndex(q => same(q.tool, tool)); pick(w[(i + d + w.length) % w.length].tool); draw(); root?.querySelector('.sand-ware.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }
function draw() {
  if (!root) return; const B = (html: string, on: () => void, cls = 'btn small', off = false) => { const b = E('button', cls, html) as HTMLButtonElement; b.type = 'button'; b.disabled = off; b.onclick = () => { ctx.audio.play('ui-click'); on(); b.blur() }; return b }
  root.querySelector('.house-acts')!.replaceChildren(B(`Turn<kbd>R</kbd>`, () => spin(1)), B(`Smaller<kbd>-</kbd>`, () => grow(-1)), B(`Bigger<kbd>+</kbd>`, () => grow(1)), B(`${uiIcon('back')}Undo<kbd>Z</kbd>`, undo, 'btn small', !m.ops.length), B(`Take off<kbd>X</kbd>`, () => { lifts = !lifts; draw() }, 'btn small' + (lifts ? ' main' : ''), !m.ops.length), B(sure > 0 ? 'Yes, all of it' : 'Take it down', () => { if (sure > 0) away(); else { sure = 4; draw() } }), B(`Done<kbd>Esc</kbd>`, close, 'btn small main'))
  root.querySelector('.chips')!.replaceChildren(...PAGES.map((n, i) => { const b = B(n, () => flip(i), 'chip' + (i === page ? ' on' : '')); b.setAttribute('aria-pressed', String(i === page)); return b })); const w = wares(), box = root.querySelector('.house-wares')!
  box.replaceChildren(...w.map(q => { const on = same(q.tool, tool), b = E('button', 'house-ware sand-ware' + (on ? ' on' : ''), `<span class="cell"><img alt="" src="${ctx.items.icon(q.id)}">${(q.n ?? 0) > 1 ? `<i class="sand-n">${q.n}</i>` : ''}</span><span>${q.name}</span>`) as HTMLButtonElement; b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.onclick = () => { ctx.audio.play('ui-click'); pick(q.tool); draw(); b.blur() }; return b })); if (!w.length) box.append(E('p', '', 'There is nothing in the bag. A carrot would be the usual thing.'))
  const tip = tool.t !== 'thing' ? LUMPS[tool.t].tip : THINGS[tool.id]?.tip ?? 'Yours, and you can have it back'; root.querySelector('.house-hint')!.innerHTML = `<b>${tip}.</b> ${lifts ? touch ? 'Tap what is to come off.' : 'Click on what is to come off.' : `${touch ? 'Tap' : 'Click'} ${THINGS[tool.id]?.on === 'neck' ? 'on whoever is to have it' : 'where it is to go'}.`} <span class="soft">${touch ? 'Draw a finger across to go round, two fingers bring it nearer.' : `Right button or <kbd>Q</kbd><kbd>E</kbd> goes round, the wheel comes nearer. Click on a thing with <kbd>X</kbd> held to take it off.`}</span>`
}
const spin = (d: number) => { turn += d * Math.PI / 12; ctx.audio.play('rotate', { volume: 0.6 }) }, grow = (d: number) => { big = Math.max(0.6, Math.min(1.7, big * (d > 0 ? 1.12 : 1 / 1.12))) }
const giveBack = (o: Op) => { if (o.own) ctx.inventory.add(o.id!, 1) }
function undo() { const o = m.ops.pop(); if (!o) return; giveBack(o); rebuild(l, o.t === 'thing'); ctx.audio.play('ui-click', { pitch: 0.8 }); draw() }
function away() { for (const o of m.ops) giveBack(o); const k = m, P = new THREE.Vector3(m.x, m.y, m.z); close(); for (const b of k.balls) for (let i = 0; i < 8; i++) spray(P.x + b.x, P.y + b.y, P.z + b.z, Math.sin(i * 0.8) * 0.9, Math.cos(i * 0.8) * 0.9, 0.5); drop(k); ctx.audio.play('snow-land', { at: P }); ctx.save.write() }

// ------------------------------------------------------------------ where one points
function point(): { x: number; y: number; z: number; n: [number, number, number] } | null { v2.set(mouse.nx, mouse.ny); ray.setFromCamera(v2, ctx.cam.camera); O.copy(ray.ray.origin).sub(l.g.position); const D = ray.ray.direction, t = l.body.hit(O.x, O.y, O.z, D.x, D.y, D.z); if (t < 0) return null; const x = O.x + D.x * t, y = O.y + D.y * t, z = O.z + D.z * t; if (y - l.body.ground(x, z) < 0.03) return null; return { x, y, z, n: l.body.slope(x, y, z, 0.035) } }
function next(): Op | null {
  const p = point(); if (!p) return null; const T = THINGS[tool.id], i = ballAt(l.body, p.x, p.y, p.z), b = l.body.b[i], k = big * (tool.t === 'thing' ? T?.on === 'top' ? b.r / 0.245 : T ? Math.max(0.85, Math.min(1.35, b.r / 0.26)) : 1 : Math.max(0.55, Math.min(1.7, b.r / 0.27))), o: Op = { t: tool.t, x: p.x, y: p.y, z: p.z, n: p.n, a: turn, k }; if (tool.t === 'thing') o.id = tool.id
  if (T?.on === 'top') { // a hat finds the top by itself, and sits a little askew if one points beside it
    const dx = Math.max(-0.45, Math.min(0.45, (p.x - b.x) / b.r * 0.5)), dz = Math.max(-0.45, Math.min(0.45, (p.z - b.z) / b.r * 0.5)); if (p.y < b.y - b.r * 0.1) return null; const n: [number, number, number] = [dx, 1, dz], q = Math.hypot(...n); n[0] /= q; n[1] /= q; n[2] /= q; const s = l.body.onto([b.x + n[0] * b.r, b.y + n[1] * b.r, b.z + n[2] * b.r], n); o.x = s[0]; o.y = s[1]; o.z = s[2]; o.n = n }
  else if (T?.on === 'neck') { o.a = Math.atan2(p.x - b.x, p.z - b.z) + turn; o.x = b.x + (p.x - b.x) * 0.5; o.y = b.y; o.z = b.z + (p.z - b.z) * 0.5 }
  else if (T) { // what sticks out sticks out of the ball, not along every crumb
    const q = [p.x - b.x, p.y - b.y, p.z - b.z], d = Math.hypot(...q) || 1, n = p.n.map((v, j) => v * 0.45 + q[j] / d * 0.55), e = Math.hypot(...n); o.n = n.map(v => v / e) }
  else if (tool.t === 'point' || tool.t === 'long' || tool.t === 'round') { const C = ctx.cam.camera.position, x = C.x - m.x - p.x, z = C.z - m.z - p.z, q = Math.hypot(x, z) || 1; o.n = [x / q * 0.85 + p.n[0] * 0.3, 0.1, z / q * 0.85 + p.n[2] * 0.3] } // an ear listens to whoever puts it on
  return o
}
function place() {
  if (taking()) { off(); return } const o = aim ?? next(); if (!o) return; if (o.t === 'thing') { const own = !(o.id! in THINGS) || FROM_BAG.has(o.id!); if (own) { if (!ctx.inventory.remove(o.id!, 1)) return; o.own = 1 } if (THINGS[o.id!]?.on) { const i = ballAt(l.body, o.x, o.y, o.z), was = m.ops.findIndex(q => q.t === 'thing' && THINGS[q.id!]?.on === THINGS[o.id!].on && ballAt(l.body, q.x, q.y, q.z) === i); if (was >= 0) m.ops.splice(was, 1) } }
  if (m.ops.length > 70) { ctx.ui.toast('There is hardly any snow left to see.'); if (o.own) giveBack(o); return } m.ops.push(o); rebuild(l, o.t === 'thing'); wipe(); aim = null; ctx.audio.play(o.t === 'thing' ? 'set' : 'sand-pat', { pitch: o.t === 'thing' ? 1 : 0.85 }); void ctx.player.act('place'); if (o.t !== 'thing') for (let i = 0; i < 4; i++) spray(m.x + o.x, m.y + o.y, m.z + o.z, o.n[0] * 0.5 + Math.sin(i * 1.6) * 0.3, o.n[2] * 0.5 + Math.cos(i * 1.6) * 0.3, 0.2); if (o.own && !ctx.inventory.count(o.id!)) flip(page); else draw()
}
/** The thing nearest to where one points comes off again. */
function off() { const p = point(); if (!p) return; let b = 0.14, w = -1; m.ops.forEach((o, i) => { const d = Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) - (o.t === 'thing' ? 0 : 0.05); if (d < b) { b = d; w = i } }); if (w < 0) return; const [o] = m.ops.splice(w, 1); giveBack(o); rebuild(l, o.t === 'thing'); ctx.audio.play('pick'); if (!m.ops.length) lifts = false; draw() }

// ------------------------------------------------------------------ hands and keys
const zoom = (k: number) => { cam.d = Math.max(0.9, Math.min(6, cam.d * k)); if (cam.d < 1.6) { const p = point(); if (p) cam.y += (p.y - cam.y) * 0.35 } else cam.y += (tall() * 0.62 - cam.y) * 0.25 }
function listen() {
  const cv = ctx.renderer.domElement, at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); mouse.nx = (e.clientX - r.left) / r.width * 2 - 1; mouse.ny = 1 - (e.clientY - r.top) / r.height * 2; mouse.keyed = false }, pts = new Map<number, [number, number]>(); let pinch = 0, tap: [number, number] | null = null
  const pd = (e: PointerEvent) => { if (e.target !== cv || ctx.ui.openPanel) return; e.preventDefault(); e.stopImmediatePropagation(); at(e); mouse.over = true; if (e.pointerType !== 'mouse') pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size > 1) { tap = null; pinch = 0; mouse.orbit = { x: e.clientX, y: e.clientY, far: 9 }; return } aim = null; if (e.button === 0 && e.pointerType === 'mouse' && point()) { place(); return } tap = e.button === 0 ? [e.clientX, e.clientY] : null; mouse.orbit = { x: e.clientX, y: e.clientY, far: 0 } }
  const pm = (e: PointerEvent) => { at(e); mouse.over = e.target === cv; if (pts.has(e.pointerId)) { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size > 1) { const [a, b] = [...pts.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / q); pinch = q } } const o = mouse.orbit; if (o) { o.far += Math.abs(e.clientX - o.x) + Math.abs(e.clientY - o.y); if (o.far > 6) { cam.yaw -= (e.clientX - o.x) * 0.007 / Math.max(1, pts.size); cam.pitch = Math.max(-0.05, Math.min(1.2, cam.pitch + (e.clientY - o.y) * 0.005 / Math.max(1, pts.size))) } o.x = e.clientX; o.y = e.clientY } }
  const pu = (e: PointerEvent) => { pts.delete(e.pointerId); const o = mouse.orbit; if (o && tap && o.far <= 6 && e.pointerType !== 'mouse' && e.type === 'pointerup') { at(e); aim = null; place() } if (!pts.size) mouse.orbit = null; tap = null }, wh = (e: WheelEvent) => { if (e.target !== cv) return; e.stopImmediatePropagation(); zoom(1 + Math.max(-1, Math.min(1, e.deltaY * 0.01)) * 0.12) }, cm = (e: Event) => { if (e.target === cv) e.preventDefault() }
  const kd = (e: KeyboardEvent) => { if (ctx.ui.openPanel || e.metaKey || e.altKey || e.ctrlKey) return; const k = e.code; if (e.key === 'Tab' || (k === 'Enter' || k === 'Space') && root?.contains(document.activeElement) && document.activeElement !== root) return; e.stopImmediatePropagation(); if (k !== 'F5' && k !== 'F12') e.preventDefault(); if (k === 'KeyR') spin(e.shiftKey ? -1 : 1); else if (k === 'KeyT') spin(-1); else if (k === 'Equal' || k === 'NumpadAdd') grow(1); else if (k === 'Minus' || k === 'NumpadSubtract') grow(-1); else if (e.repeat) return; else if (k === 'KeyZ') undo(); else if (k === 'Escape') close(); else if (k === 'Enter' || k === 'Space') { aim = null; place() } else if (/^Digit[1-4]$/.test(k)) flip(+k[5] - 1); else if (k === 'Comma') step(-1); else if (k === 'Period') step(1); else keys.add(k) }, ku = (e: KeyboardEvent) => { keys.delete(e.code) }
  const L: [string, unknown][] = [['pointerdown', pd], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu], ['wheel', wh], ['contextmenu', cm], ['keydown', kd], ['keyup', ku]]; for (const [n, g] of L) addEventListener(n, g as EventListener, { capture: true, passive: false }); return () => { for (const [n, g] of L) removeEventListener(n, g as EventListener, true) }
}
/** Left stick points, right stick goes round, A puts it there, B is done, X and Y next thing, the shoulders turn it, the triggers turn the page. */
function pad(dt: number) {
  const g = navigator.getGamepads?.().find(Boolean); if (!g) return; const ax = (i: number) => Math.abs(g.axes[i] ?? 0) > 0.18 ? g.axes[i] : 0, now = g.buttons.map(b => b.pressed), hit = (i: number) => now[i] && !padWas[i]; move(ax(0) * dt * 0.9, -ax(1) * dt * 1.1); cam.yaw -= ax(2) * dt * 2; cam.pitch = Math.max(-0.05, Math.min(1.2, cam.pitch + ax(3) * dt * 1.2)); if (now[12]) zoom(1 - dt); if (now[13]) zoom(1 + dt)
  if (hit(0)) { aim = null; place() } if (hit(1)) { padWas = now; close(); return } if (hit(2)) step(-1); if (hit(3)) step(1); if (hit(4)) spin(-1); if (hit(5)) spin(1); if (hit(6)) flip(page - 1); if (hit(7)) flip(page + 1); if (hit(8)) undo(); if (hit(11)) { lifts = !lifts; draw() } padWas = now
}
const move = (x: number, y: number) => { if (!x && !y) return; mouse.nx = Math.max(-0.95, Math.min(0.95, mouse.nx + x)); mouse.ny = Math.max(-0.5, Math.min(0.95, mouse.ny + y)); mouse.over = mouse.keyed = true }
export function dressTick(dt: number) {
  if (!root) return; if (ctx.space.id !== 'world') { close(); return } if (sure > 0 && (sure -= dt) <= 0) draw(); pad(dt); if (!root) return
  if (keys.has('KeyQ')) cam.yaw += dt * 1.4; if (keys.has('KeyE')) cam.yaw -= dt * 1.4; const held = (...k: string[]) => k.some(q => keys.has(q)) ? 1 : 0; move((held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')) * dt * 0.55, (held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown')) * dt * 0.7)
  const f = 1 - Math.exp(-(settings.calmCamera || settings.reducedMotion ? 16 : 10) * dt); for (const n of ['yaw', 'pitch', 'd', 'y'] as const) cur[n] += (cam[n] - cur[n]) * f
  // the tray covers the lowest part of the picture: what one works on stands above it
  const C = ctx.cam.camera, cp = Math.cos(cur.pitch), ty = m.y + cur.y; C.position.set(m.x + Math.sin(cur.yaw) * cp * cur.d, ty + Math.sin(cur.pitch) * cur.d, m.z + Math.cos(cur.yaw) * cp * cur.d); C.position.y = Math.max(C.position.y, drawnHeight(C.position.x, C.position.z) + 0.25); C.up.set(0, 1, 0); C.lookAt(m.x, ty - 0.13 * cur.d, m.z); if (C.fov !== 45) { C.fov = 45; C.updateProjectionMatrix() } C.updateMatrixWorld()
  aim = mouse.over && !mouse.orbit && !taking() ? next() : null; const want = aim && aim.t === 'thing' ? aim.id! + (THINGS[aim.id!]?.on === 'neck' ? Math.round(aim.a * 7) + ':' + ballAt(l.body, aim.x, aim.y, aim.z) : '') : ''
  if (want !== gk || ghost && THINGS[tool.id]?.on !== 'neck') { if (want !== gk || !ghost) { wipe(); gk = want; if (want) { ghost = airy(thing(ctx, aim!, l.body)); l.g.add(ghost) } } else if (aim) { const t = thing(ctx, aim, l.body); ghost!.position.copy(t.position); ghost!.quaternion.copy(t.quaternion); ghost!.scale.copy(t.scale) } } // held where it would go
  const at = aim ?? (taking() || mouse.keyed ? point() : null); mark.visible = !!at && (!aim || aim.t !== 'thing' || mouse.keyed); if (at && mark.visible) { O.set(at.n[0], at.n[1], at.n[2]); mark.position.set(at.x, at.y, at.z).addScaledVector(O, 0.006); mark.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), O); mark.scale.setScalar(aim && aim.t !== 'thing' ? (aim.t === 'dent' ? 1.4 : 2.2) * aim.k : 1) }
  ctx.renderer.domElement.style.cursor = mouse.orbit ? 'grabbing' : aim ? 'crosshair' : 'default'
}
export { isMan }
