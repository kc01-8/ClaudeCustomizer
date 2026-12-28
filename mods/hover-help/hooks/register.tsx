// hover-help: part of Claude Customizer by kc01-8, MIT licence. https://github.com/kc01-8/ClaudeCustomizer
import { read } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { aboutTool, CARD, detailsOf, segmentsOf, statusOf } from './explain'

// The project-look mod's colours now, when it is there and a look is on.
const shadesNow = async ($: EngineInterface) =>
  (await read($, { plugin: 'project-look', key: 'shades' } as never).catch(() => undefined)) as unknown as
    | Record<string, string>
    | null
    | undefined

export const register: Register = on => {
  // The card floats just above the row: a Box of no height marks the row's top.
  on('ui.render', { component: 'ToolUse', surface: 'terminal' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    const row = await next(e)

    return (
      <Box key="row" flexDirection="column">
        <Box height={0}>
          <Box
            position="absolute"
            bottom={0}
            left={2}
            width={76}
            display="none"
            hover={{ display: 'flex' }}
            flexDirection="column"
            borderStyle="round"
            borderColor={CARD.edge}
            backgroundColor={CARD.ground}
            paddingX={1}
          >
            <Text bold color={CARD.title}>{e.props.tool}</Text>
            <Text color={CARD.words}>{aboutTool(e.props.tool)}</Text>
            {detailsOf(e.props).map(line => (
              <Text color={CARD.extra} wrap="wrap">{line}</Text>
            ))}
            <Text color={CARD.extra}>{statusOf(e.props)}</Text>
          </Box>
        </Box>
        {row}
      </Box>
    )
  })

  on('ui.render', { component: 'ToolGroup', surface: 'terminal' }, async ($, e, next) => {
    if (e.props.isExpanded) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const row = await next(e)
    const { calls } = e.props
    const kinds = [...new Set(calls.map(call => call.tool))]

    return (
      <Box key="group" flexDirection="column">
        <Box height={0}>
          <Box
            position="absolute"
            bottom={0}
            left={2}
            width={76}
            display="none"
            hover={{ display: 'flex' }}
            flexDirection="column"
            borderStyle="round"
            borderColor={CARD.edge}
            backgroundColor={CARD.ground}
            paddingX={1}
          >
            <Text bold color={CARD.title}>{`${calls.length} tool ${calls.length === 1 ? 'call' : 'calls'}, shown as one line`}</Text>
            {kinds.slice(0, 4).map(tool => (
              <Text color={CARD.words}>{`${tool}: ${aboutTool(tool)}`}</Text>
            ))}
            {calls.slice(-6).map(call => (
              <Text color={CARD.extra} wrap="truncate-end">
                {`• ${detailsOf(call)[0] ?? call.tool}`}
              </Text>
            ))}
            <Text color={CARD.extra}>Ctrl+O shows everything.</Text>
          </Box>
        </Box>
        {row}
      </Box>
    )
  })

  // One row, and under it a row where the hovered part is explained.
  on('ui.render', { component: 'StatusLine', surface: 'terminal' }, async ($, e, next) => {
    const segments = e.props.text === null || e.props.maxRows < 2 ? undefined : segmentsOf(e.props.text)
    if (segments === undefined) return next(e)
    const shades = await shadesNow($)
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        <Box height={1}>
          {segments.map((one, at) => (
            <Box key={`part-${at}`} flexShrink={0} hover={{ scope: `status-${at}` }}>
              {at > 0 && <Text dimColor> │ </Text>}
              {one.text.split(/(\s*[█░]+\s*)/).filter(Boolean).map(piece => (
                <Text
                  {...(one.color ? { color: shades?.[one.color] ?? one.color } : {})}
                  {...(/[█░]/.test(piece) ? {} : { hover: { underline: true, bold: true } })}
                >
                  {piece}
                </Text>
              ))}
            </Box>
          ))}
        </Box>
        <Box height={1}>
          {segments.map((one, at) => (
            <Box
              position="absolute"
              top={0}
              left={0}
              display="none"
              backgroundColor={CARD.ground}
              hover={{ scope: `status-${at}`, display: 'flex' }}
            >
              <Text bold color={CARD.title}>
                {` ${one.about.slice(0, one.about.search(/[:.]/) + 1)}`}
              </Text>
              <Text color={CARD.words} wrap="truncate-end">
                {`${one.about.slice(one.about.search(/[:.]/) + 1)} `}
              </Text>
            </Box>
          ))}
        </Box>
      </Box>
    )
  })
}
