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
}
