// node --experimental-strip-types --test tools/clouds.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { createSky, updateSky, skyUniforms } from '../src/world/sky.ts'
import { day } from '../src/world/daylight.ts'

for (const [quality, columns, rows] of [['low', 8, 8], ['medium', 12, 8], ['high', 16, 10]]) {
  test(quality + ' fixed sky refreshes once per jump and resumes with one tile per frame', () => {
    const draws = []
    let target
    const renderer = {
      shadowMap: { autoUpdate: true },
      setRenderTarget(r) { target = r },
      render(mesh) {
        if (!mesh.material.uniforms.uDrift) return
        const { width, height, scissor } = target
        draws.push([scissor.x / width, scissor.y / height, scissor.z / width, scissor.w / height])
      },
    }
    const ctx = { quality, renderer, uniforms: { uTime: { value: 1 } }, spaces: { world: { scene: new Scene() } }, clock: { day: 7, night: 0 } }
    createSky(ctx)
    const step = () => updateSky(ctx, 1 / 30)
    step()
    assert.deepEqual(draws, [[0, 0, 1, 1]])
    assert.equal(skyUniforms.uCloudA.value, skyUniforms.uCloudB.value)
    for (let i = 0; i <= columns * rows; i++) step()
    assert.equal(draws.length, 1)
    for (let i = 0; i < columns * rows; i++) {
      step()
      const k = (i * 37) % (columns * rows)
      assert.deepEqual(draws[i + 1], [(k % columns) / columns, Math.floor(k / columns) / rows, 1 / columns, 1 / rows])
    }
    step()
    assert.notEqual(skyUniforms.uCloudA.value, skyUniforms.uCloudB.value)
    assert.equal(skyUniforms.uCloudMix.value, 0)
    step()
    day.jumpId++; step()
    assert.deepEqual(draws.at(-1), [0, 0, 1, 1])
    assert.equal(draws.length, columns * rows + 3)
    assert.equal(skyUniforms.uCloudMix.value, 1)
    assert.equal(renderer.shadowMap.autoUpdate, true)
  })

  test(quality + ' in play spreads a time jump over several frames, including during the first sweep', () => {
    const draws = []
    let target
    const renderer = {
      shadowMap: { autoUpdate: true },
      setRenderTarget(r) { target = r },
      render(mesh) {
        if (mesh.material.uniforms.uDrift) draws.push(target.scissor.toArray().join(','))
      },
    }
    const ctx = { quality, renderer, uniforms: { uTime: { value: 1 } }, spaces: { world: { scene: new Scene() } }, clock: { day: 7, night: 0 } }
    const original = globalThis.location
    try {
      globalThis.location = { search: '?play=1' }
      createSky(ctx)
    } finally {
      if (original === undefined) delete globalThis.location
      else globalThis.location = original
    }
    const step = () => updateSky(ctx, 1 / 30)
    step(); step()
    assert.equal(draws.length, 1)
    const previous = skyUniforms.uCloudB.value
    draws.length = 0; day.jumpId++
    const total = columns * rows, burst = Math.ceil(total / 20)
    for (let i = 0; i < 20 && draws.length < total; i++) {
      const was = draws.length
      step()
      assert.equal(draws.length - was, Math.min(burst, total - was))
      assert.equal(skyUniforms.uCloudB.value, previous)
    }
    assert.equal(new Set(draws).size, total)
    step()
    assert.notEqual(skyUniforms.uCloudB.value, previous)
    assert.equal(skyUniforms.uCloudMix.value, 0)
    step()
    assert.equal(draws.length, total + 1)
  })
}
