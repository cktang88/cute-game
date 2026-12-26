import type { Action, Ctx, InputApi } from '../core/types.ts'
import { settings } from '../core/settings.ts'

const KEYS: Record<string, Action> = { KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump', KeyE: 'interact', KeyF: 'secondary', KeyI: 'inventory', Tab: 'inventory', KeyM: 'map', KeyJ: 'journal', KeyR: 'rotate', Escape: 'cancel', KeyP: 'photo', KeyC: 'recentre' }
/** Standard gamepad layout. */
const PAD: Record<number, Action> = { 0: 'jump', 1: 'cancel', 2: 'interact', 3: 'secondary', 4: 'rotate', 5: 'run', 7: 'run', 8: 'map', 9: 'cancel', 10: 'run', 11: 'recentre', 12: 'journal', 13: 'inventory', 15: 'photo' }
/** Camera deltas since the last frame, in radians and metres. The camera drains them. */
export const look = { x: 0, y: 0, zoom: 0, /** all the turning ever done by hand */ turned: 0, /** seconds since the player last steered the view */ idle: 9 }
/** On a phone, the button for a gust is there only while hanging from the umbrella. */
let wind: HTMLElement | null = null, windOn = false
export const windButton = (on: boolean) => { if (on === windOn) return; windOn = on; if (wind) wind.style.display = on ? 'grid' : 'none' }
export interface Input extends InputApi { endFrame(): void; poll(dt: number): void }

export function createInput(ctx: Ctx): Input {
  const src = new Map<Action, Set<string>>(), fresh = new Set<Action>(), locks = new Set<object>(), stick = { x: 0, y: 0 }, pad = { x: 0, y: 0 }, mv = { x: 0, y: 0 }
  const set = (a: Action, on: boolean, from = 'sim') => { let s = src.get(a); if (!s) src.set(a, s = new Set()); if (on) { if (!s.size) fresh.add(a); s.add(from) } else s.delete(from) }
  const dead = (v: number) => { const m = Math.abs(v); return m < 0.16 ? 0 : Math.sign(v) * ((m - 0.16) / 0.84) }
  const turn = (dx: number, dy: number, k: number) => { const f = settings.sensitivity * k; look.x -= dx * f; look.y += dy * f * (settings.invertY ? -1 : 1); if (Math.abs(dx) + Math.abs(dy) > 0.5) look.idle = 0 }
  addEventListener('keydown', e => { const a = KEYS[e.code], t = e.target as HTMLElement; if (!a || e.ctrlKey || e.metaKey || e.altKey || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return; if (!e.repeat) set(a, true, e.code); if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault() })
  addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) set(a, false, e.code); if (e.key === 'Meta') letGo() }) // a Mac never tells of keys let go while Cmd is down
  addEventListener('blur', () => letGo()); document.addEventListener('visibilitychange', () => { if (document.hidden) letGo() })

  // Mouse: drag to look, or click once to capture the pointer until a panel opens or Escape.
  const cv = ctx.renderer.domElement; let down = false, moved = 0
  /** Whoever goes away with a key, a button or a finger down comes back with none. */
  const letGo = () => { src.forEach(s => s.clear()); stick.x = stick.y = 0; down = false; if (base) base.style.opacity = '0'; stickId = lookId = -1; pts.clear() }
  const free = () => locks.size === 0 && !ctx.ui?.openPanel
  cv.addEventListener('contextmenu', e => e.preventDefault())
  cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = 0 })
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse' || !down) return; down = false; if (moved < 5 && e.button === 0 && free() && document.pointerLockElement !== cv) try { (cv.requestPointerLock?.() as unknown as Promise<void> | undefined)?.catch?.(() => {}) } catch { /* not allowed here */ } })
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; const cap = document.pointerLockElement === cv; if (!cap && !down) return
    if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return // browsers sometimes report a jump on capture
    moved += Math.abs(e.movementX) + Math.abs(e.movementY); if (cap || moved > 4) turn(e.movementX, e.movementY, cap ? 0.0026 : 0.0042)
  })
  cv.addEventListener('wheel', e => { e.preventDefault(); look.zoom += Math.max(-1, Math.min(1, e.deltaY * 0.01)) }, { passive: false })

  // Touch: left half is a floating stick, right half looks, two fingers zoom. Buttons appear on first touch.
  let built = false, stickId = -1, lookId = -1, sx = 0, sy = 0, lx = 0, ly = 0, pinch = 0; let base: HTMLElement, knob: HTMLElement; const pts = new Map<number, [number, number]>()
  const build = () => {
    built = true; const st = document.createElement('style'); st.textContent = '.tc-b{position:fixed;display:grid;place-items:center;border-radius:50%;background:#14302f73;color:#e4eee2;border:1.5px solid #e4eee266;touch-action:none;transition:transform .12s,background .12s}.tc-b.on{transform:scale(.9);background:#14302fb0}.tc-b svg{width:46%;height:46%;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.tc-s{position:fixed;width:124px;height:124px;margin:-62px;border-radius:50%;background:#14302f40;border:1.5px solid #e4eee24d;opacity:0;transition:opacity .15s;pointer-events:none}.tc-s i{position:absolute;left:34px;top:34px;width:56px;height:56px;border-radius:50%;background:#e4eee2a6}.panel-open .tc-b,.talking .tc-b,.at-title .tc-b{display:none}'
    document.head.append(st); base = document.createElement('div'); base.className = 'tc-s'; knob = document.createElement('i'); base.append(knob); document.body.append(base)
    for (const [a, label, r, b, s, path] of [['jump', 'Jump, hold to glide', 22, 30, 76, 'M12 20V5M5 12l7-7 7 7'], ['interact', 'Use', 112, 34, 62, 'M8 13V6a2 2 0 0 1 4 0v5l5 1.500a2 2 0 0 1 1.500 2.300L18 20H10l-4-5'], ['secondary', 'Second action', 34, 122, 54, 'M5 12h14M12 5v14'], ['run', 'A warm gust', 104, 112, 64, 'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7']] as const) {
      const e = document.createElement('button'); e.className = 'tc-b'; e.setAttribute('aria-label', label); e.innerHTML = `<svg viewBox="0 0 24 24"><path d="${path}"/></svg>`; Object.assign(e.style, { right: `calc(${r}px + env(safe-area-inset-right))`, bottom: `calc(${b}px + env(safe-area-inset-bottom))`, width: s + 'px', height: s + 'px', zIndex: '6' })
      const on = (v: boolean) => (ev: Event) => { ev.preventDefault(); set(a, v, 'touch'); e.classList.toggle('on', v) }; e.addEventListener('pointerdown', on(true)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, on(false)); document.body.append(e); if (a === 'run') { wind = e; e.style.display = windOn ? 'grid' : 'none' }
    }
  }
  cv.style.touchAction = 'none'
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return; if (!built) build(); cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY])
    if (e.clientX < innerWidth * 0.45 && stickId < 0) { stickId = e.pointerId; sx = e.clientX; sy = e.clientY; base.style.left = sx + 'px'; base.style.top = sy + 'px'; base.style.opacity = '1' } else if (lookId < 0) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY }
    else pinch = 0
  })
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' || !pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY])
    if (e.pointerId === stickId) { let dx = (e.clientX - sx) / 56, dy = (e.clientY - sy) / 56; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l } knob.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; stick.x = dead(dx); stick.y = -dead(dy); set('run', l > 1.25, 'stick'); return }
    const others = [...pts].filter(p => p[0] !== stickId); if (others.length > 1) { const d = Math.hypot(others[0][1][0] - others[1][1][0], others[0][1][1] - others[1][1][1]); if (pinch) look.zoom += (pinch - d) * 0.02; pinch = d } else if (e.pointerId === lookId) { turn(e.clientX - lx, e.clientY - ly, 0.0055); lx = e.clientX; ly = e.clientY }
  })
  const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; if (e.pointerId === stickId) { stickId = -1; stick.x = stick.y = 0; set('run', false, 'stick'); base.style.opacity = '0'; knob.style.transform = '' } if (e.pointerId === lookId) lookId = -1 }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)

  const was: boolean[] = []
  return {
    get move() {
      const f = (a: Action) => src.get(a)?.size ? 1 : 0; let x = f('right') - f('left') + stick.x + pad.x, y = f('forward') - f('back') + stick.y + pad.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l }
      mv.x = x; mv.y = y; return mv
    },
    down: a => !!src.get(a)?.size, pressed: a => fresh.has(a),
    lock() { const k = {}; locks.add(k); return () => { locks.delete(k) } }, get locked() { return locks.size > 0 }, simulate: (a, on) => set(a, on),
    poll(dt) {
      look.idle += dt; if (!free() && document.pointerLockElement === cv) document.exitPointerLock()
      const g = navigator.getGamepads?.().find(p => p?.connected && p.mapping === 'standard'); if (!g) { pad.x = pad.y = 0; for (const i in PAD) if (was[i]) { set(PAD[i], false, 'pad' + i); was[i] = false } return } // pulled out, or asleep, with a button down
      pad.x = dead(g.axes[0]); pad.y = -dead(g.axes[1]); const rx = dead(g.axes[2]), ry = dead(g.axes[3])
      if (free() && (rx || ry)) { turn(rx * Math.abs(rx) * 60 * dt, ry * Math.abs(ry) * 60 * dt, 0.047); look.idle = 0 }
      const panel = !!ctx.ui.openPanel; for (const i in PAD) { const b = !!g.buttons[i]?.pressed; if (b !== !!was[i]) { if (!b || !panel || PAD[i] === 'cancel') set(PAD[i], b, 'pad' + i); was[i] = b } }
      if (g.buttons[6]?.pressed) look.zoom += dt * 2.5; if (g.buttons[14]?.pressed) look.zoom -= dt * 2.5
    },
    endFrame: () => fresh.clear(),
  }
}
