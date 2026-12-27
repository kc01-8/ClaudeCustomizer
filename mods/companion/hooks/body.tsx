import type { ClientModule } from 'claude-code'

import type { Character, Mood } from '../types'
import { framesFor, HEIGHT, piecesOf, WIDTH } from './character'

const SLEEPY_AFTER = 180 * 3 // three minutes, at three frames a second
let shown = { id: -1, from: 0 }

const Body: ClientModule<{ id: number; mood: Mood; caption: string; character: Character }, number> = (props, surface) => {
  const { Box, Text } = surface.elements
  const { id, caption, character } = props
  if (surface.state === undefined) {
    let tick = 0
    surface.setState(0)
    surface.every(333, () => {
      if (surface.isWindowFocused && !surface.isMotionReduced) surface.setState(++tick)
    })
  }
  const tick = surface.state ?? 0
  if (shown.id !== id) shown = { id, from: tick }
  const age = Math.max(0, tick - shown.from)
  const isAsleep = props.mood === 'idle' && age > SLEEPY_AFTER
  const mood = isAsleep ? 'sleep' : props.mood
  const frames = framesFor(character, mood)
  // Asleep, it breathes slowly.
  const frame = frames[Math.floor(isAsleep ? age / 3 : age) % frames.length] ?? ''
  const rows = frame.split('\n')

  return (
    <Box flexDirection="column" width={WIDTH}>
      {Array.from({ length: HEIGHT }, (_, at) => (
        <Box height={1}>
          {piecesOf((rows[at] ?? '').padEnd(WIDTH), character.accentChars).map(piece => (
            <Text color={piece.isAccent ? character.accent : character.color}>{piece.text}</Text>
          ))}
        </Box>
      ))}
      <Text color={character.accent} wrap="truncate-end">
        {(isAsleep ? 'zzz' : caption) || ' '}
      </Text>
    </Box>
  )
}

export default Body
