import { expect, test } from 'vitest'

test('disallows code generation from strings', () => {
  expect(() => eval('2 + 2')).toThrow(
    'Code generation from strings disallowed for this context',
  )
})
