/* The Tide Mirror, played: node tools/tidemirror.mjs [wide: on world's own ground instead of the bench]. Panes, sand, a jewel of one's own, three turns, the sea; each thing used from where one can stand. */
import { open } from './lib.mjs'
const { page, close } = await open({ w: 160, h: 90, q: 'low', params: process.argv.includes('wide') ? '&wide' : '&xp=saltings' }), run = (f, a) => page.evaluate(f, a), out = [], ok = (n, v) => { out.push(v); console.log(v ? 'ok  ' : 'FAIL', n) }
await run(async () => {
  const G = __game, c = G.ctx, M = await import('/src/explore/places/saltings.ts'), St = await import('/src/explore/state.ts'); c.clock.hour = 10.5
  const all = () => [...(c.interactables.values?.() ?? c.interactables)], pr = i => { try { return i.prompt() } catch { return null } }
  window.T = { G, c, M, St, step: async s => { for (let t = 0; t < s; t += .1) { G.step(.1); await new Promise(r => setTimeout(r)) } },
    // goes and stands by it, a hand's reach away on whatever side one can stand, then uses it
    use: async re => { const i = all().find(q => re.test(pr(q) ?? '')); if (!i) return 'no prompt'; const p = i.position, P = c.player; let stood = false; for (let a = 0; a < 16 && !stood; a++) { const d = i.radius * .75, x = p.x + Math.sin(a * .3927) * d, z = p.z + Math.cos(a * .3927) * d; P.teleport(x, z, Math.atan2(p.x - x, p.z - z)); P.position.y = c.spaces.world.groundAt(x, z, p.y + .3); G.step(.2); const q = P.position; stood = Math.hypot(q.x - p.x, q.z - p.z) < i.radius && Math.abs(q.y - p.y) < 1.6 && re.test(pr(i) ?? '') } if (!stood) return 'cannot stand there'; i.interact(); await window.T.step(3); return true } }
})
const go = async (n, re) => { const v = await run(([s]) => T.use(new RegExp(s)), [re]); ok(v === true ? n : `${n}: ${v}`, v === true) }
await go('the ring is empty, and says what it wants', '^Look into the empty'); await go('dig 1', '^Dig the wheel'); await go('dig 2', '^Dig the wheel'); await go('dig 3', '^Dig the wheel')
await go('the wheel gives an inch', '^Turn the great mirror'); ok('and nothing has turned', await run(() => !T.St.state.tally['mi-turn']))
for (let i = 0; i < 4; i++) await go(`pane ${i + 1}`, '^Pick up the silver pane'); for (let i = 0; i < 4; i++) await go(`hand up ${i + 1}`, '^Hand the mirror')
await run(() => { T.c.inventory.add('jw_ring_silver_moonstone_plain_1', 1); T.c.inventory.add('jw_ring_silver_amber_plain_1', 1) }); await go('open the wheel of jewels', '^Look into the empty')
ok('only the piece that fits is offered', await run(() => document.querySelectorAll('.gw-ring > *').length === 1)); await run(async () => { const e = document.querySelector('.gw-ring > *'); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click(); await T.step(1.5) })
ok('the jewel is in the heart, and out of the bag', await run(() => T.St.state.gems.tide === 'jw_ring_silver_moonstone_plain_1' && !T.c.inventory.all().some(i => i.id === 'jw_ring_silver_moonstone_plain_1')))
const low = await run(() => T.M.tide(T.c)); for (let i = 0; i < 3; i++) await go(`turn ${i + 1}`, '^Turn the great mirror'); await run(() => T.step(13)); ok('awake', await run(() => T.St.found.has('work-tide'))); const high = await run(() => T.M.tide(T.c)); ok(`the sea came in, from ${low.toFixed(2)} to ${high.toFixed(2)}`, high > low + .8)
await go('send it out', '^Send the sea out'); await run(() => T.step(16)); ok('it goes', await run(h => T.M.tide(T.c) < h - .8, high)); await go('call it in', '^Call the sea in'); await go('let it be', '^Let the sea go')
const saved = await run(() => { const s = T.c.save; s.write?.(); return JSON.stringify(localStorage).includes('jw_ring_silver_moonstone_plain_1') }); console.log('note: jewel in the save:', saved)
await close(); process.exit(out.some(v => !v) ? 1 : 0)
