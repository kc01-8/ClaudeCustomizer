import type { ClientModule } from 'claude-code'

import { motesAt } from './effect'
import type { Effect } from './effect'

// Draws an effect in the blank cells behind the interface, five frames a second.
const Motes: ClientModule<{ effect: Effect; ground: string }, number> = ({ effect, ground }, surface) => {
  const { Box, Text } = surface.elements
  if (surface.state === undefined) {
    let tick = 0
    surface.setState(0)
    surface.every(200, () => {
      if (surface.isWindowFocused && !surface.isMotionReduced) surface.setState(++tick)
    })
  }

  return (
    <Box width={surface.columns} height={surface.rows}>
      {motesAt(effect, ground, surface.state ?? 0, surface.columns, surface.rows).map(mote => (
        <Box position="absolute" left={mote.x} top={mote.y}>
          <Text color={mote.color} {...(mote.ground ? { backgroundColor: mote.ground } : {})}>{mote.text}</Text>
        </Box>
      ))}
    </Box>
  )
}

export default Motes
