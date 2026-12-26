// node --experimental-strip-types --test tools/receivers.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { Receivers } from '../src/world/receivers.ts'

test('keep an off-screen caster that can shade the view, reject one casting away', () => {
  const cam = new PerspectiveCamera(90, 1, 0.1, 1000)
  const receivers = new Receivers()
  receivers.set(cam, new Vector3(1, 0, 0), 0.1, 30)
  assert(receivers.sees(60, 0, -5, 1))
  assert(!receivers.sees(-60, 0, -5, 1))
  assert(!receivers.sees(0, 0, -35, 1))
  assert(receivers.sees(0, 0, -30.5, 1))
  assert(!receivers.sees(0, 0, 1, 0.1))
  receivers.set(cam, new Vector3(0, 1, 0), 25, 80)
  assert(receivers.sees(0, 100, -30, 1))
  assert(!receivers.sees(0, -100, -30, 1))
  assert(!receivers.sees(0, 100, -15, 1))
})

test('a ray from any visible point to the light stays eligible, including grazing angles', () => {
  let seed = 7832
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  const receivers = new Receivers()
  for (let i = 0; i < 100; i++) {
    const cam = new PerspectiveCamera(15 + random() * 85, 0.4 + random() * 3.1, 0.15, 4800)
    cam.position.set(random() * 1500 - 750, random() * 150 - 50, random() * 1500 - 750)
    cam.rotation.set(random() * 3 - 1.5, random() * 6.28, random() * 0.1)
    cam.updateMatrixWorld()
    const light = new Vector3(random() - 0.5, i % 3 === 0 ? 0.001 : random(), random() - 0.5).normalize()
    const from = i % 2 ? 29 : 0.15, to = i % 2 ? 130 : 35
    receivers.set(cam, light, from, to)
    for (let j = 0; j < 200; j++) {
      const depth = from + (to - from) * random()
      const px = (j % 5 ? 2 * random() - 1 : 1) / cam.projectionMatrix.elements[0]
      const py = (j % 7 ? 2 * random() - 1 : -1) / cam.projectionMatrix.elements[5]
      const p = new Vector3(px * depth, py * depth, -depth).applyMatrix4(cam.matrixWorld)
      const r = random() * 15
      p.addScaledVector(light, random() * 200)
      p.addScaledVector(new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), r)
      assert(receivers.sees(p.x, p.y, p.z, r + 1e-6), 'lost visible shadow for view ' + i + ' sample ' + j)
    }
  }
})
