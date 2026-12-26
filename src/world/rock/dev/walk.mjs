/* Walks the hero straight at the Veil wall from the front with real keys and looks for a place where they get into the stone.   node src/world/rock/dev/walk.mjs */
import { open } from '../../../../tools/lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' }), P = g.page; let bad = 0, went = 0; const t0 = Date.now()
for (const s of [-34, -28, -22, -17, -13, -9, 10, 14, 19, 25, 31, 38, 45, 52]) {
  if (Date.now() - t0 > 75000) { console.log('out of time at', s); break }
  const a = await P.evaluate(s => { const x = 133.2 + .944 * s - .33 * 19, z = -125.4 + .33 * s + .944 * 19, p = __game.ctx.player; p.teleport(x, z, Math.atan2(.33, -.944)); __game.step(.4, 1 / 20); return [p.position.x, p.position.z] }, s)
  await P.keyboard.down('KeyW')
  const r = await P.evaluate(([x0, z0]) => { const p = __game.ctx.player.position; let deep = 0, at = null; for (let i = 0; i < 30; i++) { __game.step(.25, 1 / 20); const m = [p.x, p.y + .45, p.z]; for (const b of __rock.blocks) for (const k of b.solids) { let o = -1e9; for (const q of k) o = Math.max(o, q.n[0] * m[0] + q.n[1] * m[1] + q.n[2] * m[2] - q.d); if (-o > deep) { deep = -o; at = m.map(v => +v.toFixed(1)) } } } return { far: +Math.hypot(p.x - x0, p.z - z0).toFixed(1), into: +(-.33 * (x0 - p.x) + .944 * (z0 - p.z)).toFixed(1), y: +p.y.toFixed(1), deep: +deep.toFixed(2), at } }, a)
  await P.keyboard.up('KeyW'); if (r.far > 1) went++; if (r.deep > .3) bad++; console.log(s, JSON.stringify(r))
}
console.log(`walked ${went}, in stone ${bad}`); await g.close(); process.exit(bad ? 1 : 0)
