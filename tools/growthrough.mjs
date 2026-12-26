/* Which plants grow through paths, walls, seats, stairs and decks: node tools/growthrough.mjs [quality] [--list] . Counts by kind, and the worst places. */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: process.argv[2]?.startsWith('-') ? 'high' : process.argv[2] ?? 'high' })
const { hits: out } = await g.page.evaluate(async () => {
  const { all } = await import('/src/world/flora/scatter.ts'), { heightAt, pathDist } = await import('/src/world/layout.ts'), { treeList } = await import('/src/world/flora/api.ts'), W = __game.ctx.spaces.world; for (let i = 0; i < 9000 && !window.__weeded; i++) __game.step(0.02, 0.02)
  // Trees and stones bring their own bodies: those are not things to keep clear of.
  const own = new Set(), key = (x, z) => Math.round(x * 4) + ',' + Math.round(z * 4); for (const t of treeList()) own.add(key(t.x, t.z)); for (const s of all) if (/^(rock|stone|log|stump)/.test(s.name)) for (let i = 0; i < s.total; i++) own.add(key(s.data[i * 8], s.data[i * 8 + 2]))
  const grid = new Map(), C = 8; for (const c of W.colliders) { if (own.has(key(c.x, c.z)) || (c.kind === 'circle' && c.r > 12)) continue; const R = c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz); if (R > 40) continue; for (let i = Math.floor((c.x - R) / C); i <= (c.x + R) / C; i++) for (let j = Math.floor((c.z - R) / C); j <= (c.z + R) / C; j++) { const k = i + ',' + j; (grid.get(k) ?? grid.set(k, []).get(k)).push(c) } }
  const hits = []
  for (const s of all) { if (/shade$|^grass|far$|^land:/.test(s.name)) continue; for (let i = 0; i < s.total; i++) { const o = i * 8, size = s.data[o + 3]; if (!(size > 0.05)) continue; const x = s.data[o], y = s.data[o + 1], z = s.data[o + 2]; if (Math.abs(x) > 230 || Math.abs(z) > 230) continue
    let why = ''; const lies = /^(leaves|petals|needles|twigs|cones|husks|pebbles|clover|moss|dock)/.test(s.name)
    if (!lies && pathDist(x, z) < 0.9 && Math.abs(y - heightAt(x, z)) < 0.4) why = 'path'
    else { const top = W.groundAt(x, z, y + 1.6); if (top - y > 0.12 && top - y < s.tall * size + 0.1 && top - heightAt(x, z) > 0.12) why = 'under a floor' }
    if (why === 'under a floor' && !s.name.endsWith(':guest') && Math.abs(y - heightAt(x, z)) > 0.4) why = '' // stands on it, or on a ledge
    if (!why && !lies && Math.abs(y - heightAt(x, z)) < 0.4) for (const c of grid.get(Math.floor(x / C) + ',' + Math.floor(z / C)) ?? []) { if ((c.y0 ?? -99) > y + 0.4 || (c.y1 ?? 999) < y + 0.12) continue; const dx = x - c.x, dz = z - c.z; if (c.kind === 'circle' ? Math.hypot(dx, dz) < c.r - 0.06 : (() => { const a = c.yaw ?? 0, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(u) < c.hx - 0.04 && Math.abs(v) < c.hz - 0.04 })()) { why = 'inside a ' + c.kind; break } }
    if (why) hits.push([s.name.replace(/:\w+$/, m => m === ':guest' ? m : ''), why, +x.toFixed(1), +y.toFixed(1), +z.toFixed(1), +size.toFixed(2)]) } }
  return { hits }
})
const by = (f) => Object.entries(out.reduce((o, h) => { const k = f(h); o[k] = (o[k] ?? 0) + 1; return o }, {})).sort((a, b) => b[1] - a[1])
console.log(out.length, 'plants', by(h => h[1]).map(e => e.join(' ')).join(', '))
for (const w of ['path', 'under a floor', 'inside a box', 'inside a circle']) { const l = out.filter(h => h[1] === w); if (l.length) console.log(w + ':', Object.entries(l.reduce((o, h) => { o[h[0]] = (o[h[0]] ?? 0) + 1; return o }, {})).sort((a, b) => b[1] - a[1]).slice(0, 16).map(e => e.join(' ')).join(', ')) }
console.log('places (16 m squares):', by(h => h[1] + ' ' + Math.round(h[2] / 16) * 16 + ',' + Math.round(h[4] / 16) * 16).slice(0, 26).map(e => e.join(' ')).join(' | ')); if (process.argv.includes('--list')) for (const h of out) console.log(h.join(' '))
await g.close()
