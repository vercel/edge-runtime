describe('Request matchers', () => {
  test('`expect.toHaveJSONBody` available', async () => {
    const json = { foo: 'bar' }
    const request = new Request('http://n', {
      body: JSON.stringify(json),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    })

    await expect(request).toHaveJSONBody(json)
    await expect(request).not.toHaveJSONBody({ foo: 'baz' })
  })

  test('`expect.toHaveTextBody` available', async () => {
    const request1 = new Request('http://n', { body: '', method: 'POST' })
    await expect(
      expect(request1).toHaveTextBody('Does not have this text'),
    ).rejects.toThrowErrorMatchingInlineSnapshot(
      `"expected text body "" to be "Does not have this text""`,
    )

    const text = 'Does have this text'
    const request2 = new Request('http://n', { body: text, method: 'POST' })

    await expect(request2).toHaveTextBody(text)
    await expect(request2).not.toHaveTextBody('Does not have this text')
  })
})

describe('Response matchers', () => {
  test('`expect.toHaveStatus` available', () => {
    const okResponse = new Response('OK')

    expect(okResponse).toHaveStatus(200)
    expect(okResponse).toHaveStatus('Successful')
    expect(okResponse).not.toHaveStatus(201)

    expect(new Response('Internal Server Error', { status: 500 })).toHaveStatus(
      'Server Error',
    )
  })

  test('`expect.toHaveJSONBody` available', async () => {
    await expect(
      expect(new Response('Without Content-Type')).toHaveJSONBody(null),
    ).rejects.toThrowErrorMatchingInlineSnapshot(`
      "expect(received).toHaveJSONBody(expected)

      Expected response to have "Content-Type": "application/json"
      Received: "text/plain;charset=UTF-8""
    `)

    const json = { foo: 'bar' }
    const response = Response.json(json)

    await expect(response).toHaveJSONBody(json)
    await expect(response).not.toHaveJSONBody({ foo: 'baz' })
  })

  test('`expect.toHaveTextBody` available', async () => {
    const text = 'Does have this text'
    const response = new Response(text)

    await expect(response).toHaveTextBody(text)
    await expect(response).not.toHaveTextBody("Doesn't have this text")
  })
})

test('shows the expected substring in text body failures', async () => {
  const response = new Response('ready')
  await expect(
    expect(response).toHaveTextBody(expect.stringContaining('done')),
  ).rejects.toThrow('StringContaining "done"')
})

test('shows the matching pattern in negated text body failures', async () => {
  const request = new Request('https://example.org/', {
    method: 'POST',
    body: 'ready',
  })
  await expect(
    expect(request).not.toHaveTextBody(expect.stringMatching(/^rea/)),
  ).rejects.toThrow('not to be StringMatching /^rea/')
})

test('body assertions return promises while status assertions are synchronous', async () => {
  const response = Response.json({ ok: true })
  const json: Promise<void> = expect(response).toHaveJSONBody({ ok: true })
  const text: Promise<void> = expect(response).not.toHaveTextBody('other')
  const status: void = expect(response).toHaveStatus(200)

  expect(status).toBeUndefined()
  await expect(json).resolves.toBeUndefined()
  await expect(text).resolves.toBeUndefined()
})

describe('JSON body matching', () => {
  test('accepts mixed-case JSON media types with parameters', async () => {
    const request = new Request('https://example.org/', {
      method: 'POST',
      headers: { 'Content-Type': 'Application/JSON; charset=utf-8' },
      body: '{"ok":true}',
    })
    await expect(request).toHaveJSONBody({ ok: true })
    expect(request.bodyUsed).toBe(false)
  })

  test.each(['application/jsonp', 'text/plain; note="application/json"'])(
    'rejects %s even when the body contains valid JSON',
    async (contentType) => {
      const response = new Response('{"ok":true}', {
        headers: { 'Content-Type': contentType },
      })
      await expect(
        expect(response).toHaveJSONBody({ ok: true }),
      ).rejects.toThrow('Expected response to have "Content-Type"')
    },
  )

  test('shows nested asymmetric matchers in JSON failures', async () => {
    const response = Response.json({ user: { id: 'unknown' } })
    await expect(
      expect(response).toHaveJSONBody({ user: { id: expect.any(Number) } }),
    ).rejects.toThrow('Any<Number>')
  })

  test('shows the matching JSON in a failed negated assertion', async () => {
    const response = Response.json({ ok: true })
    await expect(
      expect(response).not.toHaveJSONBody({ ok: true }),
    ).rejects.toThrow('{"ok": true}')
  })
})

test('rejects synchronous body checks instead of passing a negated match', () => {
  const response = Response.json({ ok: true })
  const matchers = [
    // @ts-expect-error Body comparisons must be awaited.
    expect.not.toHaveJSONBody({ ok: true }),
    // @ts-expect-error Body comparisons must be awaited.
    expect.toHaveTextBody('{"ok":true}'),
  ]
  for (const matcher of matchers) {
    expect(() =>
      expect({ response }).toEqual(
        expect.objectContaining({ response: matcher }),
      ),
    ).toThrow('Use an awaited body assertion')
  }
  expect(response.bodyUsed).toBe(false)
})
