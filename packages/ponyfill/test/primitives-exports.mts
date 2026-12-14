import primitives, { Request } from '@edge-runtime/primitives'
import * as namespace from '@edge-runtime/primitives'

const request: typeof Request = primitives.Request
const instance: Request = new namespace.default.Request('https://example.com/')
