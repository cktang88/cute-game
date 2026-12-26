/* The outline on Elderwood's first door, traced from the player's own shadow: node tools/doorshadow.mjs. Prints the list WHO for places/elderwood.ts. Run it again if the player's shape changes. */
import { open } from './lib.mjs'
const { page, close } = await open({ w: 160, h: 90, q: 'low', params: '&xp=elderwood' })
const N = 384, { px, W, cy } = await page.evaluate(async N => { const c = __game.ctx, D = __shadow.d1, S = __shadow.stand; const m = await import('/src/explore/state.ts'); c.player.teleport(S.x, S.z, Math.PI); __game.step(.1); __game.render(); __game.step(.1); __game.render(); __game.step(.1); const a = new Uint8Array(N * N * 4); c.renderer.readRenderTargetPixels(D.rt, 0, 0, N, N, a); const px = []; for (let i = 0; i < a.length; i += 4) px.push(a[i] > 99 ? 1 : 0); void m; return { px, W: S.W, cy: S.cy } }, N)
await close(); const at = (i, j) => i >= 0 && j >= 0 && i < N && j < N ? px[j * N + i] : 0
for (let j = 40; j-- > 0;) console.log(Array.from({ length: 76 }, (_, i) => at(i * 5 + 2, Math.floor(j * 9.6 + 4)) ? '#' : '.').join(''))
// walk round the biggest shape, starting from the left of its middle row
let s = null; for (let j = N - 1; j >= 0 && !s; j--) for (let i = 0; i < N; i++) if (at(i, j)) { s = [i, j]; break }
const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], out = []; let p = s, d = 0
for (let n = 0; n < 9000; n++) { let k = 0; for (; k < 8; k++) { const q = (d + 6 + k) % 8, [x, y] = D8[q]; if (at(p[0] + x, p[1] + y)) { p = [p[0] + x, p[1] + y]; d = q; break } } out.push(p); if (n > 5 && p[0] === s[0] && p[1] === s[1]) break }
const pts = out.map(([i, j]) => [((i + .5) / N * 2 - 1) * W, ((j + .5) / N * 2 - 1) * W + cy])
const thin = (l, e) => { if (l.length < 3) return l; const a = l[0], b = l[l.length - 1]; let m = 0, k = 0; l.forEach((q, i) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9, h = L < 1e-6 ? Math.hypot(q[0] - a[0], q[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L; if (h > m) { m = h; k = i } }); return m < e ? [a, b] : [...thin(l.slice(0, k + 1), e).slice(0, -1), ...thin(l.slice(k), e)] }
// smoothed over a few points, so that the fur does not show
const m = pts.length, sm = pts.map((_, i) => { let x = 0, y = 0; for (let k = -7; k <= 7; k++) { const q = pts[(i + k + m) % m]; x += q[0] / 15; y += q[1] / 15 } return [x, y] }), h = sm.length >> 1, t = [...thin(sm.slice(0, h + 1), .012).slice(0, -1), ...thin(sm.slice(h), .012)]
console.log(m, t.length, '\n' + JSON.stringify(t.map(q => q.map(v => +v.toFixed(2)))))
