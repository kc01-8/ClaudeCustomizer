import type { ClientModule } from 'claude-code'

import { mix } from './effect'

const BREATH = 20 // ticks, five a second
const [SIDES, FADE] = [[0.5, 0.26, 0.1], 0.5]

// Light along the window's edge: it breathes while Claude works or waits for an answer.
const Edge: ClientModule<{ ground: string; color: string }, number> = ({ ground, color }, surface) => {
  const { Box } = surface.elements
  if (surface.state === undefined) {
    let tick = 0
    surface.setState(0)
    surface.every(200, () => {
      if (surface.isWindowFocused && !surface.isMotionReduced) surface.setState(++tick)
    })
  }
  const breath = 1 - FADE * (0.5 + 0.5 * Math.cos(((surface.state ?? 0) / BREATH) * 2 * Math.PI))
  const { columns, rows } = surface

  return (
    <Box width={columns} height={rows}>
      {SIDES.flatMap((share, at) => {
        const lit = mix(color, ground, share * breath)
        return [
          <Box position="absolute" left={at} top={0} width={1} height={rows} backgroundColor={lit} />,
          <Box position="absolute" left={columns - 1 - at} top={0} width={1} height={rows} backgroundColor={lit} />,
        ]
      })}
    </Box>
  )
}

export default Edge
