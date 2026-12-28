// project-panel: part of Claude Customizer by kc01-8, MIT licence. https://github.com/kc01-8/ClaudeCustomizer
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Graph, Item, Place } from '../types'
import { cutsOf, LEAST, PLAIN, PLAIN_STYLE } from './charts'
import type { Colours, Style } from './charts'
import { changesOf, roadmapOf } from './docs'
import { commitsFrom, DEFAULTS, DISK, diskGraphs, filesFrom, FORMS, graphsOf, picksFrom, swapped, filled, TITLES } from './graphs'
import type { GraphId, Walk } from './graphs'

const PANE = 'project-panel'
// Every kind of row a turn adds to the conversation; never one that asks the person something.
const HIDDEN = [
  'AssistantMessage', 'ToolUse', 'ToolResult', 'ToolGroup', 'ToolProgress', 'Spinner', 'TurnDuration', 'InfoNotice',
] as const
const KEYS = ['left', 'escape', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
const board = atom({ plugin: 'project-panel', key: 'board' } as const, null, { shape: 'board-5' })
const full = atom({ plugin: 'project-panel', key: 'full' } as const, null, { shape: 'full-2' })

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
    | (Record<string, string> & Partial<Style>)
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

// Whether the graphs page is up, for the key hooks, which have no time to ask.
let isUp = false
// The page cannot fill the window outside fullscreen mode. Known once a row has been drawn.
let isPlain = false
const NEEDS_FULLSCREEN = 'The graphs need fullscreen mode: type /tui fullscreen.'
let hidPanel = false
// The row of the conversation that holds the page: a new one at its end each time, as an old one is far up by then.
let row = ''
// How tall the page is, for a window of this size, once the row has said how much of it shows.
let fit = { window: '', rows: 0 }
let guessed = ''
// While Claude works, new rows push the page up.
let isWorking = false
let answeredAt = 0
let isWhole = false
// True from a turn's start until the page is back in place after it.
let isMoving = false

// How this terminal takes a picture of the page; `text` draws it with characters instead.
let way = 'text'
// The picture that should be on the screen and the one that is, as the JSON given to picture.py; '' for none.
let wanted = ''
let painted = ''
let painting: Promise<void> = Promise.resolve()

const picture = async ($: EngineInterface, args: string[], stdin = '') =>
  $.process.run(['python3', '-I', `${$.plugin.root}/hooks/picture.py`, ...args], {
    env: await $.process.hookEnv(), stdin, timeoutMs: 15000,
  })

const paintNow = async ($: EngineInterface) => {
  while (painted !== wanted) {
    const page = wanted
    if (page !== '') {
      // The empty page has to be on the screen first: written later, it would wipe out the picture.
      await $.clock.sleep(150)
      if (page !== wanted) continue
      const ran = await picture($, ['draw', `${(await $.process.hookEnv()).CLAUDE_PLUGIN_DATA}/graphs-${await $.session.id()}.png`, way], page)
      if (ran.exitCode !== 0) {
        $.ui.log(`no picture: ${ran.stderr.trim()}`, { to: 'debug' })
        way = 'text'
        wanted = ''
        $.ui.invalidate('ui.render')
      }
    } else if (way === 'kitty') await picture($, ['clear'])
    painted = page
  }
}

const paint = ($: EngineInterface, page: string) => {
  if (page === wanted) return painting
  wanted = page
  painting = painting.then(() => paintNow($)).catch(error => $.ui.log(String(error), { to: 'debug' }))

  return painting
}

// Claude Code gives a pane the whole window only for a typed command or a pressed button. A row of the conversation as
// tall as the view fills it just as well, and may be scrolled to while a key is being answered.
const showRow = async ($: EngineInterface) => {
  isUp = true
  isWhole = false
  guessed = ''
  row = `graphs-${await $.clock.now()}`
  const placed = await $.ui.place({ id: row })
  if ('requestId' in placed && placed.requestId)
    await $.ui.scroll({ to: { requestId: placed.requestId }, block: 'end' })
      .catch(error => $.ui.log(String(error), { to: 'debug' }))
}

// Moves the page to the end again when what Claude wrote has pushed it up.
const keepInView = async ($: EngineInterface) => {
  if (isPlain && isUp) await closeGraphs($)
  // What a drawing starts is aborted when the drawing is done again.
  if (painted !== wanted) painting = painting.then(() => paintNow($)).catch(error => $.ui.log(String(error), { to: 'debug' }))
  if (isMoving && !isWorking && (await $.clock.now()) - answeredAt > 3000) {
    isMoving = false
    if (isUp) $.ui.invalidate('ui.render')
  }
  if (!isUp || isWhole || !isMoving) return
  await showRow($)
  $.ui.invalidate('ui.render')
}

const openGraphs = async ($: EngineInterface) => {
  const folder = here()
  const place = await placeOf($)
  const stored = await $.store.get(`graphs:${folder}`)
  const picks = picksFrom(stored, place)
  await update($, full, () => ({ place, name: folder.slice(folder.lastIndexOf('/') + 1) || '/', picks, graphs: null }))
  if ((await $.ui.panes()).some(pane => pane.id === PANE)) {
    hidPanel = true
    await $.ui.close({ id: PANE })
  }
  await countGraphs($)
  // A project may lack what one of the first nine is drawn from. Those the person picked stay.
  if (stored === undefined || stored === null) await update($, full, now => now && { ...now, picks: filled(now.picks as GraphId[], now.graphs ?? {}) as GraphId[] })
  await countDisk($, folder)
}

const closeGraphs = async ($: EngineInterface) => {
  if (!isUp) return
  isUp = false
  // Measured again next time: rows that a command took for a moment must not stay lost.
  fit = { window: '', rows: 0 }
  await paint($, '')
  await update($, full, () => null)
  if (!hidPanel) return
  hidPanel = false
  await $.ui.open({ id: PANE, title: 'Project' })
}

const pressed = async ($: EngineInterface, key: string) => {
  if (key === 'left' || key === 'escape') return closeGraphs($)
  const now = await read($, full)
  if (now === null) return
  const picks =
    key === '0' ? DEFAULTS[now.place] : swapped(picksFrom(now.picks, now.place), Number(key) - 1, id => now.graphs?.[id]?.kind === 'none')
  await update($, full, was => was && { ...was, picks: picks as GraphId[] })
  await $.store.set(`graphs:${here()}`, picks)
  await countDisk($, here())
}

const inBackground = ($: EngineInterface, work: Promise<unknown>) =>
  void work.catch(error => $.ui.log(String(error), { to: 'debug' }))

// The next colour, too close to tell apart.
const beside = (colour: string) => `#${(parseInt(colour.slice(1), 16) ^ 1).toString(16).padStart(6, '0')}`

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
    // A reload keeps the state but not this file's variables.
    isUp = false
    await update($, full, () => null)
    if (await refresh($, cwd)) void $.ui.open({ id: PANE, title: 'Project' })
    inBackground($, picture($, ['which']).then(ran => {
      if (ran.exitCode === 0) way = ran.stdout.trim()
    }))
    $.clock.every(3000, () => follow($))
    $.clock.every(1000, () => keepInView($))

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

  on('command.run', { command: 'graphs' }, async ($, e) => {
    if (e.presentation?.isFullscreen === false) return { text: NEEDS_FULLSCREEN }
    if (isUp) return { text: 'The graphs are already open.' }
    // After the command's own lines, which would push the page up.
    inBackground($, openGraphs($).then(() => showRow($)))

    return { text: 'Graphs opened.' }
  })

  on('command.run', { command: 'roadmap' }, async $ => {
    await closeGraphs($)
    const isFound = await refresh($, cwd)
    if (!isFound) return { text: 'No DOCS/ROADMAP.md or DOCS/CHANGELOG.md in or around this folder.' }
    await $.ui.open({ id: PANE, title: 'Project' })

    return { text: 'Project panel opened.' }
  })

  // Right arrow at the empty prompt opens the graphs, as left arrow opens the agents. A key waits 50 ms at most for this
  // hook, so nothing but the prompt is awaited.
  on('ui.key', { component: 'Prompt', key: 'right' }, async ($, e, next) => {
    if (e.ctrl || e.shift || e.meta || started === '' || isUp || isPlain || (await $.prompt.read()).text !== '') return next(e)
    await showRow($)
    inBackground($, openGraphs($))

    return {}
  })

  // Any key that is not one of the page's own closes it and does what it always does: menus and typed text need the room.
  on('ui.key', { component: 'Prompt' }, async ($, e, next) => {
    if (!isUp) return next(e)
    const isOurs = KEYS.includes(e.key) && !e.ctrl && !e.shift && !e.meta && (await $.prompt.read()).text === ''
    inBackground($, isOurs ? pressed($, e.key) : closeGraphs($))

    return isOurs ? {} : next(e)
  })

  // Whatever Claude asks must not be behind the page.
  on('ui.render', { component: ['Ask', 'AskUserQuestion'] }, ($, e, next) => {
    if (isUp) inBackground($, closeGraphs($))

    return next(e)
  })

  on('tool.call', { tool: ['AskUserQuestion', 'ExitPlanMode'] }, async ($, e, next) => {
    if (e.agentId === undefined) await closeGraphs($)

    return next(e)
  })

  on('session.end', async ($, e, next) => {
    await paint($, '')

    return next(e)
  })

  // A prompt sent from the page goes back to the conversation to show its answer.
  on('prompt.submit', async ($, e, next) => {
    await closeGraphs($)

    return next(e)
  })

  on('turn.start', ($, e, next) => {
    if (e.agentId === undefined) isWorking = isMoving = true

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId === undefined) {
      isWorking = false
      answeredAt = await $.clock.now()
      // The page is put at the end once more, and measured afresh now that nothing moves.
      fit = { window: '', rows: 0 }
      isWhole = false
    }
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

  // What Claude writes behind the page would push it up, so rows drawn meanwhile stay empty; closing it draws them again.
  on('ui.render', { component: HIDDEN }, async ($, e, next) => {
    if (!isUp || e.surface !== 'terminal' || (await read($, full)) === null) return next(e)
    const { Box } = $.ui.resolve(e)

    return <Box />
  })

  on('ui.render', { component: 'Placed' }, async ($, e, next) => {
    if (e.props.plugin !== 'project-panel') return next(e)
    const now = await read($, full)
    if (now === null || !isUp || e.props.id !== row || e.surface !== 'terminal') return next(e)
    const { Box, Client, Text } = $.ui.resolve(e)
    if (e.viewport?.isFullscreen === false) {
      if (!isPlain) $.ui.toast(NEEDS_FULLSCREEN, { timeoutMs: 8000 })
      isPlain = true

      return <Text dimColor>{NEEDS_FULLSCREEN}</Text>
    }
    const shades = await shadesNow($)
    const colours = Object.fromEntries(
      Object.entries(PLAIN).map(([name, plain]) => [name, shades?.[name] ?? (name === 'background' && shades?.panel ? shades.panel : plain)]),
    ) as Colours
    const style: Style = { ...PLAIN_STYLE, ...(shades?.ground ? { ground: shades.ground, fill: shades.fill ?? 'shaded', outlines: shades.outlines !== false } : {}) }
    if (style.ground === 'quote' && shades?.panel) colours.background = shades.panel
    const isClear = style.ground === 'clear'
    const backing = isClear ? {} : { backgroundColor: colours.background }
    const columns = e.viewport?.columns ?? 80
    const most = e.viewport?.rows ?? 24
    const { onScreen } = e.props
    isWhole = onScreen ? onScreen.first === 0 && onScreen.last === onScreen.of - 1 : false
    // Drawn blank and too tall at first: what shows of it is the room there is.
    if (fit.window !== `${columns}x${most}`) {
      // Only its end in view tells the whole of it.
      const isAtEnd = onScreen ? onScreen.of >= most && onScreen.last === onScreen.of - 1 : false
      if (guessed !== row && !(isAtEnd || (isMoving && onScreen))) return <Box width={columns} height={most} {...backing} />
      const showing = onScreen ? onScreen.last - onScreen.first + 1 : 0
      // Half scrolled in, while Claude writes, it says little: a guess does until the page is next put at the end.
      if (guessed !== row && isAtEnd && showing >= most / 2) fit = { window: `${columns}x${most}`, rows: showing }
      else guessed = row
    } else if (!isMoving && onScreen && onScreen.first > 0 && onScreen.last === onScreen.of - 1 && onScreen.of === fit.rows)
      // Something under the conversation took some rows.
      fit = { ...fit, rows: onScreen.last - onScreen.first + 1 }
    const rows = guessed === row ? Math.max(1, most - 8) : fit.rows
    const isRoomy = columns >= LEAST.columns && rows >= LEAST.rows
    const picks = picksFrom(now.picks, now.place)
    // A kitty picture lies over the text and stays put while Claude writes; the others live in the cells, so must not move.
    const isHeld = way === 'kitty' && isMoving && guessed !== row
    if (way !== 'text' && isRoomy && columns <= 255 && now.graphs !== null && (isWhole || isHeld)) {
      const cards = picks.map((id, at) => ({ place: at + 1, title: TITLES[id], ...FORMS[id], graph: now.graphs?.[id] ?? null }))
      const hint = '1-9 swap a graph      0 reset      Left or Esc: close'
      // Only a kitty picture may let the text under it through, and only while that text is the empty page.
      const isThrough = isClear && way === 'kitty' && !isMoving
      void paint($, JSON.stringify({ columns, rows, name: `${now.name} graphs`, hint, colours, cards, style: { ...style, isThrough } }))
      if (isClear && way === 'kitty') return <Box key="picture" width={columns} height={rows} />

      // Another ground than the page of characters has, so that going back to it writes every cell again.
      return <Box key="picture" width={columns} height={rows} backgroundColor={beside(colours.background)} />
    }
    if (!isMoving || way !== 'kitty') void paint($, '')

    return (
          <Box key="graphs" flexDirection="column" width={columns} height={rows} {...backing}>
            <Box justifyContent="space-between" paddingX={2} height={1}>
              <Text bold color={colours.text} wrap="truncate-end">
                {isRoomy ? `${now.name} graphs` : 'Make the window larger to see the graphs.'}
              </Text>
              <Text color={colours.text} dimColor wrap="truncate-end">
                {isRoomy ? '1-9 swap a graph   0 reset   ← close' : '← close'}
              </Text>
            </Box>
            {isRoomy &&
              cutsOf(rows - 1).map((height, row) => (
                <Box height={height}>
                  {cutsOf(columns).map((width, column) => {
                    const at = row * 3 + column
                    const id = picks[at] as GraphId

                    return (
                      <Client
                        key={`card:${at}`}
                        module="./card.tsx"
                        props={{ place: at + 1, id, graph: now.graphs?.[id] ?? null, colours, isClear, hasOutlines: style.outlines, width, height }}
                        width={width}
                        height={height}
                      />
                    )
                  })}
                </Box>
              ))}
          </Box>
    )
  })
}
