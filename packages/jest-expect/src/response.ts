import type { Status, StatusParams } from './types'

function assertResponse(actual: unknown): asserts actual is Response {
  if (actual instanceof Response) return
  throw new Error('Expected a Response instance')
}

const HTTP_STATUS_CODE_RANGES: Record<number, Status> = {
  '1': 'Informational',
  '2': 'Successful',
  '3': 'Redirection',
  '4': 'Client Error',
  '5': 'Server Error',
}

expect.extend({
  toHaveStatus(actual, ...args: StatusParams) {
    assertResponse(actual)
    const [status] = args
    if (typeof status === 'string') {
      const matchedRange =
        HTTP_STATUS_CODE_RANGES[Math.floor(actual.status / 100)]
      const pass = matchedRange === status
      return {
        message: () => {
          const expected = Object.entries(HTTP_STATUS_CODE_RANGES).find(
            ([, label]) => label === status,
          )
          const range = expected ? `${expected[0]}xx` : status
          const label = matchedRange ? ` (${matchedRange})` : ''
          return `expected ${actual.status}${label}${pass ? ' not' : ''} to be in status range (${range})`
        },
        pass,
      }
    }
    const pass = actual.status === status
    if (pass) {
      return {
        message: () => `expected ${actual.status} not to be ${status}`,
        pass,
      }
    }
    return {
      message: () => `expected ${actual.status} to be ${status}`,
      pass,
    }
  },
})
