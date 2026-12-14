import { crypto, Crypto, CryptoKey, SubtleCrypto } from '..'
import type {
  Crypto as Provider,
  CryptoKey as Key,
  SubtleCrypto as Subtle,
} from '..'

const provider: Provider = crypto
const subtle: Subtle = provider.subtle

declare const value: unknown
if (value instanceof Crypto) value.getRandomValues(new Uint8Array(1))
if (value instanceof SubtleCrypto) value.digest('SHA-256', new Uint8Array(1))
if (value instanceof CryptoKey) {
  const key: Key = value
  const extractable: boolean = key.extractable
}
