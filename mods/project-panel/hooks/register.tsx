import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Full, Graph, Item, Place } from '../types'
import { changesOf, linesOf, logOf, roadmapOf } from './docs'
import {
  barOf, columnsOf, commitsFrom, DEFAULTS, DISK, diskGraphs, filesFrom, graphsOf, picksFrom, ROWS, SHOWN, swapped, TITLES,
} from './graphs'
import type { GraphId, Walk } from './graphs'

const PANE = 'project-panel'
// The big panel: the whole changelog, then the graphs.
const BIG = 'project-big'
const KEYS = ['right', 'left', 'up', 'down', 'pageup', 'pagedown', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
const board = atom({ plugin: 'project-panel', key: 'board' } as const, null, { shape: 'board-4' })
const full = atom({ plugin: 'project-panel', key: 'full' } as const, null)

const textOf = ($: EngineInterface, path: string) => $.fs.read(path).catch(() => undefined)

const hasDocs = async ($: EngineInterface, folder: string) =>
  (await $.fs.list(`${folder}/DOCS`).catch(() => [])).some(one => /^(ROADMAP|CHANGELOG)\.md$/.test(one.name))

const projectAbove = async ($: EngineInterface, path: string) => {
  for (let folder = path; folder !== ''; folder = folder.slice(0, folder.lastIndexOf('/')))
    if (await hasDocs($, folder)) return folder

  return undefined
}

// The nearest folder with DOCS/: the one given, one above it, or one right in it.
const findProject = async ($: EngineInterface, cwd: string) => {
  const above = await projectAbove($, cwd)
  if (above !== undefined) return above
  // A home folder is not the project that happens to sit in it.
  if (cwd === (await $.env.get('HOME').catch(() => undefined))) return undefined
  for (const one of await $.fs.list(cwd).catch(() => []))
    if (one.kind === 'dir' && !one.name.startsWith('.') && (await hasDocs($, `${cwd}/${one.name}`)))
      return `${cwd}/${one.name}`

  return undefined
}

// The project shown, and its two files' times when they were last read.
let shown: string | undefined
// The folder Claude was started in: what the graphs show where there is no project with docs.
let started = ''
let seen = ''

const timesOf = async ($: EngineInterface, folder: string) => {
  const times = await Promise.all(
    ['CHANGELOG', 'ROADMAP'].map(name =>
      $.fs.stat(`${folder}/DOCS/${name}.md`).then(
        stat => `${stat.mtimeMs}/${stat.size}`,
        () => '-',
      ),
    ),
  )

  return times.join(' ')
}

const refresh = async ($: EngineInterface, cwd: string) => {
  const folder = await findProject($, cwd)
  shown = folder
  if (folder === undefined) {
    await update($, board, () => null)

    return false
  }
  seen = await timesOf($, folder)
  const [changelog = '', roadmap = ''] = await Promise.all([
    textOf($, `${folder}/DOCS/CHANGELOG.md`),
    textOf($, `${folder}/DOCS/ROADMAP.md`),
  ])
  const next = {
    project: folder.slice(folder.lastIndexOf('/') + 1),
    changes: changesOf(changelog),
    log: logOf(changelog),
    ...roadmapOf(roadmap),
  }
  await update($, board, () => next)

  return true
}

// Reads the files again once either has changed, whoever changed it.
const follow = async ($: EngineInterface) => {
  if (shown !== undefined && (await timesOf($, shown)) !== seen) await refresh($, shown)
}

// The project-look mod's colours now, when it is there and a look is on.
const shadesNow = async ($: EngineInterface) =>
  (await read($, { plugin: 'project-look', key: 'shades' } as never).catch(() => undefined)) as unknown as
    | Record<string, string>
    | null
    | undefined

// Written by tools, not people, so they would drown the rest.
const GENERATED = ['package-lock.json', 'pnpm-lock.yaml', '*.lock', '*.min.js', '*.min.css', '*.svg', '*.map'].map(
  name => `:(exclude,glob)**/${name}`,
)
const MOST_COMMITS = 5000

const git = ($: EngineInterface, folder: string, args: string[]) =>
  $.process.run(['git', '-c', 'core.quotePath=false', ...args, '--', '.', ...GENERATED], { cwd: folder, timeoutMs: 15000 }).then(
    ran => (ran.exitCode === 0 ? ran : undefined),
    () => undefined,
  )

const here = () => shown ?? started

// A home folder kept in git still shows its disk use: counting the lines of everything in it would take minutes.
const placeOf = async ($: EngineInterface): Promise<Place> => {
  if (shown !== undefined) return 'docs'
  if (started === (await $.env.get('HOME'))) return 'folder'
  const ran = await $.process.run(['git', 'rev-parse', '--is-inside-work-tree'], { cwd: started }).catch(() => undefined)

  return ran?.exitCode === 0 && ran.stdout.trim() === 'true' ? 'code' : 'folder'
}

const addGraphs = ($: EngineInterface, folder: string, graphs: Record<string, Graph>) =>
  update($, full, now => (now && here() === folder ? { ...now, graphs: { ...now.graphs, ...graphs } } : now))

const countProject = async ($: EngineInterface, folder: string, place: Place) => {
  const isCode = place !== 'folder'
  const [files, log, moduleMap = '', changelog = ''] = await Promise.all([
    isCode ? git($, folder, ['grep', '-I', '-c', '--untracked', '']) : undefined,
    isCode
      ? git($, folder, ['log', '--no-merges', '--no-renames', '--relative', '--numstat', `--max-count=${MOST_COMMITS}`, '--format=%x01%ct%x09%an'])
      : undefined,
    textOf($, `${folder}/DOCS/MODULE_MAP.md`),
    textOf($, `${folder}/DOCS/CHANGELOG.md`),
  ])
  const commits = commitsFrom(log?.stdout ?? '')
  const graphs = graphsOf({
    files: filesFrom(files?.stdout ?? ''),
    commits,
    isWhole: commits.length < MOST_COMMITS && log?.isStdoutTruncated !== true,
    board: (await read($, board)) ?? { doing: [], check: [], todo: [], done: 0 },
    changelog,
    moduleMap,
    now: await $.clock.now(),
  })
  await addGraphs($, folder, graphs as Record<string, Graph>)
}

// One walk at a time, and none while its answer is already there: a big folder takes seconds.
let walking = false
const countDisk = async ($: EngineInterface, folder: string) => {
  const now = await read($, full)
  if (walking || now === null || !now.picks.some(id => (DISK as string[]).includes(id) && !now.graphs?.[id])) return
  walking = true
  try {
    // A big folder shows what a few seconds found, then the longer count.
    for (const seconds of [3, 60]) {
      const ran = await $.process.run(['python3', '-I', `${$.plugin.root}/hooks/walk.py`, folder, String(seconds)], { timeoutMs: 90000 })
      if (ran.exitCode !== 0) throw new Error(ran.stderr.trim())
      const walk = JSON.parse(ran.stdout) as Walk
      await addGraphs($, folder, diskGraphs(walk) as Record<string, Graph>)
      if (walk.isWhole) break
    }
  } catch (error) {
    $.ui.log(String(error), { to: 'debug' })
    await addGraphs($, folder, Object.fromEntries(DISK.map(id => [id, { kind: 'none', note: 'This folder could not be measured.' }])))
  } finally {
    walking = false
  }
}

const countGraphs = async ($: EngineInterface) => {
  const place = (await read($, full))?.place
  if (place === undefined) return
  await Promise.all([countProject($, here(), place), countDisk($, here())])
}

// The furthest the page scrolls, and a windowful of it, as last drawn.
let lastTop = 0
let windowful = 1
let hidPanel = false

// As wide as a docked pane may be, with the keys in it. Claude Code gives the whole window (`full`) only to a typed
// command or a pressed button, never to an arrow key.
const openBig = ($: EngineInterface, isFull = false) =>
  $.ui.open({ id: BIG, title: 'Project', columns: 500, closeOnEscape: true, ...(isFull ? { placement: 'full' as const } : { focus: true as const }) })

const fillBig = async ($: EngineInterface, asked?: 'graphs') => {
  const folder = here()
  const place = await placeOf($)
  const page: Full['page'] = asked ?? (place === 'docs' ? 'changelog' : 'graphs')
  const picks = picksFrom(await $.store.get(`graphs:${folder}`), place)
  await update($, full, () => ({ place, name: folder.slice(folder.lastIndexOf('/') + 1) || '/', page, top: 0, picks, graphs: null }))
  if (page === 'graphs') await countGraphs($)
}

// It stands in for the side panel, whose width a second docked pane would keep.
const hidePanel = async ($: EngineInterface) => {
  if (!(await $.ui.panes()).some(pane => pane.id === PANE)) return
  hidPanel = true
  await $.ui.close({ id: PANE })
}

const leaveBig = async ($: EngineInterface) => {
  await update($, full, () => null)
  if (!hidPanel) return
  hidPanel = false
  await $.ui.open({ id: PANE, title: 'Project' })
}

const closeBig = async ($: EngineInterface) => {
  await $.ui.close({ id: BIG })
  await leaveBig($)
}

// The ring stays on the button that was pressed, which is gone, so the keys are handed over.
const fillWindow = async ($: EngineInterface) => {
  await openBig($, true)
  await $.ui.focus({ requestId: BIG, key: 'keys' })
}

const scrollBy = ($: EngineInterface, rows: number) =>
  update($, full, now => now && { ...now, top: Math.max(0, Math.min(lastTop, now.top + rows)) })

const turnTo = async ($: EngineInterface, page: Full['page']) => {
  await update($, full, now => now && { ...now, page, top: 0 })
  if (page === 'graphs') await countGraphs($)
}

const pick = async ($: EngineInterface, change: (now: Full) => GraphId[]) => {
  const now = await read($, full)
  if (now === null) return
  const picks = change(now)
  await update($, full, was => was && { ...was, picks })
  await $.store.set(`graphs:${here()}`, picks)
  await countDisk($, here())
}

// What a key does in the big panel.
const press = async ($: EngineInterface, key: string) => {
  const now = await read($, full)
  if (now === null) return
  if (key === 'up') return scrollBy($, -1)
  if (key === 'down') return scrollBy($, 1)
  if (key === 'pageup') return scrollBy($, -windowful)
  if (key === 'pagedown') return scrollBy($, windowful)
  if (key === 'left') return now.page === 'graphs' && now.place === 'docs' ? turnTo($, 'changelog') : void (await closeBig($))
  if (now.page === 'changelog') return key === 'right' ? turnTo($, 'graphs') : undefined
  if (key === '0') return pick($, ({ place }) => DEFAULTS[place])
  if (/^[1-9]$/.test(key))
    return pick($, ({ picks, place, graphs }) =>
      swapped(picksFrom(picks, place), Number(key) - 1, id => graphs?.[id]?.kind === 'none'),
    )
}

// A path is told by its end, any other name by its start.
const fitted = (label: string, width: number) =>
  label.length <= width ? label : label.includes('/') ? `…${label.slice(1 - width)}` : `${label.slice(0, width - 1)}…`

export const register: Register = on => {
  let cwd = ''

  on('session.start', async ($, e, next) => {
    cwd = e.cwd
    started = e.cwd
    await $.command.register({
      name: 'roadmap',
      description: "Show the project's roadmap and recent changes in a side panel",
    })
    await $.command.register({ name: 'graphs', description: 'Show graphs of this project or folder over the whole window' })
    if (await refresh($, cwd)) void $.ui.open({ id: PANE, title: 'Project' })
    $.clock.every(3000, () => follow($))

    return next(e)
  })

  // Work in another project with docs moves the panel to it.
  on('tool.call', { tool: ['Edit', 'Write'] }, async ($, e, next) => {
    const ran = await next(e)
    const folder = e.file_path.slice(0, e.file_path.lastIndexOf('/'))
    if (ran.deny !== undefined || (shown !== undefined && `${folder}/`.startsWith(`${shown}/`))) return ran
    const project = await projectAbove($, folder)
    if (project !== undefined) {
      const isFirst = shown === undefined
      cwd = project
      await refresh($, project)
      if (isFirst) void $.ui.open({ id: PANE, title: 'Project' })
    }

    return ran
  })

  on('command.run', { command: 'graphs' }, async $ => {
    await hidePanel($)
    await openBig($, true)
    void fillBig($, 'graphs')

    return { text: 'Graphs opened.' }
  })

  on('command.run', { command: 'roadmap' }, async $ => {
    const isFound = await refresh($, cwd)
    if (!isFound) return { text: 'No DOCS/ROADMAP.md or DOCS/CHANGELOG.md in or around this folder.' }
    await $.ui.open({ id: PANE, title: 'Project' })

    return { text: 'Project panel opened.' }
  })

  // Right arrow at the empty prompt opens the big panel, as left arrow opens the agents. A key waits 50 ms at most for
  // this hook, so only the open is awaited. Still open behind the prompt, the panel takes the keys again as it was.
  on('ui.key', { component: 'Prompt', key: 'right' }, async ($, e, next) => {
    if (e.ctrl || e.shift || e.meta || started === '' || (await $.prompt.read()).text !== '') return next(e)
    const isOpen = (await read($, full)) !== null
    await hidePanel($)
    await openBig($)
    if (!isOpen) void fillBig($)

    return {}
  })

  on('ui.key', { component: 'Pane', requestId: BIG, key: KEYS }, async ($, e, next) => {
    if (e.ctrl || e.shift || e.meta) return next(e)
    void press($, e.key).catch(error => $.ui.log(String(error), { to: 'debug' }))

    return {}
  })

  on('ui.message', { requestId: BIG }, async ($, e) => {
    const key = (e.data as { key?: unknown } | null)?.key
    if (typeof key === 'string') await press($, key)

    return {}
  })

  on('ui.close', { id: BIG }, async ($, e, next) => {
    const closed = await next(e)
    await leaveBig($)

    return closed
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (cwd !== '') await refresh($, cwd)

    return result
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const now = await read($, board)
    const shades = await shadesNow($)
    if (now === null) return <Text dimColor>No DOCS folder found for this project.</Text>

    const section = (title: string, color: 'yellow' | 'green' | 'blue', items: Item[], most: number) => (
      <Box flexDirection="column" marginTop={1}>
        <Text bold color={shades?.[color] ?? color}>
          {title}
        </Text>
        {items.length === 0 && <Text dimColor>None</Text>}
        {items.slice(0, most).map((item, at) => (
          <Box key={`${color}-${at}`}>
            <Text wrap="wrap" hover={{ bold: true }}>
              • {item.title}
            </Text>
            <Box
              position="absolute"
              bottom={1}
              left={0}
              width="100%"
              display="none"
              hover={{ display: 'flex' }}
              flexDirection="column"
              borderStyle="round"
              borderColor="#ffd166"
              backgroundColor="#0b1220"
              paddingX={1}
            >
              <Text bold color="#ffd166">
                {item.title}
              </Text>
              <Text color="#ffffff">{item.status}</Text>
              {item.notes !== '' && <Text color="#a8dcff">{item.notes}</Text>}
            </Box>
          </Box>
        ))}
        {items.length > most && <Text dimColor>and {String(items.length - most)} more</Text>}
      </Box>
    )

    return (
      <Box
        flexDirection="column"
        {...(shades ? { backgroundColor: shades.panel, minHeight: e.props.scroll.bodyRows, width: '100%' } : {})}
      >
        <Text bold {...(shades ? { color: shades.magenta } : {})}>
          {now.project}
        </Text>
        <Box flexDirection="column" marginTop={1}>
          <Text bold color={shades?.cyan ?? 'cyan'}>
            Recent changes
          </Text>
          {now.changes.length === 0 && <Text dimColor>None</Text>}
          {now.changes.map(change => (
            <Text wrap="wrap">• {change}</Text>
          ))}
        </Box>
        {section(`In progress (${now.doing.length})`, 'yellow', now.doing, 10)}
        {section(`Ready for you to check (${now.check.length})`, 'blue', now.check, 8)}
        {section(`To do (${now.todo.length})`, 'green', now.todo, 10)}
        <Box marginTop={1}>
          <Text dimColor>{String(now.done)} done</Text>
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: BIG }, async ($, e) => {
    const table = $.ui.resolve(e)
    const { Box, Button, Text } = table
    const now = await read($, full)
    if (now === null) return <Text dimColor>Opening…</Text>
    const docs = await read($, board)
    const shades = await shadesNow($)
    const isFull = e.props.placement === 'full'
    const room = Math.max(24, e.props.bodyColumns - 2)
    const body = Math.max(ROWS + 2, e.props.scroll.bodyRows - (isFull ? 2 : 3))
    const isGraphs = now.page === 'graphs'
    const accent = shades?.cyan ?? 'cyan'

    const page = (content: unknown, hint: string) => (
      <Box
        flexDirection="column"
        paddingX={1}
        width="100%"
        minHeight={e.props.scroll.bodyRows}
        {...(shades ? { backgroundColor: shades.panel } : {})}
      >
        <Box gap={3}>
          <Text bold {...(shades ? { color: shades.magenta } : {})}>{`${now.name} ${isGraphs ? 'graphs' : 'changelog'}`}</Text>
          {!isFull && (
            <Button key="whole" plain dimColor autoFocus onPress={() => fillWindow($)}>
              Enter: expand
            </Button>
          )}
        </Box>
        <Box height={isFull ? 1 : 2}>
          {isFull && 'Client' in table ? (
            <table.Client key="keys" module="./keys.tsx" props={{ hint }} width={room} height={1} autoFocus />
          ) : (
            <Text dimColor wrap="truncate-end">{hint}</Text>
          )}
        </Box>
        {content as never}
      </Box>
    )

    if (!isGraphs) {
      const lines = linesOf(docs?.log ?? '', Math.min(room, 120))
      windowful = body
      lastTop = Math.max(0, lines.length - body)

      return page(
        <Box flexDirection="column">
          {lines.length === 0 && <Text dimColor>No changes in DOCS/CHANGELOG.md yet.</Text>}
          {lines.slice(now.top, now.top + body).map(line => (
            <Text bold={line.isHeading} {...(line.isHeading ? { color: accent } : {})} wrap="truncate-end">
              {line.text || ' '}
            </Text>
          ))}
        </Box>,
        `→ graphs   ↑↓ scroll${lines.length > body ? ` (${Math.round((Math.min(now.top, lastTop) / lastTop) * 100)}%)` : ''}   ← or Esc close`,
      )
    }

    const across = room >= 105 ? 3 : room >= 70 ? 2 : 1
    const inner = Math.floor((room - (across - 1) * 3) / across)
    const picks = picksFrom(now.picks, now.place)
    const rows = Array.from({ length: Math.ceil(SHOWN / across) }, (_, at) => picks.slice(at * across, (at + 1) * across))
    // A title, the graph and a blank row; the last blank row may fall off the end.
    const card = ROWS + 2
    const fits = Math.max(1, Math.floor((body + 1) / card))
    windowful = fits
    lastTop = Math.max(0, rows.length - fits)

    const draw = (graph: Graph | undefined) => {
      if (graph === undefined) return <Text dimColor>Counting…</Text>
      if (graph.kind === 'none') return <Text dimColor wrap="truncate-end">{graph.note}</Text>
      if (graph.kind === 'columns')
        return (
          <Box flexDirection="column">
            {columnsOf(graph.values, inner, ROWS - 1).map(row => (
              <Text color={accent}>{row}</Text>
            ))}
            <Text dimColor>{graph.from + graph.to.padStart(inner - graph.from.length)}</Text>
          </Box>
        )
      const most = graph.most ?? Math.max(...graph.items.map(item => item.value))
      const labels = Math.min(Math.floor(inner * 0.45), Math.max(...graph.items.map(item => item.label.length)))
      const texts = Math.max(...graph.items.map(item => item.text.length))

      return (
        <Box flexDirection="column">
          {graph.items.map(({ label, value, text }) => (
            <Text wrap="truncate-end">
              {fitted(label, labels).padEnd(labels + 1)}
              {text.padStart(texts)} <Text color={accent}>{barOf(value, most, inner - labels - texts - 2)}</Text>
            </Text>
          ))}
        </Box>
      )
    }

    return page(
      <Box flexDirection="column">
        {rows.slice(now.top, now.top + fits).map((ids, at) => (
          <Box gap={3} height={card}>
            {ids.map((id, one) => {
              const graph = now.graphs?.[id]
              const title = `${(now.top + at) * across + one + 1} ${TITLES[id]}`
              const note = graph && graph.kind !== 'none' ? graph.note : ''

              return (
                <Box key={`graph:${id}`} flexDirection="column" width={inner}>
                  <Text wrap="truncate-end">
                    <Text bold>{title}</Text>
                    {title.length + note.length + 2 <= inner && <Text dimColor>{note.padStart(inner - title.length)}</Text>}
                  </Text>
                  {draw(graph)}
                </Box>
              )
            })}
          </Box>
        ))}
      </Box>,
      `1-9 swap a graph   0 reset${lastTop > 0 ? '   ↑↓ scroll' : ''}   ← ${now.place === 'docs' ? 'changelog' : 'close'}   Esc close`,
    )
  })
}
