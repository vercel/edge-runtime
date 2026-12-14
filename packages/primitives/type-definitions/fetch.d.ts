export class Request extends globalThis.Request {
  readonly headers: Headers
  readonly duplex: 'half'
  constructor(input: RequestInfo | URL, init?: RequestInit)
  clone(): Request
}

export class Response extends globalThis.Response {
  readonly headers: Headers
  static json(data: any, init?: ResponseInit): Response
}

export type RequestInfo = string | Request | globalThis.Request
export type RequestInit = globalThis.RequestInit & { duplex?: 'half' }
declare const fetchImplementation: (
  info: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>

declare const FileConstructor: typeof File
declare const FormDataConstructor: typeof FormData
declare const WebSocketConstructor: typeof WebSocket
declare const HeadersConstructor: typeof Headers

export { HeadersConstructor as Headers }
export { fetchImplementation as fetch }
export { FileConstructor as File }
export { FormDataConstructor as FormData }
export { WebSocketConstructor as WebSocket }
