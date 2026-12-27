import type { Board, Item } from '../types'

const plain = (text: string) =>
  text.replace(/\*\*|`/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim()

// `## ` headings, newest first; one that opens with a digit or `[` is a release.
export const changesOf = (markdown: string) =>
  [...markdown.matchAll(/^## (.+)$/gm)]
    .map(found => plain(found[1] ?? ''))
    .filter(title => /^[\[v\d]/.test(title))
    .slice(0, 6)

// The changelog from its newest release on, cut at a line: more than anyone scrolls through.
export const logOf = (markdown: string, most = 60000) => {
  const start = markdown.search(/^## [\[v\d]/m)
  if (start < 0) return ''
  const log = markdown.slice(start).replace(/<!--[\s\S]*?-->\n?/g, '')

  return log.length <= most ? log : log.slice(0, log.lastIndexOf('\n', most))
}

export type Line = { text: string; isHeading: boolean }

// The log as the rows of a window this wide, so that it can scroll row by row.
export const linesOf = (log: string, width: number): Line[] => {
  const blocks: string[] = []
  let isOpen = false
  for (const line of log.split('\n')) {
    const isBlank = line.trim() === '' || /^-{3,}$/.test(line.trim())
    // A line that starts nothing of its own carries on the bullet or paragraph above it.
    if (!isBlank && isOpen && !/^\s*([-*|]|\d+\.) ?|^#/.test(line)) blocks[blocks.length - 1] += ` ${line.trim()}`
    else if (!isBlank) blocks.push(line.trimEnd())
    isOpen = !isBlank && !line.startsWith('#')
  }

  return blocks.flatMap((block, at) => {
    const isHeading = block.startsWith('#')
    const lead = /^(\s*)[-*] /.exec(block)
    const indent = lead ? `${lead[1]}  ` : ''
    const rows: string[] = []
    let row = lead ? `${lead[1]}• ` : ''
    let isEmpty = true
    for (const word of plain(block.replace(/^#+ |^\s*[-*] /, '')).split(/\s+/)) {
      if (!isEmpty && row.length + 1 + word.length > width) {
        rows.push(row)
        row = indent
        isEmpty = true
      }
      row += isEmpty ? word : ` ${word}`
      isEmpty = false
    }
    rows.push(row)

    return [...(isHeading && at > 0 ? [{ text: '', isHeading: false }] : []), ...rows.map(text => ({ text, isHeading }))]
  })
}

// P1 rows lead, then P2, then the rest, each in the file's order.
const rank = (item: string) => Number(/^P(\d)\b/.exec(item)?.[1] ?? 9)

// Built, and waiting for the person to look at it.
const AWAITS_CHECK = /\b(verify|check|test)\b.*\bin[- ]game\b|\bverify\b|\bto (check|verify)\b/i

export const roadmapOf = (markdown: string): Pick<Board, 'doing' | 'check' | 'todo' | 'done'> => {
  const doing: Item[] = []
  const check: Item[] = []
  const todo: Item[] = []
  let done = 0
  for (const line of markdown.split('\n')) {
    if (!line.startsWith('|')) continue
    const [, title = '', status = '', , ...rest] = line.split(/(?<!\\)\|/)
    const mark = status.trim()
    const item = { title: plain(title), status: plain(status), notes: plain(rest.join(' ')).slice(0, 400) }
    if (mark.startsWith('✅')) done += 1
    else if (/^(🚧|🟡)/u.test(mark)) (AWAITS_CHECK.test(mark) ? check : doing).push(item)
    else if (mark.startsWith('🔲')) todo.push(item)
  }
  const byRank = (a: Item, b: Item) => rank(a.title) - rank(b.title)

  return { doing: doing.sort(byRank), check: check.sort(byRank), todo: todo.sort(byRank), done }
}
