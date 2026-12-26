/* Old, thin and broken saves for every activity: an empty slice, one from before there were fields, null inside; then the day goes on, and saving again gives something whole. And shells in the bag of somebody who opens the valley without the wide country.
   node src/play/dev/saves.mjs */
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 640, h: 360, q: 'low' }), P = g.page; let bad = 0
const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x)?.slice(0, 400)) }
const r = await P.evaluate(async () => {
  __game.ctx.renderer.render = () => {}; const { save } = await import('/src/core/save.ts'), c = __game.ctx, out = []; c.clock.hour = 11
  for (const k of ['bark', 'boat', 'caps', 'giant', 'hush', 'kite', 'lavender', 'picnic', 'shells', 'skip', 'soak', 'tuesday']) { let was; try { was = save.peek(k) } catch { out.push([k, 'no slice']); continue }
    for (const [n, d] of [['empty', {}], ['as it was', was], ['nulls', Object.fromEntries(Object.keys(was ?? {}).map(q => [q, null]))]]) { const e0 = window.__errs = []; const h = e => e0.push(String(e.message ?? e.reason)); addEventListener('error', h); try { save.put(k, d); __game.step(3, .1); const now = JSON.stringify(save.peek(k)); if (n === 'empty' && Object.keys(JSON.parse(now) ?? {}).length < Object.keys(was ?? {}).length) e0.push('fields lost: ' + now); if (n === 'nulls' && now.includes('null') && !JSON.stringify(was).includes('null')) e0.push('nulls kept: ' + now) } catch (e) { e0.push(e.message) } removeEventListener('error', h); out.push([k + ' ' + n, e0]); save.put(k, was) } }
  return out })
for (const [n, e] of r) if (e === 'no slice') console.log('note', n, e); else ok(n, !e.length, e)
const s = await P.evaluate(async () => { const { SHELLS, KINDS } = await import('/src/play/shellkinds.ts'), l = (SHELLS ?? KINDS), c = __game.ctx, ids = l.map(k => k.id); for (const id of ids) c.inventory.add(id, 1); __game.step(1, .1); return { ids, n: ids.map(i => c.inventory.count(i)) } }).catch(e => ({ e: e.message })); console.log('note', JSON.stringify(s).slice(0, 300))
await P.keyboard.press('KeyI'); await P.evaluate(() => __game.step(1, .1)); ok('the bag opens with shells in it', await P.evaluate(() => !!__game.ctx.ui.openPanel)); await P.evaluate(() => { __game.ctx.ui.close(); __game.ctx.save.write(); __game.ctx.save.loadAll?.(); __game.step(1, .1) })
const err = g.logs.filter(l => /^(error|pageerror)/.test(l) && !/404|Failed to load/.test(l)); ok('no errors', !err.length, err.slice(0, 3)); await g.close(); process.exit(bad ? 1 : 0)
