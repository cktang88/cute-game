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
const { SAVE_KEY } = await import('../src/core/save.ts')

test('a full store leaves the last good save intact and permits retry', async () => {
  const { save } = await import('../src/core/save.ts?quota')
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

test('one failing slice cannot erase a previously saved slice', async t => {
  const { save } = await import('../src/core/save.ts?broken')
  const error = t.mock.method(console, 'error', () => {})
  let broken = false
  save.slice('bag', {
    save() { if (broken) throw Error('incomplete'); return ['apple'] },
    load() {},
  })
  assert.equal(save.write(), true)
  const first = data.get(SAVE_KEY)
  broken = true
  assert.equal(save.write(), false)
  assert.equal(data.get(SAVE_KEY), first)
  assert.equal(error.mock.callCount(), 1)
  assert.equal(error.mock.calls[0].arguments[1], 'bag')
})

test('serialization failure also preserves the previous save', async t => {
  const { save } = await import('../src/core/save.ts?cycle')
  const error = t.mock.method(console, 'error', () => {})
  const bag = { fruit: 'apple' }
  save.slice('bag', { save: () => bag, load() {} })
  assert.equal(save.write(), true)
  const first = data.get(SAVE_KEY)
  bag.self = bag
  assert.equal(save.write(), false)
  assert.equal(data.get(SAVE_KEY), first)
  assert.equal(error.mock.callCount(), 1)
  assert(error.mock.calls[0].arguments[1] instanceof TypeError)
})

test('two owners of the same save key produce a separate diagnostic', async t => {
  const { save } = await import('../src/core/save.ts?duplicate')
  const error = t.mock.method(console, 'error', () => {})
  save.slice('bag', { save: () => ['apple'], load() {} })
  assert.equal(error.mock.callCount(), 0)
  save.slice('bag', { save: () => ['pear'], load() {} })
  assert.equal(error.mock.callCount(), 1)
  assert.match(error.mock.calls[0].arguments[0], /bag/)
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
