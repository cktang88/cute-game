import { type Rim, carve } from './massif.work.ts'
self.onmessage = ({ data }: MessageEvent<Rim>) => { const r = carve(data), move: Transferable[] = []; for (const t of r.tiles) for (const p of [t.near, t.far, t.shade]) move.push(p.P.buffer, p.N.buffer, p.S.buffer, p.I.buffer); self.postMessage(r, { transfer: move }) }
