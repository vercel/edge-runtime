// Node declares clone as a function property. Refine the instance interface
// so subclasses can still override the prototype method and call super.clone().
export interface Request extends globalThis.Request {
  readonly headers: Headers
  readonly duplex: 'half'
  clone(): Request
}

export declare const Request: {
  readonly prototype: Request
  new (input: RequestInfo | URL, init?: RequestInit): Request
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

type _File = File
declare const _File: typeof File
type _FormData = FormData
declare const _FormData: typeof FormData
type _WebSocket = WebSocket
declare const _WebSocket: typeof WebSocket
type _Headers = Headers
declare const _Headers: typeof Headers

export { _Headers as Headers }
export { fetchImplementation as fetch }
export { _File as File }
export { _FormData as FormData }
export { _WebSocket as WebSocket }
