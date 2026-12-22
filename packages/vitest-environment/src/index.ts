import { EdgeVM } from '@edge-runtime/vm'
import type { Environment } from 'vitest/environments'

const GLOBAL_ALIASES = ['window', 'self', 'top', 'parent']

const environment: Environment = {
  name: 'edge-runtime',
  viteEnvironment: 'ssr',
  // Used by the `vmThreads` and `vmForks` pools: tests run inside the context.
  setupVM() {
    const { context } = createVM()
    return {
      getVmContext: () => context,
      teardown() {},
    }
  },
  // Used by the `threads` and `forks` pools: tests run in the Node.js context,
  // so only the globals that Node.js doesn't provide are added.
  setup(global) {
    const { context } = createVM()
    const originals = new Map<string, PropertyDescriptor | undefined>()

    const define = (key: string, value: unknown) => {
      originals.set(key, Object.getOwnPropertyDescriptor(global, key))
      Object.defineProperty(global, key, {
        configurable: true,
        enumerable: false,
        value,
        writable: true,
      })
    }

    for (const key of Object.getOwnPropertyNames(context)) {
      if (key in global || GLOBAL_ALIASES.includes(key)) continue
      const value = context[key]
      define(key, isPlainFunction(key, value) ? value.bind(context) : value)
    }

    for (const key of GLOBAL_ALIASES) {
      define(key, global)
    }

    return {
      teardown(global) {
        originals.forEach((descriptor, key) => {
          if (descriptor) {
            Object.defineProperty(global, key, descriptor)
          } else {
            delete global[key]
          }
        })
      },
    }
  },
}

function createVM() {
  return new EdgeVM({
    extend: (context) => {
      context.global = context
      context.Buffer = Buffer
      return context
    },
  })
}

/**
 * Functions such as `addEventListener` rely on the context they were defined
 * in, while classes must keep their identity.
 */
function isPlainFunction(key: string, value: unknown): value is Function {
  return typeof value === 'function' && key[0] !== key[0].toUpperCase()
}

export default environment
