import type { ClientModule } from 'claude-code'

import type { Graph } from '../types'
import { cardOf } from './charts'
import type { Colours } from './charts'
import type { GraphId } from './graphs'

type Props = { place: number; id: GraphId; graph: Graph | null; colours: Colours; isClear: boolean; hasOutlines: boolean; width: number; height: number }

// One graph of the page. A module of its own, because all nine in one drawing would be past the size a drawing may have.
const Card: ClientModule<Props, null> = ({ place, id, graph, colours, isClear, hasOutlines, width, height }, surface) => {
  const { Box, Text } = surface.elements

  return (
    <Box flexDirection="column" width={width} height={height} {...(isClear ? {} : { backgroundColor: colours.background })}>
      {cardOf(place, id, graph ?? undefined, colours, width, height, hasOutlines)
        .runs(parseInt(colours.background.slice(1), 16))
        .map(row => (
          <Text wrap="truncate-end">
            {row.map(run => (
              <Text color={run.color} {...(run.ground ? { backgroundColor: run.ground } : {})}>
                {run.text}
              </Text>
            ))}
          </Text>
        ))}
    </Box>
  )
}

export default Card
