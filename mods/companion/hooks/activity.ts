import type { Mood } from '../types'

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
