/** The barrow by the gate. Leave on it what you cannot use; at six Tilly comes and wheels it off, sells it in the next valley, and it is back in the morning with a purse in it. Pays less than your own stall. */
import * as THREE from 'three'
import type { Collider, Ctx } from '../core/types.ts'
import { heightAt } from '../world/layout.ts'
import { btn, el, esc } from '../ui/dom.ts'
import { lazyIcon } from '../ui/journal.ts'
import { after, burst, owe, sound, tween } from './fx.ts'
import { at as M, C, GOLDEN, hash1, mix, n3, Sculpt, TAU, type P3 } from './geo.ts'
import { plantMat } from './materials.ts'
import { buildItem, isPerfect } from './models.ts'
import { OAK, plank, post } from './props.ts'

const X = -19.45, Z = 69.75, YAW = 0.12, SHARE = 0.6, WHO = 'tilly', NAME = 'Tilly', GO = 18, BACK = 13 /* hours later: seven in the morning */, KEEP = 15
const KINDS = new Set(['fruit', 'nut', 'mushroom', 'flower', 'crop'])
interface Slip { rows: [string, number, number][]; total: number }
const load = new Map<string, number>(); let ctx: Ctx, barrow: THREE.Group, heap: THREE.Group, purse: THREE.Group, /** the hour, counted from the first day, at which it is fetched */ due = 0, gone = false, slip: Slip | null = null
const now = () => Math.floor(ctx.clock.day) * 24 + ctx.clock.hour, things = () => [...load.values()].reduce((a, b) => a + b, 0), count = (n: number) => `${n} ${n === 1 ? 'thing' : 'things'}`, spot = new THREE.Vector3()
/** The first sixteen of a kind fetch the full price, the rest a sixth: a meadow is for vases, not for a living. Crops always sell. */
const MANY = 16, each = (id: string) => Math.max(1, Math.round(ctx.items.get(id).value * SHARE)), sum = (id: string, n: number) => ctx.items.get(id).category === 'crop' ? each(id) * n : Math.round(each(id) * (Math.min(n, MANY) + Math.max(0, n - MANY) / 6)), worth = () => [...load].reduce((a, [id, n]) => a + sum(id, n), 0)
/** Perfect and rare things go on only if you say so twice. */
const fine = (id: string) => isPerfect(id) || (ctx.items.get(id).rarity ?? 0) > 1 || !!ctx.items.get(id).tags?.includes('cross')
const goods = () => { const ids = new Set([...load.keys(), ...ctx.inventory.all().filter(i => { const d = ctx.items.get(i.id); return i.n > 0 && d.value > 0 && (KINDS.has(d.category) || d.tags?.includes('wild')) }).map(i => i.id)]); return [...ids].sort((a, b) => +fine(a) - +fine(b) || ctx.inventory.count(b) + (load.get(b) ?? 0) - ctx.inventory.count(a) - (load.get(a) ?? 0) || (a < b ? -1 : 1)) }

