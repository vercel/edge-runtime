declare const AbortControllerConstructor: typeof AbortController

declare const DOMExceptionConstructor: typeof DOMException

type AbortSignal = globalThis.AbortSignal

// Support instanceof narrowing without exposing the illegal constructor.
declare const AbortSignal: (abstract new () => AbortSignal) & {
  readonly prototype: AbortSignal
  /** Returns a signal that aborts with a TimeoutError after the given delay. */
  timeout(milliseconds: number): AbortSignal
  /** Returns a signal aborted with the supplied reason or a default AbortError. */
  abort(reason?: unknown): AbortSignal
}

export {
  AbortControllerConstructor as AbortController,
  DOMExceptionConstructor as DOMException,
  AbortSignal,
}
