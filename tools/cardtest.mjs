// The card "Look at it / V" of a story: it comes when one arrives, runs out whatever else is open, and never follows anybody away. node tools/cardtest.mjs
import { open } from './lib.mjs'
const g = await open({ w: 960, h: 540, q: 'low' }), p = g.page; let bad = 0; const ok = (v, n, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)) }
const r = await p.evaluate(async () => {
  const c = __game.ctx, { helping, forgetSite } = await import('/src/explore/site.ts'), { settings } = await import('/src/core/settings.ts'); settings.guide = 'full'; __game.step(1, .05); if (c.ui.openPanel) c.ui.close()
  const on = () => !!document.querySelector('.shall.glance.on'), far = () => { c.player.teleport(-8, 80, 0); for (let i = 0; i < 4; i++) __game.step(.5, .05) }, out = []
  for (const s of helping.sites) { if (s.done() || Math.hypot(s.x + 8, s.z - 80) < 60 || Math.abs(s.x) > 240 || Math.abs(s.z) > 240 || out.filter(q => q.came).length > 3) continue
    const go = () => { far(); forgetSite(s.id); c.player.teleport(s.x + s.r * .5, s.z, 0); let k = 0; while (!on() && k++ < 40) { if (c.ui.openPanel) c.ui.close(); __game.step(.25, .05) } return on() }
    const q = { id: s.id, came: go() }; if (q.came) { far(); q.away = on(); if (go()) { for (let i = 0; i < 40; i++) { c.input.locked = true; __game.step(.5, .05) } q.late = on(); c.input.locked = false } } out.push(q) }
  return out }); const came = r.filter(q => q.came)
ok(came.length > 0, 'cards that came', r); ok(came.every(q => !q.away), 'gone when one has left'); ok(came.every(q => !q.late), 'gone after twenty seconds, even while something else is going on')
await g.close(); process.exit(bad ? 1 : 0)
