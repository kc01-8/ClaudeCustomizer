import type { Pixels } from './effect'

// Nyan Cat as pixels: a letter is a colour below, a dot is see-through.
const TART = [
  '..KKKKKKKKKKKKKKKKK..',
  '.KTTTTTTTTTTTTTTTTTK.',
  'KTTTPPPPPPPPPPPPPTTTK',
  'KTTPPPPPPDPPDPPPPPTTK',
  'KTPPDPPPPPPPPPPPPPPTK',
  'KTPPPPPPPPPPPPDPPPPTK',
  'KTPPPPPPPPPPPPPPPPPTK',
  'KTPPPPPPDPPPPPPPPPPTK',
  'KTPPPPPPPPPPPPPPPPPTK',
  'KTPPPDPPPPPPPPPPPPPTK',
  'KTPPPPPPPPPPPPPPPPPTK',
  'KTPDPPPPPPPPPPPPPPPTK',
  'KTPPPPPPDPPPPPPPPPPTK',
  'KTPPPPPPPPPPPPPPPPPTK',
  'KTTPDPPPPPPPPPPPPPTTK',
  'KTTTPPPPPPPPPPPPPTTTK',
  '.KTTTTTTTTTTTTTTTTTK.',
  '..KKKKKKKKKKKKKKKKK..',
]
const HEAD = [
  '..KK........KK..',
  '.KGGK......KGGK.',
  '.KGGGK....KGGGK.',
  '.KGGGGKKKKGGGGK.',
  '.KGGGGGGGGGGGGK.',
  'KGGGGGGGGGGGGGGK',
  'KGGGWKGGGGGWKGGK',
  'KGGGKKGGGKGKKGGK',
  'KGCCGGGGGGGGGCCK',
  'KGCCGKGGKGGKGCCK',
  '.KGGGKKKKKKKGGK.',
  '..KGGGGGGGGGGK..',
  '...KKKKKKKKKK...',
]
const PAW = ['KGGK', 'KGGK', '.KK.']
const TAIL_UP = ['KKKK...', 'KGGKK..', 'KKGGKKK', '.KKGGGG', '..KKKKK']
const TAIL_LEVEL = ['.......', 'KKKKKKK', 'KGGGGGG', 'KKKKKKK', '.......']
const TAIL_DOWN = [...TAIL_UP].reverse()
const [WIDE, TALL] = [34, 22]

// Each step of the run: tail, how far the body and head sit from their place, and how far the paws have swung.
const STEPS = [
  { tail: TAIL_UP, body: 0, head: [0, 0], paws: 0 },
  { tail: TAIL_LEVEL, body: 0, head: [1, 0], paws: 1 },
  { tail: TAIL_DOWN, body: 1, head: [1, 1], paws: 2 },
  { tail: TAIL_DOWN, body: 1, head: [1, 1], paws: 1 },
  { tail: TAIL_LEVEL, body: 1, head: [0, 1], paws: 0 },
  { tail: TAIL_UP, body: 0, head: [0, 0], paws: -1 },
] as const

const stepOf = ({ tail, body, head, paws }: (typeof STEPS)[number]): string[] => {
  const grid = Array.from({ length: TALL }, () => Array<string>(WIDE).fill('.'))
  const put = (part: readonly string[], left: number, top: number) => {
    for (const [y, row] of part.entries())
      for (const [x, one] of [...row].entries()) {
        const line = grid[top + y]
        if (one !== '.' && line && left + x >= 0 && left + x < WIDE) line[left + x] = one
      }
  }
  put(tail, 0, 7 + body)
  for (const left of [6, 11, 21, 26]) put(PAW, left + paws, 17 + body)
  put(TART, 6, body)
  put(HEAD, 16 + head[0], 5 + head[1])

  return grid.map(row => row.join(''))
}

export const CAT: Pixels = {
  frames: STEPS.map(stepOf),
  colors: { K: '#000000', T: '#ffcc99', P: '#ff99ff', D: '#ff3399', G: '#999999', W: '#ffffff', C: '#ff9999' },
  trail: ['#ff0000', '#ff9900', '#ffff00', '#33ff00', '#0099ff', '#6633ff'],
}

// A star bursts from a dot to a ring and is gone.
export const STAR: Pixels = {
  frames: [
    ['.......', '.......', '.......', '...W...', '.......', '.......', '.......', '.......'],
    ['.......', '.......', '...W...', '..W.W..', '...W...', '.......', '.......', '.......'],
    ['.......', '...W...', '...W...', '.WW.WW.', '...W...', '...W...', '.......', '.......'],
    ['...W...', '...W...', '.......', 'WW.W.WW', '.......', '...W...', '...W...', '.......'],
    ['...W...', '.W...W.', '.......', 'W.....W', '.......', '.W...W.', '...W...', '.......'],
    ['...W...', '.......', '.......', 'W.....W', '.......', '.......', '...W...', '.......'],
  ],
  colors: { W: '#ffffff' },
}
