/* Indoors: the way to every room from every other is pointed at, door by door; a gift is never given by the key that talks on; the letters show five. node tools/indoors.mjs */
import { open } from './lib.mjs'
const g = await open({ w: 1280, h: 720, q: 'low' }), p = g.page; let bad = 0; const ok = (v, n, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x)) }
for (const style of ['fernery', 'stillwater', 'hollow', 'bramble']) {
const r = await p.evaluate(async style => {
  const S = await import('/src/house/styles.ts'); S.applyStyle(style)
  const { ROOMS, owned, roomAt, passages } = await import('/src/house/plan.ts'), { nextDoor } = await import('/src/ui/indoors.ts'), was = [...owned], out = { pairs: 0, lost: [], none: 0 }
  for (const q of ROOMS) if (!['cafe', 'lighthouse', ...(style === 'bramble' ? ['terrace'] /* only the open houses have one */ : [])].includes(q.id)) owned.add(q.id)
  const l = ROOMS.filter(q => owned.has(q.id)), mid = q => ({ x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2 }), H = [[-1.75, 1.55, 'attic', 57.3, 2.3], [-.95, -1.7, 'cellar', -57.7, -2.2]]
  for (const a of l) for (const b of [...l, null]) { if (a === b) continue; out.pairs++; let at = mid(a), k = 0; const to = b && mid(b)
    for (; k < 12; k++) { if (b && roomAt(at.x, at.z) === b) break; const d = nextDoor(at, to); if (!d) { out.lost.push([a.id, b?.id, k]); break } if (!b && Math.hypot(d.x, d.z - 6.2) < .1) break
      // through it: a step beyond, or up and down the stair
      const s = H.find(h => Math.hypot(h[0] - d.x, h[1] - d.z) < .1); if (s && b?.id === s[2]) { at = mid(b); continue } if (Math.abs(d.x) > 30) { at = { x: -.5, z: 0 }; continue }
      const w = passages().find(q => Math.hypot(q.x - d.x, q.z - d.z) < .1), here = roomAt(at.x, at.z), n = [[.4, 0], [-.4, 0], [0, .4], [0, -.4]].map(([x, z]) => ({ x: d.x + x, z: d.z + z })).find(q => roomAt(q.x, q.z) && roomAt(q.x, q.z) !== here); if (!w || !n) { out.lost.push([a.id, b?.id, 'door', d]); break } at = n }
    if (k >= 12) out.lost.push([a.id, b?.id, 'round and round']) }
  owned.clear(); was.forEach(i => owned.add(i)); return out }, style)
ok(r.pairs > 100 && !r.lost.length, `${style}: ${r.pairs} ways from room to room`, r.lost.slice(0, 6))
}
await p.evaluate(async () => { const c = __game.ctx; __game.step(1, .05); if (c.ui.openPanel) c.ui.close(); const { leads } = await import('/src/core/leads.ts'); leads.add({ id: 'zz', title: 'Asleep', status: () => 'open', at: () => ({ x: 6, z: -4, space: 'house' }), steps: () => [{ text: 'Sleep in your bed', done: false, at: { x: 6, z: -4, space: 'house' } }] }); leads.refresh(); leads.follow('zz'); __game.step(1, .05) })
const line = () => p.evaluate(() => ({ t: document.querySelector('.leadline').innerText, arrow: getComputedStyle(document.querySelector('.leadline .far svg')).display !== 'none', pin: document.querySelector('.hud-flame').classList.contains('on') }))
let l = await line(); ok(/At home/.test(l.t) && l.arrow, 'from outside it points home', l)
await p.evaluate(async () => { await __game.ctx.enter('house', -6, 3, 0); __game.step(2, .05); __game.render() }); l = await line(); ok(/In the bedroom, \d+ m/.test(l.t) && l.arrow && l.pin, 'indoors: the room, how far, an arrow and the flame over the door', l); await p.screenshot({ path: '.shots/ind.jpg', type: 'jpeg' })
// giving
const gave = await p.evaluate(async () => { const c = __game.ctx, { pickGrid } = await import('/src/shop/talk.ts'); c.inventory.add('amethyst', 1); window.__g = null; const e = document.createElement('div'); e.append(pickGrid(c, ['amethyst', 'daisy'].filter(i => c.items.has(i)), id => { window.__g = id })); c.ui.open({ id: 'gift', title: 'For Barnaby', element: e, width: 'narrow', side: 'right' }); return true })
await p.waitForTimeout(100); for (let i = 0; i < 5; i++) { await p.keyboard.press('e'); await p.waitForTimeout(350) } ok(gave && await p.evaluate(() => window.__g === null), 'E five times gives nothing away'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('e'); await p.waitForTimeout(80); ok(await p.evaluate(() => window.__g === 'amethyst'), 'chosen with an arrow, E gives it'); await p.evaluate(() => __game.ctx.ui.close())
// five letters
await p.evaluate(async () => { const { leads } = await import('/src/core/leads.ts'); for (let i = 0; i < 12; i++) leads.add({ id: 'l' + i, title: 'Letter ' + i, who: 'Dorrit', letter: 'Hello.', status: () => i % 2 ? 'new' : 'open', at: () => ({ x: 0, z: 0 }) }); leads.refresh(); __ui.journal.open('letters') }); await p.waitForTimeout(500)
const count = () => p.evaluate(() => ({ n: document.querySelectorAll('.post .env:not(.past)').length, now: !!document.querySelector('.post .env .flame'), b: document.querySelector('.post-more')?.textContent })); let n = await count(); ok(n.n === 5 && n.now && /more/.test(n.b), 'five letters, the followed one among them', n); await p.screenshot({ path: '.shots/five.jpg', type: 'jpeg' }); await p.click('.post-more'); await p.waitForTimeout(200); n = await count(); ok(n.n >= 9 && /fewer/.test(n.b), 'and all of them when asked (new ones come one a day)', n)
// a job before a flower
const first = await p.evaluate(async () => { const c = __game.ctx; c.ui.close(); await c.enter('world', 40, 40, 0); const { leads } = await import('/src/core/leads.ts'), { interaction } = await import('/src/core/interact.ts'), P = c.player.position, V = P.constructor, add = (n, dx, priority) => c.interactables.add({ space: 'world', position: new V(P.x + dx, P.y, P.z + .3), radius: 2.5, priority, prompt: () => n, interact() {} }); __game.step(.5, .05)
  add('Pick a flower', .1, .6); add('Lay the plank', 1.3, 0); __game.step(.2, .05); const before = interaction.label, at = { x: P.x + 1.3, z: P.z + .3 }; leads.add({ id: 'plank', title: 'p', status: () => 'open', at: () => at, steps: () => [{ text: 'Lay it', done: false, at }] }); leads.refresh(); __game.step(.2, .05); return [before, interaction.label] }); ok(first[0] === 'Pick a flower' && first[1] === 'Lay the plank', 'a flower gives way to the job', first)
console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).slice(0, 3)); await g.close(); process.exit(bad ? 1 : 0)
