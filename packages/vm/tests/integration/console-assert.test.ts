import { EdgeVM } from '../../src'

test('console.assert only formats messages for failed assertions', () => {
  const assertion = jest.spyOn(console, 'assert').mockImplementation(() => {})
  try {
    const vm = new EdgeVM()
    vm.evaluate(`
      const value = {
        [Symbol.for('edge-runtime.inspect.custom')]() {
          throw new Error('unexpected inspection')
        }
      }
      console.assert(true, value)
      console.assert('truthy', '%s', value)
      console.assert(false, 'expected %d', 42)
      console.assert(false)
    `)

    expect(assertion.mock.calls).toEqual([[false, 'expected 42'], [false]])
  } finally {
    assertion.mockRestore()
  }
})
