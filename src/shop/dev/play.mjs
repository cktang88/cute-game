/* Plays the shop without drawing: node src/shop/dev/play.mjs [opening|routine|talk|wants|designs|name|ansel|purse]  (no argument: all, side by side) */
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const part = process.argv[2]
if (!part) { const c = await Promise.all(['opening', 'routine', 'talk', 'wants', 'designs', 'name', 'ansel', 'purse'].map(p => new Promise(r => { const k = spawn('node', [fileURLToPath(import.meta.url), p], { stdio: 'inherit' }); k.on('exit', r) }))); process.exit(c.some(Boolean) ? 1 : 0) }
const { open } = await import('../../../tools/lib.mjs')
const g = await open({ w: 320, h: 180, q: 'low' })
const r = await g.page.evaluate(async part => {
  const G = window.__game, c = G.ctx, X = window.__shop, S = X.S, out = [], fail = m => out.push('FAIL ' + m), sleep = ms => new Promise(r => setTimeout(r, ms)), petals = () => c.inventory.petals
  c.renderer.render = () => {} // sky and grass draw once a step; thousands of steps would queue up behind the software renderer
  // answers every dialogue at once, remembering what was said
  const said = []; c.ui.dialogue = async (l, ch) => { l.forEach(x => said.push(x.text)); if (ch) said.push(...ch); return ch ? pick(ch) : 0 }; let pick = () => 0
  if (part === 'opening') {
    c.player.teleport(-5.4, 74); G.step(0.5); const box = [...c.interactables].find(i => i.prompt() === 'Read the letter'); if (!box) fail('no letter'); else { box.interact(); c.ui.close(); await sleep(600) }
    if (!c.inventory.count('quartz') || S.opening !== 1) fail('no stone in the box'); if (c.ui.openPanel !== 'bench') fail('bench did not open: ' + c.ui.openPanel); c.ui.close()
    const id = 'jw_ring_grass_quartz_plain_1'; c.inventory.add(id); c.events.emit('craft', { id }); if (S.opening !== 2) fail('first jewel not noticed')
    c.player.teleport(92, 101); S.stock[2] = { id, price: 60 }; X.dress(c); const a = petals(); let t = 0; while (S.opening < 3 && t < 60) { G.step(1); t++ } if (S.opening < 3) fail('first sale never came'); G.step(2); out.push(`first sale after ${t}s, petals ${a} -> ${petals()}, worn by ${Object.entries(S.people).filter(([, p]) => p.wearing).map(([k]) => k)}`)
    // a busy hour with many things and odd prices
    ;['jw_pendant_silver_amethyst_leaf_1', 'apple', 'jw_ring_silver_moonstone_plain_2', 'lavender', 'jw_bracelet_gold_emerald_leaf_1'].forEach((id, i) => { S.stock[i] = { id, price: Math.round(c.items.get(id).value * (0.9 + i * 0.12)) } }); X.dress(c); const n = S.sold; G.step(240); out.push(`sold ${S.sold - n} of 5 in four minutes`); if (S.sold - n < 2) fail('too quiet')
    // honesty box
    S.stock.fill(null); for (let i = 0; i < 6; i++) S.stock[i] = { id: 'pear', price: 9 }; X.dress(c); c.player.teleport(-8, 76); c.clock.hour = 9; for (let i = 0; i < 24; i++) { c.clock.hour = (c.clock.hour + 1) % 24; if (c.clock.hour < 1) c.clock.day++; G.step(0.1) } out.push(`honesty box ${S.till}: ${S.tillLog[0] ?? 'empty'}`)
    c.save.write()
  }
  if (part === 'routine') {
    const far = {}, stuck = []; c.player.teleport(92, 106); c.clock.hour = 5.5
    for (let k = 0; k < 95; k++) { G.step(10, 1 / 15); for (const b of X.bodies) { if (![b.pos.x, b.pos.y, b.pos.z].every(Number.isFinite)) fail('NaN ' + b.v.id); if (b.stuck > 3) stuck.push(b.v.id + '@' + b.pos.x.toFixed() + ',' + b.pos.z.toFixed()); if (!b.there && !b.busy) (far[b.v.id] ??= []).push(1); if (b.there && !b.inside && c.spaces.world.waterAt(b.pos.x, b.pos.z) > b.pos.y + 0.1) stuck.push(b.v.id + ' in water at ' + b.stop.at) } }
    out.push('walking share ' + Object.entries(far).map(([k, v]) => `${k} ${(v.length / 95 * 100).toFixed()}%`).join(' '), 'hour ' + c.clock.hour.toFixed(1), 'trouble ' + ([...new Set(stuck)].join(' ') || 'none'))
    for (const b of X.bodies) for (const s of b.v.day) if (s.do !== 'home') { X.place(b, s); const d = c.spaces.world, p = b.pos.clone(); let hit = 0; for (const o of d.colliders) { if (p.y > (o.y1 ?? 1e9) - 0.1 || p.y + 0.8 < (o.y0 ?? -1e9)) continue; const q = Math.cos(o.yaw ?? 0), w = Math.sin(o.yaw ?? 0), x = p.x - o.x, z = p.z - o.z; if (o.kind === 'circle' ? Math.hypot(x, z) < o.r + 0.1 : Math.abs(x * q - z * w) < o.hx + 0.1 && Math.abs(x * w + z * q) < o.hz + 0.1) hit++ } if (hit && !b.dest.seat) out.push(`inside something: ${b.v.id} ${s.at}`); if (d.waterAt(p.x, p.z) > p.y + 0.05) out.push(`wet: ${b.v.id} ${s.at}`) }
  }
  if (part === 'talk') {
    c.player.teleport(92, 106); G.step(4); S.poi.push('arches', 'blossom', 'falls', 'greattree', 'grotto', 'lavender', 'log', 'mushrooms', 'overlook', 'pier', 'springs', 'stones', 'windmill'); pick = ch => { const i = ch.findIndex(x => /everything else|Go on/.test(x)); return i >= 0 ? i : ch.length - 1 }
    const makeRig = b => { b.rig ??= c.makeCritter(b.v.look) }; for (const b of X.bodies) { makeRig(b); b.inside = false }
    // twenty-six days, three visits a day at different hours, a sale and a new place now and then
    const heard = {}, d0 = c.clock.day; let steps = 0, who = '', soon = 9999, ordinary = 0; S.stock.fill(null); S.sold = 9; S.made = 3;
    for (let day = 0; day < 26; day++) { const doneToday = {}; for (const hour of [[6.5, 12, 18.5], [9, 15, 22], [10, 16.5, 0.5]][day % 3]) {
      c.clock.day = d0 + day; c.clock.hour = hour; if (day % 2) S.lastSale = { id: day % 4 > 1 ? 'pear' : 'jw_ring_silver_moonstone_plain_1', buyer: ['Tilly', 'Wick', 'Isolde'][day % 3], day: d0 + day }; if (!(day % 3)) S.lastPoi = { id: S.poi[day % S.poi.length], day: d0 + day }
      for (const b of X.bodies) {
        const p = S.people[b.v.id], was = [p?.story ?? 0, p?.seen.length ?? 0], met = p?.met, n = said.length; b.stop = [...b.v.day].reverse().find(s => s.h <= hour) ?? b.v.day[0]; c.player.teleport(b.pos.x + 1.3, b.pos.z); await X.converse(c, b); c.ui.close()
        const q = S.people[b.v.id], ds = q.story - was[0], dt = q.seen.length - was[1]; if (!met && (ds || dt)) fail(`${b.v.id} tells ${ds ? 'a story' : 'news'} at first meeting`); if (q.metDay === d0 + day && ds) fail(`${b.v.id} confides on the first day`)
        doneToday[b.v.id] = (doneToday[b.v.id] ?? 0) + ds; steps += ds; if (doneToday[b.v.id] > 1) fail(`${b.v.id} two steps in a day`); if (new Set(q.seen).size !== q.seen.length) fail(`${b.v.id} repeats`)
        if (met && !ds && !dt) { const l = said[n], h = heard[b.v.id] ??= []; ordinary++; const k = h.lastIndexOf(l); if (k >= 0 && h.length - k < soon) { soon = h.length - k; who = b.v.id + ': ' + l } h.push(l) }
      } } if (day === 4 || day === 9) out.push(`day ${day + 1}: story steps ${steps}, friendship ${X.bodies.map(b => S.people[b.v.id].f.toFixed()).join(' ')}`) }
    out.push(`idle lines ${ordinary}, soonest one came round again after ${soon} others (${who})`); if (soon < 12) fail('idle lines come round too soon')
    for (const b of X.bodies) { const first = t => { try { const s = typeof t.say === 'function' ? null : t.say[0].replace(/^\w+\|/, ''); return s } catch { return null } }; for (const t of [...b.v.talks, ...b.v.story]) { const l = first(t); if (l && l.length > 12 && said.filter(x => x === l).length > 1) fail(`heard twice: ${b.v.id} ${l}`) } }
    for (const b of X.bodies) { const p = S.people[b.v.id], left = b.v.talks.filter(t => !p.seen.includes(t.id)).map(t => t.id); out.push(`${b.v.id}: story ${p.story}/${b.v.story.length} f ${p.f.toFixed()} unseen ${left.join(',') || '-'}`) }
    out.push(`ansel ${S.ansel}, lines ${said.length}`); const bad = said.filter(s => /undefined|NaN|\{|\||!/.test(s)); if (bad.length) out.push('look at: ' + bad.slice(0, 6).join(' // ')); if (c.input.locked && !c.ui.openPanel) fail('input still locked')
  }
  if (part === 'name') {
    const N = await import('/src/shop/people/name.ts'), J = (await import('/src/ui/journal.ts')).journal, odd = ['', '   ', '!!!', '🦊🦊', '*Rosa*', 'happy|Rosa', '<b>Tom</b>', '{n}', 'undefined', 'Rosa', 'Tom', 'Ben', 'Leo', 'TOBY', 'Zoë', 'Al', 'X', '7', 'Anne-Marie', "O'Brien", 'J. R.', '小明', 'محمد', '\u202Eevil', 'a\nb', 'Bartholomew Featherstonehaugh', 'w'.repeat(5000), 'e' + '\u0301'.repeat(400), null]
    out.push(odd.map(x => `${JSON.stringify(x)?.slice(0, 24)} -> ${N.sayable(x) || '(none)'} / ${N.misheard(N.sayable(x)) || '-'}`).join('\n'))
    for (const x of odd) if (/[*|<>{}\n\u202e]/.test(N.sayable(x)) || [...N.sayable(x)].length > 60) fail('unsafe ' + x)
    c.player.teleport(92, 106); G.step(4); for (const b of X.bodies) { b.rig ??= c.makeCritter(b.v.look); b.inside = false } pick = ch => { const i = ch.findIndex(x => /everything else|Go on/.test(x)); return i >= 0 ? i : 0 }
    const fresh = JSON.stringify(S.people), d1 = c.clock.day; let d0 = d1 - 30; for (const nm of ['', 'Rosa', '小明', '*!*']) {
      J.me = nm; d0 += 30; for (const k in S.people) delete S.people[k]; Object.assign(S.people, JSON.parse(fresh)); said.length = 0; const you = N.sayable(nm), who = {}
      for (let day = 0; day < 26; day++) { c.clock.day = d0 + day; c.clock.hour = [6.5, 9, 12, 15, 18.5, 22][day % 6]; for (const b of X.bodies) { const n = said.length; c.player.teleport(b.pos.x + 1.3, b.pos.z); await X.converse(c, b); for (const l of said.slice(n)) if (you && (l.includes(you) || l.includes(N.misheard(you) || you))) (who[b.v.id] ??= new Set()).add(l) } c.ui.close() }
      const n = said.filter(l => you && (l.includes(you) || l.includes(N.misheard(you) || you))).length; out.push(`"${nm}": ${said.length} lines, named in ${n}` + Object.entries(who).map(([k, v]) => `\n  ${k}: ${[...v].join(' // ')}`).join('')); const bad = said.filter(s => /undefined|NaN|\{|\||  |^[ ,.]| [,.](?!\.)|\*\*|""/.test(s)); if (bad.length) out.push('look at: ' + [...new Set(bad)].slice(0, 5).join(' // ')); if (!you && said.some(s => /fingers in my ears|register as|practising your name|off the envelope/.test(s))) fail('name lines without a name') }
    J.me = ''
  }
  if (part === 'ansel') {
    // the slow story: in order, with things already done, saved halfway, and ignored
    const A = X.ansel, { found } = await import('/src/explore/state.ts'), { owned } = await import('/src/house/plan.ts'), blank = JSON.stringify(S), GEM = 'jw_pendant_silver_moonstone_plain_1', body = id => X.bodies.find(b => b.v.id === id)
    const go = async (h = 9) => { c.clock.day++; c.clock.hour = h; G.step(0.8) }, read = async () => { await sleep(80); const p = c.ui.openPanel; c.ui.close(); await sleep(30); return p }, seen = []
    const w = tag => { const q = A.wish(c); seen.push(`${tag}: ${q ? (q.quiet ? '(quiet) ' : '') + q.text : 'null'}`); return q }
    const chat = async (id, want) => { const b = body(id); b.rig ??= c.makeCritter(b.v.look); b.inside = false; b.busy = null; X.S.people[id].met = true; pick = ch => { const i = ch.findIndex(x => want?.test(x)); return i >= 0 ? i : ch.length - 1 }; await c.enter('world', b.pos.x + 1.3, b.pos.z); const n = said.length; await X.converse(c, b); return said.slice(n) }
    const reset = o => { Object.assign(S, JSON.parse(blank)); found.delete('nest'); c.inventory.remove('ks-key', 9); for (const r of ['cellar', 'bathroom']) owned.delete(r); for (const b of X.bodies) (S.people[b.v.id] ??= { f: 5, seen: [], story: 0, storyDay: 0, bought: [], gifts: [], flags: [], lastTalk: -9, met: true, metDay: 0 }); S.opening = 3; o?.(); G.step(1.2) }
    const slip = async () => { X.openBoard(c); const b = [...document.querySelectorAll('.shop-note.old button')][0]; if (!b) return fail('nothing under the notices'); b.click(); await sleep(120); if (c.ui.openPanel !== 'slip') fail('slip did not open'); c.ui.close(); await sleep(60) }
    const tin = async () => { await c.enter('house', -57, -2); G.step(3); const it = [...c.interactables].find(i => i.prompt() === 'Try the very small key'); if (!it) return fail('no tin'); it.interact(); await sleep(60); if (await read() !== 'orders') fail('book did not open'); G.step(1); if (!c.inventory.count('keepsake_book')) fail('no book in the bag') }
    const kettle = async () => { const l = await chat('dorrit'); await sleep(650); if (c.ui.openPanel !== 'ansel') fail('letter did not open'); c.ui.close(); w('letter read'); await c.enter('house', 0, 4); if (!A.whistle(c)) fail('kettle does nothing'); await sleep(3300); const k = [...c.interactables].find(i => i.prompt() === 'See who it is'); if (!k) return fail('no knock'); const n = said.length; k.interact(); await sleep(2500); if (!A.state().guest) fail('no guest'); if (A.step()) fail('story did not end: ' + A.step()); const s = said.slice(n); await c.enter('world', -8, 70); if (c.ui.openPanel) c.ui.close(); G.step(1); if (A.state().guest || c.input.locked) fail('guest left behind'); return [l, s] }
    { const { seamList } = await import('/src/gather/seams.ts'), { POIS } = await import('/src/world/layout.ts'), P = POIS.find(p => p.name === A.where()), n = seamList.filter(q => q.gem === 'moonstone' && Math.hypot(q.x - P.x, q.z - P.z) < 45).length; out.push(`moonstone: the book says ${P.name}, ${n} seams there`); if (!n) fail('the book sends you where there is no moonstone') }
    reset(); w('sold'); await slip(); w('evening'); await go(); w('morning 2'); G.step(1); found.add('nest'); G.step(1.2); if (A.step() !== 'tin') fail('key not noticed'); w('has key'); await go(); w('morning 3'); owned.add('cellar'); c.events.emit('house:expand', { room: 'cellar' }); G.step(1); w('room built'); await tin(); w('book'); await go(); w('morning 4')
    c.inventory.add('jw_ring_silver_moonstone_plain_1'); let l = await chat('osric', /on order/); if (A.step() !== 'osric') fail('a ring should not hang'); c.inventory.add(GEM); l = await chat('osric', /on order/); out.push('OSRIC ' + l.join(' / ')); if (A.step() !== 'kettle') fail('order not taken'); if (c.inventory.count(GEM)) fail('piece still in the bag'); w('given'); c.clock.hour = 23; G.step(1); if (A.lit(c)) fail('lit too soon'); await go(20); if (!A.lit(c)) fail('ninth lantern dark'); w('next evening'); await go(); w('morning 6')
    const saved = JSON.stringify(S); const [d, g] = await kettle(); out.push('DORRIT ' + d.join(' / '), 'KETTLE ' + g.join(' / ')); if (w('after')) fail('wish after the end'); out.push('WISHES', ...seen); seen.length = 0
    // loaded from halfway
    Object.assign(S, JSON.parse(saved)); if (A.step() !== 'kettle') fail('save lost the place'); if (S.ansel) fail('letter already')
    // everything already done before it was asked
    reset(() => { found.add('nest'); owned.add('cellar'); owned.add('bathroom') }); S.people.osric.gifts.push(GEM); const T0 = c.clock.day; await slip(); G.step(1.2); if (A.step() !== 'tin') fail('old key not noticed'); await go(); await tin(); if (S.tale.tin !== 'cellar') fail('tin in ' + S.tale.tin); await go(); l = await chat('osric'); if (A.step() !== 'kettle') fail('old present not remembered'); out.push('HAD ' + l[0]); await go(); await go(); await kettle(); out.push(`all done before: ${c.clock.day - T0} days`)
    // never looked at the board: the letter waits six days
    reset(); for (const b of X.bodies.slice(0, 9)) S.people[b.v.id].story = b.v.story.length; await go(); if (A.post(c)) fail('fallback letter too soon'); for (let i = 0; i < 6; i++) await go(); if (!A.post(c)) fail('fallback letter never'); l = await chat('dorrit'); await sleep(650); c.ui.close(); if (!S.ansel || !A.step()) fail('fallback broke the thread'); w('ignored, letter read')
    out.push(...seen); const bad = said.filter(s => /undefined|NaN|\{|!/.test(s)); if (bad.length) fail('look at ' + bad[0])
  }
  if (part === 'purse') {
    // an ordinary first four days: twenty finds and one small jewel a day, half of it put on the stall, an hour or so spent nearby
    const FIND = ['apple', 'pear', 'plum', 'lavender', 'hazelnut', 'chanterelle', 'blackberry', 'daisy'].filter(i => c.items.has(i)), GEM = ['jw_ring_grass_quartz_plain_1', 'jw_pendant_grass_aquamarine_leaf_1', 'jw_ring_silver_amethyst_plain_1', 'jw_earrings_silver_quartz_plain_1']; S.opening = 3; const a = petals(); out.push(`start ${a}, finds worth ${FIND.map(i => i + ' ' + c.items.get(i).value).join(', ')}`)
    for (let d = 0; d < 4; d++) { const goods = [GEM[d], ...Array.from({ length: 8 }, (_, i) => FIND[(i + d * 3) % FIND.length])]; const was = petals() + S.till; let k = 0; S.stock.forEach((s, i) => { if (!s && goods[k] && i < 6) { const id = goods[k++]; S.stock[i] = { id, price: Math.round(c.items.get(id).value * 1.05) } } }); X.dress(c); c.player.teleport(92, 101); c.clock.hour = 9; G.step(420, 1 / 10); c.player.teleport(-8, 76); for (let i = 0; i < 10; i++) { c.clock.hour = Math.min(23.9, c.clock.hour + 1); G.step(0.2) } c.clock.day++; c.clock.hour = 7; G.step(0.2); out.push(`day ${d + 1}: +${petals() + S.till - was}, has ${petals() + S.till}`) }
    if (petals() + S.till < 320) fail('no room by the fourth day')
  }
  if (part === 'designs') {
    // every option at least once, then random ones: ids survive the round trip, models are sound, prices are sane
    const J = await import('/src/shop/jewelry/spec.ts'), M = await import('/src/shop/jewelry/model.ts'), N = await import('/src/shop/jewelry/names.ts'), at = l => l[Math.floor(Math.random() * l.length)], list = []
    for (const form of J.FORMS) for (const setting of J.SETTINGS) list.push({ form, setting }); for (const form of J.FORMS) for (const detail of J.DETAILS) list.push({ form, detail }); for (const g of J.GEMS) for (const cut of J.CUTS) list.push({ stones: [g], cuts: [cut] })
    let ms = 0, worst = [0, ''], tris = [0, ''], sum = 0, val = [1e9, 0]; for (const o of list) {
      const stones = o.stones ?? Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => at(J.GEMS)), p = { form: at(J.FORMS), metal: at(J.METALS), detail: at(J.DETAILS), quality: at([0, 1, 2]), setting: at(J.SETTINGS), finish: at(J.FINISHES), cuts: stones.map(() => at(J.CUTS)), ...o, stones }, id = J.encode(p), q = J.decode(id)
      if (!q || J.encode(q) !== id || !c.items.has(id)) { fail('id ' + id); continue } const t = performance.now(), m = M.buildPiece(q), d = performance.now() - t; ms += d; if (d > worst[0]) worst = [d, id]
      let n = 0, nan = 0; m.traverse(x => { if (!x.isMesh) return; const a = x.geometry.attributes.position.array; n += (x.geometry.index?.count ?? a.length / 3) / 3; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) nan++ }); if (nan) fail(`${nan} bad numbers in ${id}`); sum += n; if (n > tris[0]) tris = [n, id]
      const v = J.valueOf(q); val = [Math.min(val[0], v), Math.max(val[1], v)]; if (!Number.isFinite(v) || /undefined|NaN/.test(N.nameOf(q) + N.descOf(q))) fail('words or price ' + id)
    }
    for (const id of ['jw_ring_grass_quartz_plain_1', 'jw_pendant_gold_emerald.amber_filigree_2']) if (J.encode(J.decode(id)) !== id) fail('old id ' + id)
    out.push(`${list.length} designs, ${(ms / list.length).toFixed(1)} ms each, slowest ${worst[0].toFixed(0)} ms ${worst[1]}`, `triangles ${(sum / list.length).toFixed(0)} on average, most ${tris[0]} ${tris[1]}`, `worth ${val}`)
  }
  if (part === 'wants') {
    const ids = [...c.items.list().filter(d => !['furniture', 'decor', 'keepsake', 'seed'].includes(d.category)).map(d => d.id), ...['ring', 'pendant', 'earrings', 'brooch', 'circlet', 'bracelet'].flatMap(f => ['grass', 'silver', 'gold'].flatMap(m => ['quartz', 'amber', 'amethyst', 'aquamarine', 'emerald', 'moonstone', 'sunopal'].map((s, i) => `jw_${f}_${m}_${s}_${['plain', 'leaf', 'wave', 'filigree'][i % 4]}_${i % 3}`))), 'jw_lock_gold_jade_cloud_1_dome_rim_old', 'jw_hairpin_silver_quartz_bamboo_1_pear_lotus_kingfisher', 'jw_pendant_gold_jade_knot_1_peace_claw_bright', 'jw_earrings_gold_jade_plain_1_gourd_claw_old']
    const w = X.wants(c, ids); for (const [k, nat, jw] of w) if (nat + jw < 4) fail(`want ${k} has only ${nat + jw} answers`); out.push(w.map(([k, n, j]) => `${k} ${n}+${j}`).join('  '))
    X.openBoard(c); if (document.querySelectorAll('.shop-note').length !== 3) fail('board shows ' + document.querySelectorAll('.shop-note').length); c.ui.close(); c.inventory.petals = 5000; X.openSeller(c); let n = 0; for (let i = 0; i < 40; i++) { const b = document.querySelector('.shop-ware .btn:not(:disabled)'); if (!b) break; b.click(); n++ } out.push(`bought ${n}, petals ${petals()}, forms ${S.forms}, details ${S.details}`)
    X.openBuyer(c); await sleep(400); for (let i = 0; i < 60; i++) { const b = document.querySelector('.shop-ware .btn'); if (!b) break; b.click() } out.push('sold back, petals ' + petals()); c.ui.close()
    await sleep(400); for (const id of ids.slice(0, 3)) c.inventory.add(id, 2); S.sold = 20; X.tend(c, 0); await sleep(400); document.querySelector('.shop-tend .grid .cell')?.click(); if (!S.stock[0]) fail('nothing placed'); for (const t of [1, 2]) { [...document.querySelectorAll('.shop-tend .btn')].find(b => /Build/.test(b.textContent))?.click(); if (S.tier !== t) fail('upgrade ' + t) } c.ui.close(); G.step(1)
  }
  return out
}, part)
const bad = g.logs.filter(l => /^(error|pageerror)/.test(l)); console.log(`--- ${part}\n` + r.concat(bad).join('\n')); await g.close(); process.exit(bad.length || r.some(x => x.startsWith('FAIL')) ? 1 : 0)
