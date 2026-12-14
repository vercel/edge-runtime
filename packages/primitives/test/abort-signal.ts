import { AbortController as Controller, AbortSignal, DOMException } from '..'
import type { AbortSignal as Signal, DOMException as Reason } from '..'

const controller: Controller = new Controller()
controller.signal.throwIfAborted()
controller.abort({ code: 42 })
const reason: unknown = controller.signal.reason

const exception: Reason = new DOMException('stop', 'AbortError')
const name: string = exception.name
AbortSignal.abort(exception)

const signal: Signal = AbortSignal.abort({ code: 42 })
declare const nativeSignal: globalThis.AbortSignal
if (AbortSignal.any) {
  const combined: Signal = AbortSignal.any([signal, nativeSignal])
}
const timeout: Signal = AbortSignal.timeout(10)

declare const value: unknown
if (value instanceof AbortSignal) {
  const aborted: boolean = value.aborted
  value.throwIfAborted()
}

// @ts-expect-error AbortSignal cannot be constructed directly.
new AbortSignal()
