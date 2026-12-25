/* Films each gathering action as a contact sheet, twelve or more frames, driven through the real keys.
 *   node tools/film.mjs [pick shake mine till water sweep tend giant rill pull]   ->  .shots/film-<name>.jpg   (needs ImageMagick's montage) */
import { open } from './lib.mjs'
import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
mkdirSync('.shots/film', { recursive: true })
const SET = `const G = __game, c = G.ctx, W = await import('/src/gather/wild.ts'), S = await import('/src/gather/seams.ts'), D = await import('/src/gather/garden.ts'), P = D.gardenPlots
  const at = (x, z, tx, tz, off = 2.0, d = 3.2, p = 0.28) => { const a = Math.atan2(tx - x, tz - z); c.player.teleport(x, z, a); c.cam.yaw = a + Math.PI + off; c.cam.pitch = p; c.cam.distance = d }
  c.clock.hour = 10.5; window.__hold = null; const crop = (p, id, stage) => { p.tilled = true; p.id = id; p.out = id; p.stage = stage; p.pop = 1; p.wet = stage > 1 ? 0 : 0 }
  const bed = P.filter(p => p.bed === 1);`
/** key presses: [frame, down]; dt: seconds between frames */
const FILMS = {
  pick: { dt: 0.1, set: `const s = W.wildSpawns.filter(s => s.id === 'daisy').sort((a, b) => Math.hypot(a.x - c.player.position.x, a.z - c.player.position.z) - Math.hypot(b.x - c.player.position.x, b.z - c.player.position.z))[0]; at(s.x + 0.8, s.z, s.x, s.z)`, keys: [[1, 1], [2, 0], [5, 1], [6, 0], [9, 1], [10, 0]] },
  shake: { dt: 0.14, set: `const F = await import('/src/world/flora/api.ts'), room = s => Math.min(...F.treeList().map(t => Math.hypot(t.x - s.x, t.z - s.z)).filter(d => d > 0.5)); const s = W.wildSpawns.filter(s => s.kind === 'tree' && s.id === 'apple').sort((a, b) => room(b) - room(a))[0]; for (const w of W.wildSpawns) if (w.key.startsWith(s.key + 'w')) { w.on = false; w.back = 9 } at(s.x + 1.5, s.z, s.x, s.z, 1.7, 5.5, 0.08)`, keys: [[1, 1], [2, 0]] },
  mine: { dt: 0.24, set: `const s = S.seamList.find(s => s.gem === 'amethyst') ?? S.seamList[1]; at(s.x + 1.2 * s.s, s.z, s.x, s.z, 1.9, 3.4)`, keys: [[1, 1], [2, 0], [4, 1], [5, 0], [7, 1], [8, 0], [10, 1], [11, 0]] },
  till: { dt: 0.16, set: `for (const p of bed) { p.tilled = false; p.id = null; p.stage = 0 } const p = bed[0]; at(p.x - 1, p.z, p.x, p.z, 1.2, 4, 0.5)`, keys: [[1, 1]], walk: 0.03 },
  water: { dt: 0.16, set: `for (const p of bed) crop(p, p.k % 4 < 2 ? 'strawberry' : 'lavender', 2); const p = bed[0]; at(p.x - 1, p.z, p.x, p.z, 1.2, 4, 0.5)`, keys: [[1, 1]], walk: 0.03 },
  sweep: { dt: 0.1, n: 28, set: `for (const p of bed) crop(p, ['carrot', 'tomato', 'cabbage', 'daisy'][p.k % 8 >> 1], 4); const p = bed[0]; at(p.x - 1, p.z, p.x, p.z, 1.2, 4, 0.5)`, keys: [[1, 1], [20, 0]], walk: 0.03, until: 20 },
  tend: { dt: 0.1, n: 16, set: `for (const p of bed) { crop(p, p.k % 4 < 2 ? 'tomato' : 'cabbage', 2); p.wet = 11; p.dark = 1; p.done = 0 } const p = bed[0]; at(p.x - 1, p.z, p.x, p.z, 1.9, 2.6, 0.3)`, keys: [[1, 1]], walk: 0.02, until: 14 },
  giant: { dt: 0.14, n: 32, set: `for (const p of bed) crop(p, 'carrot', 3); const p = bed[2]; crop(p, 'pumpkin', 4); p.big = true; at(p.x - 1.1, p.z, p.x, p.z, 1.7, 3.4, 0.3)`, keys: [[1, 1], [2, 0]] },
  rill: { dt: 0.35, n: 20, set: `const V = await import('/src/core/valley.ts'); V.valley.undo('wheel'); at(-24.2, 71.6, -21, 73.2, 0.5, 3.4, 0.5); V.valley.mend('wheel'); for (let i = 0; i < 200 && (i < 20 || c.cam.camera.position.distanceTo(c.player.position) > 13); i++) G.step(0.1)`, keys: [], hold: true },
  pull: { dt: 0.09, set: `for (const p of bed) crop(p, 'carrot', 4); const p = bed[2]; at(p.x - 1, p.z, p.x, p.z, 1.9, 2.8, 0.35)`, keys: [[1, 1], [2, 0]] },
}
const names = process.argv.slice(2).filter(n => FILMS[n]), list = names.length ? names : Object.keys(FILMS)
await Promise.all([0, 1].map(async w => {
  const mine = list.filter((_, i) => i % 2 === w); if (!mine.length) return; const g = await open({ w: 640, h: 400, q: 'medium' })
  for (const n of mine) {
    const f = FILMS[n]; await g.page.evaluate(async ([s, hold]) => { await (0, eval)(`(async()=>{${s}; G.step(${hold ? 0.05 : 1.2})})()`); __game.setCam(null) }, [SET + f.set, !!f.hold]); await g.page.addStyleTag({ content: '#ui .place, #ui .hint { display: none }' })
    for (let i = 0; i < (f.n ?? 12); i++) {
      await g.page.evaluate(([i, f]) => { const G = __game, c = G.ctx; for (const [k, d] of f.keys) if (k === i) c.input.simulate('interact', !!d); for (let t = 0; t < f.dt; t += 1 / 60) { if (f.walk && i > 2 && i < (f.until ?? 11)) c.player.teleport(c.player.position.x, c.player.position.z + f.walk, Math.PI / 2); if (f.walk) { c.cam.yaw = Math.PI * 1.5 + 1.9; c.cam.pitch = 0.4; c.cam.distance = 3.2 } G.step(1 / 60) } G.render() }, [i, f])
      await g.page.screenshot({ path: `.shots/film/${n}-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 85 })
    }
    await g.page.evaluate(() => { __game.ctx.input.simulate('interact', false); __game.step(1) })
    execFileSync('montage', [...Array(f.n ?? 12)].map((_, i) => `.shots/film/${n}-${String(i).padStart(2, '0')}.jpg`).concat(['-tile', '4x', '-geometry', '640x400+3+3', `.shots/film-${n}.jpg`])); console.log(`.shots/film-${n}.jpg`)
  }
  const bad = g.logs.filter(l => /^(error|pageerror)/.test(l)); if (bad.length) console.log(bad.slice(0, 5).join('\n')); await g.close()
}))
