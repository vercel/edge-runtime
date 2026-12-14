import { execFile } from 'child_process'
import { promisify } from 'util'

it('does not keep an idle process alive for an abort timeout', async () => {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [
      '-r',
      'ts-node/register/transpile-only',
      '-e',
      `
        const { EdgeVM } = require('../src')
        const signal = new EdgeVM().evaluate('AbortSignal.timeout(1000)')
        process.once('beforeExit', () => console.log(signal.aborted))
      `,
    ],
    { cwd: __dirname },
  )
  expect(stdout.trim()).toBe('false')
})
