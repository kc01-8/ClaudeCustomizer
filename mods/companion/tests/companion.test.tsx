import { expect, mock, test } from 'claude-code/testing'

import { activityOf } from '../hooks/activity'
import { CLAUDE, framesFor, MOODS, piecesOf, problemWithCharacter } from '../hooks/character'

const CELL = {
  plugin: 'companion', component: 'BesidePrompt', surface: 'terminal',
  props: { maxColumns: 40, floatRows: 10, floatColumns: 40, isWorking: false, view: {} },
} as const

test('Claude has every mood, and each frame fits', async () => {
  expect(problemWithCharacter(CLAUDE as never)).toBeUndefined()
  for (const mood of MOODS) expect(CLAUDE.moods[mood]).toBeDefined()
})

test('a character with few moods falls back, and a bad one is refused', async () => {
  const wisp = { ...CLAUDE, moods: { idle: ['(o)'], think: ['(.)'], work: ['(*)'] } }
  expect(framesFor(wisp, 'read')).toEqual(['(*)'])
  expect(framesFor(wisp, 'happy')).toEqual(['(o)'])
  expect(problemWithCharacter({ ...wisp, moods: { ...wisp.moods, idle: ['🔥'] } })).toContain('idle')
  expect(problemWithCharacter({ ...wisp, moods: { idle: ['(o)'] } })).toContain('think')
})

test('activity follows what a call is for', async () => {
  expect(activityOf('Edit', { file_path: '/a/b/main.cs' })).toEqual({ mood: 'write', caption: 'main.cs' })
  expect(activityOf('Bash', { command: 'dotnet test' }).caption).toBe('testing')
  expect(activityOf('Bash', { command: 'echo hi' }).mood).toBe('run')
  expect(piecesOf('▐x█ !', 'x!').map(one => one.text)).toEqual(['▐', 'x', '█ ', '!'])
})

test('it reacts to a turn: thinking, a failed call, then a finish that settles', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on)
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('tool.call', () => ({ result: 'bad', isError: true, text: 'bad' }) as never)
  on('turn.complete', (_, e) => ({ text: e.answer }) as never)
  const ui = await $.ui.mount(CELL)
  const caption = async () => JSON.stringify(await ui.drawn({ in: 'body' }))
  await $.turn.start({ text: 'go', turnId: 't' } as never)
  expect(await caption()).toContain('thinking')
  await $.tool.call({ tool: 'Bash', command: 'false' } as never)
  expect(await caption()).toContain('oops')
  await clock.advance(2600)
  expect(await caption()).toContain('thinking')
  await $.turn.complete({ answer: 'Fixed.', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' } as never)
  expect(await caption()).toContain('done!')
  await clock.advance(5100)
  expect(await caption()).not.toContain('done!')
  await $.turn.complete({ answer: 'Shall I?', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' } as never)
  expect(await caption()).toContain('your turn')
  await ui.unmount()
})
