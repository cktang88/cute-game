import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Frustum, Matrix4, PerspectiveCamera, Scene, Vector3 } from 'three'
import { Bag, BURIED, Scatter, cullAll, onCull } from '../src/world/flora/scatter.ts'
import { dressPlant, indexPicks, pickable, savePicks, takePlant } from '../src/world/flora/picks.ts'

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

function plants(bag) {
  const geo = new BoxGeometry(1, 1, 1)
  return new Scatter('bluebell', new Scene(), [{ geo, near: 0, far: 100 }], bag, { radius: .5, shadow: { geo, far: 100 } })
}

test('a flower buried under a pass cannot be picked or made rare, even after regrowth', t => {
  const bag = new Bag()
  bag.add(1, BURIED, -8, 1, 0)
  bag.add(2, 0, -8, 1, 0)
  const s = plants(bag)
  t.after(() => { s.dispose(); indexPicks() })
  savePicks({ clock: { day: 4, hour: 9 }, save: { slice() {} } })
  indexPicks()
  assert.equal(s.total, 2)
  assert.equal(pickable(1, -8, .1), null)
  assert.equal(pickable(1, -8, 1.1)?.id, 1)
  assert.equal(dressPlant(0, { name: 'White' }), false)
  assert.equal(takePlant(0), false)
  s.clear(() => true)
  s.clear(() => false)
  s.grow(0, 1, 0, false)
  assert.equal(pickable(1, -8, .1), null)
  assert.equal(takePlant(1), true)
  assert.equal(takePlant(1), false)
})

test('whole cells and their shadows leave out cleared plants and bring them back', t => {
  const bag = new Bag()
  for (const x of [1, 2, 3]) bag.add(x, 0, -8, 1, 0)
  const s = plants(bag)
  t.after(() => s.dispose())
  const cam = new PerspectiveCamera(65, 2, .1, 200)
  const planes = new Frustum().setFromProjectionMatrix(new Matrix4().copy(cam.projectionMatrix)).planes
  function check(xs) {
    s.cull(planes, cam.position)
    for (const d of [s.draws[0], s.shadow]) {
      assert.equal(d.mesh.visible, !!xs.length)
      assert.equal(d.n, xs.length)
      assert.deepEqual(xs.map((_, j) => d.buf.array[j * 8]), xs)
    }
  }
  check([1, 2, 3])
  s.clear(x => x === 2)
  check([1, 3])
  s.clear(() => true)
  check([])
  s.clear(() => false)
  check([1, 2, 3])
})

test('turns, short steps and teleports keep the same plants and offscreen shadows', t => {
  const bag = new Bag(), geo = new BoxGeometry(1, 1, 1)
  bag.add(0, 0, -20, 1, 0)
  bag.add(0, 0, 19, 1, 0)
  bag.add(0, 0, -34, 1, 0)
  for (let j = 0; j < 72; j++) bag.add(200 + 10 * j, 0, -20, 1, 0)
  const s = new Scatter('fern', new Scene(), [{ geo, near: 0, far: 14 }], bag, { radius: .5, cell: 6, shadow: { geo, far: 27 } })
  t.after(() => s.dispose())
  const cam = new PerspectiveCamera(60, 1, .1, 200)
  function at(x, z, yaw, shown, shadows) {
    cam.position.set(x, 0, z); cam.rotation.y = yaw; cam.updateMatrixWorld()
    s.cull(new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes, cam.position)
    const rows = d => Array.from({ length: d.n }, (_, i) => [d.buf.array[i * 8], d.buf.array[i * 8 + 2]])
    assert.deepEqual(rows(s.draws[0]), shown)
    assert.deepEqual(rows(s.shadow), shadows)
  }
  at(0, 0, 0, [], [[0, -20], [0, 19]])
  at(0, -8, 0, [[0, -20]], [[0, -20], [0, 19], [0, -34]])
  at(0, 7, Math.PI, [[0, 19]], [[0, -20], [0, 19]])
  at(200, -8, 0, [[200, -20]], [[200, -20], [210, -20], [220, -20]])
  at(0, -8, 0, [[0, -20]], [[0, -20], [0, 19], [0, -34]])
})
