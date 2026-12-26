import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { cullAll, onCull } from '../src/world/flora/scatter.ts'

test('resizing a stationary view reveals plants at the new edges exactly once', () => {
  const cam = new PerspectiveCamera(52, .5, .15, 4800)
  const tree = new Vector3(8, 0, -10), seen = []
  onCull(planes => seen.push(planes.every(p => p.distanceToPoint(tree) > 0)))
  cullAll(cam); cullAll(cam)
  assert.deepEqual(seen, [false])
  cam.aspect = 2; cam.updateProjectionMatrix()
  cullAll(cam); cullAll(cam)
  assert.deepEqual(seen, [false, true])
  cam.aspect = .5; cam.updateProjectionMatrix()
  cullAll(cam)
  assert.deepEqual(seen, [false, true, false])
})
