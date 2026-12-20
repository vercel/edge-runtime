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
  let failWrite: ((error: Error) => void) | undefined
  let onClose!: () => void
  const destination = new WritableStream<Uint8Array>({
    start(controller) {
      onClose = () => {
        const error = new Error('Response closed before the body finished')
        controller.error(error)
        // pipeTo waits for an in-flight write before cancelling its source.
        failWrite?.(error)
      }
      serverResponse.once('close', onClose)
    },
    write(chunk) {
      // Older Node versions count chunks instead of bytes in Writable.toWeb.
      return new Promise<void>((resolve, reject) => {
        failWrite = reject
        serverResponse.write(chunk, (error) => {
          failWrite = undefined
          if (error) reject(error)
          else resolve()
        })
      })
    },
    close() {
      serverResponse.end()
    },
  })
  webResponse.body
    .pipeTo(destination)
    .catch((error) => {
      if (!serverResponse.destroyed) serverResponse.destroy(error)
    })
    .finally(() => {
      serverResponse.off('close', onClose)
    })
}
