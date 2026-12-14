export interface DispatchFetch {
  (
    input: string,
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