// ---------------------------------------------------------------- the thing itself
function model() {
  const s = new Sculpt(0.75), wood = (_u: number, v: number, p: P3) => mix(C('#7f98a0'), C('#b9c9c4'), n3(p[0] * 5, p[1] * 20, p[2] * 5) * (0.6 + v * 0.4)), T = (u: number, t: number): P3 => { const a = u * TAU, sq = Math.pow(Math.abs(Math.sin(a)) ** 5 + Math.abs(Math.cos(a)) ** 5, -0.2), r = 0.7 + t * 0.3; return [Math.sin(a) * sq * 0.34 * r, 0.3 + t * 0.32, Math.cos(a) * sq * 0.5 * r] }
  s.surface({ nu: 32, nv: 4, close: true, s: [0.15, 0, 0, 0], p: (u, v) => v === 0 ? [0, 0.3, 0] : v < 0.8 ? T(u, (v - 0.25) * 2) : [T(u, 1)[0] * 0.93, 0.62, T(u, 1)[2] * 0.95], c: wood })
  s.ball(0.42, (_u, _v, p) => mix(C('#c9a552'), C('#f7e6a8'), n3(p[0] * 22, p[1] * 60, p[2] * 22)), { nu: 26, nv: 10, m: M(0, 0.53, 0, 0, 0, 0, [0.7, 0.24, 1.03]), s: [0.2, 0.2, 0, 0], f: (a, b, c) => 1 + (n3(a * 5, b * 5, c * 5) - 0.5) * 0.3 })
  for (let i = 0; i < 70; i++) { const a = i * GOLDEN, r = Math.sqrt((i + 0.5) / 70), x = Math.sin(a) * r * 0.29, z = Math.cos(a) * r * 0.42; s.tube([[-0.1, -0.02, 0], [0, 0.03, 0], [0.11, hash1(i) * 0.09 - 0.05, 0.02]], 0.0065, mix(C('#b98f42'), C('#fbeeb8'), hash1(i + 9)), { nu: 4, nv: 3, m: M(x, 0.54 + 0.09 * Math.sqrt(Math.max(0, 1 - r * r)), z, (hash1(i + 2) - 0.5) * 0.8, i * 1.9, (hash1(i + 4) - 0.5) * 0.9), s: [0.2, 0.2, 0, 0] }) }
  for (const q of [-1, 1]) { s.tube([[q * 0.13, 0.2, 0.78], [q * 0.24, 0.3, 0.3], [q * 0.27, 0.36, -0.5], [q * 0.27, 0.5, -1.0]], 0.026, C('#a98358'), { nu: 8, nv: 8 }); s.tube([[q * 0.25, 0.34, -0.4], [q * 0.27, 0, -0.45]], 0.024, C('#8a6844'), { nu: 6, nv: 3 }) }
  s.lathe([[0.03, -0.035], [0.19, -0.03], [0.205, 0], [0.19, 0.03], [0.03, 0.035]], (_u, v) => v > 0.25 && v < 0.75 ? C('#5d5a58') : C('#a98358'), { nu: 24, nv: 8, m: M(0, 0.2, 0.78, 0, 0, Math.PI / 2) })
  const m = new THREE.Mesh(s.geometry(), plantMat); m.castShadow = m.receiveShadow = true; return m
}
/** Painted words on a plank, both sides. */
function board(lines: [string, number][], w: number, h: number) {
  const c = document.createElement('canvas'); c.width = 384; c.height = Math.round(384 * h / w); const x = c.getContext('2d')!, paint = () => { x.fillStyle = '#f3e6c6'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#a5303f'; x.lineWidth = 7; x.strokeRect(12, 12, c.width - 24, c.height - 24); x.globalAlpha = 0.1; x.fillStyle = '#6a4a2c'; for (let i = 0; i < 26; i++) x.fillRect(0, hash1(i) * c.height, c.width, 1 + hash1(i + 40) * 3); x.globalAlpha = 1; x.fillStyle = '#173f3b'; x.textAlign = 'center'; x.textBaseline = 'middle'; let y = 0; const tall = lines.reduce((a, l) => a + l[1], 0); for (const [t, n] of lines) { const px = n * c.height; x.font = `400 ${px * 0.74}px 'Dela Gothic One', sans-serif`; x.fillText(t, c.width / 2, c.height * (1 - tall) / 2 + y + px / 2, c.width - 52); y += px } }
  paint(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; void document.fonts?.load("400 40px 'Dela Gothic One'").then(() => { paint(); t.needsUpdate = true })
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(w, h), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); for (const q of [0, Math.PI]) { const p = new THREE.Mesh(geo, m); p.rotation.y = q; p.position.z = q ? -0.022 : 0.022; p.receiveShadow = true; g.add(p) } return g
}
function pouch() {
  const s = new Sculpt(0.7); s.ball(0.13, (_u, v, p) => mix(C('#8a3140'), C('#c4596a'), v * 0.6 + n3(p[0] * 20, p[1] * 20, p[2] * 20) * 0.4), { nu: 18, nv: 12, s: [0.15, 0.2, 0, 0], m: M(0, 0.1, 0), f: (_x, y) => y > 0.45 ? 0.62 + (1 - y) * 0.3 : 1 }); s.tube([[-0.07, 0.19, 0], [0, 0.2, 0.06], [0.07, 0.19, 0], [0, 0.2, -0.06], [-0.07, 0.19, 0]], 0.012, C('#f2cf6a'), { nu: 6, nv: 16 }); s.ball(0.075, () => C('#a8404f'), { nu: 14, nv: 8, m: M(0, 0.245, 0, 0, 0, 0, [1, 0.6, 1]) })
  const g = new THREE.Group(), m = new THREE.Mesh(s.geometry(), plantMat), p = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.27), new THREE.MeshStandardMaterial({ color: '#fbf3dc', roughness: 1, side: THREE.DoubleSide })); m.castShadow = true; p.rotation.set(-Math.PI / 2 + 0.3, 0, 0.4); p.position.set(0.02, 0.05, 0.22); g.add(m, p); return g
}
function show() {
  heap.clear(); let k = 0; const l = [...load]; if (l.length) for (let i = 0; i < Math.min(12, things()); i++) { const m = buildItem(l[k++ % l.length][0], 1), a = i * 2.4, r = 0.2 * Math.sqrt((i % 7 + 0.3) / 7); m.scale.setScalar(0.24); m.position.set(Math.sin(a) * r, (i > 6 ? 0.13 : 0) + 0.03 * hash1(i), Math.cos(a) * r * 1.5); m.rotation.set(0.5 * hash1(i + 3), a, 0.5 * hash1(i + 9)); heap.add(m) } purse.visible = !!slip
}
const solid: Collider[] = [69.35, 69.95, 70.4].map(z => ({ kind: 'circle', x: X + (z - Z) * 0.12, z, r: z > 70.2 ? 0.2 : 0.36, y1: heightAt(X, Z) + 0.7 }))
/** Standing in its place, or not there. */
function park(here: boolean) { barrow.visible = here; const y = heightAt(X, Z); barrow.position.set(X, y, Z); barrow.rotation.set(0, YAW, 0); for (const c of solid) if (here) ctx.spaces.world.colliders.add(c); else ctx.spaces.world.colliders.delete(c) }

