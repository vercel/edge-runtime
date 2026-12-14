import { guard, isEdgeRuntime } from './test-if'

describe('body', () => {
  test('throws when the body was directly consumed', async () => {
    expect.assertions(9)

    const object = { hello: 'world' }
    const blob = new Blob([JSON.stringify(object, null, 2)], {
      type: 'application/json',
    })

    const formData = new FormData()
    formData.append('name', 'John')
    formData.append('lastname', 'Doe')
    formData.append('metadata', blob)

    const response = new Response(formData)

    async function* streamToIterator<T>(
      readable: ReadableStream<T>,
    ): AsyncIterableIterator<T> {
      const reader = readable.getReader()
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        if (value != null) {
          yield value
        }
      }
      reader.releaseLock()
    }

    // @ts-expect-error
    for await (const item of streamToIterator(response.body)) {
      expect(item).toBeTruthy()
    }

    // @ts-expect-error
    const reader = response.body.getReader()
    const { done } = await reader.read()

    expect(done).toBeTruthy()

    const error = await response.text().catch((err) => err)

    expectErrorInstanceOf(error, TypeError)
    expect(error.message).toContain('Body is unusable')
  })

  test('throws when the body was indirectly consumed', async () => {
    expect.assertions(3)

    const object = { hello: 'world' }
    const blob = new Blob([JSON.stringify(object, null, 2)], {
      type: 'application/json',
    })

    const formData = new FormData()
    formData.append('name', 'John')
    formData.append('lastname', 'Doe')
    formData.append('metadata', blob)

    const response = new Response(formData)
    const text = await response.text()

    expect(text).toBeTruthy()

    const error = await response.text().catch((err) => err)

    expectErrorInstanceOf(error, TypeError)
    expect(error.message).toContain('Body is unusable')
  })

  test('allows to read a FormData body as text', async () => {
    const object = { hello: 'world' }
    const blob = new Blob([JSON.stringify(object, null, 2)], {
      type: 'application/json',
    })

    const formData = new FormData()
    formData.append('name', 'John')
    formData.append('lastname', 'Doe')
    formData.append('metadata', blob)

    const res = new Response(formData)
    const boundary = res.headers
      .get('content-type')
      ?.match(/^multipart\/form-data; boundary=([^;\s]+)$/)?.[1]
    expect(boundary).toBeTruthy()

    // Node appends a final CRLF after the closing boundary. Edge omits it.
    const text = (await res.text()).replace(/\r\n$/, '')
    expect(text).toBe(
      [
        `--${boundary}`,
        'Content-Disposition: form-data; name="name"',
        '',
        'John',
        `--${boundary}`,
        'Content-Disposition: form-data; name="lastname"',
        '',
        'Doe',
        `--${boundary}`,
        'Content-Disposition: form-data; name="metadata"; filename="blob"',
        'Content-Type: application/json',
        '',
        JSON.stringify(object, null, 2),
        `--${boundary}--`,
      ].join('\r\n'),
    )
  })

  test('allows to read a null body as ArrayBuffer', async () => {
    const response = new Response(null)
    const buffer = await response.arrayBuffer()
    expect(buffer.byteLength).toEqual(0)
    expect(new Uint8Array(buffer).byteLength).toEqual(0)
  })

  test('allows to read a text body as ArrayBuffer', async () => {
    const response = new Response('Hello world')
    const encoder = new TextEncoder()
    const decoder = new TextDecoder()

    const value = await response.arrayBuffer()
    const decoded = decoder.decode(value)

    expect(decoded).toEqual('Hello world')
    expect(value).toEqual(encoder.encode('Hello world').buffer)
  })

  test('allows to read a chunked body as ArrayBuffer', async () => {
    const { readable, writable } = new TransformStream()
    const encoder = new TextEncoder()
    const writer = writable.getWriter()

    void writer.write(encoder.encode('Hello '))
    void writer.write(encoder.encode('world!'))
    void writer.close()

    const response = new Response(readable)
    const value = await response.arrayBuffer()
    const decoder = new TextDecoder()
    const decoded = decoder.decode(value)

    expect(decoded).toEqual('Hello world!')
    expect(value).toEqual(encoder.encode('Hello world!').buffer)
  })

  test('should pend stream data before getReader is called', async () => {
    let startPulling = false
    const encoder = new TextEncoder()
    const decoder = new TextDecoder()

    const readable = new ReadableStream({
      start(controller) {
        // delay streaming enqueue to trigger pulling
        setTimeout(() => {
          controller.enqueue(encoder.encode('hello'))
          controller.enqueue(encoder.encode('world'))
        }, 500)
      },
      pull() {
        startPulling = true
      },
    })

    expect(startPulling).toBe(false)
    const reader = readable.getReader()

    // Delay timer to trigger pulling
    await new Promise((resolve) => setTimeout(resolve, 500))
    // pulling should start after getReader is called
    expect(startPulling).toBe(true)

    let result = await reader.read()

    expect(decoder.decode(result.value)).toBe('hello')
    result = await reader.read()
    expect(decoder.decode(result.value)).toBe('world')
  })

  guard(test, isEdgeRuntime)(
    'distinguishes an empty file input from an empty text field',
    async () => {
      // Use the bytes a browser sends so the serializer cannot drop filename="".
      const request = new Request('https://example.com', {
        method: 'POST',
        headers: { 'Content-Type': 'multipart/form-data; boundary=form' },
        body: [
          '--form',
          'Content-Disposition: form-data; name="text"',
          '',
          '',
          '--form',
          'Content-Disposition: form-data; name="file"; filename=""',
          'Content-Type: application/octet-stream',
          '',
          '',
          '--form--',
          '',
        ].join('\r\n'),
      })

      const data = await request.formData()
      expect(data.get('text')).toBe('')
      expect(data.get('file')).toBeInstanceOf(File)
      expect(data.get('file')).toMatchObject({ name: '', size: 0 })
    },
  )

  test('allows to read a URLSearchParams body as FormData', async () => {
    const params = new URLSearchParams('q=URLUtils.searchParams&topic=api')
    const response = new Response(params)
    const formData = await response.formData()
    expect(formData.get('topic')).toEqual('api')
  })

  test('allows to read a Blob body as Blob', async () => {
    const object = { hello: 'world' }
    const str = JSON.stringify(object, null, 2)
    const response = new Response(new Blob([str]))
    const blob = await response.blob()
    const txt = await blob.text()
    expect(txt).toEqual(str)
  })

  test('allows to read a text body as JSON', async () => {
    const response = new Response(JSON.stringify({ message: 'hi', value: 10 }))
    const value = await response.json()
    expect(value).toEqual({ message: 'hi', value: 10 })
  })

  test('throws when reading a text body as JSON but it is invalid', async () => {
    expect.assertions(2)
    const response = new Response('{ hi: "there", ')
    const error = await response.json().catch((err) => err)
    expectErrorInstanceOf(error, SyntaxError)
    expect(error.message).toContain(' in JSON at position 2')
  })

  test('streams Uint8Array that can be decoded into a string', async () => {
    const response = await fetch('https://example.vercel.sh')
    const reader = response.body!.getReader()
    let value: string = ''
    const decoder = new TextDecoder()
    while (true) {
      const { done, value: chunk } = await reader.read()
      if (done) {
        break
      }
      value += decoder.decode(chunk)
    }
    expect(value).toContain('Example Domain')
  })

  const expectErrorInstanceOf = (error: Error, ctx: any) => {
    if ((globalThis as any).EdgeRuntime !== undefined) {
      expect(error).toBeInstanceOf(ctx)
    } else {
      // https://github.com/jestjs/jest/issues/2549
      expect(error.name).toBe(ctx.name)
    }
  }
})
