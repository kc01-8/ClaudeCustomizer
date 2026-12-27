import { expect, mock, test } from 'claude-code/testing'

import { ROWS, saying, settingsFrom, stepped, USUAL } from '../hooks/settings'

const PANE = {
  plugin: 'notify', component: 'Pane', requestId: 'notify', surface: 'terminal',
  props: {
    title: 'Notifications', isFocused: true, bodyColumns: 44, placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 }, view: {},
  },
} as const

test('every setting has a row that goes round its choices', async () => {
  expect(ROWS.map(row => row.key).sort()).toEqual(Object.keys(USUAL).sort() as never)
  for (const row of ROWS) {
    let now = USUAL
    for (const _ of row.choices) now = stepped(now, row)
    expect(now).toEqual(USUAL)
  }
})

test('a missing, broken or odd file gives the usual settings, and hours set by hand are kept', async () => {
  for (const text of ['', '{', 'null', '[]', '{"on":"no","other":1}']) expect(settingsFrom(text)).toEqual(USUAL)
  const byHand = settingsFrom('{"quiet":"21-7"}')
  expect(saying(byHand, ROWS.find(row => row.key === 'quiet')!)).toBe('21-7')
})

test('the pane and the commands change the file', async ($, on) => {
  let file = ''
  const sent: string[] = []
  mock.store(on)
  on('process.hookEnv', () => ({ value: { HOME: '/h' } }) as never)
  on('fs.read', () => ({ value: file }) as never)
  on('fs.write', (_, e) => {
    const { path, text } = e as unknown as { path: string; text: string }
    expect(path).toBe('/h/.claude/notify.json')
    file = text
    return { value: undefined } as never
  })
  on('process.run', (_, e) => {
    sent.push(JSON.stringify(e))
    return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
  })
  on('command.register', () => ({ value: { command: 'notify' } }) as never)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  const notify = (args: string) => $.command.run({ command: 'notify', args } as never)
  await notify('')
  const ui = await $.ui.mount(PANE as never)
  await ui.press({ key: 'set:finishedSound' })
  expect(JSON.parse(file).finishedSound).toBe('chime')
  await ui.press({ key: 'test' })
  expect(sent[0]).toContain('Test')
  await ui.press({ key: 'set:on' })
  expect(JSON.parse(file)).toEqual({ ...USUAL, on: false, finishedSound: 'chime' })
  await notify('on')
  expect(JSON.parse(file).on).toBe(true)
  await ui.unmount()
})
