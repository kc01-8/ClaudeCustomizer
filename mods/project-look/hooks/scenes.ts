import { CAT, STAR } from './nyan'
import type { Effect } from './effect'
import { campfireAt } from './campfire'
import { sceneAt } from './sky'
import { sceneIn } from './weather'
import { worldAt } from './world'

const still = (...sprites: string[]) => sprites.map(sprite => [sprite])

// The animated backgrounds themes bring along, by the name a look carries.
export const SCENES: Record<string, Effect> = {
  // As at noon, half grown, and in fine weather; living.ts draws them as they are now.
  sky: sceneAt(new Date(2026, 2, 21, 12)),
  world: worldAt(40),
  weather: sceneIn('clear'),
  campfire: campfireAt({ days: 7, isToday: true }),
  stars: {
    name: 'Night sky',
    layers: [
      { motion: 'twinkle', sprites: still('·', '✦', '+', '·'), colors: ['#c9d6ff', '#82aaff', '#ffe9a8'], amount: 'some' },
      { motion: 'dart', sprites: still('─·✦'), colors: ['#ffffff'], amount: 'one' },
    ],
  },
  fireflies: {
    name: 'Fireflies',
    layers: [
      { motion: 'wander', sprites: [['•', '·', ' ·', '•']], colors: ['#e8ff7a', '#ffe066'], amount: 'few' },
      { motion: 'fall', sprites: [['~', '-', '~', '-']], colors: ['#8fd07a', '#b98a4a'], amount: 'few' },
    ],
  },
  embers: {
    name: 'Embers',
    layers: [
      { motion: 'rise', sprites: [['•', '·', '∙'], ['·', '∙'], ["'", '·']], colors: ['#ff7a2f', '#ffbe55', '#ff4d3a'], amount: 'some' },
    ],
  },
  petals: {
    name: 'Petals',
    layers: [{ motion: 'fall', sprites: [['✿'], [',', "'"], ['✾'], ["'", ',']], colors: ['#ff9de0', '#e58fe0', '#c3a0f5'], amount: 'few' }],
  },
  bats: {
    name: 'Bats',
    layers: [
      { motion: 'wander', sprites: [['/\\^._.^/\\', '\\/^._.^\\/'], ['^v^', '-v-']], colors: ['#bd93f9', '#ff79c6'], amount: 'few' },
    ],
  },
  snow: {
    name: 'Snow',
    layers: [{ motion: 'fall', sprites: still('·', '❅', '•', '·', '❆'), colors: ['#eceff4', '#88c0d0', '#81a1c1'], amount: 'some' }],
  },
  rain: {
    name: 'Neon rain',
    layers: [
      { motion: 'fall', sprites: still('│', '╷', '╵'), colors: ['#7aa2f7', '#7dcfff', '#bb9af7'], amount: 'some', speed: 4 },
    ],
  },
  cats: {
    name: 'Cats',
    layers: [
      { motion: 'drift', sprites: [[' /\\_/\\ \n( o.o )\n > ^ < ', ' /\\_/\\ \n( -.- )\n > ^ < ', ' /\\_/\\ \n( o.o )\n > ^ < ']], colors: ['#f5c2e7'], amount: 'one' },
      { motion: 'twinkle', sprites: still('·', '✦'), colors: ['#cba6f7', '#f9e2af'], amount: 'few' },
    ],
  },
  ticker: {
    name: 'Ticker',
    layers: [
      { motion: 'rise', sprites: still('▲ 2.4%', '▲ BUY', '▲ 0.8%'), colors: ['#00ff5f'], amount: 'one', speed: 2 },
      { motion: 'fall', sprites: still('▼ 1.1%', '▼ SELL', '▼ 3.0%'), colors: ['#ff3b3b'], amount: 'one', speed: 2 },
    ],
  },
  trip: {
    name: 'Trip',
    isLoud: true,
    layers: [
      { motion: 'swirl', sprites: [['◉', '◎', '○', '◌', '○', '◎'], ['✺', '✹', '✸', '✹'], ['◐', '◓', '◑', '◒']], colors: ['#ff2bd6', '#00f5ff', '#fff200', '#39ff14', '#ff6a00', '#9d4bff'], amount: 'some', speed: 2 },
      { motion: 'wander', sprites: [['╭~~~~~╮\n( ◉ ◉ )\n╰~~~~~╯', '╭─────╮\n( ◎ ◎ )\n╰─────╯']], colors: ['#fff200', '#ff2bd6', '#39ff14', '#00f5ff'], amount: 'one' },
      { motion: 'drift', sprites: [['~-~-~-~', '-~-~-~-']], colors: ['#9d4bff', '#ff6a00', '#00f5ff', '#ff2bd6'], amount: 'few', speed: 2 },
    ],
  },
  shrooms: {
    name: 'Shrooms',
    isLoud: true,
    layers: [
      { motion: 'wander', sprites: [[' ▄███▄ \n███████\n  ▐█▌  ', ' ▄▄▄▄▄ \n███████\n  ▐█▌  ']], colors: ['#ff5147', '#ff8a5c', '#e06bff'], amount: 'one' },
      { motion: 'twinkle', sprites: still('▟██▙\n ▐▌ ', ' ▄▄▄ \n▟███▙\n ▐█▌ '), colors: ['#ff5147', '#ffc27a', '#c77dff', '#7ee08a'], amount: 'few' },
      { motion: 'rise', sprites: [['·', '•', '∙', '°']], colors: ['#ffe9c9', '#7ee08a', '#e06bff'], amount: 'some' },
    ],
  },
  nyan: {
    name: 'Nyan cat',
    isLoud: true,
    layers: [
      { motion: 'drift', amount: 'one', speed: 5, sprites: [], colors: ['#ff99cc'], pixels: CAT },
      { motion: 'drift-left', amount: 'few', speed: 3, sprites: [], colors: ['#ffffff'], pixels: STAR },
    ],
  },
  sunset: {
    name: 'Mall sunset',
    isLoud: true,
    layers: [
      { motion: 'drift', sprites: still('◢◤◢◤', '▲', '◣◥◣◥'), colors: ['#ff71ce', '#01cdfe', '#b967ff', '#fffb96'], amount: 'few' },
      { motion: 'twinkle', sprites: still('~*~', 'S A L E', '░▒▓', '◯'), colors: ['#05ffa1', '#ff71ce', '#01cdfe'], amount: 'few' },
    ],
  },
  code: {
    name: 'Falling code',
    isLoud: true,
    layers: [
      { motion: 'fall', sprites: [['0\n1\n1', '1\n0\n1', '1\n1\n0'], ['Z\n:\n7', '7\nZ\n:'], ['Ø\n|\n9', '|\nØ\n3']], colors: ['#00ff41', '#00b32d', '#7dff9b'], amount: 'some', speed: 4 },
    ],
  },
  doge: {
    name: 'Such background',
    isLoud: true,
    layers: [
      { motion: 'twinkle', sprites: still('wow', 'such code', 'very bug', 'so theme', 'much fast'), colors: ['#ff6bd5', '#4dd2ff', '#9dff57', '#ffd23f', '#ff7a59'], amount: 'few' },
      { motion: 'drift', sprites: [[' /^ ^\\ \n/ o.o \\\nV\\ Y /V', ' /^ ^\\ \n/ -.- \\\nV\\ Y /V'], ], colors: ['#f2c879'], amount: 'one', speed: 2 },
    ],
  },
  hotdogs: {
    name: 'Hot dogs',
    isLoud: true,
    layers: [
      { motion: 'swirl', sprites: [['(▒~~~~▒)', '(▒----▒)']], colors: ['#ffde21', '#ff5a36', '#ffb347'], amount: 'one' },
      { motion: 'fall', sprites: still('~', '•'), colors: ['#ffde21', '#ff3b2f'], amount: 'few' },
    ],
  },
  lava: {
    name: 'Lava lamp',
    isLoud: true,
    layers: [
      { motion: 'rise', sprites: [[' ▄██▄ \n██████\n ▀██▀ ', ' ▄▄▄▄ \n██████\n ▀▀▀▀ '], ['▄█▄\n▀█▀', '▄▄▄\n▀▀▀']], colors: ['#ff4e1f', '#ff2e88', '#ff9f1c'], amount: 'few' },
      { motion: 'fall', sprites: still('●', '•'), colors: ['#ff9f1c', '#ff2e88'], amount: 'few' },
    ],
  },
  disco: {
    name: 'Disco',
    isLoud: true,
    layers: [
      { motion: 'twinkle', sprites: still('■', '◆', '✦', '█▀', '▄█'), colors: ['#ff2e93', '#ffe600', '#00e5ff', '#7cff4f', '#a46bff'], amount: 'some' },
      { motion: 'wander', sprites: [['\\o/\n | \n/ \\', '_o_\n | \n/ \\', '\\o_\n | \n/ >', '_o/\n | \n< \\']], colors: ['#ffffff', '#ffe600', '#00e5ff'], amount: 'one' },
    ],
  },
  sea: {
    name: 'Deep sea',
    layers: [
      { motion: 'rise', sprites: [['°', 'o', '°'], ['·', '°']], colors: ['#7fe7ff', '#3fb8d9'], amount: 'some' },
      { motion: 'drift', sprites: still('><(((°>', '><>'), colors: ['#ffb56b', '#5fe3c0'], amount: 'few' },
      { motion: 'rise', sprites: [['╭───╮\n│° °│\n)\\(/)', '╭───╮\n│° °│\n(/)\\(']], colors: ['#d38bff'], amount: 'one' },
    ],
  },
}
