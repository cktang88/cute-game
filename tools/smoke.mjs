/* Boots, runs a minute of game time, walks every path, enters the house, reports errors. Low quality, few renders: quick. */
import { open } from './lib.mjs'
/* Coarser versions come from workers, sooner or later. Here their answers wait until they are let in, so that the first picture is always counted in the same state: nothing coarse there yet. */
const init = () => { const W = window.Worker, held = []; let open = false; window.__letIn = () => { open = true; for (const f of held.splice(0)) f() }
  window.Worker = class extends W { constructor(u, o) { super(u, o); this.late = /lod(cut)?\.worker/.test(String(u)) } set onmessage(f) { super.onmessage = !this.late || !f ? f : e => { if (open) f.call(this, e); else held.push(() => f.call(this, e)) } } get onmessage() { return super.onmessage } } }
const g = await open({ w: 480, h: 270, q: 'low', init })
const r = await g.page.evaluate(async () => {
  const G = window.__game, c = G.ctx, L = G.layout, out = [], fail = m => out.push('FAIL ' + m)
  G.step(5)
  const a = c.player.position.clone(); c.input.simulate('forward', true); G.step(2); c.input.simulate('forward', false); G.step(0.5)
  if (a.distanceTo(c.player.position) < 4) fail('player barely moves: ' + a.distanceTo(c.player.position).toFixed(2))
  for (const curve of L.pathCurves) for (const [x, z] of curve) {
    c.player.teleport(x, z); G.step(1 / 30); const p = c.player.position
    if (![p.x, p.y, p.z].every(Number.isFinite)) { fail('NaN at ' + x + ',' + z); break }
    if (Math.hypot(p.x - x, p.z - z) > 0.9) fail(`something solid on the path at ${x.toFixed()},${z.toFixed()}`)
  }
  for (const h of [0, 6, 12, 18, 21]) { c.clock.hour = h; G.step(0.5); G.render() }
  await c.enter('house', 0, 0); G.step(1); G.render(); if (c.space.id !== 'house') fail('house'); await c.enter('world', -8, 76); G.step(1); G.render()
  /* a refused draw is something nobody sees; tools/glcheck.mjs finds out where */ { const e = c.renderer.getContext().getError(); if (e) fail('a draw was refused, GL error 0x' + e.toString(16)) }
  /* Two ceilings for the view from the garden. The first seconds, with everything still at its finest, and what one plays in, once all is in place: that one is the limit of low quality. */
  const i = c.renderer.info, first = i.render.triangles; if (first > 1.8e6) fail(`${first} triangles in the first seconds, the ceiling is 1.8 million`)
  __letIn(); const t = performance.now(); while (__lodBusy() && performance.now() - t < 90000) { G.step(0.05, 0.05); await new Promise(f => setTimeout(f, 4)) }
  if (__lodBusy()) fail('the coarser versions are not there after 90 seconds'); await c.enter('world', -8, 76); G.step(1); G.render(); if (i.render.triangles > 1e6) fail(`${i.render.triangles} triangles with all in place, the ceiling is 1.0 million`); out.push(`first seconds ${first}`); out.push(`calls ${i.render.calls} tris ${i.render.triangles} textures ${i.memory.textures} geometries ${i.memory.geometries}`); return out
})
console.log(r.join('\n')); const bad = g.logs.filter(l => /^(error|pageerror)|GL_INVALID|0x50[0-6]/.test(l)); console.log(bad.join('\n')); await g.close()
process.exit(bad.length || r.some(x => x.startsWith('FAIL')) ? 1 : 0)
