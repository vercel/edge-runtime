// Node schedules larger delays after just 1 ms.
const MAX_TIMER_DELAY = 2 ** 31 - 1

const kSignal = Symbol('kSignal')
const kAborted = Symbol('kAborted')
const kReason = Symbol('kReason')
const kOnabort = Symbol('kOnabort')

function createAbortSignal() {
  const signal = new EventTarget()
  Object.setPrototypeOf(signal, AbortSignal.prototype)
  signal[kAborted] = false
  signal[kReason] = undefined
  signal[kOnabort] = null
  return signal
}

// Keep the handler's position and identity separate from addEventListener calls.
function dispatchOnAbort(event) {
  this[kOnabort](event)
}

function abortSignalAbort(signal, reason) {
  if (typeof reason === 'undefined') {
    reason = new DOMException('This operation was aborted', 'AbortError')
  }
  if (signal.aborted) {
    return
  }

  signal[kReason] = reason
  signal[kAborted] = true
  signal.dispatchEvent(new Event('abort'))
}

export class AbortController {
  constructor() {
    this[kSignal] = createAbortSignal()
  }

  get signal() {
    return this[kSignal]
  }

  abort(reason) {
    abortSignalAbort(this.signal, reason)
  }
}

const NodeAbortSignal = global.AbortSignal

export class AbortSignal extends EventTarget {
  static [Symbol.hasInstance](value) {
    // Undici creates native signals for requests and their clones. Only the
    // exported base class should recognize them, not arbitrary subclasses.
    return (
      super[Symbol.hasInstance](value) ||
      (this === AbortSignal && value instanceof NodeAbortSignal)
    )
  }

  constructor() {
    throw new TypeError('Illegal constructor')
  }

  get aborted() {
    return this[kAborted]
  }

  get reason() {
    return this[kReason]
  }

  get onabort() {
    return this[kOnabort]
  }

  set onabort(value) {
    const handler = typeof value === 'function' ? value : null
    if (handler && !this[kOnabort]) {
      this.addEventListener('abort', dispatchOnAbort)
    } else if (!handler && this[kOnabort]) {
      this.removeEventListener('abort', dispatchOnAbort)
    }
    this[kOnabort] = handler
  }

  throwIfAborted() {
    if (this[kAborted]) {
      throw this[kReason]
    }
  }

  static abort(reason) {
    const signal = createAbortSignal()
    abortSignalAbort(signal, reason)
    return signal
  }

  static timeout(milliseconds) {
    // Web IDL [EnforceRange] unsigned long long.
    const delay = Math.trunc(+milliseconds)
    if (!Number.isSafeInteger(delay) || delay < 0) {
      throw new TypeError('Timeout must be a non-negative safe integer')
    }

    const signal = createAbortSignal()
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
      abortSignalAbort(
        signal,
        new DOMException(
          'The operation was aborted due to timeout',
          'TimeoutError',
        ),
      )
    }

    schedule(delay)
    return signal
  }
}
