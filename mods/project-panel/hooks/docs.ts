import type { Board, Item } from '../types'

const plain = (text: string) =>
  text.replace(/\*\*|`/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim()

// `## ` headings, newest first; one that opens with a digit or `[` is a release.
export const changesOf = (markdown: string) =>
  [...markdown.matchAll(/^## (.+)$/gm)]
    .map(found => plain(found[1] ?? ''))
    .filter(title => /^[\[v\d]/.test(title))
    .slice(0, 6)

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
