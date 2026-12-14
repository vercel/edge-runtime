import * as streams from 'node:stream/web'
import { parse } from 'acorn-loose'
import { createRequire } from './create-require'
import { promises as fs } from 'fs'
import { simple } from 'acorn-walk'
import { EdgeVM } from '@edge-runtime/vm'

test('exports all primitives in Edge Runtime', async () => {
  const runtime = new EdgeVM({
    codeGeneration: { strings: false, wasm: false },
  })

  const moduleRequire = createRequire(runtime.context, new Map())
  runtime.context.require = moduleRequire

  const result = moduleRequire(require.resolve('..'), require.resolve('..'))

  await expectExports(result)
  expect(result.CompressionStream).toBe(runtime.context.CompressionStream)
  expect(result.DecompressionStream).toBe(runtime.context.DecompressionStream)
})

test('exports all primitives in Node.js', async () => {
  const result = require('..')
  await expectExports(result)
  expect(result.CompressionStream).toBe(streams.CompressionStream)
  expect(result.DecompressionStream).toBe(streams.DecompressionStream)
})

async function expectExports(result: Record<string, unknown>) {
  const names = await getExportedNames()
  const expected = Object.fromEntries(
    names.map((name) => [name, expect.anything()]),
  )
  const actual = { ...result }
  for (const key of LIMBO_STATE) {
    delete expected[key]
    delete actual[key]
  }
  expect(actual).toEqual(expected)
}

async function getExportedNames() {
  const typesPath = require.resolve('@edge-runtime/primitives/types/index.d.ts')
  const typesContents = await fs.readFile(typesPath, 'utf8')
  const ast = parse(typesContents, { ecmaVersion: 'latest' })
  const exportedNames: string[] = []
  simple(ast, {
    ExportNamedDeclaration(node: any) {
      for (const specifier of node.specifiers) {
        if (specifier.exported?.name) {
          exportedNames.push(specifier.exported.name)
        }
      }
    },
  })
  return exportedNames
}

export const LIMBO_STATE = [
  'DOMException',
  'setGlobalDispatcher',
  'getGlobalDispatcher',
  'RequestInfo',
  'RequestInit',
]
