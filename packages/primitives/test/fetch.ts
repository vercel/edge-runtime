import { fetch, Request, Response, URL } from '..'

const url = new URL('https://example.com/')
const response: Promise<Response> = fetch(url)
fetch(url.href)
fetch(new Request(url))

// @ts-expect-error A URL-shaped object is not a URL.
fetch({ href: url.href })
