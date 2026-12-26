/* Nothing you have taken may be lost if the page closes at that moment. Does every kind of taking, saves at every second frame, and counts what a player would have after loading that save.   node tools/losstest.mjs */
import { open } from './lib.mjs'
const { page, logs, close } = await open({ w: 320, h: 180, q: 'low', params: '&wide' })
const out = await page.evaluate(async () => {
  const c = window.__game.ctx, step = window.__game.step, inv = c.inventory, S = c.save, { gardenPlots: plots } = await import('/src/gather/garden.ts'), { seamList } = await import('/src/gather/seams.ts'), { barrowTest: B } = await import('/src/gather/market.ts'), { rareDev } = await import('/src/gather/rarefinds.ts'), { shoreList } = await import('/src/gather/shore.ts'), { wildSpawns: spawns } = await import('/src/gather/wild.ts')
  const go = (n, f) => { for (let i = 0; i < n; i++) { step(0.05); f?.(i) } }, near = (x, z, d = 1) => { c.player.teleport(x + d, z, -Math.PI / 2); go(24) }
  const at = (x, z, r = 0.4) => [...c.interactables].filter(i => i.space === c.space.id && Math.hypot(i.position.x - x, i.position.z - z) < r && i.prompt() !== null)
  /** what this save would give: the bag, what is owed, what lies on the ground */
  const has = () => { const m = {}, add = (k, n) => m[k] = (m[k] ?? 0) + n, i = S.peek('inventory'); for (const [k, n] of i.items) add(k, n); add('petals', i.petals); for (const [k, n] of S.peek('owed')) add(k, n); for (const d of S.peek('wild').drops ?? []) add(d[0], 1); return m }
  const res = [], trial = (name, before /* still untaken in the save? */, start, frames = 120, gone = {}) => {
    const a = has(), snaps = []; start(); go(frames, () => snaps.push([before(), has()])); const z = has(); let worst = '', got = 0
    for (const k of new Set([...Object.keys(a), ...Object.keys(z)])) { const gain = (z[k] ?? 0) - (a[k] ?? 0); if (gain > 0) got += gain; for (const [untaken, s] of snaps) { const v = s[k] ?? 0; if (untaken ? v < (a[k] ?? 0) - (gone[k] ?? 0) : v < Math.min(z[k] ?? 0, (a[k] ?? 0) + Math.max(0, gain) - (gain > 1 ? 1 : 0) /* the extra one of a run comes on arrival */)) { worst = `${k}: ${a[k] ?? 0} before, ${z[k] ?? 0} after, a save in between gives ${v}`; break } } }
    res.push([!worst && (got > 0 || !!gone.any), name, worst || `${got} more`])
  }
  c.clock.hour = 10
  const ripe = plots.find(p => p.id === 'carrot' && p.stage === 4) ?? plots.find(p => p.stage === 4 && !p.tree); near(ripe.x, ripe.z, 0.9); trial('a harvest', () => S.peek('garden').plots[plots.indexOf(ripe)][2] === 4, () => ripe.it.interact(), 160)
  { const p = plots.find(p => p.bed === ripe.bed && p !== ripe && !p.tree); Object.assign(p, { tilled: true, id: 'pumpkin', out: 'pumpkin', stage: 4, prog: 0, big: true, wet: 9 }); near(p.x, p.z, 0.9); trial('a giant', () => S.peek('garden').plots[plots.indexOf(p)][10] === 1, () => p.it.interact(), 260) }
  { inv.add('sunflower', 1); const p = plots.find(p => p.bed === ripe.bed && !p.id && p.tilled) ?? ripe; Object.assign(p, { tilled: true, id: null, stage: 0 }); near(p.x, p.z, 0.9); const i = plots.indexOf(p); (await import('/src/gather/seeds.ts')).seeds.load({ known: ['sunflower'], last: { bed: 'sunflower', tree: null } }); go(4); const n = () => (has().sunflower ?? 0) + (S.peek('garden').plots[i][1] === 'sunflower' ? 1 : 0), a = n(), low = []; p.it.interact(); go(6); dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit1', key: '1', bubbles: true })); go(60, () => low.push(n())); const planted = S.peek('garden').plots[i][1]; res.push([planted === 'sunflower' && low.every(v => v >= a), 'a seed on its way down', `${planted ?? 'nothing'} planted, never fewer than ${Math.min(...low)} of ${a}`]) }
  { const s = seamList.find(s => s.gem === 'amethyst') ?? seamList[0]; near(s.x, s.z, 1.5); trial('a seam struck open', () => !S.peek('seams').some(q => q[0] === s.key), () => { for (let i = 0; i < 40; i++) { at(s.x, s.z)[0]?.interact(); go(14); if (S.peek('seams').some(q => q[0] === s.key)) break } }, 90) }
  { rareDev.clear(); const l = rareDev.show('giant-strawberry') ?? null, q = S.peek('rare').live[0]; near(q[1], q[2], 1.2); trial('a rare find', () => S.peek('rare').live.length > 0, () => at(q[1], q[2])[0]?.interact(), 200) }
  for (const [kind, id, count] of [['glass', 'seaglass', 1], ['salt', 'sea-salt', 2]]) {
    const sites = shoreList.filter(f => f.kind === kind)
    if (!sites.length) { res.push([false, id, 'no sites on the coast']); continue }
    const f = sites[0], start = inv.count(id)
    near(f.x, f.z, 0.8)
    trial(id, () => !S.peek('shore').some(q => q[0] === f.key), () => at(f.x, f.z)[0]?.interact(), 70)
    res.push([inv.count(id) === start + count, id + ' in bag', sites.length + ' sites'])
  }
  for (const id of ['apple', 'blackberry', 'blueberry', 'cherry']) { const l = spawns.filter(s => s.id === id && s.fruit && s.on); if (!l.length) continue; const s = l[0]; near(s.x, s.z, 1.3); const f0 = s.fruit.filter(Boolean).length, hangs = () => { const w = S.peek('wild'); return w.back.some(b => b[0] === s.key) ? 0 : w.half?.find(h => h[0] === s.key)?.[1].filter(Boolean).length ?? f0 }, sum = () => (has()[id] ?? 0) + hangs(), a = sum(); let low = a; at(s.x, s.z, 3).filter(i => Math.hypot(i.position.x - s.x, i.position.z - s.z) < 0.4)[0]?.interact(); go(110, () => { low = Math.min(low, sum()) }); res.push([low >= a && hangs() < f0, `shaking ${id}`, `${a} on it and in the bag, never fewer than ${low}, ${f0 - hangs()} came down`]) }
  { inv.add('flour', 2); const { bake } = await import('/src/gather/bread.ts'); trial('a loaf', () => false, () => bake(c.player.position.clone().setY(c.player.position.y + 0.4)), 90, { flour: 2 }) }
  { near(B.at.x, B.at.z, 1.3); inv.add('carrot', 12); B.put('carrot', 12); const w = B.worth(); c.clock.day++; c.clock.hour = 8; c.events.emit('day', { day: c.clock.day }); c.player.teleport(0, 0, 0); go(60); near(B.at.x, B.at.z, 1.3); const p0 = inv.petals; trial('the purse', () => !!S.peek('barrow').slip, () => at(B.at.x, B.at.z, 0.8)[0]?.interact(), 60); res.push([inv.petals - p0 === w, 'the purse holds what the barrow said', `${w} promised, ${inv.petals - p0} paid`]) }
  { const a = inv.count('apple'), p = inv.petals; S.put('owed', [['apple', 3], ['petals', 40], ['no-such-thing', 1]]); res.push([inv.count('apple') === a + 3 && inv.petals === p + 40, 'what is owed is handed over on loading', '']) }
  { inv.add('no-such-thing', 2); let ok = true; try { inv.all().forEach(i => c.items.get(i.id)) } catch { ok = false } res.push([ok && S.peek('inventory').items.some(i => i[0] === 'no-such-thing'), 'a thing this game does not know is kept in the save and breaks nothing', '']) }
  return res
})
for (const [ok, n, t] of out) console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${t ? `: ${t}` : ''}`)
const err = logs.filter(l => /^(error|pageerror)/.test(l)); if (err.length) console.log('FAIL errors\n' + [...new Set(err)].slice(0, 5).join('\n').slice(0, 1200)); const bad = out.filter(r => !r[0]).length + +!!err.length; console.log(`${out.length - out.filter(r => !r[0]).length} of ${out.length}`); await close(); process.exit(bad ? 1 : 0)