// ---------------------------------------------------------------- fetched, and brought back
type Folk = typeof import('../shop/folk.ts'); type Road = typeof import('../travel/road.ts'); let F: Folk | null = null, R: Road | null = null, say: typeof import('../shop/bubble.ts') | null = null
interface Trip { b: ReturnType<Folk['body']>; way: 'out' | 'in'; step: 'come' | 'lift' | 'go'; t: number; far: { x: number; z: number } }
let trip: Trip | null = null, rolling = false; const head = new THREE.Vector3(), PM = new THREE.Matrix4(), FR = new THREE.Frustum(), BALL = new THREE.Sphere(new THREE.Vector3(), 1.6)
function seen(x: number, z: number) {
  if (ctx.space.id !== 'world') return false; const c = ctx.cam.camera, p = c.position, y = heightAt(x, z), d = Math.hypot(x - p.x, z - p.z); if (d > 90) return false; if (d < 12) return true; c.updateMatrixWorld(); FR.setFromProjectionMatrix(PM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); BALL.center.set(x, y + 1, z); if (!FR.intersectsSphere(BALL)) return false
  for (let i = 1; i < 14; i++) { const k = i / 14; if (heightAt(p.x + (x - p.x) * k, p.z + (z - p.z) * k) > p.y + (y + 1.2 - p.y) * k) return false } return true
}
/** Somewhere along the road, round a corner from you. */
const corner = () => { let best: { x: number; z: number } | null = null, bs = 1e9; for (const n of R?.nodes ?? []) { const d = Math.hypot(n.x - X, n.z - Z); if (d < 22 || d > 70 || seen(n.x, n.z)) continue; if (d < bs) { bs = d; best = n } } return best }
const handles = { x: X - Math.sin(YAW) * 1.3, z: Z - Math.cos(YAW) * 1.3, yaw: YAW }
/** Tilly walks up and wheels it, if you are near enough to see it and she is free. Otherwise it has simply happened. */
function fetch(way: 'out' | 'in') {
  const p = ctx.player.position, b = F?.body(WHO), far = corner(); if (!b || !far || !R || ctx.space.id !== 'world' || ctx.input.locked || Math.hypot(p.x - X, p.z - Z) > 55 || b.busy || seen(b.pos.x, b.pos.z)) return false
  b.busy = 'cafe'; b.look = null; b.inside = false; b.pos.set(far.x, ctx.spaces.world.groundAt(far.x, far.z), far.z); trip = { b, way, step: way === 'out' ? 'come' : 'go', t: 0, far }; b.pace = 1; F!.send(b, handles); if (way === 'in') { barrow.visible = true; rolling = true } return true
}
const lines = { out: ['Evening. Is that the lot?', 'I will take that, then.', 'Six o\'clock. Roughly.'], in: ['There you are. It is all on the slip.', 'They asked who grew it. I said a panda.', 'Morning. It sold.'] }
function ride(dt: number) {
  const t = trip; if (!t) return; t.t += dt; const b = t.b, done = () => { b.pace = undefined; trip = null; rolling = false; F!.release(ctx, b) }
  if (b.busy !== 'cafe') { trip = null; rolling = false; if (t.way === 'out') left(); else park(true); return }
  if (rolling) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), x = b.pos.x + s * 1.3, z = b.pos.z + c * 1.3, y = heightAt(x + s * 0.78, z + c * 0.78), y0 = b.pos.y; barrow.position.set(x, (y + y0) / 2, z); barrow.rotation.set(-0.1 + Math.atan2(y0 - y, 2.1), b.yaw, b.there ? 0 : Math.sin(ctx.time * 7) * 0.02, 'YXZ') }
  if (t.step === 'come' && b.there) { t.step = 'lift'; t.t = 0; b.yaw = YAW; talk(b, lines.out) }
  else if (t.step === 'lift') { if (t.t > 1.6) { t.step = 'go'; t.t = 0; if (t.way === 'out') { park(false); barrow.visible = true; rolling = true; b.pace = 0.85; F!.send(b, { ...t.far, yaw: 0 }) } else done() } }
  else if (t.step === 'go' && t.way === 'out' && (b.there || t.t > 6 && !seen(barrow.position.x, barrow.position.z) && Math.hypot(barrow.position.x - X, barrow.position.z - Z) > 14)) { const on = seen(barrow.position.x, barrow.position.z) && t.t < 90 ? corner() : null; if (on) F!.send(b, { ...on, yaw: 0 }); else { left(); done() } }
  else if (t.step === 'go' && t.way === 'in' && b.there) { rolling = false; park(true); arrived(); talk(b, lines.in); t.step = 'lift'; t.t = 0 }
  if (trip && t.t > 100) { if (t.way === 'out') left(); else { park(true); arrived() } done() }
}
const talk = (b: Trip['b'], l: string[]) => say?.bubble(ctx, 'barrow', () => head.set(b.pos.x, b.pos.y + 1.25, b.pos.z), l[Math.floor(ctx.clock.day) % l.length])
function left() { gone = true; park(false) }
function arrived() { if (slip || !load.size) return; slip = { rows: [...load].map(([id, n]) => [id, n, sum(id, n)]), total: worth() }; load.clear(); show() }
/** By post, if you have not been to look for a day. */
function post2() { if (!slip) return; const s = slip; slip = null; show(); ctx.inventory.petals += s.total; after(2.5, () => { sound('gem', ctx.player.position, 0.9, 0.5); ctx.ui.toast(`Your barrow money came with the post: ${s.total} petals`, { kind: 'good' }) }) }

