import { NAMES, PLAIN_STYLE, problemWith, STYLES } from './look'
import type { Look } from './look'
import { THEMES } from './themes'

// One row of the picker. `key` is the theme's /look word, `own` for the project's own look, or `saved:<name>`.
export type Choice = { key: string; look: Look }

export const isSame = (a: Look | null | undefined, b: Look | null | undefined) =>
  a && b
    ? (['name', 'background', 'text', 'scene', ...NAMES] as const).every(key => a[key] === b[key]) &&
      (Object.keys(STYLES) as (keyof typeof STYLES)[]).every(key => (a.style ?? PLAIN_STYLE)[key] === (b.style ?? PLAIN_STYLE)[key])
    : !a && !b

// A standard theme remembered before an update of it, as it is now. Its ground never changes, so that it can be told.
export const currentOf = <T extends Look | undefined>(look: T): T =>
  (look && (Object.values(THEMES).find(theme => theme.name === look.name && theme.background === look.background) as T)) || look

export const isTheme = (look: Look) => Object.values(THEMES).some(theme => isSame(theme, look))

// The look made for the project: the one set aside, or the one worn when it is no standard or saved theme.
export const ownLookOf = (own: unknown, worn: unknown, saved: Look[] = []): Look | undefined =>
  [own, worn].find(
    (look): look is Look =>
      typeof look === 'object' &&
      look !== null &&
      problemWith(look as Record<string, unknown>) === undefined &&
      !isTheme(look as Look) &&
      !saved.some(one => isSame(one, look as Look)),
  )

export const choicesOf = (own: Look | null | undefined, saved: Look[] = []): Choice[] => [
  ...Object.entries(THEMES).map(([key, look]) => ({ key, look })),
  ...saved.map(look => ({ key: `saved:${look.name}`, look })),
  ...(own ? [{ key: 'own', look: own }] : []),
]

// The choice `step` places after the one worn, round the ends; the first or last when it is none of them.
export const stepFrom = (choices: Choice[], worn: Look | null | undefined, step: 1 | -1): Look | undefined => {
  const at = choices.findIndex(one => isSame(one.look, worn))
  const next = at < 0 ? (step === 1 ? 0 : choices.length - 1) : (at + step + choices.length) % choices.length

  return choices[next]?.look
}
