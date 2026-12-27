import type { Character, Mood } from '../types'

export const WIDTH = 13
export const HEIGHT = 3
export const MOODS: Mood[] = [
  'idle', 'sleep', 'think', 'work', 'read', 'write', 'run', 'search', 'web', 'agent', 'happy', 'oops', 'ask',
  'cheer', 'launch', 'storm',
]

const EYES = { open: '▛███▜', shut: '█████', left: '▜███▜', right: '▛███▛', cross: 'x███x' }
const LEGS = { still: '  ▘▘ ▝▝  ', stepA: '  ▝▘ ▝▘  ', stepB: '  ▘▝ ▘▝  ', tucked: '   ▘ ▝   ' }
type Pose = { eyes?: keyof typeof EYES; legs?: keyof typeof LEGS; arms?: 'down' | 'up'; beside?: [string, string, string] }

// One frame of Claude: nine columns of body, a gap, and three columns for what it holds.
const pose = ({ eyes = 'open', legs = 'still', arms = 'down', beside = ['', '', ''] }: Pose = {}) => {
  const body =
    arms === 'up'
      ? [`▗▐${EYES[eyes]}▌▖`, ' ▜█████▛ ', LEGS[legs]]
      : [` ▐${EYES[eyes]}▌ `, '▝▜█████▛▘', LEGS[legs]]

  return body.map((row, at) => `${row} ${beside[at]}`).join('\n')
}

export const CLAUDE: Character = {
  name: 'Claude',
  color: '#d97757',
  accent: '#ffd166',
  accentChars: 'xzZ.·?!$_/\\|-=[]()+*✦✧oO<>~,',
  moods: {
    idle: [
      pose(), pose(), pose(), pose(), pose(), pose({ eyes: 'shut' }), pose(), pose(), pose({ eyes: 'left' }),
      pose({ eyes: 'left' }), pose(), pose(), pose({ eyes: 'right' }), pose({ eyes: 'right' }), pose({ eyes: 'shut' }),
    ],
    sleep: [
      pose({ eyes: 'shut', legs: 'tucked', beside: ['', 'z', ''] }),
      pose({ eyes: 'shut', legs: 'tucked', beside: [' z', '', ''] }),
      pose({ eyes: 'shut', legs: 'tucked', beside: ['  Z', '', ''] }),
      pose({ eyes: 'shut', legs: 'tucked' }),
    ],
    think: [
      pose({ eyes: 'right', beside: ['·', '', ''] }),
      pose({ eyes: 'right', beside: ['··', '', ''] }),
      pose({ eyes: 'right', beside: ['···', '', ''] }),
      pose({ eyes: 'left', beside: [' ··', '', ''] }),
      pose({ eyes: 'shut', beside: ['  ·', '', ''] }),
    ],
    work: [
      pose({ legs: 'stepA', beside: ['', ' | ', ''] }), pose({ legs: 'stepB', beside: ['', ' / ', ''] }),
      pose({ legs: 'stepA', beside: ['', ' - ', ''] }), pose({ legs: 'stepB', beside: ['', ' \\ ', ''] }),
    ],
    read: [
      pose({ eyes: 'right', beside: ['', '[= ', '[- '] }), pose({ eyes: 'right', beside: ['', '[==', '[- '] }),
      pose({ eyes: 'left', beside: ['', '[==', '[= '] }), pose({ eyes: 'left', beside: ['', '[==', '[=='] }),
    ],
    write: [
      pose({ eyes: 'right', beside: ['', '/', '_'] }), pose({ eyes: 'right', beside: ['', ' /', '__'] }),
      pose({ eyes: 'right', beside: ['', '  /', '___'] }), pose({ eyes: 'shut', beside: ['', '  |', '___'] }),
    ],
    run: [
      pose({ legs: 'stepA', beside: ['', '$', ''] }), pose({ legs: 'stepB', beside: ['', '$_', ''] }),
      pose({ legs: 'stepA', beside: ['', '$ _', ''] }), pose({ legs: 'stepB', beside: ['', '$ ', ''] }),
    ],
    search: [
      pose({ eyes: 'right', beside: ['', 'O', '\\'] }), pose({ eyes: 'right', beside: ['', ' O', ' \\'] }),
      pose({ eyes: 'right', beside: [' O', '  \\', ''] }), pose({ eyes: 'left', beside: ['', ' O', ' \\'] }),
    ],
    web: [
      pose({ beside: ['', '(|)', ''] }), pose({ beside: ['', '(/)', ''] }),
      pose({ beside: ['', '(-)', ''] }), pose({ beside: ['', '(\\)', ''] }),
    ],
    agent: [
      pose({ eyes: 'right', beside: ['', '▟█▙', '▘ ▝'] }), pose({ eyes: 'right', beside: ['▗▄▖', '▜█▛', ''] }),
    ],
    happy: [
      pose({ arms: 'up', legs: 'tucked', beside: ['✦', '', ''] }), pose({ arms: 'down', beside: [' ✧', '', ''] }),
      pose({ arms: 'up', legs: 'tucked', beside: ['  ✦', '✧', ''] }), pose({ arms: 'down', beside: ['', ' ✦', ''] }),
    ],
    oops: [pose({ eyes: 'cross', beside: [' !', '', ''] }), pose({ eyes: 'cross', legs: 'tucked', beside: ['', ' !', ''] })],
    ask: [
      pose({ arms: 'up', beside: ['?', '', ''] }), pose({ beside: [' ?', '', ''] }),
      pose({ arms: 'up', beside: ['?', '', ''] }), pose({ eyes: 'shut', beside: [' ?', '', ''] }),
    ],
    cheer: [
      pose({ arms: 'up', legs: 'tucked', beside: ['✦ ✧', ' ✦ ', ''] }), pose({ beside: ['✧ ✦', '', ' ✧'] }),
      pose({ arms: 'up', legs: 'tucked', eyes: 'shut', beside: [' ✦', '✧ ✦', ''] }), pose({ beside: ['✦', ' ✧', '✦'] }),
    ],
    launch: [
      pose({ eyes: 'right', beside: ['', ' ▲', ' █'] }), pose({ eyes: 'right', beside: ['', ' ▲', ' █'] }),
      pose({ eyes: 'right', beside: [' ▲', ' █', ' *'] }), pose({ eyes: 'right', beside: [' █', ' *', ' ·'] }),
      pose({ arms: 'up', eyes: 'right', beside: [' *', ' ·', ''] }), pose({ arms: 'up', legs: 'tucked', beside: ['✦', '', ''] }),
      pose({ arms: 'up', beside: ['✧ ✦', '', ''] }), pose({ arms: 'up', legs: 'tucked', beside: [' ✧', '', ''] }),
    ],
    storm: [
      pose({ eyes: 'shut', legs: 'tucked', beside: ['▄█▄', "' '", " ' "] }), pose({ eyes: 'shut', legs: 'tucked', beside: ['▄█▄', " ' ", "' '"] }),
      pose({ eyes: 'cross', legs: 'tucked', beside: ['▄█▄', ' / ', '/  '] }), pose({ eyes: 'shut', legs: 'tucked', beside: ['▄█▄', "' '", " ' "] }),
    ],
  },
}

