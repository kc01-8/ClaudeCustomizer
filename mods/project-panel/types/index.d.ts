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

export type Unit = 'count' | 'bytes' | 'percent'

// One graph's numbers, ready to draw at any size: named values, values evenly spread over time, or why there are none.
export type Graph =
  | { kind: 'bars'; note: string; items: { label: string; value: number }[]; unit: Unit; isRanking: boolean; most?: number }
  | { kind: 'columns'; note: string; values: number[]; ticks: string[] }
  | { kind: 'none'; note: string }

// What the folder is: a project with DOCS/, a git project without, or any other folder.
export type Place = 'docs' | 'code' | 'folder'

// The graphs page: the nine picked, and each graph once counted.
export type Full = { place: Place; name: string; picks: string[]; graphs: Record<string, Graph> | null }

declare module 'claude-code' {
  interface PluginState {
    'project-panel': { board: Shaped<Board | null>; full: Shaped<Full | null> }
  }
}
