import { expect, mock, test } from 'claude-code/testing'

import { glowAt, LASTS } from '../hooks/glow'
import { campfireAt } from '../hooks/campfire'
import { milestone } from '../hooks/milestone'
import { heated, heatOf, isCommit, isPush } from '../hooks/heat'
import { lookNow } from '../hooks/living'
import { codesFor, contrast, problemWith, RESET } from '../hooks/look'
import { motesAt } from '../hooks/effect'
import { testsIn } from '../hooks/outcome'
import { lightAt, sceneAt } from '../hooks/sky'
import { THEMES } from '../hooks/themes'
import { sceneIn, weatherAfter, WEATHERS } from '../hooks/weather'
import { worldAt } from '../hooks/world'

const HEATS = [0, 0.2, 0.5, 0.8, 1]
const calm = { at: new Date(2026, 5, 1, 12), heat: 0, growth: 0, weather: 'fair', streak: { days: 0, isToday: false } } as const

test('the sky is readable at every hour of the year, hot or not, and changes', async () => {
  const grounds = new Set<string>()
  for (const month of [0, 3, 6, 9])
    for (let minute = 0; minute < 24 * 60; minute += 15) {
      const at = new Date(2026, month, 15, 0, minute)
      grounds.add(lightAt(at).background)
      for (const heat of [0, 1]) expect(problemWith(lookNow(THEMES.sunrise!, { ...calm, at, heat }))).toBeUndefined()
      for (const { x, y, text } of motesAt(sceneAt(at), '#0b1020', minute, 120, 40)) expect(x >= 0 && x + text.length <= 120 && y >= 0 && y < 40).toBe(true)
    }
  expect(grounds.size > 60).toBe(true)
})

test('heat grows with the changes, stays readable on every theme, and none leaves a look alone', async () => {
  const at = [0, 10, 100, 300, 2000].map(lines => heatOf(`3 files changed, ${lines} insertions(+)`, 0))
  expect(at[0]).toBe(0)
  expect([...at].sort((a, b) => a - b)).toEqual(at)
  expect(at.at(-1)).toBe(1)
  expect(heatOf('', 0)).toBe(0)
  expect(heatOf('', 5) > 0).toBe(true)
  for (const theme of Object.values(THEMES)) {
    expect(heated(theme, 0)).toEqual(theme)
    for (const heat of HEATS) expect(problemWith(heated(theme, heat))).toBeUndefined()
    expect(codesFor(heated(theme, 1)) === codesFor(theme)).toBe(false)
  }
})

test('a commit and a push are told from other git work', async () => {
  expect(isCommit('a\tcommit: One', 'b\tcommit: Two')).toBe(true)
  expect(isCommit('a\tcommit: One', 'b\tcommit (amend): Two')).toBe(true)
  expect(isCommit(undefined, 'b\tcommit: Two')).toBe(false)
  expect(isCommit('b\tcommit: Two', 'b\tcommit: Two')).toBe(false)
  expect(isCommit('a\tx', 'b\tcheckout: moving from a to b')).toBe(false)
  expect(isPush('a\tx', 'b\tupdate by push')).toBe(true)
  expect(isPush('a\tx', 'b\tfetch: fast-forward')).toBe(false)
})

test('glows stay in the window, play, and end', async () => {
  for (const glow of ['commit', 'push', 'fireworks'] as const) {
    const seen = new Set<string>()
    for (let tick = 0; tick < LASTS[glow]; tick += 1) {
      const { beams, motes } = glowAt(glow, tick, 100, 30, '#101010', ['#ff0000', '#00ff00'])
      for (const { x, width } of beams) expect(x >= 0 && x + width <= 100).toBe(true)
      for (const { x, y, text } of motes) expect(x >= 0 && x + text.length <= 100 && y >= 0 && y < 30).toBe(true)
      seen.add(JSON.stringify([beams, motes]))
    }
    expect(seen.size > 20).toBe(true)
    expect(glowAt(glow, LASTS[glow], 100, 30, '#101010', ['#ff0000'])).toEqual({ beams: [], motes: [] })
  }
})

