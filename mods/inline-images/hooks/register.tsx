// inline-images: part of Claude Customizer by kc01-8, MIT licence. https://github.com/kc01-8/ClaudeCustomizer
import type { EngineInterface, Register } from 'claude-code'

import type { Picture } from '../types'

type Rendered = Picture & { width: number; height: number }

// One attached image as base64, joined from slices of at most 4 MiB.
const bytesOf = async ($: EngineInterface, id: string) => {
  let base64 = ''
  let offset: number | undefined
  do {
    const part = await $.prompt.media(offset === undefined ? { id } : { id, offset })
    if (part.base64 === undefined) return undefined
    base64 += part.base64
    offset = part.next
  } while (offset !== undefined)

  return base64
}

const render = async ($: EngineInterface, base64: string): Promise<Rendered> => {
  const env = await $.process.hookEnv()
  const ran = await $.process.run(
    ['python3', '-I', `${$.plugin.root}/hooks/render.py`, `${env.CLAUDE_PLUGIN_DATA}/images`],
    { stdin: base64 },
  )
  if (ran.exitCode !== 0) throw new Error(ran.stderr.trim().split('\n').at(-1))

  return JSON.parse(ran.stdout) as Rendered
}

// Images of submitted prompts whose row has yet to join the conversation.
let waiting: string[] = []

const flush = async ($: EngineInterface) => {
  const images = waiting
  waiting = []
  for (const base64 of images) {
    try {
      const { width, height, ...data } = await render($, base64)
      await $.session.append({
        message: {
          type: 'system',
          name: 'inline-images.picture',
          content: [{ type: 'text', text: `Image, ${width}×${height}` }],
          data,
        },
      })
    } catch (error) {
      $.ui.log(`could not draw an image: ${String(error)}`)
    }
  }
}

export const register: Register = on => {
  on('prompt.submit', async ($, e, next) => {
    // The bytes can be read only while the prompt is being submitted.
    const images: string[] = []
    for (const item of e.attachments ?? []) {
      if (item.type !== 'image' || item.id === undefined) continue
      const base64 = await bytesOf($, item.id)
      if (base64 !== undefined) images.push(base64)
    }
    waiting.push(...images)
    const entered = await next(e)
    if (entered.drop !== undefined) waiting = waiting.filter(one => !images.includes(one))

    return entered
  })

  // Drawn once the prompt's own row is in, so the picture sits under it.
  on('session.append', { door: ['prompt', 'delivery'] }, async ($, e, next) => {
    const stored = await next(e)
    if (waiting.length > 0 && e.agentId === undefined) void flush($)

    return stored
  })

  on('ui.render', { plugin: 'inline-images', component: 'picture' }, async ($, e, next) => {
    const { data, text } = e.props
    if (e.surface !== 'terminal' || data === undefined) return next(e)
    const { Box, Button, Raster, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column" marginLeft={2}>
        <Raster key="picture" columns={data.columns} rows={data.rows} cells={data.cells} />
        <Box gap={1}>
          <Text dimColor>{text}</Text>
          <Button key="open" onPress={() => $.process.run(['xdg-open', data.path])}>
            Open full size
          </Button>
        </Box>
      </Box>
    )
  })
}
