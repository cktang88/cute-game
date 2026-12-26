import test from 'node:test'
import assert from 'node:assert/strict'
import { FogChanges } from '../src/explore/fog.ts'

test('valley mask follows only the centre of the wide fog grid', () => {
  const mask = new FogChanges(4), f = new Uint8Array(8 * 8)
  f[1] = f[7 * 8 + 7] = 1
  assert.equal(mask.read(f, 8, 4), null)
  f[4 * 8 + 3] = 1
  assert.deepEqual(mask.read(f, 8, 0), { x: 1, y: 2, w: 1, h: 1 })
  assert.equal(mask.read(f, 8, 0), null)
  f[3 * 8 + 5] = 1
  assert.deepEqual(mask.read(f, 8, 1), { x: 2, y: 0, w: 2, h: 3 })
})

test('a different save can hide cells and reveal others in one redraw', () => {
  const mask = new FogChanges(8), f = new Uint8Array(64)
  f[0] = f[2 * 8 + 1] = 1
  assert.deepEqual(mask.read(f, 8, 1), { x: 0, y: 0, w: 3, h: 4 })
  const loaded = new Uint8Array(64)
  loaded[63] = 1
  assert.deepEqual(mask.read(loaded, 8, 1), { x: 0, y: 0, w: 8, h: 8 })
  assert.equal(mask.read(loaded, 8, 10), null)
  loaded.fill(0)
  assert.deepEqual(mask.read(loaded, 8, 1), { x: 6, y: 6, w: 2, h: 2 })
})
