import { AbortController as Controller, AbortSignal } from '..'
import type { AbortSignal as Signal } from '..'

const controller: Controller = new Controller()
controller.signal.throwIfAborted()
controller.abort({ code: 42 })
const reason: unknown = controller.signal.reason

const signal: Signal = AbortSignal.abort({ code: 42 })
const timeout: Signal = AbortSignal.timeout(10)

declare const value: unknown
if (value instanceof AbortSignal) {
  const aborted: boolean = value.aborted
  value.throwIfAborted()
}

// @ts-expect-error AbortSignal cannot be constructed directly.
new AbortSignal()
