import { LOOKS, paintLook, paintStudio } from './looks.ts'
const post = (self as unknown as Worker), W = 512, H = 256
for (const n of LOOKS) { const l = paintLook(n); post.postMessage([n, l], [l.col.buffer, l.nor.buffer, l.rgh.buffer]) }
const s = paintStudio(W, H); post.postMessage(['studio', s, W, H], [s.buffer])
