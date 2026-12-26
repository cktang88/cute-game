// node --experimental-strip-types --test tools/rock-detail.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Sphere, Vector3 } from 'three'
import { rng } from '../src/world/maths.ts'
import { block } from '../src/world/rock/kit.ts'
import { placed, skin } from '../src/world/rock/stack.ts'
import { pack, refine, valleyGround } from '../src/world/rock/detail.ts'

test('valley samples at the centre, on a slope and at the grid edge', () => {
  const GRID = 513, HALF = 256, h = new Float32Array(GRID * GRID), sample = valleyGround(h)
  for (let i = 0; i < h.length; i++) h[i] = (i % GRID) - HALF + 2 * (Math.floor(i / GRID) - HALF)
  for (const [x, z] of [[0, 0], [1 - HALF, .5 - HALF], [-47.25, 114.875], [HALF - .25, 22.75]]) {
    assert.equal(sample(x, z), x + 2 * z)
  }
  assert.throws(() => sample(0, HALF), RangeError)
})

for (const low of [true, false]) test('cliff tile survives transfer with every detail level intact (' + (low ? 'low' : 'full') + ')', () => {
  const r = rng(271)
  const blocks = [0, 1.75, 4].map((x, i) => ({
    x, z: 0, y0: 0, y1: 2, bevel: .1, seed: i,
    solids: [placed(block(r, [2, 2, 2]), .1, .02, -.02, [x, 0, 0])],
  }))
  const indices = [0, 1], only = new Set(indices.map(i => blocks[i])), ground = (x, z) => .2 * x - z / 5
  const levels = (low ? [1, 2] : [0, 1, 2]).map(l => skin(blocks, l, ground, undefined, only))
  const tile = { indices, low, far: pack([levels.at(-1)]) }
  const job = refine(structuredClone(blocks), structuredClone(tile), ground)
  let step
  do { step = job.next() } while (!step.done)
  const p = step.value.stone, copy = structuredClone(p, { transfer: [p.P.buffer, p.N.buffer, p.S.buffer, p.I.buffer] })
  assert.equal(p.I.length, 0)
  assert.ok(tile.far.I.length > 0)
  const box = new Box3().copy(copy.box), sphere = new Sphere().copy(copy.sphere)
  let vertex = 0, start = 0
  for (const [i, level] of levels.entries()) {
    assert.equal(copy.from[i], start)
    assert.equal(copy.count[i], level.I.length)
    assert.deepEqual(copy.I.slice(start, start + level.I.length), Uint32Array.from(level.I, k => k + vertex))
    for (const [key, stride] of [['P', 3], ['N', 3], ['S', 4]]) {
      assert.deepEqual(copy[key].slice(vertex * stride, vertex * stride + level[key].length), new Float32Array(level[key]))
    }
    vertex += level.P.length / 3; start += level.I.length
  }
  assert.equal(copy.I.length, start)
  for (let v = 0; v < copy.P.length; v += 3) {
    const xyz = new Vector3().fromArray(copy.P, v)
    assert.ok(box.containsPoint(xyz))
    assert.ok(sphere.distanceToPoint(xyz) < 1e-6)
  }
})
