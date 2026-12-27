import type { Board, Graph, Place } from '../types'

export type Commit = { time: number; author: string; changes: { path: string; added: number; removed: number }[] }
export type Facts = {
  // Lines of every text file now.
  files: { path: string; lines: number }[]
  // Newest first; `isWhole` is false when the history was too long to read to its start.
  commits: Commit[]
  isWhole: boolean
  board: Pick<Board, 'doing' | 'check' | 'todo' | 'done'>
  changelog: string
  moduleMap: string
  now: number
}

// Every graph there is, in the order a swap goes through them.
export const TITLES = {
  size: 'Project size over time',
  modules: 'Modules',
  languages: 'Languages',
  commits: 'Commits over time',
  churn: 'Lines changed over time',
  roadmap: 'Roadmap',
  changelog: 'Changelog entries over time',
  biggest: 'Biggest files',
  hotspots: 'Most changed files',
  weekdays: 'Commits by weekday',
  hours: 'Commits by hour',
  authors: 'Commits by person',
  kinds: 'Code, tests and docs',
  docs: 'Docs files',
  folders: 'Folders',
  disks: 'Disk space used',
  space: 'Biggest folders on disk',
  types: 'Disk use by file type',
  largest: 'Largest files on disk',
  recent: 'Files changed, last 4 weeks',
  ages: 'Files by last change',
  ageSpace: 'Disk use by last change',
  counts: 'File count by folder',
  typeCounts: 'File count by type',
} as const
export type GraphId = keyof typeof TITLES
export const GRAPHS = Object.keys(TITLES) as GraphId[]
export const SHOWN = 9
export const ROWS = 7
export const BUCKETS = 28

// The nine each kind of folder starts with.
export const DEFAULTS: Record<Place, GraphId[]> = {
  docs: ['size', 'modules', 'languages', 'commits', 'churn', 'roadmap', 'changelog', 'biggest', 'hotspots'],
  code: ['size', 'languages', 'commits', 'churn', 'folders', 'biggest', 'hotspots', 'space', 'disks'],
  folder: ['disks', 'space', 'types', 'largest', 'recent', 'ages', 'ageSpace', 'counts', 'typeCounts'],
}

// The graphs that come from walk.py, which can take a while in a big folder.
export const DISK: GraphId[] = DEFAULTS.folder

// The nine picked, or the folder's own nine when what was stored is not nine different graphs.
export const picksFrom = (stored: unknown, place: Place): GraphId[] =>
  Array.isArray(stored) &&
  stored.length === SHOWN &&
  new Set(stored).size === SHOWN &&
  stored.every(id => (GRAPHS as unknown[]).includes(id))
    ? (stored as GraphId[])
    : DEFAULTS[place]

// Puts the next graph that is not showing, and has something to show, in one place.
export const swapped = (picks: GraphId[], at: number, isEmpty: (id: GraphId) => boolean = () => false): GraphId[] => {
  const from = GRAPHS.indexOf(picks[at] as GraphId)
  const next = GRAPHS.map((_, step) => GRAPHS[(from + step + 1) % GRAPHS.length] as GraphId).find(id => !picks.includes(id) && !isEmpty(id))

  return next === undefined || from < 0 ? picks : picks.map((id, one) => (one === at ? next : id))
}

// `git grep -c` lines: path:count.
export const filesFrom = (output: string) =>
  output.split('\n').flatMap(line => {
    const at = line.lastIndexOf(':')
    const lines = Number(line.slice(at + 1))

    return at > 0 && Number.isInteger(lines) ? [{ path: line.slice(0, at), lines }] : []
  })

// `git log --numstat` with \x01<time>\t<author> before each commit.
export const commitsFrom = (output: string): Commit[] =>
  output
    .split('\x01')
    .slice(1)
    .map(block => {
      const [head = '', ...rest] = block.split('\n')
      const [time = '0', author = ''] = head.split('\t')
      const changes = rest.flatMap(line => {
        const [added = '', removed = '', path = ''] = line.split('\t')

        return path === '' ? [] : [{ path, added: Number(added) || 0, removed: Number(removed) || 0 }]
      })

      return { time: Number(time) * 1000, author, changes }
    })

const short = (value: number) =>
  value >= 1e6 ? `${(value / 1e6).toFixed(1)}M` : value >= 1e4 ? `${(value / 1e3).toFixed(1)}k` : String(value)
const plural = (count: number, one: string, many = `${one}s`) => `${short(count)} ${count === 1 ? one : many}`
const sum = (values: number[]) => values.reduce((all, value) => all + value, 0)

