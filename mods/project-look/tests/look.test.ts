import { expect, mock, test } from 'claude-code/testing'

import { codesFor, problemWith, RESET } from '../hooks/look'
import { THEMES } from '../hooks/themes'

const LOOK = {
  name: 'Runes', background: '#15101f', text: '#ece3d0', red: '#e8705f', green: '#8fc97a',
  yellow: '#e6b450', blue: '#7f9cf0', magenta: '#c08cf0', cyan: '#5fd0c5',
}

test('unreadable or malformed looks are refused, with the reason', async () => {
  expect(problemWith(LOOK)).toBeUndefined()
  expect(problemWith({ ...LOOK, background: '#f0f0f0' })).toContain('too light')
  expect(problemWith({ ...LOOK, blue: '#202060' })).toContain('blue')
  expect(problemWith({ ...LOOK, text: 'white\x07' })).toContain('text must be')
})

test('the tool prints the colours, and the end of the session resets them', async ($, on) => {
  const printed: string[] = []
  mock.store(on)
  mock.clock(on)
  on('process.run', (_, e) => {
    if (JSON.stringify(e).includes('tty.py')) printed.push(String((e as { init?: { stdin?: string }; stdin?: string }).init?.stdin ?? (e as { stdin?: string }).stdin))
    return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
  })
  on('command.register', () => ({ value: { command: 'look' } }) as never)
  on('tool.register', () => ({ value: { tool: 'mcp__project-look__set_look' } }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.end', (_, e) => ({ sessionId: e.sessionId }))
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  expect(printed).toEqual([])
  await $.tool.run({ tool: 'mcp__project-look__set_look', ...LOOK } as never)
  expect(printed).toEqual([codesFor(LOOK)])
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  expect(printed.length).toBe(2)
  await $.session.end({ reason: 'other', sessionId: 's' } as never)
  expect(printed.at(-1)).toBe(RESET)
})

test('every standard theme is readable', async () => {
  expect(Object.keys(THEMES).length).toBe(27)
  for (const theme of Object.values(THEMES)) expect(`${theme.name}: ${problemWith(theme)}`).toBe(`${theme.name}: undefined`)
})

test('/look <theme> colours the tab, is remembered, and turns looks back on', async ($, on) => {
  const printed: string[] = []
  mock.store(on)
  mock.clock(on)
  on('process.run', (_, e) => {
    if (JSON.stringify(e).includes('tty.py')) printed.push(String((e as { init?: { stdin?: string }; stdin?: string }).init?.stdin ?? (e as { stdin?: string }).stdin))
    return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
  })
  on('command.register', () => ({ value: { command: 'look' } }) as never)
  on('tool.register', () => ({ value: { tool: 'mcp__project-look__set_look' } }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'look', args: 'off' } as never)
  await $.command.run({ command: 'look', args: 'ember' } as never)
  expect(printed).toEqual([RESET, codesFor(THEMES.ember!)])
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  expect(printed.at(-1)).toBe(codesFor(THEMES.ember!))
  expect(printed.length).toBe(3)
  const wrong = await $.command.run({ command: 'look', args: 'nonsense' } as never)
  expect(JSON.stringify(wrong)).toContain('/look themes')
  expect(printed.length).toBe(3)
})
