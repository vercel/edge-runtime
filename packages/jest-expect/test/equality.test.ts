import { expect as jestExpect } from '@jest/globals'

// Jest registers equality testers for the entire test file.
jestExpect.addEqualityTesters([
  (a, b) =>
    typeof a === 'string' && typeof b === 'string'
      ? a.trim() === b.trim()
      : undefined,
])

test('applies custom equality testers to nested JSON values', async () => {
  const response = Response.json({ name: ' Alice ' })
  await expect(response).toHaveJSONBody({ name: 'Alice' })
})

test('applies custom equality testers to text bodies', async () => {
  await expect(new Response(' Alice ')).toHaveTextBody('Alice')
})
