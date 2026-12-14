import { EdgeVM } from '../src'

describe('process listeners', () => {
  it.each([
    ['error', 'uncaughtException'],
    ['unhandledrejection', 'unhandledRejection'],
  ] as const)('detaches %s only after the last removal', (type, event) => {
    const runtime = new EdgeVM()
    const original = process.listeners(event)
    runtime.evaluate(`
      const first = () => {}
      const second = () => {}
      removeEventListener('${type}', first)
    `)
    expect(process.listeners(event)).toEqual(original)

    for (let i = 0; i < 2; i++) {
      runtime.evaluate(`
        addEventListener('${type}', first)
        addEventListener('${type}', second)
      `)
      expect(process.listeners(event)).toHaveLength(original.length + 1)
      runtime.evaluate(`removeEventListener('${type}', first)`)
      expect(process.listeners(event)).toHaveLength(original.length + 1)
      runtime.evaluate(`removeEventListener('${type}', second)`)
      expect(process.listeners(event)).toEqual(original)
    }
  })
})
