/* Somebody who does not behave: talks, sells, gives, walks off, presses Esc, B, M, I, J in the middle, lets midnight pass, saves and loads at any moment.
   node src/shop/dev/chaos.mjs [first seed=1] [how many=4] [moves=160] [save=file.json] [fps=60|20] [story=1: works mended, orders filled and things found in any order at all]
   The game's own dialogue and panels, clicked as a player clicks them. Fails on: an error, money that is negative or no whole number, a lock left behind, a neighbour who stays in a talk,
   a lead without a step or without a place, words with a hole in them, a save that loads to something else. Every failure names its seed and the last moves. */
import { readFileSync } from 'node:fs'
const { open } = await import('../../../tools/lib.mjs')
const A = process.argv.slice(2), n = A.filter(a => /^\d+$/.test(a)).map(Number), o = Object.fromEntries(A.filter(a => a.includes('=')).map(a => a.split('='))), [first = 1, many = 4, moves = 160] = n, save = o.save ? readFileSync(o.save, 'utf8') : null
let bad = 0
for (let seed = first; seed < first + many; seed++) {
  const g = await open({ w: 900, h: 600, q: 'low' })
  const r = await g.page.evaluate(async ({ seed, moves, save, fps, story }) => {
    const G = __game, c = G.ctx, X = __shop, S = X.S, fails = new Map(), did = [], sleep = ms => new Promise(r => setTimeout(r, ms)); c.renderer.render = () => {}, held = new Map(), lock = c.input.lock.bind(c.input); let nl = 0; c.input.lock = r => { const k = ++nl, un = lock(r); held.set(k, r); return () => { held.delete(k); un() } }
    let q = seed * 7919 | 0; const R = () => { q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }, pick = l => l[Math.floor(R() * l.length)], chance = p => R() < p
    const eye = await import('/src/shop/jewelry/eye.ts'), des = await import('/src/shop/jewelry/designs.ts'), L = (await import('/src/core/leads.ts')).leads, bad = (k, v = '') => { if (!fails.has(k)) fails.set(k, `${v}   after: ${did.slice(-9).join(' > ')}`) }, note = t => { did.push(t); console.log('> ' + t) }
    const step = async (s, ui = 20) => { for (let t = 0; t < s; t += 0.5) { G.step(0.5, 1 / fps); await sleep(ui / 4) } }
    const press = async a => { note(a); const [code, key] = { interact: ['KeyE', 'e'], map: ['KeyM', 'm'], inventory: ['KeyI', 'i'], journal: ['KeyJ', 'j'], cancel: ['Escape', 'Escape'], photo: ['KeyP', 'p'] }[a], send = t => (document.activeElement?.isConnected ? document.activeElement : document.body).dispatchEvent(new KeyboardEvent(t, { code, key, bubbles: true, cancelable: true })); send('keydown'); G.step(0.05, 1 / fps); send('keyup'); await step(0.3) }
    if (save) { localStorage.setItem('mosswick-save-1', save); c.save.loadAll(); G.step(1) } else { await c.enter('world', 92, 106); S.opening = pick([0, 1, 3, 3]) }
    c.inventory.petals = Math.floor(R() * 200); const ids = c.items.list().map(d => d.id); for (let i = 0; i < 30; i++) c.inventory.add(pick(ids), 1 + Math.floor(R() * 4)); for (const j of ['jw_ring_gold_moonstone_plain_1', 'jw_brooch_silver_jade_leaf_2', ...['tail', 'belt', 'clasp', 'cuff', 'anklet'].map(f => eye.designSample(f, des.DESIGNS[f][0].id))]) c.inventory.add(j, 2); await step(1)
    const words = () => document.getElementById('ui').innerText, stuck = { lock: 0, talk: 0 }
    const look = () => {
      const p = c.inventory.petals; if (!(p >= 0) || p !== Math.floor(p)) bad('money', p); for (const i of c.inventory.all()) if (!(i.n > 0) || !c.items.has(i.id)) bad('a thing in the bag', `${i.id} ${i.n}`)
      const t = words(), m = /undefined|\bNaN\b|\[object|\{[a-z]\}|\bnull\b/.exec(t); if (m) bad('words with a hole', t.slice(Math.max(0, m.index - 60), m.index + 40).replace(/\n/g, ' / '))
      L.refresh(); for (const l of L.list()) if (l.state === 'open' || l.state === 'new') { if (!l.step && l.steps) bad('a lead with nothing to do', l.id); const s = l.spot; if (!s && !l.step?.short && !l.step?.count) bad('a lead with no place', `${l.id}: ${l.step?.text}`); if (s && !Number.isFinite(s.x + s.z)) bad('a place that is no place', l.id) }
      for (const b of X.bodies) if (!Number.isFinite(b.pos.x + b.pos.y + b.pos.z + b.yaw)) bad('a neighbour nowhere', b.v.id); if (S.stock.some(s => s && !(s.price >= 0))) bad('a price', JSON.stringify(S.stock.find(s => s && !(s.price >= 0))))
      for (const k in S.people) if (!Number.isFinite(S.people[k].f)) bad('a friendship', k) }
    const dlg = () => document.documentElement.classList.contains('talking')
    const near = async () => { const b = pick(X.bodies.filter(b => !b.inside && !b.busy)); if (!b) return false; const a = R() * 6.28; c.player.teleport(b.pos.x + Math.sin(a) * 1.4, b.pos.z + Math.cos(a) * 1.4, a + Math.PI); await step(0.4); note('at ' + b.v.id); return true }
    const click = async sel => { const l = [...document.querySelectorAll(sel)].filter(e => !e.disabled && e.offsetParent !== null && !/leave|New game|Developer|Download|Load a|full screen/i.test(e.textContent)); if (!l.length) return false; const e = pick(l); note(`click "${(e.textContent || e.title || e.className).trim().slice(0, 26)}"`); e.click(); if (chance(0.15)) { await sleep(45); e.click() } await step(0.4, 60); return true }
    const things = [
      [5, async () => { if (c.space.id === 'world' && await near()) await press('interact') }],
      [3, async () => { if (c.ui.openPanel || dlg()) return; const i = pick([0, 1, 2, 3]); note('tend'); X.tend(c, i); await step(0.3) }], [1, async () => { if (c.ui.openPanel || dlg()) return; note('cart'); X.openSeller(c); await step(0.3) }], [1, async () => { if (c.ui.openPanel || dlg()) return; note('table'); X.openBuyer(c); await step(0.3) }], [1, async () => { if (c.ui.openPanel || dlg()) return; note('board'); X.openBoard(c); await step(0.3) }],
      [2, async () => press(pick(['map', 'inventory', 'journal', 'cancel', 'photo']))], [1, async () => { note('home'); void c.enter(c.space.id === 'house' ? 'world' : 'house', c.space.id === 'house' ? -4 : undefined, c.space.id === 'house' ? 76 : undefined); await step(2, 200) }],
      [2, async () => { const h = pick([0.3, 1, 3]); note(`+${h} h`); c.clock.hour += h; if (c.clock.hour >= 24) { c.clock.hour -= 24; c.clock.day++ } await step(1) }], [1, async () => { note('next morning'); c.clock.day++; c.clock.hour = 7 + R() * 4; await step(1) }], [1, async () => { note('nearly midnight'); c.clock.hour = 23.98; await step(3) }],
      [1, async () => { note('purse'); c.inventory.petals = pick([0, 1, 7, 40, 400]) }], [1, async () => { const p = c.player.position; note('stall'); if (c.space.id === 'world') c.player.teleport(86, 104, 0); void p; await step(6) }],
      [1, async () => { if (c.ui.openPanel || dlg()) return; note('save and load'); c.save.write(); const a = JSON.stringify(c.save.peek('shop')); c.save.loadAll(); const b = JSON.stringify(c.save.peek('shop')); if (a !== b) { let i = 0; while (a[i] === b[i]) i++; bad('a save that loads to something else', a.slice(i - 50, i + 30) + ' <> ' + b.slice(i - 50, i + 30)) } await step(0.5) }],
      [1, async () => { note('walk off'); if (c.space.id === 'world') c.player.teleport(c.player.position.x + 30 * (R() - 0.5), c.player.position.z + 30 * (R() - 0.5), 0); await step(1) }] ]
    if (story) { const { valley, WORKS } = await import('/src/core/valley.ts'), E = await import('/src/explore/state.ts'), T = ['paper', 'key', 'tin', 'osric', 'jade', 'ring', 'white', 'circlet', 'evening', 'kettle'], F = ['fb-0', 'fb-1', 'fb-2', 'wh-log0', 'wh-log1', 'wh-push', 'wh-jewel', 'grotto', 'stones', 'frogs', 'sundial']
      things.push([5, async () => { const w = pick(Object.keys(WORKS)); note('mend ' + w); valley.mend(w); await step(1) }], [4, async () => { const w = pick(T); if (S.tale.done.includes(w)) return; note('tale ' + w); S.tale.done.push(w); S.tale.day = Math.floor(c.clock.day); if (w === 'tin') S.tale.tin ??= 'cellar'; await step(1) }], [5, async () => { const w = pick(F); note('find ' + w); E.found.add(w); await step(0.5) }], [2, async () => { note('barnaby found'); S.lost.pages = [0, 1, 2, 3]; S.lost.found = true; if (chance(0.5)) { S.lost.home = true; valley.mend('lost') } await step(1) }], [2, async () => { S.ansel = 1; note('ansel') }], [3, async () => { note('noticed ' + (S.wants[0]?.key ?? '')); for (const w of S.wants) w.read = true }]) }
    const total = things.reduce((a, t) => a + t[0], 0)
    for (let i = 0; i < moves; i++) {
      try {
        if (dlg() && !c.ui.openPanel && chance(0.8)) { if (chance(0.12)) await press(pick(['cancel', 'map', 'inventory', 'journal'])); else if (!await click('.dlg.on .opts .opt')) { const e = document.querySelector('.dlg.on .dlg-card'); if (e) { note('on'); e.click(); await step(0.2) } else await step(0.3) } }
        else if (c.ui.openPanel && chance(0.75)) { if (chance(0.25) || !await click('.panel:not(.out) button, .panel:not(.out) .cell')) await press('cancel') }
        else { let k = R() * total; for (const [w, f] of things) if ((k -= w) < 0) { await f(); break } }
      } catch (e) { bad('threw', e.stack?.split('\n').slice(0, 3).join(' | ')) }
      look()
    }
    // put everything down: whatever was going on has to come to an end by itself
    note('the end'); for (let i = 0; i < 120 && (dlg() || c.ui.openPanel || c.input.locked); i++) { if (c.ui.openPanel) { c.ui.close(); await sleep(60) } const e = [...document.querySelectorAll('.dlg.on .opts .opt')].pop(); if (e) e.click(); else if (dlg()) document.querySelector('.dlg.on .dlg-card')?.click(); else if (i % 3 === 0) await press('cancel'); await step(0.5, 60) }
    if (c.input.locked) bad('a lock left behind', [...held.values()].join()); if (X.bodies.some(b => b.busy === 'talk')) bad('still in a talk', X.bodies.filter(b => b.busy === 'talk').map(b => b.v.id).join() + ' ' + JSON.stringify({ t: __ui.talk.t && { ...__ui.talk.t, em: 0 }, panel: c.ui.openPanel, q: __ui.talk.queue.length, below: __ui.talk.below })); look(); return { fails: [...fails], met: Object.values(S.people).filter(p => p.met).length, sold: S.sold, day: c.clock.day, petals: c.inventory.petals }
  }, { seed, moves, save, fps: +(o.fps ?? 60), story: !!o.story })
  const logs = g.logs.filter(l => /^(error|pageerror)/.test(l)); console.log(`seed ${seed}: day ${r.day}, met ${r.met}, sold ${r.sold}, petals ${r.petals}${r.fails.length + logs.length ? '' : ', fine'}`); for (const [k, v] of r.fails) console.log(`  FAIL ${k}: ${v}`); for (const l of [...new Set(logs)].slice(0, 5)) console.log('  ' + l.slice(0, 400)); bad += r.fails.length + logs.length; await g.close()
}
process.exit(bad ? 1 : 0)
