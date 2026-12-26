/**
 * WHEN THE CARD DROPS THE PICTURE (sleep, a driver starting anew, too little memory). Much of the valley is baked on the card and most shapes are let go
 * of once they are there, so nothing is mended piece by piece: the game is saved at that very moment and the page starts anew, in the same place and
 * past the title. Twice within three minutes it comes back one quality step lower and says so; if even low loses it, it waits for a press of the button.
 */
import type { Ctx, Quality } from './types.ts'
import { store } from './store.ts'

interface Back { t: number; begin: boolean; q?: Quality; in?: string; x?: number; z?: number; yaw?: number; lower?: boolean }
const KEY = 'mosswick-back', LOWER: Record<Quality, Quality | null> = { high: 'medium', medium: 'low', low: null }, SOON = 3 * 60e3
const read = (): Back | null => { try { const b = JSON.parse(store.get(KEY) ?? 'null') as Back | null; return b && Number.isFinite(b.t) ? b : null } catch { return null } }
let was = read()
/** This start follows a lost picture: `begin` past the title, `q` the quality to start with. Read once; the time of the loss is kept, to know a second one. */
export const back = was && Date.now() - was.t < SOON && (was.begin || was.q) ? was : null
if (was) { was = { t: was.t, begin: false }; store.set(KEY, JSON.stringify(was)) }
let ctx: Ctx | null = null, quality: Quality = 'high'
export const lost = { /** the picture is gone: nothing moves until the page is back */ on: false }

function card(text: string, button: boolean) {
  let e = document.getElementById('lost'); if (!e) { e = document.createElement('div'); e.id = 'lost'; e.setAttribute('role', 'alertdialog'); e.style.cssText = 'position:fixed;inset:0;z-index:12;display:grid;place-content:center;justify-items:center;gap:18px;padding:24px;text-align:center;background:var(--spruce,#0f2b29);color:var(--paper,#f6ecd6);font-size:20px'; document.body.append(e) }
  const p = document.createElement('p'); p.textContent = text; p.style.maxWidth = '26em'; e.replaceChildren(p); if (!button) return
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn main'; b.textContent = 'Bring it back'; b.onclick = () => location.reload(); e.append(b); b.focus()
}
function gone() {
  if (lost.on) return; lost.on = true; const now = Date.now(), again = !!was && now - was.t < SOON, lower = again ? LOWER[quality] : quality
  // while the valley is still being built nothing has been read from the save yet, and behind a first title there is nothing to keep
  const playing = !!ctx && !document.documentElement.classList.contains('at-title'), keep = !!ctx && !(window as { __nosave?: boolean }).__nosave, saved = !keep || ctx!.save.write(), b: Back = { t: now, begin: playing, q: lower ?? 'low', lower: again && !!lower }
  if (playing && ctx!.space.id !== 'world') { const p = ctx!.player; if (!p.carried) Object.assign(b, { in: ctx!.space.id, x: p.position.x, z: p.position.z, yaw: p.yaw }) }
  store.set(KEY, JSON.stringify(b)); if (keep && saved) (window as { __nosave?: boolean }).__nosave = true // that was the moment to keep; leaving must not write another
  if (!saved) { card('The picture is gone, and the last minutes could not be saved. The valley comes back as it was last kept.', true); return }
  if (!lower) { card('The picture keeps going away, even at low quality. Closing other tabs may help. All is saved.', true); return }
  card('One moment, the picture is coming back.', false); setTimeout(() => location.reload(), 350); setTimeout(() => card('One moment, the picture is coming back.', true), 4000)
}
/** From the first picture on. Only the game's own canvas counts: the mirror and others give theirs back when they close, and when the card drops everything, this one goes too. */
export function watchPicture(q: Quality, canvas: HTMLCanvasElement) { quality = q; canvas.addEventListener('webglcontextlost', () => gone()) }
/** Once the save is loaded: from here on there is something to keep. Goes back indoors if that is where one was. */
export async function picturesBack(c: Ctx) {
  ctx = c; if (!back) return
  if (back.in && back.in in c.spaces && Number.isFinite(back.x! + back.z!)) await c.enter(back.in as Ctx['space']['id'], back.x!, back.z!, back.yaw)
  if (back.lower) setTimeout(() => c.ui.toast(`The picture went away twice, so this time the valley is at ${back.q} quality. Settings has the others.`, { kind: 'info' }), 2500)
}
