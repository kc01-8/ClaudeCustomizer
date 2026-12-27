import type { Settings } from '../types'

// scripts/notify.sh reads these names and values, and takes the same ones when the file is missing.
export const USUAL: Settings = {
  on: true, finished: true, needs: true, away: true, after: 0, preview: true,
  stays: 'normal', finishedSound: 'none', needsSound: 'none', quiet: 'never',
}

type Row = { key: keyof Settings; label: string; part?: string; choices: [Settings[keyof Settings], string][] }
const SOUNDS: Row['choices'] = [['none', 'no sound'], ['chime', 'chime'], ['message', 'message'], ['bell', 'bell'], ['alert', 'alert']]
const YES_NO: Row['choices'] = [[true, 'on'], [false, 'off']]

// The rows of the pane. Pressing one goes to its next choice.
export const ROWS: Row[] = [
  { key: 'on', label: 'Notifications', choices: YES_NO },
  { key: 'finished', part: 'Tell me when', label: 'Claude finishes', choices: YES_NO },
  { key: 'needs', label: 'Claude needs me', choices: YES_NO },
  { key: 'after', label: 'Finished after', choices: [[0, 'any time'], [30, 'over 30 seconds'], [120, 'over 2 minutes'], [600, 'over 10 minutes']] },
  { key: 'away', label: 'While I am', choices: [[true, 'in another window'], [false, 'anywhere']] },
  { key: 'quiet', label: 'Quiet hours', choices: [['never', 'never'], ['22-8', '10 pm to 8 am'], ['0-9', 'midnight to 9 am'], ['9-17', '9 am to 5 pm']] },
  { key: 'finishedSound', part: 'How', label: 'Finished sound', choices: SOUNDS },
  { key: 'needsSound', label: 'Needs me sound', choices: SOUNDS },
  { key: 'preview', label: 'Show message', choices: [[true, 'yes'], [false, 'no, only the title']] },
  { key: 'stays', label: 'Stays for', choices: [['normal', 'the usual time'], ['short', '5 seconds'], ['long', '20 seconds'], ['forever', 'until I close it']] },
]

export const saying = (settings: Settings, row: Row) =>
  row.choices.find(([value]) => value === settings[row.key])?.[1] ?? String(settings[row.key])

export const stepped = (settings: Settings, row: Row): Settings => {
  const at = row.choices.findIndex(([value]) => value === settings[row.key])
  const next = row.choices[(at + 1) % row.choices.length]

  return next ? ({ ...settings, [row.key]: next[0] } as Settings) : settings
}

// What the file says, with the usual for anything missing or of the wrong kind. Hours written by hand are kept.
export const settingsFrom = (text: string): Settings => {
  let kept: Record<string, unknown> = {}
  try {
    const read: unknown = JSON.parse(text)
    if (typeof read === 'object' && read !== null) kept = read as Record<string, unknown>
  } catch {
    return USUAL
  }
  const right = Object.entries(kept).filter(([key, value]) => Object.hasOwn(USUAL, key) && typeof value === typeof USUAL[key as keyof Settings])

  return { ...USUAL, ...Object.fromEntries(right) }
}
