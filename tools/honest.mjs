/** Does every key that is shown do something? Walks up to every thing in the valley and at home, reads the prompt, does what it says (press, or hold), and looks for any answer at all.
 *   node tools/honest.mjs [world|house] [--from Ch] (jump to a story chapter whose name holds these letters)
 * A prompt that only tells something shows no key (`tells` in core/types.ts) and must not answer. */
import { open } from './lib.mjs'
const a = process.argv.slice(2), only = a[0] && !a[0].startsWith('--') ? a[0] : '', from = a.includes('--from') ? a[a.indexOf('--from') + 1] : '', g = await open({ w: 480, h: 320, q: 'low' })
g.page.on('console', m => { const t = m.text(); if (t.startsWith('hon ')) console.log(t.slice(4)) })
const bad = await g.page.evaluate(async ([only, from]) => {
  const G = __game, c = G.ctx, P = c.player, { interaction: I } = await import('/src/core/interact.ts'), say = s => console.log('hon ' + s), run = (s, k = 1 / 15) => { for (let t = 0; t < s; t += k) G.step(k) }, breathe = () => new Promise(r => setTimeout(r, 0))
  let told = []; const wrap = (o, k, name) => { const f = o[k]; if (typeof f === 'function') o[k] = function (...x) { if (!(k === 'play' && /^step|hover/.test(x[0]))) told.push(name + (typeof x[0] === 'string' ? ' ' + x[0].slice(0, 30) : '')); return f.apply(this, x) } }
  wrap(c.ui, 'toast', 'toast'); wrap(c.ui, 'open', 'open'); wrap(c.audio, 'play', 'sound'); wrap(c.input, 'lock', 'lock'); for (const k of ['act', 'sit', 'carry', 'teleport']) wrap(P, k, k); wrap(c.cam, 'focus', 'focus'); wrap(c.inventory, 'add', 'got')
  const clear = async () => { for (let i = 0; i < 90; i++) { if (c.ui.openPanel) c.ui.close(c.ui.openPanel); const d = [...document.querySelectorAll('.dlg.on button')].pop(); if (d) d.click(); /* the last answer is the one that leaves */ if (!c.input.locked && P.state !== 'sit' && !c.ui.openPanel) return true; if (i % 8 === 5) { for (const k of ['secondary', 'back', 'back']) { c.input.simulate(k, true); run(.3); c.input.simulate(k, false); run(1) } continue } // a rod, a swing, a boat
    if (i % 8 === 7) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); if (P.state === 'sit' && !c.input.locked) { c.input.simulate('forward', true); run(.4); c.input.simulate('forward', false) } else { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: 'KeyE', key: 'e', bubbles: true })); /* a talk hears the key itself */ c.input.simulate('interact', true); run(.1); c.input.simulate('interact', false); run(.4) } await new Promise(r => setTimeout(r, i > 4 ? 60 : 0)) } // a talk waits real time before it hears the next press
    return !c.input.locked }
  run(2); await clear(); c.clock.hour = 11
  if (from) { const E = await import('/src/ui/dev/entries.ts'), { devEntries } = await import('/src/core/dev.ts'); E.again.reload = () => {}; const e = [...devEntries, ...(E.build(c) ?? [])].find(e => e.group === 'Story' && e.actions['Jump here'] && e.label.toLowerCase().includes(from.toLowerCase())); await e.actions['Jump here'](c); run(1); await clear(); c.clock.hour = 11; say('from ' + e.label) }
  let n = 0, bad = 0, stuck = 0; const seen = new Set()
  for (const space of only ? [only] : ['world', 'house']) {
    if (c.space.id !== space) { if (space === 'house') await c.enter('house', 0, 5, 0); else await c.enter('world', 0, 90, 0); run(1); await clear() }
    const done = new Set(), next = () => [...c.interactables].find(i => i.space === space && i.position.y > -50 && !done.has(i)); let i // asked anew each time: things come and go
    while (i = next()) { done.add(i); if (done.size > 1500) break
      if (!c.interactables.has(i)) continue; if (c.space.id !== space) { await c.enter(space, 0, space === 'house' ? 5 : 90, 0); run(.5); await clear() }
      const o = i.position; let hit = null; for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const r = Math.min(1.1, i.radius * .7); P.teleport(o.x + dx * r, o.z + dz * r, Math.atan2(-dx, -dz)); told = []; G.step(.05); G.step(.05); if (I.current === i && I.label) { hit = i; break } }
      if (!hit) continue; const label = I.label, key = label.replace(/\d+/g, '#'); if (seen.has(key)) continue; seen.add(key); n++; const tells = I.tells; told = []; const inv = JSON.stringify(c.inventory.all()), st = P.state
      c.input.simulate('interact', true); run((tells ? 0 : i.hold ?? 0) + .15, .05); c.input.simulate('interact', false); run(1.2, .05); await breathe(); if (!told.length) { await new Promise(r => setTimeout(r, 900)); run(.5) } // a room may still be on its way
      const did = told.filter(t => !/^teleport/.test(t)), other = P.state !== st || JSON.stringify(c.inventory.all()) !== inv || c.space.id !== space || !c.interactables.has(i) || i.prompt() !== label || !!document.querySelector('.dlg.on')
      if (tells ? did.length : !did.length && !other) { bad++; say(`FAIL ${space}: "${label}" at ${o.x.toFixed(1)},${o.z.toFixed(1)} ${tells ? 'only tells, and yet ' + did[0] : 'does nothing'}`) }
      if (!await clear()) { stuck++; say(`FAIL ${space}: "${label}" cannot be left by pressing on: ${document.querySelector('.dlg')?.className} ${document.querySelector('.dlg')?.innerText.slice(0, 160).replace(/\n/g, ' / ')}, ${P.state}, ${(q => q && [q.clientHeight, q.scrollHeight, q.scrollTop])(document.querySelector('.dlg .say'))}, panel ${c.ui.openPanel}, ${JSON.stringify([...(c.input.locks ?? [])])}`); if (c.ui.openPanel) c.ui.close(c.ui.openPanel); for (const k of ['Escape']) dispatchEvent(new KeyboardEvent('keydown', { code: k, key: k, bubbles: true })); run(8); if (!await clear()) break }
    } }
  say(`${n} prompts tried`); return bad + stuck
}, [only, from])
console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).slice(0, 5).join('\n') || 'no errors'); console.log(bad, 'failures'); process.exit(bad ? 1 : 0)
