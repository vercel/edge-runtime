import type { Request as EdgeRequest } from '@edge-runtime/primitives'

export interface DispatchFetch {
  (
    // The bundled Request constructor does not accept Node's native Request.
    input: string | URL | EdgeRequest,
    init?: RequestInit,
  ): Promise<
    Response & {
      waitUntil: () => Promise<any>
    }
  >
}

export interface RejectionHandler {
  (event: { reason: unknown; promise: Promise<unknown> }): void
}

export interface ErrorHandler {
  (error: unknown): void
}
