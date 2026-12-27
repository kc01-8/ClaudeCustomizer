export type Sound = 'none' | 'chime' | 'message' | 'bell' | 'alert'
// What notify.json holds. `after` is in seconds; `away` means only while another window has the focus.
export type Settings = {
  on: boolean
  finished: boolean
  needs: boolean
  away: boolean
  after: number
  preview: boolean
  stays: 'normal' | 'short' | 'long' | 'forever'
  finishedSound: Sound
  needsSound: Sound
  quiet: string
}

declare module 'claude-code' {
  interface PluginState {
    // The settings the open pane shows.
    notify: { shown: Settings | null }
  }
}
