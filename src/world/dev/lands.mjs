// node src/world/dev/lands.mjs : the weights add up, borders are 80 to 110 m wide, snow never touches the Amberlands.
import assert from 'node:assert/strict'
import { LANDS, WIDE_HALF, landAt, landIdAt, land } from '../lands.ts'
import { LANDS as HEARD } from '../../ui/audio/lands.ts'
const ids = LANDS.map(l => l.id), at = (x, z) => ({ ...landAt(x, z) })
assert.deepEqual([...ids].sort(), [...HEARD].sort(), 'same ids as the audio stream')
for (const l of LANDS) for (const n of l.next) assert(land(n).next.includes(l.id), `${l.id} and ${n} name each other`)
assert(!land('whitecap').next.includes('amber') && !land('amber').next.includes('whitecap'))

const area = Object.fromEntries(ids.map(i => [i, 0])), snow = [], dry = []; let steepest = 0, n = 0
const t0 = performance.now()
for (let z = -WIDE_HALF; z <= WIDE_HALF; z += 4) for (let x = -WIDE_HALF; x <= WIDE_HALF; x += 4) { landAt(x, z); n++ }
const ns = (performance.now() - t0) * 1e6 / n
for (let z = -WIDE_HALF; z <= WIDE_HALF; z += 4) for (let x = -WIDE_HALF; x <= WIDE_HALF; x += 4) {
  const w = at(x, z), e = at(x + 1, z), s = at(x, z + 1); let sum = 0
  const here = ids.filter(i => w[i] > 0)
  for (const i of ids) { assert(w[i] >= 0 && w[i] <= 1); sum += w[i]; steepest = Math.max(steepest, Math.hypot(e[i] - w[i], s[i] - w[i])) }
  assert(Math.abs(sum - 1) < 1e-9, `sum ${sum} at ${x},${z}`)
  if (Math.hypot(x, z) <= 236) assert.equal(w.valley, 1)
  for (const a of here) for (const b of here) if (a !== b && a !== 'valley' && b !== 'valley') assert(land(a).next.includes(b), `${a} beside ${b} at ${x},${z}`)
  if (w.whitecap > 0) snow.push([x, z, w.whitecap]); if (w.amber > 0) dry.push([x, z, w.amber])
  area[landIdAt(x, z)] += 16
}
// 1.5 / width is the steepest a border of that width gets
assert(steepest < 1.5 / 58, `a border is only ${(1.5 / steepest).toFixed()} m wide somewhere`)
// any trace at all, and where either is enough to be noticed (a tenth)
const apart = min => { let g = Infinity; for (const p of snow) if (p[2] > min) for (const q of dry) if (q[2] > min) g = Math.min(g, Math.hypot(p[0] - q[0], p[1] - q[1])); return g }
const trace = apart(0), gap = apart(0.1)
assert(trace > 150 && gap > 220, `snow is ${gap} m from the Amberlands, traces ${trace} m`)
for (const l of LANDS) for (let k = 0; k < 36; k++) for (const f of [0, 0.5, 1]) assert(at(l.x + Math.cos(k / 5.73) * l.reach * f, l.z + Math.sin(k / 5.73) * l.reach * f)[l.id] > 0.99, `${l.id}: reach too long`)
// widths, measured across each border at three distances
const widths = []
for (const r of [330, 420, 500]) { let run = 0 // starts inside the Amberlands, not on a border
  for (let a = 0.5; a < 0.5 + Math.PI * 2; a += 1 / r) { const w = at(Math.cos(a) * r, Math.sin(a) * r), m = Math.max(...ids.map(i => w[i] / (1 - w.valley || 1)))
    if (m < 1 - 1e-6) run++; else if (run) { if (run > 5) widths.push(run); run = 0 } } }
assert(widths.length === 18 && Math.min(...widths) >= 58 && Math.max(...widths) <= 115, `border widths ${widths}`)
console.log(`ok. ${ns.toFixed()} ns a call; narrowest border ${(1.5 / steepest).toFixed()} m; along the circle ${Math.min(...widths)} to ${Math.max(...widths)} m; snow to Amberlands ${gap.toFixed()} m, last traces ${trace.toFixed()} m`)
console.log('hectares:', Object.entries(area).map(([k, v]) => `${k} ${(v / 1e4).toFixed(1)}`).join(', '))
