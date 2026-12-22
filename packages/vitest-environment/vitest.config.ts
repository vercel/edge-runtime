import { defineConfig } from 'vitest/config'

const test = {
  environment: './dist/index.js',
  // Load the built workspace packages natively, as if they were published.
  server: { deps: { external: [/\/packages\/[^/]+\/dist\//] } },
}

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          ...test,
          name: 'forks',
          pool: 'forks',
          include: ['test/index.test.ts', 'test/setup.test.ts'],
        },
      },
      {
        test: {
          ...test,
          name: 'vmForks',
          pool: 'vmForks',
          include: ['test/index.test.ts', 'test/vm.test.ts'],
        },
      },
    ],
  },
})
