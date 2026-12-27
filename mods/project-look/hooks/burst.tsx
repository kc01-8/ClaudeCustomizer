import type { ClientModule } from 'claude-code'

import { glowAt, LASTS } from './glow'
import type { Glow } from './glow'

// Plays one glow behind the interface, then draws nothing more.
const Burst: ClientModule<{ glow: Glow; ground: string; colors: string[] }, number> = ({ glow, ground, colors }, surface) => {
  const { Box, Text } = surface.elements
  if (surface.state === undefined) {
    let tick = 0
    surface.setState(0)
    surface.every(100, () => {
      if (tick <= LASTS[glow]) surface.setState(++tick)
    })
  }
  const { beams, motes } = surface.isMotionReduced
    ? { beams: [], motes: [] }
    : glowAt(glow, surface.state ?? 0, surface.columns, surface.rows, ground, colors)

  return (
    <Box width={surface.columns} height={surface.rows}>
      {beams.map(beam => (
        <Box position="absolute" left={beam.x} top={0} width={beam.width} height={surface.rows} backgroundColor={beam.color} />
      ))}
      {motes.map(mote => (
        <Box position="absolute" left={mote.x} top={mote.y}>
          <Text color={mote.color} {...(mote.ground ? { backgroundColor: mote.ground } : {})}>{mote.text}</Text>
        </Box>
      ))}
    </Box>
  )
}

export default Burst
