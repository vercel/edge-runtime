import {
  Blob as EdgeBlob,
  fetch,
  File as EdgeFile,
  FormData as EdgeFormData,
  Headers as EdgeHeaders,
  Request,
  Response,
  URL as EdgeURL,
  URLSearchParams as Params,
  WebSocket as EdgeWebSocket,
} from '..'

const url: EdgeURL = new EdgeURL('https://example.com/')
const params: Params = new Params(url.searchParams)
url.search = params.toString()
const response: Promise<Response> = fetch(url)
fetch(url.href)
const request = new Request(url, { duplex: 'half' })
const duplex: 'half' = request.duplex
fetch(request, { duplex })
class CustomRequest extends Request {
  override clone(): Request {
    return super.clone()
  }
}
const customDuplex: 'half' = new CustomRequest(url).clone().duplex
const copy: Request = request.clone()
const clonedDuplex: 'half' = copy.clone().duplex

// @ts-expect-error Only half duplex is supported.
new Request(url, { duplex: 'full' })
// @ts-expect-error Fetch uses the same duplex mode as Request.
fetch(url, { duplex: 'full' })

// @ts-expect-error A URL-shaped object is not a URL.
fetch({ href: url.href })

const headers: EdgeHeaders = new EdgeHeaders()
const body: EdgeFormData = new EdgeFormData()
const blob: EdgeBlob = new EdgeBlob(['hello'])
const file: EdgeFile = new EdgeFile([blob], 'hello.txt')
body.append('file', file)
fetch(url, { method: 'POST', headers, body })

declare const socket: EdgeWebSocket
const state: number = socket.readyState
const open: number = EdgeWebSocket.OPEN
