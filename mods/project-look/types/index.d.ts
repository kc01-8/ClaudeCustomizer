export type Shades = {
  background: string
  text: string
  panel: string
  red: string
  green: string
  yellow: string
  blue: string
  magenta: string
  cyan: string
}

export type WornLook = Omit<Shades, 'panel'> & { name: string }

// The Customize screen: the look it started from, and whether the last step hit the end of its dial.
export type Editing = { base: WornLook; isAtEnd: boolean }

// The open theme picker: the look to go back to, the one on screen (the draft while editing), the project's own, and
// the person's saved themes. Null looks are the person's own colours.
export type Picker = {
  kept: WornLook | null
  shown: WornLook | null
  own: WornLook | null
  saved: WornLook[]
  editing: Editing | null
}

declare module 'claude-code' {
  interface PluginState {
    // The colours of the look now on, for other mods to draw with; null when none is.
    'project-look': { shades: Shades | null; picker: Picker | null }
  }
}
