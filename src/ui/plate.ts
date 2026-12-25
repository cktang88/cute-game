/** Printed plates for the field notes: every specimen at its own size, standing on drawn ground. Ones not found yet are pressed in without ink. */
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
/** The picture trimmed to itself, or only its shape pressed into the paper. `share` is how much of the frame's height it filled. */
function trimmed(ctx: Ctx, id: string, pencil: boolean) {
  const key = id + pencil; let p = cuts.get(key); if (p) return p
  p = (async () => {
    const im = new Image(); im.src = ctx.items.icon(id); await im.decode(); const w = im.width, h = im.height, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
    const c = mk(), x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j }
    if (x1 <= x0) return { src: im.src, share: 1 }
    if (pencil) {
      // pressed into the paper without ink: a pale face, a lit upper edge and a shaded lower one
      const o = mk(), y = o.getContext('2d')!, stamp = (dx: number, dy: number, ink: string) => { const q = mk(), z = q.getContext('2d')!; z.drawImage(c, dx, dy); z.drawImage(c, dx, dy); z.globalCompositeOperation = 'source-in'; z.fillStyle = ink; z.fillRect(0, 0, w, h); y.drawImage(q, 0, 0) }
      stamp(2.4, 2.6, '#9fb8a8'); stamp(-1.8, -2, '#eef5e9'); stamp(0, 0, '#bfd2c3'); x.clearRect(0, 0, w, h); x.drawImage(o, 0, 0)
    }
    x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); x1 = Math.min(w, x1 + 4); y1 = Math.min(h, y1 + 4); const out = document.createElement('canvas'); out.width = x1 - x0; out.height = y1 - y0; out.getContext('2d')!.drawImage(c, -x0, -y0); return { src: out.toDataURL(), share: (y1 - y0) / h }
  })(); cuts.set(key, p); return p
}
const queue: (() => Promise<void>)[] = []; let going = false
export function plant(ctx: Ctx, imgs: HTMLImageElement[], d: ItemDef, pencil: boolean) {
  queue.push(async () => { if (!imgs[0].isConnected) return; const t = await trimmed(ctx, d.id, pencil); imgs.forEach((im, n) => { im.style.height = `${Math.round(Math.max(tall(d) * t.share, 26) * (n ? 0.68 : 1))}px`; im.src = t.src }) })
  if (!going) { going = true; void (async () => { await new Promise(r => setTimeout(r)); while (queue.length) { await queue.shift()!().catch(e => console.warn('[plate]', e)); await new Promise(r => setTimeout(r)) } going = false })() }
}
/** One strip of ground to repeat under each row: a solid block with a white cut along its top and tufts gouged out, as in the headers. Names are printed on it. */
const strip = (shelf: boolean, stand: number) => {
  const W = 760, Y = stand - 5, r = rng(shelf ? 4 : 12); let d = `M0 ${Y}`, g = ''
  if (shelf) { for (let x = 0; x < W; x += 76) d += `L${x + 38} ${(Y + r() * 4).toFixed(1)}L${x + 76} ${Y}` ; for (let k = 0; k < 16; k++) g += `M${(r() * W).toFixed(0)} ${(Y + 9 + r() * 5).toFixed(1)}l${(10 + r() * 18).toFixed(0)} ${(r() * 3 - 1.5).toFixed(1)}` } else {
    for (let x = 95; x <= W; x += 95) d += `Q${x - 48} ${(Y + (x / 95 % 2 ? 5 : -3)).toFixed(1)} ${x} ${Y}`
    for (let k = 0; k < 15; k++) { const x = (k + r() * 0.8) * W / 15; for (let q = -1; q < 2; q++) g += `M${(x + q * 3).toFixed(1)} ${Y + 12}q${q} -5 ${q * 4} -${(8 + r() * 4).toFixed(1)}` }
  }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${stand + 51}"><path d="${d}V${Y + 42}H0z" fill="#1b4a45"/><path d="${d}" fill="none" stroke="#e8f0e2" stroke-width="2.6"/><path d="${g}" fill="none" stroke="${shelf ? '#e8f0e2' : '#a5c67a'}" stroke-width="1.9" stroke-linecap="round" opacity="${shelf ? 0.55 : 1}"/></svg>`)}")`
}
const made: Record<string, string> = {}
export const ground = (shelf: boolean, stand: number) => made[`${shelf}${stand}`] ??= strip(shelf, stand)
