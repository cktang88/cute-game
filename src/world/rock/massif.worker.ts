import { type Massif, type Rim, carve } from './massif.work.ts'
import { nearby } from './near.ts'
/** First the mountains; then, whenever the hero has moved on, the patch under their paws. */
let tiles: Massif['tiles'] = [], low = false
self.onmessage = ({ data }: MessageEvent<Rim | { near: [number, number, number] }>) => { const move: Transferable[] = [], give = (...l: import('./detail.ts').Packed[]) => { for (const p of l) move.push(p.P.buffer, p.N.buffer, p.S.buffer, p.I.buffer) }
  if ('near' in data) { const r = nearby(tiles, ...data.near, low); give(r.stone, r.tufts); for (const [, l] of r.left) move.push(l.buffer); self.postMessage(r, { transfer: move }); return }
  const r = carve(data); low = data.low; tiles = r.tiles; self.postMessage(r) /* a copy goes, ours stays */ }
