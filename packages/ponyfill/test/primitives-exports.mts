import primitives, { Request } from '@edge-runtime/primitives'
import { load } from '@edge-runtime/primitives/load'
import * as namespace from '@edge-runtime/primitives'

const request: typeof Request = primitives.Request
const instance: Request = new namespace.default.Request('https://example.com/')
const lazy: typeof Request = load().Request
