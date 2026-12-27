import { expect, mock, test } from 'claude-code/testing'

test('the panel fills from a DOCS folder one level down', async ($, on) => {
  const clock = mock.clock(on)
  let edited = 1
  on('fs.stat', () => ({ value: { kind: 'file', size: 1, mtimeMs: edited, isLink: false } }) as never)
  const files: Record<string, string> = {
    '/games/Mod/DOCS/CHANGELOG.md': '## 1.0 — first release\nAdded wings.',
    '/games/Mod/DOCS/ROADMAP.md': '| Fly | 🔲 | A |',
  }
  const entry = (name: string, kind: string) => ({ name, kind, size: 0, mtimeMs: 0, isLink: false })
  const opened: string[] = []
  const seats: unknown[] = []
  mock.store(on)
  mock.env(on, { HOME: '/home/x' })
  on('ui.panes', () => ({ value: [] }) as never)
  on('process.run', () => ({ value: { exitCode: 1, stdout: '', stderr: '' } }) as never)
  on('fs.list', (_, e) => {
    const at = String((e as { path?: string }).path)
    if (at === '/games') return { value: [entry('Mod', 'dir')] } as never
    if (at === '/games/Mod/DOCS') return { value: [entry('ROADMAP.md', 'file')] } as never
    return { deny: 'missing' } as never
  })
  on('fs.read', (_, e) => {
    const text = files[String((e as { path?: string }).path)]
    return (text === undefined ? { deny: 'missing' } : { value: text }) as never
  })
  on('command.register', () => ({ value: { command: 'roadmap' } }))
  on('ui.open', (_, e) => {
    opened.push(e.id)
    seats.push(e.placement)
    return { value: { isPlaced: true } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/games', surface: 'terminal', isInteractive: true })
  expect(opened).toEqual(['project-panel'])

  const ui = await $.ui.mount({
    plugin: 'project-panel',
    component: 'Pane',
    requestId: 'project-panel',
    surface: 'terminal',
    props: {
      title: 'Project',
      isFocused: false,
      bodyColumns: 40,
      placement: 'dock',
      scroll: { offset: 0, bodyRows: 20 },
      view: {},
    },
  })
  expect(await ui.find({ type: 'Text', text: /first release/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Fly/ })).toBeDefined()
  // Another program changes the roadmap, with no turn running here.
  files['/games/Mod/DOCS/ROADMAP.md'] = '| Swim | 🚧 | A |'
  edited = 2
  await clock.advance(3100)
  expect(await ui.find({ type: 'Text', text: /Swim/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Fly/ })).toBeUndefined()
  await ui.unmount()

  // The arrow key itself needs a real terminal; the command opens the same panel.
  await $.command.run({ command: 'graphs', args: '' } as never)
  expect(seats).toEqual([undefined, 'full'])
  const big = await $.ui.mount({
    plugin: 'project-panel',
    component: 'Pane',
    requestId: 'project-big',
    surface: 'terminal',
    props: {
      title: 'Project',
      isFocused: true,
      bodyColumns: 120,
      placement: 'full',
      scroll: { offset: 0, bodyRows: 40 },
      view: {},
    },
  })
  const shows = async (text: RegExp) => (await big.find({ type: 'Text', text })) !== undefined
  expect(await shows(/1 Project size over time/)).toBe(true)
  await big.key({ key: '1', in: 'keys' })
  expect(await shows(/Project size over time/)).toBe(false)
  await big.key({ key: '0', in: 'keys' })
  expect(await shows(/1 Project size over time/)).toBe(true)
  await big.key({ key: 'left', in: 'keys' })
  expect(await shows(/Added wings/)).toBe(true)
  await big.key({ key: 'right', in: 'keys' })
  expect(await shows(/1 Project size over time/)).toBe(true)
  await big.unmount()
})
