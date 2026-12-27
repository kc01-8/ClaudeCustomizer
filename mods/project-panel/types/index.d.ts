export type Item = { title: string; status: string; notes: string }

export type Board = {
  project: string
  changes: string[]
  // The changelog's text, for the full view.
  log: string
  doing: Item[]
  // Built, waiting for the person to check it.
  check: Item[]
  todo: Item[]
  done: number
}

// One graph, ready to draw at any width.
export type Graph =
  | { kind: 'bars'; note: string; items: { label: string; value: number; text: string }[]; most?: number }
  | { kind: 'columns'; note: string; values: number[]; from: string; to: string }
  | { kind: 'none'; note: string }

// What the folder is: a project with DOCS/, a git project without, or any other folder.
export type Place = 'docs' | 'code' | 'folder'

// The full view: which page is up, how far it is scrolled, the nine graphs picked, and each graph once counted.
export type Full = { place: Place; name: string; page: 'changelog' | 'graphs'; top: number; picks: string[]; graphs: Record<string, Graph> | null }

declare module 'claude-code' {
  interface PluginState {
    'project-panel': { board: Shaped<Board | null>; full: Full | null }
  }
}
