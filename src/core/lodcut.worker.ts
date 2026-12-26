import { cutLevels, type Raw } from './lodcut.ts'
self.onmessage = (e: MessageEvent<Raw[]>) => { const r = e.data.map(cutLevels); (self as unknown as Worker).postMessage(r, r.flatMap(c => c ? [c.ix.buffer as ArrayBuffer] : [])) }
