/* An old map in the bigger sheet: node tools/fogmove.mjs. A 128 x 128 save goes into the middle of 256 x 256, cell for cell, and comes out of a new save the same. */
import { open } from './lib.mjs'
const { page, close } = await open({ w: 160, h: 90, q: 'low' })
const r = await page.evaluate(async () => {
  const S = await import('/src/explore/state.ts'), M = await import('/src/explore/map.ts'), old = new Uint8Array(128 * 128), keep = S.state.fog.slice(); for (let k = 0; k < old.length; k++) old[k] = (k * 7919 % 13) < 5 ? 1 : 0
  const a = new Uint8Array(S.FOG * S.FOG), b = new Uint8Array(S.FOG * S.FOG); S.unpack(S.pack(old), a); let wrong = 0, out = 0
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const x = i * 4 + 2 - 512, z = j * 4 + 2 - 512, v = a[j * 256 + i]; if (Math.abs(x) < 256 && Math.abs(z) < 256) { if (v !== old[Math.floor((z + 256) / 4) * 128 + Math.floor((x + 256) / 4)]) wrong++ } else out += v }
  S.unpack(S.pack(a), b); const same = b.every((v, k) => v === a[k])
  S.state.fog.fill(0); const e0 = M.explored(); M.uncover(0, 0, 60); const e1 = M.explored(); M.uncover(-400, -140, 60); const e2 = M.explored(); const far = S.state.fog[S.fogCell(-140) * 256 + S.fogCell(-400)]; S.state.fog.set(keep)
  return { wrong, out, same, e0, e1, e2, far, now: M.explored() }
})
console.log(r); const ok = !r.wrong && !r.out && r.same && r.e0 === 0 && r.e1 > 0 && r.e1 === r.e2 && r.far === 1; console.log(ok ? 'ok' : 'FAIL'); await close(); process.exit(ok ? 0 : 1)
