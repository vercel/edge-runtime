import { EdgeVM } from '../../src'

test('console timers share the default label and preserve literal labels', () => {
  const time = jest.spyOn(console, 'time').mockImplementation(() => {})
  const log = jest.spyOn(console, 'timeLog').mockImplementation(() => {})
  const end = jest.spyOn(console, 'timeEnd').mockImplementation(() => {})

  try {
    const vm = new EdgeVM()
    vm.evaluate(`
      console.time()
      console.timeLog()
      console.timeEnd()
      console.time('%%')
      console.timeLog('%%', 'progress')
      console.timeEnd('%%')
    `)

    expect(time.mock.calls).toEqual([[], ['%%']])
    expect(log.mock.calls).toEqual([[], ['%%', 'progress']])
    expect(end.mock.calls).toEqual([[], ['%%']])
  } finally {
    jest.restoreAllMocks()
  }
})
