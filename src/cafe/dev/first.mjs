/* node src/cafe/dev/first.mjs [pictures]   why a picture's first frame is slow: each is made ready as on the way to the counter, waited for, then drawn four times; new programs in the first drawing mean shaders were missed */
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 1280, h: 720, q: 'medium' }), P = g.page
console.table(await P.evaluate(async l => {
  const out = [], cup = __cafe.pictures.cup(__game.ctx), r = cup.r, gl = r.getContext(), px = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), T = async f => { const t = performance.now(); await f(); const s = performance.now(); fin(); return [Math.round(s - t), Math.round(performance.now() - t)] }
  let made = 0; const link = gl.linkProgram.bind(gl); gl.linkProgram = p => { made++; link(p) }
  for (const k of l) { const row = { picture: k }, a = made; let o; row['make ms'] = (await T(() => { o = __cafe.pictures.picture(__game.ctx, k) }))[1]; const w = await T(() => __cafe.pictures.warm(__game.ctx, k)); row['ready ms'] = w[1]; row['programs when ready'] = made - a
    for (let i = 0; i < 4; i++) { const b = made, t = await T(() => (k === 'bar' ? o.draw(1 / 60, 1236, 688, null, 0) : o.draw(1 / 60, 1236, 688))); row[`draw ${i + 1}`] = t[1]; if (!i) row['new in draw 1'] = made - b } out.push(row) } return out
}, (process.argv[2] ?? 'macro,bar,glass').split(','))); console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).join('\n').slice(0, 900) || 'no errors'); await g.close()
