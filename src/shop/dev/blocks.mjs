/* The connection test for the building blocks: every cut in every setting, every ornament, tassel and chain, each alone.
 * node src/shop/dev/blocks.mjs [set|ornament|other] */
import { spawnSync } from 'node:child_process'
if (!process.execArgv.includes('--experimental-transform-types')) process.exit(spawnSync(process.execPath, ['--experimental-transform-types', '--no-warnings', ...process.argv.slice(1)], { stdio: 'inherit' }).status ?? 1)
globalThis.window ??= globalThis
const { inspect } = await import('../jewelry/check.ts'), { Smith, V, at, watch } = await import('../jewelry/smith.ts'), S = await import('../jewelry/spec.ts'); watch.on = true
const only = process.argv[2]; let bad = 0, n = 0; const seen = new Map()
const test = (name, group, f, mm = 0.018, root) => {
  const s = f(), m = inspect(s.made, mm), out = []; n++
  for (const g of m.groups) out.push(`loose ${g.who.slice(0, 3).join('+')} ${g.gap.toFixed(2)}`); for (const g of m.sunk) out.push(`deep ${g.who} ${g.depth.toFixed(2)}`)
  if (root) { let d = 9; for (const o of s.made) if (!o.stone) { const p = o.g.attributes.position; for (let i = 0; i < p.count; i++) d = Math.min(d, Math.hypot(p.getX(i) - root.x, p.getY(i) - root.y, p.getZ(i) - root.z)) } if (d > root.r) out.push(`root ${(d / mm).toFixed(2)} mm away`) }
  if (out.length) bad++; for (const o of out) { const k = group + ': ' + o.replace(/ [\d.]+( mm away)?$/, ''), e = seen.get(k) ?? { n: 0, v: '', at: [] }; e.n++; e.v = o.match(/[\d.]+/g).at(-1); if (e.at.length < 4) e.at.push(name); seen.set(k, e) }
}
if (!only || only === 'set') for (const metal of ['gold', 'grass']) for (const k of S.SETTINGS) for (const c of S.CUTS) for (const [z, up] of [[0.21, 1], [0.13, 0], [0.09, 0], [0.06, 0]])
  test(`${metal} ${c} ${z}`, `${metal} ${k}`, () => { const s = new Smith(metal, k, 'kingfisher'); s.set({ g: 'jade', cut: c }, V(0, 0, 0), up ? V(0, 1, 0) : V(0, 0, 1), z, up ? V(0, 0, 1) : V(0, 1, 0)); return s })
if (!only || only === 'ornament') for (const metal of ['gold', 'grass']) for (const d of S.DETAILS) if (d !== 'plain') for (const [L, r] of [[0.3, 0.021], [0.17, 0.015], [0.105, 0.011]])
  test(`${metal} ${L}`, `${metal} ${d}`, () => { const s = new Smith(metal, 'claw', 'kingfisher'); s.ornament(d, L, at(0, 0, 0), r); return s }, 0.018, { x: 0, y: 0, z: 0, r: r * 1.6 })
if (!only || only === 'other') for (const metal of ['gold', 'grass']) {
  test('tassel', metal, () => { const s = new Smith(metal, 'claw', 'bright'); s.tassel(V(0, 0, 0), 0.26); return s }); test('knot', metal, () => { const s = new Smith(metal, 'claw', 'bright'); s.knot(0.05, at(0, 0, 0)); return s })
  for (const r of [0.0125, 0.0085]) test('chain ' + r, metal, () => { const s = new Smith(metal, 'claw', 'bright'); s.chain([V(0, 0, 0), V(0.1, -0.2, 0), V(0.3, -0.25, 0.05)], r); return s })
  test('ruyi', metal, () => { const s = new Smith(metal, 'claw', 'kingfisher'); s.ruyi(0.1, at(0, 0, 0)); return s }); test('leaf', metal, () => { const s = new Smith(metal, 'claw', 'bright'); s.leaf(0.1, at(0, 0, 0)); return s }); test('petal', metal, () => { const s = new Smith(metal, 'claw', 'kingfisher'); s.enamel(() => s.petal(0.1, 0.04, 0.03, at(0, 0, 0))); return s })
  test('wire', metal, () => { const s = new Smith(metal, 'claw', 'bright'); s.wire([V(0, 0, 0), V(0.1, -0.2, 0), V(0.3, -0.25, 0.05)], 0.02); return s })
}
for (const [k, e] of [...seen].sort((a, b) => b[1].n - a[1].n)) console.log(`${String(e.n).padStart(4)}  ${k}  ${e.v}  [${e.at.join(', ')}]`)
console.log(`${n} blocks, ${bad} with faults`); process.exit(bad ? 1 : 0)
