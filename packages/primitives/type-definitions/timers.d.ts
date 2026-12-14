type Timer = <Args extends unknown[]>(
  callback: (...args: Args) => void,
  ms?: number,
  // Keep Args for inference. Only fixed-arity callbacks ignore extra values.
  ...args:
    | Args
    | (number extends Args['length'] ? never : [...Args, ...unknown[]])
) => number

declare const _setTimeout: Timer
declare const _setInterval: Timer
export { _setTimeout as setTimeout, _setInterval as setInterval }
