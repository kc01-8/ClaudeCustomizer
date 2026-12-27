import { expect, mock, test } from 'claude-code/testing'

import { MOTIONS, motesAt, problemWithEffect, upgraded } from '../hooks/effect'
import { SCENES } from '../hooks/scenes'
import { THEMES } from '../hooks/themes'

const layer = (extra: object = {}) => ({ motion: 'rise', sprites: [['·'], ['✦', '✧']], colors: ['#e6b450'], amount: 'few', ...extra }) as const
const EFFECT = { name: 'Motes', layers: [layer()] }
const drawn = (extra: object, tick: number) => motesAt({ name: 'x', layers: [layer(extra) as never] }, '#14101f', tick, 188, 46)
const UNDERLAY = {
  plugin: 'project-look', component: 'Underlay', surface: 'terminal', requestId: 'site:underlay',
  props: { columns: 80, rows: 30, isWorking: false, view: {} },
} as const

test('emoji, wide characters, escape codes and big sprites are refused', async () => {
  expect(problemWithEffect(EFFECT)).toBeUndefined()
  for (const frame of ['✨', '雪', '\x1b', '', '1234567890', 'a\nb\nc\nd'])
    expect(problemWithEffect({ name: 'x', layers: [layer({ sprites: [[frame]] })] })).toContain('sprites')
})

test('an effect kept by the first version still works', async () => {
  const old = { name: 'Old', motion: 'rise', glyphs: ['·', '✦'], colors: ['#ffffff'], amount: 'some' }
  expect(problemWithEffect(upgraded(old))).toBeUndefined()
})

test('every motion stays inside the window, stays sparse, and moves', async () => {
  for (const motion of MOTIONS) {
    const seen = new Set<string>()
    for (let tick = 0; tick < 1500; tick += 25) {
      const motes = drawn({ motion, sprites: [['/\\_/\\\n (o) ', '\\/_\\/\n (o) ']], amount: 'some' }, tick)
      for (const { x, y, text } of motes)
        expect(x >= 0 && x + text.length <= 188 && y >= 0 && y < 46).toBe(true)
      expect(motes.reduce((sum, one) => sum + one.text.length, 0) <= 220).toBe(true)
      seen.add(JSON.stringify(motes))
    }
    expect(seen.size > 20).toBe(true)
  }
})

test('a few particles still reach every quarter of the window', async () => {
  for (const motion of ['fall', 'rise', 'drift', 'drift-left'])
    for (const tick of [0, 300, 3000, 9000]) {
      const quarters = [0, 0, 0, 0]
      for (const { x, y } of drawn({ motion, amount: 'some' }, tick)) quarters[(x < 94 ? 0 : 1) + (y < 23 ? 0 : 2)]! += 1
      expect(Math.min(...quarters) >= 1).toBe(true)
    }
})

test('sprites change frame as they go', async () => {
  const texts = new Set([0, 3, 6, 9].flatMap(tick => drawn({ motion: 'wander', sprites: [['<o>', '-o-']], amount: 'one' }, tick).map(one => one.text)))
  expect(texts.size).toBe(2)
})

test('the tool starts an effect that animates, rests unfocused, and can be stopped', async ($, on) => {
  mock.store(on)
  mock.clock(on)
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: '' } }) as never)
  on('command.register', () => ({ value: { command: 'look' } }) as never)
  on('tool.register', () => ({ value: { tool: 'x' } }) as never)
  on('ui.invalidate', () => ({ value: undefined }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  await $.tool.run({ tool: 'mcp__project-look__set_effect', ...EFFECT } as never)

  const ui = await $.ui.mount(UNDERLAY)
  await ui.resize({ columns: 80, rows: 30 })
  const look = async () => JSON.stringify(await ui.drawn({ in: 'motes' }))
  const first = await look()
  await ui.advance(4000)
  expect(await ui.find({ type: 'Text', text: /[·✦]/, in: 'motes' })).toBeDefined()
  expect(await look()).not.toBe(first)
  await ui.setWindowFocused(false)
  const still = await look()
  await ui.advance(5000)
  expect(await look()).toBe(still)
  await ui.unmount()

  const refused = await $.tool.run({ tool: 'mcp__project-look__set_effect', name: 'x', layers: [layer({ sprites: [['✨']] })] } as never)
  expect(JSON.stringify(refused)).toContain('narrow')
})

test('every scene is drawn in narrow characters inside the window, and every theme has the scene it names', async () => {
  for (const { scene } of Object.values(THEMES)) if (scene) expect(SCENES[scene]).toBeDefined()
  for (const [name, scene] of Object.entries(SCENES)) {
    // Scenes may have more colours than a layer of Claude's.
    const plain = { ...scene, layers: scene.layers.filter(one => !one.pixels && !one.at).map(one => ({ ...one, colors: one.colors.slice(0, 3) })) }
    if (plain.layers.length > 0) expect(`${name}: ${problemWithEffect(plain as never)}`).toBe(`${name}: undefined`)
    for (const { pixels } of scene.layers)
      for (const frame of pixels?.frames ?? []) {
        expect(frame.length).toBe(pixels?.frames[0]?.length ?? 0)
        expect(new Set(frame.map(row => row.length)).size).toBe(1)
        expect([...frame.join('')].every(one => one === '.' || pixels?.colors[one] !== undefined)).toBe(true)
      }
    for (const { sprites } of scene.layers)
      for (const frames of sprites) {
        const sizes = frames.map(frame => frame.split('\n').map(row => row.length).join())
        if ((frames[0] ?? '').includes('\n')) expect(new Set(sizes).size).toBe(1)
      }
    for (let tick = 0; tick < 3000; tick += 50)
      for (const mote of motesAt(scene, '#000000', tick, 100, 30)) {
        expect(mote.x >= 0 && mote.y >= 0 && mote.y < 30 && mote.x + mote.text.length <= 100).toBe(true)
        expect(/^#[0-9a-f]{6}$/.test(mote.color)).toBe(true)
      }
  }
})
