export type Shades = {
  text: string
  panel: string
  red: string
  green: string
  yellow: string
  blue: string
  magenta: string
  cyan: string
}

declare module 'claude-code' {
  interface PluginState {
    // The colours of the look now on, for other mods to draw with; null when none is.
    'project-look': { shades: Shades | null }
  }
}