// ---------------------------------------------------------------- the panel
const hour = () => due % 24 >= GO && Math.floor(due / 24) > Math.floor(ctx.clock.day) ? 'tomorrow at six in the evening' : 'this evening at six'
function put(id: string, n: number) { n = Math.min(n, ctx.inventory.count(id)); if (n < 1 || !ctx.inventory.remove(id, n)) return; if (!load.size) due = (Math.floor(ctx.clock.day) + +(ctx.clock.hour >= GO)) * 24 + GO; load.set(id, (load.get(id) ?? 0) + n); sound('place', barrow.position, 1.1, 0.6); show() }
function unput(id: string, n: number) { const h = load.get(id) ?? 0; n = Math.min(n, h); if (n < 1) return; if (h === n) load.delete(id); else load.set(id, h - n); ctx.inventory.add(id, n); sound('pick', barrow.position, 0.8, 0.5); show() }
function open() {
  const root = el('div', 'col scroll market'), draw = () => {
    const top = root.scrollTop, had = (document.activeElement as HTMLElement | null)?.dataset?.k; root.innerHTML = ''
    root.append(el('p', '', `Leave anything here. ${NAME} collects it at six in the evening, sells it in the next valley and brings the petals in the morning. Your own stall pays more.`))
    const n = things(), c = el('div', `card ${n ? 'marigold' : ''}`); c.append(el('div', 'h2', n ? `${count(n)}, ${worth()} petals` : 'Nothing on it yet'), el('p', 'soft', n ? `Leaves ${hour()}. The petals are here the morning after, by seven. Until it leaves you can take things back.` : 'What you put on it leaves at six in the evening.')); root.append(c)
    let best = false; const l = goods(); for (const id of l) {
      if (fine(id) && !best) { best = true; root.append(el('div', 'h2', 'Your best. They would do better on the stall, or on a shelf')) }
      const d = ctx.items.get(id), on = load.get(id) ?? 0, h = ctx.inventory.count(id), r = el('div', 'row mk-row'), im = document.createElement('img'), step = Math.max(1, h + on > 20 ? 5 : 1); im.alt = ''; lazyIcon(im, id); const t = el('div', 'grow', `<b>${esc(d.name)}</b><br><span class="soft">${each(id)} here, ${d.value} at your stall${on > MANY && d.category !== 'crop' ? `. After ${MANY} they pay very little` : ''}</span>`)
      const b = (k: string, label: string, aria: string, off: boolean, f: () => void) => { const q = btn(label, () => { if (k !== 'take' && fine(id) && q.dataset.sure !== '1') { q.dataset.sure = '1'; q.textContent = 'Really?'; ctx.audio.play('ui-hover'); return } f(); draw() }, 'btn small'); q.disabled = off; q.setAttribute('aria-label', `${aria} ${d.name}`); q.dataset.k = id + k; return q }
      r.append(im, t, b('take', '&minus;', `Take back ${step}`, !on, () => unput(id, step)), el('span', 'mk-n', `${on} of ${h + on}`), b('put', '+', `Load ${step}`, !h, () => put(id, step)), b('all', 'All', 'Load all', !h, () => put(id, h))); root.append(r)
    }
    if (!l.length) root.append(el('p', 'soft', 'You have nothing it would take: flowers, mushrooms, fruit, nuts, or anything from the garden.')); root.scrollTop = top; const f = had && root.querySelector<HTMLButtonElement>(`[data-k="${had}"]`); if (f && !f.disabled) f.focus()
  }
  draw(); ctx.ui.open({ id: 'barrow', title: 'To market', element: root, width: 'narrow', side: 'right' })
}
/** The slip says what went for how much, and the petals fly to your purse. */
function collect() {
  const s = slip; if (!s) return; slip = null; const from = barrow.position.clone(); from.y += 0.75; show(); void ctx.player.act('pluck', from); const n = Math.min(14, 4 + Math.round(s.total / 12)), geo = new THREE.CircleGeometry(0.06, 7), mat = new THREE.MeshBasicMaterial({ color: '#ffb6c9', side: THREE.DoubleSide }); let paid = 0; const here = owe('petals', s.total)
  for (let i = 0; i < n; i++) after(0.15 + i * 0.06, () => { const m = new THREE.Mesh(geo, mat), a = from.clone(), k0 = hash1(i) * 6; ctx.spaces.world.scene.add(m); tween(0.5, k => { const p = ctx.player.position; m.position.set(a.x + (p.x - a.x) * k, a.y + (p.y + 0.7 - a.y) * k + Math.sin(k * Math.PI) * (0.6 + hash1(i) * 0.4), a.z + (p.z - a.z) * k); m.rotation.set(k0 + k * 8, k0, k * 5) }, () => { m.removeFromParent(); const to = Math.round(s.total * (i + 1) / n); ctx.inventory.petals += to - paid; if (to > paid) here(to - paid); paid = to; sound('gem', ctx.player.position, 1 + i * 0.05, 0.25); if (i === n - 1) { geo.dispose(); mat.dispose(); burst('petal', ctx.player.position.clone().setY(ctx.player.position.y + 0.8), { n: 10, speed: 1.4, up: 1.6, size: 0.12, life: 0.8, colors: ['#ffb6c9', '#fff0f4'] }) } }) })
  after(0.9 + n * 0.06, () => { if (ctx.input.locked || ctx.ui.openPanel) return; const e = el('div', 'col scroll market'); e.append(el('p', '', 'Sold in the next valley, all of it.')); for (const [id, k, p] of s.rows) { if (!ctx.items.has(id)) continue; const r = el('div', 'row mk-row'), im = document.createElement('img'); im.alt = ''; lazyIcon(im, id); r.append(im, el('div', 'grow', `<b>${esc(ctx.items.get(id).name)}</b> <span class="soft">${k}</span>`), el('b', '', `${p}`)); e.append(r) } e.append(el('div', 'card marigold', `<div class="h2">${s.total} petals</div><p class="soft">Already in your purse.</p>`)); const q = el('div', 'row'), go = btn('Good', () => ctx.ui.close('slip'), 'btn main'), more = btn('Load something else', () => { ctx.ui.close('slip'); setTimeout(open, 60) }); go.dataset.focus = ''; q.append(go, more); e.append(q); ctx.ui.open({ id: 'slip', title: 'The slip', element: e, width: 'narrow', side: 'right' }) })
}
/** For the tests. */
export const barrowTest = { get gone() { return gone }, get slip() { return slip }, get trip() { return trip?.way ?? null }, get due() { return due }, load, put, unput, worth, get at() { return barrow.position }, get here() { return barrow.visible } }
export const market = {
  setup(c: Ctx) {
    ctx = c; void Promise.all([import('../shop/folk.ts'), import('../travel/road.ts'), import('../shop/bubble.ts')]).then(m => { [F, R, say] = m })
    barrow = new THREE.Group(); barrow.name = 'gather:market'; heap = new THREE.Group(); heap.position.y = 0.62; purse = pouch(); purse.position.set(0, 0.58, -0.05); const tag = board([['TILLY', 0.42], ['6 in the evening', 0.36]], 0.4, 0.2); tag.position.set(-0.365, 0.47, 0.02); tag.rotation.set(0, -Math.PI / 2, 0); barrow.add(model(), heap, purse, tag); c.spaces.world.scene.add(barrow); park(true); show()
    const g = new THREE.Group(), s = new Sculpt(0.8), y = heightAt(-19, 71); post(s, M(0, -0.12, 0, 0, 0, 0.02), 1.15, 0.075, OAK, 4); plank(s, M(0, 0.98, 0.055), 0.72, 0.36, 0.04, OAK, 9); const w = board([['To market', 0.66]], 0.66, 0.3); w.position.set(0, 0.98, 0.058); const p = new THREE.Mesh(s.geometry(), plantMat); p.castShadow = p.receiveShadow = true; g.add(p, w); g.name = 'gather:market-board'; g.position.set(-18.95, y, 70.75); g.rotation.y = -2.5; c.spaces.world.scene.add(g)
    spot.set(X, heightAt(X, Z) + 0.62, Z); c.interactables.add({ space: 'world', position: spot, radius: 1.8, get priority() { return slip ? 1.3 : 0.03 }, prompt: () => gone || trip || c.ui.openPanel ? null : slip ? `Take the purse, ${slip.total} petals` : load.size ? `Barrow: ${count(things())}, ${worth()} petals tomorrow` : 'Sell from the barrow', interact: () => { if (slip) collect(); else open() } })
    c.save.slice<{ load: [string, number][]; due?: number; gone?: boolean; slip?: Slip | null }>('barrow', { save: () => ({ load: [...load], due, gone: gone || trip?.way === 'out' /* she has it already */, slip }), load: d => { load.clear(); for (const [id, n] of d.load) if (c.items.has(id)) load.set(id, n); due = d.due ?? now(); gone = !!d.gone; slip = d.slip ?? null; trip = null; rolling = false; park(!gone); show() } })
  },
  update(dt: number) {
    if (trip) { ride(dt); return } const t = now()
    if (load.size && !gone && !slip && t >= due) { if (ctx.ui.openPanel === 'barrow') return; if (t >= due + BACK || !fetch('out')) left() }
    else if (gone && t >= due + BACK) { gone = false; if (t > due + BACK + 0.7 || !fetch('in')) { park(true); arrived() } }
    else if (slip && t >= due + BACK + KEEP) post2()
  },
}
