/** Photo mode: P anywhere. A free lens, focus, and a small print to hang at home. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { look } from '../critters/input.ts'
import { hold } from '../critters/indoor.ts'
import { photo } from '../world/pipeline.ts'
import { uiIcon } from '../ui/icons.ts'
import { snaps, type Snap } from './art.ts'
import { furn, home } from './home.ts'
import { houseGround, roomAt } from './plan.ts'
import { landIdAt, LANDS } from '../world/lands.ts'
import { POIS } from '../world/layout.ts'
let on = false; const hint = matchMedia('(pointer: coarse)')
const hung = () => new Set([home.items, ...Object.values(home.sets).map(k => k.items)].flatMap(l => l.map(p => p.snap)))
/** The album holds 23. The oldest goes first, but never one that hangs on a wall. Whoever adds one may drop the first beyond 24, so it is kept below that. */
export function trimAlbum() { if (snaps.length < 24) return; const h = hung(); for (let i = 0; i < snaps.length && snaps.length > 23;) h.has(snaps[i].id) ? i++ : snaps.splice(i, 1) }
/** The newest picture that does not hang anywhere yet: what a new frame comes with. */
export const latest = () => { const h = hung(); return [...snaps].reverse().find(s => !h.has(s.id))?.id }
export const photoState = { get on() { return on }, tick: (_dt: number) => {} }
/** What is written under a picture: the place, and the time of day. */
function caption(ctx: Ctx) {
  const p = ctx.player.position, h = ctx.clock.hour, when = h < 5 || h >= 22 ? 'night' : h < 9 ? 'morning' : h < 12 ? 'forenoon' : h < 14 ? 'noon' : h < 18 ? 'afternoon' : 'evening'; let where = ''
  if (ctx.space.id === 'house') where = roomAt(p.x, p.z)?.name ?? ''; else if (ctx.space.id === 'world') { const land = landIdAt(p.x, p.z); if (land !== 'valley') where = LANDS.find(l => l.id === land)?.name ?? ''; else { let b = 1e9; for (const q of POIS) { const d = Math.hypot(q.x - p.x, q.z - p.z) - q.r; if (d < 12 && d < b) { b = d; where = q.name } } } }
  return where ? `${where}, ${when}` : when[0].toUpperCase() + when.slice(1)
}
const under = (s: Snap) => s.at ? `${s.at}. Day ${s.day}` : `Day ${s.day}`
const E = (cls: string, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e }
const what = (id: string) => id[0] === 'd' ? 'Drawing' : 'Photograph'
/** How the camera was left: the next time it is picked up it is as one had it. `at`: where it stood, only while one is away in the album. */
const kept = { fov: 0, roll: 0, soft: false, hide: false, at: null as null | { p: THREE.Vector3; q: THREE.Euler } }
/** Everything taken so far, newest first. What hangs on a wall somewhere cannot be thrown away from here. */
export function openAlbum(ctx: Ctx, back?: () => void) {
  const el = E('house-homes house-album'), h = hung(); if (!snaps.length) el.innerHTML = '<p class="soft">Nothing in it yet. Press P anywhere to take a photograph.</p>'
  for (const s of [...snaps].reverse()) {
    const f = E('house-shot', `<button type="button"><img alt="${what(s.id)} from day ${s.day}, larger" src="${s.url}"></button><div class="row"><span class="soft">${under(s)}${h.has(s.id) ? ', hangs at home' : ''}</span></div>`); el.append(f); f.querySelector('button')!.onclick = () => { // as large as there is room for, in the same panel
      const all = [...el.childNodes], order = [...snaps].reverse(); let i = order.indexOf(s); const show = (focus = '') => { const s = order[i], e = E('house-look', `<img alt="${what(s.id)} from day ${s.day}" src="${s.url}"><p>${under(s)}. <span class="soft">${h.has(s.id) ? 'It hangs at home.' : 'To hang it at home: Decorate, Paintings, Your picture.'}</span></p><div class="row"><button type="button" class="btn small" data-l="back">Back to the album</button><button type="button" class="btn small" data-l="new"${i ? '' : ' disabled'}>Newer</button><button type="button" class="btn small" data-l="old"${i < order.length - 1 ? '' : ' disabled'}>Older</button><a class="btn small" download="mosswick-day-${s.day}.jpg" href="${s.url}">Save as a file</a></div>`)
      el.replaceChildren(e); const b = (k: string) => e.querySelector<HTMLButtonElement>(`[data-l=${k}]`)!, step = (d: number, k: string) => { i += d; show(k) }; b('new').onclick = () => step(-1, 'new'); b('old').onclick = () => step(1, 'old'); (focus && !b(focus).disabled ? b(focus) : b('back')).focus(); b('back').onclick = () => { el.classList.add('house-homes', 'house-album'); el.replaceChildren(...all) } }
      el.classList.remove('house-homes', 'house-album'); show() }; if (h.has(s.id)) continue
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small'; b.textContent = 'Throw away'; let sure = false; b.onclick = () => { if (!sure) { sure = true; b.textContent = 'Really?'; return } const i = snaps.indexOf(s); if (i >= 0) snaps.splice(i, 1); f.remove(); ctx.save.write() }; f.querySelector('.row')!.append(b)
  }
  ctx.ui.open({ id: 'album', title: 'Album', element: el, width: 'wide', onClose: back })
}
/** Is the lens inside a piece of furniture? */
const inPiece = (p: THREE.Vector3) => home.items.some(t => { const k = furn(t); if (['rug', 'wall', 'window', 'ceiling'].includes(k.kind) || k.size[1] < 0.3 || p.y > t.y + k.size[1] + 0.1 || Math.abs(t.x - p.x) > 3 || Math.abs(t.z - p.z) > 3) return false; const q = Math.cos(t.r), s = Math.sin(t.r), x = p.x - t.x, z = p.z - t.z; return Math.abs(x * q - z * s) < k.size[0] / 2 + 0.12 && Math.abs(x * s + z * q) < k.size[2] / 2 + 0.12 })
/** `from`: the lens stands there already, looking at `to`. */
export function openCamera(ctx: Ctx, view?: { from: THREE.Vector3; to: THREE.Vector3; fov?: number }) {
  if (on) return; on = true; if (view) { const m = new THREE.Matrix4().lookAt(view.from, view.to, new THREE.Vector3(0, 1, 0)); kept.at = { p: view.from.clone(), q: new THREE.Euler().setFromRotationMatrix(m, 'YXZ') }; kept.hide = false; kept.roll = 0; kept.fov = view.fov ?? kept.fov }
  const un = ctx.input.lock('photo'), C = ctx.cam.camera, P = C.position.clone(), q = new THREE.Euler().setFromQuaternion(C.quaternion, 'YXZ'), me = ctx.player.position.clone(), keys = new Set<string>(), root = E('house-snapmode')
  let fov = kept.fov || C.fov, roll = kept.roll, soft = kept.soft, hide = !!kept.at && kept.hide /* put down, it is forgotten: next time you are in the picture again */, down = false, front = false; if (kept.at) { P.copy(kept.at.p); q.copy(kept.at.q); kept.at = null }; document.exitPointerLock?.()
  const K = (k: string) => `<kbd>${k}</kbd>`
  root.innerHTML = `<div class="house-frame"></div><p class="house-phelp">${hint.matches ? 'Drag to turn' : `${K('W')}${K('A')}${K('S')}${K('D')} move ${K('Q')}${K('E')} down, up <b>Drag</b> turn <b>Wheel</b> zoom`}</p><p class="house-phelp house-sharp" hidden>Click what is to be sharp</p>
    <div class="house-pbar"><label>Zoom<input aria-label="Zoom" class="slider" type="range" min="18" max="75" value="${93 - Math.round(fov)}" data-k="fov"></label><label>Tilt<input aria-label="Tilt" class="slider" type="range" min="-30" max="30" value="${Math.round(roll * 180 / Math.PI)}" data-k="roll"><output></output></label>
    <button class="chip" data-b="soft" aria-pressed="false">Soft focus</button><button class="chip on" data-b="me" aria-pressed="true">You</button><button class="btn small" data-b="face"><span>Face me</span>${K('F')}</button><button class="btn small" data-b="wave">Pose${K('T')}</button>
    <button class="btn small main" data-b="go">${uiIcon('camera')}Take it${K('Space')}</button><button class="btn small" data-b="album">Album</button><button class="btn small" data-b="x">Done${K('P')}</button></div>`
  ctx.ui.root.append(root); document.documentElement.classList.add('house-snapping'); const B = (k: string) => root.querySelector<HTMLButtonElement>(`[data-b=${k}]`)
  const lens = root.querySelector<HTMLInputElement>('[data-k=fov]')!, tilt = root.querySelector<HTMLInputElement>('[data-k=roll]')!, fill = (i: HTMLInputElement) => i.style.setProperty('--p', `${(+i.value - +i.min) / (+i.max - +i.min) * 100}%`), zoom = (v: number) => { fov = Math.max(18, Math.min(75, v)); lens.value = String(93 - fov); fill(lens) }, tilted = () => { let v = +tilt.value; if (Math.abs(v) < 2) tilt.value = String(v = 0) /* level is easy to find again */; roll = v * Math.PI / 180; fill(tilt); root.querySelector('output')!.textContent = v ? `${v}°` : 'level' }
  fill(lens); tilted(); lens.oninput = () => zoom(93 - +lens.value); tilt.oninput = tilted
  const press = (k: string, v: boolean) => { const b = B(k); b?.classList.toggle('on', v); b?.setAttribute('aria-pressed', String(v)) }
  const help = () => { root.querySelector<HTMLElement>('.house-sharp')!.hidden = !soft }; press('soft', soft); press('me', !hide); help()
  const close = () => { if (!on) return; on = false; Object.assign(kept, { fov, roll, soft, hide }); photo.focus = null; photoState.tick = () => {}; ctx.player.object.visible = true; root.remove(); document.documentElement.classList.remove('house-snapping'); un(); for (const [n, f] of ev) removeEventListener(n, f as any, true) }
  let gone = 0, far = 0; const shoot = () => {
    ctx.pipeline.render(ctx.space.scene, C, 0.016); const cv = ctx.renderer.domElement, s = document.createElement('canvas'), W = 560, H = 420, f0 = root.querySelector('.house-frame')!.getBoundingClientRect(), c0 = cv.getBoundingClientRect(), k = cv.width / c0.width /* exactly what the frame shows */
    s.width = W; s.height = H; s.getContext('2d')!.drawImage(cv, (f0.left - c0.left) * k, (f0.top - c0.top) * k, f0.width * k, f0.height * k, 0, 0, W, H); const url = s.toDataURL('image/jpeg', 0.78); snaps.push({ id: 's' + Date.now().toString(36), url, day: ctx.clock.day, at: caption(ctx) })
    const f = E('house-snapflash'); document.body.append(f); setTimeout(() => f.remove(), 520); ctx.audio.play('ui-click', { pitch: 1.6 }); ctx.save.write()
    root.querySelector('.house-print')?.remove(); const p = document.createElement('button'); p.type = 'button'; p.className = 'house-print'; p.innerHTML = `<img alt="The photograph just taken" src="${url}"><span>Kept. ${snaps.length === 1 ? 'To hang it: Decorate, Paintings, Your picture.' : `${snaps.length} in the album.`}</span>`; p.onclick = album; root.append(p); clearTimeout(gone); gone = window.setTimeout(() => p.remove(), 5000)
  }
  const album = () => { close(); openAlbum(ctx, () => { kept.at = { p: P.clone(), q: q.clone() }; q.z = 0; setTimeout(() => { if (!on && !ctx.ui.openPanel && !ctx.input.locked) openCamera(ctx); kept.at = null }) }) }
  /** In front of the player, at the height of the eyes, looking back; again, and it is behind them. */
  const seen = () => { if (hide) { hide = false; press('me', true) } }, faced = new THREE.Vector3(0, -1e4, 0), name = () => { B('face')!.firstElementChild!.textContent = front && P.distanceTo(faced) < 0.02 ? 'From behind' : 'Face me' }
  const face = () => {
    seen(); front = !(front && P.distanceTo(faced) < 0.02) /* after a walk round it is the face again, never the back of the head */; me.copy(ctx.player.position); const inside = ctx.space.id === 'house', at = new THREE.Vector3(me.x, me.y + 0.62, me.z), to = new THREE.Vector3(), p = new THREE.Vector3(), was = new THREE.Vector3(), far = Math.min(4, Math.max(1.3, 0.89 / Math.tan(fov * Math.PI / 360))); let best = 0
    // from whichever side there is the most room, straight on if it makes no difference
    let by = 0; for (const turn of [0.35, -0.35, 0.8, -0.8, 1.25, -1.25, 1.9, -1.9, 2.5, -2.5, Math.PI]) if (Math.abs(turn) < 1.5 || front && best < 1.2) for (let d = 0.1; d <= far + 0.01; d += 0.06) {
      const a = ctx.player.yaw + (front ? 0 : Math.PI) + turn; p.set(at.x + Math.sin(a) * d, at.y + 0.12, at.z + Math.cos(a) * d); const g = ctx.space.groundAt(p.x, p.z, p.y); if (g > -Infinity && p.y < g + 0.3) p.y = g + 0.3
      if (inside && (houseGround(p.x, p.z) === -Infinity || d > 0.4 && hold(was.copy(p)).distanceTo(p) > 0.05 || inPiece(p))) break; if (d > 0.6 && d > best + 0.1) { best = d; by = turn; to.copy(p) }
    }
    if (Math.abs(by) > 1.5) ctx.player.turnTo(to) // nose to the wall: they turn round for it
    if (!best) to.set(at.x + Math.sin(ctx.player.yaw) * 0.25, at.y + 1.1, at.z + Math.cos(ctx.player.yaw) * 0.25) // hemmed in all round: from above
    P.copy(to); q.y = Math.atan2(P.x - at.x, P.z - at.z); q.x = Math.atan2(at.y - P.y, Math.hypot(P.x - at.x, P.z - at.z)); faced.copy(P); name()
  }
  /** Sitting down is the one pose that is held. */
  let pose = 0; const POSES = ['wave', 'sit', 'cheer'] as const, wave = () => { seen(); const p = ctx.player, k = POSES[pose++ % POSES.length]; if (p.carried) return; if (k === 'sit' && p.state === 'idle') { p.sit(p.position.clone(), p.yaw); return } void p.act(k === 'sit' ? 'wave' : k) }
  /** Along the look through this point of the picture, to the first thing in the way: that far off it is sharp. */
  const aim = new THREE.Vector3(), step = new THREE.Vector3(); let sharp = 0
  const sharpen = (x: number, y: number) => {
    const r = ctx.renderer.domElement.getBoundingClientRect(); aim.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2, 0.5).unproject(C).sub(C.position).normalize(); const pl = ctx.player.position
    for (let t = 0.3; t < 90; t *= 1.03) { step.copy(C.position).addScaledVector(aim, t); if (!hide && Math.hypot(step.x - pl.x, step.z - pl.z) < 0.36 && step.y > pl.y && step.y < pl.y + 1) { sharp = 0; return }
      let hit = step.y < ctx.space.groundAt(step.x, step.z, step.y) || ctx.space.id === 'house' && (inPiece(step) || houseGround(step.x, step.z) === -Infinity); if (!hit && t > 0.5) for (const c of ctx.space.colliders) { const top = c.y1 ?? pl.y + 1.6; if (step.y > top || step.y < (c.y0 ?? -1e3)) continue; const dx = step.x - c.x, dz = step.z - c.z; if (c.kind === 'circle') { if (dx * dx + dz * dz < c.r * c.r) { hit = true; break } } else { const q = Math.cos(c.yaw ?? 0), s = Math.sin(c.yaw ?? 0); if (Math.abs(dx * q - dz * s) < c.hx && Math.abs(dx * s + dz * q) < c.hz) { hit = true; break } } }
      if (hit) { sharp = t; return } } sharp = 60
  }
  B('go')!.onclick = shoot; B('x')!.onclick = close; B('album')!.onclick = album; B('face')!.onclick = face; B('wave')!.onclick = wave; B('me')!.onclick = () => { hide = !hide; press('me', !hide) }; const sb = B('soft'); if (sb) sb.onclick = () => { soft = !soft; press('soft', soft); if (!soft) photo.focus = null; sharp = 0; help() }
  const kd = (e: KeyboardEvent) => {
    const act = ({ Escape: close, KeyP: close, Space: shoot, KeyF: face, KeyT: wave } as Record<string, () => void>)[e.code]; if (!act) { keys.add(e.code); return }
    e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat || e.code === 'Escape') act()
  }, ku = (e: KeyboardEvent) => keys.delete(e.code), pd = (e: PointerEvent) => { down = e.target === ctx.renderer.domElement; far = 0 }
  const pu = (e: PointerEvent) => { if (down && far < 5 && soft) sharpen(e.clientX, e.clientY); down = false; setTimeout(() => { const a = document.activeElement as HTMLElement | null; if (a && root.contains(a)) a.blur() }) /* a button that was clicked would otherwise take the next Space for itself */ }
  const pm = (e: PointerEvent) => { if (down) { far += Math.abs(e.movementX) + Math.abs(e.movementY); q.y -= e.movementX * 0.0035 * fov / 50; q.x = Math.max(-1.5, Math.min(1.5, q.x - e.movementY * 0.0035 * fov / 50)) } }, wh = (e: WheelEvent) => zoom(fov + Math.sign(e.deltaY) * 2)
  const ev: [string, unknown][] = [['keydown', kd], ['keyup', ku], ['pointerdown', pd], ['pointerup', pu], ['pointermove', pm], ['wheel', wh]]; for (const [n, f] of ev) addEventListener(n, f as any, true)
  const d = new THREE.Vector3(), was = new THREE.Vector3(), key = (a: string, b: string) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0)
  photoState.tick = dt => {
    // level, whichever way it looks: up and down have keys of their own. A long lens moves slowly
    const x = key('KeyD', 'KeyA'), z = key('KeyS', 'KeyW'), y = key('KeyE', 'KeyQ'), v = dt * (keys.has('ShiftLeft') ? 5 : 2) * Math.min(1, fov / 50), inside = ctx.space.id === 'house', c = Math.cos(q.y), s = Math.sin(q.y), lim = inside ? 7 : 14, stuck = inside && inPiece(P)
    for (const [a, b, e] of [[x * c + z * s, 0, 0], [0, y * 0.6, 0], [0, 0, z * c - x * s]]) { if (!a && !b && !e) continue; was.copy(P); P.x += a * v; P.y += b * v; P.z += e * v; if (inside && !stuck && inPiece(P)) P.copy(was) }
    d.copy(P).sub(me); if (d.length() > lim) P.copy(me).addScaledVector(d, lim / d.length()); const g = ctx.space.groundAt(P.x, P.z, P.y); if (g > -Infinity && P.y < g + 0.15) P.y = g + 0.15; if (inside) hold(P)
    C.position.copy(P); q.z = roll; C.quaternion.setFromEuler(q); if (C.fov !== fov) { C.fov = fov; C.updateProjectionMatrix() } C.updateMatrixWorld(); ctx.player.object.visible = !hide; if (soft) photo.focus = Math.max(0.5, sharp || (hide ? 4 : P.distanceTo(ctx.player.position))); look.x = look.y = look.zoom = 0; if (front && (x || z || y)) name()
  }
}
