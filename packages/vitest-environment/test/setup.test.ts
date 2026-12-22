import { expect, test } from 'vitest'
import environment from '../dist/index.js'

test('restores globals on teardown', async () => {
  const original = {}
  const global: Record<string, unknown> = { fetch, self: original }

  const { teardown } = await environment.setup(global, {})
  expect(global.EdgeRuntime).toBe('edge-runtime')
  expect(global.fetch).toBe(fetch)
  expect(global.self).toBe(global)

  await teardown(global)
  expect(Object.keys(global)).toEqual(['fetch', 'self'])
  expect(global.self).toBe(original)
  expect('EdgeRuntime' in global).toBe(false)
})
