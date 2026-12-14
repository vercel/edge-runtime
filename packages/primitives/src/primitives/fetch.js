'use strict'

import { File } from 'node:buffer'
import undici from 'undici'

import {
  fromInnerResponse,
  makeNetworkError,
} from 'undici/lib/web/fetch/response'

/**
 * Default to half duplex when the caller supplies a body.
 */
function addDuplexToInit(options) {
  if (
    options == null ||
    (typeof options !== 'object' && typeof options !== 'function')
  ) {
    return options
  }

  // Undici reads body before duplex. Adding duplex to an empty init would
  // reset the referrer and referrer policy when copying a Request.
  let hasBody = false

  // Let Undici read dictionary members once, with the original getter receiver.
  // A separate target allows a default even when options.duplex is frozen.
  return new Proxy(
    {},
    {
      get(_, key) {
        const value = options[key]
        if (key === 'body') hasBody = value != null
        return key === 'duplex' && hasBody && value === undefined
          ? 'half'
          : value
      },
    },
  )
}

class Request extends undici.Request {
  constructor(input, options) {
    super(input, addDuplexToInit(options))
  }

  clone() {
    // Undici constructs its own Request when cloning. Keep its body and
    // signal handling while returning an instance of the exported Request.
    return Object.setPrototypeOf(super.clone(), Request.prototype)
  }
}

/**
 * Make the Response headers object mutable
 * Check https://github.com/nodejs/undici/blob/1cfe0949053aac6267f11b919cee9315a27f1fd6/lib/web/fetch/response.js#L41
 */
const Response = undici.Response
Response.error = function () {
  return fromInnerResponse(makeNetworkError(), '')
}

async function fetch(resource, options) {
  const res = await undici.fetch(resource, addDuplexToInit(options))
  const response = new Response(res.body, res)
  Object.defineProperty(response, 'url', { value: res.url })
  return response
}

const { Headers, FormData, WebSocket } = undici
const { Blob } = globalThis

export { fetch }
export { Blob }
export { Response }
export { File }
export { Request }
export { FormData }
export { Headers }
export { WebSocket }
