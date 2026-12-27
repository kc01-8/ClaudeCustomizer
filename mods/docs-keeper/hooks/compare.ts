export type Stamp = [number, number] | null
export type State = { head: string; code: Record<string, Stamp>; docs: Record<string, Stamp> }

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// The code files that changed between two states; none when a doc changed too.
export const undocumented = (before: State, after: State): string[] => {
  if (!same(before.docs, after.docs)) return []

  return Object.keys({ ...before.code, ...after.code })
    .filter(name => !same(before.code[name], after.code[name]))
    .sort()
}
