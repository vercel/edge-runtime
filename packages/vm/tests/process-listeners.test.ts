import { EdgeVM } from '../src'

describe('process listeners', () => {
  const events = [
    ['error', 'uncaughtException'],
    ['unhandledrejection', 'unhandledRejection'],
  ] as const

  it.each(events)('detaches %s only after the last removal', (type, event) => {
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

  it.each(events)(
    'keeps the active %s callbacks when an older VM removes its listeners',
    (type, event) => {
      const original = process.listeners(event)
      const older = new EdgeVM()
      const active = new EdgeVM()
      const first = jest.fn()
      const second = jest.fn()
      const current = jest.fn()
      older.context.addEventListener(type, first)
      older.context.addEventListener(type, second)
      active.context.addEventListener(type, current)

      for (const handler of [first, second]) {
        older.context.removeEventListener(type, handler)
        const added = process
          .listeners(event)
          .filter((fn) => !original.includes(fn))
        expect(added).toHaveLength(1)
        added[0](new Error('test'), Promise.resolve())
      }
      expect(current).toHaveBeenCalledTimes(2)
      expect(second).not.toHaveBeenCalled()
      active.context.removeEventListener(type, current)
      expect(process.listeners(event)).toEqual(original)
    },
  )

  it.each(
    events.flatMap(([type, event]) =>
      (['newListener', 'removeListener'] as const).map(
        (hook) => [type, event, hook] as const,
      ),
    ),
  )(
    'keeps the latest %s handler registered during %s through the %s hook',
    (type, event, hook) => {
      const original = process.listeners(event)
      const older = new EdgeVM()
      const active = new EdgeVM()
      const first = jest.fn()
      const current = jest.fn()
      function registerCurrent(name: string | symbol) {
        if (name !== event) return
        process.off(hook, registerCurrent)
        active.context.addEventListener(type, current)
      }

      process.on(hook, registerCurrent)
      try {
        older.context.addEventListener(type, first)
        if (hook === 'removeListener') {
          older.context.removeEventListener(type, first)
        }

        const added = process
          .listeners(event)
          .filter((fn) => !original.includes(fn))
        expect(added).toHaveLength(1)
        added[0](new Error('test'), Promise.resolve())
        expect(current).toHaveBeenCalledTimes(1)
        expect(first).not.toHaveBeenCalled()
      } finally {
        process.off(hook, registerCurrent)
        older.context.removeEventListener(type, first)
        active.context.removeEventListener(type, current)
      }
      expect(process.listeners(event)).toEqual(original)
    },
  )
})
