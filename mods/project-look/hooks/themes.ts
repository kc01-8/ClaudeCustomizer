import type { Look } from './look'

// Ready-made looks for any project, put on with /look <key>. A ground is never changed later: it tells an older copy of a
// theme from a look of the same name made for a project (currentOf).
export const THEMES: Record<string, Look> = {
  midnight: {
    name: 'Midnight', background: '#0b1020', text: '#e3e9f7', red: '#ff727f', green: '#7fe19e',
    yellow: '#fcd05d', blue: '#78a7ff', magenta: '#c299fd', cyan: '#67d7f0',
    style: { ground: 'quote', fill: 'shaded', outlines: true }, scene: 'stars',
  },
  forest: {
    name: 'Forest', background: '#0c1510', text: '#e6eddf', red: '#fe7a60', green: '#8cda73',
    yellow: '#edc956', blue: '#79b5de', magenta: '#d395c6', cyan: '#6ad4ac',
    style: { ground: 'raised', fill: 'shaded', outlines: true }, scene: 'fireflies',
  },
  ember: {
    name: 'Ember', background: '#1a0f0b', text: '#f5e6da', red: '#ff6d4f', green: '#aad26d',
    yellow: '#ffc047', blue: '#89afe6', magenta: '#f48ca6', cyan: '#78cebd',
    style: { ground: 'clear', fill: 'fade', outlines: false }, scene: 'embers',
  },
  orchid: {
    name: 'Orchid', background: '#170e1c', text: '#f1e6f4', red: '#ff708f', green: '#8fdb97',
    yellow: '#fac868', blue: '#8ca4ff', magenta: '#ea85e5', cyan: '#71d3e7',
    style: { ground: 'clear', fill: 'fade', outlines: true }, scene: 'petals',
  },
  slate: {
    name: 'Slate', background: '#121416', text: '#e6e8ea', red: '#f97777', green: '#8ecd95',
    yellow: '#e6c36e', blue: '#86b2e2', magenta: '#c49cd4', cyan: '#7ecacf',
    style: { ground: 'raised', fill: 'flat', outlines: false },
  },
  dracula: {
    name: 'Dracula', background: '#282a36', text: '#f8f8f2', red: '#ff6e6e', green: '#50fa7b',
    yellow: '#f1fa8c', blue: '#9aa8f5', magenta: '#ff79c6', cyan: '#8be9fd',
    style: { ground: 'raised', fill: 'flat', outlines: false }, scene: 'bats',
  },
  nord: {
    name: 'Nord', background: '#242933', text: '#eceff4', red: '#e08790', green: '#a3be8c',
    yellow: '#ebcb8b', blue: '#81a1c1', magenta: '#c9a0c0', cyan: '#88c0d0',
    style: { ground: 'clear', fill: 'flat', outlines: false }, scene: 'snow',
  },
  gruvbox: {
    name: 'Gruvbox', background: '#1d2021', text: '#ebdbb2', red: '#fb6b55', green: '#b8bb26',
    yellow: '#fabd2f', blue: '#83a598', magenta: '#d3869b', cyan: '#8ec07c',
    style: { ground: 'raised', fill: 'flat', outlines: true },
  },
  tokyo: {
    name: 'Tokyo Night', background: '#1a1b26', text: '#d5dcfa', red: '#f7768e', green: '#9ece6a',
    yellow: '#e0af68', blue: '#7aa2f7', magenta: '#bb9af7', cyan: '#7dcfff',
    style: { ground: 'quote', fill: 'fade', outlines: true }, scene: 'rain',
  },
  catppuccin: {
    name: 'Catppuccin', background: '#1e1e2e', text: '#cdd6f4', red: '#f38ba8', green: '#a6e3a1',
    yellow: '#f9e2af', blue: '#89b4fa', magenta: '#cba6f7', cyan: '#94e2d5',
    style: { ground: 'clear', fill: 'flat', outlines: false }, scene: 'cats',
  },
  corpo: {
    name: '80s Corpo', background: '#04040c', text: '#ffffff', red: '#ff3b3b', green: '#00ff5f',
    yellow: '#ffe600', blue: '#4d7dff', magenta: '#ff3dff', cyan: '#00f0ff',
    style: { ground: 'clear', fill: 'flat', outlines: false }, scene: 'ticker',
  },
  sunrise: {
    name: 'Sunrise & Sunset', background: '#321626', text: '#ffeede', red: '#ff8a7a', green: '#b2dc86',
    yellow: '#ffc861', blue: '#a5b2ff', magenta: '#ff9fc4', cyan: '#8fdcd6',
    style: { ground: 'clear', fill: 'fade', outlines: false }, scene: 'sky',
  },
  world: {
    name: 'Growing World', background: '#0b1b14', text: '#eaf4e4', red: '#ff8272', green: '#84de7c',
    yellow: '#f5d368', blue: '#83bdee', magenta: '#f09ac4', cyan: '#74dcb8',
    style: { ground: 'clear', fill: 'fade', outlines: false }, scene: 'world',
  },
  weather: {
    name: 'Test Weather', background: '#15242f', text: '#e9f0f5', red: '#f58d88', green: '#97d3a4',
    yellow: '#ecd28a', blue: '#8bbbe6', magenta: '#cba9e3', cyan: '#86cfd8',
    style: { ground: 'clear', fill: 'fade', outlines: true }, scene: 'weather',
  },
  campfire: {
    name: 'Campfire', background: '#120d1a', text: '#f7ebdf', red: '#ff7a5c', green: '#a5d882',
    yellow: '#ffc860', blue: '#8fa8f0', magenta: '#e394c8', cyan: '#7fd0cc',
    style: { ground: 'clear', fill: 'fade', outlines: false }, scene: 'campfire',
  },
  blackout: {
    name: 'Blackout', background: '#000000', text: '#ffffff', red: '#ff4040', green: '#2bff6b',
    yellow: '#ffd800', blue: '#4c8dff', magenta: '#ff4dd8', cyan: '#19e6ff',
    style: { ground: 'clear', fill: 'flat', outlines: false },
  },
  quote: {
    name: 'Quote Box', background: '#070b14', text: '#e8f0ff', red: '#ff6b6b', green: '#7ee08a',
    yellow: '#ffd166', blue: '#6fb1ff', magenta: '#d59bff', cyan: '#5fd0c5',
    style: { ground: 'quote', fill: 'shaded', outlines: false },
  },
  abyss: {
    name: 'Abyss', background: '#031420', text: '#dff6ff', red: '#ff7d6b', green: '#5fe3a1',
    yellow: '#ffd37a', blue: '#4fa8ff', magenta: '#c78bff', cyan: '#3fe0e8',
    style: { ground: 'clear', fill: 'fade', outlines: false }, scene: 'sea',
  },
  lsd: {
    name: 'LSD', background: '#12001f', text: '#fff5ff', red: '#ff3d6e', green: '#39ff14',
    yellow: '#fff200', blue: '#5c8dff', magenta: '#ff2bd6', cyan: '#00f5ff',
    style: { ground: 'clear', fill: 'swirl', outlines: false }, scene: 'trip',
  },
  shroomz: {
    name: 'Shroomz', background: '#150c10', text: '#ffeedd', red: '#ff5147', green: '#7ee08a',
    yellow: '#ffc27a', blue: '#8fa2ff', magenta: '#e06bff', cyan: '#6fe0c8',
    style: { ground: 'clear', fill: 'mushrooms', outlines: false }, scene: 'shrooms',
  },
  nyan: {
    name: 'Nyan Cat', background: '#062a5c', text: '#ffffff', red: '#ff6b78', green: '#4dff6a',
    yellow: '#fff04d', blue: '#6fc0ff', magenta: '#ff99cc', cyan: '#5ff2ff',
    style: { ground: 'clear', fill: 'rainbow', outlines: false }, scene: 'nyan',
  },
  vaporwave: {
    name: 'Vaporwave', background: '#1a0b2e', text: '#fdeaff', red: '#ff6f91', green: '#05ffa1',
    yellow: '#fffb96', blue: '#7f9dff', magenta: '#ff71ce', cyan: '#01cdfe',
    style: { ground: 'clear', fill: 'fade', outlines: true }, scene: 'sunset',
  },
  matrix: {
    name: 'Matrix', background: '#000a02', text: '#c8ffd4', red: '#ff5f4d', green: '#00ff41',
    yellow: '#c6ff3d', blue: '#3fc48f', magenta: '#7dff9b', cyan: '#19e6a0',
    style: { ground: 'clear', fill: 'flat', outlines: true }, scene: 'code',
  },
  doge: {
    name: 'Doge', background: '#1f1608', text: '#fff3d6', red: '#ff7a59', green: '#9dff57',
    yellow: '#ffd23f', blue: '#6fb6ff', magenta: '#ff6bd5', cyan: '#4dd2ff',
    style: { ground: 'raised', fill: 'spots', outlines: false }, scene: 'doge',
  },
  hotdog: {
    name: 'Hot Dog Stand', background: '#2b0000', text: '#fff3b0', red: '#ff5a36', green: '#c8e05a',
    yellow: '#ffde21', blue: '#ff9f6b', magenta: '#ff8fa3', cyan: '#ffc94d',
    style: { ground: 'clear', fill: 'flat', outlines: false }, scene: 'hotdogs',
  },
  lavalamp: {
    name: 'Lava Lamp', background: '#1a0420', text: '#ffe8f0', red: '#ff4e4e', green: '#b6e34f',
    yellow: '#ff9f1c', blue: '#a48bff', magenta: '#ff4fa0', cyan: '#ff7ad9',
    style: { ground: 'clear', fill: 'swirl', outlines: false }, scene: 'lava',
  },
  disco: {
    name: 'Disco', background: '#0c0714', text: '#ffffff', red: '#ff4d6d', green: '#7cff4f',
    yellow: '#ffe600', blue: '#6a8dff', magenta: '#ff2e93', cyan: '#00e5ff',
    style: { ground: 'clear', fill: 'rainbow', outlines: false }, scene: 'disco',
  },
}

// The first theme of each part of the picker's list.
export const PARTS: Record<string, string> = { midnight: 'Classic', sunrise: 'Living', blackout: 'Pure and see-through', lsd: 'Wild' }
