import type { Effect } from './effect'
import { campfireAt } from './campfire'
import type { Streak } from './campfire'
import { heated } from './heat'
import { NAMES } from './look'
import type { Look } from './look'
import { SCENES } from './scenes'
import { lightAt, sceneAt } from './sky'
import { THEMES } from './themes'
import { sceneIn, WEATHERS } from './weather'
import type { Weather } from './weather'
import { worldAt } from './world'

// What the living themes and the heat go by.
export type Now = { at: Date; heat: number; growth: number; weather: Weather; streak: Streak }

const hasColoursOf = (look: Look, theme: Look | undefined) =>
  theme !== undefined && (['background', 'text', ...NAMES] as const).every(name => look[name] === theme[name])

// A look as it is at this moment. A living theme whose colours the person changed keeps those, and its scene.
export const lookNow = (look: Look, now: Now): Look => {
  const light = hasColoursOf(look, THEMES.sunrise) ? lightAt(now.at) : hasColoursOf(look, THEMES.weather) ? WEATHERS[now.weather] : {}

  return heated({ ...look, ...light }, now.heat)
}

export const sceneNow = (name: string | undefined, now: Now): Effect | undefined =>
  name === 'sky' ? sceneAt(now.at) : name === 'world' ? worldAt(now.growth) : name === 'weather' ? sceneIn(now.weather) : name === 'campfire' ? campfireAt(now.streak) : SCENES[name ?? '']
