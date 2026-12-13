it.each([
  { method: 'assert' },
  { method: 'count' },
  { method: 'countReset' },
  { method: 'debug' },
  { method: 'dir' },
  { method: 'error' },
  { method: 'info' },
  { method: 'log' },
  { method: 'time' },
  { method: 'timeEnd' },
  { method: 'timeLog' },
  { method: 'trace' },
  { method: 'warn' },
] as const)('$method', ({ method }) => {
  expect(console).toHaveProperty(method, expect.any(Function))
  expect(typeof console[method].bind(console)).toBe('function')
})
