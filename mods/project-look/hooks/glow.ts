import { drawnPixels, mix } from './effect'
import type { Mote, Pixels } from './effect'

// What plays once when something good happens: a wave of light for a commit, a rocket for a push. Ten ticks a second.
export type Glow = 'commit' | 'push'
export const LASTS: Record<Glow, number> = { commit: 32, push: 52 }
// A part of the window filled with one colour.
export type Beam = { x: number; width: number; color: string }

const ROCKET: Pixels = {
  frames: [
    ['...R...', '..RRR..', '..WWW..', '.WWBWW.', '.WBBBW.', '.WWBWW.', '.WWWWW.', '.WWWWW.', 'RWWWWWR', 'RRWWWRR', 'R.YYY.R', '..YOY..', '...O...', '.......'],
    ['...R...', '..RRR..', '..WWW..', '.WWBWW.', '.WBBBW.', '.WWBWW.', '.WWWWW.', '.WWWWW.', 'RWWWWWR', 'RRWWWRR', 'R.YYY.R', '..OYO..', '..YOY..', '...Y...'],
  ],
  colors: { R: '#ff5a5a', W: '#e8edf5', B: '#4fb4ff', Y: '#ffe066', O: '#ff9a3c' },
}
const FLIGHT = 28
const [ROCKET_WIDE, ROCKET_TALL] = [7, 7]
const REACH = 8

export const glowAt = (
  glow: Glow, tick: number, columns: number, rows: number, ground: string, colors: string[],
): { beams: Beam[]; motes: Mote[] } => {
  const [beams, motes]: [Beam[], Mote[]] = [[], []]
  if (tick < 0 || tick >= LASTS[glow] || columns < 1 || rows < 1) return { beams, motes }
  const colorOf = (n: number) => colors[n % colors.length] ?? '#ffffff'
  const put = (x: number, y: number, text: string, color: string) => {
    if (x >= 0 && x < columns && y >= 0 && y < rows) motes.push({ x, y, text, color })
  }
  if (glow === 'commit') {
    const front = Math.round((tick / 22) * (columns + REACH * 4)) - REACH * 2
    for (let at = -REACH; at <= REACH; at += 1) {
      const x = Math.max(0, front + at * 2)
      const width = Math.min(columns, front + at * 2 + 2) - x
      if (width > 0) beams.push({ x, width, color: mix(colorOf(0), ground, 0.42 * (1 - Math.abs(at) / (REACH + 1)) ** 1.5) })
    }
    // Sparks stay behind for a moment where the wave went by.
    for (let n = 0; n < 40; n += 1) {
      const x = Math.floor(((n * 0.6180339887) % 1) * columns)
      const age = (front - REACH * 2 - 2 - x) / (columns + REACH * 4)
      if (age > 0 && age < 0.45) put(x, Math.floor(((n * 0.7548776662) % 1) * rows), '✦+·'[Math.min(2, Math.floor(age * 7))] ?? '·', mix(colorOf(n), ground, 1 - age * 2))
    }

    return { beams, motes }
  }
  const [left, goal] = [Math.floor((columns - ROCKET_WIDE) / 2), Math.floor(rows * 0.2)]
  if (tick < FLIGHT) {
    const gone = (tick / (FLIGHT - 1)) ** 1.6
    const top = Math.round(rows - (rows - goal) * gone)
    motes.push(...drawnPixels(ROCKET, tick, left, top, columns, rows))
    for (let puff = 0; puff < 10; puff += 1)
      put(left + 3 + ((puff * 5) % 3) - 1, top + ROCKET_TALL + puff, puff < 3 ? '▒' : puff < 7 ? '░' : '·', mix('#ffb066', ground, 0.8 - puff * 0.07))
  } else {
    const age = (tick - FLIGHT) / (LASTS.push - FLIGHT)
    const reach = Math.sqrt(age) * Math.min(columns / 3, rows)
    for (let n = 0; n < 48; n += 1) {
      const [turn, far] = [(n / 48) * Math.PI * 2, reach * (n % 3 === 0 ? 1 : n % 3 === 1 ? 0.7 : 0.4)]
      put(
        Math.round(columns / 2 + Math.cos(turn) * far), Math.round(goal + 3 + (Math.sin(turn) * far) / 2 + age * age * 4),
        age < 0.35 ? '✦' : age < 0.7 ? '+' : '·', mix(colorOf(n), ground, 1 - age * 0.85),
      )
    }
  }

  return { beams, motes }
}
