export const MOTIONS = [
  'fall', 'rise', 'drift', 'drift-left', 'twinkle', 'wander', 'swirl', 'dart',
] as const
export const AMOUNTS = { one: 1, few: 10, some: 22 } as const
// A sprite is its frames, shown in turn; a frame is one to three rows of characters.
export type Layer = {
  motion: (typeof MOTIONS)[number]
  sprites: string[][]
  colors: string[]
  amount: keyof typeof AMOUNTS
  // Only the scenes of themes have these: a pace, and six colours in three rows flying behind.
  speed?: number
  trail?: string[]
}
// A loud effect is drawn in full colour, and its colours change as it goes.
export type Effect = { name: string; layers: Layer[]; isLoud?: boolean }
export type Mote = { x: number; y: number; text: string; color: string; ground?: string }

const MOST_COLUMNS = 9
const MOST_ROWS = 3
const MOST_CELLS = 220
const MOST_LOUD_CELLS = 420
const TRAIL = 18
// Characters one cell wide in a terminal font, none that turns into an emoji.
const GLYPH =
  /^[ -~\u00a1-\u00ac\u00ae-\u00ff\u16a0-\u16ea\u2022\u2219\u2500-\u25a9\u25ac-\u25b5\u25b7-\u25bf\u25c1-\u25fa\u2726\u2727\u2729-\u2732\u2735-\u273f\u2745\u2746\u2801-\u28ff]$/
const HEX = /^#[0-9a-f]{6}$/i

const isFrame = (value: unknown) => {
  if (typeof value !== 'string' || value.trim() === '') return false
  const rows = value.split('\n')

  return rows.length <= MOST_ROWS && rows.every(row => row.length <= MOST_COLUMNS && [...row].every(one => GLYPH.test(one)))
}
const isList = (value: unknown, most: number, test: (one: unknown) => boolean): value is unknown[] =>
  Array.isArray(value) && value.length > 0 && value.length <= most && value.every(test)

// Effects kept by the first version had one layer of single characters.
export const upgraded = (input: Record<string, unknown>): Record<string, unknown> =>
  input.layers === undefined && Array.isArray(input.glyphs)
    ? {
        name: input.name,
        layers: [
          {
            motion: input.motion,
            sprites: input.glyphs.map(glyph => [glyph]),
            colors: input.colors,
            amount: input.amount ?? 'few',
          },
        ],
      }
    : input

export const problemWithEffect = (input: Record<string, unknown>): string | undefined => {
  if (typeof input.name !== 'string' || input.name.trim() === '') return 'name is missing.'
  if (!isList(input.layers, 3, one => typeof one === 'object' && one !== null)) return 'layers must be a list of 1 to 3 layers.'
  for (const [at, layer] of (input.layers as Record<string, unknown>[]).entries()) {
    const where = `layer ${at + 1}:`
    if (!(MOTIONS as readonly unknown[]).includes(layer.motion)) return `${where} motion must be one of ${MOTIONS.join(', ')}.`
    if (!isList(layer.sprites, 5, sprite => isList(sprite, 6, isFrame)))
      return (
        `${where} sprites must be 1 to 5 sprites, each a list of 1 to 6 frames. A frame has up to ${MOST_ROWS} rows ` +
        `of ${MOST_COLUMNS} narrow characters: ASCII, box and block shapes, braille, runes, · • ✦ ✧. No emoji.`
      )
    if (!isList(layer.colors, 3, one => typeof one === 'string' && HEX.test(one)))
      return `${where} colors must be 1 to 3 colours like #1a2b3c.`
    if (typeof layer.amount !== 'string' || !Object.hasOwn(AMOUNTS, layer.amount)) return `${where} amount must be one, few or some.`
  }

  return undefined
}

const mix = (color: string, ground: string, share: number) =>
  `#${[1, 3, 5]
    .map(at => {
      const [a, b] = [color, ground].map(hex => parseInt(hex.slice(at, at + 2), 16)) as [number, number]
      return Math.round(a * share + b * (1 - share)).toString(16).padStart(2, '0')
    })
    .join('')}`

// A fixed scatter: the same numbers always give the same value from 0 to 1.
const scatter = (a: number, b: number) => {
  const wave = Math.sin(a * 127.1 + b * 311.7) * 43758.5453

  return wave - Math.floor(wave)
}
// Even cover with no visible pattern: each next point falls in the widest gap left.
const spread = (i: number, step: number) => (0.5 + i * step) % 1
const wrap = (value: number, size: number) => ((Math.floor(value) % size) + size) % size

