import type { Style } from '../types'
import { NAMES, PLAIN_STYLE, problemWith, STYLES } from './look'
import type { Look } from './look'

// The rows of the Customize screen. Each one changes the whole look, never a single colour.
export const DIALS = [
  { label: 'Background', less: 'darker', more: 'lighter' },
  { label: 'Colours', less: 'softer', more: 'stronger' },
  { label: 'Tone', less: 'cooler', more: 'warmer' },
] as const
export type Change = (typeof DIALS)[number]['less' | 'more']

const WARM = '#ff9a3c'
const COOL = '#4a90ff'

const channels = (hex: string) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16))
const hexOf = (values: number[]) =>
  `#${values.map(value => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, '0')).join('')}`
const mixed = (hex: string, other: string, share: number) => {
  const goal = channels(other)

  return hexOf(channels(hex).map((value, at) => value + ((goal[at] ?? value) - value) * share))
}
// Moves a colour away from its own grey, or toward it.
const vivid = (hex: string, by: number) => {
  const values = channels(hex)
  const grey = values.reduce((sum, value) => sum + value, 0) / values.length

  return hexOf(values.map(value => grey + (value - grey) * by))
}

const recoloured = (look: Look, change: (hex: string) => string): Look => ({
  ...look,
  ...Object.fromEntries(NAMES.map(name => [name, change(look[name])])),
})

const changed = (look: Look, how: Change): Look => {
  if (how === 'darker') return { ...look, background: mixed(look.background, '#000000', 0.2) }
  if (how === 'lighter') return { ...look, background: mixed(look.background, '#ffffff', 0.025) }
  if (how === 'softer') return recoloured(look, hex => vivid(hex, 0.85))
  if (how === 'stronger') return recoloured(look, hex => vivid(hex, 1.15))
  const goal = how === 'warmer' ? WARM : COOL
  const toned = recoloured(look, hex => mixed(hex, goal, 0.08))

  return { ...toned, background: mixed(look.background, goal, 0.02), text: mixed(look.text, goal, 0.05) }
}

// One step of a dial; undefined at its end, where the look would stop changing or become unreadable.
export const turned = (look: Look, how: Change): Look | undefined => {
  const next = changed(look, how)
  const isSame = (['background', 'text', ...NAMES] as const).every(key => next[key] === look[key].toLowerCase())

  return isSame || problemWith(next) !== undefined ? undefined : next
}

// The rows below the dials: how graphs and the side panel are drawn. Each is one button that goes to the next choice.
export const OPTIONS: { key: keyof Style; label: string; say: (style: Style) => string }[] = [
  { key: 'ground', label: 'Backing', say: ({ ground }) => ({ raised: 'raised', clear: 'see-through', quote: 'dark quote box' })[ground] },
  { key: 'fill', label: 'Charts', say: ({ fill }) => fill },
  { key: 'outlines', label: 'Outlines', say: ({ outlines }) => (outlines ? 'on' : 'off') },
]
export const switched = (look: Look, key: keyof Style): Look => {
  const style = look.style ?? PLAIN_STYLE
  const all: readonly unknown[] = STYLES[key]

  return { ...look, style: { ...style, [key]: all[(all.indexOf(style[key]) + 1) % all.length] } }
}

// Customizing Ember gives "My Ember"; customizing that one again replaces it.
export const customName = (name: string) => (name.startsWith('My ') ? name : `My ${name}`)

export const isNamed = (look: Look, name: string) => look.name.toLowerCase() === name.toLowerCase()

// The saved themes that can still be worn, whatever the store holds.
export const savedFrom = (stored: unknown): Look[] =>
  Array.isArray(stored)
    ? stored.filter((look): look is Look => typeof look === 'object' && look !== null && problemWith(look) === undefined)
    : []

// Saving under a name in use replaces that theme, in its place.
export const withSaved = (saved: Look[], look: Look): Look[] =>
  saved.some(one => isNamed(one, look.name)) ? saved.map(one => (isNamed(one, look.name) ? look : one)) : [...saved, look]
