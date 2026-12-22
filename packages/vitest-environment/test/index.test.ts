import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { expect, onTestFinished, test } from 'vitest'

test('TextEncoder references the same global Uint8Array constructor', () => {
  expect(new TextEncoder().encode('abc')).toBeInstanceOf(Uint8Array)
})

test('allows to run fetch', async () => {
  const server = createServer((_, res) => res.end('ok')).listen(0, '127.0.0.1')
  onTestFinished(() => void server.close())
  await once(server, 'listening')
  const { port } = server.address() as AddressInfo

  const response = await fetch(`http://127.0.0.1:${port}`)
  expect(response.status).toEqual(200)
  expect(await response.text()).toEqual('ok')
})

test('allows to run crypto', () => {
  const array = new Uint32Array(10)
  expect(crypto.getRandomValues(array)).toHaveLength(array.length)
})

test('has Edge Runtime globals', () => {
  expect(EdgeRuntime).toEqual('edge-runtime')
  expect(FetchEvent).toBeTypeOf('function')
  expect(self).toBe(globalThis)
})

test('allows to register event listeners', () => {
  const listener = () => {}
  addEventListener('fetch', listener)
  expect(() => addEventListener('fetch', listener)).toThrow(
    'You can register just one "fetch" event listener',
  )
  removeEventListener('fetch', listener)
})
