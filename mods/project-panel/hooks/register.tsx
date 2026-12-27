import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Item } from '../types'
import { changesOf, roadmapOf } from './docs'

const PANE = 'project-panel'
const board = atom({ plugin: 'project-panel', key: 'board' } as const, null, { shape: 'board-3' })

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
  for (const one of await $.fs.list(cwd).catch(() => []))
    if (one.kind === 'dir' && !one.name.startsWith('.') && (await hasDocs($, `${cwd}/${one.name}`)))
      return `${cwd}/${one.name}`

  return undefined
}

// The project shown, and its two files' times when they were last read.
let shown: string | undefined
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
    | Record<string, string>
    | null
    | undefined

export const register: Register = on => {
  let cwd = ''

  on('session.start', async ($, e, next) => {
    cwd = e.cwd
    await $.command.register({
      name: 'roadmap',
      description: "Show the project's roadmap and recent changes in a side panel",
    })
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

  on('command.run', { command: 'roadmap' }, async $ => {
    const isFound = await refresh($, cwd)
    if (!isFound) return { text: 'No DOCS/ROADMAP.md or DOCS/CHANGELOG.md in or around this folder.' }
    await $.ui.open({ id: PANE, title: 'Project' })

    return { text: 'Project panel opened.' }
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
          <Box key={`${color}-${at}`} height={1}>
            <Text wrap="truncate-end" hover={{ bold: true }}>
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
}
