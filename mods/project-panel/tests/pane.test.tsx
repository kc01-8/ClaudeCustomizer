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
  const closed: string[] = []
  mock.store(on)
  mock.env(on, { HOME: '/home/x' })
  on('ui.panes', () => ({ value: [{ id: 'project-panel' }] }) as never)
  on('ui.close', (_, e) => {
    closed.push(String((e as { id?: string }).id))
    return { value: undefined } as never
  })
  on('ui.render', { component: 'Placed' }, () => ({ type: 'engine', ref: 0 }) as never)
  const placed: string[] = []
  on('ui.place', (_, e) => {
    placed.push(e.id)
    return { value: { isPlaced: true, requestId: e.id } } as never
  })
  on('ui.scroll', { plugin: '*' }, () => ({}) as never)
  on('ui.invalidate', () => ({ value: undefined }) as never)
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

  // The page is a row of the conversation as tall as the view, and the side panel steps aside for it.
  // The arrow keys need a real terminal; the command opens the same page.
  await $.command.run({ command: 'graphs', args: '' } as never)
  await clock.advance(1)
  expect(closed).toEqual(['project-panel'])
  const props = { id: placed.at(-1)!, plugin: 'project-panel' }
  const row = await $.ui.mount({ plugin: 'project-panel', component: 'Placed', surface: 'terminal', viewport: { columns: 120, rows: 40 }, props } as never) as any
  const page = () => row.find({ key: 'graphs' })
  expect(await page()).toBeUndefined()
  // Once it knows how much of it shows, it fills that and no more.
  await row.redraw({ ...props, onScreen: { first: 6, last: 39, of: 40 } })
  expect((await page()).props.height).toBe(34)
  expect(await row.find({ key: 'card:8' })).toBeDefined()
  await $.command.run({ command: 'roadmap', args: '' } as never)
  expect(await page()).toBeUndefined()
  await row.unmount()
})