test('the world grows, and the weather is readable and follows the tests', async () => {
  const plants = [0, 5, 40, 200].map(growth => worldAt(growth).layers.length)
  expect([...plants].sort((a, b) => a - b)).toEqual(plants)
  expect(new Set(plants).size).toBe(4)
  for (const growth of [0, 40, 9999])
    for (const { x, y, text } of motesAt(worldAt(growth), '#0b1b14', 7, 90, 30)) expect(x >= 0 && x + text.length <= 90 && y >= 0 && y < 30).toBe(true)
  for (const weather of ['fair', 'clear', 'storm', 'rainbow'] as const) {
    expect(problemWith({ name: weather, ...WEATHERS[weather] })).toBeUndefined()
    expect(motesAt(sceneIn(weather), '#101020', 3, 120, 40).length > 0).toBe(true)
  }
  expect(contrast(WEATHERS.storm.background, WEATHERS.storm.text) > 8).toBe(true)
  expect([weatherAfter('fair', 'failed'), weatherAfter('storm', 'passed'), weatherAfter('rainbow', 'passed')]).toEqual(['storm', 'rainbow', 'clear'])
})

test('how tests went is read from what they say', async () => {
  expect(testsIn('npm test', '12 passed', false)).toBe('passed')
  expect(testsIn('cd x && cargo test', 'test result: ok. 4 passed; 0 failed', false)).toBe('passed')
  expect(testsIn('claude plugin test mods/a | tail -5', ' 18 pass\n 0 fail', false)).toBe('passed')
  expect(testsIn('for m in *; do claude plugin test $m; done', ' 8 pass\n 10 fail', false)).toBe('failed')
  expect(testsIn('pytest -q', '1 failed, 3 passed', true)).toBe('failed')
  expect(testsIn('python3 -m pytest', '3 passed in 0.1s', false)).toBe('passed')
  expect(testsIn('git commit -m "run npm test"', '3 failed', false)).toBeUndefined()
  expect(testsIn('grep -rn test .', '1 failed', false)).toBeUndefined()
  expect(testsIn('npm test', 'no tests found', false)).toBeUndefined()
})

test('uncommitted work warms the look, a commit glows and cools it, and /look dynamic off stops both', async ($, on) => {
  const printed: string[] = []
  const work = { commit: 'a\tcommit: One', push: '', changed: '', untracked: 0, commits: 3, done: 0, open: 1, key: '', streak: { days: 1, isToday: true } }
  const clock = mock.clock(on)
  mock.store(on)
  on('process.hookEnv', () => ({ value: {} }) as never)
  on('process.run', (_, e) => {
    const asked = JSON.stringify(e)
    if (asked.includes('tty.py')) printed.push(String((e as { init?: { stdin?: string }; stdin?: string }).init?.stdin ?? (e as { stdin?: string }).stdin))
    return { value: { exitCode: 0, stdout: asked.includes('pulse.py') ? JSON.stringify(work) : '', stderr: '' } } as never
  })
  on('command.register', () => ({ value: { command: 'look' } }) as never)
  on('tool.register', () => ({ value: { tool: 'x' } }) as never)
  on('ui.invalidate', () => ({ value: undefined }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.render', { component: 'Underlay' }, ($, e) => {
    const { Text } = $.ui.resolve(e as never) as never as { Text: any }
    return <Text>blank</Text>
  })
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'look', args: 'slate' } as never)
  expect(printed.at(-1)).toBe(codesFor(THEMES.slate!))
  work.changed = '4 files changed, 900 insertions(+), 40 deletions(-)'
  await clock.advance(20_000)
  expect(printed.at(-1)).toBe(codesFor(heated(THEMES.slate!, 1)))
  const count = printed.length
  await clock.advance(40_000)
  expect(printed.length).toBe(count)
  const underlay = async () => {
    const ui = await $.ui.mount({
      plugin: 'project-look', component: 'Underlay', surface: 'terminal', requestId: 'site:underlay',
      props: { columns: 80, rows: 30, isWorking: false, view: {} },
    } as never)
    const drawn = await ui.drawn({ in: 'burst:1' } as never).then(() => 'burst', () => 'blank')
    await ui.unmount()
    return drawn
  }
  expect(await underlay()).not.toContain('burst')
  Object.assign(work, { commit: 'b\tcommit: Two', changed: '' })
  await clock.advance(20_000)
  expect(printed.at(-1)).toBe(codesFor(THEMES.slate!))
  expect(await underlay()).toContain('burst')
  await clock.advance(6000)
  expect(await underlay()).not.toContain('burst')
  await $.command.run({ command: 'look', args: 'dynamic off' } as never)
  Object.assign(work, { commit: 'c\tcommit: Three', changed: '1 file changed, 900 insertions(+)' })
  await clock.advance(20_000)
  expect(printed.at(-1)).toBe(codesFor(THEMES.slate!))
  expect(await underlay()).not.toContain('burst')
  await $.command.run({ command: 'look', args: 'off' } as never)
  expect(printed.at(-1)).toBe(RESET)
})

