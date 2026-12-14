export type Crypto = typeof globalThis.crypto
export type SubtleCrypto = Crypto['subtle']
export type CryptoKey = Awaited<ReturnType<SubtleCrypto['importKey']>>

// Some Node declarations expose crypto without global constructors. Preserve
// host statics when present and allow instanceof narrowing otherwise.
type HostConstructor<Name extends string, Instance> =
  typeof globalThis extends Record<Name, infer C>
    ? C
    : (abstract new () => Instance) & { readonly prototype: Instance }

export const crypto: Crypto
export const Crypto: HostConstructor<'Crypto', Crypto>
export const CryptoKey: HostConstructor<'CryptoKey', CryptoKey>
export const SubtleCrypto: HostConstructor<'SubtleCrypto', SubtleCrypto>
