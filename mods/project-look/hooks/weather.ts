import type { Effect, Layer, Pixels } from './effect'
import { mix } from './effect'
import type { Light } from './sky'
import { birds, CLOUD, floating, hung, SUN, WISP } from './sky'

// The Test Weather theme. `fair` until tests have run; `rainbow` the first time they pass after a storm.
export type Weather = 'fair' | 'clear' | 'storm' | 'rainbow'

export const weatherAfter = (now: Weather, tests: 'passed' | 'failed'): Weather =>
  tests === 'failed' ? 'storm' : now === 'storm' ? 'rainbow' : 'clear'

export const WEATHERS: Record<Weather, Light> = {
  fair: { background: '#15242f', text: '#e9f0f5', red: '#f58d88', green: '#97d3a4', yellow: '#ecd28a', blue: '#8bbbe6', magenta: '#cba9e3', cyan: '#86cfd8' },
  clear: { background: '#0c2c47', text: '#f3faff', red: '#ff918a', green: '#94ec96', yellow: '#ffe873', blue: '#7ccaff', magenta: '#e2aefa', cyan: '#74ecf5' },
  storm: { background: '#14131f', text: '#dfe0ec', red: '#ff6f77', green: '#8fbf9c', yellow: '#ffe45c', blue: '#8093d6', magenta: '#a98be0', cyan: '#7fb0cc' },
  rainbow: { background: '#122a40', text: '#f5fbff', red: '#ff8c8c', green: '#8cf0a0', yellow: '#ffe680', blue: '#80c4ff', magenta: '#e8a8ff', cyan: '#7cf0f0' },
}

const BOLT: Pixels = {
  frames: ['....YY,...YY.,..YY..,.YYYYY,...YY.,..YY..,.YY...,.Y....'.split(','), ...Array(27).fill(Array(8).fill('......'))] as string[][],
  colors: { Y: '#fff27a' },
}

// Half a ring for each colour, the outermost first.
const RAINBOW: Pixels = (() => {
  const [reach, band] = [22, 1.6]
  const rows = Array.from({ length: reach }, (_, y) =>
    Array.from({ length: reach * 2 }, (_, x) => {
      const at = Math.floor((reach - Math.hypot(x + 0.5 - reach, reach - y - 0.5)) / band)
      return 'ROYGBV'[at] ?? '.'
    }).join(''),
  )

  return { frames: [rows], colors: { R: '#c9484f', O: '#cc7a3c', Y: '#ccb84a', G: '#4fae62', B: '#4a86cc', V: '#8a5fc4' } }
})()

export const sceneIn = (weather: Weather): Effect => {
  const { background, text, yellow } = WEATHERS[weather]
  const clouds = (share: number) => ({ C: mix(text, background, share), D: mix(text, background, share * 0.6) })
  const sun = (share: number) => hung({ frames: [SUN], colors: { Y: mix(yellow, background, share), R: mix(yellow, background, share * 0.6) } }, 0.72)
  const layers: Record<Weather, Layer[]> = {
    fair: [floating(CLOUD, clouds(0.24), 0.8), floating(WISP, clouds(0.2), 1.2), floating(CLOUD, clouds(0.16), 0.5), sun(0.45)],
    clear: [floating(WISP, clouds(0.2), 0.8), birds, sun(1)],
    storm: [
      { ...hung(BOLT, 0.3), at: [0.27, 0.12] }, { ...hung({ ...BOLT, frames: [...BOLT.frames.slice(17), ...BOLT.frames.slice(0, 17)] }, 0.7), at: [0.7, 0.2] },
      { ...hung({ frames: [CLOUD], colors: clouds(0.3) }, 0), at: [0.25, 0.02] }, { ...hung({ frames: [CLOUD], colors: clouds(0.24) }, 0), at: [0.68, 0.08] },
      floating(CLOUD, clouds(0.2), 1.5), { motion: 'fall', sprites: [['│'], ['╷'], ['╵']], colors: ['#7d92d8', '#5f74b8'], amount: 'some', speed: 6 },
    ],
    rainbow: [floating(WISP, clouds(0.24), 0.8), birds, sun(1), { ...hung(RAINBOW, 0), at: [0.2, 0.25] }],
  }

  return { name: 'Weather', layers: layers[weather] }
}