test('the campfire grows with the streak and stays in the window', async () => {
  const cells = [0, 1, 5, 10, 20, 60].map(days => motesAt(campfireAt({ days, isToday: true }), '#120d1a', 4, 120, 40).filter(one => /[█▀▄]/.test(one.text)).reduce((sum, one) => sum + one.text.length, 0))
  expect([...cells].sort((a, b) => a - b)).toEqual(cells)
  for (const days of [0, 3, 60])
    for (const { x, y, text } of motesAt(campfireAt({ days, isToday: false }), '#120d1a', 9, 60, 24)) expect(x >= 0 && x + text.length <= 60 && y >= 0 && y < 24).toBe(true)
  expect(JSON.stringify(campfireAt({ days: 4, isToday: false }))).toContain('commit today')
})

test('milestones come once, and only from work done here', async () => {
  const at = { commits: 99, days: 6, open: 3, done: 2 }
  expect(milestone(undefined, at, true)).toBeUndefined()
  expect(milestone(at, { ...at, commits: 100 }, true)).toBe('100 commits!')
  expect(milestone(at, { ...at, commits: 100 }, false)).toBeUndefined()
  expect(milestone({ ...at, commits: 100 }, { ...at, commits: 101 }, true)).toBeUndefined()
  expect(milestone({ ...at, commits: 2999 }, { ...at, commits: 3000 }, true)).toBe('3000 commits!')
  expect(milestone(at, { ...at, days: 7 }, true)).toBe('7 days in a row!')
  expect(milestone(at, { ...at, open: 0, done: 5 }, false)).toBe('Roadmap finished!')
  expect(milestone({ ...at, open: 0 }, { ...at, open: 0 }, false)).toBeUndefined()
})

test('the edge glows while Claude works and when it asked something, and a permission box tints the ground', async ($, on) => {
  const printed: string[] = []
  mock.clock(on)
  mock.store(on)
  on('process.hookEnv', () => ({ value: {} }) as never)
  on('process.run', (_, e) => {
    if (JSON.stringify(e).includes('tty.py')) printed.push(String((e as { init?: { stdin?: string }; stdin?: string }).init?.stdin ?? (e as { stdin?: string }).stdin))
    return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
  })
  on('command.register', () => ({ value: { command: 'look' } }) as never)
  on('tool.register', () => ({ value: { tool: 'x' } }) as never)
  on('ui.invalidate', () => ({ value: undefined }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }) as never)
  on('tool.call', () => ({ result: 'ok', text: 'ok' }) as never)
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e as never) as never as { Text: any }
    return <Text>blank</Text>
  })
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'look', args: 'slate' } as never)
  const hasEdge = async (isWorking: boolean) => {
    const ui = await $.ui.mount({
      plugin: 'project-look', component: 'Underlay', surface: 'terminal', requestId: 'site:underlay',
      props: { columns: 80, rows: 30, isWorking, view: {} },
    } as never)
    const has = await ui.drawn({ in: 'edge' } as never).then(() => true, () => false)
    await ui.unmount()
    return has
  }
  const end = (answer: string) => $.turn.complete({ answer, durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' } as never)
  expect(await hasEdge(false)).toBe(false)
  expect(await hasEdge(true)).toBe(true)
  await end('Done.')
  expect(await hasEdge(false)).toBe(false)
  await end('Shall I?')
  expect(await hasEdge(false)).toBe(true)
  await $.turn.start({ text: 'yes', turnId: 'u' } as never)
  expect(await hasEdge(false)).toBe(false)
  const count = printed.length
  const box = await $.ui.mount({
    plugin: 'project-look', component: 'Ask', surface: 'terminal', requestId: 'a',
    props: { tool: 'Bash', input: {}, tool_use_id: 'a' },
  } as never)
  await $.tool.call({ tool: 'Bash', command: 'ls' } as never)
  await box.unmount()
  expect(printed.length).toBe(count + 2)
  expect(printed.at(-2)).not.toBe(printed.at(-1))
  expect(printed.at(-1)).toBe(`\x1b]11;${THEMES.slate!.background}\x07`)
  await $.command.run({ command: 'look', args: 'dynamic off' } as never)
  expect(await hasEdge(true)).toBe(false)
})
