import { expect, mock, test } from 'claude-code/testing'

import { codesFor, problemWith, RESET } from '../hooks/look'
import { customName, DIALS, OPTIONS, savedFrom, switched, turned, withSaved } from '../hooks/editor'
import { choicesOf, currentOf, isSame, ownLookOf, stepFrom } from '../hooks/picker'
import { THEMES } from '../hooks/themes'

const OWN = {
  name: 'Runes', background: '#15101f', text: '#ece3d0', red: '#e8705f', green: '#8fc97a',
  yellow: '#e6b450', blue: '#7f9cf0', magenta: '#c08cf0', cyan: '#5fd0c5',
}
const { midnight, forest, ember, slate } = THEMES as Record<string, typeof OWN>
const PANE = {
  plugin: 'project-look', component: 'Pane', requestId: 'project-look', surface: 'terminal',
  props: {
    title: 'Looks', isFocused: true, bodyColumns: 40, placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 }, view: {},
  },
} as const

const begin = async ($: any, on: any) => {
  const printed: string[] = []
  mock.store(on)
  mock.clock(on)
  on('process.run', (_: unknown, e: any) => {
    if (JSON.stringify(e).includes('tty.py')) printed.push(String(e.init?.stdin ?? e.stdin))
    return { value: { exitCode: 0, stdout: '', stderr: '' } }
  })
  on('command.register', () => ({ value: { command: 'look' } }))
  on('tool.register', () => ({ value: { tool: 'x' } }))
  on('ui.invalidate', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.focus', { plugin: '*' }, () => ({}))
  on('session.start', (_: unknown, e: any) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  const look = (args: string) => $.command.run({ command: 'look', args })
  const restart = () => $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  return { printed, look, restart }
}

test('steps go round the ends, and start at an end when nothing is worn', async () => {
  const all = choicesOf(OWN)
  expect(all.length).toBe(28)
  expect(stepFrom(all, null, 1)).toEqual(midnight)
  expect(stepFrom(all, null, -1)).toEqual(OWN)
  expect(stepFrom(all, OWN, 1)).toEqual(midnight)
  expect(stepFrom(all, midnight, -1)).toEqual(OWN)
  expect(ownLookOf(undefined, ember)).toBeUndefined()
  expect(ownLookOf({ name: 'broken' }, OWN)).toEqual(OWN)
})

const point = ($: any, key: string) =>
  $.ui.focus({ component: 'Pane', requestId: 'project-look', element: key, origin: { kind: 'person' }, plugin: 'project-look' })

test('moving previews, and only the chosen look is remembered', async ($, on) => {
  const { printed, look, restart } = await begin($, on)
  await look('')
  const ui = await $.ui.mount(PANE)
  await point($, 'try:ember')
  expect(printed).toEqual([codesFor(ember!)])
  await point($, 'try:none')
  expect(printed.at(-1)).toBe(RESET)
  await ui.press({ key: 'try:forest' })
  await point($, 'try:ember')
  expect(printed.at(-1)).toBe(codesFor(ember!))
  await ui.unmount()
  await restart()
  expect(printed.at(-1)).toBe(codesFor(forest!))
})

test("No theme gives the terminal's colours back and keeps the project's own look listed", async ($, on) => {
  const { printed, look, restart } = await begin($, on)
  await $.tool.run({ tool: 'mcp__project-look__set_look', ...OWN } as never)
  await look('')
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'try:none' })
  expect(printed.at(-1)).toBe(RESET)
  expect(await ui.find({ key: 'try:own' })).toBeDefined()
  const count = printed.length
  await restart()
  expect(printed.length).toBe(count)
  await ui.unmount()
})

test("a theme does not lose the project's own look, and /look next comes round to it", async ($, on) => {
  const { printed, look } = await begin($, on)
  await $.tool.run({ tool: 'mcp__project-look__set_look', ...OWN } as never)
  await look('disco')
  await look('next')
  expect(printed.at(-1)).toBe(codesFor(OWN))
  await look('prev')
  expect(printed.at(-1)).toBe(codesFor(THEMES.disco!))
  await look('reset')
  await look('prev')
  expect(printed.at(-1)).toBe(codesFor(THEMES.disco!))
})

test('every dial changes every theme, and stops while it is still readable', async () => {
  for (const theme of Object.values(THEMES))
    for (const how of DIALS.flatMap(dial => [dial.less, dial.more])) {
      let now: typeof theme | undefined = theme
      let last = theme
      for (let at = 0; at < 300 && now; at += 1) {
        last = now
        now = turned(now, how)
      }
      expect(problemWith(last)).toBeUndefined()
    }
  expect(customName('Ember')).toBe('My Ember')
  expect(customName('My Ember')).toBe('My Ember')
  expect(withSaved([OWN], { ...OWN, red: '#ff8080' })).toEqual([{ ...OWN, red: '#ff8080' }])
  expect(savedFrom([OWN, null, { name: 'broken' }])).toEqual([OWN])
})

test('a customized theme is saved under its own name; Cancel drops the changes', async ($, on) => {
  const { printed, look } = await begin($, on)
  await look('ember')
  await look('')
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'customize' })
  await ui.press({ key: 'warmer' })
  expect(printed.at(-1)).not.toBe(codesFor(ember!))
  await ui.press({ key: 'cancel' })
  expect(printed.at(-1)).toBe(codesFor(ember!))
  await ui.press({ key: 'customize' })
  await ui.press({ key: 'softer' })
  await ui.press({ key: 'save' })
  const mine = codesFor(turned(ember!, 'softer')!)
  expect(await ui.find({ key: 'try:saved:My Ember' })).toBeDefined()
  await ui.unmount()
  await look('slate')
  await look('my ember')
  expect(printed.at(-1)).toBe(mine)
  await look('delete my ember')
  expect(JSON.stringify(await look('themes'))).not.toContain('My Ember')
})

test('graph styles go round, count as a change, and an older copy of a theme becomes the present one', async () => {
  for (const { key } of OPTIONS) {
    let now = switched(ember!, key)
    expect(isSame(now, ember)).toBe(false)
    for (let at = 0; at < 6 && !isSame(now, ember); at += 1) now = switched(now, key)
    expect(isSame(now, ember)).toBe(true)
  }
  const { style: _, scene: __, ...old } = { ...ember!, red: '#ff7359' } as any
  expect(currentOf(old)).toEqual(ember)
  expect(currentOf({ ...old, background: '#101010' }).red).toBe('#ff7359')
  expect(currentOf(undefined)).toBeUndefined()
})

test('outside fullscreen mode the list is short, follows the choice, and says what is missing', async ($, on) => {
  const { look } = await begin($, on)
  const plain = { presentation: { isFullscreen: false, columns: 100 } }
  expect((await $.command.run({ command: 'look', args: 'nyan', ...plain } as never) as any).text).toContain('/tui fullscreen')
  expect((await look('nyan')).text).not.toContain('/tui fullscreen')
  await $.command.run({ command: 'look', args: '', ...plain } as never)
  const ui = await $.ui.mount({ ...PANE, viewport: { columns: 100, rows: 40, isFullscreen: false } } as never) as any
  const has = async (key: string) => (await ui.find({ key: `try:${key}` })) !== undefined
  const count = async () => (await Promise.all(['none', ...Object.keys(THEMES)].map(has))).filter(Boolean).length
  expect(await count()).toBe(8)
  expect(await has('nyan')).toBe(true)
  await point($, 'try:vaporwave')
  expect(await has('matrix')).toBe(true)
  expect(await count()).toBe(8)
  await ui.unmount()
})
