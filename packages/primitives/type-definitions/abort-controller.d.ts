declare class AbortController {
  readonly signal: AbortSignal
  abort(reason?: unknown): void
}

// Early Node 18 declarations lack a global DOMException constructor.
declare const DOMException: typeof globalThis extends { DOMException: infer T }
  ? T
  : new (message?: string, name?: string) => Error
type DOMException = InstanceType<typeof DOMException>

// Early Node 18 declarations only include aborted. Retain the host's event
// types while exposing the reason and method implemented by the runtime.
type AbortSignal = globalThis.AbortSignal & {
  readonly reason: unknown
  throwIfAborted(): void
}

// Support instanceof narrowing without exposing the illegal constructor.
declare const AbortSignal: (abstract new () => AbortSignal) & {
  readonly prototype: AbortSignal
  /** Returns a signal that aborts with a TimeoutError after the given delay. */
  timeout(milliseconds: number): AbortSignal
  /** Follows the first input to abort when the host implements composition. */
  any?(signals: globalThis.AbortSignal[]): AbortSignal
  /** Returns a signal aborted with the supplied reason or a default AbortError. */
  abort(reason?: unknown): AbortSignal
}

export { AbortController, DOMException, AbortSignal }
