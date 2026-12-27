import { expect, test } from 'claude-code/testing'

import {
  barOf, columnsOf, commitsFrom, DEFAULTS, diskGraphs, filesFrom, GRAPHS, graphsOf, named, picksFrom, sizeText, swapped,
} from '../hooks/graphs'

const DAY = 86400000
const NOW = new Date(2026, 5, 30, 12).getTime()
const at = (days: number) => Math.round((NOW - days * DAY) / 1000)
const facts = {
  files: filesFrom('src/a:b.ts:60\nsrc/x.py:30\nREADME.md:10\n'),
  commits: commitsFrom(`\x01${at(1)}\tAda\n\n40\t0\tsrc/a:b.ts\n\x01${at(27)}\tBo\n\n20\t0\tsrc/a:b.ts\n-\t-\tlogo.png\n`),
  isWhole: true,
  board: { doing: [], check: [], todo: [{ title: 'x', status: '', notes: '' }], done: 3 },
  changelog: '## 2026-06-20 — one\n## How to\n',
  moduleMap: '# Map\n## Root\n### README\n## `src/` — code\n- a\n## Rules\n',
  now: NOW,
}

test('git output becomes sizes, shares, modules and a history that ends at the size now', async () => {
  const graphs = graphsOf(facts) as Record<string, any>
  expect(graphs.languages.items.map((one: any) => [one.label, one.text])).toEqual([['TypeScript', '60%'], ['Python', '30%'], ['Markdown', '10%']])
  expect(graphs.modules.items.map((one: any) => [one.label, one.value])).toEqual([['src', 90], ['Root', 10]])
  expect(graphs.size.values[0]).toBe(20)
  expect(graphs.size.values.at(-1)).toBe(100)
  expect(graphs.commits.values.reduce((a: number, b: number) => a + b, 0)).toBe(2)
  expect(graphs.roadmap.items.at(-1)).toEqual({ label: 'Done', value: 3, text: '3' })
  const cut = graphsOf({ ...facts, isWhole: false }) as Record<string, any>
  expect(cut.size.values[0]).toBe(60)
})

test('with no git and no docs nothing breaks, and each graph says why it is empty', async () => {
  const graphs = graphsOf({ ...facts, files: [], commits: [], changelog: '', moduleMap: '', board: { doing: [], check: [], todo: [], done: 0 } })
  for (const graph of Object.values(graphs)) expect(graph?.kind).toBe('none')
})

test('each kind of folder starts with nine different graphs, and a swap brings in one not shown', async () => {
  for (const place of ['docs', 'code', 'folder'] as const) {
    expect(new Set(DEFAULTS[place]).size).toBe(9)
    expect(picksFrom(undefined, place)).toEqual(DEFAULTS[place])
  }
  expect(picksFrom(['size'], 'docs')).toEqual(DEFAULTS.docs)
  const next = swapped(DEFAULTS.docs, 0)
  expect(DEFAULTS.docs).not.toContain(next[0])
  expect(next.slice(1)).toEqual(DEFAULTS.docs.slice(1))
  expect(swapped(DEFAULTS.docs, 0, () => true)).toEqual(DEFAULTS.docs)
  expect(GRAPHS.length).toBe(24)
})

test('files that share a name are told apart', async () => {
  const labels = named(['mods/a/hooks/register.ts', 'mods/b/hooks/register.ts', 'install.py'].map(label => ({ label, value: 1 })))
  expect(labels.map(one => one.label)).toEqual(['a/…/register.ts', 'b/…/register.ts', 'install.py'])
})

test('bars and columns keep their size, and a small value still shows', async () => {
  expect(barOf(10, 10, 8)).toBe('████████')
  expect(barOf(1, 100000, 8)).toBe('▏')
  expect(barOf(0, 10, 8)).toBe('')
  expect(columnsOf([0, 8, 16], 3, 2)).toEqual(['  █', ' ██'])
  for (const width of [5, 28, 61]) for (const row of columnsOf([1, 2, 3, 4, 5, 6, 7], width, 6)) expect([...row].length).toBe(width)
})

test('disk sizes are readable, an unfinished count says so, and the rest is Other', async () => {
  expect([0, 999, 5 * 1024 ** 2, 1024 ** 4].map(sizeText)).toEqual(['0B', '999B', '5.0M', '1.0T'])
  const table = { top: [['a', 4096, 1], ['b', 1024, 9]] as [string, number, number][], rest: [1024, 5] as [number, number] }
  const graphs = diskGraphs({
    isWhole: false, disks: [['/', 80, 100]], folders: table, types: table, ages: [['Today', 6144, 15]], recent: [0, 1], largest: [['x/y', 4096]],
  }) as Record<string, any>
  expect(graphs.disks.most).toBe(100)
  expect(graphs.space.note).toBe('6.0K so far')
  expect(graphs.space.items.at(-1).label).toBe('Other')
  expect(graphs.counts.items[0].label).toBe('b')
})
