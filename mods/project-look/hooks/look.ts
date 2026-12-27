import type { Style } from '../types'

export const NAMES = ['red', 'green', 'yellow', 'blue', 'magenta', 'cyan'] as const
export type Look = { name: string; background: string; text: string; style?: Style; scene?: string } & Record<(typeof NAMES)[number], string>

export const PLAIN_STYLE: Style = { ground: 'raised', fill: 'shaded', outlines: true }
export const STYLES = {
  ground: ['raised', 'clear', 'quote'],
  fill: ['shaded', 'flat', 'fade', 'rainbow', 'spots', 'swirl', 'mushrooms'],
  outlines: [true, false],
} as const
// The ground message-frames draws quoted words on.
const QUOTE = '#0b1220'

const HEX = /^#[0-9a-f]{6}$/i
const channels = (hex: string) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16))
const luminance = (hex: string) => {
  const [r = 0, g = 0, b = 0] = channels(hex).map(value => {
    const part = value / 255
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a: string, b: string) => {
  const [low = 0, high = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y)

  return (high + 0.05) / (low + 0.05)
}
const lighter = (hex: string, share = 0.3) =>
  `#${channels(hex).map(value => Math.round(value + (255 - value) * share).toString(16).padStart(2, '0')).join('')}`

// What is wrong with a look, in words that say how to fix it; undefined when it is fine.
export const problemWith = (input: Record<string, unknown>): string | undefined => {
  if (typeof input.name !== 'string' || input.name.trim() === '') return 'name is missing.'
  for (const key of ['background', 'text', ...NAMES])
    if (typeof input[key] !== 'string' || !HEX.test(input[key] as string)) return `${key} must be a colour like #1a2b3c.`
  const look = input as Look
  // Claude Code draws its own text for a dark window, so the ground stays dark.
  if (contrast(look.background, '#ffffff') < 12) return 'background is too light: pick a much darker one.'
  if (contrast(look.background, look.text) < 8) return 'text is too close to the background: make it lighter.'
  const faint = NAMES.filter(name => contrast(look.background, look[name]) < 4)

  return faint.length > 0 ? `${faint.join(', ')} too dim on the background: make lighter.` : undefined
}

// ANSI colours 1 to 6 are red, green, yellow, blue, magenta, cyan; 9 to 14 their bright forms.
export const codesFor = (look: Look) =>
  `\x1b]11;${look.background}\x07\x1b]10;${look.text}\x07` +
  NAMES.map((name, at) => `\x1b]4;${at + 1};${look[name]}\x07\x1b]4;${at + 9};${lighter(look[name])}\x07`).join('')

// Konsole resets a palette colour only when it is named.
export const RESET =
  '\x1b]111\x07\x1b]110\x07' + NAMES.map((_, at) => `\x1b]104;${at + 1}\x07\x1b]104;${at + 9}\x07`).join('')

// What other mods draw with: the look's colours, and a ground a shade above its own for panels.
export const shadesOf = ({ name: _, scene: __, style = PLAIN_STYLE, background, ...colours }: Look) => ({
  ...colours, ...style, background,
  panel: style.ground === 'quote' ? QUOTE : style.ground === 'clear' ? background : lighter(background, 0.05),
})
