import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, Sphere, Vector3 } from 'three'
import { Fuse } from '../src/core/fuse.ts'

test('a first view of member zero uploads the unsigned draw IDs once', () => {
  const mat = new MeshBasicMaterial(), scene = new Scene(), cam = new PerspectiveCamera(60, 1, .1, 100)
  const list = [0, 12, 24].map(x => {
    const m = new Mesh(new PlaneGeometry(), mat)
    m.position.set(x, 0, -3)
    scene.add(m)
    return { m, shape: { cells: [{ sph: new Sphere(new Vector3(), .8), lv: [m.geometry.index.array] }], level: () => 0 } }
  })
  scene.updateMatrixWorld()
  const f = new Fuse(list, () => cam)
  f.fill(Infinity)
  f.start(scene)
  const draw = x => {
    cam.position.x = x
    cam.updateMatrixWorld()
    f.onBeforeRender(null, scene, cam)
    assert.equal(f._multiDrawCount, 1)
    assert.equal(f._indirectTexture.image.data[0], x / 12)
    return f._indirectTexture.version
  }
  const first = draw(0)
  assert.ok(first > 0, 'zero is a valid ID and still needs a texture')
  assert.equal(draw(0), first)
  assert.ok(draw(12) > first)
})
