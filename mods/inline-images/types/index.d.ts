export type Picture = {
  columns: number
  rows: number
  cells: string
  path: string
}

declare module 'claude-code' {
  interface PluginComponents {
    'inline-images': { picture: { text: string; data?: Picture } }
  }
}
