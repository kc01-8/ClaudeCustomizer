import { mix } from './effect'
import { NAMES, problemWith } from './look'
import type { Look } from './look'

// How hot the work is, 0 to 1 in tenths, from what `git diff --shortstat HEAD` says and how many files are new to git:
// a quarter at some 30 changed lines, half at 100, and all of it from 600 on.
export const heatOf = (shortstat: string, untracked: number): number => {
  const count = (word: string) => Number(new RegExp(`(\\d+) ${word}`).exec(shortstat)?.[1] ?? 0)
  const lines = count('insertion') + count('deletion') + untracked * 10

  return Math.min(1, Math.round((Math.log2(1 + lines / 25) / Math.log2(25)) * 10) / 10)
}

const GLOWING = '#4a1002'
const FLAME = '#ff8a3c'

// The look, warmed. As far as it stays readable, so every theme takes it.
export const heated = (look: Look, heat: number): Look => {
  for (let share = heat; share > 0.05; share -= 0.1) {
    const next = {
      ...look,
      background: mix(GLOWING, look.background, share * 0.28),
      text: mix(FLAME, look.text, share * 0.08),
      ...Object.fromEntries(NAMES.map(name => [name, mix(FLAME, look[name], share * 0.2)])),
    }
    if (problemWith(next) === undefined) return next
  }

  return look
}

// What the newest line of a reflog, `<commit>\t<what was done>`, says happened since the one seen before.
export const isCommit = (before: string | undefined, now: string) =>
  before !== undefined && before !== now && /^commit\b/.test(now.split('\t')[1] ?? '')
export const isPush = (before: string | undefined, now: string) =>
  before !== undefined && before !== now && (now.split('\t')[1] ?? '').startsWith('update by push')
