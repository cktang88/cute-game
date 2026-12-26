// node --experimental-strip-types --test tools/mirror-query.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { MirrorQuery } from '../src/world/mirrorQuery.ts'

function scene() {
  const camera = new PerspectiveCamera(), log = []
  const gl = {
    canvas: new EventTarget(), ANY_SAMPLES_PASSED_CONSERVATIVE: 1,
    QUERY_RESULT_AVAILABLE: 2, QUERY_RESULT: 3,
    createQuery: () => ({}),
    beginQuery() { log.push('start') }, endQuery() { log.push('end') }, deleteQuery() { log.push('delete') },
    getQueryParameter(_, key) {
      if (key === 2) return gl.ready
      assert.equal(gl.ready, true)
      log.push('read')
      return gl.result
    },
  }
  const mirror = new MirrorQuery(gl)
  function frame(day = 0) {
    camera.updateMatrixWorld()
    const reuse = mirror.reuse(camera, day)
    mirror.begin(); mirror.end()
    return reuse
  }
  return { camera, frame, gl, log, mirror }
}
test('only a completed zero-sample result permits mirror reuse', () => {
  const { frame, gl, log } = scene()
  for (let i = 0; i < 8; i++) assert.equal(frame(), false)
  assert.deepEqual(log, ['start', 'end'])
  gl.ready = true; gl.result = 0
  assert.equal(frame(), true)
  assert.deepEqual(log, ['start', 'end', 'read', 'delete', 'start', 'end'])
  gl.result = 1
  assert.equal(frame(), false)
  const n = log.length
  for (let i = 0; i < 24; i++) assert.equal(frame(), false)
  assert.equal(log.length, n)
})
test('camera, projection, light, resize and context changes invalidate even pending results', () => {
  for (const kind of ['move', 'turn', 'zoom', 'jump', 'resize', 'lost']) {
    const { camera, frame, gl, mirror } = scene()
    gl.ready = true; gl.result = false
    assert(!frame()); assert(!frame()); assert(frame())
    if (kind === 'move') camera.position.x = 1
    if (kind === 'turn') camera.rotation.y = .01
    if (kind === 'zoom') { camera.fov = 22; camera.updateProjectionMatrix() }
    if (kind === 'resize') mirror.invalidate()
    if (kind === 'lost') gl.canvas.dispatchEvent(new Event('webglcontextlost'))
    assert(!frame(kind === 'jump' ? 1 : 0), kind)
  }
})
test('a stationary occluder cannot freeze the image indefinitely', () => {
  const { frame, gl, camera } = scene()
  gl.ready = true; gl.result = false
  let held = 0, longest = 0
  for (let i = 0; i < 125; i++) {
    held = frame() ? held + 1 : 0
    longest = Math.max(held, longest)
  }
  assert.equal(longest, 15)
  camera.position.x = .0008
  assert(frame())
  camera.position.x += .0008
  assert(!frame())
})
