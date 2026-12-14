import type { EdgeRuntime } from '../edge-runtime'
import type { IncomingMessage, ServerResponse } from 'http'
import type { Logger, NodeHeaders } from '../types'
import type { EdgeContext } from '@edge-runtime/vm'
import { getClonableBodyStream, pipeBodyStreamToResponse } from './body-streams'
import prettyMs from 'pretty-ms'
import timeSpan from 'time-span'

import { STATUS_CODES } from 'http'

type ObserveEffects = (until: Promise<unknown>) => Promise<unknown[]>
type DispatchWithEffects = (
  input: string,
  init: RequestInit,
  onEvent: (observe: ObserveEffects) => void,
) => ReturnType<EdgeRuntime['dispatchFetch']>

export interface Options<T extends EdgeContext> {
  /**
   * A logger interface. If none is provided there will be no logs.
   */
  logger?: Logger
  /**
   * The runtime where the FetchEvent will be triggered whenever the server
   * receives a request.
   */
  runtime: EdgeRuntime<T>
}

/**
 * Creates an HTTP handler that can be used to create a Node.js HTTP server.
 * Whenever a request is handled it will transform it into a `dispatchFetch`
 * call for the given `EdgeRuntime`. Then it will transform the response
 * into an HTTP response.
 */
export function createHandler<T extends EdgeContext>(options: Options<T>) {
  const awaiting: Set<() => Promise<unknown>> = new Set()

  return {
    handler: async (req: IncomingMessage, res: ServerResponse) => {
      try {
        const start = timeSpan()

        const body =
          req.method !== 'GET' && req.method !== 'HEAD'
            ? getClonableBodyStream(
                req,
                options.runtime.evaluate('Uint8Array'),
                options.runtime.context.TransformStream,
              )
            : undefined

        let observeEffects: ObserveEffects | undefined
        const responsePromise = (
          options.runtime.dispatchFetch as DispatchWithEffects
        )(
          String(getURL(req)),
          {
            headers: toRequestInitHeaders(req),
            method: req.method,
            body: body?.cloneBodyStream(),
          },
          (observe) => {
            observeEffects = observe
          },
        )

        let responseReady = false
        const waitUntil = responsePromise.then((response) => {
          responseReady = true
          return response.waitUntil()
        })
        // Observe pending effects now, before they can settle and leave the
        // event's pending set while the response is still being prepared.
        const snapshot = () =>
          !responseReady && observeEffects
            ? observeEffects(responsePromise)
            : waitUntil
        awaiting.add(snapshot)
        const cleanup = () => awaiting.delete(snapshot)
        waitUntil.then(cleanup, cleanup)

        const response = await responsePromise
        res.statusCode = response.status
        res.statusMessage = response.statusText

        for (const [key, value] of Object.entries(
          toNodeHeaders(response.headers),
        )) {
          if (value !== undefined) {
            res.setHeader(key, value)
          }
        }

        await pipeBodyStreamToResponse(response.body, res)

        const subject = `${req.socket.remoteAddress} ${req.method} ${req.url}`
        const time = `${prettyMs(start())
          .match(/[a-zA-Z]+|[0-9]+/g)
          ?.join(' ')}`

        const code = `${res.statusCode} ${STATUS_CODES[res.statusCode]}`
        options.logger?.debug(`${subject} → ${code} in ${time}`)
        res.end()
      } finally {
        if (!res.writableEnded) {
          res.end()
        }
      }
    },

    waitUntil: () => waitForAll([...awaiting].map((snapshot) => snapshot())),
  }
}

/**
 * Builds a full URL from the provided incoming message. Note this function
 * is not safe as one can set has a host anything based on headers. It is
 * useful to build the fetch request full URL.
 */
function getURL(req: IncomingMessage) {
  const proto = (req.socket as any)?.encrypted ? 'https' : 'http'
  return new URL(String(req.url), `${proto}://${String(req.headers.host)}`)
}

/**
 * Takes headers from IncomingMessage and transforms them into the signature
 * accepted by fetch. It simply folds headers into a single value when they
 * hold an array. For others it just copies the value.
 */
function toRequestInitHeaders(req: IncomingMessage): RequestInit['headers'] {
  return Object.keys(req.headers).map((key) => {
    const value = req.headers[key]
    return [key, Array.isArray(value) ? value.join(', ') : (value ?? '')]
  })
}

/**
 * Transforms WHATWG Headers into a Node Headers shape. Copies all items but
 * does a special case for Set-Cookie using the [`getSetCookie`](https://developer.mozilla.org/en-US/docs/Web/API/Headers/getSetCookie) method.
 */
function toNodeHeaders(headers?: Headers): NodeHeaders {
  const result: NodeHeaders = {}
  if (headers) {
    for (const [key, value] of headers.entries()) {
      result[key] = key === 'set-cookie' ? headers.getSetCookie() : value
    }
  }
  return result
}

// Preserve the first rejection but keep the same snapshot alive until all
// its tasks settle. The live set can change while we wait.
export async function waitForAll<T>(tasks: Promise<T>[]) {
  try {
    return await Promise.all(tasks)
  } catch (error) {
    await Promise.allSettled(tasks)
    throw error
  }
}
