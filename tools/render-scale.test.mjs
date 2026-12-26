// node --experimental-strip-types --test tools/render-scale.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { RenderScale } from '../src/core/renderScale.ts'
import { GpuTime } from '../src/core/gpuTime.ts'

function run(scale, duration, ms, cpu = 3, gpu) {
  for (let t = 0; t < duration; t += ms) scale.sample(ms, cpu, gpu)
}

test('steady 60 Hz, occasional hitches, hidden tabs and panels stay sharp', () => {
  const s = new RenderScale(1.75)
  for (let i = 0; i < 1800; i++) s.sample(i % 120 === 0 ? 120 : 16.67, 2)
  s.sample(5000, 0)
  for (let i = 0; i < 10; i++) { run(s, 1400, 40); s.pause() }
  assert.equal(s.ratio, 1.75)
})
test('CPU-heavy updates and a fast GPU do not trigger a resolution drop', () => {
  const s = new RenderScale(1.75)
  run(s, 10000, 38, 23)
  run(s, 10000, 33, 3, 9)
  assert.equal(s.ratio, 1.75)
})
test('high DPI steps down under sustained pressure and recovers slowly', () => {
  const s = new RenderScale(1.75)
  run(s, 3400, 39, 3, 36)
  assert.equal(s.ratio, 1.5)
  run(s, 2450, 30, 3, 29)
  assert.equal(s.ratio, 1.25)
  run(s, 2450, 24, 3, 22)
  assert.equal(s.ratio, 1)
  run(s, 9000, 16.67, 3, 9)
  assert.equal(s.ratio, 1)
  run(s, 6000, 16.67, 3, 9)
  assert.equal(s.ratio, 1.25)
  run(s, 9000, 16.67, 3, 9)
  assert.equal(s.ratio, 1.25)
  run(s, 65000, 16.67, 3, 9)
  assert.equal(s.ratio, 1.75)
})
test('no GPU timer and an unchanged 30 Hz cap undo a trial, then back off', () => {
  const s = new RenderScale(1.75)
  run(s, 3300, 33.33)
  assert.equal(s.ratio, 1.5)
  run(s, 3500, 33.33)
  assert.equal(s.ratio, 1.75)
  run(s, 30000, 33.33)
  assert.equal(s.ratio, 1.75)
})
test('never exceeds the original cap or lowers a 1x display', () => {
  for (const n of [1, .9, 1.25, 1.4, 1.5, 1.75]) {
    const s = new RenderScale(n)
    for (const frame of [42, 32, 25, 18, 16, 9]) {
      run(s, 5000, frame)
      assert(s.ratio <= n && s.ratio >= Math.min(n, 1))
    }
  }
})

test('GPU timing is optional and never reads a pending or disjoint result', () => {
  const missing = new GpuTime({ getExtension: () => null })
  missing.begin(true); missing.end()
  assert.equal(missing.ms, undefined)
  let ready = false, disjoint = false, started = 0, ended = 0, deleted = 0, reads = 0
  const gl = {
    QUERY_RESULT_AVAILABLE: 'ready', QUERY_RESULT: 'value',
    getExtension: () => ({ TIME_ELAPSED_EXT: 'duration', GPU_DISJOINT_EXT: 'disjoint' }),
    createQuery: () => ({}), deleteQuery: () => { deleted++ },
    beginQuery: () => { started++ }, endQuery: () => { ended++ },
    getParameter: () => disjoint,
    getQueryParameter(_, name) {
      if (name === 'ready') return ready
      assert(ready && !disjoint)
      reads++
      return 17_500_000
    },
  }
  const timer = new GpuTime(gl), draw = () => { timer.begin(true); timer.end() }
  for (let i = 0; i < 42; i++) draw()
  assert.deepEqual([started, ended, deleted, reads], [1, 1, 0, 0])
  ready = true
  for (let i = 0; i < 6; i++) draw()
  assert.deepEqual([started, ended, deleted, reads], [1, 1, 1, 1])
  assert.equal(timer.ms, 17.5)
  disjoint = true
  for (let i = 0; i < 30; i++) draw()
  assert.deepEqual([started, ended, deleted, reads], [2, 2, 2, 1])
  assert.equal(timer.ms, undefined)
})

test('losing a WebGL context drops timer queries and restores the extension', () => {
  const canvas = new EventTarget()
  let ext = 0, starts = 0
  const timer = new GpuTime({
    canvas,
    getExtension() { ext++; return { TIME_ELAPSED_EXT: 'duration' } },
    createQuery: () => ({}), beginQuery: () => { starts++ }, endQuery() {},
  })
  timer.begin(true); timer.end()
  canvas.dispatchEvent(new Event('webglcontextlost'))
  timer.begin(true); timer.end()
  assert.deepEqual([ext, starts], [1, 1])
  canvas.dispatchEvent(new Event('webglcontextrestored'))
  timer.begin(true); timer.end()
  assert.deepEqual([ext, starts], [2, 2])
})
