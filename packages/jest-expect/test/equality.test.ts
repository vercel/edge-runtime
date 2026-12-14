import { expect, test } from '@jest/globals'

// Jest registers equality testers for the entire test file.
expect.addEqualityTesters([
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

test('supports imported expect for direct and promised responses', async () => {
  const response = new Response('ready')
  const status: void = expect(response).toHaveStatus(200)
  const text: Promise<void> = expect(response).toHaveTextBody(
    expect.stringContaining('ead'),
  )
  const json: Promise<void> = expect(
    Promise.resolve(Response.json({ ok: true })),
  ).resolves.not.toHaveJSONBody({ ok: false })

  expect(status).toBeUndefined()
  await Promise.all([text, json])
})

test('supports nested status checks with imported expect', () => {
  const value = { response: new Response('ready') }
  expect(value).toEqual({ response: expect.toHaveStatus(200) })
  expect(value).toEqual({ response: expect.not.toHaveStatus('Client Error') })
  expect(() =>
    expect(value).toEqual({ response: expect.not.toHaveStatus(200) }),
  ).toThrow()
})
