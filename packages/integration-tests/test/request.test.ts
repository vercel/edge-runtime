import { guard, isEdgeRuntime } from './test-if'

describe('Request', () => {
  it.each([
    ['host', 'vercel.com'],
    ['content-length', '1234'],
    ['content-type', 'application/json'],
    ['transfer-encoding', 'chunked'],
    ['connection', 'keep-alive'],
    ['keep-alive', 'timeout=5'],
    ['upgrade', 'websocket'],
    ['expect', '100-continue'],
  ])("sets '%s' header in the constructor", async (name, value) => {
    const headers = new Headers({ [name]: value })
    expect(
      new Request('https://vercel.com', { headers }).headers.get(name),
    ).toBe(value)
    expect(
      new Request('https://vercel.com', {
        headers: { [name]: value },
      }).headers.get(name),
    ).toBe(value)
  })

  test('evaluate promise', () => {
    const url = 'https://vercel.com/foo/bar?one=value'
    const req = new Request(url)
    expect(req.url).toEqual(url)
  })

  test('parses and reconstructs the URL alone', () => {
    const url = new URL('https://vercel.com/foo/bar?one=value')
    const req = new Request(url)
    expect(req.url.toString()).toEqual('https://vercel.com/foo/bar?one=value')
  })

  test('throws when the URL is malformed', () => {
    try {
      void new Request('meeeh')
    } catch (error: any) {
      expect(error.message).toEqual('Failed to parse URL from meeeh')
    }
  })

  test('Request.referrer is `about:client` by default', () => {
    const request = new Request('https://example.vercel.sh')
    expect(request.referrer).toEqual('about:client')
  })

  test('Request.referrer can be customized', () => {
    const request = new Request('https://example.vercel.sh', {
      referrer: 'https://vercel.com/home',
    })
    expect(request.referrer).toEqual('https://vercel.com/home')
  })

  guard(it, isEdgeRuntime).each([undefined, {}, { body: undefined }])(
    'preserves referrer settings when copying with %p',
    (init) => {
      const request = new Request('https://example.org/', {
        referrer: 'https://example.org/page',
        referrerPolicy: 'origin',
      })
      const copy = new Request(request, init)
      expect(copy.referrer).toBe(request.referrer)
      expect(copy.referrerPolicy).toBe(request.referrerPolicy)
    },
  )

  test('create a Request instance using second argument', () => {
    expect(
      new Request(
        'https://example.vercel.sh',
        new Request('https://example.vercel.sh', { method: 'POST' }),
      ).method,
    ).toBe('POST')
  })

  test('combine with fetch', async () => {
    const request = new Request('https://example.vercel.sh')
    const response = await fetch(request)
    const body = await response.text()
    expect(typeof body === 'string').toBe(true)
  })

  test('combine with Headers', async () => {
    const headers = new Headers({ cookie: 'hello=world' })
    const request = new Request('https://example.vercel.sh', {
      headers,
    })
    expect(request.headers.get('cookie')).toBe('hello=world')
  })

  test('serialize body into JSON', async () => {
    const obj = { hello: 'world' }
    const request = new Request('https://example.vercel.sh', {
      method: 'POST',
      body: JSON.stringify(obj),
    })

    const data = await request.json()
    expect(data).toEqual(obj)
  })

  test('adds duplex: half to all requests', () => {
    const request = new Request('https://example.vercel.sh')
    expect(request).toHaveProperty('duplex', 'half')
  })

  test('clones remain Requests with independent headers and bodies', async () => {
    const request = new Request('https://example.com/', {
      method: 'POST',
      headers: { 'x-test': 'original' },
      body: 'hello',
    })
    const copy = request.clone()
    const nested = copy.clone()
    expect(copy).toBeInstanceOf(Request)
    expect(Object.getPrototypeOf(nested)).toBe(Request.prototype)

    copy.headers.set('x-test', 'copy')
    expect(request.headers.get('x-test')).toBe('original')
    expect(nested.headers.get('x-test')).toBe('original')
    const texts = await Promise.all([
      request.text(),
      copy.text(),
      nested.text(),
    ])
    expect(texts).toEqual(['hello', 'hello', 'hello'])
    expect(() => copy.clone()).toThrow()
  })

  test('can be extended', async () => {
    class SubRequest extends Request {
      constructor(input: Request | string, init?: RequestInit) {
        super(input, init)
      }

      myField = 'default value'

      setField(value: string) {
        this.myField = value
      }
    }

    const request = new SubRequest('https://example.vercel.sh', {
      headers: { 'x-test': 'hello' },
    })

    expect(request).toHaveProperty('duplex', 'half')
    expect(request.myField).toBe('default value')
    request.setField('new value')
    expect(request.myField).toBe('new value')

    expect(request.headers.get('x-test')).toBe('hello')
    expect(request).toBeInstanceOf(Request)
  })
})
