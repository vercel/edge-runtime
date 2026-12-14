import { isPromise } from 'node:util/types'

export class FetchEvent extends Event {
  #inputs
  #waiters

  constructor(request) {
    super('fetch')
    this.request = request
    this.response = null
    this.awaiting = new Set()
  }

  respondWith = (response) => {
    // Dispatch awaits the listener first. Observe a rejection immediately
    // but keep the original promise so dispatch still sees the failure.
    if (isPromise(response)) response.catch(() => {})
    this.response = response
  }

  waitUntil = (input) => {
    // Check identity before Promise.resolve wraps a foreign promise. Each
    // primitive registration has its own result, even for equal values.
    if (this.#inputs?.has(input)) return
    const promise = Promise.resolve(input)
    if (
      input !== null &&
      (typeof input === 'object' || typeof input === 'function')
    ) {
      this.#inputs ??= new WeakSet()
      this.#inputs.add(input)
    }
    this.awaiting.add(promise)
    const cleanup = () => {
      this.#inputs?.delete(input)
      this.awaiting.delete(promise)
    }
    promise.then(cleanup, cleanup)
    this.#waiters?.forEach((track) => track(promise))
  }

  // Capture new registrations immediately. A child can settle and leave
  // awaiting before the parent that registered it finishes.
  waitForEffects() {
    if (!this.awaiting.size) return Promise.resolve([])
    return new Promise((resolve, reject) => {
      const results = []
      let pending = 0
      let failure
      const settle = () => {
        if (--pending !== 0) return
        this.#waiters.delete(track)
        if (failure) reject(failure.error)
        else resolve(results)
      }
      const track = (promise) => {
        const index = results.length
        results.push(undefined)
        pending++
        promise.then(
          (value) => {
            results[index] = value
            settle()
          },
          (error) => {
            // Siblings can still register work after the first failure.
            failure ??= { error }
            settle()
          },
        )
      }
      this.#waiters ??= new Set()
      this.#waiters.add(track)
      for (const promise of this.awaiting) track(promise)
    })
  }
}

export class PromiseRejectionEvent extends Event {
  constructor(type, init) {
    super(type, { cancelable: true })
    this.promise = init.promise
    this.reason = init.reason
  }
}
