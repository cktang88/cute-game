/** A gamepad for the views that only listen to keys: the camera, decorating, and the ring one chooses from. Its buttons are pressed as the keys those views know, so that whatever a pad can open it can also use, and leave. */
type Map = { on: string; b: Record<number, string>; dirs: string[]; /** seconds between steps while a direction is held; 0: the key simply stays down */ step: number; look?: boolean }
const VIEWS: Map[] = [
  { on: '.gw:not(.out)', b: { 0: 'Enter', 2: 'Enter', 1: 'Escape', 9: 'Escape' }, dirs: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], step: 0.2 },
  { on: '.house-snapmode', b: { 0: 'Space', 2: 'Space', 1: 'Escape', 9: 'Escape', 4: 'KeyQ', 5: 'KeyE' }, dirs: ['KeyA', 'KeyD', 'KeyW', 'KeyS'], step: 0, look: true },
  { on: '.house-deco', b: { 0: 'Enter', 1: 'Escape', 2: 'Tab', 3: 'KeyF', 4: 'KeyQ', 5: 'KeyE', 6: 'KeyU', 7: 'KeyN', 8: 'KeyC', 9: 'KeyB', 11: 'KeyT', 10: 'KeyX' }, dirs: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], step: 0.16, look: true },
]
const down = new Set<string>(), was: boolean[] = []; let wait = 0, dir = -1, drag = false, view: Map | null = null
const say = (t: 'keydown' | 'keyup', code: string, repeat = false) => { t === 'keydown' ? down.add(code) : down.delete(code); (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(t, { code, key: code === 'Space' ? ' ' : code.replace('Key', '').toLowerCase(), repeat, bubbles: true, cancelable: true })) }
const pull = (cv: HTMLElement, t: string, x = 0, y = 0) => { const r = cv.getBoundingClientRect(), q = pull as unknown as { x: number; y: number }; q.x = t === 'pointerdown' ? r.width / 2 : q.x + x; q.y = t === 'pointerdown' ? r.height / 2 : q.y + y; cv.dispatchEvent(new PointerEvent(t, { pointerType: 'mouse', pointerId: 1, button: t === 'pointermove' ? -1 : 1, clientX: r.left + q.x, clientY: r.top + q.y, movementX: x, movementY: y, bubbles: true, cancelable: true })) }
/** Each frame, while no panel is up. The button that opened the view has to come up before it counts there. True when a press has just closed one, so that nothing else takes the same press. */
export function padKeys(g: Gamepad | undefined, cv: HTMLElement, dt: number, off: boolean) {
  const v = !g || off ? null : VIEWS.find(q => document.querySelector(q.on)) ?? null
  if (v !== view) { for (const c of [...down]) say('keyup', c); if (drag) { drag = false; pull(cv, 'pointerup') } view = v; dir = -1; wait = 0; g?.buttons.forEach((x, i) => { was[i] = x.pressed }) }
  if (!v || !g) return false
  for (const i in v.b) { const b = !!g.buttons[i]?.pressed; if (b !== !!was[i]) { was[i] = b; say(b ? 'keydown' : 'keyup', v.b[i]); if (b && !document.querySelector(v.on)) return true } }
  const p = (i: number) => !!g.buttons[i]?.pressed, x = (p(15) ? 1 : 0) - (p(14) ? 1 : 0) || g.axes[0], y = (p(13) ? 1 : 0) - (p(12) ? 1 : 0) || g.axes[1]
  if (v.step) {
    const d = Math.hypot(x, y) < 0.5 ? -1 : Math.abs(x) >= Math.abs(y) ? (x < 0 ? 0 : 1) : y < 0 ? 2 : 3
    if (d !== dir) { if (dir >= 0) say('keyup', v.dirs[dir]!); dir = d; if (d >= 0) { say('keydown', v.dirs[d]!); wait = 0.34 } } else if (d >= 0 && (wait -= dt) <= 0) { wait = v.step; say('keydown', v.dirs[d]!, true) }
  } else [x < -0.4, x > 0.4, y < -0.4, y > 0.4].forEach((on, i) => { if (on !== down.has(v.dirs[i])) say(on ? 'keydown' : 'keyup', v.dirs[i]) })
  if (v.look) { const a = g.axes[2] ?? 0, b = g.axes[3] ?? 0, on = Math.hypot(a, b) > 0.18; if (on && !drag) pull(cv, 'pointerdown'); if (on) pull(cv, 'pointermove', a * 420 * dt, b * 420 * dt); else if (drag) pull(cv, 'pointerup'); drag = on }
  return false
}
