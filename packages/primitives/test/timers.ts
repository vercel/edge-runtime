import { setInterval, setTimeout } from '..'

const timeout: number = setTimeout((label) => label.toUpperCase(), 0, 'tick')
const interval: number = setInterval((count) => count.toFixed(), 0, 1)

setTimeout(() => {}, 0, 'unused')
setInterval((label) => label.toUpperCase(), 0, 'tick', 42)

// @ts-expect-error A rest parameter consumes all remaining arguments.
setTimeout((...labels: string[]) => labels, 0, 'tick', 42)
// @ts-expect-error The callback requires a value after the delay.
setTimeout((value: number) => value, 0)
// @ts-expect-error The forwarded value must match the callback parameter.
setInterval((value: number) => value, 0, 'tick')
