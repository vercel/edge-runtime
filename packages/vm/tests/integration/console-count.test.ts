import { Console } from 'node:console'
import { Writable } from 'node:stream'
import { EdgeVM } from '../../src'

test('resets only the selected console counter', () => {
  const lines: string[] = []
  const output = new Writable({
    write(chunk, _, done) {
      lines.push(chunk.toString().trimEnd())
      done()
    },
  })
  const host = jest.replaceProperty(globalThis, 'console', new Console(output))
  try {
    const vm = new EdgeVM()
    vm.evaluate(`
      console.count()
      console.count('requests')
      console.countReset('requests')
      console.count('requests')
      console.count()
      console.countReset()
      console.count()
    `)
    expect(lines).toEqual([
      'default: 1',
      'requests: 1',
      'requests: 1',
      'default: 2',
      'default: 1',
    ])
  } finally {
    host.restore()
  }
})
