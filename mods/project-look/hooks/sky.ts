import { mix } from './effect'
import type { Effect, Layer, Pixels } from './effect'
import { NAMES } from './look'
import type { Look } from './look'

// The Sunrise & Sunset theme: its colours and scene at any time of day.
export type Light = Pick<Look, 'background' | 'text' | (typeof NAMES)[number]>
const LIGHTS = {
  night: { background: '#070b1c', text: '#dfe6fb', red: '#ff7a8c', green: '#7fd9a6', yellow: '#f3d98b', blue: '#7f9fff', magenta: '#b79bff', cyan: '#74cdee' },
  dawn: { background: '#1c1233', text: '#f4e6f5', red: '#ff7f98', green: '#93d9a4', yellow: '#ffcf8f', blue: '#94a4ff', magenta: '#e39bff', cyan: '#8ccfee' },
  sunrise: { background: '#321626', text: '#ffeede', red: '#ff8a7a', green: '#b2dc86', yellow: '#ffc861', blue: '#a5b2ff', magenta: '#ff9fc4', cyan: '#8fdcd6' },
  morning: { background: '#10263a', text: '#eef7ff', red: '#ff8d85', green: '#93e39a', yellow: '#ffdf7d', blue: '#80c2ff', magenta: '#dba9f7', cyan: '#78e3ea' },
  noon: { background: '#0c2c47', text: '#f3faff', red: '#ff918a', green: '#94ec96', yellow: '#ffe873', blue: '#7ccaff', magenta: '#e2aefa', cyan: '#74ecf5' },
  golden: { background: '#2b1c0c', text: '#fff1d8', red: '#ff8560', green: '#c2dc72', yellow: '#ffc948', blue: '#9dbcf0', magenta: '#ffa29b', cyan: '#94d8bf' },
  sunset: { background: '#381315', text: '#ffe9d9', red: '#ff7f62', green: '#bfd67b', yellow: '#ffb84a', blue: '#b0acff', magenta: '#ff8fae', cyan: '#96d0d2' },
  dusk: { background: '#201138', text: '#f0e4fa', red: '#ff7b93', green: '#94d2a4', yellow: '#f8c47f', blue: '#96a0ff', magenta: '#d28fff', cyan: '#80c5e8' },
} satisfies Record<string, Light>

// When the sun comes up and goes down here, in hours. Which half of the world this is shows in when its clocks change;
// where they never do, a day of twelve hours is a fair guess.
export const sunOf = (at: Date) => {
  const ahead = (one: Date) => -one.getTimezoneOffset()
  const [january, july] = [ahead(new Date(at.getFullYear(), 0, 1)), ahead(new Date(at.getFullYear(), 6, 1))]
  const day = (at.getTime() - new Date(at.getFullYear(), 0, 1).getTime()) / 86400000
  const half = 6 + 1.4 * Math.sign(july - january) * Math.cos(((day - 172) / 365) * 2 * Math.PI)
  const noon = 12 + (ahead(at) > Math.min(january, july) ? 1 : 0)

  return { rise: noon - half, noon, set: noon + half }
}
const hourOf = (at: Date) => at.getHours() + at.getMinutes() / 60

const between = (from: string, to: string, share: number) => mix(to, from, share)

export const lightAt = (at: Date): Light => {
  const { rise, noon, set } = sunOf(at)
  const hour = hourOf(at)
  const day: [number, Light][] = [
    [0, LIGHTS.night], [rise - 1.6, LIGHTS.night], [rise - 0.6, LIGHTS.dawn], [rise + 0.3, LIGHTS.sunrise], [rise + 1.8, LIGHTS.morning],
    [noon, LIGHTS.noon], [set - 2.2, LIGHTS.morning], [set - 1, LIGHTS.golden], [set, LIGHTS.sunset], [set + 0.7, LIGHTS.dusk],
    [set + 1.9, LIGHTS.night], [24, LIGHTS.night],
  ]
  const next = Math.max(1, day.findIndex(([from]) => from > hour))
  const [[from, before], [to, after]] = [day[next - 1], day[next]] as [[number, Light], [number, Light]]
  const share = (hour - from) / (to - from)

  return Object.fromEntries(
    (['background', 'text', ...NAMES] as const).map(name => [name, between(before[name], after[name], share)]),
  ) as Light
}

export const SUN = [
  '......R......', '..R...R...R..', '...R.....R...', '.....YYY.....', '....YYYYY....', '...YYYYYYY...', 'RR.YYYYYYY.RR',
  '...YYYYYYY...', '....YYYYY....', '.....YYY.....', '...R.....R...', '..R...R...R..', '......R......', '.............',
]
const MOON = ['...MMMM...', '..MMMM....', '.MMMM.....', '.MMM......', '.MMM......', '.MMM......', '.MMMM.....', '..MMMM..M.', '...MMMMM..', '..........']
export const CLOUD = ['......CCCC......', '...CCCCCCCCC....', '..CCCCCCCCCCCC..', '.CCCCCCCCCCCCCC.', 'CCCCCCCCCCCCCCCC', '.DDDDDDDDDDDDDD.']
export const WISP = ['...CCCC...', '.CCCCCCCC.', 'CCCCCCCCCC', '.DDDDDDDD.']

export const floating = (art: string[], colors: Record<string, string>, speed: number): Layer => ({
  motion: 'drift', amount: 'one', speed, sprites: [], colors: [], pixels: { frames: [art], colors },
})
export const hung = (pixels: Pixels, along: number): Layer => ({
  motion: 'drift', amount: 'one', sprites: [], colors: [], pixels,
  // Up at one side, over the top, and down at the other.
  at: [0.03 + along * 0.94, 0.72 - Math.sin(along * Math.PI) * 0.68],
})
export const birds: Layer = { motion: 'drift', amount: 'one', speed: 3, sprites: [['  v v\n v   ', '  - -\n -   ', '  ^ ^\n ^   ', '  - -\n -   ']], colors: ['#ffd9b0'] }

export const sceneAt = (at: Date): Effect => {
  const { rise, set } = sunOf(at)
  const hour = hourOf(at)
  const { background, yellow, red, text } = lightAt(at)
  const isDay = hour >= rise && hour < set
  const layers: Layer[] = []
  if (isDay) {
    const along = (hour - rise) / (set - rise)
    // Red by the horizon, yellow up high.
    const height = Math.sin(along * Math.PI)
    const disc = between(red, yellow, Math.min(1, height * 2))
    const clouds = { C: between(background, text, 0.22), D: between(background, text, 0.13) }
    layers.push(floating(CLOUD, clouds, 0.6), floating(WISP, clouds, 1), hung({ frames: [SUN], colors: { Y: disc, R: between(background, disc, 0.6) } }, along))
    if (height < 0.6) layers.push(birds)
  } else {
    const along = (hour >= set ? hour - set : hour + 24 - set) / (rise + 24 - set)
    const isDeep = along > 0.1 && along < 0.9
    layers.push(hung({ frames: [MOON], colors: { M: between(background, '#fff4cf', 0.8) } }, along))
    layers.push({ motion: 'twinkle', sprites: [['·'], ['✦'], ['+'], ['·']], colors: ['#dbe4ff', '#9db4ff', '#ffe9a8'], amount: isDeep ? 'some' : 'few' })
    if (isDeep) layers.push({ motion: 'dart', sprites: [['─·✦']], colors: ['#ffffff'], amount: 'one' })
  }

  return { name: 'Sky', layers }
}
