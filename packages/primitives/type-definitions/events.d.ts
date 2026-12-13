import type { EventTarget } from 'event-target-shim'

declare const EventTargetConstructor: typeof EventTarget
declare const EventConstructor: typeof Event

export declare class FetchEvent extends Event {
  request: Request
  response: Response | Promise<Response> | null
  awaiting: Set<Promise<unknown>>
  constructor(request: Request)
  respondWith(response: Response | Promise<Response>): void
  waitUntil(promise: Promise<unknown>): void
}

export declare class PromiseRejectionEvent extends Event {
  promise: Promise<unknown>
  reason: unknown
  constructor(
    type: string,
    init: { promise: Promise<unknown>; reason?: unknown },
  )
}

export { EventConstructor as Event, EventTargetConstructor as EventTarget }