const LANGUAGES: Record<string, string> = {
  ts: 'TypeScript', tsx: 'TypeScript', mts: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript',
  py: 'Python', md: 'Markdown', json: 'JSON', sh: 'Shell', bash: 'Shell', java: 'Java', kt: 'Kotlin', cs: 'C#', c: 'C', h: 'C',
  cpp: 'C++', hpp: 'C++', rs: 'Rust', go: 'Go', rb: 'Ruby', php: 'PHP', swift: 'Swift', html: 'HTML', css: 'CSS', scss: 'CSS',
  yml: 'YAML', yaml: 'YAML', toml: 'TOML', xml: 'XML', lua: 'Lua', sql: 'SQL', gd: 'GDScript', glsl: 'GLSL', vue: 'Vue', svelte: 'Svelte',
}
const languageOf = (path: string) => {
  const extension = /\.([a-z0-9]+)$/i.exec(path.slice(path.lastIndexOf('/') + 1).replace(/^\./, ''))?.[1]?.toLowerCase()

  return extension === undefined ? 'Other' : Object.hasOwn(LANGUAGES, extension) ? (LANGUAGES[extension] as string) : `.${extension}`
}
const kindOf = (path: string) =>
  /(^|\/)(tests?|__tests__|spec)\/|[._](test|spec)\.\w+$|(^|\/)test_\w+\.py$/i.test(path)
    ? 'Tests'
    : /\.(md|mdx|rst|txt|adoc)$/i.test(path)
      ? 'Docs'
      : 'Code'
// Files by their last two parts; where two would read the same, by the folder above those.
export const named = (items: { label: string; value: number }[]) => {
  const short = (path: string) => path.split('/').slice(-2).join('/')
  const names = items.map(item => short(item.label))

  return items.map((item, at) => {
    const name = names[at] ?? item.label
    const parts = item.label.split('/')
    const isShared = names.filter(one => one === name).length > 1 && parts.length > 2

    return { ...item, label: isShared ? `${parts.at(-3)}/…/${parts.at(-1)}` : name }
  })
}

const totals = (pairs: [string, number][]) => {
  const all = new Map<string, number>()
  for (const [key, value] of pairs) all.set(key, (all.get(key) ?? 0) + value)

  return [...all].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}

type Item = { label: string; value: number }
// Horizontal bars, largest first as given; what does not fit is summed into Other.
const bars = (items: Item[], note: string, say: (value: number) => string = short, isRanking = false): Graph => {
  const isLong = items.length > ROWS
  const top = items.slice(0, isLong && !isRanking ? ROWS - 1 : ROWS)
  if (isLong && !isRanking) top.push({ label: 'Other', value: sum(items.slice(ROWS - 1).map(item => item.value)) })

  return { kind: 'bars', note, items: top.map(item => ({ ...item, text: say(item.value) })) }
}
const none = (note: string): Graph => ({ kind: 'none', note })

