const kSignal = Symbol('kSignal')
const kAborted = Symbol('kAborted')
const kReason = Symbol('kReason')
const kName = Symbol('kName')
const kOnabort = Symbol('kOnabort')

// this polyfill is heavily inspired from @flemist/abort-controller
// @see https://github.com/NikolayMakhonin/abort-controller/tree/master/src/original
export class DOMException extends Error {
  constructor(message, name) {
    super(message)
    this[kName] = name
  }

  get name() {
    return this[kName]
  }
}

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

export class AbortSignal extends EventTarget {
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
    const signal = createAbortSignal()
    setTimeout(() => {
      abortSignalAbort(
        signal,
        new DOMException(
          'The operation was aborted due to timeout',
          'TimeoutError',
        ),
      )
    }, milliseconds)
    return signal
  }
}
