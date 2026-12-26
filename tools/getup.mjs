/** From every seat the hero gets up and walks off by keys alone, onto a floor, and the view follows. node tools/getup.mjs [part/of] [house] */
import { open } from './lib.mjs'
const [part, of] = (process.argv[2] ?? '0/1').split('/').map(Number), house = process.argv.includes('house'), g = await open({ w: 320, h: 180, q: 'low' })
const r = await g.page.evaluate(async ([part, of, house]) => {
  const G = __game, c = G.ctx, P = c.player, C = c.cam.camera, bad = []; let n = 0, byKey = 0; globalThis.requestAnimationFrame = () => 0; c.renderer.render = () => {}; c.clock.hour = 11
  const shut = () => { if (c.ui.openPanel) c.ui.close(); G.step(.3) }
  if (house) { void c.enter('house', 0, 3, Math.PI); for (let i = 0; i < 90; i++) { G.step(1 / 30); if (i % 15 === 0) await new Promise(r => setTimeout(r, 20)) } shut() }
  const ways = ['forward', 'back', 'left', 'right'], ask = i => { try { return i.prompt() } catch { return null } }, seats = []
  for (const i of c.interactables) { if (i.space !== c.space.id || Math.hypot(i.position.x, i.position.z) > 400) continue; P.teleport(i.position.x + .4, i.position.z + .4, 0); const t = ask(i); if (t && /^(sit|rest|soak|get in|take a seat|perch|lie|swing)/i.test(t)) seats.push([i, t]) }
  for (let k = part; k < seats.length; k += of) { const [i, t] = seats[k]; P.teleport(i.position.x + .4, i.position.z + .4, 0); G.step(.2); try { i.interact() } catch (e) { bad.push(`${t}: ${e.message}`); continue } G.step(2.5); n++
    const at = P.position.clone(), way = ways[k % 4], where = `"${t}" at ${at.toArray().map(v => v.toFixed(1))}`; let far = 0
    c.input.simulate(way, true); G.step(1.6); far = Math.hypot(P.position.x - at.x, P.position.z - at.z); c.input.simulate(way, false)
    if (far < .5) { shut(); for (const k of ['interact', 'cancel']) { c.input.simulate(k, true); G.step(.1); c.input.simulate(k, false); G.step(1); shut(); c.input.simulate(way, true); G.step(1.2); c.input.simulate(way, false); far = Math.max(far, Math.hypot(P.position.x - at.x, P.position.z - at.z)); if (far >= .5) break } if (far >= .5) byKey++ }
    if (far < .5) for (const w of ways) { if (w === way || far >= .5) continue; c.input.simulate(w, true); G.step(1.6); far = Math.max(far, Math.hypot(P.position.x - at.x, P.position.z - at.z)); c.input.simulate(w, false) }
    G.step(.6); const f = c.space.groundAt(P.position.x, P.position.z, P.position.y + .3)
    if (far < .5) bad.push(`${where}: does not get away (${far.toFixed(2)} m), ${P.state}`); if (f === -Infinity || P.position.y < f - .35) bad.push(`${where}: no floor or under it`); if (Math.hypot(C.position.x - P.position.x, C.position.z - P.position.z) > 9) bad.push(`${where}: view left behind`)
    c.ui.closeAll?.(); }
  return [n, bad, byKey] }, [part, of, house])
console.log(r[1].join('\n')); console.log(`${r[0]} seats, ${r[2]} left with a key or by shutting a panel, ${r[1].length} bad`); await g.close(); process.exit(r[1].length ? 1 : 0)
