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
  const signal: InstanceType<typeof AbortSignal> = new AbortController().signal
  expect(signal).toBeInstanceOf(AbortSignal)
  expect(AbortSignal.prototype.throwIfAborted).toBe(signal.throwIfAborted)
  // @ts-expect-error AbortSignal has no public constructor
  expect(() => new AbortSignal()).toThrow('Illegal constructor')
})
