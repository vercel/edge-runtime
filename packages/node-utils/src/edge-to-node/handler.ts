import type { IncomingMessage, ServerResponse } from 'node:http'
import type {
  WebHandler,
  NodeHandler,
  BuildDependencies,
  RequestOptions,
} from '../types'
import { buildToFetchEvent } from '../node-to-edge/fetch-event'
import { buildToRequest } from '../node-to-edge/request'
import { mergeIntoServerResponse, toOutgoingHeaders } from './headers'

export function buildToNodeHandler(
  dependencies: BuildDependencies,
  options: RequestOptions,
) {
  const toRequest = buildToRequest(dependencies)
  const toFetchEvent = buildToFetchEvent(dependencies)
  return function toNodeHandler(webHandler: WebHandler): NodeHandler {
    return (
      incomingMessage: IncomingMessage,
      serverResponse: ServerResponse,
    ) => {
      const request = toRequest(incomingMessage, options)
      const maybePromise = webHandler(request, toFetchEvent(request))
      if (maybePromise instanceof Promise) {
        maybePromise.then((response) =>
          toServerResponse(response, serverResponse),
        )
      } else {
        toServerResponse(maybePromise, serverResponse)
      }
    }
  }
}

function toServerResponse(
  webResponse: Response | null | undefined,
  serverResponse: ServerResponse,
) {
  // An async handler can resolve after the response has already closed.
  if (serverResponse.destroyed || serverResponse.writableEnded) {
    webResponse?.body?.cancel().catch(() => {})
    return
  }
  if (!webResponse) {
    serverResponse.end()
    return
  }
  mergeIntoServerResponse(
    toOutgoingHeaders(webResponse.headers),
    serverResponse,
  )

  serverResponse.statusCode = webResponse.status
  serverResponse.statusMessage = webResponse.statusText
  if (!webResponse.body) {
    serverResponse.end()
    return
  }
  const destination = new WritableStream<Uint8Array>({
    start(controller) {
      serverResponse.once('close', () => controller.error())
    },
    write(chunk) {
      // Older Node versions count chunks instead of bytes in Writable.toWeb.
      return new Promise<void>((resolve, reject) => {
        serverResponse.write(chunk, (error) =>
          error ? reject(error) : resolve(),
        )
      })
    },
    close() {
      serverResponse.end()
    },
  })
  webResponse.body.pipeTo(destination).catch((error) => {
    if (!serverResponse.destroyed) serverResponse.destroy(error)
  })
}
