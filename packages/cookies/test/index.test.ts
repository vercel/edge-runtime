import { stringifyCookie, parseCookie, parseSetCookie } from '../src'

test('.stringifyCookie is exported', async () => {
  expect(typeof stringifyCookie).toBe('function')
})

test('.parseCookie is exported', async () => {
  expect(typeof parseCookie).toBe('function')
})

test('.parseSetCookie is exported', async () => {
  expect(typeof parseSetCookie).toBe('function')
})

test('.stringifyCookie throws a descriptive TypeError instead of a raw URIError', () => {
  expect(() => stringifyCookie({ name: 'foo', value: '\uD800' })).toThrow(
    TypeError,
  )
  expect(() => stringifyCookie({ name: 'foo', value: '\uD800' })).toThrow(
    /foo.*unpaired surrogate/,
  )
})

test('.stringifyCookie still encodes well-formed values', () => {
  expect(stringifyCookie({ name: 'foo', value: 'bar baz' })).toBe(
    'foo=bar%20baz',
  )
})
