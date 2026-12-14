export const ReflectGetOwnPropertyDescriptor = Reflect.getOwnPropertyDescriptor

function GetOwnGetter(target: object, key: string) {
  const descriptor = ReflectGetOwnPropertyDescriptor(target, key)
  return descriptor ? descriptor.get : undefined
}

export const ReflectGetPrototypeOf = Reflect.getPrototypeOf
const TypedArray = ReflectGetPrototypeOf(Uint8Array)!

export const ArrayPrototypeFilter = Array.prototype.filter
export const ArrayPrototypePush = Array.prototype.push
export const DatePrototypeGetTime = Date.prototype.getTime
export const DatePrototypeToISOString = Date.prototype.toISOString
export const ObjectGetOwnPropertyNames = Object.getOwnPropertyNames
export const ObjectGetOwnPropertySymbols = Object.getOwnPropertySymbols
export const ObjectKeys = Object.keys
export const ObjectPrototypePropertyIsEnumerable =
  Object.prototype.propertyIsEnumerable
export const ObjectPrototypeToString = Object.prototype.toString
export const MapPrototypeGetSize = GetOwnGetter(Map.prototype, 'size')!
export const SetPrototypeGetSize = GetOwnGetter(Set.prototype, 'size')!
export const StringPrototypeIncludes = String.prototype.includes
export const SymbolIterator = Symbol.iterator
export const SymbolPrototypeToString = Symbol.prototype.toString
export const TypedArrayPrototypeGetLength = GetOwnGetter(
  (TypedArray as any).prototype,
  'length',
)!

export type TypedArray =
  | BigInt64Array
  | BigUint64Array
  | Float32Array
  | Float64Array
  | Int8Array
  | Int16Array
  | Int32Array
  | Uint8Array
  | Uint8ClampedArray
  | Uint16Array
  | Uint32Array

const typedArrayStrings = new Set([
  '[object BigInt64Array]',
  '[object BigUint64Array]',
  '[object Float32Array]',
  '[object Float64Array]',
  '[object Int8Array]',
  '[object Int16Array]',
  '[object Int32Array]',
  '[object Uint8Array]',
  '[object Uint8ClampedArray]',
  '[object Uint16Array]',
  '[object Uint32Array]',
])

export const isTypedArray = (value: unknown): value is TypedArray =>
  kind(value, 'object') &&
  typedArrayStrings.has(ObjectPrototypeToString.call(value))

export function kind(value: unknown, type: 'bigint'): value is bigint
export function kind(value: unknown, type: 'boolean'): value is boolean
export function kind(value: unknown, type: 'function'): value is Function
export function kind(value: unknown, type: 'number'): value is number
export function kind(value: unknown, type: 'string'): value is string
export function kind(value: unknown, type: 'symbol'): value is symbol
export function kind(
  value: unknown,
  type: 'object',
): value is Record<string | number | symbol, unknown>
export function kind(value: unknown, type: string): value is unknown {
  return typeof value === type
}

export function getConstructorName(value: object): string | undefined {
  // An own constructor is data to display. Look up the type without invoking getters.
  let prototype = ReflectGetPrototypeOf(value)
  let seen: Set<object> | undefined
  while (prototype && !seen?.has(prototype)) {
    const ctor = ReflectGetOwnPropertyDescriptor(
      prototype,
      'constructor',
    )?.value
    if (
      kind(ctor, 'function') &&
      ReflectGetOwnPropertyDescriptor(ctor, 'prototype')?.value === prototype
    ) {
      const name = ReflectGetOwnPropertyDescriptor(ctor, 'name')?.value
      if (kind(name, 'string')) return name
    }
    // A proxy can report a cycle. Ordinary instances return before allocating a set.
    seen ??= new Set()
    seen.add(prototype)
    prototype = ReflectGetPrototypeOf(prototype)
  }
}

export const getPrefix = (constructor: string = '', size = '') =>
  `${constructor}${size} `
