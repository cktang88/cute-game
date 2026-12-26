// node --experimental-strip-types --test tools/save.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'

const data = new Map()
let full = false
Object.defineProperty(globalThis, 'localStorage', { value: {
  get length() { return data.size },
  getItem: key => data.get(key) ?? null,
  removeItem: key => data.delete(key),
  setItem(key, value) {
    if (full) throw new DOMException('Full', 'QuotaExceededError')
    data.set(key, value)
  },
} })
globalThis.matchMedia = () => ({ matches: false })
const { save, SAVE_KEY } = await import('../src/core/save.ts')

test('a full store leaves the last good save intact and permits retry', () => {
  let day = 1
  save.slice('day', { save: () => day, load: d => { day = d } })
  save.write()
  const first = data.get(SAVE_KEY)
  assert.equal(JSON.parse(first).day, 1)
  day++
  full = true
  try {
    assert.equal(save.write(), false)
    assert.equal(data.get(SAVE_KEY), first)
  } finally { full = false }
  assert.equal(save.write(), true)
  assert.equal(JSON.parse(data.get(SAVE_KEY)).day, 2)
})

test('one failing slice cannot erase a previously saved slice', t => {
  const error = t.mock.method(console, 'error', () => {})
  save.slice('bag', { save: () => ['apple'], load() {} })
  save.write()
  const first = data.get(SAVE_KEY)
  save.slice('bag', { save() { throw Error('incomplete') }, load() {} })
  const ok = save.write()
  assert.equal(data.get(SAVE_KEY), first)
  assert.equal(ok, false)
  assert.equal(error.mock.callCount(), 1)
})

test('serialization failure also preserves the previous save', t => {
  t.mock.method(console, 'error', () => {})
  const first = data.get(SAVE_KEY)
  const bag = {}
  bag.self = bag
  save.slice('bag', { save: () => bag, load() {} })
  assert.equal(save.write(), false)
  assert.equal(data.get(SAVE_KEY), first)
})

test('a full store at startup still exposes the previous game', async () => {
  full = true
  data.set(SAVE_KEY, '{"day":7}')
  try {
    const { store } = await import('../src/core/store.ts?full')
    assert.equal(store.get(SAVE_KEY), '{"day":7}')
    assert.equal(store.set(SAVE_KEY, '{}'), false)
  } finally { full = false }
})
