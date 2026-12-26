/* Dorrit's drawer: every letter to every door, wrong ones first, in the real talk; what stays afterwards. With a name also pictures: node src/shop/dev/drawer.mjs [NAME] */
import { open } from '../../../tools/lib.mjs'
import { writeFileSync } from 'node:fs'
const name = process.argv[2], g = await open(name ? { w: 1280, h: 720, q: 'high', scale: 1 } : { w: 320, h: 180, q: 'low' }), p = g.page; p.on('pageerror', e => { console.log('FAIL ' + e.message); process.exitCode = 1 })
const r = await p.evaluate(async name => {
  const G = window.__game, c = G.ctx, X = window.__shop, S = X.S, D = X.drawer, out = [], fail = m => out.push('FAIL ' + m), sleep = ms => new Promise(r => setTimeout(r, ms)), real = c.renderer.render; c.renderer.render = () => {}
  let want = '', took = '', said = [], asked = [], seen = [], opened = ''
  c.ui.dialogue = async (l, ch) => { said.push(...[].concat(l).map(q => q.text)); await sleep(0); if (!ch) return 0; asked.push(...ch); const i = want ? ch.findIndex(q => q.includes(want)) : -1; if (i >= 0) { took = ch[i]; want = ''; return i } const bye = ch.findIndex(q => /I will let you|I should be going|See you about/.test(q)); return bye < 0 ? 0 : bye }
  const talk = async (id, w = '', twice = false) => { const b = X.bodies.find(b => b.v.id === id); b.busy = null; b.inside = false; want = w; took = ''; said = []; asked = []; c.player.teleport(b.pos.x + 1.3, b.pos.z, 0); for (let i = 0; i < 60 && !b.rig; i++) G.step(0.2); let over = false; X.converse(c, b).then(() => over = true, e => { over = true; fail(id + ' ' + e.message) })
    for (let i = 0; i < 700 && !over; i++) { if (c.ui.openPanel) { opened = c.ui.openPanel; seen.push(opened); await sleep(5); c.ui.close(opened) } G.step(0.1); await sleep(4) } if (!over) fail(id + ' never ends'); if (w && !took && twice) return talk(id, w) /* a scene of their own came first */; if (w && !took) fail(`${id} is not asked "${w}": ${asked.join(' / ')}`) }
  for (const b of X.bodies) S.people[b.v.id] = { f: 1, seen: [], story: 0, storyDay: 0, bought: [], gifts: [], flags: [], lastTalk: -9, met: true, metDay: 1 }
  S.did.push('hail'); c.clock.day = 9; c.clock.hour = 11; await c.enter('world', 84, 104); G.step(1)
  await talk('dorrit'); if (asked.some(a => /deliver one/.test(a))) fail('the drawer is open before her story')
  S.people.dorrit.story = 1; const ids = X.bodies.map(b => b.v.id)
  for (const [i, s] of D.STRAYS.entries()) {
    if (i) await talk('dorrit', 'I found out'); else await talk('dorrit', 'Could I try')
    if (D.held()?.id !== s.id || c.inventory.count('stray-' + s.id) !== 1) { fail(s.id + ' is not with you'); break } if (!seen.includes('drawer')) fail('it is not shown'); seen = []
    for (const w of ids) if (w !== s.to && w !== 'dorrit') { if (!s.wrong[w]) fail(`${s.id}: nothing from ${w}`); await talk(w, 'Could this letter', true); if (!said.includes(s.wrong[w].at(-1).replace(/^\w+\|/, ''))) fail(`${s.id}: ${w} does not answer`); if (D.held()?.id !== s.id) fail(w + ' took it') }
    if (s.wrong[s.to]) fail(s.id + ': a wrong answer from the right one'); await talk('dorrit', 'I cannot find')
    if (D.things.get(s.id).visible) fail(s.id + ' shows too early'); await talk(s.to, 'Could this letter'); if (!seen.includes('drawer-letter')) fail(s.id + ' was not read'); if (D.held() || c.inventory.count('stray-' + s.id)) fail(s.id + ' is still with you'); if (!D.things.get(s.id).visible) fail(s.id + ' leaves nothing')
    c.clock.day += 1; S.people[s.to].story = 0; for (let k = 0; k < 3 && !S.did.includes(`dr-${s.id}-later`); k++) await talk(s.to); if (!S.did.includes(`dr-${s.id}-later`)) fail(s.id + ': nothing afterwards'); c.clock.hour = 11; out.push(`${s.id} to ${s.to}`)
  }
  await talk('dorrit', 'I found out'); await talk('dorrit'); if (asked.some(a => /drawer|I found out|deliver/.test(a))) fail('she still offers one'); if ([...c.interactables].filter(q => q.prompt?.() === 'Take one').length !== 1) fail('no shortbread')
  c.renderer.render = real; if (name) document.querySelectorAll('.shop-hush').forEach(e => e.classList.remove('shop-hush')); return out
}, name)
for (const l of r) { console.log(l); if (l.startsWith('FAIL')) process.exitCode = 1 }
if (name) {
  const shot = async (l, f, a) => { await p.evaluate(f, a); await p.waitForTimeout(500); await p.screenshot({ path: `.shots/${name}-${l}.jpg`, type: 'jpeg', quality: 88 }) }
  for (const id of ['light', 'wall', 'goose', 'dish', 'seat', 'hat']) { await shot(id + '-front', id => { const X = window.__shop.drawer, c = window.__game.ctx; c.ui.close(); X.look(c, X.STRAYS.find(s => s.id === id)) }, id); await shot(id + '-back', () => document.querySelector('.dr-do .btn').click()) }
  await p.evaluate(() => window.__game.ctx.ui.close())
  for (const [l, id, d, up, h, dx = 0] of [['wall-t', 'wall', -2.6, 1.3, 11], ['stool-t', 'dish', 2, 1.3, 11, 0.4], ['seat-t', 'seat', 2.2, 1.2, 11, 0.3], ['hat-t', 'hat', 2.4, 1.5, 11, 0.4], ['farm-day', 'light', 17, 5, 11, 5], ['farm-night', 'light', 17, 5, 22, 5]]) await shot(l, ([id, d, up, h, dx]) => { const G = window.__game, c = G.ctx, t = window.__shop.drawer.things.get(id), y = t.rotation.y, s = Math.sin(y), k = Math.cos(y); c.clock.hour = h; c.player.teleport(t.position.x + s * d * 2 + 3, t.position.z + k * d * 2 + 3, 0); G.step(0.6); G.setCam([t.position.x + s * d + k * dx, t.position.y + up, t.position.z + k * d - s * dx, t.position.x, t.position.y + (id === 'light' ? 2.5 : 0.6), t.position.z]); G.step(0.1); G.render() }, [id, d, up, h, dx])
  for (const [l, h] of [['pier-night', 21.7], ['pier-day', 12]]) await shot(l, h => { const G = window.__game, c = G.ctx, f = window.__shop.drawer.FAR; c.clock.hour = h; c.player.teleport(43, -19, 1); G.step(0.6); const y = c.space.groundAt(43, -19) + 1.7; G.setCam([43, y, -19, f.x, y + 8, f.z]); G.step(0.1); G.render() }, h)
}
for (const l of g.logs.filter(l => /pageerror|^error/.test(l)).slice(0, 4)) console.log('LOG ' + l.slice(0, 200)); await g.close(); process.exit()
