import type { Effect, Layer, Pixels } from './effect'

// The Growing World theme: a bare field at first, a forest with animals once much has been done.
const COLORS = { G: '#3f8f4f', L: '#62b35f', D: '#2a6640', T: '#7a5534', S: '#5a3d26', F: '#ff8fb8', Y: '#ffd95e', W: '#f1e7d6', B: '#a9744a' }
const AUTUMN = { ...COLORS, G: '#a8722e', L: '#d19a3d', D: '#7a4a24' }
const PINK = { ...COLORS, G: '#b9688f', L: '#e597b6', D: '#8a4a6e' }

const SEED = ['.....', '.SSS.']
const SPROUT = ['.L.L.', '..G..', '..G..', '.SSS.']
const SAPLING = ['..L..', '.LGL.', 'LGGGL', '.GGG.', '..T..', '..T..']
const YOUNG = ['...L...', '..LLG..', '.LLGGG.', 'LLGGGGD', '.GGGGD.', '...T...', '...T...', '..TTS..']
const OAK = [
  '....LLL....', '..LLLLGGG..', '.LLLLGGGGG.', 'LLLGGGGGGGD', 'LLGGGGGGGDD', '.GGGGGGGDD.', '..GGGGDDD..', '....TTS....', '....TTS....', '....TTS....', '....TTS....', '...TTTSS...',
]
const PINE = [
  '....L....', '...LGD...', '...LGD...', '..LLGGD..', '...LGD...', '..LLGGD..', '.LLGGGDD.', '..LLGGD..', '.LLGGGDD.', 'LLLGGGDDD', '....T....', '....T....', '...TTS...', '.........',
]
const FLOWER = ['.F.', 'FYF', '.F.', '.G.', '.G.', '.G.']
const DEER = ['B.B.......', '.BB.......', '.BBB......', '..BBBBBBB.', '...BBBBBBB', '...BBBBBB.', '...B.B.B.B', '...B.B.B.B']
const HUT = ['....RR......', '...RRRRRR...', '..RRRRRRRR..', '.RRRRRRRRRR.', '..WWWWWWWW..', '..WYYWWTTW..', '..WYYWWTTW..', '..WWWWWWTT..']

// How many commits and finished roadmap items (three each) until each plant is there, and how far along it then is.
const PLANTS = 16
const sownAt = (n: number) => Math.round(n ** 1.7)
const stand = (pixels: Pixels, x: number, up: number): Layer => ({ motion: 'drift', amount: 'one', sprites: [], colors: [], pixels, at: [x, 0], up })

export const worldAt = (growth: number): Effect => {
  const [small, large]: [Layer[], Layer[]] = [[], []]
  for (let n = 0; n < PLANTS && sownAt(n) <= growth; n += 1) {
    const age = growth - sownAt(n)
    const x = (0.31 + n * 0.6180339887) % 1
    const up = n % 3
    const grown = n % 4 === 2 ? PINE : OAK
    const art = age < 1 ? SEED : age < 4 ? SPROUT : age < 10 ? SAPLING : age < 24 ? YOUNG : grown
    const colors = n % 7 === 4 && grown === OAK ? PINK : n % 7 === 6 && grown === OAK ? AUTUMN : COLORS
    ;(art === grown ? large : small).push(stand({ frames: [art], colors }, x, up))
  }
  const flowers = Math.min(9, Math.floor(growth / 6))
  for (let n = 0; n < flowers; n += 1)
    small.push(stand({ frames: [FLOWER], colors: { ...COLORS, F: ['#ff8fb8', '#ffb35c', '#b79bff', '#ff7f7f'][n % 4] ?? '#ff8fb8' } }, (0.12 + n * 0.7548776662) % 1, 0))
  if (growth >= 60) small.push(stand({ frames: [DEER], colors: COLORS }, 0.44, 0))
  if (growth >= 150) small.push(stand({ frames: [HUT], colors: { ...COLORS, R: '#b5524a' } }, 0.86, 0))
  const air: Layer[] = [{ motion: 'drift', sprites: [['.'], [','], ['`']], colors: ['#7fae6a'], amount: 'few', speed: 0.5 }]
  if (growth >= 12) air.push({ motion: 'wander', sprites: [['}{', '||', '}{', '||']], colors: ['#ffb3d1'], amount: 'one' })
  if (growth >= 30) air.push({ motion: 'drift', sprites: [['v v', '- -', '^ ^', '- -']], colors: ['#cfe3c8'], amount: 'one', speed: 3 })
  if (growth >= 100) air.push({ motion: 'wander', sprites: [['•', '·', ' ·', '•']], colors: ['#e8ff7a', '#ffe066'], amount: 'few' })

  // What comes later is drawn further back.
  return { name: 'Growing world', layers: [...small, ...large, ...air] }
}
