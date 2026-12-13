type Timer = <Args extends unknown[]>(
  callback: (...args: Args) => void,
  ms?: number,
  ...args: Args
) => number

declare const _setTimeout: Timer
declare const _setInterval: Timer
export { _setTimeout as setTimeout, _setInterval as setInterval }
