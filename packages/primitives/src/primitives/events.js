export class FetchEvent extends Event {
  #waiters = new Set()

  constructor(request) {
    super('fetch')
    this.request = request
    this.response = null
    this.awaiting = new Set()
  }

  respondWith = (response) => {
    this.response = response
  }

  waitUntil = (promise) => {
    if (this.awaiting.has(promise)) return
    this.awaiting.add(promise)
    const cleanup = () => this.awaiting.delete(promise)
    promise.then(cleanup, cleanup)
    for (const track of this.#waiters) track(promise)
  }

  // Capture new registrations immediately. A child can settle and leave
  // awaiting before the parent that registered it finishes.
  waitForEffects() {
    if (!this.awaiting.size) return Promise.resolve([])
    return new Promise((resolve, reject) => {
      const results = []
      let pending = 0
      const track = (promise) => {
        const index = results.length
        results.push(undefined)
        pending++
        promise.then(
          (value) => {
            results[index] = value
            if (--pending === 0) {
              this.#waiters.delete(track)
              resolve(results)
            }
          },
          (error) => {
            this.#waiters.delete(track)
            reject(error)
          },
        )
      }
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
