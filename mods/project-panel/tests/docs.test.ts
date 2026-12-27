import { expect, test } from 'claude-code/testing'

import { changesOf, linesOf, logOf, roadmapOf } from '../hooks/docs'

test('changes are the release headings, newest first', async () => {
  expect(changesOf('# Log\n## How to use\n## 0.2 — new `x`\ntext\n## 0.1 — **old**\n')).toEqual([
    '0.2 — new x',
    '0.1 — old',
  ])
})

test('the full view starts at the newest release and is cut at a line', async () => {
  const log = '# Log\n## How to use\n## 0.2 — new\ntext\n## 0.1 — old\n'
  expect(logOf(log)).toBe('## 0.2 — new\ntext\n## 0.1 — old\n')
  expect(logOf(log, 20)).toBe('## 0.2 — new\ntext')
  expect(logOf('# Log')).toBe('')
})

test('the log is wrapped to the window, joining lines that carry on', async () => {
  const rows = linesOf('## 0.2 — new\n\n- **One** two\n  three four\n- five\n\n---\n## 0.1\n', 12)
  expect(rows.map(row => row.text)).toEqual(['0.2 — new', '• One two', '  three four', '• five', '', '0.1'])
  expect(rows[0]?.isHeading).toBe(true)
})

test('roadmap rows sort by status, P1 first', async () => {
  const board = roadmapOf(
    '| Item | Status | Owner |\n|---|---|---|\n| Plain | 🚧 0.1 | A |\n| P1 Bug | 🟡 | A |\n| Built | 🚧 0.2, verify in game | A |\n| Later | 🔲 | A |\n| Old | ✅ 0.1 | A |',
  )
  expect(board.doing.map(one => one.title)).toEqual(['P1 Bug', 'Plain'])
  expect(board.todo).toEqual([{ title: 'Later', status: '🔲', notes: '' }])
  expect(board.check.map(one => one.title)).toEqual(['Built'])
  expect(board.done).toBe(1)
})
