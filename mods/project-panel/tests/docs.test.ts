import { expect, test } from 'claude-code/testing'

import { changesOf, roadmapOf } from '../hooks/docs'

test('changes are the release headings, newest first', async () => {
  expect(changesOf('# Log\n## How to use\n## 0.2 — new `x`\ntext\n## 0.1 — **old**\n')).toEqual([
    '0.2 — new x',
    '0.1 — old',
  ])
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
