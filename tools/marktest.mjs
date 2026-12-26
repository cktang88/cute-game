// Is the mark on the thing, and does the thing answer from every side one would try? node tools/marktest.mjs [sites|story] [only,these,ids]
// Walks to every live step of every puzzle and work, and to every place a lead points at, from four sides, on foot. Wanted: a prompt within 2 m.
//   silent   stood within 2 m of it, and nothing was offered        walled   could not get within 2 m from there (fine for some sides, not for all)
//   off      the lead's mark is that many metres from the thing one has to touch
import { open } from './lib.mjs'
const [part = 'sites', only = ''] = process.argv.slice(2), g = await open({ w: 480, h: 320, q: 'low', params: '&wide=all' })
g.page.on('console', m => { const t = m.text(); if (t.startsWith('mark ')) console.log(t.slice(5)) })
const n = await g.page.evaluate(async ([part, only]) => {
  const G = __game, c = G.ctx, P = c.player, { interaction } = await import('/src/core/interact.ts'), { helping } = await import('/src/explore/site.ts'), { leads } = await import('/src/core/leads.ts'), { devEntries } = await import('/src/core/dev.ts'), pick = only ? only.split(',') : null
  const say = s => console.log('mark ' + s), run = (s, k = 1 / 12) => { for (let t = 0; t < s - 1e-6; t += k) G.step(k) }, breathe = () => new Promise(r => setTimeout(r, 0)), clear = () => { if (c.ui.openPanel) c.ui.close(c.ui.openPanel); for (let i = 0; i < 30 && c.input.locked; i++) run(.5) }
  let bad = 0; const SIDE = ['north', 'east', 'south', 'west']
  /** From each side: what happened, and how near it got. */
  const walk = at => SIDE.map((_, i) => {
    const a = i * Math.PI / 2, o = at(); P.teleport(o.x + Math.sin(a) * 4.5, o.z - Math.cos(a) * 4.5, 0); run(.25); let best = 99, got = '', other = ''
    c.input.simulate('forward', true); for (let t = 0; t < 2.6 && !got; t += 1 / 12) { const q = at(), dx = q.x - P.position.x, dz = q.z - P.position.z, d = Math.hypot(dx, dz); best = Math.min(best, d); P.yaw = Math.atan2(dx, dz); c.cam.yaw = P.yaw + Math.PI; if (d < .35) break; G.step(1 / 12); if (interaction.current && interaction.label && !c.input.locked && d < 2.6) { const w = interaction.current.position; if (Math.hypot(w.x - q.x, w.z - q.z) < 2.4 && !/^(Pick|Cut reeds)/.test(interaction.label)) got = interaction.label; else other = interaction.label } if (c.input.locked) { got = '(a scene began)'; break } }
    c.input.simulate('forward', false); run(.1); clear(); return { got, best, other } })
  const judge = (name, at, spot) => {
    const s = walk(at), silent = SIDE.filter((_, i) => !s[i].got && s[i].best < 2), walled = SIDE.filter((_, i) => !s[i].got && s[i].best >= 2), o = at(), off = spot ? Math.hypot(spot.x - o.x, spot.z - o.z) : 0, fail = silent.length || walled.length === 4 || off > 2 && !spot.r; if (fail) bad++
    say(`${fail ? 'FAIL' : 'ok  '} ${name} at ${o.x.toFixed(1)},${o.z.toFixed(1)}${silent.length ? `; silent from ${silent.join(', ')}` : ''}${walled.length ? `; walled ${walled.join(', ')}` : ''}${off > 2 ? `; mark ${off.toFixed(1)} m off` : ''}; offers: ${[...new Set(s.map(q => q.got).filter(Boolean))].join(' / ') || 'nothing'}${silent.length ? `; instead: ${[...new Set(s.filter(q => !q.got).map(q => q.other).filter(Boolean))].join(' / ') || 'nothing'}` : ''}`)
  }
  c.clock.hour = 11; run(2); clear()
  if (part === 'sites') for (const s of helping.sites) {
    if (pick && !pick.includes(s.id)) continue; const seen = new Set(); let still = 0
    for (let k = 0; k < 24 && still < 2; k++) {
      P.teleport(s.x, s.z + 2, 0); run(.8); clear(); leads.refresh(); if (s.done()) break; let p; for (let w = 0; w < 10 && !p; w++) { p = s.parts.find(q => q.when() && q.due?.() !== false); if (!p) run(1) } if (!p) { if (!k) say(`     ${s.id}: nothing to handle yet${s.wait?.() ? ` ("${s.wait()}")` : ''}`); break }
      const what = typeof p.say === 'function' ? p.say() : p.say, o = p.at(), id = what + o.x.toFixed(0) + ',' + o.z.toFixed(0); if (!seen.has(id)) { seen.add(id); const l = leads.get(s.lead ?? s.id); judge(`${s.id}: ${what}`, () => p.at(), l && l.state === 'open' && l.spot && (l.spot.space ?? 'world') === 'world' ? l.spot : null) }
      const was = s.key() + id; P.teleport(o.x + .8, o.z + .8, 0); run(.2); if (!p.go) break; try { p.go() } catch (e) { say(`     ${s.id}: ${e.message}`); break } run(3); clear(); const q = s.parts.find(q => q.when() && q.due?.() !== false), r = q?.at(); if (r && s.key() + (typeof q.say === 'function' ? q.say() : q.say) + r.x.toFixed(0) + ',' + r.z.toFixed(0) === was) still++; else still = 0; await breathe()
    } }
  else { const seen = new Set(), look = async tag => { leads.refresh(); for (const l of leads.list().filter(l => l.state !== 'done' && l.spot && !l.spot.r && (l.spot.space ?? 'world') === 'world')) { const id = l.id + l.step?.text; if (seen.has(id) || pick && !pick.includes(l.id)) continue; seen.add(id); judge(`${tag}, ${l.id}: ${l.step?.text ?? l.title}`, () => l.spot, null); await breathe() } }
    await look('start'); const E = await import('/src/ui/dev/entries.ts'), own = E.build(c) ?? []; E.again.reload = () => {}; for (const e of [...devEntries, ...(Array.isArray(own) ? own : [])].filter(e => e.group === 'Story' && e.actions['Jump here'])) { try { await e.actions['Jump here'](c) } catch (x) { say(e.label + ': ' + x.message) } if (c.space.id !== 'world') await c.enter('world', 0, 90, 0); run(1); clear(); c.clock.hour = 11; await look(e.label) } }
  return bad
}, [part, only])
console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).slice(0, 5).join('\n') || 'no errors'); console.log(n, 'to look at'); process.exit(n ? 1 : 0)
