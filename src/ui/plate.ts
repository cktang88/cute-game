/** Printed plates for the field notes: every specimen at its own size, standing on drawn ground. Ones not found yet are pencil outlines of the real thing. */
import type { Ctx, ItemDef } from '../core/types.ts'
import { rng } from '../world/layout.ts'
/** Standing height on the plate, in px. Crosses take after a parent through their name. */
const TALL: [RegExp, number][] = [[/sunflower/, 176], [/foxglove/, 164], [/lavender/, 128], [/bluebell/, 122], [/moonbell|dawnbell/, 134], [/poppy/, 126], [/daisy/, 98], [/lily/, 62],
  [/fly/, 126], [/porcini/, 108], [/morel/, 94], [/chanterelle/, 76], [/pumpkin/, 124], [/cabbage/, 92], [/carrot/, 122], [/tomato/, 62], [/pinecone/, 82], [/berry/, 60], [/acorn|hazel|chestnut/, 54], [/apple|pear/, 76], [/plum/, 60],
  [/driftwood/, 62], [/feather/, 122], [/riverstone/, 66], [/silver|gold/, 74], [/quartz/, 122], [/amethyst/, 96], [/emerald/, 88], [/aquamarine/, 112], [/moonstone/, 60], [/amber/, 74], [/opal/, 78]]
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }
export const tall = (d: ItemDef) => Math.round((TALL.find(t => t[0].test(d.id + ' ' + d.name.toLowerCase()))?.[1] ?? 74 + hash(d.id) % 40) * (0.95 + hash(d.id) % 11 / 100))
/** Small things are never found alone. */
export const pairs = (d: ItemDef) => ['fruit', 'nut'].includes(d.category) || /tomato|riverstone|amber/.test(d.id)
const cuts = new Map<string, Promise<{ src: string; share: number }>>()
/** The picture trimmed to itself, or only its outline in pencil. `share` is how much of the frame's height it filled. */
function trimmed(ctx: Ctx, id: string, pencil: boolean) {
  const key = id + pencil; let p = cuts.get(key); if (p) return p
  p = (async () => {
    const im = new Image(); im.src = ctx.items.icon(id); await im.decode(); const w = im.width, h = im.height, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
    const c = mk(), x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j }
    if (x1 <= x0) return { src: im.src, share: 1 }
    if (pencil) {
      // two passes of a soft pencil that do not quite agree
      const o = mk(), y = o.getContext('2d')!; const ring = (r: number, ox: number, oy: number, a: number) => { const q = mk(), z = q.getContext('2d')!; for (let k = 0; k < 14; k++) z.drawImage(c, ox + Math.cos(k / 14 * 6.283) * r, oy + Math.sin(k / 14 * 6.283) * r); z.globalCompositeOperation = 'destination-out'; z.drawImage(c, ox, oy); z.drawImage(c, ox, oy); z.globalCompositeOperation = 'source-in'; z.fillStyle = '#14302f'; z.fillRect(0, 0, w, h); y.globalAlpha = a; y.drawImage(q, 0, 0) }
      ring(1.7, 0, 0, 0.75); ring(1, 1.8, -1.4, 0.4); const g = y.getImageData(0, 0, w, h), e = g.data; for (let i = 3; i < e.length; i += 4) if (e[i]) e[i] *= 0.55 + 0.45 * Math.abs(Math.sin(i * 12.9898) * 43758.5 % 1); y.globalAlpha = 1; y.putImageData(g, 0, 0); x.clearRect(0, 0, w, h); x.drawImage(o, 0, 0)
    }
    x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); x1 = Math.min(w, x1 + 4); y1 = Math.min(h, y1 + 4); const out = document.createElement('canvas'); out.width = x1 - x0; out.height = y1 - y0; out.getContext('2d')!.drawImage(c, -x0, -y0); return { src: out.toDataURL(), share: (y1 - y0) / h }
  })(); cuts.set(key, p); return p
}
const queue: (() => Promise<void>)[] = []; let going = false
export function plant(ctx: Ctx, imgs: HTMLImageElement[], d: ItemDef, pencil: boolean) {
  queue.push(async () => { if (!imgs[0].isConnected) return; const t = await trimmed(ctx, d.id, pencil); imgs.forEach((im, n) => { im.style.height = `${Math.round(Math.max(tall(d) * t.share, 26) * (n ? 0.68 : 1))}px`; im.src = t.src }) })
  if (!going) { going = true; void (async () => { await new Promise(r => setTimeout(r)); while (queue.length) { await queue.shift()!().catch(e => console.warn('[plate]', e)); await new Promise(r => setTimeout(r)) } going = false })() }
}
/** One strip of ground to repeat under each row: a line drawn once and not corrected, tufts, and the soil below it. */
const strip = (shelf: boolean, stand: number) => {
  const W = 760, Y = stand - 3, r = rng(shelf ? 4 : 12); let d = '', g = ''
  if (shelf) { d = `M0 ${Y}H${W}M0 ${Y + 7}H${W}`; for (let x = 20; x < W; x += 120) g += `M${x} ${Y + 7}l5 9M${x + 9} ${Y + 7}l-4 9` } else {
    d = `M0 ${Y}`; for (let x = 40; x <= W; x += 40) d += `Q${x - 20} ${(Y + (x < W ? r() * 5 - 2.5 : 0)).toFixed(1)} ${x} ${x === W ? Y : (Y + r() * 3 - 1.5).toFixed(1)}`
    for (let k = 0; k < 26; k++) { const x = r() * W; g += `M${x.toFixed(0)} ${Y}q${(r() * 4 - 2).toFixed(1)}-5 ${(r() * 8 - 4).toFixed(1)}-${(6 + r() * 7).toFixed(1)}` } for (let k = 0; k < 70; k++) { const x = r() * W, y = Y + 5 + r() * r() * 13; g += `M${x.toFixed(0)} ${y.toFixed(1)}l${(5 + r() * 9).toFixed(1)}-1` }
  }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${stand + 51}"><g fill="none" stroke="#14302f" stroke-linecap="round"><path d="${d}" stroke-width="2"/><path d="${g}" stroke-width="1.3" opacity=".6"/></g></svg>`)}")`
}
const made: Record<string, string> = {}
export const ground = (shelf: boolean, stand: number) => made[`${shelf}${stand}`] ??= strip(shelf, stand)
