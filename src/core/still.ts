/** While somebody reads (notes, letters, map, bag), the valley behind stands still as one soft picture: nothing is drawn, and the rest ticks slowly. */
const READ = new Set(['journal', 'map', 'half-map', 'bag', 'pause', 'credits', 'controls', 'orders', 'album', 'ledger', 'board', 'slip', 'strand-letter', 'drawer', 'drawer-letter', 'signpost', 'trays', 'tides', 'bottle', 'gift', 'wagon', 'shelf', 'barrow'])
/** Things that turn or are dragged about in here want every frame. */
const SMOOTH = new Set(['bag', 'map', 'half-map', 'album', 'trays'])
const W = 192
let veil: HTMLCanvasElement | null = null, on = false, skipped = 0, owed = 0
/** Once a frame, before the world moves on: how much time it gets now, or null for none. */
export function calm(panel: string | null | undefined, dt: number) {
  if (!on || !panel || !READ.has(panel) || SMOOTH.has(panel)) { owed = 0; skipped = 0; return dt }
  owed += dt; if (++skipped < 3) return null
  const t = Math.min(0.05, owed); owed = 0; skipped = 0; return t
}
/** Whether the picture behind may stay. The first frame of a reading panel is still drawn, and `after` takes its picture. */
export const resting = (panel: string | null | undefined) => { const r = !!panel && READ.has(panel); if (!r) clear(); return on && r }
/** Straight after a drawn frame, while the card still holds it. */
export function after(panel: string | null | undefined, src: HTMLCanvasElement) {
  if (on || !panel || !READ.has(panel) || !src.width) return
  veil ??= Object.assign(document.createElement('canvas'), { className: 'still' }); if (!veil.isConnected) src.after(veil)
  // small, smaller, and up again: a blur that costs nothing while it is shown
  const h = Math.max(1, Math.round(W * src.height / src.width)), c = veil.getContext('2d')!, s = document.createElement('canvas'); s.width = W * 4; s.height = h * 4; const d = s.getContext('2d')!; d.imageSmoothingQuality = 'high'; d.drawImage(src, 0, 0, s.width, s.height)
  veil.width = W; veil.height = h; c.imageSmoothingQuality = 'high'; c.drawImage(s, 0, 0, W, h); if ('filter' in c) { c.filter = 'blur(1.5px)'; c.drawImage(s, 0, 0, W, h) }
  on = true; veil.classList.add('on')
}
function clear() { if (on) { on = false; veil?.classList.remove('on') } }
if (typeof addEventListener === 'function') addEventListener('resize', () => { on = false }) // take it again in the new shape
