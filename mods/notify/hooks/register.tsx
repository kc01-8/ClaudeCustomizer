// notify: part of Claude Customizer by kc01-8, MIT licence. https://github.com/kc01-8/ClaudeCustomizer
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Settings } from '../types'
import { ROWS, saying, settingsFrom, stepped } from './settings'

const PANE = 'notify'
const shown = atom({ plugin: 'notify', key: 'shown' } as const, null)

const homeOf = async ($: EngineInterface) => {
  const env = await $.process.hookEnv()

  return env.CLAUDE_CONFIG_DIR || `${env.HOME}/.claude`
}
const load = async ($: EngineInterface) => settingsFrom(await $.fs.read(`${await homeOf($)}/notify.json`).catch(() => ''))
const save = async ($: EngineInterface, settings: Settings) => {
  await $.fs.write(`${await homeOf($)}/notify.json`, `${JSON.stringify(settings, null, 2)}\n`)
  await update($, shown, now => now && settings)
}

// Shows one now, whatever the switches say.
const tryOne = async ($: EngineInterface, cwd: string) => {
  const env = await $.process.hookEnv()
  const ran = await $.process.run(['bash', `${await homeOf($)}/scripts/notify.sh`], {
    env, stdin: JSON.stringify({ hook_event_name: 'Test', cwd }),
  })
  if (ran.exitCode !== 0) throw new Error(ran.stderr.trim())
}

export const register: Register = on => {
  let cwd = ''

  on('session.start', async ($, e, next) => {
    cwd = e.cwd
    if (e.surface === 'terminal' && e.isInteractive)
      await $.command.register({
        name: 'notify',
        description: 'Desktop notifications: /notify opens the settings; or /notify on, off, test',
      })

    return next(e)
  })

  on('command.run', { command: 'notify' }, async ($, e) => {
    const asked = e.args.trim()
    if (asked === 'on' || asked === 'off') {
      await save($, { ...(await load($)), on: asked === 'on' })

      return { text: `Notifications are ${asked}.` }
    }
    if (asked === 'test') {
      await tryOne($, cwd)

      return { text: 'Sent a test notification.' }
    }
    if (asked !== '') return { text: 'Use /notify to open the settings, /notify on, /notify off or /notify test.' }
    const settings = await load($)
    await update($, shown, () => settings)
    await $.ui.open({ id: PANE, title: 'Notifications', focus: true, closeOnEscape: true })

    return { text: 'Notification settings opened.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e)
    const settings = (await read($, shown)) as Settings | null
    if (settings === null) return <Text dimColor>Type /notify to change notifications.</Text>
    // The colours of the theme that is on, if project-look is there.
    const shades = (await read($, { plugin: 'project-look', key: 'shades' } as never).catch(() => undefined)) as unknown as
      { panel: string; cyan: string } | null | undefined
    const backing = shades ? { backgroundColor: shades.panel, minHeight: e.props.scroll.bodyRows, width: '100%' as const } : {}
    // Turned off, only the switch is left.
    const rows = settings.on ? ROWS : ROWS.slice(0, 1)

    return (
      <Box flexDirection="column" {...backing}>
        <Text dimColor wrap="wrap">↑↓ move   Enter change   Esc close</Text>
        {rows.map((row, at) => (
          <Box key={row.key} flexDirection="column" marginTop={at === 0 || row.part ? 1 : 0}>
            {row.part && <Text bold>{row.part}</Text>}
            <Button
              key={`set:${row.key}`}
              plain
              label={`${row.label}: ${saying(settings, row)}`}
              {...(at === 0 ? { autoFocus: true as const } : {})}
              onPress={async () => save($, stepped(await load($), row))}
            >
              <Box>
                <Text>{`  ${row.label.padEnd(17)}`}</Text>
                <Text color={shades?.cyan ?? 'cyan'}>{saying(settings, row)}</Text>
              </Box>
            </Button>
          </Box>
        ))}
        {settings.on && (
          <Box marginTop={1}>
            <Button key="test" hotkey="t" onPress={() => tryOne($, cwd)}>Send a test (t)</Button>
          </Box>
        )}
      </Box>
    )
  })

  on('ui.close', async ($, e, next) => {
    const closed = await next(e)
    if (e.id === PANE) await update($, shown, () => null)

    return closed
  })
}
