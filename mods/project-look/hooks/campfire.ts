import type { Effect, Layer, Pixels } from './effect'

// The Campfire theme: a fire that grows with the days in a row that had a commit.
export type Streak = { days: number; isToday: boolean }

const COLORS = { W: '#fff3c4', Y: '#ffd24a', O: '#ff9130', R: '#e8482a', L: '#7a4a2c', D: '#4c2d1d', S: '#8b8794', T: '#c9773f', U: '#8f4f2a', B: '#2a1a14' }

// One moment of a fire that many pixels wide and tall, on its logs. The same numbers always give the same flame.
const flame = (wide: number, tall: number, moment: number): string[] => {
  const middle = (wide - 1) / 2
  const rows = Array.from({ length: tall }, (_, y) =>
    Array.from({ length: wide + 4 }, (_, column) => {
      const x = column - 2
      const up = (tall - 1 - y) / tall
      const sway = Math.sin(moment * 2.1 + up * 4) * up * wide * 0.12
      const lick = 0.78 + 0.22 * Math.sin(x * 1.9 + moment * 2.6) * Math.cos(x * 0.8 - moment * 1.7)
      const inside = 1 - Math.abs(x - middle - sway) / (middle + 0.6) - (up / lick) ** 1.4

      return inside > 0.62 ? 'W' : inside > 0.38 ? 'Y' : inside > 0.16 ? 'O' : inside > 0 ? 'R' : '.'
    }).join(''),
  )

  return [...rows, ...logs(wide)]
}
const logs = (wide: number) => [`.${'L'.repeat(wide + 2)}.`, `${'DL'.repeat(Math.ceil((wide + 4) / 2)).slice(0, wide + 4)}`]
const fire = (wide: number, tall: number): Pixels => ({
  frames: [0, 1, 2, 3, 4, 5].flatMap(moment => [flame(wide, tall, moment), flame(wide, tall, moment)]),
  colors: COLORS,
})

const TENT = [
  '.......TU.......', '......TTUU......', '.....TTTUUU.....', '....TTTBBUUU....', '...TTTTBBUUUU...', '..TTTTBBBBUUUU..', '.TTTTTBBBBUUUUU.', 'TTTTTBBBBBBUUUUU',
]
const SEAT = ['.LLLLLLLL.', 'DLLLLLLLLD', 'DDDDDDDDDD', '..........']

const placed = (pixels: Pixels, x: number, up: number): Layer => ({ motion: 'drift', amount: 'one', sprites: [], colors: [], pixels, at: [x, 0], up })
const words = (text: string, color: string): Layer => ({ motion: 'drift', amount: 'one', sprites: [[text]], colors: [color], at: [0.5, 0], up: 0 })

export const campfireAt = ({ days, isToday }: Streak): Effect => {
  const size: [number, number] | undefined = days < 1 ? undefined : days < 3 ? [5, 6] : days < 7 ? [9, 10] : days < 14 ? [13, 14] : days < 30 ? [17, 20] : [23, 28]
  const said = days < 1 ? 'commit to light the fire' : `${days}-day streak${isToday ? '' : ' · commit today to keep it'}`
  const layers: Layer[] = [words(said, isToday ? '#ffd9a0' : '#c9b8d8')]
  layers.push(placed(size ? fire(...size) : { frames: [logs(5)], colors: COLORS }, 0.5, 2))
  if (days >= 7) layers.push(placed({ frames: [SEAT], colors: COLORS }, 0.34, 2), placed({ frames: [SEAT], colors: COLORS }, 0.66, 2))
  if (days >= 14) layers.push(placed({ frames: [TENT], colors: COLORS }, 0.16, 2))
  if (size) layers.push({ motion: 'rise', sprites: [['•', '·', '∙'], ["'", '·']], colors: ['#ff9130', '#ffd24a'], amount: days >= 7 ? 'some' : 'few' })
  else layers.push({ motion: 'rise', sprites: [['~', '-']], colors: ['#8b8794'], amount: 'one' })
  layers.push({ motion: 'twinkle', sprites: [['·'], ['✦'], ['·']], colors: ['#c9d6ff', '#ffe9c8'], amount: 'few' })

  return { name: 'Campfire', layers }
}
