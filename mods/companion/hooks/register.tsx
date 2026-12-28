// companion: part of Claude Customizer by kc01-8, MIT licence. https://github.com/kc01-8/ClaudeCustomizer
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Character, Mood, Scene } from '../types'
import { activityOf, feelingAbout, isNight } from './activity'
import { CLAUDE, HEIGHT, MOODS, problemWithCharacter, WIDTH } from './character'

const REST: Scene = { id: 0, mood: 'idle', caption: '' }
const scene = atom({ plugin: 'companion', key: 'scene' } as const, REST)
const character = atom({ plugin: 'companion', key: 'character' } as const, null)

const draw = ($: EngineInterface, mood: Mood, caption: string) =>
  update($, scene, now => (now.mood === mood && now.caption === caption ? now : { id: now.id + 1, mood, caption }))

// While a big moment is celebrated, what came next waits here.
let after: [Mood, string] | undefined
const show = async ($: EngineInterface, mood: Mood, caption: string) => {
  if (after) after = [mood, caption]
  else await draw($, mood, caption)
}
const celebrate = async ($: EngineInterface, [mood, caption]: [Mood, string]) => {
  const isAlready = after !== undefined
  after = ['think', 'thinking']
  await draw($, mood, caption)
  if (isAlready) return
  $.clock.after(4000, async () => {
    const next = after ?? ['idle', '']
    after = undefined
    await draw($, next[0], next[1])
  })
}

// A short reaction, then on to something else unless more has happened since.
const react = async ($: EngineInterface, mood: Mood, caption: string, ms: number, then: [Mood, string]) => {
  if (after) {
    after = then
    return
  }
  await draw($, mood, caption)
  const { id } = await read($, scene)
  $.clock.after(ms, async () => {
    if ((await read($, scene)).id === id) await show($, then[0], then[1])
  })
}

const chosen = async ($: EngineInterface, folder: string) => {
  const kept = (await $.store.get(`character:${folder}`)) as Record<string, unknown> | undefined

  return kept && problemWithCharacter(kept) === undefined ? (kept as unknown as Character) : null
}

export const register: Register = on => {
  let folder = ''
  let isOn = true

  on('session.start', async ($, e, next) => {
    folder = (await $.process.hookEnv().catch(() => undefined))?.CLAUDE_PROJECT_DIR ?? e.cwd
    isOn = (await $.store.get('off')) !== true
    await $.command.register({
      name: 'companion',
      description: 'The animated character by the prompt: /companion off, on, or claude for the usual one',
    })
    if (e.surface === 'terminal' && e.isInteractive)
      await $.tool.register({
        name: 'set_companion',
        title: 'Set companion',
        isDeferred: false,
        description:
          'Replaces the small animated Claude beside the prompt with a character you draw for this project. It ' +
          'acts out what you are doing by itself: you only draw it, once. Do it when the person asks, or when ' +
          'the project has a world of its own that suggests a creature or thing with character (a wisp for a ' +
          'magic mod, a stalker by a campfire, a robot for home automation). For ordinary projects leave Claude ' +
          `as it is. Each mood is a list of frames, three a second; a frame is up to ${HEIGHT} rows, split by ` +
          `newlines, of up to ${WIDTH} narrow characters (ASCII, block and box shapes, braille, runes, · ✦; no ` +
          'emoji). Keep the body in the same place in every frame, and make each mood read at a glance: props, ' +
          'eyes, posture. Draw idle, think and work at least; more moods make it livelier. Pass an empty moods ' +
          'object to bring Claude back.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', maxLength: 30 },
            color: { type: 'string', description: 'Body colour like #5fd0c5, clear on a dark ground' },
            accent: { type: 'string', description: 'Colour for props, eyes and the caption' },
            accentChars: { type: 'string', description: 'The characters drawn in the accent colour' },
            moods: {
              type: 'object',
              properties: Object.fromEntries(
                MOODS.map(mood => [mood, { type: 'array', maxItems: 16, items: { type: 'string' } }]),
              ),
              additionalProperties: false,
            },
          },
          required: ['name', 'color', 'accent', 'accentChars', 'moods'],
          additionalProperties: false,
        },
      })
    const kept = await chosen($, folder)
    await update($, character, () => kept)

    return next(e)
  })

  on('tool.run', { tool: 'mcp__companion__set_companion' }, async ($, e) => {
    const input = e as unknown as Record<string, unknown>
    if (Object.keys((input.moods as object | undefined) ?? {}).length === 0) {
      await $.store.delete(`character:${folder}`)
      await update($, character, () => null)

      return { result: 'Claude is back beside the prompt.' }
    }
    const problem = problemWithCharacter(input)
    if (problem !== undefined) return { deny: problem }
    const { name, color, accent, accentChars, moods } = input as unknown as Character
    const drawn = { name, color, accent, accentChars, moods }
    await $.store.set(`character:${folder}`, drawn)
    await update($, character, () => drawn)

    return { result: `${name} is now beside the prompt. It shows in fullscreen mode only.` }
  })

  on('command.run', { command: 'companion' }, async ($, e) => {
    const asked = e.args.trim()
    if (asked === 'claude') {
      await $.store.delete(`character:${folder}`)
      await update($, character, () => null)

      return { text: 'Claude is back.' }
    }
    if (asked !== 'on' && asked !== 'off')
      return { text: 'Use /companion on, /companion off or /companion claude. Or ask Claude to draw you one.' }
    isOn = asked === 'on'
    if (isOn) await $.store.delete('off')
    else await $.store.set('off', true)
    $.ui.invalidate('ui.render')

    return { text: `The companion is ${asked}.` }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) await show($, 'think', 'thinking')

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    const { mood, caption } = activityOf(e.tool, e as unknown as Record<string, unknown>)
    await show($, mood, caption)
    const ran = await next(e)
    const command = (e as unknown as { command?: unknown }).command
    const feeling =
      e.tool === 'Bash' && typeof command === 'string' && ran.deny === undefined ? feelingAbout(command, ran, ran.isError === true) : undefined
    if (feeling) await celebrate($, feeling)
    else if (ran.deny !== undefined || ran.isError === true) await react($, 'oops', 'oops', 2500, ['think', 'thinking'])
    else await show($, 'think', 'thinking')

    return ran
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId !== undefined) return result
    if (e.reason === 'error' || e.reason === 'refusal') await react($, 'oops', 'trouble', 6000, ['idle', ''])
    else if (e.isAborted) await show($, 'idle', 'stopped')
    else if (/\?[*_)"']*$/.test(e.answer.trim())) await show($, 'ask', 'your turn')
    else await react($, 'happy', 'done!', 5000, ['idle', ''])

    return result
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (!isOn || e.surface !== 'terminal' || e.props.maxColumns < WIDTH + 2) return next(e)
    const { Client } = $.ui.resolve(e)
    const { id, mood, caption } = await read($, scene)
    const isLate = await $.clock.now().then(at => isNight(new Date(at)), () => false)
    const who = (await read($, character)) ?? CLAUDE

    return (
      <Client
        key="body"
        module="./body.tsx"
        props={{ id, mood, caption, character: who, isLate }}
        width={WIDTH}
        height={HEIGHT + 1}
      />
    )
  })
}
