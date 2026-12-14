import { expect } from '@jest/globals'
import type { MatcherContext, MatcherFunction } from 'expect'
import type { JSONBodyParams, TextBody } from './types'

export function assertRequestOrResponse(
  actual: unknown,
): asserts actual is Request | Response {
  if (actual instanceof Request || actual instanceof Response) return
  throw new Error('Expected a Request or Response instance')
}

function matchBody(
  context: MatcherContext,
  type: 'JSON' | 'text',
  received: unknown,
  expected: unknown,
) {
  const pass = context.equals(received, expected, context.customTesters)
  const { printReceived, printExpected } = context.utils
  return {
    message: () =>
      `expected ${type} body ${printReceived(received)} ${pass ? 'not ' : ''}to be ${printExpected(expected)}`,
    pass,
  }
}

function directBodyMatcher<Args extends unknown[]>(
  match: MatcherFunction<Args>,
): MatcherFunction<Args> {
  return function (actual, ...args) {
    // Jest 29 sets promise even for direct assertions (''). Its asymmetric
    // adapter omits it and reads pass synchronously, so reject before returning a Promise.
    if (this.promise === undefined) {
      throw new Error(
        'Use an awaited body assertion outside the equality matcher.',
      )
    }
    return match.call(this, actual, ...args)
  }
}

expect.extend({
  toHaveJSONBody: directBodyMatcher(async function (
    actual,
    ...args: JSONBodyParams
  ) {
    assertRequestOrResponse(actual)
    const [body] = args
    const contentType = actual.headers.get('Content-Type')

    const mediaType = contentType?.split(';', 1)[0].trim().toLowerCase()
    if (mediaType !== 'application/json') {
      const type = actual instanceof Request ? 'request' : 'response'
      return {
        message: () =>
          [
            `${this.utils.matcherHint('toHaveJSONBody')}\n`,
            `Expected ${type} to have "Content-Type": ${this.utils.printExpected(
              'application/json',
            )}`,
            `Received: ${this.utils.printReceived(contentType)}`,
          ].join('\n'),
        pass: false,
      }
    }
    const json = await actual.clone().json()
    return matchBody(this, 'JSON', json, body)
  }),
  toHaveTextBody: directBodyMatcher(async function (actual, body: TextBody) {
    assertRequestOrResponse(actual)
    const text = await actual.clone().text()
    return matchBody(this, 'text', text, body)
  }),
})
