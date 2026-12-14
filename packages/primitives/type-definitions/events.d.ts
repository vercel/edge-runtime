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
  // Calls without type arguments select the first matching overload.
  new (): EventTarget
  new <
    Map extends Record<string, ShimEvent>,
    Mode extends 'standard' | 'strict' = 'standard',
  >(): ShimTarget<Map, Mode>
  // InstanceType infers from the last overload, so repeat the host signature.
  new (): EventTarget
}

export declare class FetchEvent<
  TRequest extends Request = Request,
> extends Event {
  request: TRequest
  response: Response | Promise<Response> | null
  awaiting: Set<Promise<unknown>>
  constructor(request: TRequest)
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
