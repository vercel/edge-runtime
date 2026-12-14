import { fetch, Request, Response, URL, URLSearchParams } from '..'
import type { URL as EdgeURL, URLSearchParams as Params } from '..'

const url: EdgeURL = new URL('https://example.com/')
const params: Params = new URLSearchParams(url.searchParams)
url.search = params.toString()
const response: Promise<Response> = fetch(url)
fetch(url.href)
fetch(new Request(url))

// @ts-expect-error A URL-shaped object is not a URL.
fetch({ href: url.href })
