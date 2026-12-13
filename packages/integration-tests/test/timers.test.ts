import { setInterval, setTimeout } from '@edge-runtime/ponyfill'

it.each([setTimeout, setInterval])(
  '%p forwards callback arguments and returns a numeric ID',
  async (schedule) => {
    const result = await new Promise<[string, number]>((resolve) => {
      const id: number = schedule(
        (label, count) => {
          clearInterval(id)
          resolve([label, count])
        },
        0,
        'tick',
        42,
      )
      expect(typeof id).toBe('number')
    })
    expect(result).toEqual(['tick', 42])
  },
)
