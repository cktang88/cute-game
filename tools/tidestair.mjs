/* The drowned stair, played: node tools/tidestair.mjs [pictures]. Wheel and pins by their prompts, the pillars by the jump key; then the ways one might cheat. */
import { open } from './lib.mjs'
const pics = process.argv.includes('pictures'), { page, close } = await open({ w: pics ? 960 : 160, h: pics ? 540 : 90, q: pics ? 'medium' : 'low', params: process.argv.includes('wide') ? '&wide=all' : '&xp=saltings' })
const run = (f, a) => page.evaluate(f, a), shot = async (n, cam) => { if (!pics) return; await run(c => { const O = window.T.O, y = window.T.y0 - .2; c = [c[0] - 46 + O[0], c[1] + y, c[2] - 417 + O[1], c[3] - 46 + O[0], c[4] + y, c[5] - 417 + O[1]]; __game.setCam(c); __game.step(.3); document.getElementById('ui').style.display = 'none'; __game.render(); __game.render() }, cam); await page.screenshot({ timeout: 90000, path: `.shots/s/${n}.jpg`, type: 'jpeg', quality: 86 }); await run(() => __game.setCam(null)) }
await run(async () => {
  const G = __game, c = G.ctx, P = c.player, sp = c.spaces.world, M = await import('/src/explore/places/saltings.ts'), St = await import('/src/explore/state.ts'); c.clock.hour = 10.5; St.state.tally['sa-moon'] = 0
  const O = [M.SALT.x + M.RING.x, M.SALT.z + M.RING.z], y0 = M.RING.y, TW = Math.PI + .2, pa = i => TW + .1 - (5 - i) * .72 - .62
  const all = () => [...(c.interactables.values?.() ?? c.interactables)], prompt = i => { try { return i.prompt() } catch { return null } }
  const w = window.T = { O, y0, G, P, St, M, TW, pa, press: (re) => { if (/Pin|Wind|moon|Free/.test(re.source)) { P.teleport(O[0] + Math.sin(Math.PI + .7) * 9.3, O[1] + Math.cos(Math.PI + .7) * 9.3, 0); P.position.y = y0 + 2.3; G.step(.1) } const i = all().find(q => re.test(prompt(q) ?? '')); if (!i) return false; i.interact(); return true }, step: async s => { for (let t = 0; t < s; t += .1) { G.step(.1); await new Promise(r => setTimeout(r)) } },
    at: (r, a, y) => { P.teleport(O[0] + Math.sin(a) * r, O[1] + Math.cos(a) * r, a); P.position.y = y0 + y; G.step(.2) },
    hop: (r, a, y) => { const X = O[0] + Math.sin(a) * r, Z = O[1] + Math.cos(a) * r, x0 = P.position.x, z0 = P.position.z, sy = P.position.y; for (const wait of [1, 5, 9, 13]) { P.teleport(x0, z0, 0); P.position.y = sy; const yaw = Math.atan2(X - x0, Z - z0); let near = 0; c.cam.yaw = yaw + Math.PI; for (let k = 0; k < 24; k++) { c.cam.yaw = yaw + Math.PI; G.step(1 / 30) } c.input.simulate('forward', true); for (let k = 0; k < 60; k++) { if (k === wait) c.input.simulate('jump', true); if (k === wait + 14) c.input.simulate('jump', false); G.step(1 / 30); const d = Math.hypot(P.position.x - X, P.position.z - Z); if (d < .45) c.input.simulate('forward', false); if (d < .8 && Math.abs(P.position.y - y0 - y) < .15) { near = 1; break } } c.input.simulate('forward', false); c.input.simulate('jump', false); G.step(.2); if (near) return true } return false } }
})
await run(() => T.at(15, Math.PI + .35, .4)); const out = [], ok = (n, v) => { out.push([n, v]); console.log(v ? 'ok  ' : 'FAIL', n) }
await shot('t0', [46, 7.5, 396, 46, 3.4, 417])
for (let i = 0; i < 6; i++) { ok(`pin ${i + 1}`, await run(i => T.press(new RegExp(`^Pin pillar ${i + 1} `)), i)); await run(async () => await T.step(1.2)); if (i < 5) { ok(`moon ${i + 1}`, await run(() => T.press(/^Wind up/))); await run(async () => await T.step(3.2)) } }
await shot('t1', [31, 8.5, 399, 46, 4, 417]); await shot('t2', [36, 4.6, 402, 47, 4, 416])
ok('six pillars make a stair', await run(() => T.M.stairway.good()))
ok('moon down', await run(() => T.press(/^Let the moon/))); await run(async () => await T.step(5)); await shot('t3', [40, 11, 401, 46, 4, 418])
await run(() => { const a = T.pa(0) - .66; T.at(7.7, a, 1.35) }); ok('stands on the landing', await run(() => Math.abs(T.P.position.y - T.y0 - 1.3) < .2))
for (let i = 0; i < 6; i++) ok(`hop to pillar ${i + 1}`, await run(i => T.hop(4.75, T.pa(i), 1.6 + .6 * i), i))
ok('hop to the door', await run(() => T.hop(2.3, T.TW - .3, 5.75))); ok('touch the disc', await run(async () => { const r = T.press(/^Put a paw/); await T.step(2); return r && T.St.found.has('sign-water') })); await run(async () => await T.step(5)); await shot('t4', [44, 9.4, 405, 46, 5.6, 417])
// ways round it
await run(async () => { T.St.found.delete('sign-water'); for (let i = 0; i < 6; i++) T.St.state.tally['sa-p' + i] = 0; for (let k = 0; k < 7; k++) { T.press(/^Wind up/); await T.step(3.2) } })
await shot('t5', [34, 7.4, 399, 46, 4.4, 417])
await run(async () => { T.at(6.6, T.TW, 4.3); await T.step(1) }); ok('swims at high water', await run(() => T.P.state === 'swim')); await shot('t6', [42, 7, 403, 46, 4.2, 416])
ok('no way from the water on to a pillar', !(await run(() => T.hop(4.75, T.pa(4), 5.8)))); ok('nor to the door', !(await run(async () => { T.at(5, T.TW, 4.3); await T.step(.6); return T.hop(2.3, T.TW, 5.75) })))
ok('the rim holds you out of the ring wall', await run(async () => { T.press(/^Let the moon/); await T.step(5); T.at(9.3, 1.2, 2.3); return Math.abs(T.P.position.y - T.y0 - 2.3) < .2 }))
ok('out of the basin on foot', await run(() => { const a = T.pa(0) - .95 - 7 * .085; T.at(7.7, a, .1); const c = T.G.ctx; let best = -9; for (let k = 0; k < 90; k++) { const p = T.P.position, an = Math.atan2(p.x - T.O[0], p.z - T.O[1]), t = an + .12; c.cam.yaw = Math.atan2(T.O[0] + Math.sin(t) * 7.75 - p.x, T.O[1] + Math.cos(t) * 7.75 - p.z) + Math.PI; c.input.simulate('forward', true); T.G.step(1 / 30); best = Math.max(best, p.y - T.y0) } c.input.simulate('forward', false); return best > 1.1 }))
await close(); process.exit(out.some(o => !o[1]) ? 1 : 0)
