/* Do the bell frogs do what they promise? node tools/frogs.mjs */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' })
const out = await g.page.evaluate(async () => {
  const G = __game, c = G.ctx, P = c.player, out = [], say = (ok, t) => out.push((ok ? 'ok   ' : 'FAIL ') + t); c.renderer.render = () => {}; globalThis.requestAnimationFrame = () => 0
  const { createFrogs } = await import('/src/critters/creatures/index.ts'), played = [], play = c.audio.play; c.audio.play = (s, o) => { if (s === 'bell') played.push(o.pitch); return play(s, o) }
  c.clock.hour = 20; await c.enter('world', 0, 40, 0); G.step(1); const X = 0, Z = 40, seats = [-2, -1, 0, 1, 2].map(i => ({ x: X + i, z: Z })), f = createFrogs(c, { seats, notes: [7, 0, 16, 4, 12], awake: () => 1 }), step = s => { for (let t = 0; t < s; t += 1 / 30) { G.step(1 / 30); f.update(1 / 30) } }
  let tuned = 0; c.events.on('frogs-in-tune', () => tuned++); const order = () => seats.map((_, i) => f.frogs.find(q => q.seat === i)?.note), stand = i => { P.teleport(X + i - 2, Z + 0.8, Math.PI); step(0.2) }, use = i => { stand(i); const p = f.seats[i].use.prompt(); f.seats[i].use.interact(); step(0.9); return p }
  stand(2); played.length = 0; f.sing(); let most = 0, both = 0; for (let i = 0; i < 130; i++) { step(1 / 30); most = Math.max(most, ...f.frogs.map(q => q.sac)); both = Math.max(both, f.frogs.filter(q => q.sac > 0.6).length) }
  say(played.length === 5 && played.every((p, i) => Math.abs(p - 2 ** ((order()[i] + 12) / 12)) < 1e-6), 'they sing in the order they sit: ' + order()); say(most > 0.9 && both <= 2, `one throat full at a time (${both}), as full as ${most.toFixed(2)}`); say(tuned === 0, 'out of tune, and nobody says otherwise')
  /* put them right by hand, swapping */ const want = [0, 4, 7, 12, 16], said = []; let moves = 0
  for (let i = 0; i < 5; i++) if (order()[i] !== want[i]) { const j = order().indexOf(want[i]); said.push(use(j)); say(f.held?.note === want[i], `carries ${want[i]}`); const h = f.held, L = P.look.size; say(Math.abs(Math.hypot(h.x - P.position.x, h.z - P.position.z) - 0.32 * L) < 0.12 && h.y > P.position.y + 0.15, `in the arms, ${(h.y - P.position.y).toFixed(2)} m up`); said.push(use(i)); if (f.held) said.push(use(j)); moves++ }
  say(order().join() === want.join(), `put in order in ${moves} moves: ${[...new Set(said)].join(' / ')}`); say(!f.held && !P.rig.arms, 'both paws free again')
  for (let i = 0; i < 40 && !tuned; i++) step(0.5); say(tuned === 1 && f.tuned, 'they sing it, and say it is right: ' + tuned)
  /* a hop never goes through the ground; planted ones stay */ let low = 9; for (let i = 0; i < 30; i++) { step(1 / 30); for (const q of f.frogs) low = Math.min(low, q.y - f.seats[q.seat].base) } say(low > -0.03, `none below its pad (${low.toFixed(3)})`)
  f.sing(); step(0.6); P.velocity.set(6, 0, 0); f.update(1 / 30); say(f.frogs.some(q => q.shy > 0 && q.song === 0), 'silent when somebody runs by'); step(3); say(f.frogs.every(q => q.shy === 0), 'and over it soon')
  use(0); P.teleport(X + 40, Z + 40, 0); step(0.3); say(!f.held && f.frogs.every(q => q.seat >= 0), 'carried off too far: it is home again')
  let tris = 0; f.group.traverse(o => { if (o.isInstancedMesh) tris += Math.min(o.geometry.drawRange.count, o.geometry.index.count) / 3 * o.count /* the coarse copy for far away hangs on behind */ }); say(tris < 40000, `${tris} triangles for five and their pads`)
  const t0 = performance.now(); for (let i = 0; i < 2000; i++) f.update(1 / 60); out.push(`     ${((performance.now() - t0) / 2000).toFixed(3)} ms a frame`); const n = c.interactables.size; f.dispose(); say(c.interactables.size === n - 5, 'nothing left behind'); return out })
console.log(out.join('\n')); await g.close(); process.exit(out.some(s => s.startsWith('FAIL')) ? 1 : 0)
