import { expect, test } from 'claude-code/testing'

import { Canvas, cardOf, cutsOf, PLAIN, scaleOf } from '../hooks/charts'
import { filled,
  commitsFrom, DEFAULTS, diskGraphs, filesFrom, GRAPHS, graphsOf, named, picksFrom, sizeText, swapped,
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
  expect(graphs.languages.items.map((one: any) => [one.label, one.value])).toEqual([['TypeScript', 60], ['Python', 30], ['Markdown', 10]])
  expect(graphs.modules.items.map((one: any) => [one.label, one.value])).toEqual([['src', 90], ['Root', 10]])
  expect(graphs.size.values[0]).toBe(20)
  expect(graphs.size.values.at(-1)).toBe(100)
  expect(graphs.commits.values.reduce((a: number, b: number) => a + b, 0)).toBe(2)
  expect(graphs.roadmap.items.at(-1)).toEqual({ label: 'Done', value: 3 })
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

test('an axis ends on a round number at or above the largest value', async () => {
  expect(scaleOf(37, 2)).toEqual([0, 20, 40])
  expect(scaleOf(1, 2)).toEqual([0, 1, 2])
  expect(scaleOf(0, 2)).toEqual([0, 1, 2])
  expect(scaleOf(5180, 4)).toEqual([0, 2000, 4000, 6000, 8000])
  expect(scaleOf(3 * 1024 ** 3, 2, 'bytes').map(sizeText)).toEqual(['0B', '2.0G', '4.0G'])
  for (const most of [3, 99, 1234, 987654]) for (const parts of [1, 2, 4]) expect(scaleOf(most, parts).at(-1)!).toBeGreaterThanOrEqual(most)
})

test('every graph keeps to its card at any size, with axes, traced lines and slices', async () => {
  const graphs = graphsOf(facts) as Record<string, any>
  expect(cutsOf(100)).toEqual([33, 33, 34])
  for (const [width, height] of [[28, 7], [40, 10], [79, 23]] as const) {
    const drawn = Object.fromEntries(GRAPHS.map((id, at) => [id, cardOf(at + 1, id, graphs[id], PLAIN, width, height)]))
    for (const canvas of Object.values(drawn)) {
      expect(canvas.text().length).toBe(height)
      for (const row of canvas.runs(0)) expect(row.map(run => run.text).join('').length).toBe(width)
    }
    const size = drawn.size!.text().join('\n')
    expect(size).toMatch(/[\u2801-\u28ff]/)
    expect(size).toContain('▔')
    expect(size).toContain('now')
    expect(drawn.modules!.text().join('\n')).toContain('90')
    expect(drawn.languages!.text().join('\n')).toContain('60%')
    expect(drawn.disks!.text().join('\n')).toContain('Counting')
  }
})

test('letters that are not one cell wide are left out of the page', async () => {
  const canvas = new Canvas(6, 1, 1, 0)
  canvas.write(0, 0, 'aé漢😀b', 1)
  expect(canvas.text()[0]).toBe('aé··b ')
  expect(canvas.runs(0)).toEqual([[{ text: 'aé··b ', color: '#000001' }]])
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

test('a chart with nothing to show gives its place to one that has', () => {
  const nothing = { kind: 'none', note: '' } as const
  const picks = filled(DEFAULTS.docs, { modules: nothing, folders: nothing })
  expect(picks).toHaveLength(9)
  expect(new Set(picks).size).toBe(9)
  expect(picks).not.toContain('modules')
  expect(picks).not.toContain('folders')
  expect(filled(DEFAULTS.docs, {})).toEqual(DEFAULTS.docs)
})
