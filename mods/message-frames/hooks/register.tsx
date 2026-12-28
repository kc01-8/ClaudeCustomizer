// message-frames: part of Claude Customizer by kc01-8, MIT licence. https://github.com/kc01-8/ClaudeCustomizer
import type { Register } from 'claude-code'

import { isQuestion, isSubstantial } from './kind'

// The hover cards' navy ground, so words stay clear over a see-through window.
const GROUND = '#0b1220'
const EDGE = { you: '#5fd0c5', answer: '#ffd166', question: '#ff9f5a', error: '#ff6b6b' }

export const register: Register = on => {
  let isOn = true
  // The last words of finished turns, however short.
  const answers = new Set<string>()

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'frames',
      description: 'Frames around messages, answers and errors: /frames off, /frames on',
    })
    isOn = (await $.store.get('off')) !== true

    return next(e)
  })

  on('command.run', { command: 'frames' }, async ($, e) => {
    const asked = e.args.trim()
    if (asked !== 'on' && asked !== 'off') return { text: 'Use /frames off or /frames on.' }
    isOn = asked === 'on'
    if (isOn) await $.store.delete('off')
    else await $.store.set('off', true)
    $.ui.invalidate('ui.render')

    return { text: `Frames are ${asked}.` }
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    const answer = e.answer.trim()
    if (e.agentId === undefined && answer !== '' && !answers.has(answer)) {
      answers.add(answer)
      $.ui.invalidate('ui.render')
    }

    return result
  })

  on('ui.render', { component: 'AssistantMessage', surface: 'terminal' }, async ($, e, next) => {
    const { text } = e.props
    const isAnswer = answers.has(text.trim())
    if (!isOn || e.props.isSummary || !(isAnswer || isSubstantial(text))) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const edge = isQuestion(text) ? EDGE.question : EDGE.answer

    return (
      <Box flexDirection="column" borderStyle="round" borderColor={edge} backgroundColor={GROUND} paddingX={1} marginTop={1}>
        <Text bold color={edge}>
          {isQuestion(text) ? 'Claude has a question for you' : 'Claude'}
        </Text>
        {/* Takes back the blank row the engine puts above a message. */}
        <Box marginTop={-1}>{await next(e)}</Box>
      </Box>
    )
  })

  on('ui.render', { component: 'UserMessage', surface: 'terminal' }, async ($, e, next) => {
    const { origin } = e.props
    if (!isOn || (origin.kind !== 'composer' && origin.kind !== 'bridge')) return next(e)
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column" borderStyle="round" borderColor={EDGE.you} backgroundColor={GROUND} paddingX={1} marginTop={1}>
        <Text bold color={EDGE.you}>
          You
        </Text>
        {/* Takes back the blank row the engine puts above a message. */}
        <Box marginTop={-1}>{await next(e)}</Box>
      </Box>
    )
  })

  on('ui.render', { component: 'ToolResult', surface: 'terminal' }, async ($, e, next) => {
    if (!isOn || !e.props.isErrored) return next(e)
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column" borderStyle="round" borderColor={EDGE.error} backgroundColor={GROUND} paddingX={1}>
        <Text bold color={EDGE.error}>
          {`${e.props.tool} reported an error`}
        </Text>
        {await next(e)}
      </Box>
    )
  })
}
