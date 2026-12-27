import type { Mood } from '../types'
import { testsIn, wordsOf } from './outcome'

const TOOLS: Record<string, [Mood, string]> = {
  Read: ['read', 'reading'], Edit: ['write', 'editing'], Write: ['write', 'writing'], NotebookEdit: ['write', 'editing'],
  Grep: ['search', 'searching'], Glob: ['search', 'looking'], ToolSearch: ['search', 'finding tools'],
  WebSearch: ['web', 'web search'], WebFetch: ['web', 'reading web'],
  Agent: ['agent', 'got a helper'], Skill: ['read', 'learning'],
}
// The first that fits a shell command says what it is really for.
const COMMANDS: [RegExp, Mood, string][] = [
  [/\b(test|pytest|jest|vitest|validate|lint|check)\b/i, 'work', 'testing'],
  [/\b(build|make|compile|cargo|tsc|webpack)\b/i, 'work', 'building'],
  [/\bgit\s+(commit|push|merge|rebase)\b/, 'write', 'saving to git'],
  [/\b(curl|wget|npm i(nstall)?|pip install)\b/, 'web', 'downloading'],
  [/^\s*(grep|rg|find|ls)\b/, 'search', 'looking'],
  [/^\s*(cat|head|tail|less|sed -n)\b/, 'read', 'reading'],
]

const fileOf = (input: Record<string, unknown>) =>
  typeof input.file_path === 'string' ? (input.file_path.split('/').at(-1) ?? '') : ''

export const activityOf = (tool: string, input: Record<string, unknown>): { mood: Mood; caption: string } => {
  if (tool === 'Bash') {
    const command = typeof input.command === 'string' ? input.command : ''
    const [, mood, caption] = COMMANDS.find(([fits]) => fits.test(command)) ?? [undefined, 'run' as const, 'running']

    return { mood, caption }
  }
  const [mood, caption] = TOOLS[tool] ?? ['work', 'working']

  return { mood, caption: fileOf(input) || caption }
}

// What a shell command that has run gives cause for; undefined for nothing special.
export const feelingAbout = (command: string, ran: { text?: unknown; result?: unknown }, isError: boolean): [Mood, string] | undefined => {
  const output = wordsOf(ran)
  const tests = testsIn(command, output, isError)
  if (tests === 'failed') return ['storm', 'tests failed']
  // Words in quotes are only talked about.
  const bare = command.replace(/'[^']*'|"[^"]*"/g, '_')
  const isRefused = isError || /^(fatal|error):|\[(remote )?rejected\]/m.test(output)
  if (!isRefused && /\bgit\b[^;&|\n]*\spush\b/.test(bare) && !/up-to-date/i.test(output)) return ['launch', 'pushed!']
  if (!isRefused && /\bgit\b[^;&|\n]*\scommit\b/.test(bare) && !/nothing (added )?to commit|no changes added/.test(output)) return ['cheer', 'committed!']

  return tests === 'passed' ? ['happy', 'tests pass!'] : undefined
}

// From eleven at night until six.
export const isNight = (at: Date) => at.getHours() >= 23 || at.getHours() < 6
