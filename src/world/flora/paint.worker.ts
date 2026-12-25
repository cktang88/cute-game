import { paintLayers } from './paint.ts'
const d = paintLayers(); (self as unknown as Worker).postMessage(d, [d.buffer])
