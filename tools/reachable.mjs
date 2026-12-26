/* Whatever has a prompt must be able to show it: from some place one can stand on, facing it, nothing else may always win.
   node tools/reachable.mjs [save=tools/saves/rich.json] [space=house|tearoom]      about a minute after loading */
import { readFileSync } from 'node:fs'
import { open } from './lib.mjs'
const o = Object.fromEntries(process.argv.slice(2).map(a => a.split(/=(.*)/s).slice(0, 2))), g = await open({ w: 320, h: 180, q: 'low' })
const r = await g.page.evaluate(async ({ raw, space }) => {
  const c = __game.ctx, { interaction } = await import('/src/core/interact.ts'), { save } = await import('/src/core/save.ts'), out = { bad: [], later: [], n: 0, barred: 0 }; c.pipeline.render = () => {}
  if (raw) { const d = JSON.parse(raw); for (const k in d) try { save.put(k, d[k]) } catch { /* a part of its own */ } } c.clock.hour = 10; c.clock.paused = true; __game.step(3, 0.1); c.ui.close(); c.ui.dialogue = () => Promise.resolve(0) // whatever is said at once is over at once
  const free = async () => { for (let k = 0; k < 400 && (c.input.locked || c.player.carried); k++) { __game.step(0.2, 0.1); await new Promise(r => setTimeout(r, 4)) } return !c.input.locked }
  const tea = space === 'tearoom'; if (tea) { await (await import('/src/house/cafe.ts')).enterCafe(c); __game.step(1, 0.1) } else if (space === 'house') { await c.enter('house', 0, 0); __game.step(0.5, 0.1) } if (!await free()) out.bad.push('the keys stay locked')
  const seen = new Set(), list = [...c.interactables].filter(i => i.space === c.space.id && (i.space !== 'house' || i.position.x > 60 === tea))
  for (const i of list) {
    if (c.space.id === 'world') { const q = i.position; let way = false; for (let k = 0; k < 24 && !way; k++) { const R = i.radius * (k % 3 + 1) / 3, a = k * 0.785; way = __game.layout.canGo(q.x + Math.sin(a) * R, q.z + Math.cos(a) * R) } if (!way && Math.hypot(q.x, q.z) > 300) { out.barred++; continue } } // a land whose road is still barred
    let t; try { t = i.prompt() } catch (e) { out.bad.push(`throws: ${e.message}`); continue } if (!t || /^(Pick|Take the|Chip|Gather|Talk|Water|Pull) /.test(t) && seen.has(t)) continue; seen.add(t); out.n++
    if (c.input.locked && !await free()) { out.bad.push(`the keys stay locked before ${t}`); break }
    const { x, y, z } = i.position, won = new Map(); let ok = false, stood = 0
    for (const f of [0.6, 0.9, 0.3]) for (let k = 0; k < 12 && !ok; k++) {
      const a = k / 12 * Math.PI * 2, px = x + Math.sin(a) * i.radius * f, pz = z + Math.cos(a) * i.radius * f; if (c.space.id === 'world' && !__game.layout.canGo(px, pz)) continue
      c.player.teleport(px, pz, a + Math.PI); if (Math.abs(c.player.position.y - y) > 3.4) { const h = c.space.groundAt(px, pz, y); if (Math.abs(h - y) < 3) { c.player.position.y = h } else continue }
      __game.step(0.07, 1 / 30); if (c.ui.openPanel) c.ui.close(); stood++; const w = interaction.current; if (w === i || interaction.label === t) ok = true; else won.set(interaction.label || 'nothing', (won.get(interaction.label || 'nothing') ?? 0) + 1)
    }
    // something to pick, somebody standing there, honey in the hive: they go, and then its turn comes.
    if (!ok && stood && [...won].reduce((n, [w, k]) => n + (/^(Pick|Pull|Water|Plant|Dig|Say|Talk|Set out|Ask for some honey|Take off the dust sheet|Wash the cup somebody left)/.test(w) ? k : 0), 0) > stood * 0.7 || !ok && t === 'Take the white side' && [...won.keys()].every(k => k === 'Read the note') /* the note sits you down there itself, and once it is answered the stool is free */ || t === 'Look into the crate' /* straw and jokes, nothing to be had: the kite workshop stands over one */) out.later.push(t); else if (!ok) out.bad.push(`${t} at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}: ${stood ? 'always ' + [...won].sort((a, b) => b[1] - a[1]).slice(0, 3).map(w => `"${w[0]}" ${w[1]}`).join(', ') : 'nowhere to stand'}`)
  } return out
}, { raw: o.save ? readFileSync(o.save, 'utf8') : null, space: o.space })
console.log(r.bad.map(b => 'FAIL ' + b).join('\n')); console.log(`${r.n} things, ${r.barred} more in lands still barred, ${r.bad.length} never to be had, ${r.later.length} behind something that goes: ${r.later.join(', ')}`); await g.close(); process.exit(r.bad.length ? 1 : 0)
