import type { AbortSignal as Signal } from '@edge-runtime/primitives'
import { EdgeVM } from '../../src'

test('AbortSignal.abort retains the supplied reason', () => {
  const { AbortSignal } = new EdgeVM().context
  const reason = new Error('stop')
  const signal: unknown = AbortSignal.abort(reason)

  if (!(signal instanceof AbortSignal)) {
    throw new Error('Expected an AbortSignal')
  }
  expect(signal.reason).toBe(reason)
  expect(() => signal.throwIfAborted()).toThrow(reason)
})

test('AbortSignal instances come from controllers or static methods', () => {
  const { AbortController, AbortSignal } = new EdgeVM().context
  const controller = new AbortController()
  const signal: Signal = controller.signal
  const reason = { code: 42 }
  controller.abort(reason)
  expect(signal.reason).toBe(reason)
  let thrown: unknown
  try {
    signal.throwIfAborted()
  } catch (error) {
    thrown = error
  }
  expect(thrown).toBe(reason)
  const aborted: InstanceType<typeof AbortSignal> = AbortSignal.abort()
  expect(aborted.aborted).toBe(true)
  expect(signal).toBeInstanceOf(AbortSignal)
  expect(AbortSignal.prototype.throwIfAborted).toBe(signal.throwIfAborted)
  // @ts-expect-error AbortSignal has no public constructor
  expect(() => new AbortSignal()).toThrow('Illegal constructor')
})

test('recognizes signals from requests and clones in the VM', () => {
  const { AbortController, AbortSignal, Request } = new EdgeVM().context
  const controller = new AbortController()
  const request = new Request('https://example.com/', {
    signal: controller.signal,
  })
  const clone = request.clone()
  const reason = new Error('stop')
  controller.abort(reason)

  for (const signal of [request.signal, clone.signal]) {
    expect(signal).toBeInstanceOf(AbortSignal)
    expect(signal.reason).toBe(reason)
  }
  expect({ aborted: true, reason }).not.toBeInstanceOf(AbortSignal)
})

test('supports signal composition when available on the host', () => {
  const edge = new EdgeVM().context
  const controller = new edge.AbortController()
  expect(controller.signal).toBeInstanceOf(AbortSignal)
  if (typeof AbortSignal.any !== 'function') {
    expect(edge.AbortSignal.any).toBeUndefined()
    return
  }
  if (!edge.AbortSignal.any) throw new Error('Expected native AbortSignal.any')

  const native = new AbortController()
  const combined = edge.AbortSignal.any([native.signal, controller.signal])
  expect(combined).toBeInstanceOf(edge.AbortSignal)
  expect(combined.aborted).toBe(false)

  const listener = jest.fn()
  combined.addEventListener('abort', listener)
  const reason = new Error('first')
  controller.abort(reason)
  native.abort()
  expect(listener).toHaveBeenCalledTimes(1)
  expect(combined.reason).toBe(reason)
  expect(() => combined.throwIfAborted()).toThrow(reason)
})