const BUSY: Mood[] = ['read', 'write', 'run', 'search', 'web', 'agent']
// A drawn character may lack the newer moods.
const NEAREST: Partial<Record<Mood, Mood>> = { cheer: 'happy', launch: 'happy', storm: 'oops' }
export const framesFor = (character: Character, mood: Mood): string[] =>
  character.moods[mood] ??
  character.moods[NEAREST[mood] ?? mood] ??
  (BUSY.includes(mood) ? character.moods.work : undefined) ??
  character.moods[mood === 'work' ? 'think' : 'idle'] ??
  character.moods.idle ?? ['']

// A row in pieces, each wholly in one of the two colours.
export const piecesOf = (row: string, accentChars: string) => {
  const pieces: { text: string; isAccent: boolean }[] = []
  for (const one of row) {
    const last = pieces.at(-1)
    const isAccent = one === ' ' ? (last?.isAccent ?? false) : accentChars.includes(one)
    if (last && last.isAccent === isAccent) last.text += one
    else pieces.push({ text: one, isAccent })
  }

  return pieces
}

const GLYPH =
  /^[ -~\u00a1-\u00ac\u00ae-\u00ff\u16a0-\u16ea\u2022\u2219\u2500-\u25a9\u25ac-\u25b5\u25b7-\u25bf\u25c1-\u25fa\u2726\u2727\u2729-\u2732\u2735-\u273f\u2801-\u28ff]$/
const isFrame = (value: unknown) =>
  typeof value === 'string' && value.trim() !== '' && value.split('\n').length <= HEIGHT &&
  value.split('\n').every(row => row.length <= WIDTH && [...row].every(one => GLYPH.test(one)))

export const problemWithCharacter = (input: Record<string, unknown>): string | undefined => {
  if (typeof input.name !== 'string' || input.name.trim() === '') return 'name is missing.'
  for (const key of ['color', 'accent'])
    if (typeof input[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(input[key] as string)) return `${key} must be a colour like #1a2b3c.`
  if (typeof input.accentChars !== 'string') return 'accentChars must be text; it may be empty.'
  const moods = input.moods as Record<string, unknown> | undefined
  if (typeof moods !== 'object' || moods === null) return 'moods is missing.'
  for (const needed of ['idle', 'think', 'work']) if (moods[needed] === undefined) return `moods.${needed} is missing.`
  for (const [mood, frames] of Object.entries(moods)) {
    if (!(MOODS as string[]).includes(mood)) return `there is no mood called ${mood}.`
    if (!Array.isArray(frames) || frames.length < 1 || frames.length > 16 || !frames.every(isFrame))
      return `moods.${mood} must be 1 to 16 frames, each up to ${HEIGHT} rows of ${WIDTH} narrow characters and no emoji.`
  }

  return undefined
}
