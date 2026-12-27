export type Mood =
  | 'idle' | 'sleep' | 'think' | 'work' | 'read' | 'write' | 'run' | 'search' | 'web' | 'agent' | 'happy' | 'oops' | 'ask'
  // After a commit, a push, and tests that failed.
  | 'cheer' | 'launch' | 'storm'
export type Character = {
  name: string
  color: string
  accent: string
  // Characters drawn in the accent colour; the rest take the main one.
  accentChars: string
  moods: Partial<Record<Mood, string[]>>
}
export type Scene = { id: number; mood: Mood; caption: string }

declare module 'claude-code' {
  interface PluginState {
    companion: { scene: Scene; character: Character | null }
  }
}
