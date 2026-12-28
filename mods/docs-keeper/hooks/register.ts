// docs-keeper: part of Claude Customizer by kc01-8, MIT licence. https://github.com/kc01-8/ClaudeCustomizer
import type { EngineInterface, Register } from 'claude-code'

import { undocumented } from './compare'
import type { State } from './compare'

const hasDocs = async ($: EngineInterface, folder: string) =>
  (await $.fs.list(`${folder}/DOCS`).catch(() => [])).some(one => /^(MODULE_MAP|ARCHITECTURE|CHANGELOG)\.md$/.test(one.name))

const above = async ($: EngineInterface, path: string) => {
  for (let folder = path; folder !== ''; folder = folder.slice(0, folder.lastIndexOf('/')))
    if (await hasDocs($, folder)) return folder

  return undefined
}

const below = async ($: EngineInterface, folder: string) => {
  const found: string[] = []
  for (const one of (await $.fs.list(folder).catch(() => [])).slice(0, 200))
    if (one.kind === 'dir' && !one.name.startsWith('.') && (await hasDocs($, `${folder}/${one.name}`)))
      found.push(`${folder}/${one.name}`)

  return found
}

const stateOf = async ($: EngineInterface, folder: string, base: string): Promise<State | undefined> => {
  const ran = await $.process
    .run(['python3', '-I', `${$.plugin.root}/hooks/state.py`, folder, base], { timeoutMs: 20000 })
    .catch(() => undefined)
  if (ran === undefined || ran.exitCode !== 0) return undefined
  const state = JSON.parse(ran.stdout) as State

  return state.head === '' ? undefined : state
}

// How each project stood when this turn began, or when the turn first touched it.
let before = new Map<string, State>()

const watch = async ($: EngineInterface, folder: string) => {
  if (before.has(folder)) return
  const state = await stateOf($, folder, '')
  if (state) before.set(folder, state)
}

export const register: Register = on => {
  let projects: string[] = []
  let hasReminded = false

  on('session.start', async ($, e, next) => {
    const started = (await $.process.hookEnv().catch(() => undefined))?.CLAUDE_PROJECT_DIR ?? e.cwd
    const own = await above($, started)
    projects = own === undefined ? await below($, started) : [own]

    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      before = new Map()
      hasReminded = false
      await Promise.all(projects.map(folder => watch($, folder)))
    }

    return next(e)
  })

  // An edit elsewhere brings that file's project under watch, from just before the edit.
  on('tool.call', { tool: ['Edit', 'Write'] }, async ($, e, next) => {
    const folder = await above($, e.file_path.slice(0, e.file_path.lastIndexOf('/')))
    if (folder !== undefined) await watch($, folder)

    return next(e)
  })

  on('classic.Stop', async ($, e, next) => {
    if (hasReminded || e.stop_hook_active) return next(e)
    const missing: string[] = []
    for (const [folder, state] of before) {
      const now = await stateOf($, folder, state.head)
      const files = now ? undocumented(state, now) : []
      if (files.length > 0)
        missing.push(`${folder}: ${files.slice(0, 8).join(', ')}${files.length > 8 ? ` and ${files.length - 8} more` : ''}`)
    }
    if (missing.length === 0) return next(e)
    hasReminded = true

    return {
      block:
        'This project uses docs-system, and code changed this turn while DOCS did not:\n' +
        `${missing.join('\n')}\n` +
        'Before finishing, record it: MODULE_MAP for symbols and files, ARCHITECTURE for behaviour, a short CHANGELOG ' +
        'entry, and the ROADMAP row, which the user watches in a side panel (🚧 started, ✅ finished). Grep for the place and edit only that; do not read whole docs. If ' +
        'you did not make these changes, or they need no record (generated files, an unfinished experiment), just say ' +
        'so in a few words and finish.',
    }
  })
}