// Where everything is at one tick (five a second). Colours stay muted toward the
// ground, so an effect is never as strong as the words.
export const motesAt = (effect: Effect, ground: string, tick: number, columns: number, rows: number): Mote[] => {
  if (columns < 1 || rows < 1) return []
  const motes: Mote[] = []
  let cells = 0
  for (const [depth, layer] of effect.layers.entries()) {
    const count = Math.min(AMOUNTS[layer.amount], Math.ceil((columns * rows) / 200))
    for (let n = 0; n < count; n++) {
      const i = n + depth * 29
      const sprite = layer.sprites[n % layer.sprites.length] ?? ['·']
      const frame = (sprite[Math.floor(tick / 3 + scatter(i, 7) * 6) % sprite.length] ?? '·').split('\n')
      const wide = Math.max(...frame.map(row => row.length))
      // Room past each edge, so a sprite slides in and out instead of popping.
      const [spanX, spanY] = [columns + wide * 2, rows + frame.length * 2]
      const speed = (0.08 + scatter(i, 3) * 0.14) * (layer.speed ?? 1)
      let x = spread(i, 0.7548776662) * spanX
      let y = spread(i, 0.569840291) * spanY
      let share = 0.36 + scatter(i, 4) * 0.2
      if (layer.motion === 'twinkle') {
        const age = tick / (40 + scatter(i, 5) * 50) + scatter(i, 6)
        const turn = Math.floor(age)
        x = spread(i + turn * 7, 0.7548776662) * spanX
        y = spread(i + turn * 11, 0.569840291) * spanY
        share = 0.55 * Math.sin((age - turn) * Math.PI)
      } else if (layer.motion === 'drift' || layer.motion === 'drift-left') {
        x += tick * speed * (layer.motion === 'drift' ? 2 : -2)
        y += Math.sin(tick * 0.04 + i) * 1.2
      } else if (layer.motion === 'wander') {
        x += Math.sin(tick * 0.011 + i * 2.1) * columns * 0.22 + Math.sin(tick * 0.037 + i) * 4
        y += Math.sin(tick * 0.017 + i * 1.3) * rows * 0.25
      } else if (layer.motion === 'swirl') {
        const turn = tick * 0.035 * (i % 2 === 0 ? 1 : -1) + i * 2.4
        x += Math.cos(turn) * 9
        y += Math.sin(turn) * 3.5
      } else if (layer.motion === 'dart') {
        // A quick pass, then a long rest, somewhere else each time.
        const age = tick / (110 + scatter(i, 5) * 120) + scatter(i, 6)
        const turn = Math.floor(age)
        const run = (age - turn) * 7
        if (run > 1) continue
        x = spread(i + turn * 7, 0.7548776662) * spanX + run * 34
        y = spread(i + turn * 11, 0.569840291) * spanY + run * 9
        share = 0.6 * Math.sin(run * Math.PI)
      } else {
        x += Math.sin(tick * 0.06 + i) * 1.5
        y += tick * speed * (layer.motion === 'rise' ? -1 : 1)
      }
      if (effect.isLoud) share = layer.trail ? 1 : Math.min(1, share * 1.9)
      if (share < 0.08) continue
      const [left, top] = [wrap(x, spanX) - wide, wrap(y, spanY) - frame.length]
      const hue = n + (effect.isLoud ? Math.floor(tick / 5) : 0)
      const color = mix(layer.colors[hue % layer.colors.length] ?? '#ffffff', ground, share)
      if (layer.trail)
        for (let row = 0; row < 3; row += 1)
          for (let back = 1; back <= TRAIL; back += 1) {
            // Every other pair of cells hangs lower, which makes the wave.
            const isLow = Math.floor((back + Math.floor(tick / 2)) / 3) % 2 === 1
            const [at, down] = [left - back, top + row]
            if (at < 0 || at >= columns || down < 0 || down >= rows) continue
            const [high = color, low = color] = isLow
              ? [row === 0 ? ground : layer.trail[row * 2 - 1], layer.trail[row * 2]]
              : layer.trail.slice(row * 2, row * 2 + 2)
            cells += 1
            motes.push({ x: at, y: down, text: '▀', color: high, ground: low })
          }
      for (const [down, row] of frame.entries()) {
        if (top + down < 0 || top + down >= rows) continue
        const shown = row.slice(Math.max(0, -left), Math.max(0, columns - left))
        const text = shown.trimStart()
        if (text === '') continue
        cells += text.length
        if (cells > (effect.isLoud ? MOST_LOUD_CELLS : MOST_CELLS)) return motes
        motes.push({ x: Math.max(0, left) + shown.length - text.length, y: top + down, text: text.trimEnd(), color })
      }
    }
  }

  return motes
}
