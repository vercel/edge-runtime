import { createServer } from 'http'
import listen from 'test-listen'

export async function fetchHtml() {
  const server = createServer((_, res) => {
    res.setHeader('Content-Type', 'text/html')
    res.end('<!doctype html><title>Example Domain</title>')
  })
  try {
    return await fetch(await listen(server))
  } finally {
    server.close()
  }
}
