// node --experimental-strip-types --test tools/water-view.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, BufferGeometry, Float32BufferAttribute, Frustum, Matrix4, PerspectiveCamera, Vector3, Vector4 } from 'three'
import { ValleyRidges, WaterView } from '../src/world/waterView.ts'

function ridge(axis, opening) {
  const grid = new Float32Array(65 ** 2).fill(-1)
  for (let i = 0; i < 65; i++) {
    const k = axis === 'x' ? i * 65 + 32 : 32 * 65 + i
    grid[k] = i === opening ? -2 : 5
  }
  return grid
}
const box = (x, z) => new Box3(new Vector3(x - 4, 0, z - 4), new Vector3(x + 4, 0, z + 4))
test('a ridge must hide both edges of the water at every terrain LOD', () => {
  for (const [x, z] of [[20, 0], [-20, 0], [0, 20], [0, -20]]) {
    const axis = x ? 'x' : 'z', eye = new Vector3(x, 6, z), tile = box(-x, -z)
    const hills = new ValleyRidges(ridge(axis))
    assert(hills.above(eye))
    assert(hills.hides(eye, tile))
    assert(!hills.hides(eye, box(x, z)))
    assert(!hills.hides(new Vector3(x, 14, z), tile))
    for (const gap of [30, 32, 34]) assert(!new ValleyRidges(ridge(axis, gap)).hides(eye, tile))
    assert(!hills.above(new Vector3(0, 1, 0)))
    assert(!hills.above(new Vector3(90, 9, 0)))
  }
})

function patch(x, z) {
  return [x, 0, z, x + 4, 0, z, x, 0, z + 4, x + 4, 0, z + 4]
}
function water(...patches) {
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(patches.flat(), 3))
  g.setIndex(patches.flatMap((_, i) => [0, 2, 1, 1, 2, 3].map(v => v + i * 4)))
  return new WaterView(g, ridge('z'))
}
function view(eye, goal) {
  const cam = new PerspectiveCamera(50, 1.6, .15, 4800)
  cam.position.copy(eye); cam.lookAt(goal); cam.updateMatrixWorld()
  return new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
}
test('separate patches can miss the frustum even when their union intersects it', () => {
  const eye = new Vector3(0, 6, 20), target = new Vector3(0, 0, 9)
  const lake = water(patch(-28, 8), patch(24, 8))
  assert(!lake.visible(view(eye, target), eye))
  assert(lake.visible(view(eye, target.set(26, 0, 9)), eye))
  const behind = water(patch(-2, -22))
  assert(!behind.visible(view(eye, target.set(0, 0, -20)), eye))
  eye.y = 16
  assert(behind.visible(view(eye, target), eye))
})
test('mirror scissor contains all perturbed water lookups with a texel to spare', () => {
  const lake = water(patch(-2, 8)), eye = new Vector3(0, 6, 20)
  assert(lake.visible(view(eye, new Vector3(0, 0, 9)), eye))
  const m = new Matrix4().set(1, 0, 0, 12, 0, 0, .25, 8, 0, 0, 1, 0, 0, 0, -1, 34)
  for (const [w, h] of [[913, 547], [220, 122], [2, 2]]) {
    const rect = lake.scissor(m, w, h, new Vector4())
    assert(rect.z <= w && rect.w <= h)
    if (w > 10) assert(rect.z * rect.w < w * h * .5)
    for (let x = -2; x <= 2; x += .25) for (let z = 8; z <= 12; z += .25) {
      const p = new Vector3(x, 0, z).applyMatrix4(m)
      for (const q of [-1, 1]) {
        const a = (p.x + q * .05) * w, b = (p.y + q * .16) * h
        assert(a >= rect.x && a <= rect.x + rect.z && b >= rect.y && b <= rect.y + rect.w)
      }
    }
  }
  m.elements[15] = 9
  assert.deepEqual(lake.scissor(m, 220, 122, new Vector4()).toArray(), [0, 0, 220, 122])
})
