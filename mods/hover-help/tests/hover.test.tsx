import { expect, test } from 'claude-code/testing'

import { programsIn, segmentsOf } from '../hooks/explain'

const LINE =
  '\x1b[1;36mMyProject\x1b[0m\x1b[2m │ \x1b[0m\x1b[35mmain*\x1b[0m\x1b[2m │ \x1b[0mOpus 5.6\x1b[2m │ \x1b[0mctx \x1b[32m██░░ 52%\x1b[0m │ 5h █░░░ 11% 02:20 │ week ██░░ 43% Sun │ ★ 2x to Jan 3'

test('programs are found across pipes and lines', async () => {
  expect(programsIn('cd x && FOO=1 git log | head -3\njq . a.json')).toEqual(['git', 'head', 'jq'])
})

test('the status line splits into its parts, with or without a branch', async () => {
  expect(segmentsOf(LINE)?.map(one => one.text)).toEqual([
    'MyProject', 'main*', 'Opus 5.6', 'ctx ██░░ 52%', '5h █░░░ 11% 02:20', 'week ██░░ 43% Sun', '★ 2x to Jan 3',
  ])
  expect(segmentsOf('~ │ Opus 5.6 │ ctx 0%')?.length).toBe(3)
  expect(segmentsOf('something else')).toBeUndefined()
})

test('a tool row keeps its drawing and gains a card', async $ => {
  const ui = await $.ui.mount({
    plugin: 'hover-help',
    component: 'ToolUse',
    surface: 'terminal',
    requestId: 't1',
    props: {
      tool_use_id: 't1',
      tool: 'Bash',
      input: { command: 'git status', description: 'Show status' },
      isRunning: false,
      isErrored: false,
      isInterrupted: false,
    },
  })
  expect(await ui.find({ type: 'Text', text: /Purpose: Show status/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /git: tracks versions/ })).toBeDefined()
  await ui.unmount()
})

test('a group and the status line draw', async $ => {
  const call = { tool: 'Read', input: { file_path: '/a' }, isRunning: false, isErrored: false, isInterrupted: false }
  const group = await $.ui.mount({
    plugin: 'hover-help', component: 'ToolGroup', surface: 'terminal',
    props: { calls: [call], isActive: false, isExpanded: false },
  })
  expect(await group.find({ type: 'Text', text: /File: \/a/ })).toBeDefined()
  await group.unmount()
  const line = await $.ui.mount({
    plugin: 'hover-help', component: 'StatusLine', surface: 'terminal',
    props: { text: LINE, isManaged: false, isWorking: false, maxRows: 5, columns: 120 },
  })
  expect(await line.find({ type: 'Text', text: /52% of Claude/ })).toBeDefined()
  for (const words of [/5-hour limit:/, /43% used/, /Promotion:/])
    expect(await line.find({ type: 'Text', text: words })).toBeDefined()
  // The underline marks the words of a hovered part and leaves its bar alone.
  const drawn = JSON.stringify(await line.drawn())
  if (!drawn.includes('"ctx"')) throw new Error(drawn.slice(0, 1800))
  const styleOf = (words: string) => drawn.slice(0, drawn.indexOf(JSON.stringify(words))).split('"type":"Text"').at(-1) ?? ''
  expect(styleOf('ctx')).toContain('underline')
  expect(styleOf(' ██░░ ')).not.toContain('underline')
  expect(drawn).toContain('" ██░░ "')
  await line.unmount()
})

test('the status line takes the colours of the look that is on', async ($, on) => {
  on('state.get', () => ({ value: { value: { cyan: '#5fd0c5', green: '#8fc97a' }, version: 1 } }) as never)
  const line = await $.ui.mount({
    plugin: 'hover-help', component: 'StatusLine', surface: 'terminal',
    props: { text: LINE, isManaged: false, isWorking: false, maxRows: 5, columns: 120 },
  })
  const drawn = JSON.stringify(await line.drawn())
  expect(drawn).toContain('#5fd0c5')
  expect(drawn).toContain('#8fc97a')
  expect(drawn).toContain('"magenta"')
  await line.unmount()
})

test('API costs and spend limits are explained as what they are', async () => {
  const [, , , api] = segmentsOf('p │ Opus │ ctx 12% │ api $1.10 · $3.10 today · $41.00 Dec') ?? []
  expect(api?.about).toContain('bill may differ')
  const spend = segmentsOf('p │ Opus │ ctx 12% │ spend ███░ 84% $42.00/$50.00 Jan 6')?.[3]
  expect(spend?.color).toBe('red')
  expect(spend?.about).toContain('84%')
})
