import { type Attrs, buildLevels } from './lodbuild.ts'
self.onmessage = (e: MessageEvent<{ at: Attrs; idx: Uint32Array; leaf: boolean; ox: number; oz: number }>) => {
  const d = e.data, r = buildLevels(d.at, d.idx, d.leaf, d.ox, d.oz), move: Transferable[] = []
  for (const k in r.at) move.push(r.at[k].a.buffer as ArrayBuffer); for (const c of r.cells) for (const l of c.lv) move.push(l.buffer as ArrayBuffer)
  ;(self as unknown as Worker).postMessage(r, move)
}
