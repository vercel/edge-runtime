import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
import primitives, * as named from '@edge-runtime/primitives'
import { load } from '@edge-runtime/primitives/load'

const require = createRequire(import.meta.url)

test('ES modules and CommonJS share the same primitives', () => {
  assert.equal(primitives, require('@edge-runtime/primitives'))
  assert.equal(primitives, require('..'))
  for (const [name, value] of Object.entries(primitives)) {
    assert.equal(named[name], value, name)
  }
})

test('the lazy loader is available in both module systems', () => {
  assert.equal(load, require('@edge-runtime/primitives/load').load)
  assert.equal(typeof load().fetch, 'function')
  assert.equal(typeof load({}).fetch, 'function')
})

test('existing CommonJS paths still resolve', () => {
  assert.equal(require('@edge-runtime/primitives/dist'), primitives)
  assert.equal(require('@edge-runtime/primitives/dist/index'), primitives)
  assert.equal(require('@edge-runtime/primitives/dist/load').load, load)
  assert.equal(require('@edge-runtime/primitives/dist/load.js').load, load)
  assert.ok(require.resolve('@edge-runtime/primitives/types/index.d.ts'))
})
