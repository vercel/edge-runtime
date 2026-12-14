import { EdgeVM } from '../../src'

test('dispatches URL objects and Edge requests through the fetch listener', async () => {
  const vm = new EdgeVM()
  vm.context.addEventListener('fetch', (event) => {
    const { request } = event
    event.respondWith(
      new vm.context.Response(request.body, {
        headers: {
          'x-url': request.url,
          'x-method': request.method,
          'x-label': request.headers.get('x-label') ?? '',
        },
      }),
    )
  })

  const url = new URL('https://example.org/path?q=1')
  const fromUrl = await vm.dispatchFetch(url, { method: 'PUT' })
  expect(fromUrl.headers.get('x-url')).toBe(url.href)
  expect(fromUrl.headers.get('x-method')).toBe('PUT')

  const request = new vm.context.Request(url.href, {
    method: 'POST',
    body: 'payload',
    headers: { 'x-label': 'ready' },
  })
  const response = await vm.dispatchFetch(request)
  expect(response.headers.get('x-url')).toBe(url.href)
  expect(response.headers.get('x-method')).toBe('POST')
  expect(response.headers.get('x-label')).toBe('ready')
  expect(await response.text()).toBe('payload')
})
