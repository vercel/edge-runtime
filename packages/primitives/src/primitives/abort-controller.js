// Node schedules larger delays after just 1 ms.
const MAX_TIMER_DELAY = 2 ** 31 - 1

export class AbortController extends global.AbortController {
  constructor() {
    super()
    // Keep Node's native cancellation state for APIs such as AbortSignal.any().
    Object.setPrototypeOf(super.signal, AbortSignal.prototype)
  }
}

const NodeAbortSignal = global.AbortSignal

export class AbortSignal extends NodeAbortSignal {
  static [Symbol.hasInstance](value) {
    // Undici creates native signals for requests and their clones. Only the
    // exported base class should recognize them, not arbitrary subclasses.
    return (
      super[Symbol.hasInstance](value) ||
      (this === AbortSignal && value instanceof NodeAbortSignal)
    )
  }

  static timeout(milliseconds) {
    // Web IDL [EnforceRange] unsigned long long.
    const delay = Math.trunc(+milliseconds)
    if (!Number.isSafeInteger(delay) || delay < 0) {
      throw new TypeError('Timeout must be a non-negative safe integer')
    }

    const controller = new AbortController()
    const start = delay > MAX_TIMER_DELAY ? performance.now() : undefined

    function schedule(remaining) {
      const timer = setTimeout(onTimeout, Math.min(remaining, MAX_TIMER_DELAY))
      // Match Node's AbortSignal.timeout without assuming a Node timer handle.
      timer.unref?.()
    }

    function onTimeout() {
      if (start !== undefined) {
        const remaining = delay - (performance.now() - start)
        if (remaining > 0) return schedule(Math.ceil(remaining))
      }
      controller.abort(
        new DOMException(
          'The operation was aborted due to timeout',
          'TimeoutError',
        ),
      )
    }

    schedule(delay)
    return controller.signal
  }
}
