// What each built-in tool does, in words for a person.
const TOOLS: Record<string, string> = {
  Bash: 'Runs a command in your shell, as you.',
  Read: 'Opens a file so Claude can see what is in it. Changes nothing.',
  Edit: 'Replaces an exact piece of text in a file.',
  Write: 'Creates a file, or replaces all of it.',
  NotebookEdit: 'Changes a cell in a Jupyter notebook.',
  Glob: 'Finds files by name. Changes nothing.',
  Grep: 'Searches inside files for text. Changes nothing.',
  WebFetch: 'Downloads a web page and reads it.',
  WebSearch: 'Searches the web.',
  Agent: 'Starts a helper Claude with its own task and its own context.',
  Skill: 'Loads a set of instructions for one kind of task.',
  ToolSearch: 'Looks up tools that are available but not loaded yet.',
  AskUserQuestion: 'Asks you to choose between options.',
  Monitor: 'Watches something in the background and reports changes.',
}

const COMMANDS: Record<string, string> = {
  awk: 'picks out or reshapes columns of text',
  cat: 'prints files',
  chmod: 'changes who may read, write or run a file',
  claude: 'runs Claude Code itself',
  cp: 'copies files',
  curl: 'downloads from or sends to a web address',
  diff: 'shows how two files differ',
  dotnet: 'builds or runs .NET (C#) projects',
  find: 'finds files by name, age or size',
  gh: 'talks to GitHub',
  git: 'tracks versions of your files',
  grep: 'searches text',
  head: 'shows the start of a file',
  jq: 'reads or edits JSON',
  kill: 'stops a running program',
  ls: 'lists a folder',
  mkdir: 'makes a folder',
  mv: 'moves or renames files',
  node: 'runs JavaScript',
  npm: 'installs or runs JavaScript packages',
  npx: 'downloads and runs a JavaScript tool',
  pip: 'installs Python packages',
  ps: 'lists running programs',
  python3: 'runs Python',
  rg: 'searches text, fast',
  rm: 'deletes files for good',
  sed: 'prints or edits lines of text',
  sort: 'sorts lines',
  sudo: 'runs a command as administrator',
  tail: 'shows the end of a file',
  tar: 'packs or unpacks archives',
  touch: 'creates an empty file or updates its date',
  unzip: 'unpacks a zip file',
  wc: 'counts lines or words',
  xargs: 'runs a command once per item',
}

const text = (value: unknown) => (typeof value === 'string' ? value : undefined)
const cut = (value: string, most: number) => (value.length > most ? `${value.slice(0, most - 1)}…` : value)

// Known programs at the start of a command, or after a pipe, `;`, `&&` or newline.
export const programsIn = (command: string) => {
  const names = [...command.matchAll(/(?:^|[|;&\n(])\s*(?:\w+=\S*\s+)*([\w.-]+)/g)].map(found => found[1] ?? '')

  return [...new Set(names)].filter(name => Object.hasOwn(COMMANDS, name)).slice(0, 5)
}

export type Call = {
  tool: string
  input: unknown
  isRunning: boolean
  isErrored: boolean
  isInterrupted: boolean
}

export const aboutTool = (tool: string) => {
  if (Object.hasOwn(TOOLS, tool)) return TOOLS[tool] ?? ''
  const [, server, name] = /^mcp__(.+?)__(.+)$/.exec(tool) ?? []

  return server === undefined
    ? 'A tool Claude can use.'
    : `The "${name}" action of the connected service "${server.replace(/_/g, ' ')}".`
}

export const statusOf = (call: Call) => {
  if (call.isInterrupted) return 'Stopped before it finished.'
  if (call.isRunning) return 'Still running.'

  return call.isErrored ? 'Ended with an error.' : 'Finished.'
}

export const detailsOf = ({ tool, input }: Call): string[] => {
  const given = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
  const lines: string[] = []
  const add = (label: string, value: unknown, most = 160) => {
    const found = text(value)?.trim()
    if (found) lines.push(`${label}: ${cut(found.replace(/\s*\n\s*/g, ' ⏎ '), most)}`)
  }
  add('Purpose', given.description)
  add('Command', given.command, 320)
  add('File', given.file_path)
  add('Looking for', given.pattern ?? given.query)
  add('In', given.path)
  add('Address', given.url)
  add('Skill', given.skill)
  add('Replacing', given.old_string, 120)
  add('With', given.new_string, 120)
  if (tool === 'Bash')
    for (const name of programsIn(text(given.command) ?? '')) lines.push(`${name}: ${COMMANDS[name]}`)

  return lines
}

export type Segment = { text: string; color?: 'cyan' | 'magenta' | 'green' | 'yellow' | 'red'; about: string }

const levelOf = (used: number) => (used >= 80 ? 'red' : used >= 60 ? 'yellow' : 'green') as Segment['color']
const usedIn = (part: string) => Number(/(\d+)%/.exec(part)?.[1] ?? NaN)

// The row scripts/statusline.sh prints: folder │ branch? │ model │ ctx, then the
// usage the account has, once it is known. Undefined for a row of any other make.
export const segmentsOf = (output: string): Segment[] | undefined => {
  // eslint-disable-next-line no-control-regex
  const parts = output.replace(/\x1b\[[0-9;]*m/g, '').trim().split(' │ ')
  const at = parts.findIndex(part => part.startsWith('ctx '))
  if (at < 2 || at > 3) return undefined

  return parts.map((text, index): Segment => {
    const used = usedIn(text)
    if (index === 0) return { text, color: 'cyan', about: 'Folder: where Claude is working. Commands run here.' }
    if (index < at - 1)
      return {
        text,
        color: 'magenta',
        about: text.endsWith('*')
          ? 'Git branch. The * means tracked files have changes not yet committed.'
          : 'Git branch: the line of work commits go to. Tracked files are all committed.',
      }
    if (index === at - 1) return { text, about: 'Model: which Claude is answering. Change it with /model.' }
    if (index === at)
      return {
        text,
        color: levelOf(used),
        about: `Context: ${used}% of Claude's working memory is used. Free some with /compact, or start over with /clear.`,
      }
    if (text.startsWith('5h '))
      return {
        text,
        color: levelOf(used),
        about: `5-hour limit: ${used}% used, and the time it resets.${used >= 100 ? ' Past it, only usage credits keep Claude going, if you have them on.' : ''}`,
      }
    if (text.startsWith('week '))
      return {
        text,
        color: levelOf(used),
        about: `Weekly limit: ${used}% used, and the day it resets. Shared with the Claude apps. /usage shows more.`,
      }

    if (text.startsWith('spend '))
      return {
        text,
        color: levelOf(used),
        about: `Spend limit: ${used}% of what your organization's gateway allows you is used, and the day it resets. The dollars are an estimate.`,
      }
    if (text.startsWith('api '))
      return {
        text,
        color: 'green',
        about: 'API cost: this session, then all sessions on this computer today and this month. Estimated from list prices; your bill may differ.',
      }

    return { text, color: 'yellow', about: 'Promotion: usage counts half as much, so the bars fill half as fast.' }
  })
}

// Fixed colours, so a card reads the same over any theme or see-through window.
export const CARD = { ground: '#0b1220', edge: '#ffd166', title: '#ffd166', words: '#ffffff', extra: '#a8dcff' }
