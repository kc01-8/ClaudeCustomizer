import type { Look } from './look'

// Ready-made looks for any project, put on with /look <key>.
export const THEMES: Record<string, Look> = {
  midnight: {
    name: 'Midnight', background: '#0b1020', text: '#e3e9f7', red: '#ff7b86', green: '#86d9a0',
    yellow: '#f2cc6b', blue: '#82aaff', magenta: '#c3a0f5', cyan: '#74d3e8',
  },
  forest: {
    name: 'Forest', background: '#0c1510', text: '#e6eddf', red: '#ee806a', green: '#8fd07a',
    yellow: '#e3c565', blue: '#82b4d6', magenta: '#cf9bc4', cyan: '#74ccab',
  },
  ember: {
    name: 'Ember', background: '#1a0f0b', text: '#f5e6da', red: '#ff7359', green: '#a9cc74',
    yellow: '#ffbe55', blue: '#8fb0e0', magenta: '#ec92a8', cyan: '#7fcabb',
  },
  orchid: {
    name: 'Orchid', background: '#170e1c', text: '#f1e6f4', red: '#ff7a94', green: '#93d49a',
    yellow: '#f0c674', blue: '#94a8ff', magenta: '#e58fe0', cyan: '#7ccfe0',
  },
  slate: {
    name: 'Slate', background: '#121416', text: '#e6e8ea', red: '#e88080', green: '#93c598',
    yellow: '#dcc07c', blue: '#8fb2d9', magenta: '#c2a2cf', cyan: '#88c5c9',
  },
  dracula: {
    name: 'Dracula', background: '#282a36', text: '#f8f8f2', red: '#ff6e6e', green: '#50fa7b',
    yellow: '#f1fa8c', blue: '#9aa8f5', magenta: '#ff79c6', cyan: '#8be9fd',
  },
  nord: {
    name: 'Nord', background: '#242933', text: '#eceff4', red: '#e08790', green: '#a3be8c',
    yellow: '#ebcb8b', blue: '#81a1c1', magenta: '#c9a0c0', cyan: '#88c0d0',
  },
  gruvbox: {
    name: 'Gruvbox', background: '#1d2021', text: '#ebdbb2', red: '#fb6b55', green: '#b8bb26',
    yellow: '#fabd2f', blue: '#83a598', magenta: '#d3869b', cyan: '#8ec07c',
  },
  tokyo: {
    name: 'Tokyo Night', background: '#1a1b26', text: '#d5dcfa', red: '#f7768e', green: '#9ece6a',
    yellow: '#e0af68', blue: '#7aa2f7', magenta: '#bb9af7', cyan: '#7dcfff',
  },
  catppuccin: {
    name: 'Catppuccin', background: '#1e1e2e', text: '#cdd6f4', red: '#f38ba8', green: '#a6e3a1',
    yellow: '#f9e2af', blue: '#89b4fa', magenta: '#cba6f7', cyan: '#94e2d5',
  },
  corpo: {
    name: '80s Corpo', background: '#04040c', text: '#ffffff', red: '#ff3b3b', green: '#00ff5f',
    yellow: '#ffe600', blue: '#4d7dff', magenta: '#ff3dff', cyan: '#00f0ff',
  },
}
