import type { Quality } from './types.ts'
/** Close-ups with a canvas of their own (counter, bench, mirror): how many pixels they may draw, and the valley's rest while they fill the screen. */
const CAP = { high: 1.5, medium: 1.25, low: 1 }
let cap = 1.5, ease = 1, mean = 16, slow = 0, open = 0, long = 0
/** Pixels per CSS pixel for a close-up. Falls in steps when frames come slowly, and stays there. */
export const crisp = () => Math.max(0.7, Math.min(devicePixelRatio, cap) * ease)
/** Panels that show a picture of their own over (nearly) all of the valley. */
const FULL = new Set(['cafe', 'bench', 'mirror'])
export const crispSetup = (q: Quality) => { cap = CAP[q] }
/** Once a real frame: whether the valley behind may keep its last picture. `ms` is how long the frame took. */
export function covered(panel: string | null | undefined, ms: number) {
  if (!panel || !FULL.has(panel)) { open = 0; slow = 0; mean = 16; return false }
  open += ms; if (open < 600) return false // let the panel slide in over a living valley
  long = ms < 400 ? 0 : long + 1 // one long frame is a hitch and says nothing; three in a row are a slow machine
  if (open > 1600 && (ms < 400 || long > 2)) { mean += (Math.min(ms, 400) - mean) * 0.08; slow = mean > 24 ? slow + ms : 0; if (slow > 900 && ease > 0.55) { ease *= 0.8; slow = 0; mean = 16 } }
  return true
}
if (typeof addEventListener === 'function') addEventListener('resize', () => { open = 0 }) // a resized canvas is empty: draw the valley again