// Splits the time from the first moment to now into equal parts.
const timeline = (first: number, now: number) => {
  const start = Math.min(first, now - 3600000)
  const span = now - start
  const bucketOf = (time: number) => Math.min(BUCKETS - 1, Math.max(0, Math.floor(((time - start) / span) * BUCKETS)))
  const two = (value: number) => String(value).padStart(2, '0')
  const date = new Date(start)
  const day = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`

  return { bucketOf, from: span < 2 * 86400000 ? `${day.slice(5)} ${two(date.getHours())}:${two(date.getMinutes())}` : day }
}

const over = (points: { time: number; value: number }[], now: number, note: string): Graph => {
  if (points.length === 0) return none('Nothing to count yet.')
  const { bucketOf, from } = timeline(Math.min(...points.map(point => point.time)), now)
  const values = Array<number>(BUCKETS).fill(0)
  for (const { time, value } of points) values[bucketOf(time)] = (values[bucketOf(time)] ?? 0) + value

  return { kind: 'columns', note, values, from, to: 'now' }
}

const sizeOf = ({ commits, files, isWhole, now }: Facts): Graph => {
  const current = sum(files.map(file => file.lines))
  if (files.length === 0) return none('Needs a git project.')
  const steps = commits.map(({ time, changes }) => ({ time, net: sum(changes.map(change => change.added - change.removed)) }))
  const { bucketOf, from } = timeline(Math.min(now, ...steps.map(step => step.time)), now)
  // A history read to its start adds up from nothing; one cut short is worked back from the size now.
  const base = isWhole ? 0 : current - sum(steps.map(step => step.net))
  const values = Array.from({ length: BUCKETS }, (_, at) =>
    at === BUCKETS - 1 ? current : Math.max(0, base + sum(steps.filter(step => bucketOf(step.time) <= at).map(step => step.net))),
  )

  return { kind: 'columns', note: plural(current, 'line'), values, from, to: 'now' }
}

// The `## ` headings of MODULE_MAP that name a folder or file, by their lines; by their entries when none does.
const modulesOf = ({ files, moduleMap }: Facts): Graph => {
  const sections = moduleMap
    .split(/^## /m)
    .slice(1)
    .map(text => {
      const heading = (text.split('\n')[0] ?? '').replace(/`/g, '')
      const path = (heading.split(/\s+[—–-]\s+|\s+\(/)[0] ?? '').trim().replace(/\/$/, '')

      return { path, entries: (text.match(/^(### |- )/gm) ?? []).length }
    })
  if (sections.length === 0) return none('Needs DOCS/MODULE_MAP.md.')
  const label = (path: string) => path.slice(path.lastIndexOf('/') + 1)
  const sized = sections
    .map(({ path }) => ({
      label: label(path),
      value: sum(
        files
          .filter(file => (path === 'Root' ? !file.path.includes('/') : file.path === path || file.path.startsWith(`${path}/`)))
          .map(file => file.lines),
      ),
    }))
    .filter(item => item.value > 0)
    .sort((a, b) => b.value - a.value)
  if (sized.length > 0) return bars(sized, `${plural(sized.length, 'module')}, by lines`)
  const listed = sections.filter(one => one.entries > 0).map(one => ({ label: label(one.path), value: one.entries }))

  return bars(listed.sort((a, b) => b.value - a.value), `${plural(listed.length, 'module')}, by entries`)
}

export const graphsOf = (facts: Facts): Partial<Record<GraphId, Graph>> => {
  const { board, changelog, commits, files, now } = facts
  const lines = sum(files.map(file => file.lines))
  const share = (value: number) => {
    const percent = (value / Math.max(1, lines)) * 100

    return percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`
  }
  const byLines = (say: (path: string) => string) => totals(files.map(file => [say(file.path), file.lines]))
  const ofFiles = (graph: () => Graph) => (files.length === 0 ? none('Needs a git project.') : graph())
  const ofCommits = (graph: () => Graph) => (commits.length === 0 ? none('No commits yet.') : graph())
  const changed = commits.map(({ time, changes }) => ({ time, value: sum(changes.map(change => change.added + change.removed)) }))
  // Dated entries only, counted at noon so that no time zone moves them a day.
  const dated = [...changelog.matchAll(/^## .*?(\d{4})-(\d\d)-(\d\d)/gm)].map(([, year, month, day]) => ({
    time: Math.min(now, new Date(Number(year), Number(month) - 1, Number(day), 12).getTime()),
    value: 1,
  }))
  const ranked = [...files].sort((a, b) => b.lines - a.lines)
  const touched = totals(commits.flatMap(commit => commit.changes.map((change): [string, number] => [change.path, 1])))
  const authors = totals(commits.map(commit => [commit.author, 1]))
  const hours = Array<number>(24).fill(0)
  const days = Array<number>(7).fill(0)
  for (const { time } of commits) {
    const date = new Date(time)
    hours[date.getHours()] = (hours[date.getHours()] ?? 0) + 1
    days[(date.getDay() + 6) % 7] = (days[(date.getDay() + 6) % 7] ?? 0) + 1
  }
  const inDocs = files.filter(file => /(^|\/)DOCS\/[^/]+$/.test(file.path)).sort((a, b) => b.lines - a.lines)
  const items = board.todo.length + board.doing.length + board.check.length + board.done

  return {
    size: sizeOf(facts),
    modules: modulesOf(facts),
    languages: ofFiles(() => bars(byLines(languageOf), 'share of lines', share)),
    commits: ofCommits(() => over(commits.map(({ time }) => ({ time, value: 1 })), now, plural(commits.length, 'commit'))),
    churn: ofCommits(() => over(changed, now, `${short(sum(changed.map(one => one.value)))} added or removed`)),
    roadmap:
      items === 0
        ? none('Nothing in DOCS/ROADMAP.md.')
        : bars(
            [
              { label: 'To do', value: board.todo.length },
              { label: 'In progress', value: board.doing.length },
              { label: 'To check', value: board.check.length },
              { label: 'Done', value: board.done },
            ],
            plural(items, 'item'),
          ),
    changelog: dated.length === 0 ? none('No dated entries in DOCS/CHANGELOG.md.') : over(dated, now, plural(dated.length, 'entry', 'entries')),
    biggest: ofFiles(() => bars(named(ranked.slice(0, ROWS).map(file => ({ label: file.path, value: file.lines }))), 'lines', short, true)),
    hotspots: ofCommits(() => bars(named(touched.slice(0, ROWS)), 'commits', short, true)),
    weekdays: ofCommits(() =>
      bars(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, at) => ({ label, value: days[at] ?? 0 })), plural(commits.length, 'commit')),
    ),
    hours: ofCommits(() => ({ kind: 'columns', note: plural(commits.length, 'commit'), values: hours, from: '00:00', to: '23:59' })),
    authors: ofCommits(() => bars(authors, plural(authors.length, 'person', 'people'))),
    kinds: ofFiles(() => bars(byLines(kindOf), 'share of lines', share)),
    docs: inDocs.length === 0 ? none('No DOCS files in git.') : bars(inDocs.map(file => ({ label: file.path.slice(file.path.lastIndexOf('/') + 1), value: file.lines })), 'lines', short, true),
    folders: ofFiles(() => bars(byLines(path => (path.includes('/') ? path.slice(0, path.indexOf('/')) : 'top level')), 'lines')),
  }
}

type Row = [name: string, size: number, count: number]
type Table = { top: Row[]; rest: [size: number, count: number] }
// What walk.py prints.
export type Walk = {
  isWhole: boolean
  disks: [name: string, used: number, total: number][]
  folders: Table
  types: Table
  ages: Row[]
  recent: number[]
  largest: [path: string, size: number][]
}

export const sizeText = (bytes: number) => {
  const units = ['B', 'K', 'M', 'G', 'T']
  let at = 0
  let value = bytes
  while (value >= 1000 && at < units.length - 1) {
    value /= 1024
    at += 1
  }

  return `${value > 0 && value < 9.95 && at > 0 ? value.toFixed(1) : Math.round(value)}${units[at]}`
}

export const diskGraphs = (walk: Walk): Partial<Record<GraphId, Graph>> => {
  const files = sum(walk.ages.map(age => age[2]))
  const so = walk.isWhole ? '' : ' so far'
  const size = sizeText(sum(walk.ages.map(age => age[1]))) + so
  const count = plural(files, 'file') + so
  const table = ({ top, rest }: Table, by: 1 | 2) => {
    const ranked = top.map(row => ({ label: row[0], value: row[by] })).sort((a, b) => b.value - a.value)
    const kept = ranked.slice(0, ROWS - 1)
    const other = rest[by - 1 as 0 | 1] + sum(ranked.slice(ROWS - 1).map(item => item.value))

    return other > 0 ? [...kept, { label: 'Other', value: other }] : kept
  }
  const ofFiles = (graph: () => Graph) => (files === 0 ? none('No files here.') : graph())

  return {
    disks:
      walk.disks.length === 0
        ? none('No disks found.')
        : {
            ...(bars(walk.disks.map(([label, used, total]) => ({ label, value: (used / total) * 100 })), 'percent full', value => `${Math.round(value)}%`, true) as Extract<Graph, { kind: 'bars' }>),
            most: 100,
          },
    space: ofFiles(() => bars(table(walk.folders, 1), size, sizeText)),
    types: ofFiles(() => bars(table(walk.types, 1), size, sizeText)),
    largest: ofFiles(() => bars(named(walk.largest.map(([label, value]) => ({ label, value }))), 'size', sizeText, true)),
    recent: ofFiles(() => ({ kind: 'columns', note: `${plural(sum(walk.recent), 'file')}${so}`, values: walk.recent, from: '4 weeks ago', to: 'today' })),
    ages: ofFiles(() => bars(walk.ages.map(([label, , value]) => ({ label, value })), count)),
    ageSpace: ofFiles(() => bars(walk.ages.map(([label, value]) => ({ label, value })), size, sizeText)),
    counts: ofFiles(() => bars(table(walk.folders, 2), count)),
    typeCounts: ofFiles(() => bars(table(walk.types, 2), count)),
  }
}

const UP = ' ▁▂▃▄▅▆▇█'
const ACROSS = ' ▏▎▍▌▋▊▉█'

// A bar of eighths; anything above zero shows at least a sliver.
export const barOf = (value: number, most: number, width: number) => {
  const eighths = most <= 0 || value <= 0 ? 0 : Math.max(1, Math.round((value / most) * width * 8))

  return '█'.repeat(Math.floor(eighths / 8)) + (eighths % 8 > 0 ? ACROSS[eighths % 8] : '')
}

// The rows of a column chart, top first, spread over the whole width.
export const columnsOf = (values: number[], width: number, rows: number): string[] => {
  const most = Math.max(...values, 0)
  const heights = Array.from({ length: width }, (_, x) => {
    // Narrower than the values, a cell shows the largest of those it covers.
    const from = Math.floor((x * values.length) / width)
    const to = Math.max(from + 1, Math.floor(((x + 1) * values.length) / width))
    const value = Math.max(...values.slice(from, to))

    return most <= 0 || value <= 0 ? 0 : Math.max(1, Math.round((value / most) * rows * 8))
  })

  return Array.from({ length: rows }, (_, row) =>
    heights.map(height => UP[Math.min(8, Math.max(0, height - (rows - 1 - row) * 8))]).join(''),
  )
}
