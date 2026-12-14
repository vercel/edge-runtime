import { execFile } from 'child_process'
import { promisify } from 'util'
import { EdgeVM } from '../src'

it('does not keep an idle process alive for an abort timeout', async () => {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [
      '-r',
      'ts-node/register/transpile-only',
      '-e',
      `
        const { EdgeVM } = require('../src')
        const vm = new EdgeVM()
        const short = vm.evaluate('AbortSignal.timeout(1000)')
        const long = vm.evaluate('AbortSignal.timeout(2 ** 31)')
        process.once('beforeExit', () => console.log(short.aborted, long.aborted))
      `,
    ],
    { cwd: __dirname },
  )
  expect(stdout.trim()).toBe('false false')
})

it('keeps long deadlines pending across the host timer limit', () => {
  jest.useFakeTimers()
  try {
    const vm = new EdgeVM()
    const maxDelay = 2 ** 31 - 1
    const signal = vm.evaluate(`AbortSignal.timeout(${maxDelay + 1})`)
    jest.advanceTimersByTime(maxDelay)
    expect(signal.aborted).toBe(false)
    jest.advanceTimersByTime(1)
    expect(signal.aborted).toBe(true)
    expect(signal.reason.name).toBe('TimeoutError')
  } finally {
    jest.useRealTimers()
  }
})

it('rejects timeout delays outside the Web IDL range', () => {
  const vm = new EdgeVM()
  const typeError = vm.evaluate('TypeError')
  for (const delay of ['-1', 'NaN', 'Infinity', '2 ** 53', 'undefined']) {
    expect(() => vm.evaluate(`AbortSignal.timeout(${delay})`)).toThrow(
      typeError,
    )
  }
})
