export type Item = { title: string; status: string; notes: string }

export type Board = {
  project: string
  changes: string[]
  doing: Item[]
  // Built, waiting for the person to check it.
  check: Item[]
  todo: Item[]
  done: number
}

declare module 'claude-code' {
  interface PluginState {
    'project-panel': { board: Shaped<Board | null> }
  }
}
