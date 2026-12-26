import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, BufferAttribute, BufferGeometry, MeshBasicMaterial, OrthographicCamera, PerspectiveCamera, Sphere, Vector3 } from 'three'
import { Many, mirrorSees } from '../src/core/many.ts'

const piece = (i, x, y, z, w = .5, h = .5) => {
  const box = new Box3(new Vector3(x - w, y - h, z - .5), new Vector3(x + w, y + h, z + .5))
  return { sph: box.getBoundingSphere(new Sphere()), box, lv: [[i * 6, 6]] }
}
function batch(pieces, type = Uint32Array) {
  const cam = new PerspectiveCamera(90, 1, .1, 100)
  const g = new BufferGeometry().setIndex(new BufferAttribute(new type(pieces.length * 6), 1))
  const m = new Many(g, new MeshBasicMaterial(), pieces, () => 0, () => cam)
  const read = () => Array.from(m._multiDrawStarts.slice(0, m._multiDrawCount), (x, i) => [x, m._multiDrawCounts[i]])
  return { cam, m, read, draw: (c = cam) => { m.onBeforeRender(null, null, c); return read() } }
}

test('long strips outside the lens are rejected even when their spheres overlap', () => {
  const { m, draw } = batch([piece(0, 0, 15, -10, 30, .1), piece(1, 0, 9.8, -10, 30, .1)])
  assert.deepEqual(draw(), [[24, 6]])
  m.scale.set(2, .5, 1); m.updateMatrixWorld()
  assert.equal(draw().length, 2)
  m.rotation.z = Math.PI / 2; m.updateMatrixWorld()
  assert.equal(draw().length, 2)
  m.position.x = -50; m.updateMatrixWorld()
  assert.deepEqual(draw(), [])
})

test('join only contiguous visible index ranges and keep byte offsets correct', () => {
  for (const type of [Uint16Array, Uint32Array]) {
    const s = type.BYTES_PER_ELEMENT
    const { m, draw } = batch([0, 0, 21, 0, 0].map((x, i) => piece(i, x, 0, -8)), type)
    m.contiguous = true
    assert.deepEqual(draw(), [[0, 12], [18 * s, 12]])
    m.level = i => i === 3 ? -1 : 0
    assert.deepEqual(draw(), [[0, 12], [24 * s, 6]])
    m.level = () => -1
    assert.deepEqual(draw(), [])
  }
})

test('mirror and shadow tests still receive world space spheres', () => {
  const { m, draw, cam, read } = batch([piece(0, -10, 0, -8), piece(1, -7, 0, -8)])
  m.position.x = 10; m.updateMatrixWorld()
  const light = new OrthographicCamera(-6, 6, 6, -6, .1, 50)
  try {
    mirrorSees.test = w => w.center.x > 0
    assert.deepEqual(draw(light), [[24, 6]])
    assert.equal(draw(cam).length, 2)
    m.casts = w => w.center.x === 0
    m.onBeforeShadow(null, null, cam, light)
    assert.deepEqual(read(), [[0, 6]])
  } finally { mirrorSees.test = null }
})
