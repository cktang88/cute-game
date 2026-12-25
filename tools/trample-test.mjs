/* Checks the trample map: a trail forms, points the right way, recovers, survives scrolling, and stays finite. */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' })
const r = await g.page.evaluate(() => {
  const G = window.__game, c = G.ctx, R = (x, z) => G.readTrample(x, z), f = a => a.map(v => +v.toFixed(2)), out = {}
  // open ground at (-40,100): walk +x by moving the player directly, so the path is exact
  const X = -60, Z = 128; c.player.teleport(X, Z); c.input.lock('t'); G.step(0.2)
  const only = c.interactables; const go = (x0, x1, n) => { for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; c.player.position.set(x, c.space.groundAt(x, Z), Z); G.step(1 / 60, 1 / 60) } }
  go(X, X + 6, 60)
  out.left = f(R(X + 4, Z - 0.3)); out.right = f(R(X + 4, Z + 0.3)); out.far = f(R(X + 4, Z + 2)); out.behind = f(R(X + 1, Z + 0.2))
  go(X + 6, X + 16, 100); out.scrolled = f(R(X + 4, Z + 0.3)); G.step(2, 1 / 60); out.after3s = f(R(X + 4, Z + 0.3)); G.step(9, 1 / 60); out.after12s = f(R(X + 4, Z + 0.3))
  go(X + 16, X + 40, 40); out.fast = [26, 29.05, 32, 35, 38].map(d => f(R(X + d, Z))[2]); out.wrapped = f(R(X + 4 + 32, Z + 0.3)); return out
})
console.log(JSON.stringify(r, null, 1)); const ok = [
  ['pushed apart', r.left[1] < -0.1 && r.right[1] > 0.1], ['untouched beyond reach', r.far.every(v => v === 0)], ['trail behind', r.behind[2] > 0.4], ["trail lingers while scrolling", Math.hypot(r.scrolled[0], r.scrolled[1]) > 0.2],
  ['stands up again', Math.hypot(r.after12s[0], r.after12s[1]) < 0.06], ['no gaps when fast', r.fast.every(v => v > 0.4)], ['finite', Object.values(r).flat().every(Number.isFinite)]]
for (const [n, v] of ok) console.log(v ? 'ok  ' : 'FAIL', n); const bad = g.logs.filter(l => /^(error|pageerror)/.test(l)); console.log(bad.join('\n')); await g.close(); process.exit(bad.length || ok.some(o => !o[1]) ? 1 : 0)
