import { expect, test } from 'claude-code/testing'

import { undocumented } from '../hooks/compare'

const docs = { CHANGELOG: [10, 1] as [number, number] }
const clean = { head: 'a', code: {}, docs }

test('code without docs is reported; code with docs, or no change, is not', async () => {
  const code = { 'Spell.cs': [5, 9] as [number, number] }
  expect(undocumented(clean, { ...clean, code })).toEqual(['Spell.cs'])
  expect(undocumented({ ...clean, code }, { ...clean, code })).toEqual([])
  expect(undocumented(clean, { head: 'b', code, docs: { CHANGELOG: [20, 9] } })).toEqual([])
})

test('Claude is stopped once per turn, not twice', async ($, on) => {
  let isChanged = false
  on('fs.list', (_, e) =>
    ((e as { path?: string }).path === '/p/DOCS'
      ? { value: [{ name: 'CHANGELOG.md', kind: 'file', size: 1, mtimeMs: 1, isLink: false }] }
      : { deny: 'missing' }) as never)
  on('process.run', () => ({
    value: { exitCode: 0, stderr: '', stdout: JSON.stringify({ ...clean, code: isChanged ? { 'A.cs': [1, 2] } : {} }) },
  }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('classic.Stop', () => ({}))
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  await $.turn.start({ text: 'x', turnId: 't' } as never)
  expect((await $.classic.Stop({ stop_hook_active: false } as never)).block).toBeUndefined()
  isChanged = true
  expect((await $.classic.Stop({ stop_hook_active: false } as never)).block).toContain('A.cs')
  expect((await $.classic.Stop({ stop_hook_active: false } as never)).block).toBeUndefined()
})
