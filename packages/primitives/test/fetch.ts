import { fetch, Request, Response, URL, URLSearchParams } from '..'
import type { URL as EdgeURL, URLSearchParams as Params } from '..'

const url: EdgeURL = new URL('https://example.com/')
const params: Params = new URLSearchParams(url.searchParams)
url.search = params.toString()
const response: Promise<Response> = fetch(url)
fetch(url.href)
const request = new Request(url, { duplex: 'half' })
const duplex: 'half' = request.duplex
fetch(request, { duplex })
const copy: Request = request.clone()
const clonedDuplex: 'half' = copy.clone().duplex

// @ts-expect-error Only half duplex is supported.
new Request(url, { duplex: 'full' })
// @ts-expect-error Fetch uses the same duplex mode as Request.
fetch(url, { duplex: 'full' })

// @ts-expect-error A URL-shaped object is not a URL.
fetch({ href: url.href })
