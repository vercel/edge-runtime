import type {
  Event as ShimEvent,
  EventTarget as ShimTarget,
} from 'event-target-shim'

export type Event = globalThis.Event
export const Event: typeof globalThis.Event
export type EventTarget = globalThis.EventTarget

// The runtime exports the host constructor. Keep the shim types only for
// callers that explicitly supplied an event map in earlier releases.
export const EventTarget: {
  prototype: EventTarget
  new <
    Map extends Record<string, ShimEvent> | void = void,
    Mode extends 'standard' | 'strict' = 'standard',
  >(): void extends Map ? EventTarget : ShimTarget<Exclude<Map, void>, Mode>
}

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
