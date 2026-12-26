/* Somebody careless at the house: real keys, real mouse, any order, and after every single thing the books are checked:
   nothing lost, nothing doubled, nothing free, nothing in mid air, always a way out.
   node src/house/dev/bugs.mjs [seed 1] [actions 250] [frames a second 20] [width 960] [height 600] */
import { open } from '../../../tools/lib.mjs'
const [seed = 1, N = 250, fps = 20, w = 960, h = 600] = process.argv.slice(2).map(Number)
const G = await open({ w, h, q: 'low' }), { page: P, logs } = G, E = (f, a) => P.evaluate(f, a)
let s = seed * 7919 % 2147483647; const R = () => (s = s * 16807 % 2147483647) / 2147483647, pick = l => l[R() * l.length | 0]
const tools = () => {
  globalThis.__nochoose = 1; const c = __game.ctx, H = __house; c.items.icon = () => 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; /* the prints take most of the time without a graphics card */ const home = H.home, price = id => H.FURN.get(id)?.price ?? 0
  globalThis.T = { step: async (n, dt) => { for (let i = 0; i < n; i++) { __game.step(dt * .999, dt); if (i % 8 === 7) await new Promise(r => setTimeout(r)) } },
    /** What there is in the world, counted by number: [worth in petals, finds, pieces]. */
    books() { const seen = new Set(), n = {}, has = { petals: c.inventory.petals, things: 0, finds: 0, worth: 0 }, hand = __deco.carry, count = p => { if (seen.has(p.u) || hand && !hand.from && hand.p.u === p.u) return; seen.add(p.u); has.things++; has.worth += price(p.id); n[p.id] = (n[p.id] ?? 0) + 1; for (const [id] of p.fill ?? []) { has.finds++; n[id] = (n[id] ?? 0) + 1 } }
      for (const p of home.items) count(p); for (const k of Object.values(home.sets)) for (const p of k.items) count(p); for (const i of c.inventory.all()) { n[i.id] = (n[i.id] ?? 0) + i.n; if (H.FURN.has(i.id)) { has.things += i.n; has.worth += i.n * price(i.id) } else has.finds += i.n } return { ...has, n, known: home.known.length, rooms: [...home.shells.keys()].length } },
    faults() { const o = [], us = new Map(); for (const p of home.items) { if (us.has(p.u)) o.push(`two pieces with one number: ${p.id}, ${us.get(p.u)}`); us.set(p.u, p.id) } for (const p of home.items) { if (p.p && !us.has(p.p)) o.push(`${p.id} stands on nothing`); if (![p.x, p.y, p.z, p.r].every(Number.isFinite)) o.push(`${p.id} is nowhere`) }
      if (!__deco.carry) { for (const u of home.lifted) if (!globalThis.T.falling) o.push(`${us.get(u) ?? u} still counts as lifted`) }
      const P = c.player.position; if (![P.x, P.y, P.z].every(Number.isFinite)) o.push('the player is nowhere'); if (P.y < -1.5 && c.space.id === 'house') o.push('the player fell through the floor'); if (H.decor.on && c.space.id !== 'house') o.push('decorating outdoors'); return o } }
}
const boot = async () => { await P.waitForFunction('window.__ready===true', null, { timeout: 120000 }); await E(tools) }
await boot()
await E(async () => { const c = __game.ctx, H = __house; H.home.chosen = true; c.clock.hour = 12; document.documentElement.classList.remove('at-title'); await c.enter('house', -6, 3, 0); H.showcase(); for (const id of ['fernery', 'stillwater', 'hollow', 'bramble']) await H.move(id, id === 'stillwater' ? 'house' : 'bring'); c.inventory.petals = 2000; for (const [id, n] of [['daisy', 6], ['fish-perch', 3], ['fish-minnow', 3], ['apple', 4], ['full-moonbell', 1]]) c.inventory.add(id, n); await T.step(20, .05) })
const cost = {}; let base = await E(() => T.books()), bad = 0, trail = []; const say = (t, x) => { bad++; console.log(`FAULT ${t}\n   after ${trail.slice(-9).join(' > ')}${x ? '\n   ' + x : ''}`) }
const KEYS = ['b', 'b', 'Escape', 'Escape', 'm', 'Tab', 'Tab', 'Enter', 'Enter', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'q', 'e', 'r', 'x', 'f', 'n', 'c', 'h', 'p', 't', 'i', 'j', 'Space', 'Control+z', 'Control+z', 'Control+Shift+z', 'PageUp', 'Shift+Tab', 'Delete']
const NO = /new game|start over|reset|forget|delete|clear|developer|import|export|defaults|sell|quality|title|^eat|put down|^give|plant|^drink|leave|reload|developer/i
const acts = {
  key: async () => { const k = pick(KEYS), n = R() < .2 ? 4 : 1; trail.push(k + (n > 1 ? 'x4' : '')); for (let i = 0; i < n; i++) await P.keyboard.press(k) },
  hold: async () => { const k = pick(['w', 'a', 's', 'd', 'ArrowUp', 'ArrowLeft']); trail.push('hold ' + k); await P.keyboard.down(k); await E(([n, d]) => T.step(n, d), [fps, 1 / fps]); await P.keyboard.up(k) },
  click: async () => { const x = R() * w | 0, y = R() * h | 0, b = R() < .85 ? 'left' : 'right'; trail.push(`${b} click ${x},${y}`); await P.mouse.move(x, y); await P.mouse.click(x, y, { button: b }) },
  drag: async () => { const a = [R() * w, R() * h * .7], b = [R() * w, R() * h * .7]; trail.push('drag'); await P.mouse.move(...a); await P.mouse.down(); await P.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); await E(([n, d]) => T.step(n, d), [3, 1 / fps]); if (R() < .15) { trail.push('Escape in the drag'); await P.keyboard.press('Escape') } if (R() < .1) { trail.push('B in the drag'); await P.keyboard.press('b') } await P.mouse.move(...b); await P.mouse.up() },
  wheel: async () => { trail.push('wheel'); await P.mouse.move(R() * w, R() * h * .6); await P.mouse.wheel(0, (R() - .5) * 800) },
  ware: async () => { const t = await E(r => { const l = [...document.querySelectorAll('.house-ware, .house-swatch')]; if (!l.length) return ''; const b = l[r * l.length | 0]; b.scrollIntoView({ inline: 'center' }); b.click(); return b.textContent.slice(0, 24) }, R()); if (t) { trail.push('take ' + t); if (R() < .7) { const x = w * (.25 + R() * .5), y = h * (.25 + R() * .35); await P.mouse.move(x, y); await P.mouse.move(x + 4, y + 3); await E(([n, d]) => T.step(n, d), [3, 1 / fps]); if (R() < .8) await P.mouse.click(x, y); trail.push('put it there') } } },
  button: async () => { const t = await E(([r, no]) => { const N = new RegExp(no, 'i'), l = [...document.querySelectorAll('.house-deco button, .panel:not(.out) button')].filter(b => b.offsetParent && !b.disabled && !N.test(b.textContent + b.title) && !b.matches('.house-ware,.house-swatch')); if (!l.length) return ''; const b = l[r * l.length | 0]; b.click(); return b.textContent.trim().slice(0, 24) || b.title }, [R(), NO.source]); if (t) trail.push('[' + t + ']') },
  act: async () => { const t = await E(async r => { const c = __game.ctx; if (c.space.id !== 'house' || c.input.locked || c.ui.openPanel) return ''; const l = [...c.interactables].filter(i => i.space === 'house' && Math.abs(i.position.x) < 20 && Number.isFinite(c.space.groundAt(i.position.x + .3, i.position.z + .3)) && !/outside|jeweller|bench|post|letter/i.test(i.prompt?.() ?? 'outside')); if (!l.length) return ''; const i = l[r * l.length | 0]; c.player.teleport(i.position.x + .3, i.position.z + .3, 0); __game.step(.05); return i.prompt?.() ?? '' }, R()); if (t) { trail.push('E ' + t); await P.keyboard.press('e') } },
  fill: async () => { const t = await E(async r => { const c = __game.ctx, H = __house; if (H.decor.on || c.input.locked || c.ui.openPanel || c.space.id !== 'house') return ''; const l = H.home.items.filter(p => H.FURN.get(p.id).hold); if (!l.length) return ''; const p = l[r * l.length | 0]; const at = [[.3, .5], [-.3, .5], [.3, -.5], [-.3, -.5], [.6, 0], [-.6, 0]].map(([a, b]) => [p.x + a, p.z + b]).find(([x, z]) => Number.isFinite(c.space.groundAt(x, z))); if (!at) return ''; c.player.teleport(at[0], at[1], 0); (await import('/src/house/use.ts')).arrange(p); return p.id }, R()); if (t) { trail.push('arrange ' + t); for (let i = 0; i < 4; i++) await E(r => { const l = [...document.querySelectorAll('.panel:not(.out) button.cell')]; if (l.length) l[r * l.length | 0].click() }, R()) } },
  move: async () => { const id = pick(['bramble', 'fernery', 'stillwater', 'hollow']), wait = R() < .6; trail.push(`move to ${id}${wait ? '' : ', without waiting'}`); await E(([id, wait]) => { const m = __house.move(id, 'bring'); m?.catch?.(e => console.error('move', e)); return wait ? m : 0 }, [id, wait]) },
  door: async () => { trail.push('out and in'); await E(async () => { const c = __game.ctx; if (c.input.locked && !__house.decor.on) return; await c.enter('world', -8, 70, 0); await T.step(4, .05); await c.enter('house', -6, 3, 0) }) },
  hour: async () => { trail.push('hour'); await E(r => { __game.ctx.clock.hour = r * 24 }, R()) },
  size: async () => { const big = R() < .5; trail.push('resize'); await P.setViewportSize(big ? { width: w, height: h } : { width: h, height: w }) },
  reload: async () => { trail.push('RELOAD'); await P.goto(P.url().replace('&fresh=1', '')); await boot(); await E(async () => { const c = __game.ctx; document.documentElement.classList.remove('at-title'); await c.enter('house', -6, 3, 0); await T.step(6, .05) }) },
}
const W = { key: 32, hold: 5, click: 14, drag: 9, wheel: 2, ware: 14, button: 9, act: 7, fill: 4, move: 3, door: 1.5, hour: 1, size: .7, reload: 1 }, sum = Object.values(W).reduce((a, b) => a + b)
for (let i = 0; i < N; i++) {
  let r = R() * sum, k; for (k in W) if ((r -= W[k]) < 0) break
  const t0 = performance.now(); try { await acts[k]() } catch (e) { say(`${k} threw`, String(e.message).slice(0, 300)); await P.waitForTimeout(500) }
  await E(([n, d]) => T.step(n, d), [2 + (R() * 12 | 0), 1 / fps]); await E(() => { T.falling = 1 }); const [f, b] = await E(() => [T.faults(), T.books()])
  for (const x of f) say(x)
  if (b.known !== base.known || b.rooms !== base.rooms) base = b
  const t = cost[k] ??= [0, 0]; t[0]++; t[1] += performance.now() - t0; const d = []; for (const id of new Set([...Object.keys(b.n), ...Object.keys(base.n)])) { const q = (b.n[id] ?? 0) - (base.n[id] ?? 0); if (q) d.push(`${id} ${q > 0 ? '+' : ''}${q}`) }
  if (b.finds !== base.finds) { say(`finds ${base.finds} -> ${b.finds}`, d.join(', ')); base = b }
  else if (b.worth + b.petals !== base.worth + base.petals) { say(`worth ${base.worth + base.petals} -> ${b.worth + b.petals}, petals ${base.petals} -> ${b.petals}, pieces ${base.things} -> ${b.things}`, d.join(', ')); base = b } else base = b
  if (i % 25 === 24) { // is there always a way out, and can one walk
    for (let j = 0; j < 7; j++) { const z = await E(() => { const c = __game.ctx; return !!(c.ui.openPanel || __house.decor.on || c.input.locked) }); if (!z) break; await P.keyboard.press('Escape'); await P.waitForTimeout(90); await E(() => T.step(12, .05)) }
    const z = await E(async () => { const c = __game.ctx; T.falling = 0; if (c.space.id !== 'house') await c.enter('house', -6, 3, 0); await T.step(30, .05); return { panel: c.ui.openPanel, locked: c.input.locked, decor: __house.decor.on, lifted: __house.home.lifted.size, seen: c.player.object.visible, wrong: __house.home.items.filter(p => __house.why(p)).map(p => p.id + ': ' + __house.why(p)) } })
    if (z.locked && z.panel !== 'pause' || z.decor || z.lifted || !z.seen) { say('no way out', JSON.stringify(z)); await acts.reload(); base = await E(() => T.books()) } else if (z.panel) { await P.keyboard.press('Escape'); await E(() => T.step(6, .05)) }
    if (process.env.WHY && z.wrong.length) console.log('   does not fit:', z.wrong.slice(0, 5).join(' | '))
    trail.push('| all closed'); if (process.env.WHY) console.log(`${i + 1} done, ${bad} faults, ${(performance.now() / 1000).toFixed(0)} s, ms each: ${Object.entries(cost).map(([k, c]) => k + ' ' + (c[1] / c[0] | 0)).join(', ')}`)
  }
}
for (const l of [...new Set(logs.filter(l => /^(error|pageerror)/.test(l) && !/GL Driver|favicon/.test(l)))].slice(0, 8)) say('console: ' + l.slice(0, 260))
console.log(`seed ${seed}, ${N} things done at ${fps} frames: ${bad} faults`); await G.close(); process.exit(bad ? 1 : 0)
