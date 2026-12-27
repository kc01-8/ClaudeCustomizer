import { atom, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { AMOUNTS, MOTIONS, problemWithEffect, upgraded } from './effect'
import type { Effect } from './effect'
import { codesFor, NAMES, problemWith, RESET, shadesOf } from './look'
import type { Look } from './look'
import { THEMES } from './themes'

const shades = atom({ plugin: 'project-look', key: 'shades' } as const, null)

const publish = ($: EngineInterface, look: Look | undefined) =>
  update($, shades, () => (look === undefined ? null : shadesOf(look)))

const print = async ($: EngineInterface, codes: string) => {
  const ran = await $.process.run(['python3', '-I', `${$.plugin.root}/hooks/tty.py`], { stdin: codes })
  if (ran.exitCode !== 0) throw new Error(ran.stderr.trim())
}

// Colours the tab and remembers the look for the folder.
const wear = async ($: EngineInterface, folder: string, look: Look) => {
  await print($, codesFor(look))
  await $.store.set(`look:${folder}`, look)
  await publish($, look)
}

const keptEffect = async ($: EngineInterface, folder: string) => {
  const kept = (await $.store.get(`effect:${folder}`)) as Record<string, unknown> | undefined
  const now = kept && upgraded(kept)

  return now && problemWithEffect(now) === undefined ? (now as unknown as Effect) : undefined
}

const colour = (description: string) => ({ type: 'string', pattern: '^#[0-9a-fA-F]{6}$', description })

export const register: Register = on => {
  let cwd = ''
  // False in a run with no window of its own, which may sit inside another session's tab.
  let isMine = false
  // What is drawn now: the effect, and the ground its colours are muted toward.
  let effect: Effect | undefined
  let ground = '#232627'

  on('session.start', async ($, e, next) => {
    // The folder Claude was started in: the working folder moves with each `cd`.
    cwd = (await $.process.hookEnv().catch(() => undefined))?.CLAUDE_PROJECT_DIR ?? e.cwd
    if (e.surface === 'terminal' && e.isInteractive) {
      isMine = true
      await $.command.register({
        name: 'look',
        description: `Terminal colours and effects: /look ${Object.keys(THEMES).join(', ')}, off, on, reset, effects off, effects on`,
      })
      await $.tool.register({
        name: 'set_look',
        title: 'Set look',
        isDeferred: false,
        description:
          'Recolours the terminal tab to suit the project being worked on. Call it once, unasked, when it is ' +
          'clear what the project is and no look is set for it, and again when the work moves to a different ' +
          'project or a clearly different kind of work, or when the person asks. Do not call it for small ' +
          'changes of task. Take the colours from what the project is about, its setting, its own art or brand ' +
          'colours. The background must be very dark; text and the six colours must read clearly on it. Keep ' +
          'red, green and yellow recognisable, as they mean error, success and warning. It is remembered for ' +
          'the folder. Mention a change in a few words at most.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', maxLength: 40, description: 'A short name for the look' },
            background: colour('Very dark, tinted to the theme'),
            text: colour('Main text, light'),
            ...Object.fromEntries(NAMES.map(name => [name, colour(`The theme's ${name}`)])),
          },
          required: ['name', 'background', 'text', ...NAMES],
          additionalProperties: false,
        },
      })
      await $.tool.register({
        name: 'set_effect',
        title: 'Set effect',
        isDeferred: false,
        description:
          'Shows a small animated scene in the blank parts of the terminal, behind the text. Invent one that could ' +
          'only belong to this project and this work: think what lives, moves or glows in its world, then draw it ' +
          'as tiny sprites that animate. Avoid the obvious (plain dots, generic sparkles, matrix rain) unless it ' +
          'truly fits. Combine up to 3 layers that tell one story, such as quiet dust, a few characteristic ' +
          'things, and one rare surprise. Ideas of the kind wanted: a moth circling embers for a forge; fish ' +
          'and rising bubbles for water work; ><> turning to <>< ; a tiny beetle crossing while hunting bugs; ' +
          'cogs that turn, | / - \\ , for a build; runes that kindle and fade with a wandering wisp for magic. ' +
          'Animate by giving a sprite several frames, all the same size. Motions: fall, rise, drift (right), ' +
          'drift-left, twinkle (fades in and out in place), wander (roams), swirl (circles), dart (a rare quick ' +
          'streak). It must stay quiet: colours are muted for you, and most layers want few or one. Call it, ' +
          'unasked, once the project is clear and none is set, and again with a new scene when the activity ' +
          'changes in kind, not for each small step. Use an empty layers list to stop it. It shows only in ' +
          'fullscreen mode, and is remembered for the folder. Do not remark on it beyond a few words.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', maxLength: 40, description: 'A short name, such as Moths at the forge' },
            layers: {
              type: 'array',
              maxItems: 3,
              items: {
                type: 'object',
                properties: {
                  motion: { type: 'string', enum: [...MOTIONS] },
                  sprites: {
                    type: 'array',
                    maxItems: 5,
                    description:
                      'Each sprite is a list of 1 to 6 frames. A frame is up to 3 rows, split by newlines, of up to ' +
                      '9 narrow characters: ASCII, box and block shapes, braille, runes, · • ✦ ✧. No emoji.',
                    items: { type: 'array', maxItems: 6, items: { type: 'string' } },
                  },
                  colors: { type: 'array', maxItems: 3, items: { type: 'string' }, description: 'Like #ff8800' },
                  amount: { type: 'string', enum: Object.keys(AMOUNTS) },
                },
                required: ['motion', 'sprites', 'colors', 'amount'],
                additionalProperties: false,
              },
            },
          },
          required: ['name', 'layers'],
          additionalProperties: false,
        },
      })
      const saved = (await $.store.get(`look:${cwd}`)) as Look | undefined
      const isOff = (await $.store.get('off')) === true
      await publish($, !isOff && saved && problemWith(saved) === undefined ? saved : undefined)
      if (!isOff && saved && problemWith(saved) === undefined)
        await print($, codesFor(saved)).catch(error => $.ui.log(String(error), { to: 'debug' }))
      if (saved) ground = saved.background
      const kept = await keptEffect($, cwd)
      const isStill = isOff || (await $.store.get('still')) === true
      effect = isStill ? undefined : kept
      $.ui.invalidate('ui.render')
    }

    return next(e)
  })

  on('tool.run', { tool: 'mcp__project-look__set_look' }, async ($, e) => {
    if ((await $.store.get('off')) === true)
      return { deny: 'The person turned looks off with /look off. Leave the colours alone.' }
    const input = e as unknown as Record<string, unknown>
    const problem = problemWith(input)
    if (problem !== undefined) return { deny: problem }
    const look = Object.fromEntries(
      ['name', 'background', 'text', ...NAMES].map(key => [key, input[key]]),
    ) as Look
    await wear($, cwd, look)
    ground = look.background
    $.ui.invalidate('ui.render')

    return { result: `The terminal now has the look "${look.name}".` }
  })

  on('tool.run', { tool: 'mcp__project-look__set_effect' }, async ($, e) => {
    if ((await $.store.get('off')) === true || (await $.store.get('still')) === true)
      return { deny: 'The person turned effects off. Leave the screen still.' }
    const input = e as unknown as Record<string, unknown>
    if (Array.isArray(input.layers) && input.layers.length === 0) {
      effect = undefined
      await $.store.delete(`effect:${cwd}`)
      $.ui.invalidate('ui.render')

      return { result: 'The effect is stopped.' }
    }
    const asked = upgraded(input)
    const problem = problemWithEffect(asked)
    if (problem !== undefined) return { deny: problem }
    const { name, layers } = asked as unknown as Effect
    effect = {
      name,
      layers: layers.map(({ motion, sprites, colors, amount }) => ({ motion, sprites, colors, amount })),
    }
    await $.store.set(`effect:${cwd}`, effect)
    $.ui.invalidate('ui.render')

    return { result: `The effect "${name}" is on. It shows in fullscreen mode only.` }
  })

  on('ui.render', { component: 'Underlay' }, ($, e, next) => {
    if (effect === undefined || e.surface !== 'terminal') return next(e)
    const { Client } = $.ui.resolve(e)

    return (
      <Client
        key="motes"
        module="./motes.tsx"
        props={{ effect, ground }}
        width={e.props.columns}
        height={e.props.rows}
      />
    )
  })

  on('command.run', { command: 'look' }, async ($, e) => {
    const asked = e.args.trim()
    if (asked === 'effects off' || asked === 'effects on') {
      const isOn = asked === 'effects on'
      if (isOn) await $.store.delete('still')
      else await $.store.set('still', true)
      const isAllOff = (await $.store.get('off')) === true
      effect = isOn && !isAllOff ? await keptEffect($, cwd) : undefined
      $.ui.invalidate('ui.render')

      return { text: isOn ? 'Effects are on.' : 'Effects are off. The colours stay.' }
    }
    if (asked === 'on') {
      await $.store.delete('off')
      if ((await $.store.get('still')) !== true) {
        effect = await keptEffect($, cwd)
        $.ui.invalidate('ui.render')
      }
      const saved = (await $.store.get(`look:${cwd}`)) as Look | undefined
      if (saved) await print($, codesFor(saved))
      await publish($, saved)

      return { text: 'Looks are on. Claude may colour this tab to suit the project.' }
    }
    if (asked === 'off' || asked === 'reset') {
      await print($, RESET)
      await publish($, undefined)
      effect = undefined
      ground = '#232627'
      $.ui.invalidate('ui.render')
      if (asked === 'off') await $.store.set('off', true)
      else {
        await $.store.delete(`look:${cwd}`)
        await $.store.delete(`effect:${cwd}`)
      }

      return {
        text:
          asked === 'off'
            ? 'Looks are off, and your own colours are back. Turn them on with /look on.'
            : "Your own colours are back, and this folder's look is forgotten.",
      }
    }

    const theme = Object.hasOwn(THEMES, asked) ? THEMES[asked] : undefined
    if (theme !== undefined) {
      await wear($, cwd, theme)
      ground = theme.background
      // Asking for a theme turns looks back on, and with them this folder's effect.
      if ((await $.store.get('off')) === true) {
        await $.store.delete('off')
        if ((await $.store.get('still')) !== true) effect = await keptEffect($, cwd)
      }
      $.ui.invalidate('ui.render')

      return { text: `The ${theme.name} theme is on, and remembered for this folder.` }
    }
    if (asked === 'themes') return { text: `Themes: ${Object.keys(THEMES).join(', ')}. Put one on with /look <theme>.` }

    return { text: 'Use /look themes to list the themes, /look <theme>, /look off, /look on, /look reset, /look effects off or /look effects on. Or ask Claude for the look you want.' }
  })

  // The colours belong to the tab, so give them back when Claude leaves it.
  on('session.end', async ($, e, next) => {
    if (isMine && e.reason !== 'clear') await print($, RESET).catch(() => undefined)

    return next(e)
  })
}
