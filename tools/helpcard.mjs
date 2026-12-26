// The task card at the top left keeps to "Help on the map": none, only near the task; a little, which way, metres when near; exact, always metres. node tools/helpcard.mjs
import { open } from './lib.mjs'
const g = await open({ w: 1280, h: 720, q: 'low' }), p = g.page; let bad = 0; const ok = (v, n, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)) }
await p.evaluate(async () => { const c = __game.ctx, { leads } = await import('/src/core/leads.ts'), S = await import('/src/core/settings.ts'), { heightAt, waterAt } = await import('/src/world/layout.ts'); __game.step(1, .05); if (c.ui.openPanel) c.ui.close()
  window.__at = (help, d) => { S.setSettings({ help }); const l = leads.now, s = l.spot, r = d ? d + (s.r ?? 0) : 0; let x = s.x, z = s.z; for (let a = 0; a < 6.28; a += .1) { x = s.x + Math.cos(a) * r; z = s.z + Math.sin(a) * r; if (heightAt(x, z) > waterAt(x, z) + .3 && Math.hypot(x, z) < 200) break }
    c.player.teleport(x, z, 0); __game.step(.4, .05); if (c.ui.openPanel) c.ui.close(); __game.step(.3, .05); const e = document.querySelector('.leadline'); return { lead: leads.now?.id, on: e.classList.contains('on'), far: e.classList.contains('on') ? e.querySelector('.far .num')?.textContent ?? null : null } } })
const id = await p.evaluate(async () => { const { leads } = await import('/src/core/leads.ts'), l = leads.list().find(q => q.spot && (q.spot.space ?? 'world') === 'world' && q.state !== 'done' && !q.step?.way); if (l) leads.follow(l.id); return leads.now && { id: leads.now.id, spot: leads.now.spot } }); console.log(id)
const at = async (h, d) => { const r = await p.evaluate(([h, d]) => __at(h, d), [h, d]); return r }
let r = await at('none', 130); ok(!r.on, 'none, far off: no card', r)
r = await at('none', 40); ok(r.on && /\d+ m|Somewhere|Above|Below/.test(r.far), 'none, near: the card, with metres', r)
r = await at('none', 56); ok(r.on, 'none, a few steps past the edge: it does not flicker', r)
r = await at('none', 80); ok(!r.on, 'none, gone again', r)
r = await at('little', 130); ok(r.on && /^That way/.test(r.far), 'a little, far off: which way, no metres', r); await p.screenshot({ path: '.shots/helpcard.png', clip: { x: 0, y: 0, width: 420, height: 180 } })
r = await at('little', 40); ok(r.on && !/That way/.test(r.far), 'a little, near: metres', r)
r = await at('exact', 130); ok(r.on && /\d+ m/.test(r.far), 'exact, far off: metres', r)
await g.close(); process.exit(bad ? 1 : 0)
