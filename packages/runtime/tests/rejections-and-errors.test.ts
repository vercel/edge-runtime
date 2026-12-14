import { exec } from 'child_process'
import { promisify } from 'util'
import { resolve } from 'path'

jest.setTimeout(20000)
const execAsync = promisify(exec)

it('aborts invalid response chunks without unhandled rejections', async () => {
  const result = await execAsync(
    `ts-node --transpile-only ${resolve(
      __dirname,
      './fixtures/unhandled-rejection.ts',
    )}`,
    { encoding: 'utf8' },
  )
  expect(result).toMatchObject({
    stdout: expect.stringContaining('TEST PASSED!'),
    stderr: '',
  })
})

it('logs pull errors and returns 500 without unhandled rejections', async () => {
  const result = await execAsync(
    `NODE_NO_WARNINGS=1 ts-node --transpile-only ${resolve(
      __dirname,
      './fixtures/pull-error.ts',
    )}`,
    { encoding: 'utf8' },
  )
  expect(result).toMatchObject({
    stdout: expect.stringContaining('TEST PASSED!'),
    stderr: '',
  })
})
