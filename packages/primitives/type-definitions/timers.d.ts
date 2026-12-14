type Timer = {
  // Infer the supplied arguments first so omitted parameters can use
  // their own default initializers without a generic contextual type.
  <Args extends unknown[], Callback extends (...args: Args) => void>(
    callback: Callback,
    ms?: number,
    ...args: Args
  ): number

  // An annotated callback can supply narrower types, e.g. a literal or tuple.
  <Args extends unknown[]>(
    callback: (...args: Args) => void,
    ms?: number,
    // Keep Args for inference. Only fixed-arity callbacks ignore extra values.
    ...args:
      Args | (number extends Args['length'] ? never : [...Args, ...unknown[]])
  ): number
}

declare const _setTimeout: Timer
declare const _setInterval: Timer
export { _setTimeout as setTimeout, _setInterval as setInterval }
