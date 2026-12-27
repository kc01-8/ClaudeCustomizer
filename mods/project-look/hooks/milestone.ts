// What a check of the folder found, as far as milestones go.
export type Tally = { commits: number; days: number; open: number; done: number }

const COUNTS = [10, 50, 100, 250, 500]
const DAYS = [7, 30, 100, 365]
const crossed = (marks: number[], before: number, now: number) => marks.filter(mark => before < mark && mark <= now).at(-1)

// What there is to celebrate since the last check, in words. Commits count only when one was just made here: a branch
// with a longer history is no milestone.
export const milestone = (before: Tally | undefined, now: Tally, isCommitted: boolean): string | undefined => {
  if (before === undefined) return undefined
  if (before.open > 0 && now.open === 0 && now.done >= before.done) return 'Roadmap finished!'
  if (!isCommitted) return undefined
  const count = Math.floor(now.commits / 1000) > Math.floor(before.commits / 1000) ? Math.floor(now.commits / 1000) * 1000 : crossed(COUNTS, before.commits, now.commits)
  if (count) return `${count} commits!`
  const days = crossed(DAYS, before.days, now.days)

  return days ? `${days} days in a row!` : undefined
}
